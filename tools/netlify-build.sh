#!/usr/bin/env bash
# Netlify deploy build for the bio-armour test stage (branch claude/s1-newlook).
#
# Why this exists: bio sprites are ~37% of the single-file build's bytes.
# oxipng lossless re-encodes them ~34% smaller with zero pixels changed,
# which is pure load-time win for the player. We optimize only bio_*.png
# (Pat's call: other sprites may be trashed in a later overhaul, so no
# work spent on them), and only in Netlify's ephemeral deploy checkout —
# source art in the repo is never modified, so this is reversible by
# deleting netlify.toml + this script.
#
# Failure policy: any oxipng problem (download, checksum, run) warns and
# falls back to building with unoptimized sprites. Worst case is a slower
# load, never a broken deploy.
set -u

OXIPNG_VERSION="10.2.1"
OXIPNG_FILE="oxipng-${OXIPNG_VERSION}-x86_64-unknown-linux-musl.tar.gz"
OXIPNG_URL="${OXIPNG_URL:-https://github.com/oxipng/oxipng/releases/download/v${OXIPNG_VERSION}/${OXIPNG_FILE}}"
OXIPNG_SHA256="${OXIPNG_SHA256:-1813750ef592c5350ca79c88f98b2c0876d05c826dc7156245256d4255c1ad17}"

optimize_bio_sprites() {
  local tmp bin
  tmp="$(mktemp -d)" || return 1
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" RETURN

  echo "oxipng: downloading pinned ${OXIPNG_VERSION}..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL --retry 2 -o "$tmp/oxipng.tar.gz" "$OXIPNG_URL" || return 1
  elif command -v wget >/dev/null 2>&1; then
    wget -q -O "$tmp/oxipng.tar.gz" "$OXIPNG_URL" || return 1
  else
    echo "oxipng: no curl/wget available" >&2
    return 1
  fi

  echo "${OXIPNG_SHA256}  $tmp/oxipng.tar.gz" | sha256sum -c - >/dev/null || {
    echo "oxipng: checksum mismatch, refusing to run" >&2
    return 1
  }

  tar -xzf "$tmp/oxipng.tar.gz" -C "$tmp" || return 1
  bin="$(find "$tmp" -name oxipng -type f | head -n 1)"
  [ -n "$bin" ] || return 1
  chmod +x "$bin"

  local before after
  before="$(du -cb art/pixel/bio_*.png | tail -n 1 | cut -f1)"
  echo "oxipng: optimizing bio sprites (${before} bytes)..."
  "$bin" -o 4 --strip safe -q art/pixel/bio_*.png || return 1
  after="$(du -cb art/pixel/bio_*.png | tail -n 1 | cut -f1)"
  echo "oxipng: bio sprites ${before} -> ${after} bytes"
}

if ! optimize_bio_sprites; then
  echo "oxipng: WARNING optimization failed, building unoptimized" >&2
fi

node tools/build.mjs --test && cp dist/graft-test.html dist/index.html
