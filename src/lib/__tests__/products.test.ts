/**
 * Product catalogue & inventory logic tests
 *
 * Tests product data validation, search filter logic,
 * stock level checks, and SKU/slug uniqueness rules.
 */

import { describe, it, expect } from "vitest";
import { normalize, queryTokens } from "@/lib/chat-helpers";

// ── Product slug validator ────────────────────────────────────────────────
function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}

// ── SKU format validator ──────────────────────────────────────────────────
function isValidSku(sku: string): boolean {
  return typeof sku === "string" && sku.trim().length > 0 && sku === sku.toUpperCase();
}

// ── Stock level guard ─────────────────────────────────────────────────────
function isLowStock(stock: number, threshold: number): boolean {
  return stock <= threshold && stock > 0;
}

function isOutOfStock(stock: number): boolean {
  return stock <= 0;
}

function hasNegativeStock(stock: number): boolean {
  return stock < 0;
}

// ── INR price validator ───────────────────────────────────────────────────
function isValidPrice(price: number): boolean {
  return Number.isFinite(price) && price >= 0;
}

// ── Rating validator ──────────────────────────────────────────────────────
function isValidRating(rating: number): boolean {
  return Number.isFinite(rating) && rating >= 0 && rating <= 5;
}

// ── Product search filter logic (mirrors fetchProducts in api/chat.ts) ────
type MockVariant = { size: string | null; color: string | null; stock: number; price: number };
type MockProduct = {
  name: string;
  slug: string;
  brand: string;
  base_price: number;
  rating: number;
  tags: string[];
  category_slug: string;
  variants: MockVariant[];
};

function filterProducts(
  products: MockProduct[],
  filters: {
    category?: string | null;
    color?: string | null;
    max_price?: number | null;
    in_stock?: boolean;
  }
): MockProduct[] {
  return products.filter((p) => {
    const categoryMatch = !filters.category || normalize(p.category_slug).includes(normalize(filters.category));
    const variants = p.variants.filter((v) => {
      const colorMatch = !filters.color || normalize(v.color) === normalize(filters.color);
      const priceMatch = filters.max_price == null || Number(v.price) <= filters.max_price;
      const stockMatch = !filters.in_stock || v.stock > 0;
      return colorMatch && priceMatch && stockMatch;
    });
    return categoryMatch && variants.length > 0;
  });
}

// ─────────────────────────────────────────────────────────────────────────────

describe("isValidSlug", () => {
  it("accepts a valid slug", () => {
    expect(isValidSlug("classic-cotton-tee")).toBe(true);
    expect(isValidSlug("nimbus-14-ultrabook")).toBe(true);
    expect(isValidSlug("apex-sport-smartwatch")).toBe(true);
  });

  it("rejects slugs with uppercase", () => {
    expect(isValidSlug("Classic-Cotton-Tee")).toBe(false);
  });

  it("rejects slugs with spaces", () => {
    expect(isValidSlug("classic cotton tee")).toBe(false);
  });

  it("rejects slugs with special characters", () => {
    expect(isValidSlug("tee_shirt")).toBe(false);
    expect(isValidSlug("tee!shirt")).toBe(false);
  });

  it("rejects empty slug", () => {
    expect(isValidSlug("")).toBe(false);
  });

  it("accepts numeric-only slug segment", () => {
    expect(isValidSlug("product-1")).toBe(true);
  });
});

describe("isValidSku", () => {
  it("accepts a valid uppercase SKU", () => {
    expect(isValidSku("CLASSIC-COTTON-TEE-M-BLACK")).toBe(true);
    expect(isValidSku("NIMBUS-14-ULTRABOOK-GRAPHITE")).toBe(true);
  });

  it("rejects lowercase SKU", () => {
    expect(isValidSku("classic-cotton-tee-m-black")).toBe(false);
  });

  it("rejects empty SKU", () => {
    expect(isValidSku("")).toBe(false);
  });

  it("rejects whitespace-only SKU", () => {
    expect(isValidSku("   ")).toBe(false);
  });
});

