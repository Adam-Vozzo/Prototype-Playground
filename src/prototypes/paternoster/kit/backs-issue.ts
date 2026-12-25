/** Standard-issue back kit: soup comes sooner, or there's more of it. */
import { Spring } from '../core/math';
import type { ItemDef } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { C, harness, Lag, leaf, part, rod, rods, root } from './worn';

const fieldphone: ItemDef = {
  id: 'fieldphone', slot: 'back', name: 'Field telephone', grade: 'issue', blurb: 'It only rings when you eat.',
  back: { cd: 20 },
  model: (stage) => {
    const s = harness(new Shape());
    s.box(0.62, 0.66, 0.34, { at: [0, -0.02, -0.22], color: 0x7d7748, top: C.khaki, tile: 'canvas' });
    // the flap, buckled
    s.box(0.66, 0.26, 0.38, { at: [0, 0.24, -0.23], color: 0x9b9460, tile: 'canvas' });
    for (const x of [-0.17, 0.17]) s.box(0.08, 0.34, 0.03, { at: [x, 0.12, -0.43], color: C.walnut, tile: 'leather' });
    // cradle
    for (const x of [-0.16, 0.16]) s.box(0.06, 0.14, 0.16, { at: [x, 0.42, -0.23], color: C.dark, tile: 'plain' });
    const g = root(stage, s);
    const h = new Shape().box(0.56, 0.09, 0.1, { at: [0, 0.05, 0], color: C.dark, tile: 'plain' });
    for (const x of [-0.27, 0.27]) h.cyl(0.11, 0.08, 0.13, { at: [x, -0.02, 0], color: C.dark, tile: 'plain', sides: 6 });
    const hand = part(stage, g, h, [0, 0.5, -0.23]);
    const c = new Shape().cyl(0.05, 0.05, 0.1, { at: [-0.03, 0, 0], rot: [0, 0, Math.PI / 2], color: C.steel, tile: 'steel', sides: 5 });
    rods(c, [[-0.09, 0, 0], [-0.09, 0.2, 0], [-0.24, 0.2, 0]], 0.035, C.bracket, { tile: 'plain' });
    const crank = part(stage, g, c, [-0.32, 0.02, -0.22]);
    const w = new Shape();
    rods(w, [[0, 0, 0], [0.04, 0.55, -0.02], [0.14, 1.05, -0.08], [0.32, 1.5, -0.2]], 0.032, 0x8d9691);
    w.ball(0.09, { at: [0.32, 1.5, -0.2], color: C.red, tile: 'plain', seg: 5 });
    const whip = part(stage, g, w, [0.24, 0.32, -0.3]);
    const lag = new Lag(whip, -1, 60, 2, 0.8);
    const jig = new Spring(0, 300, 7);
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        crank.rotation.x += (m.speed * 0.8 + m.soup * 22) * dt;
        const y = jig.step(m.soup > 0 ? Math.abs(Math.sin(m.t * 38)) * 0.14 : 0, dt);
        hand.position.y = 0.5 + Math.abs(y);
        hand.rotation.z = y * 1.6;
      },
    };
  },
};

