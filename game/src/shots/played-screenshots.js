// Screenshots that are played, not posed: each drives the real controls (keys held down, the
// view turned toward the next waypoint), the real torch and the real rules for a stretch of a
// night, then stops on the frame. Open the game with ?shot=plan, ?shot=attic or ?shot=caught.

const FPS = 30;

/** Holds keys and steps the game for `seconds`, turning toward (x, z) when given. */
function play(api, seconds, { keys = [], toward = null, side = 0, narrow = false, pitch = -0.05 } = {}) {
  const { controls, torch, step } = api;
  controls.enabled = true;
  controls.keys = new Set(keys);
  torch.narrow = narrow;
  const frames = Math.round(seconds * FPS);
  for (let i = 0; i < frames; i += 1) {
    if (toward) {
      const dx = toward[0] - controls.position.x;
      const dz = toward[1] - controls.position.z;
      if (Math.hypot(dx, dz) < 0.3) break;
      // Facing is (-sin yaw, -cos yaw); `side` turns the view that many radians right of the way.
      controls.yaw = Math.atan2(-dx, -dz) - side;
    }
    controls.pitch = pitch;
    step(1 / FPS);
    if (api.game.mode !== 'play') break;
  }
  controls.keys = new Set();
}

/** Walks a route of waypoints; with `side` the beam looks right of the way (W+A keeps the walk on it). */
function walk(api, route, { side = 0, narrow = false, creep = false } = {}) {
  const keys = side > 0.1 ? ['KeyW', 'KeyA'] : side < -0.1 ? ['KeyW', 'KeyD'] : ['KeyW'];
  if (creep) keys.push('ControlLeft');
  for (const point of route) play(api, 20, { keys, toward: point, side, narrow });
}

function take(api, at = null, seconds = 0.2) {
  if (at) api.controls.yaw = Math.atan2(-(at[0] - api.controls.position.x), -(at[1] - api.controls.position.z));
  api.controls.pitch = -0.4;
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
  play(api, seconds);
  document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }));
  play(api, 0.1);
}

function freeze(api) {
  api.controls.enabled = false;
  if (api.game.mode === 'play') api.game.mode = 'shot';
}

/**
 * The house plan on the first night: in through the shop, the parlour and the nursery for
 * Father's notebooks, the beam always on the right (it learns that), a long rest in the parlour
 * (it learns that too), the Unlit glimpsed where the shop's paint died; then M.
 */
function planShot(api) {
  const { unlit, housePlan, startNight } = api;
  startNight(0);
  unlit.active = false;
  const right = Math.PI / 4;
  walk(api, [[8.6, 15.0], [6.4, 15.0], [3.4, 14.2], [1.4, 15.1]], { side: right });
  take(api, [0.55, 15.35]);
  walk(api, [[2.3, 13.2], [2.0, 11.4], [3.8, 9.4], [4.4, 9.0]], { side: right });
  take(api, [4.62, 9.42]);
  play(api, 16, { pitch: -0.25 });
  walk(api, [[5.0, 7.2], [5.0, 5.2], [6.0, 2.2], [6.1, 1.6]], { side: right });
  take(api, [6.66, 1.05]);
  walk(api, [[5.0, 4.8], [5.0, 6.8], [6.4, 9.0], [8.2, 9.0], [9.0, 10.6]], { side: right });
  // It was seen standing in the dark of the shop, where the paint had faded.
  unlit.active = true;
  unlit.appearAt(5.6, 13.2, 'ground');
  housePlan.sighted('unlit', 5.6, 13.2, 'ground', api.now() - 24);
  unlit.active = false;
  housePlan.toggle(true);
  play(api, 0.2);
  freeze(api);
}

/**
 * The attic on the third night: up the ladder with the beam narrowed (it has learned that you
 * narrow it when afraid), creeping toward the sheets while one of them comes to meet you.
 */
function atticShot(api) {
  const { unlit, moth, stillOne, startNight, torch } = api;
  startNight(2);
  unlit.active = false;
  moth.active = false;
  walk(api, [[9.0, 13.0], [9.0, 10.5]]);
  for (let lap = 0; lap < 3; lap += 1) walk(api, [[9.6, 8.2], [9.0, 10.6]]);
  for (let lap = 0; lap < 3; lap += 1) walk(api, [[9.6, 8.2], [9.0, 10.6]], { narrow: true });
  walk(api, [[10.2, 7.8]], { narrow: true });
  take(api);
  stillOne.active = true;
  stillOne.level = 'attic';
  stillOne.x = 3.2;
  stillOne.z = 5.1;
  torch.narrow = true;
  walk(api, [[7.8, 5.0]], { narrow: true, creep: true });
  api.controls.yaw = Math.atan2(-(stillOne.x - api.controls.position.x), -(stillOne.z - api.controls.position.z));
  play(api, 0.5, { keys: ['KeyW', 'ControlLeft'], narrow: true, pitch: 0.0 });
  freeze(api);
  // The words it has just learned are still on screen: show them without the fade-in.
  const words = document.querySelector('.hud .learned');
  if (words) words.style.transition = 'none';
}

/**
 * Caught on the second night: the beam kept to one side upstairs-to-downstairs (it learns that),
 * then down through the shop's trapdoor and a run across the wet cellar floor toward the well.
 * The Listener hears every splash.
 */
function caughtShot(api) {
  const { unlit, moth, startNight } = api;
  startNight(1);
  unlit.active = false;
  moth.active = false;
  walk(api, [[9.0, 13.5], [8.4, 15.0], [5.6, 15.0], [3.4, 13.2], [2.2, 16.4]], { side: Math.PI / 4 });
  for (let lap = 0; lap < 3; lap += 1) walk(api, [[2.6, 13.6], [5.4, 13.3], [3.0, 16.6]], { side: Math.PI / 4 });
  walk(api, [[1.5, 16.6]]);
  take(api);
  walk(api, [[3.0, 13.2], [7.6, 15.2], [9.6, 15.2]]);
  api.controls.keys = new Set(['KeyW', 'ShiftLeft']);
  play(api, 12, { keys: ['KeyW', 'ShiftLeft'], toward: [11.4, 14.9] });
  play(api, 12, { pitch: -0.05 });
  // Its face is in yours for a moment; then the card.
  while (api.game.mode === 'lunge') if (api.lunge.update(1 / FPS, api.camera)) api.game.afterLunge();
}

export const PLAYED_SHOTS = { plan: planShot, attic: atticShot, caught: caughtShot };
