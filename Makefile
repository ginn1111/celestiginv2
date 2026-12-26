# Canonical verification: one lane per side, each = lint + test + security audit.
# CI runs these same targets (.github/workflows/ci.yml); do not duplicate commands there.

API := apps/api
WEB := apps/web
AGENT_PATHS := src/celestigin/celes tests/celes

# Fail instead of silently rewriting uv.lock.
export UV_LOCKED := 1

# CI sets --with-deps to also install Chromium's system libraries (needs apt).
PLAYWRIGHT_INSTALL_FLAGS ?=

.PHONY: verify verify-api verify-agent verify-web audit-secrets \
	api-lint api-test api-audit agent-lint agent-test \
	web-install web-lint web-test web-audit hooks dev

verify: verify-api verify-agent verify-web audit-secrets

# --- API: FastAPI app and domain modules (apps/api, agent tests excluded) ---
verify-api: api-lint api-test api-audit

api-lint:
	cd $(API) && uv run ruff check . && uv run ruff format --check . && uv run pyright

api-test:
	cd $(API) && uv run pytest --ignore=tests/celes

# pip-audit checks the locked, hash-pinned set against the PyPI advisory database.
api-audit:
	cd $(API) && uv export --format requirements-txt --no-emit-project --quiet \
		| uv run pip-audit --disable-pip --require-hashes -r /dev/stdin \
			--progress-spinner off --cache-dir .pip-audit-cache

# --- Agent: Celes (apps/api/src/celestigin/celes, apps/api/tests/celes) ---
verify-agent: agent-lint agent-test api-audit

agent-lint:
	cd $(API) && uv run ruff check $(AGENT_PATHS) && uv run ruff format --check $(AGENT_PATHS) \
		&& uv run pyright $(AGENT_PATHS)

agent-test:
	cd $(API) && uv run pytest tests/celes

# --- Web: Next.js frontend (apps/web) ---
verify-web: web-lint web-test web-audit

web-install:
	cd $(WEB) && pnpm install --frozen-lockfile

web-lint: web-install
	cd $(WEB) && pnpm lint && pnpm format:check && pnpm typecheck

web-test: web-install
	cd $(WEB) && pnpm exec playwright install $(PLAYWRIGHT_INSTALL_FLAGS) chromium && pnpm test:e2e

web-audit: web-install
	cd $(WEB) && pnpm audit --prod --audit-level=high && pnpm audit signatures

# --- Repo-wide: committed secrets, full git history ---
audit-secrets:
	scripts/gitleaks.sh git --redact --no-banner .

# --- Dev stack (compose.yaml): postgres, api :8000, web :3000, hot reload via Compose Watch ---
dev:
	docker compose up --build --watch

# --- Git pre-commit hook (.githooks/pre-commit): gitleaks on the staged diff, then
# <side>-lint and <side>-audit for each app with staged changes ---
hooks:
	git config core.hooksPath .githooks
