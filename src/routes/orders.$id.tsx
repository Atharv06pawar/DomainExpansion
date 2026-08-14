import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { inr, timeStamp, STATUS_LABEL, STATUS_TONE } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ProductArtwork } from "@/components/product-tile";

export const Route = createFileRoute("/orders/$id")({
  head: () => ({
    meta: [
      { title: "Order details — Domain Expansion" },
      { name: "description", content: "Live status, items and cancellation for your Domain Expansion order." },
      { property: "og:title", content: "Order details — Domain Expansion" },
      { property: "og:description", content: "Live order status and cancellation." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>) => ({
    payment: (s["payment"] as string | undefined) ?? undefined,
  }),
  component: OrderDetail,
});

const CANCELLABLE = ["pending_payment", "paid", "processing"];

function OrderDetail() {
  const { id } = Route.useParams();
  const { payment: paymentParam } = Route.useSearch();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, order_number, status, subtotal, total, placed_at, cancelled_at, cancel_reason, shipping_address, order_items(id, product_name, variant_label, qty, unit_price, product_variants(products(image_url, slug))), payments(status, provider, created_at)",
        )
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`order-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${id}` },
        () => {
          qc.invalidateQueries({ queryKey: ["order", id] });
          qc.invalidateQueries({ queryKey: ["orders"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, user, qc]);

  if (isLoading) return <p className="py-32 text-center text-sm text-muted-foreground">Loading…</p>;
  if (!data)
    return (
      <div className="py-32 text-center">
        <p className="text-sm text-muted-foreground">Order not found.</p>
        <Link to="/orders" className="mt-3 inline-block underline underline-offset-4">
          All orders
        </Link>
      </div>
    );

  const address = (data.shipping_address ?? {}) as Record<string, string>;

  const cancel = async () => {
    setBusy(true);
    try {
      const { data: result, error } = await supabase.rpc("cancel_order", {
        p_order: id,
        p_reason: "Cancelled by customer",
      });
      if (error) throw error;
      const res = result as { ok?: boolean; error?: string };
      if (!res?.ok) throw new Error(res?.error ?? "Could not cancel");
      toast.success("Order cancelled and stock restored");
      qc.invalidateQueries({ queryKey: ["order", id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not cancel");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <Link to="/orders" className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">
        ← Orders
      </Link>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl">{data.order_number}</h1>
        <span className={`rounded-full border px-3 py-1 text-xs ${STATUS_TONE[data.status] ?? ""}`}>
          {STATUS_LABEL[data.status] ?? data.status}
        </span>
      </div>
      {paymentParam === "success" && (
        <p className="mt-3 rounded-lg bg-success/10 px-4 py-2 text-sm text-success">
          Payment received — your order is confirmed.
        </p>
      )}
      {paymentParam === "cancelled" && (
        <p className="mt-3 rounded-lg bg-muted px-4 py-2 text-sm text-muted-foreground">
          Payment was not completed. Your stock reservation is held for 20 minutes.
        </p>
      )}
      <p className="mt-2 text-sm text-muted-foreground">Placed {timeStamp(data.placed_at)}</p>
      {data.cancel_reason && (
        <p className="mt-1 text-sm text-destructive">{data.cancel_reason}</p>
      )}

      <div className="mt-8 divide-y divide-border border-y border-border">
        {(data.order_items ?? []).map((i) => {
          const pv = i.product_variants as unknown as { products: { image_url: string | null; slug: string } } | null;
          const imgUrl = pv?.products?.image_url;
          const slug = pv?.products?.slug ?? i.product_name.toLowerCase().replace(/\s+/g, "-");
          return (
            <div key={i.id} className="flex items-center gap-4 py-4 text-sm">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                {imgUrl ? (
                  <img src={imgUrl} alt={i.product_name} className="h-full w-full object-cover" />
                ) : (
                  <ProductArtwork seed={slug} label={i.product_name} className="h-full w-full" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{i.product_name}</p>
                <p className="text-xs text-muted-foreground">
                  {i.variant_label ?? "Standard"} × {i.qty}
                </p>
              </div>
              <span className="font-medium">{inr(Number(i.unit_price) * i.qty)}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex justify-between">
        <span className="text-sm">Total</span>
        <span className="font-display text-2xl">{inr(data.total)}</span>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        <div className="rounded-lg border border-border p-5">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Shipping to</p>
          <p className="mt-2 text-sm">{address['full_name']}</p>
          <p className="text-sm text-muted-foreground">
            {[address['line1'], address['city'], address['state'], address['pincode']]
              .filter(Boolean)
              .join(", ")}
          </p>
          {address['phone'] && <p className="text-sm text-muted-foreground">{address['phone']}</p>}
        </div>
        <div className="rounded-lg border border-border p-5">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Payment</p>
          {(data.payments ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Awaiting payment</p>
          ) : (
            (data.payments ?? []).map((p, idx) => (
              <p key={idx} className="mt-2 text-sm">
                {p.provider} · {p.status}
              </p>
            ))
          )}
        </div>
      </div>

      {CANCELLABLE.includes(data.status) && (
        <div className="mt-10 rounded-lg border border-border p-5">
          <p className="text-sm">Need to cancel?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Stock is returned to inventory immediately. You can also ask the assistant to do it.
          </p>
          <Button variant="outline" className="mt-4" disabled={busy} onClick={cancel}>
            {busy ? "Cancelling…" : "Cancel order"}
          </Button>
        </div>
      )}
    </div>
  );
}
