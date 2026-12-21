// The things you pick up each night: the night's goal items where its plan puts them, the
// few spare batteries and Father's tins of luminous paint. Each sits where you can reach it, turns slowly in your light so it
// catches the eye, and is gone once taken.
import { LEVELS } from '../house/house-plan.js';
import { placePiece } from './furniture-catalogue.js';

export class PickUps {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }

  clear() {
    for (const it of this.items) this.scene.remove(it.mesh);
    this.items = [];
  }

  /** Lays out a night: its goal items (by goal id) and its spare batteries. */
  layOut(def) {
    this.clear();
    for (const g of def.goals) {
      if (g.kind !== 'take') continue;
      const floor = LEVELS[roomLevel(g.room)].floor;
      const mesh = placePiece(g.model, g.x, g.y ?? floor, g.z, 0.6);
      this.scene.add(mesh);
      this.items.push({ kind: 'goal', id: g.id, mesh, x: g.x, z: g.z, level: roomLevel(g.room), label: g.label });
    }
    for (const [x, z, room] of def.paint ?? []) {
      const level = roomLevel(room);
      const mesh = placePiece('paint_tin', x, LEVELS[level].floor, z, 0);
      this.scene.add(mesh);
      this.items.push({ kind: 'paint', id: `paint-${x}-${z}`, mesh, x, z, level, label: "a tin of Father's paint" });
    }
    for (const [x, z, room] of def.batteries) {
      const level = roomLevel(room);
      const mesh = placePiece('battery', x, LEVELS[level].floor, z, 0);
      this.scene.add(mesh);
      this.items.push({ kind: 'battery', id: `battery-${x}-${z}`, mesh, x, z, level, label: 'a battery' });
    }
  }

  /** The nearest item within reach that the player is facing, or null. */
  nearest(player, reach = 1.7) {
    let best = null;
    let bestD = reach;
    for (const it of this.items) {
      if (it.level !== player.level) continue;
      const dx = it.x - player.x;
      const dz = it.z - player.z;
      const d = Math.hypot(dx, dz);
      if (d > bestD) continue;
      const facing = d < 0.6 || (dx * player.look.x + dz * player.look.z) / d > 0.35;
      if (!facing) continue;
      best = it;
      bestD = d;
    }
    return best;
  }

  take(item) {
    this.scene.remove(item.mesh);
    this.items = this.items.filter((it) => it !== item);
  }

  spin(time) {
    for (const it of this.items) it.mesh.rotation.y = time * 0.6 + it.x;
  }
}

const ROOM_LEVEL = { attic: 'attic', cellar: 'cellar' };
function roomLevel(room) {
  return ROOM_LEVEL[room] ?? 'ground';
}
