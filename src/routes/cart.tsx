import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/use-auth";
import { cartTotal, useCart, useCartMutations } from "@/lib/cart";
import { inr } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ProductArtwork } from "@/components/product-tile";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your cart — Domain Expansion" },
      { name: "description", content: "Review the items in your Domain Expansion cart before checkout." },
      { property: "og:title", content: "Your cart — Domain Expansion" },
      { property: "og:description", content: "Review your Domain Expansion cart before checkout." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { user, loading } = useAuth();
  const { data: lines, isLoading } = useCart();
  const { setQty, remove } = useCartMutations();
  const navigate = useNavigate();

  if (!loading && !user) {
    return (
      <Empty
        title="Sign in to view your cart"
        action={
          <Link to="/auth" search={{ next: "/cart" }} className="underline underline-offset-4">
            Sign in
          </Link>
        }
      />
    );
  }

  if (isLoading) return <p className="py-32 text-center text-sm text-muted-foreground">Loading…</p>;

  if (!lines || lines.length === 0) {
    return (
      <Empty
        title="Your cart is empty"
        action={
          <Link to="/shop" className="underline underline-offset-4">
            Browse the catalogue
          </Link>
        }
      />
    );
  }

  const subtotal = cartTotal(lines);

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-display text-4xl">Cart</h1>
      <div className="mt-8 divide-y divide-border border-y border-border">
        {lines.map((l) => (
          <div key={l.id} className="flex items-center gap-4 py-5">
            <Link to="/product/$slug" params={{ slug: l.product_slug }} className="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
              {l.image_url ? (
                <img src={l.image_url} alt={l.product_name} className="h-full w-full object-cover" />
              ) : (
                <ProductArtwork seed={l.product_slug} label={l.product_name} className="h-full w-full" />
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                to="/product/$slug"
                params={{ slug: l.product_slug }}
                className="text-sm font-medium hover:underline"
              >
                {l.product_name}
              </Link>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {[l.size, l.color].filter(Boolean).join(" · ") || "Standard"} · {inr(l.price)}
              </p>
              {l.qty > l.stock && (
                <p className="mt-1 text-xs text-destructive">Only {l.stock} left in stock</p>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-md border border-border">
              <button
                aria-label="Decrease quantity"
                className="p-2 hover:bg-accent"
                onClick={() => setQty.mutate({ id: l.id, qty: l.qty - 1 })}
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-6 text-center text-sm">{l.qty}</span>
              <button
                aria-label="Increase quantity"
                className="p-2 hover:bg-accent disabled:opacity-40"
                disabled={l.qty >= l.stock}
                onClick={() => setQty.mutate({ id: l.id, qty: l.qty + 1 })}
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            <p className="w-24 text-right text-sm">{inr(l.price * l.qty)}</p>
            <button
              aria-label="Remove item"
              className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-destructive"
              onClick={() => remove.mutate(l.id)}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Subtotal</p>
          <p className="font-display text-3xl">{inr(subtotal)}</p>
        </div>
        <Button size="lg" onClick={() => navigate({ to: "/checkout" })}>
          Checkout
        </Button>
      </div>
    </div>
  );
}

function Empty({ title, action }: { title: string; action: React.ReactNode }) {
  return (
    <div className="py-32 text-center">
      <h1 className="font-display text-3xl">{title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{action}</p>
    </div>
  );
}
