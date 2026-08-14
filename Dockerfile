# ── Stage 1: deps ────────────────────────────────────────────────────────────
FROM node:22-alpine AS deps
WORKDIR /app

# Copy only manifests first so Docker layer-cache skips npm install when
# only source files have changed.
COPY package.json package-lock.json* ./
RUN npm ci --ignore-scripts

# ── Stage 2: builder ─────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time env vars are injected via --build-arg / ARG.
# Runtime secrets (SUPABASE_URL etc.) are NOT baked in here.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_SUPABASE_PROJECT_ID

RUN npm run build

# ── Stage 3: runner ──────────────────────────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Only copy what the server needs at runtime.
COPY --from=builder /app/.output ./.output
COPY --from=builder /app/package.json ./package.json

# Non-root user for security best-practice.
RUN addgroup --system --gid 1001 appgroup \
 && adduser  --system --uid 1001 appuser \
 && chown -R appuser:appgroup /app
USER appuser

EXPOSE 8080

# TanStack Start / Nitro outputs a server entry at .output/server/index.mjs
CMD ["node", ".output/server/index.mjs"]
