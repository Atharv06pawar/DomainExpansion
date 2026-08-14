import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ProductTile, type TileProduct } from "@/components/product-tile";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Domain Expansion — AI-assisted store for small businesses" },
      {
        name: "description",
        content:
          "Browse apparel, electronics and accessories, then ask the Domain Expansion assistant to find, track or cancel an order in plain language.",
      },
      { property: "og:title", content: "Domain Expansion — AI-assisted store" },
      {
        property: "og:description",
        content: "A storefront with a real AI commerce assistant wired to live inventory.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: featured } = useQuery({
    queryKey: ["featured"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("slug, name, brand, base_price, image_url, rating")
        .eq("is_active", true)
        .order("rating", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data as TileProduct[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("slug, name, description")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  return (
    <div>
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-20">
        <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">
          Inventory-aware commerce
        </p>
        <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl">
          A small store that answers back.
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted-foreground">
          Domain Expansion pairs a fast catalogue with an assistant that reads live stock, finds your orders
          and cancels them for you — with every action logged and policy-checked.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/shop"
            className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Browse the catalogue
          </Link>
          <Link
            to="/orders"
            className="rounded-md border border-border px-5 py-2.5 text-sm hover:bg-accent"
          >
            Track an order
          </Link>
        </div>
      </section>

      <section className="rule-top">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-px bg-border sm:grid-cols-3">
          {(categories ?? []).map((c) => (
            <Link
              key={c.slug}
              to="/shop"
              search={{ cat: c.slug }}
              className="group bg-background p-8 transition-colors hover:bg-accent"
            >
              <h2 className="font-display text-2xl">{c.name}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>
              <span className="mt-4 inline-block text-xs uppercase tracking-widest text-muted-foreground group-hover:text-foreground">
                Shop →
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-display text-3xl">Highest rated</h2>
          <Link to="/shop" className="text-sm text-muted-foreground hover:text-foreground">
            All products →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {(featured ?? []).map((p) => (
            <ProductTile key={p.slug} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
