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

# The second batch: the other rooms' surfaces, the other two things, the story pictures.
surface B01_attic_boards.jpg attic-boards
surface B02_darkroom_wall.jpg darkroom-wall
surface B08_cellar_brick.jpg cellar-brick
cells() { # original, columns, cell width px, cell height px, names...
  local file="$1" n="$2" w="$3" h="$4"
  shift 4
  [ -f "$SRC/$file" ] || return 0
  local cw ch i=0
  cw=$(( $(ffprobe -v error -select_streams v:0 -show_entries stream=width -of csv=p=0 "$SRC/$file") / n ))
  ch=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$SRC/$file")
  for name in "$@"; do
    ffmpeg -v error -y -i "$SRC/$file" -vf "crop=$cw:$ch:$((i * cw)):0,scale=$w:$h:flags=lanczos,format=rgba" "$F/$name.png" && echo "figure $name"
    i=$((i + 1))
  done
}
cells B04_sheeted_shapes.png 4 256 683 still-standing sheet-armchair sheet-coatrack still-reaching
cells B05_moth.png 2 384 512 moth-resting moth-spread
if [ -f "$SRC/B03_darkroom_prints.png" ]; then ffmpeg -v error -y -i "$SRC/B03_darkroom_prints.png" -vf "scale=1152:768:flags=lanczos" -q:v 3 "$P/darkroom-prints.jpg" && echo "picture darkroom-prints"; fi
portrait() {
  if [ -f "$SRC/$1" ]; then ffmpeg -v error -y -i "$SRC/$1" -vf "scale=640:800:flags=lanczos" -q:v 3 "$P/$2.jpg" && echo "picture $2"; fi
}
portrait B06a_portrait.jpg portrait
portrait B06b_portrait_behind.jpg portrait-behind
portrait B06c_portrait_hand.jpg portrait-hand
if [ -f "$SRC/B09_plan_paper.jpg" ]; then ffmpeg -v error -y -i "$SRC/B09_plan_paper.jpg" -vf "scale=1152:768:flags=lanczos" -q:v 4 "$P/plan-paper.jpg" && echo "picture plan-paper"; fi
if [ -f "$SRC/B10_house_night.jpg" ]; then ffmpeg -v error -y -i "$SRC/B10_house_night.jpg" -vf "scale=1280:-1:flags=lanczos" -q:v 4 "$P/house-night.jpg" && echo "picture house-night"; fi
if [ -f "$SRC/B07_clock_dials.png" ]; then ffmpeg -v error -y -i "$SRC/B07_clock_dials.png" -vf "scale=768:768:flags=lanczos" -q:v 3 "$P/clock-dials.jpg" && echo "picture clock-dials"; fi
# The third batch: the Unlit's face, close, for the moment it catches you.
if [ -f "$SRC/C01_unlit_face_close.png" ]; then ffmpeg -v error -y -i "$SRC/C01_unlit_face_close.png" -vf "scale=1152:768:flags=lanczos,format=rgba" "$F/unlit-face.png" && echo "figure unlit-face"; fi
# The fourth thing: the Listener, two poses and its face, close.
cells D01_listener.png 2 384 512 listener-listening listener-rising
if [ -f "$SRC/D02_listener_close.png" ]; then ffmpeg -v error -y -i "$SRC/D02_listener_close.png" -vf "scale=1152:768:flags=lanczos,format=rgba" "$F/listener-face.png" && echo "figure listener-face"; fi
