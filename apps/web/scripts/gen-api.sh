#!/usr/bin/env bash
# Regenerate the typed API client from the FastAPI app's OpenAPI schema.
# Needs no running server: the schema is dumped in-process via `uv run`.
set -euo pipefail
cd "$(dirname "$0")/.."
(cd ../api && uv run python -c \
  'import json; from celestigin.http.app import app; print(json.dumps(app.openapi(), indent=2))') \
  > lib/api/openapi.json
pnpm exec openapi-typescript lib/api/openapi.json -o lib/api/schema.d.ts
