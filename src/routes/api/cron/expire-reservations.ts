import { createFileRoute } from "@tanstack/react-router";

// Protected cron endpoint for expiring stale reservations.
// Guard: CRON_SECRET header must match the env var.
// Call this from an external scheduler (e.g. pg_cron, Vercel Cron, GitHub Actions).
// Example: GET /api/cron/expire-reservations with header X-Cron-Secret: <secret>
export const Route = createFileRoute("/api/cron/expire-reservations")({
  component: () => null,
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = process.env["CRON_SECRET"];
        if (!secret) {
          return new Response("Cron not configured", { status: 503 });
        }
        const provided = request.headers.get("x-cron-secret") ?? "";
        if (provided !== secret) {
          return new Response("Unauthorized", { status: 401 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.rpc("expire_stale_reservations");
        if (error) {
          console.error("[cron] expire_stale_reservations failed:", error.message);
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        return new Response(JSON.stringify({ expired: data ?? 0 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
