# Tech Stack Design

Date: 2026-12-23
Status: validated in brainstorming; supersedes the stack defaults first drafted in `AGENTS.md`. Venus sign and astronomy decisions superseded by `2026-12-27-personal-color-design.md`.

## Scope

This document fixes the stack, the deployment shape, and the module map. Data flow, the data model, and error handling get designed with the first feature that needs them.

## Decisions

| Area | Decision | Why |
|---|---|---|
| Frontend | Next.js App Router, React, TypeScript, Tailwind. Frontend only: no DB access, no domain logic, no server actions with logic. | One backend owns every rule. |
| Backend | Python FastAPI; the only backend. | It sits next to the agent, so post-LLM rules live in one process. |
| Agent | LangGraph (Python), models via `init_chat_model`. | Graph state, checkpointing, a mandatory enforce node. |
| LLM | One provider in two roles: `CELES_MODEL` (agent) and `ENRICH_MODEL` (vision tagging). Model ids come from env. | One key and one bill. LLM cost is not a design constraint. |
| Users | Anonymous only: FastAPI sets a session cookie on the first visit. Data keys on `user_id`, so accounts can come later. | No signup wall before the season reveal. |
| Product data | TikTok Shop through AccessTrade Vietnam (`/v1/tiktokshop_product_feeds`, `/v2/tiktokshop_product_feeds/create_link`). Prices in VND. | One static token, works for web publishers, strong fashion supply. |
| Review videos | Curated TikTok URLs per product (`product_videos`), rendered through TikTok oEmbed. `source` allows `stylist` later. | Fits the official API; no scraping. |
| Database | Postgres everywhere. SQLAlchemy 2 + Alembic. `langgraph-checkpoint-postgres`. `pgvector` held in reserve. | Concurrent writers; same engine in dev and prod. |
| Jobs | Procrastinate (queue backed by Postgres). | Retries and periodic tasks without Redis. |
| Personal color | 12-season quiz scored on the backend (undertone, value, chroma); manual pick as override. Colors compared with CIEDE2000 via a maintained color library. No photo analysis (superseded: selfie analyzed on the device, see `docs/adr/0001-selfie-analyzed-on-device.md`). | Private, deterministic, no LLM in the profile path. |
| Repo | Monorepo: `apps/web` (pnpm), `apps/api` (uv). | One PR can change contract and client together. |
| Contracts | FastAPI OpenAPI → `openapi-typescript` + `openapi-fetch` in `apps/web/lib/api/`. | Pydantic is the single source of types. |
| Tooling | Python: uv, ruff, pyright, pytest. Web: pnpm, eslint, tsc, Playwright. | |

### Money

Amounts are integers in the currency's minor unit, and the exponent comes from ISO 4217. VND has exponent 0, so `{ amount: 499000, currency: "VND" }` means 499,000 đồng. The web formats money with `Intl.NumberFormat("vi-VN", { style: "currency", currency })` and keeps no exponent table of its own.

## Hosting (prototype, free tiers)

| Piece | Platform | Constraint |
|---|---|---|
| Web | Cloudflare Workers, Next.js through `@opennextjs/cloudflare` | Free plan allows 10 ms CPU per request (I/O wait excluded). Keep SSR thin; prerender static pages. Fallback: Workers Paid. |
| API | Render free web service, Singapore | Sleeps after 15 min, cold start around 1 min. The landing page pings `/api/health` on load. 512 MB RAM. |
| DB | Supabase free Postgres, Singapore | 500 MB. Pauses after 7 idle days (the daily cron prevents it). Behind the pooler, use psycopg3 with prepared statements off. |
| Worker | GitHub Actions scheduled workflow | Daily: sync the catalog, then drain the Procrastinate queue and exit. No always-on worker. |
| Same-origin | Next rewrite `/api/*` → Render | First-party session cookie; SSE passes through. |

Locally, Docker Compose runs postgres, api and web. Moving to a VPS changes deploy targets, not code.

### Verify at scaffold time

These facts come from search summaries; the docs themselves could not be fetched.

- AccessTrade TikTok Shop fields (`shop_name`, `has_inventory`, `units_sold`, `commission`, `category_chains`) and auth (`Authorization: Token <access_key>`).
- Render free tier offered in Singapore.
- Procrastinate drain-and-exit mode (`run_worker(wait=False)`).
- Workers free plan: 64 MiB script limit, 10 ms CPU. Measure CPU per route in Workers observability.

## Module map (`apps/api/src/celestigin/`)

| Module | Interface | Hides |
|---|---|---|
| `profile` | `effective_profile(state) -> Profile \| NeedsSeasonChoice` | Quiz scoring, tie detection between the top two seasons, override precedence, palette and style table merge |
| `constraints` | `enforce(candidates, constraints) -> Enforced(kept, dropped[reason])` | Money math, exact-limit checks, mixed-currency rejection, total/per-item/per-store caps, pins, exclusions, avoid-color filter |
| `catalog` | `search(query, profile, constraints)`, `get(id)` | SQL, tag and palette scoring, price pre-filter, inventory |
| `sync` | `sync_catalog(network, db, limits) -> SyncReport`, `enrich(product_id, model)` | Paging, normalisation, dedupe, shop allowlist, upsert, stale marking, vision tagging (tags and dominant colors) |
| `affiliate` | port `AffiliateNetwork{iter_feed, create_link}`, `resolve_link(product_id)` | AccessTrade auth, paging and schema; lazy link creation and cache; `sub_1..4` tracking |
| `celes` | `stream_turn(session, message, deps) -> AsyncIterator[CelesEvent]` | LangGraph graph, prompt, tools, checkpointing. `enforce` is a graph node every outfit passes through, not an optional tool. |
| `stylists`, `videos`, `sessions` | Small modules backed by Postgres | `videos` holds the oEmbed fetch and cache |

`http/` (FastAPI routers), `jobs/` (Procrastinate tasks) and `db/` (models, migrations) are wiring.

### Seams

| Seam | Category | Adapters |
|---|---|---|
| LLM chat model | True external | Provider via `init_chat_model`; `GenericFakeChatModel` |
| `AffiliateNetwork` | True external | AccessTrade client; fake replaying recorded JSON |
| oEmbed | True external | TikTok; fake |
| LangGraph checkpointer | Local-substitutable | `PostgresSaver`; `InMemorySaver` |
| Postgres | Local-substitutable | No port; tests run against real Postgres (Compose service in CI) |

Catalog and stylists get no port: they query our own Postgres, and nothing varies behind them.

## Rejected

- **Vercel AI SDK**: replaced by LangGraph on the Python backend.
- **Drizzle and logic in Next.js server actions**: the backend moved to Python.
- **SQLite**: single-writer lock against the worker; dev and prod would differ.
- **Shopee Open API and the marketplace datafeed**: TikTok Shop chosen. The `AffiliateNetwork` port allows adding them later.
- **TikTok Partner Center direct**: built for creators and sellers, not third-party publishers.
- **Scraping or paid data APIs to match videos automatically**: against TikTok's terms, or fragile.
- **Vercel Hobby**: non-commercial only, and affiliate links are commercial.
- **Oracle Always Free VM**: viable fallback if the free PaaS limits bite.
