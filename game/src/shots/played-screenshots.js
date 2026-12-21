// Screenshots that are played, not posed: each drives the real controls (keys held down, the
// view turned toward the next waypoint), the real torch and the real rules for a stretch of a
// night, then stops on the frame. Open the game with ?shot=cover, moth, still or caught (the four in screenshots/).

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
  // The first night's opening half minute first: what it learned then, it still knows.
  startNight(0);
  aFirstHalfMinute(api);
  api.game.mode = 'play';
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

/**
 * The paint room on the second night: down through the trapdoor, a tin of Father's paint daubed on
 * the floor ahead, footsteps that bring the Listener up from the well, then standing still in the
 * glow while it crouches at the edge of the light and listens. It learns where you rest.
 */
function paintShot(api) {
  const { unlit, moth, startNight, listener } = api;
  startNight(1);
  unlit.active = false;
  moth.active = false;
  // Tonight it starts in the far corner of the coal store.
  listener.appearAt(17.2, 17.3, 'cellar');
  walk(api, [[9.0, 13.5], [8.4, 15.0], [5.6, 15.0], [3.4, 13.2], [2.2, 16.4], [1.5, 16.6]]);
  take(api);
  // On tiptoe across the wet cellar (every ordinary step would carry to the well) and into the
  // paint room; then a tin daubed on the floor toward the door of the coal store.
  walk(api, [[3.0, 12.0], [8.3, 11.2], [10.4, 11.2], [13.5, 10.4]], { creep: true });
  // It has heard nothing: it is where it always waits, by the well, crouched to listen.
  listener.appearAt(13.0, 14.1, 'cellar');
  api.controls.yaw = Math.atan2(-(listener.x - api.controls.position.x), -(listener.z - api.controls.position.z)) + 0.05;
  play(api, 0.3, { pitch: -0.5 });
  api.daub();
  // Stand still in the glow and look through the door: there it is, listening.
  play(api, 15.5, { pitch: -0.3 });
  freeze(api);
  freeze(api);
  const words = document.querySelector('.hud .learned');
  if (words) words.style.transition = 'none';
}

/** Caught on the third night in the attic: walking toward the sheets while one of them walks to meet you. */
function stillShot(api) {
  const { unlit, moth, listener, stillOne, startNight } = api;
  // The first night's opening half minute first: what it learned then, it still knows.
  startNight(0);
  aFirstHalfMinute(api);
  api.game.mode = 'play';
  startNight(2);
  unlit.active = false;
  moth.active = false;
  listener.active = false;
  stillOne.active = false;
  walk(api, [[9.0, 13.5], [8.4, 15.0], [5.6, 15.0], [3.4, 13.2], [2.4, 16.2]], { side: Math.PI / 4 });
  walk(api, [[3.0, 13.4], [5.4, 13.4], [7.6, 15.0], [9.0, 12.0], [9.0, 9.6], [10.2, 7.8]], { side: Math.PI / 4 });
  take(api);
  stillOne.active = true;
  stillOne.level = 'attic';
  stillOne.x = 3.4;
  stillOne.z = 5.0;
  walk(api, [[7.4, 5.4]]);
  for (let i = 0; i < 12 && api.game.mode === 'play'; i += 1) play(api, 1, { keys: ['KeyW'], toward: [stillOne.x, stillOne.z] });
  if (api.game.mode === 'play') {
    // Stop, and look straight at them: which of the sheets was it?
    api.controls.yaw = Math.atan2(-(stillOne.x - api.controls.position.x), -(stillOne.z - api.controls.position.z)) - 0.12;
    // The beam narrowed on them: brighter where it falls, darker everywhere else.
    play(api, 0.6, { pitch: -0.12, narrow: true });
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' }));
    play(api, 0.05, { pitch: -0.12, narrow: true });
    freeze(api);
  }
  while (api.game.mode === 'lunge') if (api.lunge.update(1 / FPS, api.camera)) api.game.afterLunge();
}

/**
 * The Moth on the second night: you wait in the dining room with the torch on, and the brightest
 * light in the house draws it in from the conservatory, wings open, drinking your battery.
 */
function mothShot(api) {
  const { unlit, moth, listener, startNight } = api;
  // The first night's opening half minute (it carries what it learned into the next night).
  startNight(0);
  aFirstHalfMinute(api);
  api.game.mode = 'play';
  startNight(1);
  unlit.active = false;
  listener.active = false;
  walk(api, [[9.0, 15.0], [12.4, 15.0], [13.2, 16.7]]);
  // A tin of Father's paint daubed on the boards ahead, then two steps back: the Moth leaves the
  // torch for the brighter glow and comes down to drink it.
  const toward = (x, z) => Math.atan2(-(x - api.controls.position.x), -(z - api.controls.position.z));
  api.controls.yaw = toward(14.3, 14.6);
  play(api, 0.3, { pitch: -0.45 });
  const at = { x: api.controls.position.x - Math.sin(api.controls.yaw) * 1.1, z: api.controls.position.z - Math.cos(api.controls.yaw) * 1.1 };
  api.daub();
  play(api, 0.9, { keys: ['KeyS'], pitch: -0.3 });
  for (let i = 0; i < 100 && Math.hypot(moth.x - at.x, moth.z - at.z) > 1.3; i += 1) {
    api.controls.yaw = toward(at.x, at.z);
    play(api, 0.25, { pitch: -0.22 });
  }
  api.controls.yaw = toward((at.x + moth.x) / 2, (at.z + moth.z) / 2);
  document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' }));
  play(api, 0.15, { pitch: -0.2 });
  freeze(api);
}

