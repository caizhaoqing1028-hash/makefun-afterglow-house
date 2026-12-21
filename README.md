# Afterglow House

[![best-horror-game-20261220-1600](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/c/best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/caizhaoqing1028-hash/makefun-afterglow-house/rank.svg)](https://make.fun/c/best-horror-game-20261220-1600)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/caizhaoqing1028-hash/makefun-afterglow-house/reward.svg)](https://make.fun/c/best-horror-game-20261220-1600)

**It can only stand where your light has faded.** An entry to the make.fun bounty
[Best horror game](https://make.fun/bounty/best-horror-game-20261220-1600).

A first-person horror game for the desktop browser, keyboard and mouse. Aurel Merrow painted
every wall of his house with the luminous paint he used on clock dials, so his daughter would
never be in the dark. Your torch charges the paint; it glows green behind you and slowly dies.
The thing that lives in the house can only stand where the glow has gone out.

- **13 rooms**: the clock shop, the nursery, the parlour, the dining room, the darkroom, the
  conservatory, the attic, the cellar, Father's paint room, the coal store and its well, the
  Merrows' bedroom, the bathroom and the garden, each with its own story and its own trick.
- **3 nights**: Father's notebooks; the photographs; the door.
- **4 things in the dark**: the Unlit (stands where the light faded), the Moth (drinks the
  brightest light), the Still One (moves only when you do), the Listener (blind; it hears you).
- **4 habits it learns**, and uses: the side you never light (it comes from there), the door you
  always use and the room you rest in (it waits there), how often you narrow the beam (it closes in faster).
- Father's tins of luminous paint (Q daubs a patch it cannot stand on), wardrobes to hide in,
  and the house plan (M) that shows the way to your next errand door by door.
- What you can see is labelled as you play: each thing in sight with its rule, and the floor
  that still glows with how many seconds until it is spent and the Unlit may stand there.
- Caught, you see the night on the plan (your route, what still glowed, where it reached you)
  and what would have saved you next time.

## Play

```
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome and click to go in.

WASD walk · mouse look (or drag, or ← →) · F torch · hold right mouse to narrow the beam · Shift hurry ·
Ctrl creep · E take, hold to use, hide · Q daub paint · R change battery · M the house plan · H hide the readout

## How it is made

- `game/src/rules/`: one file for each rule of the game, named for what it does
  (`light-falls-off.js`, `afterglow-fades-behind-you.js`, `scarce-light-forces-choices.js`, …).
- `game/src/threats/`: the three things in the dark.
- `game/src/rooms/`: one file a room: its furniture, its story and how it changes each night.
- `game/src/house/`: the floor plan, the walls and doors built from it, the night at the windows.
- `art/`: the programs that model the furniture (sand3d in Blender) and import the painted art.
- `ASSETS.md`: where every image, model and sound comes from.

three.js r170 (MIT) is vendored as `game/vendor/three.module.min.js`.