const carpet: ItemDef = {
  id: 'carpet', slot: 'back', name: 'Rolled carpet', grade: 'issue', blurb: 'Runner, stairwell C, floors 9 to 14. They will not miss it.',
  back: { heal: 0.66 },
  model: (stage) => {
    const s = harness(new Shape());
    const roll = new Shape();
    roll.cyl(0.24, 0.24, 1.9, { color: 0xffffff, tile: 'carpet', sides: 9, uv: 1.4 });
    for (const y of [-0.96, 0.96]) {
      roll.cyl(0.19, 0.19, 0.03, { at: [0, y, 0], color: 0xd0b98a, tile: 'canvas', sides: 9 });
      roll.cyl(0.1, 0.1, 0.05, { at: [0, y, 0], color: 0x7a2e2a, tile: 'plain', sides: 6 });
    }
    for (const y of [-0.34, 0.34]) roll.cyl(0.265, 0.265, 0.1, { at: [0, y, 0], color: C.bracket, tile: 'plain', sides: 9, open: true });
    s.add(roll, { at: [0.04, 0.2, -0.3], rot: [-0.12, 0, -0.62] });
    const g = root(stage, s);
    // the end that will not stay rolled
    const f = new Shape();
    leaf(f, [-0.34, -0.5, 0], [0.34, -0.5, 0], [0.34, 0, 0], [-0.34, 0, 0], { color: 0xffffff, tile: 'carpet', uv: 1.4 });
    for (let i = 0; i < 6; i++) leaf(f, [-0.3 + i * 0.12, -0.64, 0], [-0.25 + i * 0.12, -0.64, 0], [-0.23 + i * 0.12, -0.5, 0], [-0.33 + i * 0.12, -0.5, 0], { color: 0xd0b98a, tile: 'plain' });
    const flap = part(stage, g, f, [0.02, 0.05, -0.54], [0, 0, -0.62]);
    const lag = new Lag(flap, 1, 40, 3);
    return { object: g, update: (dt, m) => lag.step(dt, m) };
  },
};

const mattress: ItemDef = {
  id: 'mattress', slot: 'back', name: 'Hostel mattress', grade: 'issue', blurb: 'Sleep is not permitted on duty. Leaning is a grey area.',
  mods: { hp: 0.08 },
  back: { heal: 0.62 },
  model: (stage) => {
    const slab = (w: number, h: number, low: boolean) => {
      const s = new Shape();
      // ticking: seven stripes, front and back
      for (let i = 0; i < 5; i++) s.box(w / 5, h, 0.24, { at: [(i - 2) * (w / 5), h / 2, 0], color: i % 2 ? 0x5f7ea0 : 0xcac2aa, tile: 'quilt', uv: 2 });
      if (low) s.box(w + 0.05, 0.1, 0.29, { at: [0, h * 0.55, 0], color: C.bracket, tile: 'plain' });
      return s;
    };
    const g = root(stage, harness(new Shape(), false));
    const a = part(stage, g, slab(1, 0.78, true), [0, -0.44, -0.2], [-0.05, 0, 0]);
    const b = part(stage, a, slab(0.98, 0.62, false), [0, 0.74, 0], [-0.1, 0, 0.04]);
    const c = part(stage, b, slab(0.95, 0.4, false), [0, 0.58, 0], [0.75, 0, 0.05]);
    // sprung
    const sp = new Shape();
    rods(sp, [[0, 0, 0], [0.09, 0.08, 0.05], [-0.07, 0.14, 0], [0.07, 0.21, -0.04], [-0.02, 0.28, 0.02]], 0.028, C.steel);
    const coil = part(stage, c, sp, [0.28, 0.38, 0]);
    const l1 = new Lag(b, -1, 70, 4, 0.5);
    const l2 = new Lag(c, -1, 45, 3, 0.7);
    const l3 = new Lag(coil, -1, 160, 2, 0.8);
    return { object: g, update: (dt, m) => (l1.step(dt, m), l2.step(dt, m), l3.step(dt, m)) };
  },
};

