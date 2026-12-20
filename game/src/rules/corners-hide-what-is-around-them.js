// Corners that hide what is around them: where a thing chooses to stand. It wants a spot that
// is dark (no fresh paint, no beam), that you cannot see from where you stand (a wall between
// you, or outside your field of view), close to a door jamb or a room's corner, and on the
// side of you it has learned you leave unlit. The shadow map then hides it for real: the torch
// stops at the frame and the paint behind the corner stays dark.

/** True when a point is inside the player's view cone and nothing walls it off. */
export function playerCanSee(glow, player, x, z, fovCos = 0.62) {
  const dx = x - player.x;
  const dz = z - player.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.01) return true;
  const cos = (dx * player.look.x + dz * player.look.z) / d;
  if (cos < fovCos) return false;
  return glow.clearLine(player.level, player.x, player.z, x, z);
}

/** How much a spot is tucked away: near two walls (a corner) or beside a door frame. */
function tuckedness(room, x, z, linksOf) {
  const toWallX = Math.min(x - room.x0, room.x1 - x);
  const toWallZ = Math.min(z - room.z0, room.z1 - z);
  let score = 0;
  if (toWallX < 0.9 && toWallZ < 0.9) score += 2;
  for (const link of linksOf(room.id)) {
    const d = Math.hypot(link.x - x, link.z - z);
    if (d < 1.4 && d > 0.5) score += 1.5;
  }
  return score;
}

/**
 * Picks a hiding spot for a thing near the player: dark, unseen, tucked into a corner or a
 * door frame, between `near` and `far` metres away (`house` answers roomAt and linksOf), favouring `side` (left/right/behind of the
 * way the player walks). Returns {x, z} or null.
 */
export function pickHidingSpot(glow, isDark, player, { house, near = 2.5, far = 7, side = null, mustBeUnseen = true, rand = Math.random } = {}) {
  let best = null;
  let bestScore = -Infinity;
  for (let i = 0; i < 70; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = near + rand() * (far - near);
    const x = player.x + Math.cos(a) * r;
    const z = player.z + Math.sin(a) * r;
    const room = house.roomAt(x, z, player.level);
    if (!room) continue;
    if (Math.min(x - room.x0, room.x1 - x, z - room.z0, room.z1 - z) < 0.35) continue;
    if (!isDark(x, z)) continue;
    const seen = playerCanSee(glow, player, x, z);
    if (mustBeUnseen && seen) continue;
    let score = tuckedness(room, x, z, house.linksOf) - r * 0.15;
    if (side) {
      const dx = (x - player.x) / r;
      const dz = (z - player.z) / r;
      const m = player.move;
      const cross = m.x * dz - m.z * dx;
      const dot = m.x * dx + m.z * dz;
      if (side === 'left' && cross < -0.3) score += 3;
      if (side === 'right' && cross > 0.3) score += 3;
      if (side === 'behind' && dot < -0.4) score += 3;
    }
    // A wall between you and it beats merely being out of view: it is around the corner.
    if (!glow.clearLine(player.level, player.x, player.z, x, z)) score += 1.5;
    if (score > bestScore) {
      bestScore = score;
      best = { x, z };
    }
  }
  return best;
}
