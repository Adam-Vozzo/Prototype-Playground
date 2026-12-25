/** Standard-issue headgear: things from the building with a yellow clamp on. */
import type { ItemDef } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { C, clampRing, Lag, leaf, lining, part, rod, rods, root, Steam } from './worn';
import { Spring } from '../core/math';

const stewpot: ItemDef = {
  id: 'stewpot', slot: 'head', name: 'Stew pot', grade: 'issue', blurb: 'Still warm. Do not ask.',
  mods: { guard: 0.06 },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.cyl(0.42, 0.37, 0.34, { at: [0, 0.18, 0], color: C.enamel, tile: 'enamel', sides: 9, open: true });
    s.cyl(0.45, 0.45, 0.06, { at: [0, 0.34, 0], color: C.navy, tile: 'enamel', sides: 9, open: true });
    for (const x of [-1, 1]) s.torus(0.13, 0.04, { at: [0.42 * x, 0.22, 0], rot: [Math.PI / 2, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2], color: C.navy, tile: 'enamel', seg: 4, sides: 3, arc: Math.PI });
    const g = root(stage, s);
    const lid = part(stage, g, new Shape().lathe([[0.46, 0], [0.3, 0.08], [0, 0.12]], { color: 0xb9b196, top: C.enamel, tile: 'enamel', sides: 9 }).box(0.16, 0.1, 0.08, { at: [0, 0.16, 0], color: C.navy, tile: 'enamel' }), [0, 0.36, 0]);
    const ladle = part(stage, g, rod(new Shape(), [0, 0, 0], [0.12, 0.5, 0], 0.035, C.steel).box(0.14, 0.07, 0.06, { at: [0.17, 0.5, 0], color: C.steel, tile: 'steel' }), [0.3, 0.34, -0.12]);
    const sway = new Lag(ladle, -1, 80, 6);
    const hop = new Spring(0, 260, 9);
    const steam = new Steam(stage, g, [-0.25, 0.42, 0.1], 2, 0.1);
    let foot = 1;
    return {
      object: g,
      update: (dt, m) => {
        const f = Math.sign(Math.sin(m.t * 12));
        if (m.speed > 1 && f > foot) hop.kick(1.1);
        foot = f;
        if (m.hit > 0.9 || m.dodge > 0.9) hop.kick(1.2);
        const y = Math.max(0, hop.step(0, dt));
        lid.position.y = 0.36 + y;
        lid.rotation.z = y * 2.4;
        sway.step(dt, m);
        steam.step(dt, m.soup);
      },
    };
  },
};

const furhat: ItemDef = {
  id: 'furhat', slot: 'head', name: 'Winter hat, large', grade: 'issue', blurb: 'The flaps are regulation length. The regulation was a typing error.',
  mods: { hp: 0.08 },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.lathe([[0.36, -0.02], [0.45, 0.1], [0.43, 0.32], [0.25, 0.42], [0, 0.43]], { color: 0x7a604a, tile: 'fur', sides: 9 });
    // the turned-up front, in fleece
    s.box(0.5, 0.28, 0.12, { at: [0, 0.17, 0.4], rot: [-0.18, 0, 0], color: 0xd9c8a0, tile: 'fur', taper: 0.85 });
    const g = root(stage, s);
    const flap = (x: number) => {
      const f = new Shape();
      f.box(0.13, 0.72, 0.36, { at: [0, -0.34, 0], color: 0x6b523e, top: 0x7a604a, tile: 'fur', taper: [1, 0.7] });
      f.box(0.05, 0.56, 0.26, { at: [-0.075 * x, -0.36, 0], color: 0xd9c8a0, tile: 'fur' });
      rod(f, [0, -0.68, 0], [0.02 * x, -0.95, 0], 0.03, C.bracket, { tile: 'plain' });
      return part(stage, g, f, [0.42 * x, 0.26, 0], [0, 0, 0.62 * x]);
    };
    const l = flap(1);
    const r = flap(-1);
    const sl = new Lag(l, 1, 55, 4);
    const sr = new Lag(r, 1, 48, 4);
    const lift = new Spring(0, 60, 5);
    return {
      object: g,
      update: (dt, m) => {
        sl.step(dt, m);
        sr.step(dt, m);
        const go = Math.min(1, m.speed / 5);
        const up = lift.step(go * (0.45 + Math.sin(m.t * 12) * 0.3) + m.dodge * 0.9, dt);
        l.rotation.z += up;
        r.rotation.z -= up;
      },
    };
  },
};

