#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.." || exit 1

vendor_dir="src/includes/vendor"
js_dir="$vendor_dir/js"
tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

if ! command -v npm > /dev/null 2>&1; then
  echo " ✗  npm is required to update vendored packages"
  exit 1
fi

version="$(npm view turndown version)"
npm pack "turndown@$version" --pack-destination "$tmp_dir" --silent > /dev/null
tar -xzf "$tmp_dir/turndown-$version.tgz" -C "$tmp_dir"

cp "$tmp_dir/package/dist/turndown.js" "$js_dir/turndown.js"
cp "$tmp_dir/package/LICENSE" "$vendor_dir/turndown.LICENSE"
printf '%s\n' "$version" > "$vendor_dir/turndown.version"

if ! grep -q 'TurndownService' "$js_dir/turndown.js"; then
  echo " ✗  Downloaded file does not look like turndown"
  exit 1
fi

echo " ✓  Vendored turndown $version"
