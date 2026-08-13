import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { inr, timeStamp, STATUS_LABEL, STATUS_TONE } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin console — Kanda" },
      { name: "description", content: "Manage Kanda inventory, orders and the AI action audit trail." },
      { property: "og:title", content: "Admin console — Kanda" },
      { property: "og:description", content: "Inventory, orders and AI audit trail." },
    ],
  }),
  component: Admin,
});

const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "payment_failed",
];

function Admin() {
  const { isAdmin, loading, user } = useAuth();

  if (loading) return <p className="py-32 text-center text-sm text-muted-foreground">Loading…</p>;

  if (!user || !isAdmin) {
    return (
      <div className="py-32 text-center">
        <h1 className="font-display text-3xl">Admins only</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This console is restricted.{" "}
          <Link to="/" className="underline underline-offset-4">
            Go home
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="font-display text-4xl">Admin console</h1>
      <Tabs defaultValue="overview" className="mt-8">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="ai">AI audit</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-8">
          <Overview />
        </TabsContent>
        <TabsContent value="inventory" className="mt-8">
          <Inventory />
        </TabsContent>
        <TabsContent value="orders" className="mt-8">
          <OrdersAdmin />
        </TabsContent>
        <TabsContent value="ai" className="mt-8">
          <AiAudit />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Overview() {
  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const [orders, variants, ai] = await Promise.all([
        supabase.from("orders").select("status, total"),
        supabase.from("product_variants").select("stock, low_stock_threshold"),
        supabase.from("ai_action_log").select("outcome"),
      ]);
      const orderRows = orders.data ?? [];
      const variantRows = variants.data ?? [];
      const aiRows = ai.data ?? [];
      return {
        revenue: orderRows
          .filter((o) => !["cancelled", "payment_failed", "pending_payment"].includes(o.status))
          .reduce((sum, o) => sum + Number(o.total), 0),
        orders: orderRows.length,
        lowStock: variantRows.filter((v) => v.stock <= v.low_stock_threshold).length,
        outOfStock: variantRows.filter((v) => v.stock <= 0).length,
        aiActions: aiRows.length,
        aiDenied: aiRows.filter((a) => a.outcome === "denied").length,
      };
    },
  });

  const cards = [
    { label: "Revenue", value: inr(data?.revenue ?? 0) },
    { label: "Orders", value: String(data?.orders ?? 0) },
    { label: "Low stock SKUs", value: String(data?.lowStock ?? 0) },
    { label: "Out of stock", value: String(data?.outOfStock ?? 0) },
    { label: "AI actions", value: String(data?.aiActions ?? 0) },
    { label: "AI denied", value: String(data?.aiDenied ?? 0) },
  ];

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-3">
      {cards.map((c) => (
        <div key={c.label} className="bg-background p-6">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{c.label}</p>
          <p className="mt-2 font-display text-3xl">{c.value}</p>
        </div>
      ))}
    </div>
  );
}

function Inventory() {
  const qc = useQueryClient();
  const [edits, setEdits] = useState<Record<string, string>>({});

  const { data } = useQuery({
    queryKey: ["admin-inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .select("id, sku, size, color, price, stock, low_stock_threshold, products(name, slug)")
        .order("stock");
      if (error) throw error;
      return data;
    },
  });

  const save = async (id: string, current: number) => {
    const next = Number(edits[id]);
    if (!Number.isFinite(next) || next < 0) return;
    const { error } = await supabase.from("product_variants").update({ stock: next }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await supabase.from("inventory_ledger").insert({
      variant_id: id,
      delta: next - current,
      reason: "admin_adjustment",
    });
    toast.success("Stock updated");
    setEdits((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    qc.invalidateQueries({ queryKey: ["admin-inventory"] });
    qc.invalidateQueries({ queryKey: ["admin-overview"] });
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-left text-xs uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Product</th>
            <th className="px-4 py-3">SKU</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3">Stock</th>
            <th className="px-4 py-3">Set</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((v) => {
            const product = v.products as unknown as { name: string; slug: string };
            const low = v.stock <= v.low_stock_threshold;
            return (
              <tr key={v.id} className="border-b border-border/60 last:border-0">
                <td className="px-4 py-3">
                  {product.name}
                  <span className="block text-xs text-muted-foreground">
                    {[v.size, v.color].filter(Boolean).join(" · ")}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{v.sku}</td>
                <td className="px-4 py-3">{inr(v.price)}</td>
                <td className={`px-4 py-3 ${low ? "text-destructive" : ""}`}>
                  {v.stock}
                  {low && " · low"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Input
                      className="h-8 w-20"
                      value={edits[v.id] ?? ""}
                      placeholder={String(v.stock)}
                      onChange={(e) => setEdits({ ...edits, [v.id]: e.target.value })}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!edits[v.id]}
                      onClick={() => save(v.id, v.stock)}
                    >
                      Save
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function OrdersAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, status, total, placed_at, user_id")
        .order("placed_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: status as never })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Order updated");
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-left text-xs uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Order</th>
            <th className="px-4 py-3">Placed</th>
            <th className="px-4 py-3">Total</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((o) => (
            <tr key={o.id} className="border-b border-border/60 last:border-0">
              <td className="px-4 py-3">
                <Link to="/orders/$id" params={{ id: o.id }} className="hover:underline">
                  {o.order_number}
                </Link>
              </td>
              <td className="px-4 py-3 text-xs text-muted-foreground">{timeStamp(o.placed_at)}</td>
              <td className="px-4 py-3">{inr(o.total)}</td>
              <td className="px-4 py-3">
                <Select value={o.status} onValueChange={(v) => setStatus(o.id, v)}>
                  <SelectTrigger className="h-8 w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_LABEL[s] ?? s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AiAudit() {
  const { data } = useQuery({
    queryKey: ["admin-ai"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_action_log")
        .select("id, tool, outcome, risk, reason, latency_ms, model, created_at, args")
        .order("created_at", { ascending: false })
        .limit(80);
      if (error) throw error;
      return data;
    },
  });

  if ((data ?? []).length === 0) {
    return (
      <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
        No assistant activity recorded yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-left text-xs uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-4 py-3">When</th>
            <th className="px-4 py-3">Tool</th>
            <th className="px-4 py-3">Risk</th>
            <th className="px-4 py-3">Outcome</th>
            <th className="px-4 py-3">Detail</th>
            <th className="px-4 py-3">Latency</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((row) => (
            <tr key={row.id} className="border-b border-border/60 last:border-0">
              <td className="px-4 py-3 text-xs text-muted-foreground">{timeStamp(row.created_at)}</td>
              <td className="px-4 py-3">{row.tool ?? "—"}</td>
              <td className="px-4 py-3 text-xs">{row.risk ?? "—"}</td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] ${
                    row.outcome === "denied" || row.outcome === "blocked"
                      ? STATUS_TONE['cancelled']
                      : STATUS_TONE['delivered']
                  }`}
                >
                  {row.outcome}
                </span>
              </td>
              <td className="max-w-xs truncate px-4 py-3 text-xs text-muted-foreground">
                {row.reason ?? JSON.stringify(row.args)}
              </td>
              <td className="px-4 py-3 text-xs text-muted-foreground">
                {row.latency_ms ? `${row.latency_ms} ms` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
