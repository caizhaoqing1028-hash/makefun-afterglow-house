#!/usr/bin/env bash
# Brings the painted art (made for this game by the art director, see ASSETS.md) into game/assets,
# resized for the game: tiling surfaces at 1024 px, figure cards at 512×768 with their alpha kept,
# story pictures at 768 px wide. Usage: art/import_painted.sh <folder of painted originals>
set -euo pipefail
SRC="$1"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
T="$HERE/game/assets/textures"
F="$HERE/game/assets/figures"
P="$HERE/game/assets/pictures"
mkdir -p "$T" "$F" "$P"

surface() { # original, game name
  if [ -f "$SRC/$1" ]; then ffmpeg -v error -y -i "$SRC/$1" -vf "scale=1024:1024:flags=lanczos" -q:v 3 "$T/$2.jpg" && echo "surface $2"; fi
}
figure() {
  if [ -f "$SRC/$1" ]; then ffmpeg -v error -y -i "$SRC/$1" -vf "scale=512:768:flags=lanczos,format=rgba" "$F/$2.png" && echo "figure $2"; fi
}
picture() {
  if [ -f "$SRC/$1" ]; then ffmpeg -v error -y -i "$SRC/$1" -vf "scale=768:-1:flags=lanczos" -q:v 3 "$P/$2.jpg" && echo "picture $2"; fi
}
mask() {
  if [ -f "$SRC/$1" ]; then ffmpeg -v error -y -i "$SRC/$1" -vf "scale=1024:1024:flags=lanczos,format=gray" "$T/$2.png" && echo "mask $2"; fi
}

surface A01_wall_nursery.jpg wall-nursery
surface A02_floor_boards.jpg floor-boards
surface A03_ceiling_plaster.jpg plaster
surface A04_wainscot_panel.jpg wainscot
figure A07a_unlit_standing.png unlit-standing
figure A07b_unlit_doorframe.png unlit-doorframe
figure A07c_unlit_reaching.png unlit-reaching
picture A08a_drawing_family.jpg drawing-family
picture A08b_drawing_tall_man.jpg drawing-tall-man
picture A08c_drawing_by_the_bed.jpg drawing-by-the-bed
mask A06_glow_marks_mask.png brush-marks
decal() {
  if [ -f "$SRC/$1" ]; then ffmpeg -v error -y -i "$SRC/$1" -vf "scale=512:512:flags=lanczos,format=rgba" "$T/$2.png" && echo "decal $2"; fi
}
decal A05_decal_damp.png decal-damp
gobo() {
  if [ -f "$SRC/$1" ]; then ffmpeg -v error -y -i "$SRC/$1" -vf "scale=256:256:flags=lanczos,format=gray" "$T/$2.png" && echo "gobo $2"; fi
}
gobo A10_torch_gobo.png torch-gobo
if [ -f "$SRC/A11_window_night.jpg" ]; then ffmpeg -v error -y -i "$SRC/A11_window_night.jpg" -vf "scale=384:512:flags=lanczos" -q:v 4 "$T/window-night.jpg" && echo "window window-night"; fi
