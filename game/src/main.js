// Afterglow House: boots the house and runs the nights. The imports below are the game's rules,
// one file each, in the order they matter.
import * as THREE from 'three';
import { TorchBeam } from './rules/light-falls-off.js';
import { Afterglow, CELL } from './rules/afterglow-fades-behind-you.js';
import { LuminousPaint, TorchBattery } from './rules/scarce-light-forces-choices.js';
import { syncTorchUniforms, torchUniforms } from './rules/one-thing-half-seen-in-the-dark.js';
import { HabitLearner } from './rules/a-threat-that-changes-as-it-is-learned.js';
import { HousePlan } from './rules/sightlines-plan-a-route.js';
import { HidingPlaces, NIGHTS, NightPlan, SAFE_HIDING } from './rules/a-reason-to-move-and-a-reason-to-stop.js';
import { playerCanSee } from './rules/corners-hide-what-is-around-them.js';
import { QuietThenNot, TheLunge } from './rules/a-frame-quiet-and-then-not.js';
import { TrustedControls } from './rules/controls-you-trust-in-the-dark.js';
import { OneColourGrade, PALETTE } from './rules/one-colour-in-the-dark.js';
import { RoomsThatChange } from './rules/rooms-lived-in-then-abandoned.js';
import { TheUnlit } from './threats/the-unlit-stands-where-light-faded.js';
import { TheMoth } from './threats/the-moth-drinks-the-brightest-light.js';
import { TheStillOne } from './threats/the-still-one-moves-when-you-move.js';
import { LOUDNESS, TheListener } from './threats/the-listener-hunts-by-sound.js';
import { ResourceReadout } from './screens/resource-readout.js';
import { EndScreens } from './screens/death-or-escape-screen.js';
import { TitleScreen } from './screens/title-screen.js';
import { HouseSound } from './sound/spatial-sound.js';
import { buildRooms } from './house/build-rooms.js';
import { LEVELS, ROOMS, STAIRS, roomAt } from './house/house-plan.js';
import * as PLAN_DRAWING from './house/plan-of-the-house.js';
import { lightTheWindows } from './house/night-through-windows.js';
import { brushMarksTexture } from './assets/brush-marks.js';
import { loadCatalogue } from './rooms/furniture-catalogue.js';
import { PickUps } from './rooms/things-you-pick-up.js';
import { dressNursery, nurseryOnNight } from './rooms/nursery.js';
import { SHOP_MODELS, clockShopOnNight, dressClockShop } from './rooms/clock-shop.js';
import { PARLOUR_MODELS, dressParlour, parlourOnNight } from './rooms/parlour.js';
import { DINING_MODELS, diningRoomOnNight, dressDiningRoom } from './rooms/dining-room.js';
import { DARKROOM_MODELS, darkroomOnNight, developPrint, dressDarkroom } from './rooms/darkroom.js';
import { CONSERVATORY_MODELS, conservatoryOnNight, dressConservatory, glassReflection } from './rooms/conservatory.js';
import { ATTIC_MODELS, atticOnNight, dressAttic, rockTheChair, sheetedShapes } from './rooms/attic.js';
import { CELLAR_MODELS, cellarBulb, cellarOnNight, dressCellar } from './rooms/cellar.js';
import { PASSAGE_MODELS, dressPassages, porchLight } from './rooms/passages.js';
import { UNDER_MODELS, dressUnderTheHouse, underTheHouse } from './rooms/under-the-house.js';
import { UPSTAIRS_MODELS, dressUpstairs, upstairsOnNight } from './rooms/upstairs.js';
import { GARDEN_MODELS, dressGarden, gardenStirs } from './rooms/garden.js';
import { PLAYED_SHOTS, aFirstHalfMinute } from './shots/played-screenshots.js';

const params = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = PALETTE.dark.clone();
scene.fog = new THREE.FogExp2(PALETTE.dark.getHex(), PALETTE.fogDensity);
const grade = new OneColourGrade(renderer);
const roomChanges = new RoomsThatChange();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 60);
scene.add(new THREE.HemisphereLight(0x2a3a3a, 0x060606, 0.3));