const lampshade: ItemDef = {
  id: 'lampshade', slot: 'head', name: 'Lounge lampshade', grade: 'issue', blurb: 'For use with a lamp. You qualify.',
  mods: { lamp: 0.15, deviceDmg: 0.06 },
  model: (stage) => {
    const g = root(stage, clampRing(new Shape()).cyl(0.05, 0.05, 0.36, { at: [0, 0.18, 0], color: C.brass, tile: 'steel', sides: 5 }));
    const s = new Shape();
    const wall = new Shape();
    const N = 10;
    // a drum shade with alternating panels
    for (let i = 0; i < N; i++) {
      const p = (k: number, r: number, y: number): V3 => [Math.sin((k / N) * Math.PI * 2) * r, y, Math.cos((k / N) * Math.PI * 2) * r];
      wall.quad(p(i, 0.62, -0.52), p(i + 1, 0.62, -0.52), p(i + 1, 0.26, 0), p(i, 0.26, 0), { color: i % 2 ? 0xe58a90 : 0xf0b9a4, tile: 'canvas', glow: 0.4 });
      // tassels
      s.quad(p(i + 0.15, 0.63, -0.52), p(i + 0.5, 0.64, -0.7), p(i + 0.85, 0.63, -0.52), p(i + 0.5, 0.63, -0.5), { color: C.bracket, tile: 'plain' });
    }
    s.add(wall);
    lining(s, wall);
    s.cyl(0.25, 0.25, 0.02, { at: [0, -0.04, 0], color: C.lamp, tile: 'plain', glow: 1, sides: 8 });
    s.ball(0.07, { at: [0, 0.07, 0], color: C.brass, tile: 'steel', seg: 5 });
    const shade = part(stage, g, s, [0, 0.36, 0], [0.05, 0, 0.13]);
    const lag = new Lag(shade, -1, 90, 5, 0.5);
    return { object: g, update: (dt, m) => (lag.step(dt, m), (shade.rotation.y += m.speed * dt * 0.12)) };
  },
};

const bench: ItemDef = {
  id: 'bench', slot: 'head', name: 'Courtyard bench', grade: 'issue', blurb: 'Seats three. Has never been asked to stand before.',
  mods: { deviceCd: 0.08, push: 0.05 },
  model: (stage) => {
    const s = clampRing(new Shape());
    const G = 0x5f8064;
    for (let i = 0; i < 3; i++) s.box(1.5, 0.05, 0.13, { at: [0, 0.32, 0.22 - i * 0.17], color: i % 2 ? G : 0x6f9272, tile: 'plank' });
    for (let i = 0; i < 2; i++) s.box(1.5, 0.15, 0.05, { at: [0, 0.5 + i * 0.2, -0.27 - i * 0.07], rot: [-0.3, 0, 0], color: i ? 0x6f9272 : G, tile: 'plank' });
    // cast ends, with an arm that curls over
    for (const x of [-0.58, 0.58]) {
      rods(s, [[x, 0.02, 0.32], [x, 0.3, 0.26], [x, 0.3, -0.22], [x, 0.82, -0.4]], 0.05, C.iron, { tile: 'plain', sides: 4 });
      rod(s, [x, 0.3, -0.2], [x, 0.02, -0.38], 0.05, C.iron, { tile: 'plain', sides: 4 });
      rods(s, [[x, 0.52, -0.28], [x, 0.56, 0.24], [x, 0.44, 0.34], [x, 0.36, 0.26]], 0.04, C.iron, { tile: 'plain' });
    }
    s.box(0.24, 0.24, 0.3, { at: [0, 0.16, 0], color: C.bracket, tile: 'plain' });
    const g = root(stage, s);
    // yesterday's paper
    const n = new Shape();
    leaf(n, [0.02, 0.02, 0.16], [0.36, 0.05, 0.16], [0.36, 0.05, -0.12], [0.02, 0.02, -0.12], { color: 0xd8d0b8, tile: 'notice', uv: 0 });
    const page = part(stage, g, n, [0.12, 0.35, 0.02], [0, 0.3, 0]);
    const lift = new Spring(0, 60, 5);
    const lag = new Lag(g.children[0], -1, 140, 5, 0.22);
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        page.rotation.z = Math.max(0, lift.step(Math.min(1, m.speed / 5) * (0.5 + Math.sin(m.t * 17) * 0.35), dt));
      },
    };
  },
};

