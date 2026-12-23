# syntax=docker/dockerfile:1
# Targets:
#   dev     - compose.yaml; next dev, source synced by Compose Watch
#   preview - compose.prod.yaml; the OpenNext Cloudflare build served by
#             wrangler in the local Workers runtime (workerd), i.e. what
#             `scripts/deploy.sh web` uploads to Cloudflare

FROM node:24-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH="/pnpm:$PATH" \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NODE_USE_ENV_PROXY=1 \
    NEXT_TELEMETRY_DISABLED=1 \
    WRANGLER_SEND_METRICS=false
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml* .npmrc* ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store

FROM deps AS dev
COPY . .
EXPOSE 3000
CMD ["pnpm", "dev", "--hostname", "0.0.0.0", "--port", "3000"]

FROM deps AS preview
# workerd verifies outbound TLS against the system CA store; slim ships none.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/*
COPY . .
# next.config rewrites /api/* to API_ORIGIN; rewrites are fixed at build time.
ARG API_ORIGIN
ENV API_ORIGIN=${API_ORIGIN}
RUN pnpm exec opennextjs-cloudflare build
EXPOSE 3000
CMD ["pnpm", "exec", "wrangler", "dev", "--ip", "0.0.0.0", "--port", "3000"]
