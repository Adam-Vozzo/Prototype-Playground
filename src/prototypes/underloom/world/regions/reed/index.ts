/** What moves in the Reed: all of it, on one stroke (stroke.ts). Its last two rooms and the people at the end of the row are the story's, in story/last.ts. */
import * as T from 'three';
import type { Species, V3 } from '../../../game/types';
import { last } from '../../../story';
import { helped } from '../../../story/where';
import { now } from '../../../story/now';
import type { Coat } from '../../kits/line';
import * as k from '../../kits/reed';
import type { Lives, Room } from '../../types';
import { ease, LET, local, moving, SHY, stroke, type Beat } from './stroke';

const cast: Coat = { ...k.cast, cell: 4 },
  steel: Coat = { ...k.iron, cell: 4 };
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
const spots = (r: Room, name: string): V3[] => (r.has(name) ? r.marks(name).map((q) => q.at) : []);
const life = (r: Room) => {
  const dens: Partial<Record<Species, V3[]>> = {};
  for (const s of ['filament', 'shuttlejaw', 'kite'] as const) if (r.has(s)) dens[s] = spots(r, s);
  return r.life({ dens });
};
const rings = (r: Room) => {
  for (const at of spots(r, 'ring')) r.prop('ring', at);
};

/** A plate that goes with the arm: under your feet while the comb stands back, and seven metres on when it has beaten. */
function plate(r: Room, b: Beat, x: number, y: number, z: number, w: number, d: number, far: number) {
  const part = r.m.part(() => {
      r.m.box(0, -0.4, 0, w, 0.4, d, cast);
      for (const s of [-1, 1]) {
        r.m.box(s * (w / 2 - 0.3), -0.9, 0, 0.4, 0.5, d - 0.2, { ...cast, cell: 5 });
        r.m.box(s * (w / 2 - 0.12), 0, 0, 0.16, 0.12, d - 0.3, { tex: 'plain', tint: 0xf4c878, solid: false, cell: 99, glow: 0.4 });
      }
    }, true),
    set = moving(r, part, x, y, z);
  b.on((q) => set(x, y, z + q * far));
}

/**
 * Teeth between the teeth. While the comb stands back they are behind the others and one can walk through; when it beats they slide into the gaps. They wait for
 * whoever is in the way.
 */
function gate(r: Room, b: Beat, z: number, x0: number, x1: number, y: number, h: number) {
  const each = 2.1,
    ox = r.p(0, 0, 0).x,
    part = r.m.part(() => {
      for (let i = Math.ceil((x0 + ox) / each); i * each < x1 + ox; i++) r.m.box(i * each - ox, y - 0.4, 0, 0.62, h, 0.3, steel);
      for (const q of [y - 0.75, y + h - 0.4]) r.m.box((x0 + x1) / 2, q, 0, x1 - x0, 0.35, 0.3, cast);
    }, true),
    set = moving(r, part, 0, 0, z),
    mid = r.p((x0 + x1) / 2, y, z),
    p = new T.Vector3();
  let s = 0;
  b.on((q, dt) => {
    p.copy(r.game.player.pos).sub(mid);
    const inIt = Math.abs(p.z) < 0.9 && Math.abs(p.x) < (x1 - x0) / 2 + 0.4 && p.y > -1.5 && p.y < h;
    // Open again whatever happens; shut only on nobody.
    if (!(inIt && q > s)) s += Math.max(-dt * 4, Math.min(dt * 5, Math.max(0, q) - s));
    set(s * (each / 2), 0, z);
  });
}

/** A length of the beam on a hinge at its near end: a floor while the comb stands back, a wall when it has beaten. Whoever is on it slides back to where they were. */
function board(r: Room, b: Beat, x: number, y: number, z: number, long: number, wide: number, turn: number) {
  const part = r.m.part(() => {
      r.m.box(long / 2, -0.34, 0, long - 0.1, 0.34, wide, { ...k.wood, cell: 4 });
      for (const s of [-1, 1]) r.m.box(long / 2, -0.62, s * (wide / 2 - 0.5), long - 0.5, 0.28, 0.4, cast);
      r.m.box(long - 0.2, 0, 0, 0.14, 0.1, wide - 0.4, { tex: 'plain', tint: 0xf4c878, solid: false, cell: 99, glow: 0.4 });
    }, true),
    q = new T.Quaternion(),
    axis = new T.Vector3(0, 0, 1);
  r.m.place(part, x, y, z);
  b.on((_, __, u) => {
    // One after the other, so that there is a run in it.
    const v = (u + 1 - turn * 0.1) % 1,
      up = v < SHY ? 0 : v < SHY + 0.16 ? ease((v - SHY) / 0.16) : v < LET + 0.06 ? 1 : 1 - ease((v - LET - 0.06) / (0.94 - LET));
    part.node.quaternion.copy(q.setFromAxisAngle(axis, up * 1.46));
  });
}

