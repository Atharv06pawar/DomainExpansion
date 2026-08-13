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
    product_name: "Test",
    product_slug: "test",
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
});
