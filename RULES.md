# Rules

Read this before writing code on any side. Where tooling enforces a rule (ruff, pyright, eslint, prettier, pytest flags), the tool config is the source of truth; this file explains why.

## All Sides

- **Money is always an integer amount in the currency's minor unit, plus the currency**, with the exponent taken from ISO 4217. VND has exponent 0: `{ amount: 499000, currency: "VND" }`. Never use floats. All money math goes through `constraints/`. The web formats money with `Intl.NumberFormat("vi-VN", { style: "currency", currency })` and keeps no exponent table of its own.
- **Seasons** are one of the 12 in `docs/plans/2026-12-27-personal-color-design.md`, identified by a lowercase snake_case enum value (`"soft_autumn"`) on both sides.
- **Validate at every boundary**: request bodies, LLM tool arguments and outputs, AccessTrade and oEmbed responses, and the URL search params that hold user adjustments.
- **Errors**: expected failures (no matches within budget, a season tie, feed down) return typed results and appear in the UI. Raise only for bugs.
- **The user's choice wins.** Overrides (season, budget, palette, stores, stylist, pins, exclusions) are stored and applied after any recommendation. A recommendation never overwrites them.
- **State**: the server DB is the source of truth for user adjustments, budget included, and URL params hold the current view. Client state is only for form drafts.
- **Secrets** live in git-ignored `.env` files. Keep `.env.example` and `.env.production.example` up to date.

## Frontend (`apps/web`)

- TypeScript strict, ESM, Prettier. Files are `kebab-case.ts`, components `PascalCase.tsx`.
- No DB access, no domain logic, no server actions with logic. Server components and route handlers only forward the session cookie to FastAPI.
- The only browser-side color math is the photo-quality checks in `lib/selfie/` (they need the photo's pixels), done with `colorjs.io`; Season scoring and palette comparison stay on the API.
- Reach the backend only through same-origin `/api/*`. Use the generated client in `lib/api/` (regenerate with `pnpm gen:api`) and never hand-write API types.
- Every user-facing string goes through `useT()` with a key in both languages of `lib/i18n/messages.ts`. Season names stay English (ADR 0002).
- The Workers free plan allows 10 ms CPU per request: keep SSR thin and prerender static pages.
- eslint `security`, `react/no-danger` and `react/jsx-no-target-blank` are errors. To suppress one, disable it on that line and give the reason.

## Backend (`apps/api`)

- Typed throughout (pyright strict), formatted with ruff, Pydantic models at every boundary, async SQLAlchemy 2.
- **Dependency injection**: modules take their external dependencies (chat model, `AffiliateNetwork`, oEmbed client, DB session) as parameters. Do not import singletons inside modules. Tests pass in fakes.
- Season palettes live in one versioned data table in code. Compare colors with CIEDE2000 in CIELAB through a maintained color library. Do not compare raw RGB hex or hand-roll ΔE math.
- Ruff `S` (bandit) rules are errors. To suppress one, disable it on that line and give the reason.
- Every backend module ships with tests against its interface.

## Agent (`celes/`)

- Load models only through `init_chat_model` with ids from env (`CELES_MODEL`, `ENRICH_MODEL`), never in code. Ruff bans provider SDKs and `langchain_experimental` / `langchain_community`.
- **Agent rules live in code**: budget caps, the avoid-color filter, pins and user exclusions run in the `enforce` node after the LLM returns. Never rely on the prompt for them.
- No LLM in the profile path: the season comes from deterministic Quiz or Color Sample scoring, or the user's pick. Selfies are analyzed on the phone (ADR 0001); the API never receives a photo, only a Color Sample, and refuses one until the user has consented.
- The API decides which hair and eye colors look unnatural (`profile/natural.py`) and leaves them out of scoring; the browser always sends the raw sample, plus `include` for what the user says is natural. The selfie photo with its dots lives in browser memory only (`lib/selfie/capture.ts`) and is dropped on reload.

## Testing

pytest runs with `--disable-socket`: no test reaches an LLM, AccessTrade or oEmbed. A test that needs Postgres opts in with `@pytest.mark.allow_hosts` and uses the fixtures in `tests/conftest.py` (`database_url`, `db_conn`, `api_client`).

Required cases:

- **`effective_profile`**: one pinned expected season per quiz answer set; a tie within the margin returns `NeedsSeasonChoice` with both candidates; a manual pick overrides the quiz result; a Color Sample takes the same path. Across all 243 answer sets ties stay at or under 10% and every Season gets clear results.
- **`enforce`**: a total at the exact limit, over by one minor unit (1 đồng for VND), mixed currencies (rejected), and a product whose dominant color is on the season's avoid list (dropped with a reason).
- **Override merge**: user palette and style overrides take precedence over the season table.
- **Celes**: tested with `GenericFakeChatModel` and `InMemorySaver`. The key test: a fake LLM proposes an over-budget outfit and an excluded item, and neither appears in the event stream.
- **`affiliate`** against recorded AccessTrade JSON. **`sync`** with a fake `AffiliateNetwork` against real Postgres.
- **Playwright e2e**: take the quiz → see the season → set a budget → get outfits → override season or budget → results update → save to a board.

Before calling a change done, run the lane for every side you touched (see the Done Gate in `AGENTS.md`).
