# Where every asset in Afterglow House comes from

Nothing in `game/` was downloaded. Every image, model and sound was made for this game, in the
two agent sessions uploaded with it, or is drawn by the game's own code. No CC0 or stock asset,
no paid generation service.

## Painted art (AI image generation, made for this game)

Painted by the art director agent (OpenAI Codex with its built-in image generation) from the
art brief we wrote for each piece (subject, size, palette, tiling, how it is used). Originals
are converted and resized by `art/import_painted.sh`; screenshots are the game's own renders,
never these images on their own.

| In the game | Brief | What it is for |
|---|---|---|
| `assets/textures/wall-nursery.jpg` | A01 | The nursery's star-and-moon wallpaper (tiles every 1.4 m) |
| `assets/textures/floor-boards.jpg` | A02 | Old oak floorboards (2 m tile) |
| `assets/textures/plaster.jpg` | A03 | Ceiling plaster with hairline cracks (2.4 m tile) |
| `assets/textures/wainscot.jpg` | A04 | Painted panelling below the dado rail |
| `assets/textures/decal-damp.png` | A05 | Damp running down from the cornices (transparent decal) |
| `assets/textures/brush-marks.png` | A06 | Where Father's luminous brush went: stars, moons, numerals (glow mask) |
| `assets/figures/unlit-standing.png`, `unlit-doorframe.png`, `unlit-reaching.png` | A07a–c | The Unlit's three poses (cards that face the camera) |
| `assets/pictures/drawing-family.jpg`, `drawing-tall-man.jpg`, `drawing-by-the-bed.jpg` | A08a–c | Ivy's crayon drawing, redrawn each night |
| `assets/textures/torch-gobo.png` | A10 | The torch's beam pattern |
| `assets/textures/window-night.jpg` | A11 | The garden behind every window |
| `assets/textures/attic-boards.jpg` | B01 | Attic gables, walls and floor |
| `assets/textures/darkroom-wall.jpg` | B02 | The darkroom's black-painted walls |
| `assets/pictures/darkroom-prints.jpg` | B03 | The three prints that develop on the line |
| `assets/figures/still-standing.png`, `still-reaching.png` | B04a, B04d | The Still One's two poses |
| `assets/figures/sheet-armchair.png`, `sheet-coatrack.png` | B04b, B04c | Sheeted furniture painted on the same linen, to hide it among |
| `assets/figures/moth-resting.png`, `moth-spread.png` | B05 | The Moth, wings folded and spread |
| `assets/pictures/portrait.jpg`, `portrait-behind.jpg`, `portrait-hand.jpg` | B06a–c | The family portrait over the parlour fire, repainted each night |
| `assets/textures/cellar-brick.jpg` | B08 | Wet brick in the cellar and the conservatory's low walls |
| `assets/pictures/plan-paper.jpg` | B09 | Father's drafting paper under the house plan (M) |
| `assets/pictures/house-night.jpg` | B10 | The house at night, behind the title and the escape |
| `assets/pictures/clock-dials.jpg` | B07 | Nine enamel dials for the clocks in the shop and on the easel |
| `assets/figures/unlit-face.png` | C01 | The Unlit's blank dial face, close, the moment it catches you |
| `assets/figures/listener-listening.png`, `listener-rising.png` | D01 | The Listener crouched to listen, and risen |
| `assets/figures/listener-face.png` | D02 | The Listener's paper horn, close, the moment it catches you |

## Models (our programs, built with sand3d)

Every piece of furniture and every prop in `assets/models/` is built by our own Python programs
in `art/` (`furniture.py`, `nursery.py`, `items.py`, `shop.py`, `parlour.py`, `darkroom.py`,
`attic.py`, `cellar_rooms.py`, `garden.py`), run headless in Blender with the sand3d modelling library (Apache-2.0; not shipped,
`art/run_sand3d.py` points at it). Textures on the models (grain, worn paint, rust, linen, velvet,
marble) are patterns those programs define. `art/slim-textures.mjs` re-encodes them as JPEG.

## Drawn by the game's code

- Wallpapers, floors and tiles with no painted map (damask, regency stripe, lino, quarry tiles,
  the front hall's encaustic floor, brick): `game/src/assets/surface-textures.js`.
- Clock dials and hands, the darkroom's blank prints, the stand-in portrait and drawing, the
  stand-in silhouettes: `game/src/rooms/clock-faces.js`, `darkroom.js`, `story-pictures.js`,
  `game/src/rules/one-thing-half-seen-in-the-dark.js`.
- The garden's lawn, its sheets on the line, the fence; the wet paint you daub, the spilt paint
  and small green hands in the paint room, the words in the bathroom mirror's steam:
  `game/src/rooms/garden.js`, `under-the-house.js`, `upstairs.js`,
  `game/src/rules/scarce-light-forces-choices.js`.
- Every sound (footsteps, ticking clocks, breath, the stings, the things' sounds): synthesized
  with WebAudio in `game/src/sound/spatial-sound.js`. No recordings.

## Library

- three.js r170 (MIT), `game/vendor/three.module.min.js`.