const house = buildRooms();
scene.add(house.group);
lightTheWindows(scene);
const colliders = [...house.collision];
const glow = new Afterglow(house.collision, { LEVELS, ROOMS });
glow.uniforms.uGlowMarks.value = brushMarksTexture();
const paintHouse = () => house.group.traverse((o) => {
  if (o.isMesh && o.material.isMeshStandardMaterial && !o.userData.unpainted) glow.paint(o.material);
});

const sound = new HouseSound();
const torch = new TorchBeam(camera, scene);
const battery = new TorchBattery(torch);
const paint = new LuminousPaint(scene);
const habits = new HabitLearner();
const director = new QuietThenNot(sound);
const lunge = new TheLunge(scene);
const LUNGE_FACES = {
  unlit: { texture: new THREE.TextureLoader().load('./assets/figures/unlit-face.png', (t) => (t.colorSpace = THREE.SRGBColorSpace)), aspect: 1.5 },
  still: { texture: new THREE.TextureLoader().load('./assets/figures/still-reaching.png', (t) => (t.colorSpace = THREE.SRGBColorSpace)), aspect: 0.375 },
  listener: { texture: new THREE.TextureLoader().load('./assets/figures/listener-face.png', (t) => (t.colorSpace = THREE.SRGBColorSpace)), aspect: 1.5 },
};
const plan = new NightPlan();
// Wardrobes to hide in: the point in front of the doors, and the way the doors face.
const hiding = new HidingPlaces([
  { x: 5.3, z: 1.25, level: 'ground', yaw: Math.PI, words: "Ivy's wardrobe" },
  { x: 12.5, z: 1.25 + 10, level: 'ground', yaw: Math.PI, words: 'the china cupboard' },
  { x: 5.0, z: 16.75, level: 'attic', yaw: 0, words: 'their wardrobe' },
]);
const slit = document.createElement('div');
slit.style.cssText = 'position:fixed;inset:0;display:none;pointer-events:none;z-index:4;background:linear-gradient(90deg,#000 0%,#000 47.5%,rgba(0,0,0,0) 49%,rgba(0,0,0,0) 51%,#000 52.5%,#000 100%)';
document.body.appendChild(slit);
const beamUniforms = torchUniforms();
const unlit = new TheUnlit({ glow, torch, sound, habits, torchUniforms: beamUniforms });
scene.add(unlit.figure.mesh);
const moth = new TheMoth({ glow, torch, sound, torchUniforms: beamUniforms });
scene.add(moth.figure.mesh);
const stillOne = new TheStillOne({ glow, sound, torchUniforms: beamUniforms });
scene.add(stillOne.figure.mesh);
const listener = new TheListener({ sound, torchUniforms: beamUniforms });
scene.add(listener.figure.mesh);
const pickups = new PickUps(scene);
const hud = new ResourceReadout();
const ends = new EndScreens();
const title = new TitleScreen();
const housePlan = new HousePlan(PLAN_DRAWING);
habits.onLearn = (id, words) => {
  hud.announceLearned(words);
  sound.sting(0.35);
};

const controls = new TrustedControls(camera, renderer.domElement);
controls.onStep = (pace) => {
  sound.footstep(pace);
  // Every step is heard; on the cellar's wet floor, twice as far.
  const wet = player.level === 'cellar' ? 2 : 1;
  listener.hear(player.x, player.z, player.level, LOUDNESS[pace] * wet);
};
const player = { x: 0, z: 0, level: 'ground', look: { x: 0, z: -1 }, move: { x: 0, z: -1 }, moving: 0 };
const setLevel = (name) => {
  player.level = name;
  controls.collision = colliders.filter((s) => s.level === name);
  // Floors and ceilings hide the other storeys: do not draw them, or cast their shadows.
  for (const room of ROOMS) house.roomGroups.get(room.id).visible = room.level === name;
};

const game = { pulse: 72, mode: 'title', rooms: {}, nightClock: 0, batteryUsed: 0, entered: new Set(), message: '', messageTimer: 0 };
const keys = { use: false, usePressed: false };

