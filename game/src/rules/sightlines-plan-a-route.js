// Sightlines that make the player plan a route: the house plan (M). It draws Father's plan of the
// house, every floor tile that still holds light in green (the Unlit cannot stand there), the
// fan of what you can see from where you stand, cut off by every wall, the places you have
// seen something, and tonight's errands. The house keeps running while you read it: the paint
// is fading as you plan.
import { SPENT } from './afterglow-fades-behind-you.js';

const CSS = `
.plan { position: fixed; inset: 0; display: none; background: linear-gradient(rgba(1,4,3,0.3), rgba(1,4,3,0.55)), #05090a url(./assets/pictures/plan-paper.jpg) center / cover; z-index: 15; }
.plan.show { display: block; }
.plan canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
`;

export class HousePlan {
  /** `drawing` is what the plan draws: { PLAN_ROOMS, DOORS_FOR_PLAN, STAIR_MARKS, LEVEL_NAMES, CEILING_GUIDES }. */
  constructor(drawing) {
    this.drawing = drawing;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    this.el = document.createElement('div');
    this.el.className = 'plan';
    this.canvas = document.createElement('canvas');
    this.el.appendChild(this.canvas);
    document.body.appendChild(this.el);
    this.open = false;
    this.sightings = [];
    this.trail = [];
  }

  /** Remembers where you walked tonight, a point every few steps, for the plan of the night. */
  walked(x, z, level) {
    const last = this.trail[this.trail.length - 1];
    if (last && last.level === level && Math.hypot(last.x - x, last.z - z) < 0.6) return;
    this.trail.push({ x, z, level });
    if (this.trail.length > 900) this.trail.shift();
  }

  /** A new night: the route starts again; what was seen is kept. */
  newNight() {
    this.trail = [];
  }

  toggle(on = !this.open) {
    this.open = on;
    this.el.classList.toggle('show', on);
  }

  /** Notes where a thing was seen, kept for the plan (the newest twelve). */
  sighted(kind, x, z, level, time) {
    const last = this.sightings[this.sightings.length - 1];
    if (last && last.kind === kind && Math.hypot(last.x - x, last.z - z) < 1.2 && time - last.time < 5) return;
    this.sightings.push({ kind, x, z, level, time });
    if (this.sightings.length > 12) this.sightings.shift();
  }

  /** The fan of sight from (x, z): one ray every two degrees out to the first wall or 12 m. */
  sightFan(glow, level, x, z) {
    const pts = [];
    for (let a = 0; a < 360; a += 2) {
      const r = (a * Math.PI) / 180;
      const dx = Math.cos(r);
      const dz = Math.sin(r);
      let d = 0.25;
      while (d < 12 && glow.clearLine(level, x, z, x + dx * d, z + dz * d)) d += 0.25;
      pts.push([x + dx * d, z + dz * d]);
    }
    return pts;
  }

