import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { cartTotal, useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductArtwork } from "@/components/product-tile";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Domain Expansion" },
      { name: "description", content: "Confirm your shipping address and place your Domain Expansion order." },
      { property: "og:title", content: "Checkout — Domain Expansion" },
      { property: "og:description", content: "Confirm shipping and place your order." },
    ],
  }),
  component: Checkout,
});

type Address = {
  full_name: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
};

const EMPTY: Address = { full_name: "", phone: "", line1: "", city: "", state: "", pincode: "" };

function Checkout() {
  const { user, loading } = useAuth();
  const { data: lines } = useCart();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [address, setAddress] = useState<Address>(EMPTY);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("full_name, phone, address")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        const saved = (data.address ?? {}) as Partial<Address>;
        setAddress((prev) => ({
          ...prev,
          ...saved,
          full_name: saved.full_name ?? data.full_name ?? "",
          phone: saved.phone ?? data.phone ?? "",
        }));
      });
  }, [user]);

  if (!loading && !user) {
    return (
      <div className="py-32 text-center">
        <h1 className="font-display text-3xl">Sign in to check out</h1>
        <Link
          to="/auth"
          search={{ next: "/checkout" }}
          className="mt-3 inline-block text-sm underline underline-offset-4"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const subtotal = cartTotal(lines);

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data: orderId, error } = await supabase.rpc("place_order", {
        p_address: address as unknown as Record<string, string>,
      });
      if (error) throw error;
      await supabase
        .from("profiles")
        .update({ address: address as unknown as Record<string, string>, full_name: address.full_name, phone: address.phone })
        .eq("id", user!.id);
      qc.invalidateQueries({ queryKey: ["cart", user?.id] });
      qc.invalidateQueries({ queryKey: ["orders"] });

      // Redirect to Stripe Checkout. If session creation fails, fall back to the
      // order page — stock is reserved and the customer can retry payment later.
      const sessionResult = await supabase.auth.getSession();
      const token = "session" in sessionResult.data && sessionResult.data.session
        ? sessionResult.data.session.access_token
        : null;
      let stripeUrl: string | null = null;
      if (token) {
        try {
          const res = await fetch("/api/payment", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ orderId }),
          });
          if (res.ok) {
            const payload = await res.json() as { url?: string };
            stripeUrl = payload.url ?? null;
          }
        } catch {
          // ignore — fall back to order page below
        }
      }

      if (stripeUrl) {
        window.location.href = stripeUrl;
      } else {
        toast.success("Order placed — stock reserved");
        navigate({ to: "/orders/$id", params: { id: orderId as string }, search: { payment: undefined } });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place the order");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-6 py-12 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <h1 className="font-display text-4xl">Checkout</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Placing the order locks stock for 30 minutes while payment completes.
        </p>
        <form onSubmit={placeOrder} className="mt-8 space-y-4">
          <Field id="full_name" label="Full name" value={address.full_name} onChange={(v) => setAddress({ ...address, full_name: v })} />
          <Field id="phone" label="Phone" value={address.phone} onChange={(v) => setAddress({ ...address, phone: v })} />
          <Field id="line1" label="Address" value={address.line1} onChange={(v) => setAddress({ ...address, line1: v })} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="city" label="City" value={address.city} onChange={(v) => setAddress({ ...address, city: v })} />
            <Field id="state" label="State" value={address.state} onChange={(v) => setAddress({ ...address, state: v })} />
            <Field id="pincode" label="PIN code" value={address.pincode} onChange={(v) => setAddress({ ...address, pincode: v })} />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={busy || !lines?.length}>
            {busy ? "Reserving stock…" : `Place order · ${inr(subtotal)}`}
          </Button>
        </form>
      </div>

      <aside className="h-fit rounded-lg border border-border p-6">
        <h2 className="text-xs uppercase tracking-widest text-muted-foreground">Order summary</h2>
        <div className="mt-4 space-y-3">
          {(lines ?? []).map((l) => (
            <div key={l.id} className="flex items-center gap-3 text-sm">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-border bg-muted">
                {l.image_url ? (
                  <img src={l.image_url} alt={l.product_name} className="h-full w-full object-cover" />
                ) : (
                  <ProductArtwork seed={l.product_slug} label={l.product_name} className="h-full w-full" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{l.product_name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {[l.size, l.color].filter(Boolean).join(" · ") || "Standard"} × {l.qty}
                </p>
              </div>
              <span className="shrink-0 text-xs font-medium">{inr(l.price * l.qty)}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-between border-t border-border pt-4">
          <span className="text-sm">Total</span>
          <span className="font-display text-2xl">{inr(subtotal)}</span>
        </div>
      </aside>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} required />
    </div>
  );
}