renderer.domElement.addEventListener('click', () => {
  if (game.mode !== 'play') return;
  sound.start();
  controls.enabled = true;
  controls.lock();
});
document.addEventListener('keydown', (e) => {
  if (game.mode !== 'play') return;
  if (e.code === 'KeyF') {
    torch.on = !torch.on;
    sound.click();
  }
  if (e.code === 'KeyR' && battery.swap()) {
    sound.click();
    game.batteryUsed += 1;
  }
  if (e.code === 'KeyE') {
    if (!keys.use) keys.usePressed = true;
    keys.use = true;
  }
  if (e.code === 'KeyM') housePlan.toggle();
  if (e.code === 'KeyQ') daubAhead();
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'KeyE') keys.use = false;
});
document.addEventListener('mousedown', (e) => { if (e.button === 2) torch.narrow = true; });
document.addEventListener('mouseup', (e) => { if (e.button === 2) torch.narrow = false; });
document.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  grade.resize();
});

/** Starts night `n` (0, 1, 2): the house as that night has it, the player at the front door. */
function startNight(n) {
  plan.start(n);
  housePlan.newNight();
  const def = NIGHTS[n];
  glow.reset();
  torch.charge = 1;
  torch.on = true;
  battery.spares = def.spares;
  paint.reset(def.tins ?? 1);
  hiding.leave();
  slit.style.display = 'none';
  game.nightClock = 0;
  game.batteryUsed = 0;
  game.entered = new Set();
  pickups.layOut(def);
  roomChanges.setNight(n);
  setLevel(def.start.level);
  controls.placeAt(def.start.x, def.start.z, def.start.yaw, 0, LEVELS[def.start.level].floor);
  director.phase = 'quiet';
  director.timer = 16;
  director.pressure = 0;
  unlit.active = def.things.includes('unlit');
  unlit.caught = false;
  unlit.poseLocked = false;
  unlit.appearAt(9, 2.5, 'ground');
  moth.active = def.things.includes('moth');
  moth.level = 'ground';
  moth.x = 15;
  moth.z = 4;
  stillOne.active = def.things.includes('still');
  listener.active = def.things.includes('listener');
  listener.appearAt(12.6, 14.6, 'cellar');
  stillOne.level = 'attic';
  stillOne.x = 3.5;
  stillOne.z = 5;
  game.mode = 'play';
}

function stats() {
  const t = Math.round(game.nightClock);
  return {
    time: `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`,
    battery: `${Math.round((game.batteryUsed + 1 - torch.charge) * 100)}%`,
    painted: Math.round(glow.totalPainted * CELL * CELL * 0.35),
    rooms: [...game.entered].filter((id) => ROOMS.find((r) => r.id === id)?.counted).length,
    roomsInAll: ROOMS.filter((r) => r.counted).length,
  };
}

const CAUGHT_BY = {
  unlit: { headline: 'YOUR LIGHT HAD FADED', line: (room) => `It was standing in ${room} where the paint had gone dark.`, figure: './assets/figures/unlit-reaching.png' },
  listener: { headline: 'IT HEARD YOU', line: (room) => `Something in ${room} had been listening for your footsteps.`, figure: './assets/figures/listener-rising.png' },
  still: { headline: 'IT MOVED WHEN YOU DID', line: (room) => `The sheet in ${room} had followed every step you took.`, figure: './assets/figures/still-reaching.png' },
};

function caught(roomName, by = 'unlit') {
  // First its face, in yours; the death card once the lunge is over.
  game.mode = 'lunge';
  controls.enabled = false;
  document.exitPointerLock?.();
  sound.sting(1);
  sound.clockStop?.(camera.position);
  lunge.start(LUNGE_FACES[by].texture, LUNGE_FACES[by].aspect);
  game.afterLunge = () => showCaught(roomName, by);
}

