import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { inr, timeStamp, STATUS_LABEL, STATUS_TONE } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductArtwork } from "@/components/product-tile";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin console — Domain Expansion" },
      { name: "description", content: "Manage Domain Expansion inventory, orders and the AI action audit trail." },
      { property: "og:title", content: "Admin console — Domain Expansion" },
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
        <TabsList className="flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="products">Products</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="ai">AI audit</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-8"><Overview /></TabsContent>
        <TabsContent value="inventory" className="mt-8"><Inventory /></TabsContent>
        <TabsContent value="products" className="mt-8"><Products /></TabsContent>
        <TabsContent value="categories" className="mt-8"><Categories /></TabsContent>
        <TabsContent value="customers" className="mt-8"><Customers /></TabsContent>
        <TabsContent value="orders" className="mt-8"><OrdersAdmin /></TabsContent>
        <TabsContent value="ai" className="mt-8"><AiAudit /></TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------
function Overview() {
  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const [orders, variants, ai] = await Promise.all([
        supabase.from("orders").select("status, total"),
        supabase.from("product_variants").select("stock, low_stock_threshold"),
        supabase.from("ai_action_log").select("outcome, cost_usd"),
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
        aiSpendUsd: aiRows.reduce((sum, a) => sum + Number(a.cost_usd ?? 0), 0),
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
    { label: "AI spend (USD)", value: `$${(data?.aiSpendUsd ?? 0).toFixed(4)}` },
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

// ---------------------------------------------------------------------------
// Inventory (stock edit only)
// ---------------------------------------------------------------------------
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
    if (error) { toast.error(error.message); return; }
    await supabase.from("inventory_ledger").insert({ variant_id: id, delta: next - current, reason: "admin_adjustment" });
    toast.success("Stock updated");
    setEdits((prev) => { const copy = { ...prev }; delete copy[id]; return copy; });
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
                  <span className="block text-xs text-muted-foreground">{[v.size, v.color].filter(Boolean).join(" · ")}</span>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{v.sku}</td>
                <td className="px-4 py-3">{inr(v.price)}</td>
                <td className={`px-4 py-3 ${low ? "text-destructive" : ""}`}>{v.stock}{low && " · low"}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Input className="h-8 w-20" value={edits[v.id] ?? ""} placeholder={String(v.stock)} onChange={(e) => setEdits({ ...edits, [v.id]: e.target.value })} />
                    <Button size="sm" variant="outline" disabled={!edits[v.id]} onClick={() => save(v.id, v.stock)}>Save</Button>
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

// ---------------------------------------------------------------------------
// Products CRUD
// ---------------------------------------------------------------------------
type ProductRow = { id: string; name: string; slug: string; brand: string | null; base_price: number; is_active: boolean; category_id: string | null; description: string; image_url: string | null };
type VariantRow = { id?: string; sku: string; size: string; color: string; price: string; stock: string };
const EMPTY_VARIANT: VariantRow = { sku: "", size: "", color: "", price: "", stock: "0" };

function Products() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", brand: "", base_price: "", description: "", image_url: "", category_id: "" });
  const [variants, setVariants] = useState<VariantRow[]>([{ ...EMPTY_VARIANT }]);

  const { data: categories } = useQuery({ queryKey: ["admin-categories-list"], queryFn: async () => { const { data } = await supabase.from("categories").select("id, name").order("name"); return data ?? []; } });

  const { data } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, slug, brand, base_price, is_active, category_id, description, image_url").order("name");
      if (error) throw error;
      return data as ProductRow[];
    },
  });

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", slug: "", brand: "", base_price: "", description: "", image_url: "", category_id: "" });
    setVariants([{ ...EMPTY_VARIANT }]);
    setOpen(true);
  };

  const openEdit = async (p: ProductRow) => {
    setEditing(p);
    setForm({ name: p.name, slug: p.slug, brand: p.brand ?? "", base_price: String(p.base_price), description: p.description, image_url: p.image_url ?? "", category_id: p.category_id ?? "" });
    const { data: vdata } = await supabase.from("product_variants").select("id, sku, size, color, price, stock").eq("product_id", p.id);
    setVariants((vdata ?? []).map((v) => ({ id: v.id, sku: v.sku, size: v.size ?? "", color: v.color ?? "", price: String(v.price), stock: String(v.stock) })));
    setOpen(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload = { name: form.name, slug: form.slug || form.name.toLowerCase().replace(/\s+/g, "-"), brand: form.brand || null, base_price: Number(form.base_price) || 0, description: form.description, image_url: form.image_url || null, category_id: form.category_id || null };
      let productId = editing?.id;
      if (editing) {
        const { error } = await supabase.from("products").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select("id").single();
        if (error) throw error;
        productId = data.id;
      }
      for (const v of variants) {
        if (!v.sku) continue;
        const vPayload = { product_id: productId!, sku: v.sku, size: v.size || null, color: v.color || null, price: Number(v.price) || 0, stock: Number(v.stock) || 0 };
        if (v.id) {
          await supabase.from("product_variants").update(vPayload).eq("id", v.id);
        } else {
          await supabase.from("product_variants").insert(vPayload);
        }
      }
    },
    onSuccess: () => { toast.success("Saved"); setOpen(false); qc.invalidateQueries({ queryKey: ["admin-products"] }); qc.invalidateQueries({ queryKey: ["admin-inventory"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  const del = async (id: string) => {
    if (!confirm("Delete this product and all its variants?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["admin-inventory"] });
  };

  return (
    <>
      <div className="mb-4 flex justify-end"><Button onClick={openNew}>+ New product</Button></div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3">Base price</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((p) => (
              <tr key={p.id} className="border-b border-border/60 last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-muted">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <ProductArtwork seed={p.slug} label={p.name} className="h-full w-full" />
                      )}
                    </div>
                    <span className="font-medium">{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{p.brand ?? "—"}</td>
                <td className="px-4 py-3">{inr(p.base_price)}</td>
                <td className="px-4 py-3">{p.is_active ? "Yes" : "No"}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(p)}>Edit</Button>
                    <Button size="sm" variant="outline" className="text-destructive" onClick={() => del(p.id)}>Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit product" : "New product"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Slug (auto-fill)</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder={form.name.toLowerCase().replace(/\s+/g, "-")} /></div>
              <div className="space-y-1.5"><Label>Brand</Label><Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>Base price (₹)</Label><Input type="number" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} /></div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                  <SelectTrigger><SelectValue placeholder="— none —" /></SelectTrigger>
                  <SelectContent>
                    {(categories ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Image URL</Label><Input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
            </div>
            <div className="space-y-1.5"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>

            <p className="pt-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">Variants</p>
            {variants.map((v, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 text-xs">
                <Input placeholder="SKU" value={v.sku} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, sku: e.target.value } : x))} />
                <Input placeholder="Size" value={v.size} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, size: e.target.value } : x))} />
                <Input placeholder="Color" value={v.color} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, color: e.target.value } : x))} />
                <Input placeholder="₹ price" type="number" value={v.price} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, price: e.target.value } : x))} />
                <Input placeholder="Stock" type="number" value={v.stock} onChange={(e) => setVariants(variants.map((x, j) => j === i ? { ...x, stock: e.target.value } : x))} />
              </div>
            ))}
            <Button type="button" size="sm" variant="outline" onClick={() => setVariants([...variants, { ...EMPTY_VARIANT }])}>+ Add variant</Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------------------------------------------------------------------------
