import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/payment")({
  component: () => null,
  server: {
    handlers: {
      POST: async ({ request }) => {
        const json = (body: unknown, status = 200) =>
          new Response(JSON.stringify(body), {
            status,
            headers: { "Content-Type": "application/json" },
          });

        // --- auth ---
        const authHeader = request.headers.get("authorization") ?? "";
        const token = authHeader.replace(/^Bearer\s+/i, "");
        if (!token) return json({ error: "Unauthorized" }, 401);

        const SUPABASE_URL = process.env["SUPABASE_URL"]!;
        const SUPABASE_ANON_KEY = process.env["SUPABASE_ANON_KEY"]!;
        const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
          global: {
            headers: {
              apikey: SUPABASE_ANON_KEY,
              Authorization: `Bearer ${token}`,
            },
          },
          auth: { persistSession: false, autoRefreshToken: false },
        });

        const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
        if (authErr || !user) return json({ error: "Unauthorized" }, 401);

        // --- validate body ---
        const body = await request.json().catch(() => null);
        const parsed = z.object({ orderId: z.string().uuid() }).safeParse(body);
        if (!parsed.success) return json({ error: "Invalid request" }, 400);
        const { orderId } = parsed.data;

        // --- load order (RLS enforces ownership) ---
        const { data: order, error: orderErr } = await supabase
          .from("orders")
          .select("id, order_number, status, total, currency, order_items(product_name, variant_label, qty, unit_price)")
          .eq("id", orderId)
          .maybeSingle();

        if (orderErr || !order) return json({ error: "Order not found" }, 404);
        if (order.status !== "pending_payment")
          return json({ error: "Order is not awaiting payment" }, 409);

        // --- build Stripe session ---
        const stripeKey = process.env["STRIPE_SECRET_KEY"];
        if (!stripeKey) return json({ error: "Payment not configured" }, 503);
        const stripe = new Stripe(stripeKey, { apiVersion: "2025-02-24.acacia" });

        const appUrl = process.env["APP_URL"] ?? "http://localhost:3000";

        const items = (order.order_items ?? []).filter((i) => i.unit_price != null);
        if (items.length === 0) return json({ error: "Order has no items" }, 422);

        const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = items.map((i) => {
          const productData: Stripe.Checkout.SessionCreateParams.LineItem.PriceData.ProductData = {
            name: i.product_name,
          };
          if (i.variant_label) productData.description = i.variant_label;
          return {
            price_data: {
              currency: "inr",
              unit_amount: Math.round(Number(i.unit_price) * 100),
              product_data: productData,
            },
            quantity: i.qty,
          };
        });

        const session = await stripe.checkout.sessions.create({
          mode: "payment",
          payment_method_types: ["card"],
          line_items,
          client_reference_id: orderId,
          metadata: { order_id: orderId, user_id: user.id },
          success_url: `${appUrl}/orders/${orderId}?payment=success`,
          cancel_url: `${appUrl}/orders/${orderId}?payment=cancelled`,
        });

        // Persist session_id so webhook can look up the order idempotently
        await supabase
          .from("payments")
          .update({ session_id: session.id })
          .eq("order_id", orderId)
          .is("session_id", null);

        return json({ url: session.url });
      },
    },
  },
});