function showCaught(roomName, by) {
  game.mode = 'dead';
  const how = CAUGHT_BY[by];
  const thing = { unlit, listener, still: stillOne }[by];
  const at = { x: player.x, z: player.z };
  const drawNight = (canvas) => housePlan.drawNight(canvas, { glow, level: player.level, at, thing: thing ? { x: thing.x, z: thing.z } : null });
  ends.caught({ night: plan.night, nightName: plan.def.name, headline: how.headline, line: how.line(roomName.replace(/^The /, 'the ')), stats: stats(), learned: habits.list(), figureUrl: how.figure, drawNight });
  ends.onDismiss = () => {
    ends.hide();
    startNight(plan.night);
  };
}

function nightDone() {
  game.mode = 'card';
  controls.enabled = false;
  document.exitPointerLock?.();
  if (plan.night === NIGHTS.length - 1) {
    ends.escaped({ stats: stats(), learned: habits.list() });
    ends.onDismiss = () => {
      ends.hide();
      title.show(true);
      game.mode = 'title';
    };
    return;
  }
  const next = plan.night + 1;
  const newThing = { 1: 'Two new things are in the house tonight. One follows the brightest light, and drinks it. One is blind, and listens for your steps.', 2: 'Something under a sheet has come down from the attic. It only moves when you do.' }[next];
  ends.nightCard({ night: next, nightName: NIGHTS[next].name, newThing, rule: 'It still remembers what it learned of you.' });
  ends.onDismiss = () => {
    ends.hide();
    startNight(next);
  };
}

/** The prompt for whatever is within reach: an item, a goal to hold, a ladder or stair. */
function reachable() {
  const item = pickups.nearest(player);
  if (item) return { kind: 'item', item, words: `E · TAKE ${item.label.toUpperCase()}` };
  const g = plan.goal;
  if (g && g.kind === 'hold' && player.level === levelOfRoom(g.room) && Math.hypot(g.x - player.x, g.z - player.z) < 1.4) {
    const pct = Math.round(plan.holdFraction() * 100);
    return { kind: 'hold', words: `HOLD E AND STAND STILL · ${g.label.toUpperCase()}${pct ? ` · ${pct}%` : ''}` };
  }
  for (const s of STAIRS) {
    if (levelOfRoom(s.room) !== player.level) continue;
    if (Math.hypot(s.x - player.x, s.z - player.z) < 1.1) return { kind: 'stair', stair: s, words: `E · ${s.label.toUpperCase()}` };
  }
  if (hiding.inside) return { kind: 'unhide', words: `E · STEP OUT · HIDDEN ${Math.floor(hiding.time)}s${hiding.time > SAFE_HIDING - 4 ? ' · THE DARK OUTSIDE IS DEEP' : ''}` };
  const spot = hiding.nearest(player);
  if (spot) return { kind: 'hide', spot, words: `E · HIDE IN ${spot.words.toUpperCase()}` };
  const mb = game.rooms.nursery?.musicBox;
  if (mb && player.level === 'ground' && Math.hypot(mb.x - player.x, mb.z - player.z) < 1.5) return { kind: 'music', words: 'E · WIND THE MUSIC BOX' };
  return null;
}

/** Tonight's errands as the house plan marks them. */
function planGoals() {
  return plan.def.goals.map((g, i) => ({ x: g.x, z: g.z, level: levelOfRoom(g.room), words: g.words, word: g.words.split(' · ')[0].toUpperCase(), done: i < plan.index }));
}

function levelOfRoom(id) {
  return ROOMS.find((r) => r.id === id)?.level ?? 'ground';
}

/** Spends a tin of Father's paint on the floor a step ahead (at your feet if a wall is in the way). */
function daubAhead() {
  const lv = player.level;
  let x = player.x + player.look.x * 1.1;
  let z = player.z + player.look.z * 1.1;
  if (!glow.clearLine(lv, player.x, player.z, x, z)) {
    x = player.x;
    z = player.z;
  }
  if (paint.daub(x, LEVELS[lv].floor, z, lv)) {
    sound.pickup();
    listener.hear(player.x, player.z, lv, LOUDNESS.tin);
  }
}

