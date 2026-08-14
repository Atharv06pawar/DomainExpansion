import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { useCartMutations } from "@/lib/cart";
import { inr, shortDate } from "@/lib/format";
import { ProductArtwork } from "@/components/product-tile";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/product/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — Domain Expansion` },
      { name: "description", content: "Product details, live stock and reviews at Domain Expansion." },
      { property: "og:title", content: `${params.slug.replace(/-/g, " ")} — Domain Expansion` },
      { property: "og:description", content: "Product details, live stock and reviews." },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { add } = useCartMutations();
  const [variantId, setVariantId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, slug, brand, description, base_price, image_url, rating, specs, tags, product_variants(id, sku, size, color, price, stock)",
        )
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ["reviews", data?.id],
    enabled: Boolean(data?.id),
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("reviews")
        .select("id, author_name, rating, body, sentiment, created_at")
        .eq("product_id", data!.id)
        .order("created_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return rows;
    },
  });

  if (isLoading) {
    return <p className="py-32 text-center text-sm text-muted-foreground">Loading…</p>;
  }
  if (!data) {
    return (
      <div className="py-32 text-center">
        <p className="text-sm text-muted-foreground">That product doesn't exist.</p>
        <Link to="/shop" className="mt-4 inline-block underline underline-offset-4">
          Back to shop
        </Link>
      </div>
    );
  }

  const variants = [...(data.product_variants ?? [])].sort((a, b) =>
    `${a.size ?? ""}${a.color ?? ""}`.localeCompare(`${b.size ?? ""}${b.color ?? ""}`),
  );
  const selected = variants.find((v) => v.id === variantId) ?? variants[0];
  const specs = (data.specs ?? {}) as Record<string, string>;

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <Link to="/shop" className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground">
        ← Catalogue
      </Link>

      <div className="mt-6 grid gap-12 lg:grid-cols-2">
        <div className="aspect-4/5 overflow-hidden rounded-lg border border-border">
          {data.image_url && !imgError ? (
            <img
              src={data.image_url}
              alt={data.name}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <ProductArtwork seed={data.slug} label={data.name} className="h-full w-full" />
          )}
        </div>

        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{data.brand}</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">{data.name}</h1>
          <p className="mt-3 text-lg">{inr(selected?.price ?? data.base_price)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            ★ {Number(data.rating).toFixed(1)} · {reviews?.length ?? 0} reviews
          </p>

          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{data.description}</p>

          <div className="mt-8">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Options</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {variants.map((v) => {
                const label = [v.size, v.color].filter(Boolean).join(" · ") || v.sku;
                const active = selected?.id === v.id;
                return (
                  <button
                    key={v.id}
                    disabled={v.stock <= 0}
                    onClick={() => setVariantId(v.id)}
                    className={`rounded-md border px-3 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      active ? "border-foreground bg-foreground text-background" : "border-border hover:bg-accent"
                    }`}
                  >
                    {label}
                    {v.stock <= 0 && " · sold out"}
                  </button>
                );
              })}
            </div>
            {selected && (
              <p className="mt-3 text-xs text-muted-foreground">
                {selected.stock <= 0
                  ? "Out of stock"
                  : selected.stock <= 5
                    ? `Only ${selected.stock} left`
                    : `${selected.stock} in stock`}
              </p>
            )}
          </div>

          <div className="mt-8 flex gap-3">
            <Button
              size="lg"
              disabled={!selected || selected.stock <= 0 || add.isPending}
              onClick={() => {
                if (!user) {
                  navigate({ to: "/auth", search: { next: `/product/${slug}` } });
                  return;
                }
                add.mutate(
                  { variantId: selected!.id },
                  {
                    onSuccess: () => toast.success("Added to cart"),
                    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
                  },
                );
              }}
            >
              {add.isPending ? "Adding…" : "Add to cart"}
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate({ to: "/cart" })}>
              View cart
            </Button>
          </div>

          {Object.keys(specs).length > 0 && (
            <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-border pt-6 text-sm">
              {Object.entries(specs).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs uppercase tracking-widest text-muted-foreground">{k}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {(reviews ?? []).length > 0 && (
        <section className="mt-20 border-t border-border pt-10">
          <h2 className="font-display text-2xl">What buyers say</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {(reviews ?? []).map((r) => (
              <div key={r.id} className="rounded-lg border border-border p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm">{r.author_name ?? "Verified buyer"}</p>
                  <span className="text-xs text-muted-foreground">{shortDate(r.created_at)}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{"★".repeat(r.rating)}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
