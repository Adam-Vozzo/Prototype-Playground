/** What moves in the Reed: all of it, on one stroke (stroke.ts). Its last two rooms and the people at the end of the row are the story's, in story/last.ts. */
import * as T from 'three';
import { blind } from '../../../game/blind';
import type { Species, V3 } from '../../../game/types';
import { last } from '../../../story';
import { helped } from '../../../story/where';
import { now } from '../../../story/now';
import type { Coat } from '../../kits/line';
import * as k from '../../kits/reed';
import { turned } from '../../kits/line';
import type { Lives, Room } from '../../types';
import { porch } from './comb';
import { valley } from './valley';
import { silks } from './rowend';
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
      const inlay = { ...k.bone, tint: 0xe1c7a5, glow: 0.56 };
      r.m.box(0, -0.4, 0, w, 0.4, d, { ...cast, tint: 0x899ebc, glow: 0.48 });
      for (const s of [-1, 1]) {
        r.m.box(s * (w / 2 - 0.3), -0.9, 0, 0.4, 0.5, d - 0.2, { ...cast, cell: 5 });
        r.m.box(0, -0.28, s * (d / 2 - 0.09), w - 0.12, 0.36, 0.21, { ...cast, tint: 0x47475a, solid: false });
        r.m.box(0, 0.012, s * 0.078, w, 0.03, 0.053, inlay, 'b');
        for (let i = -2; i <= 2; i++) {
          const u = i * 1.16;
          r.m.box(u, 0.002, s * 1.32, 0.085, 0.034, 1.78, { ...cast, tint: 0x464159, solid: false });
          for (const at of [0.49, 1.99])
            r.m.bar([u, 0.019, s * at], [u, 0.072, s * at], 0.085, inlay, 6);
        }
      }
    }, true),
    set = moving(r, part, x, y, z);
  // The axle runs east to west. One radian of throw takes up
  // seven metres of travel at the inner edge of the rim.
  const wheel = r.m.part(() => {
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * i / 5, u = Math.cos(a), v = Math.sin(a);
      r.m.bar([0, u * 2.1, v * 2.1], [0, u * 7.19, v * 7.19], 0.32,
        { tex: 'reediron', tint: 0xf0dfb8, glow: 0.51, solid: false }, 6, 0.17);
      r.m.bar([-0.56, u * 7.42, v * 7.42], [0, u * 7.42, v * 7.42], 0.19,
        { tex: 'bellmetal', tint: 0xf7c480, glow: 0.55, solid: false }, 6);
    }
  }, false);
  r.m.place(wheel, x, 14, -1);
  const rod = r.m.part(() => {
    r.m.bar([0, 0, 0], [0, 1, 0], 0.135, { ...steel, solid: false, tint: 0x9698a5 }, 6);
  }, false);
  // The link meets the brass stud four tenths of a turn round
  // the wheel. The pin slides in the shoe's slot.
  const link = moving(r, rod, x, y, z + d / 2);
  const cup = r.m.part(() => {
    turned(r.m, 0, 0, 0, [[0, 0.1], [0.22, 0.145], [0.23, 0.12], [0.06, 0.085]], 8,
      { tex: 'reediron', tint: 0xffecd9, glow: 0.68, solid: false, double: true }, { caps: false });
  }, false);
  const slide = moving(r, cup, -9.66, 6.402, -6.98);
  b.on((q) => {
    const angle = -q * far / 7, foot = z + q * far + d / 2;
    set(x, y, z + q * far);
    wheel.node.rotation.x = angle;
    const a = Math.PI * 0.8 + angle;
    const dy = 14 + 7.42 * Math.cos(a) - y, dz = -1 + 7.42 * Math.sin(a) - foot;
    link(x, y, foot);
    rod.node.rotation.x = Math.atan2(dz, dy);
    rod.node.scale.y = Math.hypot(dy, dz);
    slide(-9.66, 6.402, -6.98 + q * 0.32);
  });
}

