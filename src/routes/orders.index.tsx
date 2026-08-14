import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { inr, shortDate, STATUS_LABEL, STATUS_TONE } from "@/lib/format";

export const Route = createFileRoute("/orders/")({
  head: () => ({
    meta: [
      { title: "Your orders — Domain Expansion" },
      { name: "description", content: "Track the status of every Domain Expansion order you've placed." },
      { property: "og:title", content: "Your orders — Domain Expansion" },
      { property: "og:description", content: "Track your Domain Expansion orders in real time." },
    ],
  }),
  component: Orders,
});

function Orders() {
  const { user, loading } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["orders", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, status, total, placed_at, order_items(qty)")
        .order("placed_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (!loading && !user) {
    return (
      <div className="py-32 text-center">
        <h1 className="font-display text-3xl">Sign in to see your orders</h1>
        <Link
          to="/auth"
          search={{ next: "/orders" }}
          className="mt-3 inline-block text-sm underline underline-offset-4"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-display text-4xl">Orders</h1>
      {isLoading ? (
        <p className="py-20 text-center text-sm text-muted-foreground">Loading…</p>
      ) : (data ?? []).length === 0 ? (
        <p className="py-20 text-center text-sm text-muted-foreground">
          No orders yet.{" "}
          <Link to="/shop" className="underline underline-offset-4">
            Start shopping
          </Link>
        </p>
      ) : (
        <div className="mt-8 divide-y divide-border border-y border-border">
          {(data ?? []).map((o) => (
            <Link
              key={o.id}
              to="/orders/$id"
              params={{ id: o.id }}
              search={{ payment: undefined }}
              className="flex items-center gap-4 py-5 transition-colors hover:bg-accent/40"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm">{o.order_number}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {shortDate(o.placed_at)} ·{" "}
                  {(o.order_items ?? []).reduce((n, i) => n + i.qty, 0)} items
                </p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-[11px] ${STATUS_TONE[o.status] ?? ""}`}>
                {STATUS_LABEL[o.status] ?? o.status}
              </span>
              <span className="w-24 text-right text-sm">{inr(o.total)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
