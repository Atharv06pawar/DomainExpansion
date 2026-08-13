REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- notify helper
CREATE OR REPLACE FUNCTION public.notify_user(_user_id uuid, _type text, _title text, _body text, _order_id uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.notifications (user_id, audience, type, title, body, order_id)
  VALUES (_user_id, 'user', _type, _title, _body, _order_id);
$$;
REVOKE EXECUTE ON FUNCTION public.notify_user(uuid,text,text,text,uuid) FROM anon, authenticated, PUBLIC;

-- low stock trigger
CREATE OR REPLACE FUNCTION public.check_low_stock()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pname text;
BEGIN
  IF NEW.stock <= NEW.low_stock_threshold AND (OLD.stock IS DISTINCT FROM NEW.stock) AND NEW.stock < OLD.stock THEN
    SELECT name INTO pname FROM public.products WHERE id = NEW.product_id;
    INSERT INTO public.notifications (user_id, audience, type, title, body)
    VALUES (NULL, 'admin', 'low_stock', 'Low stock: ' || COALESCE(pname,'product'),
            COALESCE(pname,'Product') || ' (' || NEW.sku || ') is down to ' || NEW.stock || ' units.');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_low_stock AFTER UPDATE OF stock ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.check_low_stock();

-- PLACE ORDER: atomic, row-locked reservation
CREATE OR REPLACE FUNCTION public.place_order(p_address jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
  v_cart uuid;
  v_order uuid;
  v_total numeric(12,2) := 0;
  r RECORD;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT id INTO v_cart FROM public.carts WHERE user_id = v_user;
  IF v_cart IS NULL THEN RAISE EXCEPTION 'cart_empty'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cart_items WHERE cart_id = v_cart) THEN RAISE EXCEPTION 'cart_empty'; END IF;

  INSERT INTO public.orders (user_id, shipping_address) VALUES (v_user, COALESCE(p_address,'{}'::jsonb))
  RETURNING id INTO v_order;

  FOR r IN
    SELECT ci.variant_id, ci.qty, v.price, v.stock, v.sku, v.size, v.color, p.name AS product_name, p.id AS product_id, p.image_url
    FROM public.cart_items ci
    JOIN public.product_variants v ON v.id = ci.variant_id
    JOIN public.products p ON p.id = v.product_id
    WHERE ci.cart_id = v_cart
    ORDER BY ci.variant_id
    FOR UPDATE OF v
  LOOP
    IF r.stock < r.qty THEN
      RAISE EXCEPTION 'out_of_stock:%', r.product_name;
    END IF;

    UPDATE public.product_variants SET stock = stock - r.qty WHERE id = r.variant_id;

    INSERT INTO public.inventory_ledger (variant_id, delta, reason, order_id, actor)
    VALUES (r.variant_id, -r.qty, 'reservation', v_order, v_user);

    INSERT INTO public.stock_reservations (order_id, variant_id, qty) VALUES (v_order, r.variant_id, r.qty);

    INSERT INTO public.order_items (order_id, variant_id, product_id, product_name, variant_label, image_url, unit_price, qty)
    VALUES (v_order, r.variant_id, r.product_id, r.product_name,
            NULLIF(trim(both ' / ' FROM concat_ws(' / ', r.color, r.size)), ''), r.image_url, r.price, r.qty);

    v_total := v_total + (r.price * r.qty);
  END LOOP;

  UPDATE public.orders SET subtotal = v_total, total = v_total WHERE id = v_order;
  INSERT INTO public.payments (order_id, amount) VALUES (v_order, v_total);
  DELETE FROM public.cart_items WHERE cart_id = v_cart;

  PERFORM public.notify_user(v_user, 'order_placed', 'Order placed',
    'Your order is awaiting payment.', v_order);

  RETURN v_order;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.place_order(jsonb) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb) TO authenticated;

