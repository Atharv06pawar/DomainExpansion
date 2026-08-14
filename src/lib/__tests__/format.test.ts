import { describe, it, expect } from "vitest";
import {
  inr,
  shortDate,
  relativeTime,
  STATUS_LABEL,
  STATUS_TONE,
  tileHue,
} from "@/lib/format";

describe("inr", () => {
  it("formats a positive integer in INR", () => {
    expect(inr(1000)).toMatch(/₹/);
    expect(inr(1000)).toMatch(/1,000/);
  });

  it("formats zero", () => {
    expect(inr(0)).toMatch(/₹/);
  });

  it("handles null gracefully", () => {
    expect(inr(null)).toMatch(/₹/);
  });

  it("handles undefined gracefully", () => {
    expect(inr(undefined)).toMatch(/₹/);
  });

  it("parses a numeric string", () => {
    expect(inr("4999")).toMatch(/4,999/);
  });

  it("handles non-numeric string as 0", () => {
    expect(inr("not-a-number")).toMatch(/₹/);
  });

  it("formats large price correctly", () => {
    expect(inr(149999)).toMatch(/1,49,999/);
  });
});

describe("shortDate", () => {
  it("returns empty string for null", () => {
    expect(shortDate(null)).toBe("");
  });

  it("returns empty string for undefined", () => {
    expect(shortDate(undefined)).toBe("");
  });

  it("formats a known ISO date string", () => {
    const result = shortDate("2024-01-15T10:00:00Z");
    expect(result).toMatch(/Jan/);
    expect(result).toMatch(/2024/);
  });

  it("accepts a Date object", () => {
    const result = shortDate(new Date("2024-06-01T00:00:00Z"));
    expect(result).toMatch(/2024/);
  });
});

describe("relativeTime", () => {
  it("returns 'just now' for a very recent timestamp", () => {
    const recent = new Date(Date.now() - 5000).toISOString();
    expect(relativeTime(recent)).toBe("just now");
  });

  it("returns minutes ago for a 5-minute-old timestamp", () => {
    const fiveMin = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    expect(relativeTime(fiveMin)).toMatch(/m ago/);
  });

  it("returns hours ago for a 2-hour-old timestamp", () => {
    const twoHours = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    expect(relativeTime(twoHours)).toMatch(/h ago/);
  });

  it("returns a date for a day-old timestamp", () => {
    const old = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    const result = relativeTime(old);
    // Should return a formatted date string, not 'h ago' or 'just now'
    expect(result).not.toMatch(/m ago/);
    expect(result).not.toBe("just now");
  });
});

describe("STATUS_LABEL", () => {
  const expected: Record<string, string> = {
    pending_payment: "Awaiting payment",
    paid: "Paid",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    payment_failed: "Payment failed",
  };

  for (const [status, label] of Object.entries(expected)) {
    it(`maps ${status} → "${label}"`, () => {
      expect(STATUS_LABEL[status]).toBe(label);
    });
  }

  it("covers all 7 order statuses", () => {
    expect(Object.keys(STATUS_LABEL)).toHaveLength(7);
  });
});

describe("STATUS_TONE", () => {
  it("has a tone class for every STATUS_LABEL key", () => {
    for (const status of Object.keys(STATUS_LABEL)) {
      expect(STATUS_TONE[status]).toBeTruthy();
    }
  });

  it("uses destructive tone for payment_failed", () => {
    expect(STATUS_TONE["payment_failed"]).toMatch(/destructive/);
  });

  it("uses success tone for delivered", () => {
    expect(STATUS_TONE["delivered"]).toMatch(/success/);
  });

  it("uses muted tone for cancelled", () => {
    expect(STATUS_TONE["cancelled"]).toMatch(/muted/);
  });
});

describe("tileHue", () => {
  it("returns a number between 0 and 359", () => {
    const hue = tileHue("classic-cotton-tee");
    expect(hue).toBeGreaterThanOrEqual(0);
    expect(hue).toBeLessThan(360);
  });

  it("is deterministic for the same seed", () => {
    expect(tileHue("nimbus-14-ultrabook")).toBe(tileHue("nimbus-14-ultrabook"));
  });

  it("produces different values for different seeds", () => {
    expect(tileHue("seed-a")).not.toBe(tileHue("seed-b"));
  });

  it("handles empty string without throwing", () => {
    expect(() => tileHue("")).not.toThrow();
  });
});
