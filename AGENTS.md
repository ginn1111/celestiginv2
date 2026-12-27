# Repository Guidelines

> **Status: season-finding slice built.** The API serves `/api/health`, `/api/me`, `/api/seasons`, the Quiz and Season Profile routes under `/api/profiles` and the Selfie Check routes under `/api/profiles/selfie`, plus `DELETE /api/me/data`. It has Postgres with Alembic migrations (users, sessions, season profiles, suggestion history, selfie consents) and anonymous sessions. The web app has the start screen, Quiz (`/quiz`), Selfie Check (`/selfie`), result page with Breakdown and profile management (`/season`) and Settings (`/settings`). Verification lanes, CI, Docker and deploy tooling exist; the `profile` module (Season table, Quiz and Color Sample scoring, `effective_profile`, Season Profiles, Suggestion history) exists; Celes, the catalog, budgets and stylists do not yet. When you change the stack, layout or commands, update this file, `ARCHITECTURE.md` or `RULES.md` in the same change. Do not document something as working until it is in the repo.

- **`ARCHITECTURE.md`**: read before adding or moving a module, route, graph node, seam or dependency. It covers the tech stack, system shape and directory layout per side.
- **`DESIGN.md`**: read before writing or changing any UI in `apps/web` (tokens, typography, `components/ui/` primitives).
- **`RULES.md`**: read before writing code on any side. It covers conventions for all sides, frontend, backend and agent, including the required test cases.

## Project Overview

Celestigin (brand: **lumigin**) is a web app for finding outfit ideas, looking them up and organizing them by the user's **personal color season**: one of 12 seasons (e.g. Soft Autumn), found from a selfie analyzed on the phone (only a few sampled colors reach the API) or from a short quiz, both scored on undertone, value and chroma. The first market is Vietnam, so prices are in VND. See `docs/plans/2026-12-27-personal-color-design.md`, `docs/superpowers/specs/2026-12-27-season-from-selfie-design.md`, `docs/adr/` and the domain terms in `GLOSSARY.md`.

- **Celes** is the in-app AI agent. It asks for the user's shopping budget (total and per item, per store), finds outfits and products that fit it and the user's season palette, and recommends **stylists** who dress the user's season.
- **The user can change everything.** They can override their season, budget, palette, stores and stylist. They can pin or exclude items and re-run a recommendation. Recommendations are suggestions and never replace what the user chose.
- **Users are anonymous** for now. FastAPI issues a session cookie (`celestigin_session`, HttpOnly, SameSite=Lax, Secure when `APP_ENV=production`) on the first request that depends on `CurrentUserId`. An unknown or tampered cookie starts a new user. All data keys on `user_id` so accounts can be added later.

## Development Commands

Verification (exists; see Done Gate):

```bash
make verify                           # every lane below
make verify-api                       # all of apps/api: ruff + pyright; pytest minus tests/celes (needs DATABASE_URL); pip-audit
make verify-agent                     # celes/ + tests/celes: ruff + pyright, pytest, pip-audit
make verify-web                       # eslint + prettier + tsc, Playwright e2e on a prod build, pnpm audit + signatures
make audit-secrets                    # gitleaks over the full git history (pinned binary in .tools/)
make hooks                            # once per clone: enable the pre-commit hook
```

The pre-commit hook (`.githooks/pre-commit`) runs gitleaks on the staged diff. For each app with staged changes it also runs that app's lint and audit targets (`api-lint api-audit` or `web-lint web-audit`). Do not bypass it with `--no-verify`.

Each lane is also split into `<side>-lint`, `<side>-test` and `<side>-audit` targets. The agent lane reuses `api-audit` because both share `uv.lock`. CI (`.github/workflows/ci.yml`) runs the same targets, one job per lane. Put new checks in the `Makefile`, not in CI.

Docker and deploy (exist):

```bash
make dev                              # dev: postgres, api :8000, web :3000, hot reload (docker compose up --build --watch)
docker compose up -d postgres         # only Postgres, for host-side pytest
docker compose -f compose.prod.yaml up --build --wait   # production builds locally, web on :8787
scripts/deploy.sh [all|api|web]       # Render deploy hook, then OpenNext build + deploy to Cloudflare
```

