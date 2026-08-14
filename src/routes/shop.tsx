import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ProductTile, type TileProduct } from "@/components/product-tile";
import { Input } from "@/components/ui/input";

/** Strip characters that corrupt PostgREST filter expressions. */
function sanitizeQ(raw: string): string {
  return raw.replace(/[,.()`*\\%]/g, "").trim();
}

type ShopSearch = {
  q?: string | undefined;
  cat?: string | undefined;
  sort?: string | undefined;
};

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop the catalogue — Domain Expansion" },
      {
        name: "description",
        content:
          "Search and filter Domain Expansion's apparel, electronics and accessories with live stock levels.",
      },
      { property: "og:title", content: "Shop the catalogue — Domain Expansion" },
      { property: "og:description", content: "Live-stock catalogue across three categories." },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): ShopSearch => {
    const out: ShopSearch = {};
    if (typeof search['q'] === "string" && search['q']) out.q = search['q'];
    if (typeof search['cat'] === "string" && search['cat']) out.cat = search['cat'];
    if (typeof search['sort'] === "string" && search['sort']) out.sort = search['sort'];
    return out;
  },
  component: Shop,
});

const SORTS = [
  { key: "featured", label: "Featured" },
  { key: "price-asc", label: "Price ↑" },
  { key: "price-desc", label: "Price ↓" },
  { key: "rating", label: "Top rated" },
];

function Shop() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shop" });
  // Local state for the raw input so we can debounce before writing to the URL.
  const [inputValue, setInputValue] = useState(search.q ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setSearch = (patch: ShopSearch) =>
    navigate({ search: (prev: ShopSearch) => ({ ...prev, ...patch }) });

  // Sync input when URL changes externally (e.g. browser back/forward).
  useEffect(() => {
    setInputValue(search.q ?? "");
  }, [search.q]);

  const handleSearchInput = (raw: string) => {
    setInputValue(raw);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSearch({ q: raw || undefined });
    }, 300);
  };

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, slug, name")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: products, isLoading } = useQuery({
    queryKey: ["products", search, categories?.length],
    queryFn: async () => {
      let query = supabase
        .from("products")
        .select("slug, name, brand, base_price, image_url, rating, category_id")
        .eq("is_active", true);

      if (search.q) {
        const safe = sanitizeQ(search.q);
        if (safe) {
          query = query.or(
            `name.ilike.%${safe}%,description.ilike.%${safe}%,brand.ilike.%${safe}%`,
          );
        }
      }
      if (search.cat) {
        const cat = (categories ?? []).find((c) => c.slug === search.cat);
        if (cat) query = query.eq("category_id", cat.id);
      }
      if (search.sort === "price-asc") query = query.order("base_price");
      else if (search.sort === "price-desc") query = query.order("base_price", { ascending: false });
      else query = query.order("rating", { ascending: false });

      const { data, error } = await query.limit(60);
      if (error) throw error;
      return data as TileProduct[];
    },
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="font-display text-4xl">Catalogue</h1>

      <div className="mt-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={inputValue}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder="Search products, brands, materials…"
            className="pl-9"
            aria-label="Search products"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <FilterChip
            active={!search.cat}
            onClick={() => setSearch({ cat: undefined })}
            label="All"
          />
          {(categories ?? []).map((c) => (
            <FilterChip
              key={c.slug}
              active={search.cat === c.slug}
              onClick={() => setSearch({ cat: c.slug })}
              label={c.name}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {SORTS.map((s) => (
          <FilterChip
            key={s.key}
            active={(search.sort ?? "featured") === s.key}
            onClick={() => setSearch({ sort: s.key === "featured" ? undefined : s.key })}
            label={s.label}
          />
        ))}
      </div>

      {isLoading ? (
        <p className="py-24 text-center text-sm text-muted-foreground">Loading catalogue…</p>
      ) : (products ?? []).length === 0 ? (
        <p className="py-24 text-center text-sm text-muted-foreground">
          Nothing matched. Try a different search.
        </p>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {(products ?? []).map((p) => (
            <ProductTile key={p.slug} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function FilterChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs transition-colors ${
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}
