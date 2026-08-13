// Pure helpers extracted from api/chat.ts so they can be unit-tested without
// importing the TanStack route module.

export function stripFunctionTags(text: string): string {
  return text
    .replace(/<\/?_?function[^>]*>[\s\S]*?<\/function>/gi, "")
    .replace(/```json[\s\S]*?```/g, "")
    // Remove any leaked UNTRUSTED_DATA sentinel strings that the model may echo.
    .replace(/<<<UNTRUSTED_DATA>>>/g, "")
    .replace(/<<\/UNTRUSTED_DATA>>>/g, "")
    .trim();
}

export function friendlyError(err: unknown): string {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === "string"
      ? err
      : JSON.stringify(err);
  if (/rate limit/i.test(msg) || /429/i.test(msg) || /TPD|TPM/i.test(msg)) {
    return "The AI assistant is busy right now (rate limit reached). Please wait a minute and try again.";
  }
  if (/quota/i.test(msg) || /billing/i.test(msg)) {
    return "The AI assistant has reached its daily limit. Please try again tomorrow.";
  }
  if (/tool_use_failed/i.test(msg)) {
    return "There was a hiccup — please try again.";
  }
  return msg;
}

export function normalize(value: unknown) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[₹,]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function queryTokens(query: string) {
  return normalize(query)
    .replace(/\b(?:under|below|less than|upto|up to|max(?:imum)?|budget)\s*\d+\b/g, " ")
    .replace(/\b\d+\b/g, " ")
    .split(/[^a-z0-9]+/)
    .filter(
      (token) =>
        token.length > 1 &&
        ![
          // articles / prepositions
          "a", "an", "the", "me", "for", "with", "in", "of", "is", "are", "at",
          // browse-intent words that should NOT become search constraints
          "show", "find", "get", "give", "list", "all", "any",
          "search", "what", "which", "available", "items",
          // the literal word "product/products" (it's the catalogue, not a keyword)
          "product", "products",
        ].includes(token),
    );
}

export function isExplicitConfirmation(message: string) {
  const t = message.trim().toLowerCase().replace(/[!.,?]+$/g, "").trim();
  return /^(?:yes|yeah|yep|confirm(?:ed)?|go ahead|do it|please (?:do it|cancel(?: it| that| the order)?)|cancel (?:it|that|the order)|please)$/i.test(
    t,
  );
}

export function isExplicitRejection(message: string) {
  const t = message.trim().toLowerCase().replace(/[!.,?]+$/g, "").trim();
  return /^(?:no|nope|don't|do not|stop|never mind|leave it|cancel that request)$/i.test(
    t,
  );
}
