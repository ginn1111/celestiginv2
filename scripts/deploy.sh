#!/usr/bin/env bash
# Deploy Celestigin to production.
#
#   scripts/deploy.sh [all|api|web]     (default: all)
#
#   api      run migrations against DATABASE_URL, then trigger the Render deploy hook (Render builds apps/api from git)
#   web      build the OpenNext Worker from this checkout and deploy it to Cloudflare
#   all      api -> web
#
# Credentials come from .env.production (copy .env.production.example), or the
# file named by DEPLOY_ENV_FILE. Test the same builds first with compose.prod.yaml.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
env_file="${DEPLOY_ENV_FILE:-$root/.env.production}"

die() { printf 'deploy: %s\n' "$*" >&2; exit 1; }
log() { printf '\n==> %s\n' "$*"; }

require() {
  local name
  for name; do
    [[ -n ${!name:-} ]] || die "$name is empty in $env_file"
  done
}

# Render builds `branch` from render.yaml and Cloudflare builds this checkout,
# so HEAD must be that pushed commit.
deploy_branch=main

require_pushed() {
  [[ -z $(git -C "$root" status --porcelain) ]] || die "working tree is dirty; commit or stash first"
  git -C "$root" fetch --quiet origin "$deploy_branch"
  local head remote
  head=$(git -C "$root" rev-parse HEAD)
  remote=$(git -C "$root" rev-parse "origin/$deploy_branch")
  [[ $head == "$remote" ]] || die "HEAD $head is not origin/$deploy_branch $remote; push or check out $deploy_branch"
}

# Render has no release step on the free plan, so migrate before the new build goes live.
# DATABASE_URL in .env.production is the Supabase URL (session or direct connection preferred).
migrate() {
  log "Applying database migrations"
  (cd "$root/apps/api" && uv run --locked --no-dev alembic upgrade head)
}

deploy_api() {
  migrate
  log "Triggering Render deploy of origin/$deploy_branch"
  curl --fail-with-body --silent --show-error --request POST "$RENDER_DEPLOY_HOOK_URL"
  printf '\nRender is building; follow it in the dashboard. Health check: %s/api/health\n' "$API_ORIGIN"
}

deploy_web() {
  log "Building and deploying the Cloudflare Worker (API_ORIGIN=$API_ORIGIN)"
  (
    cd "$root/apps/web"
    pnpm install --frozen-lockfile
    pnpm exec opennextjs-cloudflare build
    pnpm exec opennextjs-cloudflare deploy
  )
}

target="${1:-all}"
case $target in
  all) needs=(DATABASE_URL RENDER_DEPLOY_HOOK_URL API_ORIGIN CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID) ;;
  api) needs=(DATABASE_URL RENDER_DEPLOY_HOOK_URL API_ORIGIN) ;;
  web) needs=(API_ORIGIN CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID) ;;
  *) die "usage: scripts/deploy.sh [all|api|web]" ;;
esac

[[ -f $env_file ]] || die "missing $env_file; copy .env.production.example and fill it in"
set -a
# shellcheck source=/dev/null
source "$env_file"
set +a

require "${needs[@]}"
require_pushed

case $target in
  all) deploy_api; deploy_web ;;
  api) deploy_api ;;
  web) deploy_web ;;
esac
