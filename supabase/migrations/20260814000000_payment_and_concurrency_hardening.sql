-- Fix 1: make apply_payment_result idempotent.
-- The payments UPDATE previously ran before the status guard, so a replayed
-- 'failed' webhook after a 'succeeded' one would flip payments.status back to
-- 'failed' while orders.status stayed 'paid'. Now both updates live inside
-- their respective status branches, and the succeeded branch is additionally
-- protected by AND status <> 'succeeded'.
CREATE OR REPLACE FUNCTION public.apply_payment_result(
  p_order   uuid,
  p_status  public.payment_status,
  p_session text,
  p_intent  text,
  p_reason  text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o RECORD;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o IS NULL THEN RETURN; END IF;

  IF p_status = 'succeeded' THEN
    IF o.status = 'pending_payment' THEN
      UPDATE public.payments
        SET status = 'succeeded',
            session_id     = COALESCE(NULLIF(p_session,''), session_id),
            payment_intent = COALESCE(NULLIF(p_intent,''),  payment_intent),
            failure_reason = NULL,
            updated_at     = now()
      WHERE order_id = p_order
        AND status <> 'succeeded';
      UPDATE public.orders SET status = 'paid', updated_at = now() WHERE id = p_order;
      PERFORM public.notify_user(o.user_id, 'payment_succeeded', 'Payment received',
        'Payment for ' || o.order_number || ' was successful.', p_order);
      INSERT INTO public.notifications (audience, type, title, body, order_id)
      VALUES ('admin','new_order','New paid order ' || o.order_number, 'Total ' || o.total::text, p_order);
    END IF;

  ELSIF p_status IN ('failed','cancelled') THEN
    IF o.status = 'pending_payment' THEN
      UPDATE public.payments
        SET status         = p_status,
            session_id     = COALESCE(NULLIF(p_session,''), session_id),
            payment_intent = COALESCE(NULLIF(p_intent,''),  payment_intent),
            failure_reason = NULLIF(p_reason,''),
            updated_at     = now()
      WHERE order_id = p_order;
      PERFORM public.release_reservations(p_order, 'payment_' || p_status::text);
      UPDATE public.orders
        SET status       = CASE WHEN p_status = 'failed'
                                THEN 'payment_failed'::public.order_status
                                ELSE 'cancelled'::public.order_status END,
            cancelled_at = now(),
            cancel_reason = COALESCE(NULLIF(p_reason,''), 'Payment ' || p_status::text),
            updated_at   = now()
      WHERE id = p_order;
      PERFORM public.notify_user(o.user_id, 'payment_' || p_status::text,
        'Payment ' || p_status::text,
        'Order ' || o.order_number || ' was not completed. Stock has been released.', p_order);
    END IF;
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.apply_payment_result(uuid, public.payment_status, text, text, text)
  FROM anon, authenticated, PUBLIC;

-- Fix 2: lock the cart row in place_order to prevent double-submit from the
-- same session creating two orders from one cart.
CREATE OR REPLACE FUNCTION public.place_order(p_address jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user  uuid := auth.uid();
  v_cart  uuid;
  v_order uuid;
  v_total numeric(12,2) := 0;
  r       RECORD;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;

  -- Lock the cart row first to block concurrent double-submits.
  SELECT id INTO v_cart FROM public.carts WHERE user_id = v_user FOR UPDATE;
  IF v_cart IS NULL THEN RAISE EXCEPTION 'cart_empty'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.cart_items WHERE cart_id = v_cart) THEN
    RAISE EXCEPTION 'cart_empty';
  END IF;

  INSERT INTO public.orders (user_id, shipping_address)
  VALUES (v_user, COALESCE(p_address, '{}'::jsonb))
  RETURNING id INTO v_order;

  FOR r IN
    SELECT ci.variant_id, ci.qty, v.price, v.stock, v.sku, v.size, v.color,
           p.name AS product_name, p.id AS product_id, p.image_url
    FROM   public.cart_items ci
    JOIN   public.product_variants v ON v.id = ci.variant_id
    JOIN   public.products p ON p.id = v.product_id
    WHERE  ci.cart_id = v_cart
    ORDER BY ci.variant_id
    FOR UPDATE OF v
  LOOP
    IF r.stock < r.qty THEN
      RAISE EXCEPTION 'out_of_stock:%', r.product_name;
    END IF;

    UPDATE public.product_variants SET stock = stock - r.qty WHERE id = r.variant_id;

    INSERT INTO public.inventory_ledger (variant_id, delta, reason, order_id, actor)
    VALUES (r.variant_id, -r.qty, 'reservation', v_order, v_user);

    INSERT INTO public.stock_reservations (order_id, variant_id, qty)
    VALUES (v_order, r.variant_id, r.qty);

    INSERT INTO public.order_items
      (order_id, variant_id, product_id, product_name, variant_label, image_url, unit_price, qty)
    VALUES
      (v_order, r.variant_id, r.product_id, r.product_name,
       NULLIF(trim(both ' / ' FROM concat_ws(' / ', r.color, r.size)), ''),
       r.image_url, r.price, r.qty);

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
GRANT  EXECUTE ON FUNCTION public.place_order(jsonb) TO authenticated;

-- Fix 3: grant service_role permission to call expire_stale_reservations
-- so the cron HTTP endpoint (which uses supabaseAdmin) can invoke it.
GRANT EXECUTE ON FUNCTION public.expire_stale_reservations() TO service_role;
