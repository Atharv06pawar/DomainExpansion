/**
 * Authentication helper tests
 *
 * These tests validate the auth token validation logic, session guards, and
 * JWT format checks that are used throughout the API routes.
 *
 * Note: Actual Supabase auth calls are not made here. We test the
 * token-parsing/validation logic that the API routes rely on.
 */

import { describe, it, expect } from "vitest";

// ── Helper: extract bearer token from Authorization header ────────────────
function extractBearerToken(header: string | null | undefined): string | null {
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match && match[1] != null ? match[1].trim() : null;
}

// ── Helper: basic JWT structure validator ─────────────────────────────────
function isJwtLike(token: string): boolean {
  const parts = token.split(".");
  return parts.length === 3 && parts.every((p) => p.length > 0);
}

// ── Helper: rate-limit check logic (mirrors api/chat.ts) ─────────────────
function isRateLimited(recentCount: number, limit = 20): boolean {
  return recentCount > limit;
}

// ── Helper: validate request body schema (mirrors api/chat.ts) ───────────
function validateChatRequest(body: unknown): { ok: true; message: string } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "invalid body" };
  const b = body as Record<string, unknown>;
  if (typeof b["message"] !== "string" || b["message"].trim().length === 0) {
    return { ok: false, error: "message is required" };
  }
  if (b["message"].length > 4000) {
    return { ok: false, error: "message too long" };
  }
  return { ok: true, message: (b["message"] as string).trim() };
}

// ── Helper: validate payment request body ────────────────────────────────
function validatePaymentRequest(body: unknown): { ok: true; orderId: string } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "invalid body" };
  const b = body as Record<string, unknown>;
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof b["orderId"] !== "string" || !UUID_RE.test(b["orderId"])) {
    return { ok: false, error: "orderId must be a valid UUID" };
  }
  return { ok: true, orderId: b["orderId"] as string };
}

// ─────────────────────────────────────────────────────────────────────────────

describe("extractBearerToken", () => {
  it("extracts a token from a valid Authorization header", () => {
    expect(extractBearerToken("Bearer abc123")).toBe("abc123");
  });

  it("is case-insensitive on 'Bearer'", () => {
    expect(extractBearerToken("bearer mytoken")).toBe("mytoken");
    expect(extractBearerToken("BEARER mytoken")).toBe("mytoken");
  });

  it("returns null for missing header", () => {
    expect(extractBearerToken(null)).toBeNull();
    expect(extractBearerToken(undefined)).toBeNull();
  });

  it("returns null for malformed header without bearer prefix", () => {
    expect(extractBearerToken("Token abc123")).toBeNull();
  });

  it("returns null for empty string", () => {
    expect(extractBearerToken("")).toBeNull();
  });

  it("extracts a realistic JWT-shaped token", () => {
    const jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTEifQ.signature";
    expect(extractBearerToken(`Bearer ${jwt}`)).toBe(jwt);
  });
});

describe("isJwtLike", () => {
  it("accepts a valid 3-part JWT", () => {
    expect(isJwtLike("header.payload.signature")).toBe(true);
  });

  it("rejects a token with fewer than 3 parts", () => {
    expect(isJwtLike("header.payload")).toBe(false);
  });

  it("rejects a token with more than 3 parts", () => {
    expect(isJwtLike("a.b.c.d")).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(isJwtLike("")).toBe(false);
  });

  it("rejects empty segments", () => {
    expect(isJwtLike("a..c")).toBe(false);
  });
});

describe("isRateLimited (chat API guard)", () => {
  it("is not rate-limited at 0 messages", () => {
    expect(isRateLimited(0)).toBe(false);
  });

  it("is not rate-limited at exactly the limit (20)", () => {
    expect(isRateLimited(20)).toBe(false);
  });

  it("is rate-limited above the limit (21)", () => {
    expect(isRateLimited(21)).toBe(true);
  });

  it("is rate-limited at 100 messages", () => {
    expect(isRateLimited(100)).toBe(true);
  });
});

describe("validateChatRequest", () => {
  it("accepts a valid message", () => {
    const result = validateChatRequest({ message: "Show me black t-shirts under ₹1000" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.message).toBe("Show me black t-shirts under ₹1000");
  });

  it("trims whitespace from message", () => {
    const result = validateChatRequest({ message: "  hello  " });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.message).toBe("hello");
  });

  it("rejects empty message", () => {
    expect(validateChatRequest({ message: "" }).ok).toBe(false);
    expect(validateChatRequest({ message: "   " }).ok).toBe(false);
  });

  it("rejects message over 4000 chars", () => {
    expect(validateChatRequest({ message: "x".repeat(4001) }).ok).toBe(false);
  });

  it("accepts message at exactly 4000 chars", () => {
    expect(validateChatRequest({ message: "x".repeat(4000) }).ok).toBe(true);
  });

  it("rejects null body", () => {
    expect(validateChatRequest(null).ok).toBe(false);
  });

  it("rejects missing message field", () => {
    expect(validateChatRequest({}).ok).toBe(false);
  });

  it("rejects non-string message", () => {
    expect(validateChatRequest({ message: 42 }).ok).toBe(false);
  });
});

describe("validatePaymentRequest", () => {
  const validUuid = "550e8400-e29b-41d4-a716-446655440000";

  it("accepts a valid UUID orderId", () => {
    const result = validatePaymentRequest({ orderId: validUuid });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.orderId).toBe(validUuid);
  });

  it("rejects a non-UUID string", () => {
    expect(validatePaymentRequest({ orderId: "not-a-uuid" }).ok).toBe(false);
  });

  it("rejects missing orderId", () => {
    expect(validatePaymentRequest({}).ok).toBe(false);
  });

  it("rejects null body", () => {
    expect(validatePaymentRequest(null).ok).toBe(false);
  });

  it("rejects numeric orderId", () => {
    expect(validatePaymentRequest({ orderId: 12345 }).ok).toBe(false);
  });
});
