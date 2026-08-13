import { createFileRoute } from "@tanstack/react-router";
import Stripe from "stripe";

export const Route = createFileRoute("/api/webhook")({
  component: () => null,
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ok = () => new Response("ok", { status: 200 });
        const fail = (msg: string, status = 400) => new Response(msg, { status });

        const stripeKey = process.env["STRIPE_SECRET_KEY"];
        const webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"];
        if (!stripeKey || !webhookSecret) return fail("Payment not configured", 503);

        const stripe = new Stripe(stripeKey, { apiVersion: "2025-02-24.acacia" });

        // Raw body required for signature verification — never parse as JSON first.
        const rawBody = await request.text();
        const sig = request.headers.get("stripe-signature") ?? "";

        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
        } catch {
          return fail("Invalid signature");
        }

        // Service-role client — apply_payment_result is REVOKE'd from authenticated.
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const applyResult = async (
          orderId: string,
          status: "succeeded" | "failed" | "cancelled",
          sessionId: string | null | undefined,
          intentId: string | null | undefined,
          reason: string | null | undefined,
        ) => {
          await supabaseAdmin.rpc("apply_payment_result", {
            p_order: orderId,
            p_status: status,
            p_session: sessionId ?? "",
            p_intent: intentId ?? "",
            p_reason: reason ?? "",
          });
        };

        switch (event.type) {
          case "checkout.session.completed": {
            const session = event.data.object as Stripe.Checkout.Session;
            const orderId = session.metadata?.["order_id"] ?? session.client_reference_id;
            if (!orderId) break;
            await applyResult(
              orderId,
              "succeeded",
              session.id,
              typeof session.payment_intent === "string" ? session.payment_intent : null,
              null,
            );
            break;
          }

          case "checkout.session.expired": {
            const session = event.data.object as Stripe.Checkout.Session;
            const orderId = session.metadata?.["order_id"] ?? session.client_reference_id;
            if (!orderId) break;
            await applyResult(orderId, "cancelled", session.id, null, "Checkout session expired");
            break;
          }

          case "payment_intent.payment_failed": {
            const intent = event.data.object as Stripe.PaymentIntent;
            // Look up order via payments.payment_intent
            const { data: payment } = await supabaseAdmin
              .from("payments")
              .select("order_id")
              .eq("payment_intent", intent.id)
              .maybeSingle();
            if (!payment) break;
            const reason = intent.last_payment_error?.message ?? "Payment failed";
            await applyResult(payment.order_id, "failed", null, intent.id, reason);
            break;
          }

          default:
            break;
        }

        // Always 200 so Stripe stops retrying on handled events.
        return ok();
      },
    },
  },
});