const laundry: ItemDef = {
  id: 'laundry', slot: 'back', name: 'Courtyard laundry', grade: 'issue', blurb: 'Nobody has claimed the vest. Nobody will.',
  mods: { speed: 0.04 },
  back: { cd: 19 },
  model: (stage) => {
    const s = harness(new Shape());
    s.box(0.5, 0.2, 0.16, { at: [0, -0.1, -0.12], color: C.iron, tile: 'steel' });
    const tip = (x: number): V3 => [0.95 * x, 1.12, -0.42];
    for (const x of [-1, 1]) {
      rod(s, [0.16 * x, -0.12, -0.14], tip(x), 0.045, 0xb08a5a, { tile: 'plank', sides: 4 });
      rod(s, [0.95 * x - 0.02, 1.08, -0.64], [0.95 * x + 0.02, 1.08, -0.18], 0.04, C.bracket, { tile: 'plain', sides: 4 });
    }
    // the line sags
    const line: V3[] = [tip(-1), [-0.45, 0.94, -0.42], [0, 0.88, -0.42], [0.45, 0.94, -0.42], tip(1)];
    rods(s, line, 0.02, 0x3a3634, { tile: 'plain' });
    const g = root(stage, s);
    const sheet = new Shape();
    leaf(sheet, [-0.27, -0.62, 0], [0.27, -0.66, 0], [0.28, 0.02, 0], [-0.28, 0, 0], { color: 0xc9c2ae, tile: 'curtain' });
    const vest = new Shape();
    vest.box(0.28, 0.42, 0.06, { at: [0, -0.24, 0], color: 0x7fa6c4, tile: 'knit' }).box(0.52, 0.13, 0.05, { at: [0, -0.1, 0], color: 0x7fa6c4, tile: 'knit' });
    const johns = new Shape();
    johns.box(0.3, 0.16, 0.06, { at: [0, -0.08, 0], color: C.red, tile: 'knit' });
    for (const x of [-0.09, 0.09]) johns.box(0.12, 0.56, 0.06, { at: [x * 1.15, -0.4, 0], rot: [0, 0, x * 0.8], color: C.red, tile: 'knit' });
    const sock = new Shape().box(0.11, 0.26, 0.05, { at: [0, -0.13, 0], color: C.bracket, tile: 'knit' }).box(0.2, 0.09, 0.05, { at: [0.05, -0.28, 0], color: C.bracket, tile: 'knit' });
    const hung = [part(stage, g, johns, [-0.55, 0.96, -0.42]), part(stage, g, sheet, [-0.06, 0.88, -0.42]), part(stage, g, vest, [0.44, 0.94, -0.42]), part(stage, g, sock, [0.76, 1.03, -0.42])];
    const lags = hung.map((n, i) => new Lag(n, 1, 34 + i * 7, 2.4, 1.2));
    return { object: g, update: (dt, m) => { for (const l of lags) l.step(dt, m); } };
  },
};

const dustbin: ItemDef = {
  id: 'dustbin', slot: 'back', name: 'Household dustbin', grade: 'issue', blurb: 'Collection was due in March. You are the collection.',
  mods: { luck: 0.12 },
  model: (stage) => {
    const s = harness(new Shape());
    const b = new Shape();
    b.cyl(0.4, 0.33, 0.88, { color: 0x7e8885, top: 0x9aa4a0, tile: 'corrugated', sides: 10, uv: 3 });
    for (const y of [-0.42, 0.4]) b.cyl(0.43, 0.43, 0.06, { at: [0, y, 0], scale: y < 0 ? [0.84, 1, 0.84] : 1, color: C.pale, tile: 'steel', sides: 10, open: true });
    for (const x of [-1, 1]) rods(b, [[0.37 * x, 0.24, -0.1], [0.52 * x, 0.2, -0.1], [0.52 * x, 0.2, 0.1], [0.37 * x, 0.24, 0.1]], 0.035, C.iron);
    // what's in it
    b.box(0.3, 0.3, 0.16, { at: [-0.12, 0.5, -0.1], rot: [0.2, 0.4, 0.4], color: 0xc7bfa4, tile: 'notice' });
    b.cyl(0.03, 0.07, 0.34, { at: [0.17, 0.56, 0.02], rot: [0, 0, -0.4], color: 0x5a8a62, tile: 'glass', sides: 5 });
    s.add(b, { at: [0, 0.12, -0.46], rot: [-0.1, 0, 0.06] });
    s.box(0.5, 0.1, 0.14, { at: [0, -0.18, -0.08], color: C.bracket, tile: 'plain' });
    const g = root(stage, s);
    const l = new Shape().cone(0.46, 0.15, { at: [0, 0.07, -0.42], color: 0x98a29e, tile: 'steel', sides: 10 });
    l.cyl(0.46, 0.46, 0.06, { at: [0, 0, -0.42], color: C.pale, tile: 'steel', sides: 10, open: true });
    rods(l, [[-0.11, 0.1, -0.42], [-0.11, 0.22, -0.42], [0.11, 0.22, -0.42], [0.11, 0.1, -0.42]], 0.032, C.iron);
    const lid = part(stage, g, l, [0, 0.58, -0.06], [0.42, 0, 0.08]);
    const flap = new Spring(0.42, 90, 5);
    let was = 0;
    return {
      object: g,
      update: (dt, m) => {
        const go = Math.min(1, m.speed / 5);
        if (Math.max(m.hit, m.dodge, m.soup) > was + 0.4) flap.kick(9);
        was = Math.max(m.hit, m.dodge, m.soup);
        lid.rotation.x = Math.max(0.05, flap.step(0.3 + go * Math.abs(Math.sin(m.t * 6)) * 0.45, dt));
      },
    };
  },
};