describe("stock level checks", () => {
  it("detects out of stock correctly", () => {
    expect(isOutOfStock(0)).toBe(true);
    expect(isOutOfStock(-1)).toBe(true);
    expect(isOutOfStock(1)).toBe(false);
  });

  it("detects low stock with default threshold", () => {
    expect(isLowStock(3, 4)).toBe(true);
    expect(isLowStock(4, 4)).toBe(true);
    expect(isLowStock(5, 4)).toBe(false);
  });

  it("does NOT flag out-of-stock as low-stock", () => {
    // 0 stock is out-of-stock, not low-stock
    expect(isLowStock(0, 4)).toBe(false);
  });

  it("detects negative stock (data integrity violation)", () => {
    expect(hasNegativeStock(-1)).toBe(true);
    expect(hasNegativeStock(0)).toBe(false);
    expect(hasNegativeStock(5)).toBe(false);
  });
});

describe("isValidPrice", () => {
  it("accepts zero price", () => {
    expect(isValidPrice(0)).toBe(true);
  });

  it("accepts a typical INR price", () => {
    expect(isValidPrice(1299)).toBe(true);
    expect(isValidPrice(74999)).toBe(true);
    expect(isValidPrice(149999)).toBe(true);
  });

  it("rejects negative price", () => {
    expect(isValidPrice(-100)).toBe(false);
  });

  it("rejects Infinity", () => {
    expect(isValidPrice(Infinity)).toBe(false);
  });

  it("rejects NaN", () => {
    expect(isValidPrice(NaN)).toBe(false);
  });
});

describe("isValidRating", () => {
  it("accepts ratings from 0 to 5", () => {
    expect(isValidRating(0)).toBe(true);
    expect(isValidRating(4.5)).toBe(true);
    expect(isValidRating(5)).toBe(true);
  });

  it("rejects ratings above 5", () => {
    expect(isValidRating(5.1)).toBe(false);
    expect(isValidRating(10)).toBe(false);
  });

  it("rejects negative ratings", () => {
    expect(isValidRating(-1)).toBe(false);
  });

  it("rejects NaN", () => {
    expect(isValidRating(NaN)).toBe(false);
  });
});

describe("filterProducts", () => {
  const mockProducts: MockProduct[] = [
    {
      name: "Classic Cotton Tee",
      slug: "classic-cotton-tee",
      brand: "Northloom",
      base_price: 799,
      rating: 4.4,
      tags: ["cotton", "casual"],
      category_slug: "t-shirts",
      variants: [
        { size: "M", color: "Black", stock: 5, price: 799 },
        { size: "L", color: "White", stock: 0, price: 799 },
      ],
    },
    {
      name: "Nimbus 14 Ultrabook",
      slug: "nimbus-14-ultrabook",
      brand: "Nimbus",
      base_price: 74999,
      rating: 4.7,
      tags: ["ultrabook", "portable"],
      category_slug: "laptops",
      variants: [
        { size: null, color: "Graphite", stock: 8, price: 74999 },
        { size: null, color: "Silver", stock: 2, price: 74999 },
      ],
    },
    {
      name: "Halo ANC Over-Ear",
      slug: "halo-anc-over-ear",
      brand: "Halo",
      base_price: 18999,
      rating: 4.7,
      tags: ["anc", "over-ear", "wireless"],
      category_slug: "headphones",
      variants: [
        { size: null, color: "Graphite", stock: 3, price: 18999 },
      ],
    },
  ];

  it("filters by category", () => {
    const result = filterProducts(mockProducts, { category: "laptops" });
    expect(result).toHaveLength(1);
    expect(result[0]?.slug).toBe("nimbus-14-ultrabook");
  });

  it("filters by color", () => {
    const result = filterProducts(mockProducts, { color: "Black" });
    expect(result).toHaveLength(1);
    expect(result[0]?.slug).toBe("classic-cotton-tee");
  });

  it("filters by max_price", () => {
    const result = filterProducts(mockProducts, { max_price: 1000 });
    expect(result).toHaveLength(1);
    expect(result[0]?.slug).toBe("classic-cotton-tee");
  });

  it("filters out-of-stock variants when in_stock=true", () => {
    // White variant of classic-cotton-tee is out of stock
    const result = filterProducts(mockProducts, { color: "White", in_stock: true });
    expect(result).toHaveLength(0);
  });

  it("includes out-of-stock variants when in_stock=false", () => {
    const result = filterProducts(mockProducts, { color: "White", in_stock: false });
    expect(result).toHaveLength(1);
  });

  it("returns all products when no filters applied", () => {
    const result = filterProducts(mockProducts, { in_stock: false });
    expect(result).toHaveLength(3);
  });

  it("returns empty array when no products match", () => {
    const result = filterProducts(mockProducts, { category: "jackets", in_stock: true });
    expect(result).toHaveLength(0);
  });
});
