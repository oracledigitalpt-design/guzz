#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p dist/assets
magick originals/cover.png -strip -quality 84 dist/assets/campaign.webp
magick originals/cover.png -crop 740x1024+777+0 +repage -strip -quality 84 dist/assets/campaign-mobile.webp
for color in obsidian ivory forest stone burgundy; do
  for tile in front:0:0 back:768:0 side:0:512 macro:768:512; do
    IFS=: read -r view x y <<<"$tile"
    magick "originals/$color.png" -crop "768x512+$x+$y" +repage -fuzz 4% -trim +repage -bordercolor none -border 6 -strip -quality 86 "dist/assets/$color-$view.webp"
  done
done