  /** Draws the plan of the player's storey, with the others in small beside it. */
  draw({ glow, player, goals, learned, time, night, nightName, items = [], daubs = [] }) {
    if (!this.open) return;
    const { PLAN_ROOMS, DOORS_FOR_PLAN, STAIR_MARKS, LEVEL_NAMES, CEILING_GUIDES } = this.drawing;
    const c = this.canvas;
    const w = (c.width = window.innerWidth);
    const h = (c.height = window.innerHeight);
    const g = c.getContext('2d');
    // The storey's own extent: the ground floor runs out into the garden.
    const span = Math.max(...PLAN_ROOMS.filter((r) => r.level === player.level).map((r) => Math.max(r.x1, r.z1))) + 0.6;
    const scale = Math.min((w * 0.6) / span, (h * 0.78) / span);
    const ox = w * 0.06;
    const oy = h * 0.12;
    const X = (x) => ox + x * scale;
    const Z = (z) => oy + z * scale;
    g.fillStyle = '#8cffc0';
    g.font = `${Math.round(h * 0.035)}px Georgia`;
    g.fillText(`THE HOUSE · ${LEVEL_NAMES[player.level].toUpperCase()}`, ox, oy - h * 0.045);
    g.font = `${Math.round(h * 0.02)}px Georgia`;
    g.fillStyle = '#9fd0b9';
    g.fillText('GREEN: PAINT STILL HOLDING LIGHT — IT CANNOT STAND THERE', ox, oy - h * 0.015);

    // Glow still held in the floor, tile by tile.
    for (let z = 0; z < span; z += 0.25) {
      for (let x = 0; x < span; x += 0.25) {
        const charge = glow.floorCharge(x + 0.125, z + 0.125, player.level);
        if (charge <= 0.02) continue;
        g.fillStyle = charge >= SPENT ? `rgba(140,255,192,${0.25 + charge * 0.6})` : `rgba(140,255,192,${charge * 0.8})`;
        g.fillRect(X(x), Z(z), scale * 0.25 + 0.5, scale * 0.25 + 0.5);
      }
    }
    // What you can see from here.
    const fan = this.sightFan(glow, player.level, player.x, player.z);
    g.beginPath();
    fan.forEach(([fx, fz], i) => (i ? g.lineTo(X(fx), Z(fz)) : g.moveTo(X(fx), Z(fz))));
    g.closePath();
    g.fillStyle = 'rgba(220,240,230,0.08)';
    g.fill();
    g.strokeStyle = 'rgba(220,240,230,0.35)';
    g.setLineDash([4, 4]);
    g.stroke();
    g.setLineDash([]);

    // Rooms, doors and stairs of this storey, in Father's ruled hand.
    g.lineWidth = Math.max(2, scale * 0.12);
    g.strokeStyle = '#cfe9dc';
    g.font = `${Math.round(scale * 0.42)}px Georgia`;
    for (const r of PLAN_ROOMS.filter((q) => q.level === player.level)) {
      g.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * scale, (r.z1 - r.z0) * scale);
      g.fillStyle = 'rgba(207,233,220,0.75)';
      g.fillText(r.name.replace('The ', '').toUpperCase(), X(r.x0) + scale * 0.25, Z(r.z0) + scale * 0.6);
    }
    for (const d of DOORS_FOR_PLAN.filter((q) => q.level === player.level)) {
      g.fillStyle = '#020403';
      const half = 0.55 * scale;
      if (d.horizontal) g.fillRect(X(d.x) - half, Z(d.z) - scale * 0.15, half * 2, scale * 0.3);
      else g.fillRect(X(d.x) - scale * 0.15, Z(d.z) - half, scale * 0.3, half * 2);
    }
    for (const s of STAIR_MARKS.filter((q) => q.level === player.level)) {
      g.strokeStyle = '#8fb9a6';
      g.strokeRect(X(s.x) - scale * 0.3, Z(s.z) - scale * 0.3, scale * 0.6, scale * 0.6);
      g.fillStyle = '#8fb9a6';
      g.fillText(s.word, X(s.x) + scale * 0.4, Z(s.z) + scale * 0.15);
    }
    if (CEILING_GUIDES[player.level]) CEILING_GUIDES[player.level](g, X, Z, scale);