/**
 * Teeth between the teeth. While the comb stands back they are behind the others and one can walk through; when it beats they slide into the gaps. They wait for
 * whoever is in the way.
 */
function gate(r: Room, b: Beat, z: number, x0: number, x1: number, y: number, h: number) {
  const each = 2.1,
    ox = r.p(0, 0, 0).x,
    slit = (Math.floor(((x0 + x1) / 2 + ox) / each) + 0.5) * each - ox,
    // The two seams are just the width of the clear gap. The
    // shutter covers them on the way out and uncovers them together.
    seam = r.m.part(() => {
      for (const s of [-1, 1]) {
        for (const face of [-1, 1]) r.m.box(s * 0.99, 0, face > 0 ? 0.69 : -1.11, 0.082, 2.72, 0.1, k.bone);
      }
    }, false),
    part = r.m.part(() => {
      for (let i = Math.ceil((x0 + ox) / each); i * each < x1 + ox; i++) k.blade(r.m, i * each - ox, y - 0.4, 0, h, 'shutter', i);
      for (const q of [y - 0.75, y + h - 0.4]) r.m.box((x0 + x1) / 2, q, 0, x1 - x0, 0.35, 0.3, cast);
    }, true),
    set = moving(r, part, 0, 0, z),
    mid = r.p((x0 + x1) / 2, y, z),
    p = new T.Vector3();
  r.m.place(seam, slit, y - 0.33, z + 0.95);
  let s = 0;
  b.on((q, dt) => {
    p.copy(r.game.player.pos).sub(mid);
    const inIt = Math.abs(p.z) < 0.9 && Math.abs(p.x) < (x1 - x0) / 2 + 0.4 && p.y > -1.5 && p.y < h;
    // Open again whatever happens; shut only on nobody.
    if (!(inIt && q > s)) s += Math.max(-dt * 4, Math.min(dt * 5, Math.max(0, q) - s));
    set(s * (each / 2), 0, z);
    seam.node.visible = s < 0.05;
  });
}

/** A shoe under the first gap catches anyone walking straight off
 * the sill. Reach the bottom once and the last slat draws back under
 * the first cradle, leaving the slot beside the bound tooth open. */
function shortWay(r: Room) {
  const m = r.m, foot = r.p(25.6, 0, -5.9);
  const part = m.part(() => {
    m.box(0, -0.26, 0, 1.68, 0.26, 2.02, steel);
    for (const s of [-1, 1]) m.box(s * 0.57, 0, 0, 0.09, 0.024, 1.94, k.bone);
  }, true);
  const set = moving(r, part, -2.15, 38, -9);
  let open = !!r.get('shortWay');
  const slide = () => set(-2.15, open ? 37.5 : 38, open ? -6.9 : -9);
  slide();
  r.every(() => {
    if (open || !r.game.player.grounded || r.game.player.pos.distanceToSquared(foot) > 14) return;
    open = true;
    r.set('shortWay');
    slide();
  });
}

/** When she stops on a new cradle, look back through the comb at
 * the next opening. A running landing or a look by hand stays hers. */
function nextGap(r: Room) {
  const gaps = r.marks('dent').map(({ at }) => at.clone().setX((Math.floor(at.x / 2.1) + 0.5) * 2.1));
  const end = r.p(24, 0, -5.9);
  let to: V3 | undefined, left = 0, hand = 0, down = true;
  r.onLeave(() => { left = 0; down = true; });
  r.every((dt) => {
    const { player: p, rigging, input, area } = r.game;
    if (area.room !== r.id) return;
    hand = input.look.x || input.look.y || p.aiming ? 1.2 : hand - dt;
    if (!down && p.grounded) {
      const i = gaps.findIndex((g) => Math.abs(p.pos.y - g.y) < 0.25 && Math.abs(p.pos.x - g.x) < 3 && Math.abs(p.pos.z - g.z) < 4.6);
      if (i >= 0) {
        to = gaps[i + 1] ?? end;
        left = 1.08;
      }
    }
    down = p.grounded;
    if (hand > 0 || !down || p.lock) left = 0;
    if (!to || left <= 0) return;
    left -= dt;
    if (Math.hypot(input.move.x, input.move.y) > 0.2) return;
    const angle = Math.atan2(to.x - p.pos.x, to.z - p.pos.z) - rigging.yaw;
    const k = 1 - Math.exp(-dt * 5);
    rigging.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * k;
    rigging.pitch += (0.34 - rigging.pitch) * k;
  });
}

