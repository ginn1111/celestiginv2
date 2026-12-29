# Architecture

Read this before adding or moving a module, route, graph node, seam or dependency. The decisions and their reasons are in `docs/plans/2026-12-23-tech-stack-design.md` and `docs/plans/2026-12-27-personal-color-design.md`. Each table marks what **exists** in the repo today and what is **planned**.

## Tech Stack

| Side | Stack |
|---|---|
| Web (`apps/web`) | Next.js App Router, React, TypeScript, Tailwind. Deployed to Cloudflare Workers through `@opennextjs/cloudflare`. pnpm, eslint, prettier, tsc, Playwright. |
| API (`apps/api`) | Python FastAPI, Pydantic, SQLAlchemy 2 + Alembic, Procrastinate. uv, ruff, pyright strict, pytest. |
| Agent (`apps/api/src/celestigin/celes`) | LangGraph, models through `init_chat_model` (`CELES_MODEL`, `ENRICH_MODEL` from env), `langgraph-checkpoint-postgres`. |
| Data | Postgres everywhere: Docker Compose locally, Supabase in production (through the transaction pooler, prepared statements off). `pgvector` held in reserve. |
| Color | Season palettes in one data table in code. CIEDE2000 in CIELAB through a maintained color library: `coloraide` on the API; `colorjs.io` in the browser, only for the Selfie Check's photo-quality checks. |
| Hosting | Cloudflare Workers (web), Render free in Singapore (API), Supabase free in Singapore (DB), a GitHub Actions cron (jobs). |

## System Shape

```
Browser ─► apps/web (Next.js on Cloudflare Workers) ─/api/* rewrite─► apps/api (FastAPI + LangGraph) ─► Postgres
                                                                       ▲
GitHub Actions cron ─► sync catalog from AccessTrade (TikTok Shop) + drain Procrastinate queue ─┘
```

- **`apps/web` is frontend only.** It does no DB access and holds no domain logic. `next.config.ts` rewrites `/api/*` to `API_ORIGIN` so the session cookie stays first-party and SSE passes through.
- **`apps/api` is the only backend.** It owns the DB, the personal color profile, money and budget rules, catalog sync, affiliate links and the Celes agent.
- **Celes** is a LangGraph graph. `enforce` is a graph node that every outfit passes through before it is emitted. The LLM cannot skip it, and a prompt change cannot break it.
- **Product data** comes from TikTok Shop through AccessTrade Vietnam. A daily job pages the feed, cleans and dedupes it, tags each product with `ENRICH_MODEL` (tags and dominant colors) and upserts it into Postgres. Celes searches our Postgres, never the live feed. Affiliate links are created lazily on click and cached.
- **Review videos** are curated TikTok URLs per product, rendered through TikTok oEmbed. A "Buy" button with our affiliate link always sits next to an embed.
- **Render sleeps** after 15 idle minutes. The landing page pings `/api/health` on load so the API is warm by the time the user needs it.

## Backend Modules (`apps/api/src/celestigin/`)

| Module | Interface | Hides | Status |
|---|---|---|---|
| `http/` | FastAPI app (`create_app`) and routers; `http/deps.py` holds `DbSession` and `CurrentUserId`; `http/profile_out.py` the shared response models and `profile_out`; `http/suggest.py` the Suggestion flow both Quiz and selfie routes use | Routing, request and response models, cookie handling | exists (`GET /api/health`, `GET /api/me`, `DELETE /api/me/data`, `GET /api/seasons`, `/api/profiles/*` for the Quiz, Active Profile, switch, Override, nickname, delete, Looks right and gold-or-silver, `/api/profiles/selfie/*` for consent, Color Sample and pick) |
| `celes/` | `stream_turn(session, message, deps) -> AsyncIterator[CelesEvent]` | Graph, prompt, tools, checkpointing | package exists, empty |
| `profile/` | `effective_profile(state) -> Profile \| NeedsSeasonChoice`; `ProfileState` holds Quiz answers or a `SelfieInput` (Color Sample plus `include`) and an optional pick. Also the Season table, Season Profile store, Suggestion history and Breakdown | Quiz and Color Sample scoring, skipping unnatural hair and eyes, tie detection between the top two seasons, pick precedence, Season Profile and history rules, Overrides | exists (the palette and style merge with user overrides is planned) |
| `constraints/` | `enforce(candidates, constraints) -> Enforced(kept, dropped[reason])` | Money math, exact-limit checks, mixed-currency rejection, total/per-item/per-store caps, pins, exclusions, avoid-color filter | planned |
| `catalog/` | `search(query, profile, constraints)`, `get(id)` | SQL, tag and palette scoring, price pre-filter, inventory | planned |
| `sync/` | `sync_catalog(network, db, limits) -> SyncReport`, `enrich(product_id, model)` | Paging, normalisation, dedupe, shop allowlist, upsert, stale marking, vision tagging | planned |
| `affiliate/` | port `AffiliateNetwork{iter_feed, create_link}`, `resolve_link(product_id)` | AccessTrade auth, paging and schema; lazy link creation and cache; `sub_1..4` tracking | planned |
| `sessions/` | `resolve_user(db, token) -> Resolved(user_id, new_token)` | Token hashing, new anonymous user on a missing, unknown or tampered token | exists |
| `stylists/`, `videos/` | Small modules backed by Postgres | `videos` holds the oEmbed fetch and cache; stylists carry a list of seasons | planned |
| `db/` | `make_engine(url)`, `models.Base`; migrations in `apps/api/migrations/` | Driver choice (psycopg 3, prepared statements off for the pooler), tables | exists (`users`, `sessions`, `season_profiles`, `suggestion_history`, `selfie_consents`) |
| `jobs/` | Wiring | Procrastinate tasks | planned |