/** Moves tonight's plan on, and lets the house answer a finished errand. */
function advance(dt, how) {
  const before = plan.goal;
  const result = plan.update(dt, how);
  if (result && before) goalDone(before.id);
  return result;
}

function goalDone(id) {
  if (id === 'develop') developPrint(game.rooms.darkroom);
  if (id === 'fuse') {
    game.rooms.cellar.lit = true;
    porchLight(game.rooms.passages, true);
    sound.sting(0.25);
  }
}

const beamPos = new THREE.Vector3();
const beamDir = new THREE.Vector3();
const beam = { pos: beamPos, dir: beamDir };
let clock = 0;

function step(dt) {
  clock += dt;
  game.nightClock += dt;
  controls.update(dt);
  const p = controls.position;
  const facing = controls.facing();
  player.x = p.x;
  player.z = p.z;
  housePlan.walked(player.x, player.z, player.level);
  player.look = facing;
  player.moving = controls.moving;
  if (controls.moving > 0.2) {
    const len = Math.hypot(controls.velocity.x, controls.velocity.y) || 1;
    player.move = { x: controls.velocity.x / len, z: controls.velocity.y / len };
  }
  battery.update(dt, game.mode === 'play' ? moth.drinking : 0);
  torch.update(dt);
  camera.updateMatrixWorld();
  torch.ray(beamPos, beamDir);
  syncTorchUniforms(beamUniforms, torch, beamPos, beamDir);
  glow.chargeFromBeam(torch, beamPos, beamDir, player.level, dt);
  glow.fade(dt);
  paint.update(dt, (x, y, z, r, level) => glow.glowPatch(x, y, z, r, level));
  moth.lures = paint.fresh();
  director.update(dt, plan.night / 2);
  const room = roomAt(player.x, player.z, player.level);
  if (room) game.entered.add(room.id);
  habits.observe(dt, { look: facing, move: player.move, moving: player.moving, roomId: room?.id, roomName: room?.name ?? '', narrow: torch.narrow, torchOn: torch.on });

  // What is within reach, and using it.
  const reach = game.mode === 'play' ? reachable() : null;
  if (reach && keys.usePressed) {
    if (reach.kind === 'item') {
      pickups.take(reach.item);
      sound.pickup();
      if (reach.item.kind === 'battery') battery.spares += 1;
      else if (reach.item.kind === 'paint') paint.tins += 1;
      else if (advance(dt, { near: true, still: true, use: true }) === 'night') nightDone();
    } else if (reach.kind === 'stair') {
      const s = reach.stair;
      const toLevel = levelOfRoom(s.toRoom);
      setLevel(toLevel);
      listener.hear(s.tx, s.tz, toLevel, LOUDNESS.ladder);
      controls.placeAt(s.tx, s.tz, s.yaw, 0, LEVELS[toLevel].floor);
      sound.creak(null, 0.5);
    } else if (reach.kind === 'hide') {
      // Into the wardrobe: the torch goes out, the doors close to a crack, you hold still.
      hiding.enter(reach.spot);
      torch.on = false;
      controls.enabled = false;
      controls.placeAt(reach.spot.x + Math.sin(reach.spot.yaw) * 0.9, reach.spot.z + Math.cos(reach.spot.yaw) * 0.9, reach.spot.yaw, -0.05, LEVELS[reach.spot.level].floor);
      slit.style.display = 'block';
      sound.creak(null, 0.3);
    } else if (reach.kind === 'unhide') {
      const spot = hiding.leave();
      controls.placeAt(spot.x, spot.z, spot.yaw, 0, LEVELS[spot.level].floor);
      controls.enabled = true;
      slit.style.display = 'none';
      sound.creak(null, 0.3);
    } else if (reach.kind === 'music') {
      const mb = game.rooms.nursery;
      glow.glowPatch(mb.starCeiling.x, mb.starCeiling.y, mb.starCeiling.z, mb.starCeiling.radius, 1);
      listener.hear(mb.musicBox.x, mb.musicBox.z, 'ground', LOUDNESS.music);
      sound.pickup();
    }
  }
  if (reach && reach.kind === 'hold') {
    if (advance(dt, { near: true, still: controls.moving < 0.15, use: keys.use }) === 'night') nightDone();
  }
  keys.usePressed = false;

  if (game.mode === 'play') {
    hiding.update(dt);
    const result = unlit.update(dt, player, beam, director);
    if (result === 'caught' && !hiding.safe) caught(room?.name ?? 'the dark');
    moth.update(dt, player);
    const moved = controls.moving * dt;
    if (game.mode === 'play' && stillOne.update(dt, player, moved, controls.pace === 'hurry') === 'caught') caught(room?.name ?? 'the dark', 'still');
    if (game.mode === 'play' && listener.update(dt, player) === 'caught' && !hiding.safe) caught(room?.name ?? 'the dark', 'listener');
  }
  const r = game.rooms;
  const danger = unlit.active && unlit.level === 'ground' && game.mode === 'play' ? unlit : null;
  r.shop?.clocks.update(dt, danger, player.level === 'ground' ? player : null);
  if (game.mode === 'play') r.reflect?.(player, unlit, camera, plan.night, dt);
  r.sheets?.(camera, clock);
  if (r.attic) rockTheChair(r.attic, dt, stillOne.active && stillOne.level === 'attic' && controls.moving > 0.1);
  if (r.cellar) cellarBulb(r.cellar, dt);
  if (r.garden) gardenStirs(r.garden, dt, stillOne.active && stillOne.level === 'ground' && stillOne.x > 18);
  if (r.under) underTheHouse(r.under, dt, (x, y, z, rad, level) => glow.glowPatch(x, y, z, rad, level), player, sound);
  moth.render(camera);
  stillOne.render(camera, controls.moving > 0.1);
  listener.render(camera);
  if (unlit.active && unlit.level === player.level && playerCanSee(glow, player, unlit.x, unlit.z)) housePlan.sighted('unlit', unlit.x, unlit.z, unlit.level, clock);
  if (housePlan.open) {
    const seen = pickups.items.filter((it) => it.kind !== 'goal' && game.entered.has(roomAt(it.x, it.z, it.level)?.id));
    housePlan.draw({ glow, player, goals: planGoals(), learned: habits.list(), time: clock, night: plan.night, nightName: plan.def.name, items: seen, daubs: paint.fresh() });
  }
  const nearGlow = glow.floorCharge(unlit.x, unlit.z, unlit.level, 1.0);
  unlit.render(camera, Math.min(1, nearGlow * 2));
  pickups.spin(clock);
  const glowAround = glow.floorCharge(player.x, player.z, player.level, 1.75);
  // Your pulse: the night's tension, and how near the nearest thing is on your storey.
  let near = 0;
  for (const t of [unlit, moth, stillOne, listener]) {
    if (!t.active || t.level !== player.level) continue;
    near = Math.max(near, 1 - Math.min(1, Math.hypot(t.x - player.x, t.z - player.z) / 10));
  }
  game.pulse += ((70 + 40 * Math.min(1, director.pressure) + 55 * near) - game.pulse) * Math.min(1, dt * 1.5);
  // Labels on what you can see of the things in the dark, and the plan in the corner.
  const seen = [];
  for (const [t, name, rule, head] of [
    [unlit, 'THE UNLIT · HALF SEEN', `it stands only where your light has faded${habits.learned.has('unlitSide') ? '<br>and comes from the side you leave dark' : ''}`, 1.9],
    [moth, 'THE MOTH', 'it drinks the brightest light', 1.5],
    [listener, 'THE LISTENER', 'blind · it hears every step', 1.0],
    [stillOne, 'A SHEET?', 'one of them moves when you do', 1.7],
  ]) {
    if (!t.active || t.level !== player.level) continue;
    const d = Math.hypot(t.x - player.x, t.z - player.z);
    // Seen if any of it is in sight: its middle or either edge of its shape.
    const ex = (-(t.z - player.z) / (d || 1)) * 0.35;
    const ez = ((t.x - player.x) / (d || 1)) * 0.35;
    if (d > 12 || ![0, 1, -1].some((k) => playerCanSee(glow, player, t.x + ex * k, t.z + ez * k, 0.55))) continue;
    const v = new THREE.Vector3(t.x, LEVELS[t.level].floor + head, t.z).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.9) continue;
    seen.push({ name, rule, distance: d, sx: ((v.x + 1) / 2) * window.innerWidth + 26, sy: ((1 - v.y) / 2) * window.innerHeight - 10 });
  }
  // The rule itself, labelled where you can see it: the brightest floor your beam has charged in
  // view, and how long until it is spent and the Unlit may stand there.
  const ahead = camera.getWorldDirection(new THREE.Vector3());
  const flat = Math.hypot(ahead.x, ahead.z) || 1;
  let lit = null;
  for (let d = 1.75; d <= 6; d += 0.5) {
    for (let s = -1.5; s <= 1.5; s += 0.5) {
      const x = player.x + (ahead.x * d - ahead.z * s) / flat;
      const z = player.z + (ahead.z * d + ahead.x * s) / flat;
      const c = glow.floorCharge(x, z, player.level);
      if (c < 0.35 || (lit && c < lit.c - 0.05)) continue;
      const v = new THREE.Vector3(x, LEVELS[player.level].floor, z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 0.6 || v.y < -0.8 || v.y > 0.4) continue;
      if (!lit || c > lit.c + 0.05 || Math.abs(v.x + 0.3) < Math.abs(lit.v.x + 0.3)) lit = { c, d, v };
    }
  }
  if (lit) {
    const left = Math.max(1, Math.round(9 * Math.log(lit.c / 0.12)));
    seen.push({ name: 'STILL GLOWING', rule: `it cannot stand here · spent in ${left} s`, distance: lit.d, lit: true, sx: ((lit.v.x + 1) / 2) * window.innerWidth + 14, sy: ((1 - lit.v.y) / 2) * window.innerHeight - 22 });
  }
  hud.tagThings(seen);
  housePlan.drawMini(hud.mini, { glow, player, goals: planGoals(), time: clock });
  hud.update(dt, { learned: habits.list(), pulse: game.pulse, noise: listener.noise, battery, torch, paint, glowAround, night: plan.night, nightName: plan.def.name, roomName: room?.name ?? '', goal: plan.goalText(), prompt: reach?.words });
  sound.update(dt, Math.min(1, director.pressure), director.hush, camera.position, controls.yaw);
}

