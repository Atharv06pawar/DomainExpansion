import { describe, it, expect } from "vitest";
import { cartTotal } from "../cart";
import type { CartLine } from "../cart";

function line(overrides: Partial<CartLine> = {}): CartLine {
  return {
    id: "1",
    qty: 1,
    variant_id: "v1",
    price: 100,
    stock: 10,
    size: null,
    color: null,
    product_name: "Test Product",
    product_slug: "test-product",
    image_url: null,
    ...overrides,
  };
}

describe("cartTotal", () => {
  it("returns 0 for empty array", () => {
    expect(cartTotal([])).toBe(0);
  });

  it("returns 0 for undefined", () => {
    expect(cartTotal(undefined)).toBe(0);
  });

  it("calculates a single line", () => {
    expect(cartTotal([line({ price: 500, qty: 2 })])).toBe(1000);
  });

  it("sums multiple lines", () => {
    const lines = [
      line({ price: 200, qty: 3 }),
      line({ id: "2", price: 150, qty: 1 }),
      line({ id: "3", price: 50, qty: 4 }),
    ];
    expect(cartTotal(lines)).toBe(600 + 150 + 200);
  });

  it("handles decimal prices without floating-point surprise", () => {
    const result = cartTotal([line({ price: 99.99, qty: 3 })]);
    expect(result).toBeCloseTo(299.97, 2);
  });

  it("handles qty of 0", () => {
    expect(cartTotal([line({ price: 500, qty: 0 })])).toBe(0);
  });

  it("handles a single high-value product (laptop)", () => {
    expect(cartTotal([line({ price: 74999, qty: 1 })])).toBe(74999);
  });

  it("handles multiple high-value items", () => {
    const lines = [
      line({ price: 74999, qty: 1 }),
      line({ id: "2", price: 18999, qty: 2 }),
    ];
    expect(cartTotal(lines)).toBe(74999 + 18999 * 2);
  });

  it("handles large quantities", () => {
    expect(cartTotal([line({ price: 799, qty: 100 })])).toBe(79900);
  });
});

// ── CartLine type contract tests ─────────────────────────────────────────────
describe("CartLine interface", () => {
  it("requires product_name and product_slug", () => {
    const cartLine: CartLine = {
      id: "abc",
      qty: 2,
      variant_id: "var-1",
      price: 1299,
      stock: 5,
      size: "M",
      color: "Black",
      product_name: "Classic Cotton Tee",
      product_slug: "classic-cotton-tee",
      image_url: "https://example.com/image.jpg",
    };
    expect(cartLine.product_name).toBe("Classic Cotton Tee");
    expect(cartLine.product_slug).toBe("classic-cotton-tee");
  });

  it("allows optional image_url to be null", () => {
    const cartLine = line({ image_url: null });
    expect(cartLine.image_url).toBeNull();
  });

  it("allows optional image_url to be undefined", () => {
    const cartLine: CartLine = {
      id: "2",
      qty: 1,
      variant_id: "v2",
      price: 100,
      stock: 5,
      size: null,
      color: null,
      product_name: "Test",
      product_slug: "test",
    };
    expect(cartLine.image_url).toBeUndefined();
  });
});