-- restore stock helper
CREATE OR REPLACE FUNCTION public.release_reservations(p_order uuid, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT * FROM public.stock_reservations WHERE order_id = p_order AND released = false FOR UPDATE LOOP
    UPDATE public.product_variants SET stock = stock + r.qty WHERE id = r.variant_id;
    UPDATE public.stock_reservations SET released = true WHERE id = r.id;
    INSERT INTO public.inventory_ledger (variant_id, delta, reason, order_id)
    VALUES (r.variant_id, r.qty, p_reason, p_order);
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.release_reservations(uuid,text) FROM anon, authenticated, PUBLIC;

-- CANCEL ORDER
CREATE OR REPLACE FUNCTION public.cancel_order(p_order uuid, p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
  o RECORD;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o IS NULL THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_found'); END IF;
  IF o.user_id <> v_user AND NOT public.has_role(v_user,'admin') THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_owner');
  END IF;
  IF o.status NOT IN ('pending_payment','paid','processing') THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_cancellable', 'status', o.status);
  END IF;

  PERFORM public.release_reservations(p_order, 'cancellation');
  UPDATE public.orders SET status = 'cancelled', cancel_reason = p_reason, cancelled_at = now(), updated_at = now()
  WHERE id = p_order;
  UPDATE public.payments SET status = 'cancelled', updated_at = now() WHERE order_id = p_order AND status = 'created';
  PERFORM public.notify_user(o.user_id, 'order_cancelled', 'Order ' || o.order_number || ' cancelled',
    COALESCE(p_reason,'Cancelled at your request.'), p_order);

  RETURN jsonb_build_object('ok', true, 'order_number', o.order_number);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cancel_order(uuid,text) FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid,text) TO authenticated;

-- PAYMENT RESULT (server-side only)
CREATE OR REPLACE FUNCTION public.apply_payment_result(p_order uuid, p_status public.payment_status, p_session text, p_intent text, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o RECORD;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o IS NULL THEN RETURN; END IF;

  UPDATE public.payments SET status = p_status, session_id = COALESCE(p_session, session_id),
    payment_intent = COALESCE(p_intent, payment_intent), failure_reason = p_reason, updated_at = now()
  WHERE order_id = p_order;

  IF p_status = 'succeeded' THEN
    IF o.status = 'pending_payment' THEN
      UPDATE public.orders SET status = 'paid', updated_at = now() WHERE id = p_order;
      PERFORM public.notify_user(o.user_id, 'payment_succeeded', 'Payment received',
        'Payment for ' || o.order_number || ' was successful.', p_order);
      INSERT INTO public.notifications (audience, type, title, body, order_id)
      VALUES ('admin','new_order','New paid order ' || o.order_number, 'Total ' || o.total::text, p_order);
    END IF;
  ELSIF p_status IN ('failed','cancelled') THEN
    IF o.status = 'pending_payment' THEN
      PERFORM public.release_reservations(p_order, 'payment_' || p_status::text);
      UPDATE public.orders SET status = CASE WHEN p_status = 'failed' THEN 'payment_failed'::public.order_status ELSE 'cancelled'::public.order_status END,
        cancelled_at = now(), cancel_reason = COALESCE(p_reason, 'Payment ' || p_status::text), updated_at = now()
      WHERE id = p_order;
      PERFORM public.notify_user(o.user_id, 'payment_' || p_status::text, 'Payment ' || p_status::text,
        'Order ' || o.order_number || ' was not completed. Stock has been released.', p_order);
    END IF;
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.apply_payment_result(uuid, public.payment_status, text, text, text) FROM anon, authenticated, PUBLIC;

-- EXPIRE STALE HOLDS
CREATE OR REPLACE FUNCTION public.expire_stale_reservations()
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r RECORD; n int := 0;
BEGIN
  FOR r IN SELECT DISTINCT o.id FROM public.orders o
           JOIN public.stock_reservations s ON s.order_id = o.id
           WHERE o.status = 'pending_payment' AND s.released = false AND s.expires_at < now()
  LOOP
    PERFORM public.release_reservations(r.id, 'reservation_expired');
    UPDATE public.orders SET status = 'cancelled', cancel_reason = 'Checkout expired', cancelled_at = now(), updated_at = now()
    WHERE id = r.id;
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.expire_stale_reservations() FROM anon, authenticated, PUBLIC;

-- ORDER STATUS UPDATE (admin) with notification
CREATE OR REPLACE FUNCTION public.notify_order_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('shipped','delivered','processing') THEN
    PERFORM public.notify_user(NEW.user_id, 'order_' || NEW.status::text,
      'Order ' || NEW.order_number || ' ' || NEW.status::text,
      'Your order status changed to ' || NEW.status::text || '.', NEW.id);
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER trg_order_status AFTER UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.notify_order_status();