let last = performance.now();
let running = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (running && game.mode === 'play') step(dt);
  if (game.mode === 'lunge' && lunge.update(dt, camera)) game.afterLunge();
  grade.render(scene, camera, clock, Math.min(1, director.pressure));
  requestAnimationFrame(frame);
}

async function boot() {
  await loadCatalogue([...new Set([
    'cot', 'rocking_horse', 'bookshelf', 'music_box', 'letter_blocks', 'star_ball', 'braided_rug', 'teddy_bear', 'panelled_door',
    'notebook', 'battery', 'film_canister', 'door_key', 'fuse', 'paint_tin',
    ...SHOP_MODELS, ...PARLOUR_MODELS, ...DINING_MODELS, ...DARKROOM_MODELS, ...CONSERVATORY_MODELS, ...ATTIC_MODELS, ...CELLAR_MODELS, ...PASSAGE_MODELS, ...UNDER_MODELS, ...UPSTAIRS_MODELS, ...GARDEN_MODELS,
  ])]);
  const groupOf = (id) => house.roomGroups.get(id);
  const r = game.rooms;
  r.nursery = dressNursery(groupOf('nursery'), colliders);
  r.shop = dressClockShop(groupOf('shop'), colliders, sound);
  r.parlour = dressParlour(groupOf('parlour'), colliders);
  r.dining = dressDiningRoom(groupOf('dining'), colliders);
  r.darkroom = dressDarkroom(groupOf('darkroom'), colliders);
  r.conservatory = dressConservatory(groupOf('conservatory'), colliders);
  r.attic = dressAttic(groupOf('attic'), colliders);
  r.cellar = dressCellar(groupOf('cellar'), colliders);
  r.passages = dressPassages(groupOf('hall'), colliders);
  r.under = dressUnderTheHouse(groupOf('paintroom'), colliders);
  r.upstairs = dressUpstairs(groupOf('bedroom'), colliders, groupOf('hall'), colliders);
  r.garden = dressGarden(groupOf('garden'), colliders);
  roomChanges.register('upstairs', (n) => upstairsOnNight(r.upstairs, n));
  r.reflect = glassReflection(scene, unlit.figure, sound);
  r.sheets = sheetedShapes(scene, beamUniforms);
  roomChanges.register('nursery', (n) => {
    nurseryOnNight(r.nursery, n);
    return n > 0;
  });
  roomChanges.register('shop', (n) => {
    clockShopOnNight(r.shop, n);
    return n > 0;
  });
  roomChanges.register('parlour', (n) => {
    parlourOnNight(r.parlour, n);
    return n > 0;
  });
  roomChanges.register('dining', (n) => diningRoomOnNight(r.dining, n));
  roomChanges.register('darkroom', (n) => {
    r.darkroom.developed = false;
    return darkroomOnNight(r.darkroom, n);
  });
  roomChanges.register('conservatory', (n) => conservatoryOnNight(r.conservatory, n));
  roomChanges.register('attic', (n) => atticOnNight(r.attic, n));
  roomChanges.register('cellar', (n) => cellarOnNight(r.cellar, n));
  roomChanges.register('porch', () => {
    porchLight(r.passages, false);
    return false;
  });
  paintHouse();
  startNight(0);
  game.mode = 'title';
  hud.show(false);
  title.onEnter = () => {
    title.show(false);
    sound.start();
    ends.nightCard({ night: 0, nightName: NIGHTS[0].name, newThing: 'Find Father\u2019s three notebooks, then wait by the front door for first light.', rule: 'It can only stand where your light has faded.' });
    ends.onDismiss = () => {
      ends.hide();
      hud.show(true);
      startNight(0);
      controls.enabled = true;
      controls.lock();
    };
  };
  running = true;
  requestAnimationFrame(frame);
  if (params.get('shot')) stageShot(params.get('shot'));
}