/** A length of the beam on a hinge at its near end: a floor while the comb stands back, a wall when it has beaten. Whoever is on it slides back to where they were. */
function board(r: Room, b: Beat, x: number, y: number, z: number, long: number, wide: number, turn: number) {
  const part = r.m.part(() => {
      const m = r.m;
      m.box(long / 2, -0.34, 0, long - 0.1, 0.2, wide, { ...cast, tint: 0x583844 });
      m.clip(long / 2, -0.14, 0, long - 0.1, 0.14, wide, 'wood');
      k.packing(m, 0.05, long - 0.05, 0, 0, wide);
      for (const s of [-1, 1]) m.box(long / 2, 0.021, s * 0.19, long - 0.09, 0.024, 0.058, k.bone);
      const band: Coat = { tex: 'blackoak', tint: 0x984333, glow: 0.63, cell: 10, solid: false };
      const pin: Coat = { tex: 'bellmetal', tint: 0xc9ab8f, glow: 0.76, cell: 10, solid: false };
      for (const side of [-1, 1]) {
        m.box(long / 2, -0.45, side * 2.33, long - 0.15, 0.56, 0.38, band);
        for (const x of [0.45, 2.5, 4.7, 6.9, 8.9]) {
          const foot = x - 0.36;
          m.bar([foot, 0.01, side * 0.59], [x + 0.18, 0.01, side * 2.27], 0.085, pin, 5);
          m.bar([x + 0.18, 0.09, side * 2.29], [x + 0.18, 0.15, side * 2.29], 0.114, pin, 6);
          m.bar([foot, -0.42, 0], [x + 0.27, -0.42, side * 2.21], 0.13, band, 4);
        }
      }
      for (const s of [-1, 1]) r.m.box(long / 2, -0.62, s * (wide / 2 - 0.5), long - 0.5, 0.28, 0.4, cast);
      r.m.box(long - 0.2, 0, 0, 0.14, 0.1, wide - 0.4, { tex: 'plain', tint: 0xc6aa89, solid: false, cell: 99, glow: 0.4 });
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
    cloth = { ...k.cloth, tint: silks[i], glow: 0.48, cell: 4 },
    part = r.m.part(() => {
      r.m.box(0, -0.24, 0, 3.2, 0.24, 3.4, cloth);
      // On the steep return the two lips make a shallow stair.
      for (const s of [-1, 1]) {
        const rise = i >= 4 ? -s * 0.39 : 0;
        r.m.box(0, rise - 0.49, 1.98 * s, 3.16, 0.49, 0.59, cloth);
        r.m.box(0, rise - 0.08, 2.264 * s, 3.18, 0.14, 0.15, k.bone);
      }
      // The handle meets a turned boss beside the tread. A fork beside
      // the two hems carries the load without adding a lip to the jump.
      if (i) {
        const bronze: Coat = { tex: 'bellmetal', tint: 0xf1bc74, glow: 0.57, solid: false },
          yoke: Coat = { ...cast, tint: 0x603944, glow: 0.43, solid: false };
        r.m.bar([-1.97, -0.32, 0], [1.97, -0.32, 0], 0.23, yoke, 9);
        for (const s of [-1, 1]) {
          r.m.bar([s * 1.68, -0.32, 0], [s * 2.04, -0.32, 0], 0.41, bronze, 10);
          r.m.bar([s * 1.9, -0.32, 0], [s * 2.12, -0.32, 0], 0.24, yoke, 8);
          r.m.bar([s * 1.84, -0.32, 0], [s * 1.84, 0.12, 1.46], 0.115, yoke, 7);
          r.m.bar([s * 1.84, 0.12, 1.46], [s * 1.43, -0.11, 1.47], 0.13, bronze, 7);
          r.m.bar([s * 1.84, -0.32, 0], [s * 1.58, -0.26, -1.58], 0.105, yoke, 7);
          r.m.box(s * 1.18, 0.008, 0, 0.065, 0.012, 3.36, bronze, 'b');
        }
      }
      // At the head of the hoops the tread hides its own handle.
      // Split it at the hub and take both arms round the near corners.
      if (!i) {
        const brass = { tex: 'bellmetal', tint: 0xffc587, glow: 0.69, solid: false as const };
        r.m.bar([0, -0.21, 0], [0, -0.91, 0], 0.31, brass, 6);
        for (const s of [-1, 1]) {
          const grip = { ...brass, tint: 0x663356, glow: 0.48 };
          r.m.bar([0, -0.81, 0], [2.16 * s, 0.14, 1.52], 0.16, grip, 6);
          r.m.bar([2.16 * s, 0.14, 1.52], [2.16 * s, -0.28, -1.93], 0.16, grip, 6);
          r.m.bar([1.48 * s, -0.23, -1.93], [2.26 * s, -0.28, -1.93], 0.19, grip, 6);
          r.m.bar([2.15 * s, 0.13, 1.52], [2.32 * s, 0.13, 1.52], 0.24, brass, 7);
          r.m.bar([2.12 * s, -0.28, -1.93], [2.32 * s, -0.28, -1.93], 0.24, brass, 7);
        }
      }
      for (const s of [-1, 1]) r.m.box(s * 1.2, -0.42, 0, 0.3, 0.18, 3.2, cast);
    }, true),
    set = moving(r, part, x, y, z, at.yaw),
    handle = r.m.part(() => {
      r.m.bar([0, 0, 0], [0, 0, 1], 0.19, { tex: 'bellmetal', tint: 0xffd6ac, glow: 0.61, solid: false }, 6);
    }, false),
    forward = new T.Vector3(0, 0, 1), delta = new T.Vector3(),
    // The first handle pins into the outside elbow, clear of the leap.
    pin = (i ? new T.Vector3(Math.sign((hx - x) * Math.cos(at.yaw) - (hz - z) * Math.sin(at.yaw)) * 1.84, 0.12, 1.46) : new T.Vector3(-2.16, 0.14, 1.52)).applyAxisAngle(new T.Vector3(0, 1, 0), at.yaw),
    // Behind and under whoever holds it.
    away: [number, number, number] = [x + (hx - x) * 0.62, hy - 1.1, z + (hz - z) * 0.62 - 1.2];
  r.m.place(handle, hx, hy - 0.36, hz);
  let out = 0;
  b.on((_, dt, u) => {
    const v = (u + i * 0.5) % 1,
      want = v < (here() ? 0.62 : 0.4) ? 1 : 0;
    out += Math.max(-dt * 2.2, Math.min(dt * 2.6, want - out));
    const e = ease(out);
    set(away[0] + (x - away[0]) * e, away[1] + (y - away[1]) * e, away[2] + (z - away[2]) * e);
    delta.copy(part.node.position).add(pin).sub(handle.node.position);
    handle.node.scale.z = delta.length();
    handle.node.quaternion.setFromUnitVectors(forward, delta.normalize());
  });
}

/** The row he was sitting on goes on, west, to its end, a length at a time: nobody has to leave and come back for it. */
function onward(r: Room) {
  const at = r.marks('on').map((q) => local(r, q)),
    parts = at.map(([x, y, z], i) => {
      const part = r.m.part(() => {
        if (i === at.length - 1) r.m.at(-x, -y, -z, 0, () => porch(r.m, r, 're-6'));
        r.m.at(0, 0, 0, Math.PI / 2, () => k.web(r.m, 0, 0, 0, 3.2, 2.92, 0xb9a0a0, 0x753b61));
      }, true);
      return { set: moving(r, part, x, -60, z), node: part.node, x, y, z };
    });
  let t = r.flag('#finisher') ? 99 : -1.5;
  const lay = () => {
    parts.forEach((p, i) => {
      const u = t - i * 0.7;
      p.node.visible = u > 0;
      p.set(p.x, u > 0 ? p.y - 3 * (1 - ease(u / 0.6)) : -60, p.z);
    });
    const door = r.game.world?.doors.get('re-6');
    if (door) door.hidden = t < (parts.length - 1) * 0.7 + 0.6;
  };
  lay();
  // A neighbour can have made the room before the flag arrived.
  // Someone coming back over the last pick needs it underfoot now.
  r.onEnter(() => {
    if (t < 9 && r.flag('#finisher')) t = 99;
    lay();
  });
  r.every((dt) => {
    if (t > 9) return;
    if (!r.flag('#finisher')) {
      // It can wake when someone still in the Shed opens the knot.
      const door = r.game.world?.doors.get('re-6');
      if (door) door.hidden = true;
      return;
    }
    const was = t;
    t += dt;
    for (let i = 0; i < parts.length; i++) if (was < i * 0.7 + 0.5 && t >= i * 0.7 + 0.5) r.game.sound.play('heddle-string', r.p(parts[i].x, parts[i].y, parts[i].z), { gain: 0.6, pitch: 0.8 + i * 0.1 });
    lay();
  });
}

/** Give the wheel or high ring the first glance. As soon as
 * the player looks about, leave the camera entirely to them. */
function glance(r: Room, sill: V3, pitch: number | (() => number), yaw?: number) {
  let released = true;
  r.onEnter(() => { released = false; });
  r.onLeave(() => { released = true; });
  r.every((dt) => {
    if (released) return;
    const { input, rigging, player } = r.game;
    if (input.look.x || input.look.y || player.pos.distanceTo(sill) > 3.95) {
      released = true;
      return;
    }
    const k = 1 - Math.exp(-dt * 5);
    const aim = typeof pitch === 'number' ? pitch : pitch();
    rigging.pitch += (aim - rigging.pitch) * k;
    if (yaw !== undefined) {
      const angle = yaw - rigging.yaw;
      rigging.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * k;
    }
  });
}

const rooms: Lives = {
  async armfoot(r) {
    const b = stroke(r, 10, { loud: 0.7 }),
      [x, y, z] = local(r, r.mark('plate'));
    plate(r, b, x, y, z, 5.4, 4.6, 7);
    glance(r, r.p(13, 0, -1), 0.028, -1.18);
    const seat = r.p(-9, 6.4, -8.25);
    let hand = 0;
    r.every((dt) => {
      const { player, rigging, input } = r.game;
      if (input.look.x || input.look.y) hand = 1.35;
      else hand = Math.max(0, hand - dt);
      if (hand || !player.grounded || player.pos.distanceToSquared(seat) > 2.3 || Math.cos(rigging.yaw) > -0.5) return;
      const angle = 2.65 - rigging.yaw, k = 1 - Math.exp(-dt * 3);
      rigging.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * k;
      rigging.pitch += (0.995 - rigging.pitch) * k;
    });
    r.read('re-town', r.p(-9, 8, -8.6), { title: 'The Town', sort: 'ON THE OTHER SIDE OF THE BARS', text: 'Every window in Selvage is lit. Somebody has put a light in yours.' }, 1.6);
    r.read('re-pin', r.p(8.6, 13, 0.6), { title: 'The Elbow', sort: 'ONE PIN', text: 'It has been oiled every day for eleven years, for the sake of one step.' }, 2.4);
  },
  async dents(r) {
    const b = stroke(r, 8.4);
    shortWay(r);
    nextGap(r);
    glance(r, r.p(-7.71, 40, -13.72), -0.15, -0.89);
    glance(r, r.p(27, 0, -6), -0.395, -1.96);
    // One for each time the way goes through the comb. The mark's own turn says how wide.
    for (const q of r.marks('dent')) {
      const [x, y, z] = local(r, q);
      gate(r, b, z - 0.95, x - q.yaw / 2, x + q.yaw / 2, y + 0.6, 8.3);
      await r.breath();
    }
    r.read('re-tooth', r.p(-10, 41.4, -10), { title: 'One Tooth', sort: 'SIXTY METRES', text: 'There is a groove worn in it at the height of every thread that ever went by. Down here the grooves have grooves.' }, 1.4);
    await life(r);
  },
  async batten(r) {
    const b = stroke(r, 7.2);
    glance(r, r.p(-33, 0, -16.6), -0.27, 0.91);
    glance(r, r.p(-31.6, 28, 10.09), -0.043, 1.53);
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
    glance(r, r.p(33, 0, 0), -0.25, -1.94);
    glance(r, r.p(31.65, 18, 12.2), 0.06, -1.69);
    rings(r);
    r.marks('step').forEach((_, i) => step(r, b, i, () => !!helped[i]?.when(now(r.game))));
    await last.rowend(r);
    // Oakum is visible from the Batten before the player reaches
    // the hoops. Prepare the figures while the room is still hidden.
    const world = r.game.world;
    if (world && !blind) {
      // They enter the registry on its next update.
      const helpers = r.game.things.waiting.filter((e) => e.tags.has('npc'));
      await Promise.all(helpers.map((e) => world.compile(e.node)));
    }
  },
  async shed(r) {
    // Lifting the bar at the Berth end pays out the line by the bed.
    // The other end is within reach from the middle hooks either way.
    r.prop('ring', [-20.1, 20.4, -0.42], { size: 1.6, drop: 5.78 });
    let paid = false;
    const pay = () => {
      if (paid || !r.game.save.doors['re-7']) return;
      paid = true;
      r.prop('ring', [-18.55, 11.42, 9.4], { size: 1.6, drop: 14.76 });
    };
    pay();
    if (!paid) r.every(pay);
    glance(r, r.p(-22.4, 18, -1.72), 0.49, 2.59);
    glance(r, r.p(-5.7, 0, 17.5), -0.07);
    // No sound at all. The light goes along the threads instead, once a stroke.
    const b = stroke(r, 5.2, { loud: 0 }),
      lamp = r.m.lamp(0, 6, -20, 0xfff8e8, 15, 0);
    bed(r);
    b.on((_, __, u) => {
      lamp.at.copy(r.p(0, 6 - u * 3, -22 + u * 44));
      lamp.power = Math.sin(u * Math.PI) * 1.6;
    });
    r.read('re-shed', r.p(8, 1.4, 6), { title: 'Between the Threads', sort: 'ONE ROW WIDE', text: 'Half of them up, half of them down, and you in the middle, where the shuttle goes. Whatever is in here when it beats is in the cloth. A tailor has pinned up a note. "When he bows, mind the gleam on his waistcoat."' }, 2.4);
  },
  async fell(r) {
    // In a fresh room the knot behind the hero still lifts the
    // camera over itself. Once unpicked it leaves a clear sightline.
    const door = r.p(0, 22, -31.1);
    glance(r, door, () => r.game.save.doors['re-5'] ? 0.053 :
      0.053 - 0.46 * (1 - T.MathUtils.smoothstep(r.game.player.pos.z - door.z, 0, 2.2)), 0);
    onward(r);
    await last.fell(r);
  },
  async hook(r) {
    glance(r, r.p(13.8, 0, 0.3), 0.065, -1.03);
    valley(r);
    await last.hook(r);
  },
};
export default rooms;