/** What somebody holds out: it comes from beside them, is there for as long as a stroke allows, and goes back. */
function step(r: Room, b: Beat, i: number, here: () => boolean) {
  const at = r.marks('step')[i],
    who = r.marks('help')[i],
    [x, y, z] = local(r, at),
    [hx, hy, hz] = local(r, who),
    tone = [0xc89a5c, 0xe8dcc0, 0xb8c4cc, 0xd0a878, 0xd06a58, 0x9ca4b0, 0xcfa050][i],
    part = r.m.part(() => {
      r.m.box(0, -0.24, 0, 3.2, 0.24, 3.4, { ...k.wood, tint: tone, cell: 4 });
      for (const s of [-1, 1]) r.m.box(s * 1.2, -0.42, 0, 0.3, 0.18, 3.2, cast);
    }, true),
    set = moving(r, part, x, y, z, at.yaw),
    // Behind and under whoever holds it.
    away: [number, number, number] = [x + (hx - x) * 0.62, hy - 1.1, z + (hz - z) * 0.62 - 1.2];
  let out = 0;
  b.on((_, dt, u) => {
    const v = (u + i * 0.5) % 1,
      want = v < (here() ? 0.62 : 0.4) ? 1 : 0;
    out += Math.max(-dt * 2.2, Math.min(dt * 2.6, want - out));
    const e = ease(out);
    set(away[0] + (x - away[0]) * e, away[1] + (y - away[1]) * e, away[2] + (z - away[2]) * e);
  });
}

const rooms: Lives = {
  async armfoot(r) {
    const b = stroke(r, 10, { loud: 0.7 }),
      [x, y, z] = local(r, r.mark('plate'));
    plate(r, b, x, y, z, 5.4, 4.6, 7);
    r.read('re-town', r.p(-9, 8, -8.6), { title: 'The Town', sort: 'ON THE OTHER SIDE OF THE BARS', text: 'Every window in Selvage is lit. Somebody has put a light in yours.' }, 1.6);
    r.read('re-pin', r.p(8.6, 13, 0.6), { title: 'The Elbow', sort: 'ONE PIN', text: 'It has been oiled every day for eleven years, for the sake of one step.' }, 2.4);
  },
  async dents(r) {
    const b = stroke(r, 8.4),
      z = local(r, r.marks('dent')[0])[2];
    rings(r);
    // One for each time the way goes through the comb.
    for (const [x0, x1, y] of [[-13, -2, 38], [-2, 8, 32.4], [8, 16, 27], [16, 24, 21], [15, 22, 15.4]] as const) {
      gate(r, b, z - 0.95, x0, x1, y, 5.4);
      await r.breath();
    }
    r.read('re-tooth', r.p(-10, 41.4, z), { title: 'One Tooth', sort: 'SIXTY METRES', text: 'There is a groove worn in it at the height of every thread that ever went by. Down here the grooves have grooves.' }, 1.4);
    await life(r);
  },
  async batten(r) {
    const b = stroke(r, 7.2);
    bed(r);
    rings(r);
    for (const [i, q] of r.marks('board').entries()) {
      board(r, b, ...local(r, q), 9.4, 5, i);
      await r.breath();
    }
    r.read('re-beam', r.p(-30, 29, local(r, r.mark('bed'))[2] + 7.4), { title: 'The Batten', sort: 'BEECH, WAXED', text: 'Everything there has ever been was pushed home by this, a row at a time. The front of it is quite soft.' }, 2);
    await life(r);
  },
  async rowend(r) {
    const b = stroke(r, 6.2);
    rings(r);
    r.marks('step').forEach((_, i) => step(r, b, i, () => !!helped[i]?.when(now(r.game))));
    await last.rowend(r);
  },
  async shed(r) {
    // No sound at all. The light goes along the threads instead, once a stroke.
    const b = stroke(r, 5.2, { loud: 0 }),
      lamp = r.m.lamp(0, 6, -20, 0xfff8e8, 15, 0);
    bed(r);
    b.on((_, __, u) => {
      lamp.at.copy(r.p(0, 6 - u * 3, -22 + u * 44));
      lamp.power = Math.sin(u * Math.PI) * 1.6;
    });
    r.read('re-shed', r.p(8, 1.4, 6), { title: 'Between the Threads', sort: 'ONE ROW WIDE', text: 'Half of them up, half of them down, and you in the middle, where the shuttle goes. Whatever is in here when it beats is in the cloth.' }, 2.4);
  },
  async fell(r) {
    await last.fell(r);
  },
  async hook(r) {
    await last.hook(r);
  },
};
export default rooms;
