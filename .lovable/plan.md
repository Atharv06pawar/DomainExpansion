# Agentic E-Commerce Platform — Build Plan

A complete storefront + admin + AI commerce agent, in one minimal, restrained UI. Everything below runs inside this app on Lovable Cloud (Postgres + auth + realtime + server functions).

## Design direction

Minimal editorial commerce: warm off-white canvas, near-black ink, one deep accent, generous whitespace, thin rules instead of heavy cards, one distinctive display typeface for headings + a clean grotesk for body. Dark mode included. No purple gradients, no card-soup dashboards. Density stays low even though the feature surface is large.

## Stage 1 — Data + auth foundation

Tables (Postgres, RLS on all, GRANTs per table): `profiles`, `categories`, `products`, `product_variants` (size/colour + per-variant stock), `inventory_ledger`, `carts`, `cart_items`, `orders`, `order_items`, `payments`, `notifications`, `chat_threads`, `chat_messages`, `ai_action_log`, `user_roles` (separate table + `has_role()` security-definer function — never a role column on profiles).

Seeded demo catalogue: ~30 products in ₹ across apparel (T-shirts, shirts, shoes) and electronics (laptops, headphones), with variants and stock, so the AI has real data to answer against from first load.

Email/password auth, customer by default, admin via `user_roles`.

## Stage 2 — Storefront

Home, category browse, search + filters (price, category, size, colour, in-stock), product detail with variant picker, cart, profile, order history with status timeline and cancellation.

## Stage 3 — Checkout + Stripe test mode

Cart → checkout → Stripe Checkout (test mode) → return handler → order created. Success, failure and cancel are all handled paths; a webhook endpoint at `/api/public/stripe-webhook` (signature-verified) reconciles payment state so a closed tab still resolves the order. Stripe test secret key stored as a project secret.

Concurrency safety, so 20 buyers on 1 unit yields exactly one sale: stock is reserved in a single Postgres transaction with row-level locking (`SELECT ... FOR UPDATE`) and a non-negative stock constraint; reservations expire on a timer; failed or cancelled payment rolls the reservation back.

## Stage 4 — Admin

Product/category CRUD, variant + stock editing, order list with status transitions, customer list, and a dashboard with revenue, order volume, top products, low-stock alerts.

## Stage 5 — AI commerce agent

A chat panel available across the app (threaded conversations, persisted history, timestamps, streaming + "thinking" state). It is a tool-using agent over real app data, not a bolt-on chatbot:

- `search_products` — natural-language → filters ("black T-shirts under ₹2,000")
- `check_variant_availability` — "in medium?"
- `recommend_products` — "best laptop for programming under ₹60,000", with reasoning
- `lookup_orders` — "where is my blue shoes order?"
- `cancel_order` — validates ownership + cancellable status, then actually cancels, restocks inventory and fires a notification
- Falls back to normal helpful conversation when no tool fits

Every tool call passes a policy layer before it runs: schema validation → the caller's identity from their session (never from anything the model says) → resource ownership → risk tier, where cancellation and any write require an explicit in-chat confirmation step. Prompt-injection defence: catalogue and review text is fed to the model as untrusted data, tools ignore any user/order id the model invents, and each attempt is written to `ai_action_log` with model, tokens, latency, cost estimate and outcome.

## Stage 6 — Realtime + notifications

Live push over Cloud realtime for order-status changes, payment results, cancellations, shipment/delivery and low-stock alerts. Bell menu with unread state; admin sees low-stock and new-order events live. Chat streams token-by-token.

## Stage 7 — Bonus + observability

AI review sentiment analysis, semantic search over product embeddings, personalized recommendations, AI sales insights on the admin dashboard, and an AI usage panel (model, tokens, latency, cost, success rate) that doubles as the observability trace view.

## Technical notes

- Server functions (`createServerFn`) hold all commerce logic; the AI never touches the database or Stripe directly — it only emits structured actions the server validates and executes.
- Basic automated tests (Vitest) cover auth, product search, cart maths, the concurrency reservation path, order cancellation and the AI policy layer.
- Not buildable inside this platform: Docker Compose, the GitHub Actions security pipeline (Semgrep/Trivy/ZAP), the 1,000-user load benchmark, and blue/green deployment. Lovable deploys and hosts directly and exports to GitHub, so those belong in your repo after export — I can generate the Dockerfile, compose file and workflow YAML as files in the repo for judging, they just won't execute here.
