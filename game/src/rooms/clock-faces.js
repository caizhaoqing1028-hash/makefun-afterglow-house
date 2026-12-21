// Clock faces that keep time until something comes near. Every clock in the house (the wall of
// them in Aurel's shop, the mantel clocks, the regulators with their swinging pendulums) gets a
// luminous dial and hands of its own. They tick in the dark; when the Unlit draws close they stop,
// the nearest first, so the silence spreading through the shop is the warning. Dials come from
// the painted 3×3 sheet when it is shipped, else they are drawn here.
import * as THREE from 'three';

const DIAL_SHEET = './assets/pictures/clock-dials.jpg';
const loader = new THREE.TextureLoader();

const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

/** One of nine drawn dials: enamel, numerals (roman, arabic or dots), a luminous ring. */
function drawDial(style) {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  const r = s / 2;
  const tone = [205, 196, 178][style % 3];
  const grad = g.createRadialGradient(r * 0.8, r * 0.7, 10, r, r, r);
  grad.addColorStop(0, `rgb(${tone},${tone - 6},${tone - 20})`);
  grad.addColorStop(1, `rgb(${tone - 60},${tone - 66},${tone - 78})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  g.strokeStyle = '#1c1a16';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(r, r, r - 14, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    g.lineWidth = long ? 3 : 1;
    g.beginPath();
    g.moveTo(r + Math.sin(a) * (r - 16), r - Math.cos(a) * (r - 16));
    g.lineTo(r + Math.sin(a) * (r - (long ? 28 : 22)), r - Math.cos(a) * (r - (long ? 28 : 22)));
    g.stroke();
  }
  g.fillStyle = '#16140f';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const x = r + Math.sin(a) * (r - 50);
    const y = r - Math.cos(a) * (r - 50);
    if (style % 3 === 0) {
      g.font = 'bold 26px Georgia, serif';
      g.fillText(ROMAN[i], x, y);
    } else if (style % 3 === 1) {
      g.font = 'bold 30px Georgia, serif';
      g.fillText(String(i === 0 ? 12 : i), x, y);
    } else {
      g.beginPath();
      g.arc(x, y, i % 3 === 0 ? 9 : 5, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Crazing and dirt: the enamel is old.
  g.strokeStyle = 'rgba(40,30,20,0.25)';
  g.lineWidth = 1;
  for (let i = 0; i < 14; i += 1) {
    g.beginPath();
    let x = r + (Math.sin(i * 7.3 + style) * r) / 1.3;
    let y = r + (Math.cos(i * 4.1 + style) * r) / 1.3;
    g.moveTo(x, y);
    for (let k = 0; k < 4; k += 1) {
      x += Math.sin(i + k * 2.1) * 22;
      y += Math.cos(i * 1.7 + k) * 22;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const drawn = new Map();
let sheet = null;
let sheetReady = false;

/** The dial texture for style 0..8: a cell of the painted sheet, or a drawn dial. */
function dialTexture(style) {
  if (!sheet) {
    sheet = loader.load(DIAL_SHEET, () => {
      sheetReady = true;
    }, undefined, () => {
      sheetReady = false;
    });
    sheet.colorSpace = THREE.SRGBColorSpace;
  }
  if (!drawn.has(style)) drawn.set(style, drawDial(style));
  return drawn.get(style);
}

function sheetCell(style) {
  const t = sheet.clone();
  t.needsUpdate = true;
  const col = style % 3;
  const row = Math.floor(style / 3) % 3;
  t.repeat.set(1 / 3, 1 / 3);
  t.offset.set(col / 3, 1 - (row + 1) / 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const HAND_DARK = new THREE.MeshStandardMaterial({ color: 0x0b0b0a, roughness: 0.4, metalness: 0.6 });
const SECOND_RED = new THREE.MeshStandardMaterial({ color: 0x2a2a26, roughness: 0.4, metalness: 0.6 });

function hand(length, width, material, tail = 0.18) {
  const geo = new THREE.PlaneGeometry(width, length * (1 + tail));
  geo.translate(0, (length * (1 + tail)) / 2 - length * tail, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.userData.unpainted = true;
  return mesh;
}

/**
 * A working clock face: dial radius `r` metres, its centre at `at` in the holder's space
 * (facing +z), optional pendulum {top, length} below it. Added to `holder`.
 */
export function clockFace(holder, r, at, { style = 0, pendulum = null, hours = 3, minutes = 7 } = {}) {
  const dialMat = new THREE.MeshStandardMaterial({ map: dialTexture(style), roughness: 0.45, metalness: 0, emissive: new THREE.Color(0.11, 0.3, 0.19), emissiveIntensity: 0.5 });
  dialMat.emissiveMap = dialMat.map;
  const dial = new THREE.Mesh(new THREE.CircleGeometry(r, 40), dialMat);
  dial.position.set(at[0], at[1], at[2]);
  dial.receiveShadow = true;
  dial.userData.unpainted = true;
  holder.add(dial);
  const hourHand = hand(r * 0.5, r * 0.07, HAND_DARK);
  const minuteHand = hand(r * 0.78, r * 0.05, HAND_DARK);
  const secondHand = hand(r * 0.85, r * 0.015, SECOND_RED, 0.25);
  for (const [h, dz] of [[hourHand, 0.004], [minuteHand, 0.007], [secondHand, 0.01]]) {
    h.position.set(at[0], at[1], at[2] + dz);
    holder.add(h);
  }
  let bob = null;
  if (pendulum) {
    bob = new THREE.Group();
    bob.position.set(at[0], pendulum.top, pendulum.z ?? at[2] - 0.05);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.008, pendulum.length, 0.004), HAND_DARK);
    rod.position.y = -pendulum.length / 2;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 28), new THREE.MeshStandardMaterial({ color: 0x6b5a34, roughness: 0.35, metalness: 0.9 }));
    disc.rotation.x = Math.PI / 2;
    disc.position.y = -pendulum.length;
    disc.castShadow = true;
    rod.userData.unpainted = true;
    disc.userData.unpainted = true;
    bob.add(rod, disc);
    holder.add(bob);
  }
  const face = {
    holder, dial, dialMat, style, hourHand, minuteHand, secondHand, bob,
    seconds: hours * 3600 + minutes * 60 + style * 7, running: true, swing: Math.random() * Math.PI * 2, direction: 1,
  };
  face.set = () => {
    const s = face.seconds;
    secondHand.rotation.z = -((Math.floor(s) % 60) / 60) * Math.PI * 2;
    minuteHand.rotation.z = -((s / 60) % 60 / 60) * Math.PI * 2;
    hourHand.rotation.z = -((s / 3600) % 12 / 12) * Math.PI * 2;
  };
  face.set();
  return face;
}

/**
 * Every clock in a room, ticking together. `update` advances them, ticks the nearest through the
 * house's sound and stops them one by one, nearest to the danger first, while it is close.
 */
export class TickingClocks {
  constructor(sound) {
    this.sound = sound;
    this.faces = [];
    this.lastSecond = 0;
    this.stopTimer = 0;
    this.quietFor = 0;
    this.backwards = false;
    this.sheetApplied = false;
    this.silent = 0;
  }

  add(face) {
    this.faces.push(face);
    face.world = new THREE.Vector3();
    face.dial.getWorldPosition(face.world);
    return face;
  }

  /** Sets every hand to the time the family went missing, or lets them run their own times. */
  setNight(n) {
    for (const f of this.faces) {
      f.running = true;
      f.seconds = n >= 1 ? 3 * 3600 + 7 * 60 + (f.style % 3) : f.style * 1777 + 2 * 3600;
      f.set();
    }
    this.backwards = n >= 2;
  }

  /** `danger` is the Unlit's position on this level or null; `listener` the player's. */
  update(dt, danger, listener) {
    if (!this.sheetApplied && sheetReady) {
      this.sheetApplied = true;
      for (const f of this.faces) {
        f.dialMat.map = sheetCell(f.style);
        f.dialMat.emissiveMap = f.dialMat.map;
        f.dialMat.needsUpdate = true;
        // The painted dials have their hour and minute hands; only the seconds sweep over them.
        f.hourHand.visible = false;
        f.minuteHand.visible = false;
      }
    }
    // Stop the clock nearest the danger every 0.7 s while it is within seven metres; start them
    // again, one by one, ten seconds after it has gone.
    if (danger) {
      this.quietFor = 0;
      this.stopTimer -= dt;
      if (this.stopTimer <= 0) {
        this.stopTimer = 0.7;
        let best = null;
        let bestD = 7;
        for (const f of this.faces) {
          if (!f.running) continue;
          const d = Math.hypot(f.world.x - danger.x, f.world.z - danger.z);
          if (d < bestD) {
            best = f;
            bestD = d;
          }
        }
        if (best) {
          best.running = false;
          this.sound?.clockStop?.(best.world);
        }
      }
    } else {
      this.quietFor += dt;
      if (this.quietFor > 10) {
        this.stopTimer -= dt;
        if (this.stopTimer <= 0) {
          this.stopTimer = 1.1;
          const stopped = this.faces.find((f) => !f.running);
          if (stopped) stopped.running = true;
        }
      }
    }
    const step = this.backwards ? -1 : 1;
    for (const f of this.faces) {
      if (!f.running) continue;
      f.seconds += dt * step;
      f.set();
      if (f.bob) {
        f.swing += dt * Math.PI;
        f.bob.rotation.z = Math.sin(f.swing) * 0.12;
      }
    }
    // One tick a second from the three running clocks nearest the listener.
    this.silent = this.faces.filter((f) => !f.running).length / Math.max(1, this.faces.length);
    const second = Math.floor(performance.now() / 1000);
    if (second !== this.lastSecond && listener) {
      this.lastSecond = second;
      const near = this.faces.filter((f) => f.running).sort((a, b) => dist(a, listener) - dist(b, listener)).slice(0, 3);
      for (const f of near) {
        if (dist(f, listener) < 9) this.sound?.clockTick?.(f.world, 0.25 / (1 + dist(f, listener) * 0.4));
      }
    }
  }
}

function dist(f, p) {
  return Math.hypot(f.world.x - p.x, f.world.z - p.z);
}