const bicycle: ItemDef = {
  id: 'bicycle', slot: 'back', name: 'Postal bicycle', grade: 'issue', from: 2, blurb: 'Not to be ridden indoors. Nobody said anything about worn.',
  mods: { speed: 0.07 },
  back: { cd: 21 },
  model: (stage) => {
    const g = root(stage, harness(new Shape()).box(0.3, 0.2, 0.2, { at: [0, 0.1, -0.1], color: C.bracket, tile: 'plain' }));
    // carried broadside, front wheel up
    const F = 0xa8383a;
    const s = new Shape();
    const rear: V3 = [-0.52, 0, 0];
    const front: V3 = [0.56, 0, 0];
    const crank: V3 = [-0.08, -0.04, 0];
    const seat: V3 = [-0.24, 0.5, 0];
    const head: V3 = [0.36, 0.5, 0];
    for (const [a, b] of [[crank, seat], [crank, head], [seat, head], [rear, crank], [rear, seat], [head, front]] as const) rod(s, a, b, 0.045, F, { tile: 'enamel', sides: 4 });
    rods(s, [head, [0.33, 0.68, 0], [0.33, 0.7, -0.24], [0.2, 0.7, -0.26]], 0.036, C.pale, { tile: 'chrome' });
    s.box(0.3, 0.08, 0.17, { at: [-0.27, 0.58, 0], color: C.walnut, tile: 'leather', taper: [0.8, 0.6] });
    s.cyl(0.12, 0.12, 0.05, { at: crank, rot: [Math.PI / 2, 0, 0], color: C.iron, tile: 'steel', sides: 5 });
    // the bag, not empty
    s.box(0.36, 0.3, 0.26, { at: [-0.62, 0.52, 0], color: 0x9a8a58, top: 0xb4a46c, tile: 'canvas' }).box(0.16, 0.2, 0.03, { at: [-0.6, 0.7, 0.03], rot: [0.2, 0, 0.3], color: 0xd8d0b8, tile: 'paper' });
    const bike = part(stage, g, s, [0, 0.12, -0.32], [0.08, 0, 0.42]);
    const wheel = (at: V3) => {
      const w = new Shape().torus(0.36, 0.045, { color: C.dark, tile: 'plain', seg: 9, sides: 3 });
      for (let i = 0; i < 3; i++) rod(w, [Math.sin(i * 1.05) * 0.35, Math.cos(i * 1.05) * 0.35, 0], [-Math.sin(i * 1.05) * 0.35, -Math.cos(i * 1.05) * 0.35, 0], 0.022, C.pale, { tile: 'plain' });
      return part(stage, bike, w, at);
    };
    const w1 = wheel(rear);
    const w2 = wheel(front);
    const lag = new Lag(bike, -1, 120, 6, 0.25);
    let v = 0;
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        v += (m.speed * 2.2 + m.dodge * 10 - v) * Math.min(1, dt * (m.speed * 2.2 > v ? 4 : 0.8));
        w1.rotation.z -= v * dt;
        w2.rotation.z -= v * dt * 1.1;
      },
    };
  },
};

export const ISSUE_BACKS: ItemDef[] = [fieldphone, carpet, mattress, laundry, dustbin, bicycle];