// Categories CRUD
// ---------------------------------------------------------------------------
type CategoryRow = { id: string; name: string; slug: string; description: string | null; sort_order: number };

function Categories() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", description: "", sort_order: "0" });

  const { data } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("id, name, slug, description, sort_order").order("sort_order");
      if (error) throw error;
      return data as CategoryRow[];
    },
  });

  const openNew = () => { setEditing(null); setForm({ name: "", slug: "", description: "", sort_order: "0" }); setOpen(true); };
  const openEdit = (c: CategoryRow) => { setEditing(c); setForm({ name: c.name, slug: c.slug, description: c.description ?? "", sort_order: String(c.sort_order) }); setOpen(true); };

  const save = useMutation({
    mutationFn: async () => {
      const payload = { name: form.name, slug: form.slug || form.name.toLowerCase().replace(/\s+/g, "-"), description: form.description || null, sort_order: Number(form.sort_order) || 0 };
      if (editing) {
        const { error } = await supabase.from("categories").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("categories").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success("Saved"); setOpen(false); qc.invalidateQueries({ queryKey: ["admin-categories"] }); qc.invalidateQueries({ queryKey: ["admin-categories-list"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Save failed"),
  });

  const del = async (id: string) => {
    if (!confirm("Delete this category? Products using it will become uncategorised.")) return;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["admin-categories"] });
    qc.invalidateQueries({ queryKey: ["admin-categories-list"] });
  };

  return (
    <>
      <div className="mb-4 flex justify-end"><Button onClick={openNew}>+ New category</Button></div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((c) => (
              <tr key={c.id} className="border-b border-border/60 last:border-0">
                <td className="px-4 py-3">{c.name}</td>
                <td className="px-4 py-3 text-muted-foreground text-xs">{c.slug}</td>
                <td className="px-4 py-3">{c.sort_order}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(c)}>Edit</Button>
                    <Button size="sm" variant="outline" className="text-destructive" onClick={() => del(c.id)}>Delete</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit category" : "New category"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Slug (auto-fill)</Label><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder={form.name.toLowerCase().replace(/\s+/g, "-")} /></div>
            <div className="space-y-1.5"><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Sort order</Label><Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------
function Customers() {
  const { data } = useQuery({
    queryKey: ["admin-customers"],
    queryFn: async () => {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("id, email, full_name, phone, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const { data: orderAgg } = await supabase
        .from("orders")
        .select("user_id, total, status");
      const byUser: Record<string, { count: number; ltv: number }> = {};
      for (const o of orderAgg ?? []) {
        if (!["cancelled", "payment_failed", "pending_payment"].includes(o.status)) {
          byUser[o.user_id] = byUser[o.user_id] ?? { count: 0, ltv: 0 };
          byUser[o.user_id]!.count += 1;
          byUser[o.user_id]!.ltv += Number(o.total);
        }
      }
      return (profiles ?? []).map((p) => ({ ...p, ...( byUser[p.id] ?? { count: 0, ltv: 0 }) }));
    },
  });

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-left text-xs uppercase tracking-widest text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Orders</th>
            <th className="px-4 py-3">Lifetime value</th>
            <th className="px-4 py-3">Joined</th>
          </tr>
        </thead>
        <tbody>
          {(data ?? []).map((c) => (
            <tr key={c.id} className="border-b border-border/60 last:border-0">
              <td className="px-4 py-3">{c.full_name ?? "—"}</td>
              <td className="px-4 py-3 text-xs text-muted-foreground">{c.email ?? "—"}</td>
              <td className="px-4 py-3">{c.count}</td>
              <td className="px-4 py-3">{inr(c.ltv)}</td>
              <td className="px-4 py-3 text-xs text-muted-foreground">{timeStamp(c.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Orders (admin)
// ---------------------------------------------------------------------------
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
    const { error } = await supabase.from("orders").update({ status: status as never }).eq("id", id);
    if (error) { toast.error(error.message); return; }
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
                <Link to="/orders/$id" params={{ id: o.id }} search={{ payment: undefined }} className="hover:underline">
                  {o.order_number}
                </Link>
              </td>
              <td className="px-4 py-3 text-xs text-muted-foreground">{timeStamp(o.placed_at)}</td>
              <td className="px-4 py-3">{inr(o.total)}</td>
              <td className="px-4 py-3">
                <Select value={o.status} onValueChange={(v) => setStatus(o.id, v)}>
                  <SelectTrigger className="h-8 w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ORDER_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>{STATUS_LABEL[s] ?? s}</SelectItem>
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

// ---------------------------------------------------------------------------
// AI Audit
// ---------------------------------------------------------------------------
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
                <span className={`rounded-full border px-2 py-0.5 text-[11px] ${row.outcome === "denied" || row.outcome === "blocked" ? STATUS_TONE['cancelled'] : STATUS_TONE['delivered']}`}>
                  {row.outcome}
                </span>
              </td>
              <td className="max-w-xs truncate px-4 py-3 text-xs text-muted-foreground">{row.reason ?? JSON.stringify(row.args)}</td>
              <td className="px-4 py-3 text-xs text-muted-foreground">{row.latency_ms ? `${row.latency_ms} ms` : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
