# Repository Guidelines

> **Status: greenfield.** No code exists yet. The stack, layout and commands below are the decided defaults for scaffolding (see `docs/plans/2026-12-23-tech-stack-design.md`). When you scaffold or change any of them, update this file in the same change. Do not document something as working until it is in the repo.

## Project Overview

Celestigin is a web app for finding outfit ideas, looking them up and organizing them by the user's **Venus sign** (the zodiac sign Venus was in at birth). The first market is Vietnam, so prices are in VND.

- **Celes** is the in-app AI agent. It asks for the user's shopping budget (total and per item, per store), finds outfits and products that fit it, and recommends **stylists** whose style matches the user's Venus sign.
- **The user can change everything.** They can override their Venus sign, budget, palette, stores and stylist. They can pin or exclude items and re-run a recommendation. Recommendations are suggestions and never replace what the user chose.
- **Users are anonymous** for now. FastAPI issues a session cookie on the first visit, and all data keys on `user_id` so accounts can be added later.

## Architecture

```
Browser ─► apps/web (Next.js on Cloudflare Workers) ─/api/* rewrite─► apps/api (FastAPI + LangGraph) ─► Postgres
                                                                       ▲
GitHub Actions cron ─► sync catalog from AccessTrade (TikTok Shop) + drain Procrastinate queue ─┘
```

- **`apps/web` is frontend only.** It does no DB access and holds no domain logic. Server components and route handlers only forward the session cookie to FastAPI through the generated client in `apps/web/lib/api/`.
- **`apps/api` is the only backend.** It owns the DB, the Venus sign, style profiles, money and budget rules, catalog sync, affiliate links and the Celes agent.
- **Celes** is a LangGraph graph. `enforce` is a graph node that every outfit passes through before it is emitted. The LLM cannot skip it, and a prompt change cannot break it.
- **Product data** comes from TikTok Shop through AccessTrade Vietnam. A daily job pages the feed, cleans and dedupes it, tags each product with the LLM (color, silhouette, fabric) and upserts it into Postgres. Celes searches our Postgres, never the live feed. Affiliate links are created lazily on click and cached.
- **Review videos** are curated TikTok URLs per product, rendered through TikTok oEmbed. A "Buy" button with our affiliate link always sits next to an embed.

## Modules (`apps/api/src/celestigin/`)

|Module|Interface|Hides|
|---|---|---|
|`profile/`|`effective_profile(state) -> Profile \| NeedsCuspChoice`|astronomy-engine, local→UTC via tzdata, cusp detection, override precedence, style table merge|
|`constraints/`|`enforce(candidates, constraints) -> Enforced`|Money math, budget caps, pins, exclusions, sign filter, mixed-currency rejection|
|`catalog/`|`search(...)`, `get(id)`|Postgres product search and scoring|
|`sync/`|`sync_catalog(...)`, `enrich(...)`|Feed paging, normalisation, dedupe, allowlist, LLM tagging, upsert|
|`affiliate/`|port `AffiliateNetwork{iter_feed, create_link}`, `resolve_link()`|AccessTrade client, link cache, tracking params|
|`celes/`|`stream_turn(session, message, deps)`|Graph, prompt, tools, checkpointing|
|`stylists/`, `videos/`, `sessions/`|small, backed by Postgres|oEmbed fetch and cache in `videos/`|
|`http/`, `jobs/`, `db/`|wiring|FastAPI routers, Procrastinate tasks, SQLAlchemy models and Alembic migrations|

Ports exist only where something varies: the LLM chat model, `AffiliateNetwork`, oEmbed and the LangGraph checkpointer. Catalog and stylists query our Postgres directly, with no port.

## Key Directories

|Path|Purpose|
|---|---|
|`apps/web/app/`|Routes: `/` (reveal), `/celes`, `/boards`, `/admin/videos`|
|`apps/web/components/`|UI components; `components/ui/` holds primitives|
|`apps/web/lib/api/`|Generated `openapi-fetch` client; the only way to reach the backend|
|`apps/api/src/celestigin/`|Backend modules (see above)|
|`apps/api/tests/`|pytest; one test file per module interface|
|`apps/web/tests/e2e/`|Playwright tests|
|`data/`|Seed stylists and the shop allowlist|
|`.github/workflows/`|`ci.yml`, `ingest.yml` (daily cron)|
|`docs/plans/`|Design documents|