/**
 * Screenshot scenes: each plays the real rules forward from a set start (the player walks and
 * sweeps the torch, the paint charges and starts to fade, the Unlit takes its place by those
 * rules), so the frame is a frame the game really reaches.
 */
function stageShot(name) {
  title.show(false);
  hud.show(true);
  if (PLAYED_SHOTS[name]) {
    PLAYED_SHOTS[name]({ controls, torch, step, game, unlit, moth, stillOne, listener, housePlan, startNight, lunge, camera, daub: daubAhead, now: () => clock });
    return;
  }
  startNight(0);
  game.mode = 'shot';
  if (name === 'cover') {
    aFirstHalfMinute({ controls, torch, step, game, unlit });
    // Walk in from the parlour sweeping the torch, light up Ivy's room, then hold the beam on
    // the cot while the parlour's paint dies behind you. The Unlit takes the faded doorway.
    const walk = [
      [3.6, 10.6, -0.3, 0.1], [4.2, 9.2, 0.25, 0.0], [5.0, 8.2, -1.2, 0.2], [5.2, 7.8, -1.75, 0.35],
      [5.1, 7.2, -1.3, 0.1], [5.0, 6.6, -0.4, 0.05], [5.0, 5.4, 0.2, 0.3], [4.0, 3.9, 0.6, 0.3], [3.5, 3.2, -1.6, 0.8],
    ];
    controls.placeAt(walk[0][0], walk[0][1], walk[0][2], walk[0][3]);
    for (let w = 1; w < walk.length; w += 1) {
      const [ax, az, ayaw, ap] = walk[w - 1];
      const [bx, bz, byaw, bp] = walk[w];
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
}

boot();
window.__game = { hiding, listener, paint, daubAhead, caught, lunge, moth, stillOne, housePlan, controls, torch, battery, scene, camera, renderer, glow, unlit, director, habits, plan, pickups, game, step, setLevel, stageShot, startNight };