/**
 * Caught on the third night by the Still One: it came down from the attic behind you; you walk on,
 * turn back the way you came, and walk into it.
 */
function stillCaughtShot(api) {
  const { unlit, moth, listener, stillOne, startNight } = api;
  startNight(2);
  unlit.active = false;
  moth.active = false;
  listener.active = false;
  // A minute of the night, as far as the nursery, before it comes down: the beam kept to one side (it learns that).
  stillOne.active = false;
  walk(api, [[9.0, 15.0], [12.8, 15.0], [9.0, 15.0], [5.4, 15.0], [9.0, 15.0], [9.0, 9.0], [7.2, 9.0], [5.0, 8.6], [5.0, 5.4], [5.6, 2.6], [5.0, 5.4], [5.0, 8.6], [7.2, 9.0], [9.0, 9.4], [9.0, 16.4]], { side: Math.PI / 4 });
  // Then it has come down behind you; you walk on, turn back up the hall, and walk into it.
  stillOne.active = true;
  walk(api, [[9.0, 17.0]]);
  for (let i = 0; i < 20 && api.game.mode === 'play'; i += 1) play(api, 1, { keys: ['KeyW'], toward: [stillOne.x, stillOne.z] });
  while (api.game.mode === 'lunge') if (api.lunge.update(1 / FPS, api.camera)) api.game.afterLunge();
}

/**
 * Half a minute of the first night before the cover's frame, played with the real controls: in
 * through the dining room, the shop and up the hall with the beam kept right of the way, ending in
 * the parlour where the cover begins. The house learns what it would have learned of you.
 */
function aFirstHalfMinute(api) {
  const { unlit, game } = api;
  unlit.active = false;
  game.mode = 'play';
  walk(api, [[9.0, 15.0], [12.8, 15.0], [9.0, 15.0], [12.8, 15.0], [9.0, 15.0], [5.4, 15.0], [9.0, 15.0], [9.0, 9.0], [7.2, 9.0], [4.4, 9.0], [3.6, 10.6]], { side: Math.PI / 4 });
  play(api, 1.5);
  game.mode = 'shot';
}

/**
 * The cover, on the first night: half a minute played for real, then in from the parlour sweeping
 * the torch, lighting Ivy's room and holding the beam on the cot while the parlour's paint dies
 * behind you. The Unlit takes the faded doorway.
 */
function coverShot(api) {
  const { controls, step, game, unlit, listener, startNight } = api;
  startNight(0);
  game.mode = 'shot';
  aFirstHalfMinute(api);
  // Walk in from the parlour sweeping the torch, light up Ivy's room, then hold the beam on
  // the cot while the parlour's paint dies behind you. The Unlit takes the faded doorway.
  const path = [
    [3.6, 10.6, -0.3, 0.1], [4.2, 9.2, 0.25, 0.0], [5.0, 8.2, -1.2, 0.2], [5.2, 7.8, -1.75, 0.35],
    [5.1, 7.2, -1.3, 0.1], [5.0, 6.6, -0.4, 0.05], [5.0, 5.4, 0.2, 0.3], [4.0, 3.9, 0.6, 0.3], [3.5, 3.2, -1.6, 0.8],
  ];
  controls.placeAt(path[0][0], path[0][1], path[0][2], path[0][3]);
  for (let w = 1; w < path.length; w += 1) {
    const [ax, az, ayaw, ap] = path[w - 1];
    const [bx, bz, byaw, bp] = path[w];
    for (let i = 1; i <= 36; i += 1) {
      const t = i / 36;
      controls.position.set(ax + (bx - ax) * t, controls.position.y, az + (bz - az) * t);
      controls.yaw = ayaw + (byaw - ayaw) * t;
      controls.pitch = ap + (bp - ap) * t;
      step(1 / 30);
    }
  }
  // Light the stars and the walls, then sweep from the doorway back to the cot, so the paint
  // is freshest by the cot and dies away toward the door.
  const sweep = [[-1.7, 0.85], [-2.2, 0.8], [-2.6, 0.35], [-2.35, 0.05], [-2.05, -0.05], [-1.75, -0.12], [-1.6, -0.2]];
  for (const [yaw, pitch] of sweep) {
    controls.yaw = yaw;
    controls.pitch = pitch;
    for (let i = 0; i < 16; i += 1) step(1 / 30);
  }
  for (let i = 0; i < 30; i += 1) step(1 / 30);
  // Then a turn of the head toward the door: the torch, still swinging, has not caught up.
  controls.yaw = -2.09;
  controls.pitch = -0.16;
  // It leans out past the doorway's east jamb, its hand on the frame, a step behind the wall.
  const jamb = { x: 5.55, z: 6.0 };
  const to = { x: jamb.x - controls.position.x, z: jamb.z - controls.position.z };
  const len = Math.hypot(to.x, to.z);
  const away = { x: to.x / len, z: to.z / len };
  const right = { x: -away.z, z: away.x };
  unlit.appearAt(jamb.x + away.x * 0.4 + right.x * 0.26, jamb.z + away.z * 0.4 + right.z * 0.26, 'ground');
  unlit.pose = 1;
  unlit.poseLocked = true;
  unlit.active = true;
  unlit.relocateTimer = 99;
  listener.noise = 0;
  // It has been standing there a moment: your heart already knows.
  game.pulse = 132;
  step(1 / 60);
}

export const PLAYED_SHOTS = { cover: coverShot, plan: planShot, attic: atticShot, caught: caughtShot, paint: paintShot, still: stillShot, moth: mothShot, stillcaught: stillCaughtShot };
