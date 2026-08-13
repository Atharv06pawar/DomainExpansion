import { describe, it, expect } from "vitest";
import {
  stripFunctionTags,
  normalize,
  queryTokens,
  isExplicitConfirmation,
  isExplicitRejection,
} from "@/lib/chat-helpers";

describe("stripFunctionTags", () => {
  it("removes <function> blocks", () => {
    const input = 'Hello <function name="foo">{"arg": 1}</function> world';
    expect(stripFunctionTags(input)).toBe("Hello  world");
  });

  it("removes ```json blocks", () => {
    const input = 'Before\n```json\n{"key": "val"}\n```\nAfter';
    expect(stripFunctionTags(input)).toBe("Before\n\nAfter");
  });

  it("leaves clean text unchanged", () => {
    expect(stripFunctionTags("Hello, how can I help?")).toBe("Hello, how can I help?");
  });

  it("handles multiline function bodies", () => {
    const input = "A<function>\nline1\nline2\n</function>B";
    expect(stripFunctionTags(input)).toBe("AB");
  });
});

describe("normalize", () => {
  it("lowercases text", () => {
    expect(normalize("HELLO")).toBe("hello");
  });

  it("strips ₹ and commas", () => {
    expect(normalize("₹1,000")).toBe("1000");
  });

  it("collapses whitespace", () => {
    expect(normalize("  foo   bar  ")).toBe("foo bar");
  });

  it("handles null/undefined", () => {
    expect(normalize(null)).toBe("");
    expect(normalize(undefined)).toBe("");
  });

  it("handles numbers", () => {
    expect(normalize(42)).toBe("42");
  });
});

describe("queryTokens", () => {
  it("tokenizes a simple query", () => {
    expect(queryTokens("black shirts")).toEqual(["black", "shirts"]);
  });

  it("removes price noise phrases", () => {
    const tokens = queryTokens("under 2000 laptops");
    expect(tokens).toContain("laptops");
    expect(tokens).not.toContain("2000");
    expect(tokens).not.toContain("under");
  });

  it("removes standalone numbers", () => {
    const tokens = queryTokens("show 5 items");
    expect(tokens).not.toContain("5");
  });

  it("filters stop words", () => {
    const tokens = queryTokens("show me the best laptops");
    expect(tokens).not.toContain("the");
    expect(tokens).not.toContain("me");
    expect(tokens).not.toContain("show");
    expect(tokens).toContain("best");
    expect(tokens).toContain("laptops");
  });

  it("filters single-character tokens", () => {
    expect(queryTokens("a b c items")).not.toContain("a");
  });
});

describe("isExplicitConfirmation", () => {
  const trueInputs = [
    "yes",
    "Yes",
    "YES",
    "yeah",
    "yep",
    "confirm",
    "confirmed",
    "go ahead",
    "do it",
    "please cancel",
    "please cancel it",
    "cancel it",
    "cancel that",
    "cancel the order",
    "please do it",
  ];

  for (const input of trueInputs) {
    it(`returns true for "${input}"`, () => {
      expect(isExplicitConfirmation(input)).toBe(true);
    });
  }

  const falseInputs = [
    "no, don't cancel",
    "no",
    "nope",
    "don't",
    "maybe",
    "what is my order status",
    "yes please tell me about shipping",
    "I was just asking, don't cancel",
    "never mind",
    "stop",
    "",
    "cancel my subscription",
  ];

  for (const input of falseInputs) {
    it(`returns false for "${input}"`, () => {
      expect(isExplicitConfirmation(input)).toBe(false);
    });
  }
});

describe("isExplicitRejection", () => {
  const trueInputs = [
    "no",
    "No",
    "nope",
    "don't",
    "do not",
    "stop",
    "never mind",
    "leave it",
    "cancel that request",
  ];

  for (const input of trueInputs) {
    it(`returns true for "${input}"`, () => {
      expect(isExplicitRejection(input)).toBe(true);
    });
  }

  const falseInputs = [
    "yes",
    "go ahead",
    "confirm",
    "maybe not",
    "not now",
    "",
  ];

  for (const input of falseInputs) {
    it(`returns false for "${input}"`, () => {
      expect(isExplicitRejection(input)).toBe(false);
    });
  }
});
