#!/usr/bin/env bash
# Netlify deploy build for the bio-armour test stage (branch claude/s1-newlook).
#
# Why this exists: bio sprites are ~37% of the single-file build's bytes.
# Two deploy-time steps shrink them, only in Netlify's ephemeral deploy
# checkout — source art in the repo is never modified, so this is
# reversible by deleting netlify.toml + this script:
#   1. pngquant 128-colour palette (Pat approved 2026-12-16 after the
#      planet trial: no visible difference at game size, no banding).
#      Quality-gated 70-95 and --skip-if-larger, so any sprite that
#      would suffer or grow keeps its original pixels.
#   2. oxipng lossless re-encode (~34% smaller, zero pixels changed).
# We optimize only bio_*.png (Pat's call: other sprites may be trashed
# in a later overhaul, so no work spent on them; the UI hero painting
# is deliberately not palette-stepped until trialled separately).
#
# Failure policy: any pngquant/oxipng problem (download, checksum, run)
# warns and falls back to building with whatever sprites are on disk.
# Worst case is a slower load, never a broken deploy.
set -u

OXIPNG_VERSION="10.2.1"
OXIPNG_FILE="oxipng-${OXIPNG_VERSION}-x86_64-unknown-linux-musl.tar.gz"
OXIPNG_URL="${OXIPNG_URL:-https://github.com/oxipng/oxipng/releases/download/v${OXIPNG_VERSION}/${OXIPNG_FILE}}"
OXIPNG_SHA256="${OXIPNG_SHA256:-1813750ef592c5350ca79c88f98b2c0876d05c826dc7156245256d4255c1ad17}"

PNGQUANT_VERSION="3.0.3"
PNGQUANT_URL="${PNGQUANT_URL:-https://pngquant.org/pngquant-linux.tar.bz2}"
PNGQUANT_SHA256="${PNGQUANT_SHA256:-25d09032f48760d34397155f3267ffadfbbbaeb2b8b39496022fc2ef1d82529e}"

# download_pinned <name> <url> <sha256> <dest>
download_pinned() {
  local name="$1" url="$2" sha="$3" dest="$4"
  echo "${name}: downloading pinned archive..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL --retry 2 -o "$dest" "$url" || return 1
  elif command -v wget >/dev/null 2>&1; then
    wget -q -O "$dest" "$url" || return 1
  else
    echo "${name}: no curl/wget available" >&2
    return 1
  fi
  echo "${sha}  ${dest}" | sha256sum -c - >/dev/null || {
    echo "${name}: checksum mismatch, refusing to run" >&2
    return 1
  }
}

bio_bytes() { du -cb art/pixel/bio_*.png | tail -n 1 | cut -f1; }

palette_bio_sprites() {
  local tmp bin before after rc
  tmp="$(mktemp -d)" || return 1
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" RETURN

  download_pinned pngquant "$PNGQUANT_URL" "$PNGQUANT_SHA256" "$tmp/pngquant.tar.bz2" || return 1
  tar -xjf "$tmp/pngquant.tar.bz2" -C "$tmp" || return 1
  bin="$(find "$tmp" -name pngquant -type f | head -n 1)"
  [ -n "$bin" ] || return 1
  chmod +x "$bin"

  before="$(bio_bytes)"
  echo "pngquant: palette-stepping bio sprites to 128 colours (${before} bytes)..."
  # Exit 98/99 = some sprites skipped by the quality/size gate and kept
  # original — that is the gate working, not a failure. The batch still
  # processes every other file.
  "$bin" --force --skip-if-larger --strip --quality=70-95 --ext .png 128 -- art/pixel/bio_*.png
  rc=$?
  if [ "$rc" -ne 0 ] && [ "$rc" -ne 98 ] && [ "$rc" -ne 99 ]; then
    echo "pngquant: exited ${rc}" >&2
    return 1
  fi
  after="$(bio_bytes)"
  echo "pngquant: bio sprites ${before} -> ${after} bytes"
}

optimize_bio_sprites() {
  local tmp bin before after
  tmp="$(mktemp -d)" || return 1
  # shellcheck disable=SC2064
  trap "rm -rf '$tmp'" RETURN

  download_pinned oxipng "$OXIPNG_URL" "$OXIPNG_SHA256" "$tmp/oxipng.tar.gz" || return 1
  tar -xzf "$tmp/oxipng.tar.gz" -C "$tmp" || return 1
  bin="$(find "$tmp" -name oxipng -type f | head -n 1)"
  [ -n "$bin" ] || return 1
  chmod +x "$bin"

  before="$(bio_bytes)"
  echo "oxipng: optimizing bio sprites (${before} bytes)..."
  "$bin" -o 4 --strip safe -q art/pixel/bio_*.png || return 1
  after="$(bio_bytes)"
  echo "oxipng: bio sprites ${before} -> ${after} bytes"
}

if ! palette_bio_sprites; then
  echo "pngquant: WARNING palette step failed, continuing without it" >&2
fi

if ! optimize_bio_sprites; then
  echo "oxipng: WARNING optimization failed, building unoptimized" >&2
fi

node tools/build.mjs --test && cp dist/graft-test.html dist/index.html
