#!/usr/bin/env bash
# Runs the pinned gitleaks, downloading it once into .tools/ with its checksum verified.
set -euo pipefail

version=8.30.1
root=$(cd "$(dirname "$0")/.." && pwd)
dir="$root/.tools/gitleaks-$version"
bin="$dir/gitleaks"

if [[ ! -x $bin ]]; then
  case "$(uname -s)-$(uname -m)" in
    Linux-x86_64) platform=linux_x64 ;;
    Linux-aarch64) platform=linux_arm64 ;;
    Darwin-x86_64) platform=darwin_x64 ;;
    Darwin-arm64) platform=darwin_arm64 ;;
    *) echo "gitleaks.sh: no gitleaks build for $(uname -s)-$(uname -m)" >&2; exit 1 ;;
  esac
  archive="gitleaks_${version}_${platform}.tar.gz"
  base="https://github.com/gitleaks/gitleaks/releases/download/v$version"
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL -o "$tmp/$archive" "$base/$archive"
  curl -fsSL -o "$tmp/checksums.txt" "$base/gitleaks_${version}_checksums.txt"
  if command -v sha256sum >/dev/null; then sha=(sha256sum); else sha=(shasum -a 256); fi
  (cd "$tmp" && grep " $archive\$" checksums.txt | "${sha[@]}" -c - >/dev/null)
  mkdir -p "$dir"
  tar -xzf "$tmp/$archive" -C "$dir" gitleaks
fi

exec "$bin" "$@"