### Seams

Ports exist only where something varies. Catalog and stylists query our own Postgres directly, with no port.

| Seam | Category | Adapters |
|---|---|---|
| LLM chat model | True external | Provider via `init_chat_model`; `GenericFakeChatModel` |
| `AffiliateNetwork` | True external | AccessTrade client; fake replaying recorded JSON |
| oEmbed | True external | TikTok; fake |
| LangGraph checkpointer | Local-substitutable | `PostgresSaver`; `InMemorySaver` |
| Postgres | Local-substitutable | No port; tests run against real Postgres (a Compose service) |

## Directory Layout

### Repo root

| Path | Purpose | Status |
|---|---|---|
| `Makefile` | Verification lanes; CI and the pre-commit hook call these targets | exists |
| `.github/workflows/ci.yml` | One job per lane | exists |
| `.github/workflows/ingest.yml` | Daily catalog sync and queue drain | planned |
| `.githooks/pre-commit` | gitleaks on the staged diff, lint and audit per touched app | exists |
| `compose.yaml`, `compose.prod.yaml` | Dev stack with Compose Watch; production builds locally; both have a `migrate` one-shot | exists |
| `render.yaml`, `scripts/deploy.sh` | Render Blueprint; manual deploy of API and Worker | exists |
| `data/` | Seed stylists and the shop allowlist | planned |
| `docs/plans/` | Design documents | exists |

### Web (`apps/web/`)

| Path | Purpose | Status |
|---|---|---|
| `app/` | Routes: `/` (start screen), `/quiz`, `/selfie`, `/season` (result, Breakdown, profile management), `/settings` exist; `/celes`, `/boards`, `/admin/videos` planned | partial |
| `app/prototype/detect/` | Development-only season browser and entry to the existing quiz and selfie routes | exists |
| `components/` | UI components; `components/ui/` holds primitives | exists (`HomeContent`, `Quiz`, `SelfieCheck`, `SelfieExtras`, `SeasonResult`, `Breakdown`, `TermDrawing`, `ProfileManager`, `Settings`, `HealthPing`, `LanguageSwitch`) |
| `lib/api/` | Generated `openapi-fetch` client (`client.ts`, committed `openapi.json` and `schema.d.ts` from `pnpm gen:api`); the only way to reach the backend | exists |
| `lib/i18n/` | Message tables (Vietnamese default, English) and `useT` / `useLanguage` hooks; Season names stay English (ADR 0002) | exists |
| `lib/selfie/` | The Selfie Check's on-device part: face finding (MediaPipe on WASM, self-hosted under `public/face-finder`), photo-quality checks (`analyze.ts`, color math in `color.ts` via `colorjs.io`) and the in-memory capture. It sends only a Color Sample. Download: 14.4 MB raw, about 4.1 MB gzip (`next start`) or 2.9 MB brotli; Cloudflare compresses `application/wasm` too. `selfie.spec.ts` asserts the WASM travels compressed and the total stays under 5 MB | exists |
| `lib/quiz.ts`, `lib/season-name.ts` | Quiz question wording and option ids; Season name formatting (`seasonName(entry, language)`; the 12 names come from `GET /api/seasons`) | exists |
| `tests/e2e/` | Playwright tests, run against a production build | exists |
| `next.config.ts`, `open-next.config.ts`, `wrangler.jsonc` | Rewrite to `API_ORIGIN`; OpenNext and Worker config | exists |

### API (`apps/api/`)

| Path | Purpose | Status |
|---|---|---|
| `src/celestigin/` | Backend modules (see above) | partial |
| `migrations/`, `alembic.ini` | Alembic migrations, hand-written; `env.py` reads `DATABASE_URL` | exists |
| `tests/` | pytest; one test file per module interface; `conftest.py` has the Postgres fixtures | exists |
| `tests/celes/` | Agent tests; run by `make verify-agent` | exists |
| `Dockerfile` | `dev` stage for Compose; `prod` (last) stage for Render | exists |

### Quiz prototype

Development route `/prototype/quiz` previews the landing page, five questions and season palettes without profile writes. Refresh the scoring snapshot after quiz or palette changes with `cd apps/api && uv run ../../scripts/quiz-preview.py && cd ../web && pnpm exec prettier --write app/prototype/quiz/preview.json`.
