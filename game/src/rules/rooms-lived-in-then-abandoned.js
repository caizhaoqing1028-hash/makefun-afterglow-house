// Rooms that look lived in and then abandoned, and that change while you are away. Each room
// registers what it shows on each night: a drawing redrawn, a portrait altered, a fifth place
// laid at the table, a print developed, a sheet moved. When a night begins, every room is set to
// that night, so coming back to a room you know is how you learn what the house has become.

export class RoomsThatChange {
  constructor() {
    this.rooms = new Map();
  }

  /** `onNight(n)` sets room `id` to how it is on night n (0, 1, 2). */
  register(id, onNight) {
    this.rooms.set(id, onNight);
  }

  /** Sets every room to night `n`; returns the rooms that changed since the last night. */
  setNight(n) {
    const changed = [];
    for (const [id, onNight] of this.rooms) {
      if (onNight(n)) changed.push(id);
    }
    return changed;
  }
}