## Development Commands

Planned (create them at scaffold time):

```bash
docker compose up -d postgres         # local Postgres

# apps/api
uv sync
uv run fastapi dev                    # API
uv run alembic upgrade head           # migrations
uv run pytest
uv run ruff check . && uv run ruff format --check .
uv run pyright

# apps/web
pnpm install
pnpm dev                              # next dev
pnpm build
pnpm lint
pnpm typecheck                        # tsc --noEmit
pnpm gen:api                          # openapi-typescript from the API schema
pnpm test:e2e                         # playwright test
```

Secrets go in `.env` files that git ignores: `DATABASE_URL`, `CELES_MODEL`, `ENRICH_MODEL`, the LLM provider key, `ACCESSTRADE_ACCESS_KEY` and the admin credential. Keep `.env.example` up to date.

## Code Conventions & Common Patterns

- **Python**: typed throughout (pyright strict), formatted with ruff, Pydantic models at every boundary, async SQLAlchemy 2.
- **TypeScript**: strict, ESM, Prettier. Files are `kebab-case.ts`, components `PascalCase.tsx`. Never hand-write API types; regenerate them with `pnpm gen:api`.
- **Zodiac signs** use the lowercase union/enum (`"libra"`).
- **Money is always an integer amount in the currency's minor unit, plus the currency**, with the exponent taken from ISO 4217. VND has exponent 0: `{ amount: 499000, currency: "VND" }`. Never use floats. All money math goes through `constraints/`. The web formats money with `Intl.NumberFormat`.
- **Validate at every boundary**: request bodies, LLM tool arguments and outputs, AccessTrade and oEmbed responses, and the URL search params that hold user adjustments.
- **Errors**: expected failures (no matches within budget, cusp birth time, feed down) return typed results and appear in the UI. Raise only for bugs.
- **Dependency injection**: modules take their external dependencies (chat model, `AffiliateNetwork`, oEmbed client, DB session) as parameters. Do not import singletons inside modules. Tests pass in fakes.
- **State**: the server DB is the source of truth for user adjustments, budget included, and URL params hold the current view. Client state is only for form drafts.
- **Agent rules live in code**: budget caps, sign filters and user exclusions run in the `enforce` node after the LLM returns.

## Runtime/Tooling Preferences

- Python ≥ 3.12 with **uv**. Node ≥ 20 LTS with **pnpm**. Do not commit other lockfiles.
- Next.js (App Router), React, TypeScript, Tailwind, deployed to Cloudflare Workers with `@opennextjs/cloudflare`. The Workers free plan allows 10 ms CPU per request, so keep SSR thin and prerender static pages.
- FastAPI, LangGraph (models through `init_chat_model`; model ids in env, never in code), SQLAlchemy 2 + Alembic, Procrastinate, `langgraph-checkpoint-postgres`.
- `astronomy-engine` (Python) for planetary positions. Input is date, optional time and an IANA timezone; no geocoding. Do not hand-roll ephemeris math or hardcode Venus ingress tables.
- Postgres everywhere: Docker Compose locally, Supabase in production.
- Prototype hosting: Cloudflare Workers (web), Render free (API, Singapore), Supabase free (DB, Singapore), GitHub Actions cron (jobs).

## Testing & QA

- **pytest** against each module's interface. Required cases:
  - `effective_profile` against known birth dates, including a cusp date, a date with no birth time, and a Vietnamese date before 1975 (historical UTC offset)
  - `enforce` at the exact limit, over by one minor unit (1 đồng for VND), and with mixed currencies (reject them)
  - merging of style overrides
- **Celes** is tested with `GenericFakeChatModel` and `InMemorySaver`. Never call a live LLM in tests. The key test: a fake LLM proposes an over-budget outfit and an excluded item, and neither appears in the event stream.
- **`affiliate`** is tested against recorded AccessTrade JSON. **`sync`** is tested with a fake `AffiliateNetwork` against real Postgres (a Compose service in CI).
- **Playwright e2e** covers: enter birth data → see sign → set budget → get outfits → override sign/budget → results update → save to a board.
- Before calling a change done, run `uv run pytest && uv run ruff check . && uv run pyright` in `apps/api` and `pnpm typecheck && pnpm lint` in `apps/web`. Run `pnpm test:e2e` for UI changes. Every backend module ships with tests.
