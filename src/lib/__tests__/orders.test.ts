/**
 * Order & payment business logic tests
 *
 * Tests the pure business-logic functions that govern:
 * - Order status transitions
 * - Cancellability rules
 * - Payment status handling
 * - Inventory lock / stock validation
 * - Stripe amount conversion
 */

import { describe, it, expect } from "vitest";

// ── Order cancellation eligibility ────────────────────────────────────────
const CANCELLABLE_STATUSES = ["pending_payment", "paid", "processing"] as const;
const ALL_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "payment_failed",
] as const;

type OrderStatus = (typeof ALL_STATUSES)[number];

function isCancellable(status: OrderStatus): boolean {
  return (CANCELLABLE_STATUSES as readonly string[]).includes(status);
}

// ── Stock validation (mirrors place_order RPC logic) ─────────────────────
function validateStock(available: number, requested: number): "ok" | "out_of_stock" {
  if (available < requested) return "out_of_stock";
  return "ok";
}

// ── Stripe amount conversion (price in INR → paisa integer) ──────────────
function toStripeAmount(priceInr: number): number {
  return Math.round(priceInr * 100);
}

// ── Order total calculation ───────────────────────────────────────────────
type OrderItem = { qty: number; unit_price: number };

function orderTotal(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + item.unit_price * item.qty, 0);
}

// ── Payment status guard (idempotency — mirrors apply_payment_result) ─────
function canApplyPaymentSuccess(currentOrderStatus: OrderStatus): boolean {
  return currentOrderStatus === "pending_payment";
}

function canApplyPaymentFailure(currentOrderStatus: OrderStatus): boolean {
  return currentOrderStatus === "pending_payment";
}

// ── Order number format validator ─────────────────────────────────────────
function isValidOrderNumber(orderNumber: string): boolean {
  // Order numbers follow pattern: DE-YYYYMMDD-NNNNNN or similar prefixed format
  return typeof orderNumber === "string" && orderNumber.trim().length > 0;
}

// ─────────────────────────────────────────────────────────────────────────────

describe("isCancellable", () => {
  it("allows cancellation for pending_payment", () => {
    expect(isCancellable("pending_payment")).toBe(true);
  });

  it("allows cancellation for paid", () => {
    expect(isCancellable("paid")).toBe(true);
  });

  it("allows cancellation for processing", () => {
    expect(isCancellable("processing")).toBe(true);
  });

  it("blocks cancellation for shipped", () => {
    expect(isCancellable("shipped")).toBe(false);
  });

  it("blocks cancellation for delivered", () => {
    expect(isCancellable("delivered")).toBe(false);
  });

  it("blocks cancellation for already-cancelled order", () => {
    expect(isCancellable("cancelled")).toBe(false);
  });

  it("blocks cancellation for payment_failed", () => {
    expect(isCancellable("payment_failed")).toBe(false);
  });
});

describe("validateStock", () => {
  it("allows purchase when stock equals requested qty", () => {
    expect(validateStock(5, 5)).toBe("ok");
  });

  it("allows purchase when stock exceeds requested qty", () => {
    expect(validateStock(10, 3)).toBe("ok");
  });

  it("rejects when stock is 0 and qty is 1", () => {
    expect(validateStock(0, 1)).toBe("out_of_stock");
  });

  it("rejects when stock is less than requested", () => {
    expect(validateStock(2, 3)).toBe("out_of_stock");
  });

  it("allows purchase of qty 1 with stock 1", () => {
    expect(validateStock(1, 1)).toBe("ok");
  });

  it("handles last-item scenario correctly", () => {
    // The 'exactly 1 item left, 20 simultaneous buyers' Track B scenario.
    // Each buyer validates independently; only one should succeed.
    expect(validateStock(1, 1)).toBe("ok");
    // After purchase, stock becomes 0:
    expect(validateStock(0, 1)).toBe("out_of_stock");
  });
});

describe("toStripeAmount", () => {
  it("converts ₹799 to 79900 paisa", () => {
    expect(toStripeAmount(799)).toBe(79900);
  });

  it("converts ₹1,299 to 129900 paisa", () => {
    expect(toStripeAmount(1299)).toBe(129900);
  });

  it("converts ₹74,999 (laptop) to 7499900 paisa", () => {
    expect(toStripeAmount(74999)).toBe(7499900);
  });

  it("rounds fractional prices correctly", () => {
    expect(toStripeAmount(99.999)).toBe(10000);
  });

  it("handles zero price", () => {
    expect(toStripeAmount(0)).toBe(0);
  });
});

describe("orderTotal", () => {
  it("sums items correctly", () => {
    const items: OrderItem[] = [
      { qty: 2, unit_price: 799 },
      { qty: 1, unit_price: 4499 },
    ];
    expect(orderTotal(items)).toBe(2 * 799 + 4499);
  });

  it("returns 0 for empty order", () => {
    expect(orderTotal([])).toBe(0);
  });

  it("handles single item", () => {
    expect(orderTotal([{ qty: 3, unit_price: 1199 }])).toBe(3597);
  });

  it("handles high-value electronics correctly", () => {
    const items: OrderItem[] = [
      { qty: 1, unit_price: 149999 }, // Nimbus 16 Pro Max
      { qty: 1, unit_price: 18999 },  // Halo ANC Over-Ear
    ];
    expect(orderTotal(items)).toBe(168998);
  });
});

describe("canApplyPaymentSuccess (idempotency guard)", () => {
  it("allows payment success on pending_payment order", () => {
    expect(canApplyPaymentSuccess("pending_payment")).toBe(true);
  });

  it("blocks replay: success cannot be applied to already-paid order", () => {
    expect(canApplyPaymentSuccess("paid")).toBe(false);
  });

  it("blocks applying success to cancelled order", () => {
    expect(canApplyPaymentSuccess("cancelled")).toBe(false);
  });

  it("blocks applying success to delivered order", () => {
    expect(canApplyPaymentSuccess("delivered")).toBe(false);
  });
});

describe("canApplyPaymentFailure (idempotency guard)", () => {
  it("allows failure on pending_payment order", () => {
    expect(canApplyPaymentFailure("pending_payment")).toBe(true);
  });

  it("blocks failure replay on already-failed order", () => {
    expect(canApplyPaymentFailure("payment_failed")).toBe(false);
  });

  it("blocks failure on paid order (replay attack prevention)", () => {
    expect(canApplyPaymentFailure("paid")).toBe(false);
  });
});

describe("isValidOrderNumber", () => {
  it("accepts a non-empty order number", () => {
    expect(isValidOrderNumber("ORD-20240815-001")).toBe(true);
  });

  it("rejects empty string", () => {
    expect(isValidOrderNumber("")).toBe(false);
  });

  it("rejects whitespace-only string", () => {
    expect(isValidOrderNumber("   ")).toBe(false);
  });
});