- `compose.yaml` uses Compose Watch: source syncs into the containers (`fastapi dev`, `next dev` reload) and lockfile or `pyproject.toml`/`package.json` changes rebuild the image. Plain `up` runs the code baked in at build time.
- `compose.prod.yaml` runs what production runs: the `prod` stage of `apps/api/Dockerfile` (the last stage, which Render builds) behind a PgBouncer in transaction mode that stands in for the Supabase pooler, and the OpenNext Worker in workerd (`preview` stage of `apps/web/Dockerfile`).
- `render.yaml` is the Render Blueprint (Singapore, free, manual deploys). `apps/web/wrangler.jsonc` and `open-next.config.ts` configure the Worker. `scripts/deploy.sh` reads its credentials from `.env.production` (template `.env.production.example`) and refuses to deploy a dirty tree or a HEAD that differs from `origin/main`.
- `next.config.ts` rewrites `/api/*` to `API_ORIGIN` when it is set. Rewrites are fixed at build time, so every production build passes `API_ORIGIN`.
- Both compose files run a `migrate` one-shot (`alembic upgrade head`) that the `api` service waits for. `scripts/deploy.sh api|all` runs the same command against `DATABASE_URL` from `.env.production` before triggering Render.
- When Procrastinate lands, add a `worker` service to both compose files and `.github/workflows/ingest.yml`.

Other commands. `uv sync`, `uv run fastapi dev`, `uv run alembic` and every `pnpm` script exist; the rest are planned:

```bash
# apps/api
uv sync
uv run fastapi dev                    # API
uv run alembic upgrade head           # apply migrations (reads DATABASE_URL)
uv run alembic revision -m "what"     # new migration in migrations/versions/; write it by hand, then update src/celestigin/db/models.py
uv run pytest
uv run ruff check . && uv run ruff format --check .
uv run pyright

# apps/web
pnpm install
pnpm dev                              # next dev
pnpm build
pnpm lint
pnpm typecheck                        # tsc --noEmit
pnpm gen:api                          # dump the schema via `uv run` (no server needed), then openapi-typescript
pnpm test:e2e                         # playwright test; starts the API (needs DATABASE_URL, migrates it) and the web build
```

Secrets go in `.env` files that git ignores: `DATABASE_URL`, `APP_ENV`, `CELES_MODEL`, `ENRICH_MODEL`, the LLM provider key, `ACCESSTRADE_ACCESS_KEY` and `ADMIN_TOKEN`. Keep `.env.example` up to date.

## Runtime/Tooling Preferences

- Web i18n: Vietnamese default, English switch, strings in `apps/web/lib/i18n/messages.ts`; the choice sits in `localStorage` and applies after hydration, so pages stay prerendered. `pnpm gen:api` writes `lib/api/openapi.json` and `lib/api/schema.d.ts` (both committed; rerun after any API route or model change). Playwright reads its port from `E2E_PORT` (default 3100), runs the API on `E2E_API_PORT` (default `E2E_PORT` + 1000) against `DATABASE_URL`, and builds the web with `API_ORIGIN` pointing at it.
- Python ≥ 3.12 with **uv**. Node ≥ 20 LTS with **pnpm**. Do not commit other lockfiles.
- The Workers free plan allows 10 ms CPU per request, so keep SSR thin and prerender static pages.
- Season palettes live in one data table in code. Compare colors with CIEDE2000 in CIELAB through a maintained color library (`coloraide` on the API, `colorjs.io` for the browser's photo-quality checks). Do not compare raw RGB hex or hand-roll ΔE math.

## Done Gate

Before calling a change done, run the lane for every side you touched: `make verify-api`, `make verify-agent` (anything under `celes/`) or `make verify-web`. Run `make verify` before a PR. Every backend module ships with tests.

The lanes enforce these rules, so do not loosen them to get green:

- pytest runs with `--disable-socket`. No test reaches an LLM, AccessTrade or oEmbed. A test that needs Postgres opts in with `@pytest.mark.allow_hosts(["127.0.0.1", "::1", "localhost"])` and takes the `database_url`, `db_conn` or `api_client` fixture from `tests/conftest.py`. They read `DATABASE_URL`, migrate a private schema per pytest session, and empty every table per test.
- Ruff bans importing provider SDKs (`openai`, `langchain_openai`, …), so models load only through `init_chat_model`. It also bans `langchain_experimental` and `langchain_community`.
- Ruff's `S` (bandit) rules and eslint's `security`, `react/no-danger` and `react/jsx-no-target-blank` rules are errors. To suppress one, disable it on that line and give the reason.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues for `ginn1111/celestiginv2`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