const mophead: ItemDef = {
  id: 'mophead', slot: 'head', name: 'Mop head, adult', grade: 'issue', blurb: 'Stairs are cleaned Tuesdays. It is always Tuesday somewhere below.',
  mods: { dodgeCd: 0.08 },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.cyl(0.12, 0.2, 0.16, { at: [0, 0.1, 0], color: C.red, tile: 'enamel', sides: 6 });
    const g = root(stage, s);
    const pole = part(stage, g, rod(new Shape(), [0, 0, 0], [0, 1.12, 0], 0.045, 0xc79a62, { tile: 'plank', sides: 5 }).cyl(0.06, 0.06, 0.14, { at: [0, 1.14, 0], color: C.red, tile: 'plain', sides: 5 }), [0, 0.16, 0], [-0.22, 0, 0.1]);
    const N = 13;
    const wig = (half: number) => {
      const h = new Shape();
      for (let i = half; i < N; i += 2) {
        const a = (i / N) * Math.PI * 2;
        const w = 0.26;
        const p = (r: number, y: number, k: number): V3 => [Math.sin(a + k) * r, y, Math.cos(a + k) * r];
        // parted over the glass, long at the back
        const front = Math.cos(a);
        const len = front > 0.55 ? 0 : front > 0 ? -0.42 : -0.66;
        const color = i % 3 === 0 ? 0xa89f86 : i % 3 === 1 ? 0xd2cab2 : 0xbfb496;
        const top = (k: number): V3 => p(0.13, 0.2, k);
        if (!len) {
          leaf(h, p(0.26, 0.13, -w), p(0.26, 0.13, w), top(0.5), top(-0.5), { color, tile: 'knit' });
          continue;
        }
        leaf(h, p(0.45, 0.02, -w), p(0.45, 0.02, w), top(0.5), top(-0.5), { color, tile: 'knit' });
        leaf(h, p(0.58, len, -w * 0.5), p(0.58, len, w * 0.5), p(0.45, 0.02, w), p(0.45, 0.02, -w), { color, tile: 'knit' });
      }
      return part(stage, g, h);
    };
    const hair = [new Lag(wig(0), 1, 45, 4, 0.5), new Lag(wig(1), 1, 60, 4, 0.5)];
    const stick = new Lag(pole, -1, 110, 5, 0.5);
    return {
      object: g,
      update: (dt, m) => {
        stick.step(dt, m);
        for (const h of hair) h.step(dt, m);
      },
    };
  },
};

const coatstand: ItemDef = {
  id: 'coatstand', slot: 'head', name: 'Coat stand', grade: 'issue', blurb: 'Lobby property. Several people will want their pockets back.',
  mods: { luck: 0.1 },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.cyl(0.05, 0.08, 1.1, { at: [0, 0.55, 0], color: C.walnut, tile: 'plank', sides: 5 });
    s.ball(0.1, { at: [0, 1.17, 0], color: C.brass, tile: 'steel', seg: 5 });
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + 0.6;
      const p = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
      rods(s, [p(0.05, 0.74), p(0.3, 0.8), p(0.42, 0.98), p(0.34, 1.14)], 0.04, 0x7c4a30, { tile: 'plank' });
    }
    const g = root(stage, s);
    const at = (i: number, r: number, y: number): V3 => [Math.sin(i * (Math.PI / 2) + 0.6) * r, y, Math.cos(i * (Math.PI / 2) + 0.6) * r];
    // a coat on the back hook
    const coat = new Shape();
    coat.box(0.52, 0.74, 0.16, { at: [0, -0.4, 0], color: 0x5f7488, top: 0x7489a0, tile: 'canvas', taper: [0.55, 0.8] });
    coat.box(0.14, 0.52, 0.12, { at: [0.28, -0.34, 0], rot: [0, 0, 0.32], color: 0x52667a, tile: 'canvas' });
    coat.box(0.14, 0.52, 0.12, { at: [-0.28, -0.34, 0], rot: [0, 0, -0.32], color: 0x52667a, tile: 'canvas' });
    const c = part(stage, g, coat, at(2, 0.42, 0.98), [0, 0.6, 0]);
    // a brolly and a scarf
    const brolly = new Shape().cone(0.1, 0.62, { at: [0, -0.52, 0], rot: [Math.PI, 0, 0], color: C.dark, tile: 'canvas', sides: 5 });
    rods(brolly, [[0, -0.24, 0], [0, -0.02, 0], [0.09, 0.05, 0], [0.14, -0.05, 0]], 0.032, C.bracket, { tile: 'plain' });
    const b = part(stage, g, brolly, at(1, 0.44, 0.96));
    const scarf = new Shape();
    leaf(scarf, [-0.08, -0.62, 0.05], [0.08, -0.62, 0.05], [0.07, 0.03, 0.02], [-0.07, 0.03, 0.02], { color: C.red, tile: 'knit' });
    leaf(scarf, [-0.08, -0.42, -0.07], [0.08, -0.42, -0.07], [0.07, 0.03, -0.02], [-0.07, 0.03, -0.02], { color: 0xc9584c, tile: 'knit' });
    const w = part(stage, g, scarf, at(3, 0.42, 0.98), [0, -0.9, 0]);
    const lags = [new Lag(c, 1, 40, 4), new Lag(b, 1, 70, 3), new Lag(w, 1, 50, 3)];
    return { object: g, update: (dt, m) => { for (const l of lags) l.step(dt, m); } };
  },
};

