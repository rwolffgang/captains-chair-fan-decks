#!/usr/bin/env bash
# Generates card art for the prompt kit with Codex image generation (your
# ChatGPT login), one card at a time, into packs/<pack>/override/.
#
#   PACK=atlantis tools/codex-art.sh 01 02 03   # card folders by number
#
# Needs `npm run kit -- <pack>` first. Afterwards run `npm run cards -- <pack>`.
#
# The image tool paints at about 1.6 MP (1060 × 1484 for 5:7) whatever the
# prompt asks. Each painting is kept untouched in work/<pack>/raw/ and saved to
# override/ as a JPEG master at twice the card's resolution (2340 px wide,
# Lanczos), so fit-faces or a hand crop can zoom in up to 2× and still cover the
# 1170 × 1635 card at full resolution.
set -euo pipefail
shopt -s nullglob

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PACK="${PACK:-firefly}"
WORK="$ROOT/work/$PACK"
OVERRIDE="$ROOT/packs/$PACK/override"
KIT="$WORK/prompt-kit"
CODEX="${CODEX:-/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex}"
mkdir -p "$OVERRIDE" "$WORK/codex-logs" "$WORK/raw"
# 2 × the card (1170 × 1635), filling it: the shorter side decides, nothing is cut
MASTER=2340x3270^

for num in "$@"; do
	dir=$(ls -d "$KIT/cards/$num-"* | head -1)
	key=$(sed -n 's/^Save the art as `packs\/[^/]*\/override\/\(.*\)\.png`\./\1/p' "$dir/prompt.md")
	prompt=$(awk '/^## A\. Art only/{a=1;next} /^## B\./{a=0} a' "$dir/prompt.md")
	out="$OVERRIDE/$key.png"
	images=()
	for f in "$KIT"/style/style-*.jpg "$dir"/style-suit.* "$dir"/likeness.*; do images+=(-i "$f"); done
	echo "== $num $key → $out"
	# the prompt goes in on stdin: `-i` takes several files and would swallow it
	styles=("$KIT"/style/style-*.jpg)
	refs="The attached images are references: style-1..${#styles[@]} are printed cards whose look you must match."
	suit=("$dir"/style-suit.*)
	[ ${#suit[@]} -gt 0 ] && refs="$refs The next one (style-suit) shows the printed art of this card's suit: imitate its treatment."
	likeness=("$dir"/likeness.*)
	[ ${#likeness[@]} -eq 1 ] && refs="$refs The last one (likeness) is a still from the series for the subject's likeness."
	[ ${#likeness[@]} -gt 1 ] && refs="$refs The last ${#likeness[@]} (likeness*) are references for the subject's likeness."
	printf '%s' "$refs

Use your image generation tool to create exactly one image for this brief:

$prompt

Then save that generated image as the PNG file override/$key.png (relative to the current directory), copying it from wherever the image tool stored it. Do not do anything else, and do not edit any other file." |
		"$CODEX" exec --skip-git-repo-check --cd "$ROOT/packs/$PACK" -s workspace-write "${images[@]}" \
			> "$WORK/codex-logs/$key.log" 2>&1 || echo "   codex exited with $?"
	if [ ! -f "$out" ]; then echo "   NO IMAGE — see codex-logs/$key.log"; continue; fi
	raw="$WORK/raw/$key.png"
	mv "$out" "$raw"
	rm -f "$OVERRIDE/$key".{png,jpg,jpeg,webp}
	magick "$raw" -filter Lanczos -resize "$MASTER" -unsharp 0x1+0.6+0.02 -quality 92 "$OVERRIDE/$key.jpg"
	echo "   saved $(magick identify -format '%wx%h' "$OVERRIDE/$key.jpg") master ($(du -h "$OVERRIDE/$key.jpg" | cut -f1)), raw $(magick identify -format '%wx%h' "$raw")"
done
