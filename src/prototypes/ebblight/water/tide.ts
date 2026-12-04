// STUB(foundation): replace this file
// Owner: water (assignment 7). Levels, sills, pockets, the lagging room, per-room bodies, wet
// band, currents (ENGINE.md 4.3). The stub has no water anywhere: every RoomWater is dry and
// packs "no line" into `cols`. Node-safe.
import {
  COLS, LINE_NONE, MAX_BODIES, ROOM_COUNT, ROWS, SURF_COLS, W, WORLD_COLS, WORLD_ROWS,
  type Clock, type LightField, type RoomWater, type Water, type WorldDef, type WorldGrid,
} from '../contracts';

/** Pure fill of the world at one level, for the validator (rules E1, E2): one body id per
 *  world tile (0 dry), WORLD_COLS x WORLD_ROWS. `level` is Lw in world px. */
export function fillWorld(def: WorldDef, level: number, doors: Readonly<Record<string, boolean>>): Uint8Array {
  void def; void level; void doors;
  return new Uint8Array(WORLD_COLS * WORLD_ROWS);
}

function dryRoom(room: number): RoomWater {
  const cols = new Uint8Array(W * 4);
  for (let x = 0; x < W; x++) cols[x * 4] = 255;           // line row 255 = none
  return {
    room,
    body: new Uint8Array(COLS * ROWS),
    level: new Float32Array(MAX_BODIES).fill(-1),
    lineY: new Int16Array(W).fill(LINE_NONE),
    S: new Float32Array(SURF_COLS),
    lift: new Uint8Array(W),
    ring: new Uint8Array(W),
    wet: new Uint8Array(W),
    cols,
    version: 0,
  };
}

export function createWater(world: WorldGrid, clock: Clock, light: LightField): Water {
  void world; void clock; void light;
  const rooms: RoomWater[] = [];
  for (let r = 0; r < ROOM_COUNT; r++) rooms.push(dryRoom(r));
  return {
    room: (i) => rooms[i],
    depth: () => -Infinity,
    surfaceY: () => NaN,
    flow(wx, wy, out) { void wx; void wy; out[0] = 0; out[1] = 0; },
    splash() {},
    ringAt() {},
    liftOver() {},
    shade() {},
    step(visibleRoom) { void visibleRoom; },
    refill() {},
  };
}
