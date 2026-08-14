import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { inr, tileHue } from "@/lib/format";

export type TileProduct = {
  slug: string;
  name: string;
  brand: string | null;
  base_price: number | string;
  image_url?: string | null;
  rating?: number | string | null;
};

export function ProductArtwork({
  seed,
  label,
  className = "",
}: {
  seed: string;
  label: string;
  className?: string;
}) {
  const hue = tileHue(seed);
  const initials = label
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{
        backgroundImage: `linear-gradient(150deg, oklch(0.9 0.05 ${hue}), oklch(0.82 0.07 ${(hue + 40) % 360}))`,
      }}
      aria-hidden="true"
    >
      <span
        className="font-display text-4xl tracking-tight opacity-40"
        style={{ color: `oklch(0.3 0.08 ${hue})` }}
      >
        {initials}
      </span>
    </div>
  );
}

export function ProductTile({ product }: { product: TileProduct }) {
  const [imgError, setImgError] = useState(false);

  return (
    <Link
      to="/product/$slug"
      params={{ slug: product.slug }}
      className="group block focus:outline-none"
    >
      <div className="relative aspect-4/5 overflow-hidden rounded-lg border border-border">
        {product.image_url && !imgError ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <ProductArtwork
            seed={product.slug}
            label={product.name}
            className="h-full w-full transition-transform duration-500 group-hover:scale-105"
          />
        )}
      </div>
      <div className="mt-3 space-y-0.5">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{product.brand}</p>
        <h3 className="text-base leading-snug group-hover:underline underline-offset-4">
          {product.name}
        </h3>
        <p className="text-sm text-muted-foreground">{inr(product.base_price)}</p>
      </div>
    </Link>
  );
}
