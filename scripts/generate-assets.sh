#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/assets/source"
OUT="$ROOT/assets/images"
mkdir -p "$OUT"

rsvg-convert -w 1024 -h 1024 "$SRC/icon.svg" -o "$OUT/icon.png"
rsvg-convert -w 1024 -h 1024 "$SRC/adaptive-foreground.svg" -o "$OUT/android-icon-foreground.png"
rsvg-convert -w 1024 -h 1024 "$SRC/adaptive-monochrome.svg" -o "$OUT/android-icon-monochrome.png"
rsvg-convert -w 512 -h 512 "$SRC/splash.svg" -o "$OUT/splash-icon.png"
rsvg-convert -w 64 -h 64 "$SRC/icon.svg" -o "$OUT/favicon.png"
convert -size 1024x1024 xc:"#F6EFE2" "$OUT/android-icon-background.png"

echo "Assets gerados em $OUT"