const windcups: ItemDef = {
  id: 'windcups', slot: 'head', name: 'Wind gauge', grade: 'issue', from: 2, blurb: 'Forecast: you, approaching from the south at speed.',
  mods: { speed: 0.06 },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.cyl(0.05, 0.09, 0.62, { at: [0, 0.31, 0], color: C.pale, tile: 'enamel', sides: 6 });
    s.cyl(0.1, 0.1, 0.1, { at: [0, 0.62, 0], color: C.bracket, tile: 'plain', sides: 6 });
    const g = root(stage, s);
    const top = new Shape();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const e: V3 = [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62];
      rod(top, [0, 0, 0], e, 0.035, C.iron);
      const cup = new Shape().lathe([[0.22, 0], [0.16, 0.14], [0, 0.2]], { color: i ? C.enamel : C.red, tile: 'enamel', sides: 6 });
      const both = lining(new Shape().add(cup), cup);
      // cups face the way they're chased
      top.add(both, { at: e, rot: [Math.PI / 2, a + Math.PI / 2, 0] });
    }
    const spin = part(stage, g, top, [0, 0.72, 0]);
    const arrow = new Shape();
    rod(arrow, [0, 0, -0.4], [0, 0, 0.34], 0.03, C.dark);
    leaf(arrow, [0, -0.02, -0.62], [0, -0.02, -0.3], [0, 0.26, -0.36], [0, 0.26, -0.66], { color: C.red, tile: 'plain' });
    arrow.cone(0.1, 0.22, { at: [0, 0, 0.42], rot: [Math.PI / 2, 0, 0], color: C.red, tile: 'plain', sides: 4 });
    const vane = part(stage, g, arrow, [0, 0.38, 0]);
    let v = 1.2;
    const turn = new Spring(0.5, 14, 2);
    return {
      object: g,
      update: (dt, m) => {
        v += (1.2 + m.speed * 3.4 + m.dodge * 14 - v) * Math.min(1, dt * 2.5);
        spin.rotation.y += v * dt;
        // the vane points into the wind you make
        vane.rotation.y = turn.step(m.speed > 1 ? Math.sin(m.t * 5) * 0.16 : 0.7 + Math.sin(m.t * 0.6) * 0.6, dt);
      },
    };
  },
};

const aerials: ItemDef = {
  id: 'aerialfarm', slot: 'head', name: 'Aerial farm', grade: 'issue', from: 3, blurb: 'Three channels, two of them the lift shaft.',
  mods: { gunDmg: 0.08, crit: 0.02 },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.cyl(0.045, 0.06, 1.05, { at: [0, 0.52, 0], color: C.pale, tile: 'steel', sides: 5 });
    const comb = (o: Shape, n: number, len: number, w0: number, w1: number, color: number) => {
      rod(o, [0, 0, -len * 0.4], [0, 0, len * 0.6], 0.045, color);
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        const w = w0 + (w1 - w0) * k;
        rod(o, [-w, 0, len * (k - 0.4)], [w, 0, len * (k - 0.4)], 0.042, i ? color : C.red);
      }
    };
    const g = root(stage, s);
    const big = new Shape();
    comb(big, 5, 1.2, 0.56, 0.24, 0xb9c0bc);
    const a = part(stage, g, big, [0, 1.02, 0], [-0.16, 0.35, 0]);
    const small = new Shape();
    comb(small, 4, 0.72, 0.34, 0.2, 0xa9b2ae);
    small.box(0.1, 0.12, 0.12, { at: [0, 0, -0.1], color: C.bracket, tile: 'plain' });
    const b = part(stage, g, small, [0, 0.58, 0], [0, -1.25, Math.PI / 2 - 0.25]);
    // the lead somebody forgot to clip down
    const c = new Shape();
    rods(c, [[0, 0, 0], [-0.3, -0.36, -0.12], [-0.16, -0.72, -0.26], [0, -1.02, -0.26]], 0.03, C.dark, { tile: 'rubber' });
    const lead = part(stage, g, c, [0, 1.02, -0.04]);
    const la = new Lag(a, -1, 130, 4, 0.4);
    const lb = new Lag(b, -1, 160, 4, 0.4);
    const lc = new Lag(lead, 0.4, 60, 3, 0.4);
    return { object: g, update: (dt, m) => (la.step(dt, m), lb.step(dt, m), lc.step(dt, m)) };
  },
};

export const ISSUE_HEADS: ItemDef[] = [stewpot, furhat, lampshade, bench, mophead, coatstand, windcups, aerials];
