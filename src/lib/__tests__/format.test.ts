import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { inr, relativeTime, STATUS_LABEL, tileHue } from "../format";

describe("inr", () => {
  it("formats zero", () => {
    expect(inr(0)).toContain("0");
    expect(inr(0)).toContain("₹");
  });

  it("formats a positive number", () => {
    const result = inr(1000);
    expect(result).toContain("₹");
    expect(result).toContain("1");
  });

  it("returns ₹0 for null", () => {
    expect(inr(null)).toContain("₹");
    expect(inr(null)).toContain("0");
  });

  it("returns ₹0 for undefined", () => {
    expect(inr(undefined)).toContain("0");
  });

  it("returns ₹0 for non-numeric string", () => {
    expect(inr("abc")).toContain("0");
  });

  it("parses a numeric string", () => {
    const result = inr("500");
    expect(result).toContain("₹");
    expect(result).toContain("5");
  });
});

describe("relativeTime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns "just now" for < 1 minute ago', () => {
    const d = new Date("2026-01-01T11:59:30Z");
    expect(relativeTime(d)).toBe("just now");
  });

  it("returns minutes ago for < 1 hour", () => {
    const d = new Date("2026-01-01T11:45:00Z");
    expect(relativeTime(d)).toBe("15m ago");
  });

  it("returns hours ago for < 24 hours", () => {
    const d = new Date("2026-01-01T09:00:00Z");
    expect(relativeTime(d)).toBe("3h ago");
  });

  it("returns a short date for older values", () => {
    const d = new Date("2025-12-25T12:00:00Z");
    const result = relativeTime(d);
    // Should be a formatted date, not a relative time
    expect(result).not.toContain("ago");
    expect(result.length).toBeGreaterThan(3);
  });

  it("accepts an ISO string", () => {
    expect(relativeTime("2026-01-01T11:59:45Z")).toBe("just now");
  });
});

const ORDER_STATUSES = [
  "pending_payment",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "payment_failed",
];

describe("STATUS_LABEL", () => {
  it("covers every order_status enum value", () => {
    for (const status of ORDER_STATUSES) {
      expect(STATUS_LABEL).toHaveProperty(status);
      expect(typeof STATUS_LABEL[status]).toBe("string");
      expect(STATUS_LABEL[status]!.length).toBeGreaterThan(0);
    }
  });
});

describe("tileHue", () => {
  it("returns a number in [0, 360)", () => {
    const h = tileHue("some-slug");
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(360);
  });

  it("is deterministic for the same seed", () => {
    expect(tileHue("keyboard")).toBe(tileHue("keyboard"));
  });

  it("returns different values for different seeds", () => {
    expect(tileHue("keyboard")).not.toBe(tileHue("mouse"));
  });
});