    // Tonight's errands.
    for (const goal of goals.filter((q) => q.level === player.level)) {
      g.strokeStyle = goal.done ? 'rgba(140,255,192,0.35)' : '#e9fff4';
      g.beginPath();
      g.arc(X(goal.x), Z(goal.z), scale * 0.35, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = goal.done ? 'rgba(140,255,192,0.35)' : '#e9fff4';
      g.fillText(goal.word, X(goal.x) + scale * 0.5, Z(goal.z) + scale * 0.15);
    }
    // Where things were seen, fading with time.
    for (const s of this.sightings.filter((q) => q.level === player.level)) {
      const age = Math.max(0, 1 - (time - s.time) / 90);
      g.fillStyle = `rgba(0,0,0,${0.4 + age * 0.6})`;
      g.strokeStyle = `rgba(200,230,215,${0.3 + age * 0.7})`;
      g.beginPath();
      g.ellipse(X(s.x), Z(s.z), scale * 0.22, scale * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(X(s.x), Z(s.z) - scale * 0.42, scale * 0.12, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = `rgba(200,230,215,${0.4 + age * 0.6})`;
      g.font = `${Math.round(scale * 0.34)}px Georgia`;
      g.fillText(`SEEN ${Math.max(1, Math.round(time - s.time))}s AGO`, X(s.x) + scale * 0.35, Z(s.z) + scale * 0.1);
    }
    // Wet paint you daubed, and what you have seen lying about: batteries, tins of paint.
    for (const d of daubs.filter((q) => q.level === player.level)) {
      g.strokeStyle = '#8cffc0';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(X(d.x), Z(d.z), scale * 0.8, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#b8ffd8';
      g.font = `${Math.round(scale * 0.34)}px Georgia`;
      g.fillText(`WET ${Math.ceil(d.left)}s`, X(d.x) + scale * 0.9, Z(d.z));
    }
    g.font = `${Math.round(scale * 0.5)}px Georgia`;
    for (const it of items.filter((q) => q.level === player.level)) {
      g.fillStyle = it.kind === 'paint' ? '#8cffc0' : '#e9fff4';
      g.fillText(it.kind === 'paint' ? '◆' : '▮', X(it.x) - scale * 0.15, Z(it.z) + scale * 0.18);
    }
    // The way to tonight's next errand, door by door (and up or down the stair).
    const next = goals.find((q) => !q.done);
    const way = next && this.drawing.wayThrough ? this.drawing.wayThrough(player, next) : null;
    if (way) {
      g.strokeStyle = '#e9fff4';
      g.lineWidth = Math.max(2, scale * 0.08);
      g.setLineDash([scale * 0.3, scale * 0.22]);
      g.beginPath();
      let drawing = false;
      for (const p of way) {
        if (p.level !== player.level) {
          drawing = false;
          continue;
        }
        if (drawing) g.lineTo(X(p.x), Z(p.z));
        else g.moveTo(X(p.x), Z(p.z));
        drawing = true;
        if (p.stair) break;
      }
      g.stroke();
      g.setLineDash([]);
      const end = way.find((p) => p.stair && p.level === player.level) ?? way[way.length - 1];
      if (end.level === player.level) {
        g.fillStyle = '#e9fff4';
        g.font = `${Math.round(scale * 0.38)}px Georgia`;
        g.fillText(end.stair ? `THE WAY: ${next.level === 'attic' ? 'UP' : next.level === 'cellar' ? 'DOWN' : 'BACK'} HERE` : 'THE WAY', X(end.x) + scale * 0.5, Z(end.z) - scale * 0.5);
      }
    }
    // You, and where you are looking.
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(X(player.x), Z(player.z), scale * 0.18, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.beginPath();
    g.moveTo(X(player.x), Z(player.z));
    g.lineTo(X(player.x + player.look.x * 1.2), Z(player.z + player.look.z * 1.2));
    g.stroke();

    // The side panel: tonight, and what it has learned of you.
    const px = ox + (span + 0.2) * scale + w * 0.03;
    let py = oy;
    g.fillStyle = '#8cffc0';
    g.font = `${Math.round(h * 0.024)}px Georgia`;
    g.fillText(`NIGHT ${night + 1} · ${nightName.toUpperCase()}`, px, py);
    py += h * 0.05;
    g.fillStyle = '#cfe9dc';
    g.font = `${Math.round(h * 0.022)}px Georgia`;
    for (const goal of goals) {
      g.fillStyle = goal.done ? 'rgba(140,255,192,0.45)' : '#e9fff4';
      g.fillText(`${goal.done ? '✓' : '○'} ${goal.words}`, px, py);
      py += h * 0.04;
    }
    py += h * 0.03;
    g.fillStyle = '#8cffc0';
    g.fillText('IT HAS LEARNED', px, py);
    py += h * 0.04;
    g.fillStyle = '#e9fff4';
    g.font = `${Math.round(h * 0.019)}px Georgia`;
    if (!learned.length) {
      g.fillText('nothing yet — it is watching how you use the light', px, py);
      py += h * 0.035;
    }
    for (const l of learned) {
      g.fillText(`· ${l.words}`, px, py);
      py += h * 0.035;
    }
    py += h * 0.03;
    g.fillStyle = '#6f9c88';
    g.font = `${Math.round(h * 0.017)}px Georgia`;
    g.fillText('13 ROOMS × 3 NIGHTS × 4 THINGS × 4 HABITS', px, py);
    g.fillText('M TO CLOSE · THE PAINT KEEPS FADING WHILE YOU READ', px, py + h * 0.03);
    // The other storeys, small: their rooms, the glow still held there, errands and sightings.
    const others = Object.keys(LEVEL_NAMES).filter((lv) => lv !== player.level);
    const box = Math.min((w - px - w * 0.04) / 2 - 16, h - (py + h * 0.08) - h * 0.04);
    others.forEach((lv, i) => {
      const rooms = PLAN_ROOMS.filter((r) => r.level === lv);
      if (!rooms.length || box < 60) return;
      const minX = Math.min(...rooms.map((r) => r.x0));
      const minZ = Math.min(...rooms.map((r) => r.z0));
      const span = Math.max(...rooms.map((r) => Math.max(r.x1 - minX, r.z1 - minZ)));
      const k = box / span;
      const bx = px + i * (box + 24);
      const by = py + h * 0.09;
      const x = (v) => bx + (v - minX) * k;
      const z = (v) => by + (v - minZ) * k;
      for (let tz = minZ; tz < minZ + span; tz += 0.5) {
        for (let tx = minX; tx < minX + span; tx += 0.5) {
          const c = glow.floorCharge(tx + 0.25, tz + 0.25, lv);
          if (c <= 0.02) continue;
          g.fillStyle = `rgba(140,255,192,${0.2 + c * 0.6})`;
          g.fillRect(x(tx), z(tz), k * 0.5 + 0.5, k * 0.5 + 0.5);
        }
      }
      g.strokeStyle = '#8fb9a6';
      g.lineWidth = 1.5;
      for (const r of rooms) g.strokeRect(x(r.x0), z(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
      for (const goal of goals.filter((q) => q.level === lv && !q.done)) {
        g.strokeStyle = '#e9fff4';
        g.beginPath();
        g.arc(x(goal.x), z(goal.z), 5, 0, Math.PI * 2);
        g.stroke();
      }
      for (const s of this.sightings.filter((q) => q.level === lv)) {
        g.fillStyle = '#000';
        g.strokeStyle = '#cfe9dc';
        g.beginPath();
        g.ellipse(x(s.x), z(s.z), 3, 6, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = '#8cffc0';
      g.font = `${Math.round(h * 0.018)}px Georgia`;
      g.fillText(LEVEL_NAMES[lv].toUpperCase(), bx, by - 8);
    });
  }

  /**
   * The plan in the corner of your eye: the storey around you, eleven metres each way, the glow
   * still held in the floor, the way to the next errand, and where things were seen.
   */
  drawMini(canvas, { glow, player, goals, time }) {
    const { PLAN_ROOMS, DOORS_FOR_PLAN } = this.drawing;
    const g = canvas.getContext('2d');
    const size = canvas.width;
    const r = 11;
    const k = size / (r * 2);
    // The window keeps to the house: it follows you but stops at the storey's edges.
    const here = PLAN_ROOMS.filter((q) => q.level === player.level && !q.outdoor);
    const span = (lo, hi, at) => (hi - lo <= 2 * r ? (lo + hi) / 2 : Math.min(hi - r, Math.max(lo + r, at)));
    const cx = span(Math.min(...here.map((q) => q.x0)) - 0.5, Math.max(...here.map((q) => q.x1)) + 0.5, player.x);
    const cz = span(Math.min(...here.map((q) => q.z0)) - 0.5, Math.max(...here.map((q) => q.z1)) + 0.5, player.z);
    const X = (x) => (x - cx + r) * k;
    const Z = (z) => (z - cz + r) * k;
    g.clearRect(0, 0, size, size);
    g.fillStyle = 'rgba(2,7,6,0.72)';
    g.fillRect(0, 0, size, size);
    for (let z = Math.floor(cz - r); z < cz + r; z += 0.5) {
      for (let x = Math.floor(cx - r); x < cx + r; x += 0.5) {
        const c = glow.floorCharge(x + 0.25, z + 0.25, player.level);
        if (c <= 0.02) continue;
        g.fillStyle = `rgba(140,255,192,${0.15 + c * 0.6})`;
        g.fillRect(X(x), Z(z), k * 0.5 + 0.5, k * 0.5 + 0.5);
      }
    }
    g.strokeStyle = 'rgba(207,233,220,0.85)';
    g.lineWidth = 1.5;
    for (const room of PLAN_ROOMS.filter((q) => q.level === player.level)) g.strokeRect(X(room.x0), Z(room.z0), (room.x1 - room.x0) * k, (room.z1 - room.z0) * k);
    g.fillStyle = 'rgba(2,7,6,1)';
    for (const d of DOORS_FOR_PLAN.filter((q) => q.level === player.level)) {
      const half = 0.55 * k;
      if (d.horizontal) g.fillRect(X(d.x) - half, Z(d.z) - 2, half * 2, 4);
      else g.fillRect(X(d.x) - 2, Z(d.z) - half, 4, half * 2);
    }
    const next = goals.find((q) => !q.done);
    const way = next && this.drawing.wayThrough ? this.drawing.wayThrough(player, next) : null;
    if (way) {
      g.strokeStyle = '#e9fff4';
      g.setLineDash([5, 4]);
      g.beginPath();
      let started = false;
      for (const p of way) {
        if (p.level !== player.level) break;
        if (started) g.lineTo(X(p.x), Z(p.z));
        else g.moveTo(X(p.x), Z(p.z));
        started = true;
        if (p.stair) break;
      }
      g.stroke();
      g.setLineDash([]);
    }
    for (const s of this.sightings.filter((q) => q.level === player.level)) {
      g.fillStyle = `rgba(0,0,0,${0.5 + 0.5 * Math.max(0, 1 - (time - s.time) / 90)})`;
      g.strokeStyle = '#cfe9dc';
      g.beginPath();
      g.ellipse(X(s.x), Z(s.z), 3, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(X(player.x), Z(player.z), 4, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.beginPath();
    g.moveTo(X(player.x), Z(player.z));
    g.lineTo(X(player.x) + player.look.x * 16, Z(player.z) + player.look.z * 16);
    g.stroke();
    g.fillStyle = '#8cffc0';
    g.font = '12px Georgia';
    g.fillText('THE PLAN · M', 8, 16);
  }

  /**
   * The night on the plan, for the death screen: the storey where it ended, the glow the floor
   * still held, your route through the dark, the places things were seen, and the cross where
   * it reached you.
   */
  drawNight(canvas, { glow, level, at, thing, escaped = false }) {
    const { PLAN_ROOMS, DOORS_FOR_PLAN } = this.drawing;
    const rooms = PLAN_ROOMS.filter((q) => q.level === level && !q.outdoor);
    const x0 = Math.min(...rooms.map((r) => r.x0)) - 0.4;
    const z0 = Math.min(...rooms.map((r) => r.z0)) - 0.4;
    const x1 = Math.max(...rooms.map((r) => r.x1)) + 0.4;
    const z1 = Math.max(...rooms.map((r) => r.z1)) + 0.4;
    const w = canvas.width;
    const h = canvas.height;
    const top = 30;
    const k = Math.min(w / (x1 - x0), (h - top - 6) / (z1 - z0));
    const X = (x) => (w - (x1 - x0) * k) / 2 + (x - x0) * k;
    const Z = (z) => top + (z - z0) * k;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, w, h);
    for (let z = z0; z < z1; z += 0.5) {
      for (let x = x0; x < x1; x += 0.5) {
        const c = glow.floorCharge(x + 0.25, z + 0.25, level);
        if (c <= 0.02) continue;
        g.fillStyle = `rgba(140,255,192,${0.12 + c * 0.55})`;
        g.fillRect(X(x), Z(z), k * 0.5 + 0.5, k * 0.5 + 0.5);
      }
    }
    g.strokeStyle = 'rgba(207,233,220,0.8)';
    g.lineWidth = 1.5;
    g.font = '10px Georgia';
    for (const r of rooms) {
      g.strokeRect(X(r.x0), Z(r.z0), (r.x1 - r.x0) * k, (r.z1 - r.z0) * k);
      g.fillStyle = 'rgba(207,233,220,0.55)';
      g.fillText(r.name.replace('The ', '').toUpperCase(), X(r.x0) + 3, Z(r.z0) + 11);
    }
    g.fillStyle = '#000';
    for (const d of DOORS_FOR_PLAN.filter((q) => q.level === level)) {
      const half = 0.5 * k;
      if (d.horizontal) g.fillRect(X(d.x) - half, Z(d.z) - 2, half * 2, 4);
      else g.fillRect(X(d.x) - 2, Z(d.z) - half, 4, half * 2);
    }
    // Your route tonight, faint where it began and bright where it ended.
    const route = this.trail.filter((p) => p.level === level);
    g.lineWidth = 2.5;
    g.setLineDash([4, 3]);
    for (let i = 1; i < route.length; i += 1) {
      g.strokeStyle = `rgba(255,255,255,${0.55 + 0.45 * (i / route.length)})`;
      g.beginPath();
      g.moveTo(X(route[i - 1].x), Z(route[i - 1].z));
      g.lineTo(X(route[i].x), Z(route[i].z));
      g.stroke();
    }
    g.setLineDash([]);
    for (const s of this.sightings.filter((q) => q.level === level)) {
      g.fillStyle = '#000';
      g.strokeStyle = '#cfe9dc';
      g.beginPath();
      g.ellipse(X(s.x), Z(s.z), 3, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    if (thing) {
      g.fillStyle = '#000';
      g.strokeStyle = '#8cffc0';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(X(thing.x), Z(thing.z), 4, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    const cx = X(at.x);
    const cz = Z(at.z);
    g.beginPath();
    if (escaped) g.arc(cx, cz, 7, 0, Math.PI * 2);
    else {
      g.moveTo(cx - 7, cz - 7);
      g.lineTo(cx + 7, cz + 7);
      g.moveTo(cx + 7, cz - 7);
      g.lineTo(cx - 7, cz + 7);
    }
    g.stroke();
    g.fillStyle = '#8cffc0';
    g.font = '13px Georgia';
    g.fillText('TONIGHT ON THE PLAN', 0, 12);
    g.fillStyle = '#9fd0b9';
    g.font = '11px Georgia';
    g.fillText(`- - your route    ${escaped ? '○ where you got out' : '✕ where it reached you'}    green: still glowing`, 0, 25);
  }
}
