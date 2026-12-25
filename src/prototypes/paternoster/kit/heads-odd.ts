/** Headgear off the books, and the four there's only one of. */
import * as THREE from 'three';
import { Spring, TAU } from '../core/math';
import type { Foe, ItemDef } from '../core/types';
import { extra } from './yard';
import { Shape, type V3 } from '../look/mesh';
import { C, clampRing, Cue, disc, Lag, leaf, lining, mine, part, per, puff, rod, rods, root, shift, stamp, Steam } from './worn';

// ───────────── off the books ─────────────

const boil = new Cue();
const divingbell: ItemDef = {
  id: 'divingbell', slot: 'head', name: 'Boiler-end diving bell', grade: 'offbook', blurb: 'Made in the plant room for a job in the basement. The job is still wet.',
  trait: {
    text: 'Every 10th hit with your tool or arm blows the valve: steam hits everything within 3 m for 2× tool damage and slows it.',
    hooks: (() => {
      const mem = per(() => ({ n: 0 }));
      return {
        hit: (g, h) => {
          if (!mine(h.via)) return;
          const m = mem(g);
          if (++m.n < 10) return;
          m.n = 0;
          boil.fire();
          g.after(0.16, () => {
            const { x, z } = g.hero;
            puff(g, 'steam', x, z, 1.6, 8, 0.8);
            g.fx.ring(x, z, 3, 0xdfe8e4);
            g.blast(x, z, 3, 'hero', g.base() * 2, { push: 6, status: 'damp', via: 'implant' });
            g.impact(0.4);
          });
        },
      };
    })(),
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    // half a boiler end, with the front cut out so the lamp can see
    const R = 0.47;
    const gap = 1.7;
    const shell = () => new THREE.SphereGeometry(R, 7, 4, Math.PI / 2 + gap / 2, TAU - gap, 0, Math.PI * 0.78);
    const dome = new Shape().geo(shell(), { at: [0, -0.06, -0.02], color: 0x476a5e, top: 0x7fa891, tile: 'enamel' });
    s.add(dome);
    lining(s, new Shape().geo(shell(), { at: [0, -0.06, -0.02], color: 0x5a4630, top: 0xc99448, tile: 'rust', glow: 0.3 }));
    // riveted band and the frame round the hole
    const p = (a: number, y: number, r: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r - 0.02];
    for (let i = 0; i < 6; i++) rod(s, p(gap / 2 + ((TAU - gap) * i) / 6, 0, R + 0.02), p(gap / 2 + ((TAU - gap) * (i + 1)) / 6, 0, R + 0.02), 0.05, C.brass);
    for (const x of [-1, 1]) rods(s, [p((gap / 2) * x, -0.32, 0.4), p((gap / 2) * x, -0.06, R), p((gap / 2) * x, 0.2, 0.41), p((gap / 2) * x, 0.38, 0.18)], 0.045, C.brass);
    // side ports
    for (const x of [-1, 1]) {
      s.cyl(0.17, 0.2, 0.14, { at: [0.45 * x, 0.02, -0.1], rot: [0, 0, (-Math.PI / 2) * x], color: C.brass, tile: 'steel', sides: 7, open: true });
      disc(s, 0.17, 0xffc070, { at: [0.51 * x, 0.02, -0.1], rot: [0, (Math.PI / 2) * x, 0], glow: 0.9 });
    }
    // the outlet that used to feed a building
    s.tube([[0, 0.34, -0.12], [0, 0.6, -0.16], [0, 0.72, -0.4], [0, 0.6, -0.62]], 0.12, { color: 0x476a5e, tile: 'pipe', sides: 5, steps: 4 });
    s.cyl(0.17, 0.17, 0.07, { at: [0, 0.44, -0.13], color: C.bracket, tile: 'plain', sides: 7, open: true });
    const g = root(stage, s);
    const wheel = part(stage, g, new Shape().torus(0.2, 0.035, { rot: [Math.PI / 2, 0, 0], color: C.red, tile: 'enamel', seg: 7, sides: 3 }).box(0.36, 0.05, 0.06, { color: C.red, tile: 'enamel' }), [0, 0.6, 0.12], [0.35, 0, 0]);
    const steam = new Steam(stage, g, [0, 0.6, -0.72], 3, 0.14);
    return {
      object: g,
      update: (dt, m) => {
        const hot = boil.fade(dt, 0.8);
        wheel.rotation.y += (hot * 18 + m.speed * 0.2) * dt;
        g.rotation.z = Math.sin(m.t * 45) * 0.05 * hot;
        g.position.y = Math.abs(Math.sin(m.t * 38)) * 0.05 * hot;
        steam.step(dt, Math.max(hot, m.soup, m.speed > 1 ? 0.25 : 0));
      },
    };
  },
};

const shout = new Cue();
const NOTICES = ['Residents are reminded.', 'No running on the stairs.', 'This is not a drill. It is a rota.', 'Will the owner please.'];
const tannoyhat: ItemDef = {
  id: 'tannoyhat', slot: 'head', name: 'Retired tannoy', grade: 'offbook', blurb: 'Read notices for thirty years. Cannot stop now.',
  trait: {
    text: 'Every 7 s it reads out a notice: every foe within 5 m stops to listen, dizzy for 1.2 s.',
    hooks: (() => {
      const mem = per(() => ({ t: 3, n: 0 }));
      return {
        tick: (g, dt) => {
          const m = mem(g);
          if ((m.t -= dt) > 0) return;
          const { x, z } = g.hero;
          if (!g.nearest(x, z, 4, (f) => f.awake && f.def.role !== 'boss')) return;
          m.t = 7;
          shout.fire();
          g.fx.ring(x, z, 5, 0xf2ba2e, 0.4);
          for (const f of g.foesIn(x, z, 5)) if (f.def.role !== 'boss') g.afflict(f, 'dizzy', 1.2);
          if (m.n++ % 4 === 0) g.say(NOTICES[(m.n >> 2) % NOTICES.length], 'Your hat');
        },
      };
    })(),
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    // U bracket
    rods(s, [[-0.3, 0.46, 0], [-0.3, 0.12, 0], [0.3, 0.12, 0], [0.3, 0.46, 0]], 0.045, C.bracket, { tile: 'plain', sides: 4 });
    const g = root(stage, s);
    const bell = new Shape().lathe([[0.13, -0.42], [0.15, -0.1], [0.27, 0.22], [0.52, 0.5]], { color: 0x8fa08c, top: 0xb9c4ae, tile: 'enamel', sides: 10 });
    const h = new Shape().add(bell);
    const inner = new Shape().lathe([[0.03, -0.1], [0.27, 0.22], [0.52, 0.5]], { color: 0x1c1a1c, top: 0x7a7660, tile: 'grime', sides: 10 });
    lining(h, inner);
    h.cone(0.15, 0.4, { at: [0, 0.18, 0], color: C.cream, tile: 'enamel', sides: 6 });
    h.cyl(0.22, 0.22, 0.26, { at: [0, -0.46, 0], color: C.iron, tile: 'steel', sides: 7 });
    h.cyl(0.56, 0.53, 0.1, { at: [0, 0.47, 0], color: C.red, tile: 'enamel', sides: 10, open: true });
    // modelled mouth-up; tipped to face forwards and a little up
    const cone = part(stage, g, new Shape().add(h, { rot: [Math.PI / 2, 0, 0] }), [0, 0.48, 0], [-0.42, 0, 0]);
    const lag = new Lag(cone, -1, 110, 6, 0.5);
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        const v = shout.fade(dt, 1);
        cone.scale.setScalar(1 + Math.abs(Math.sin(m.t * 30)) * 0.12 * v);
        cone.rotation.x -= v * 0.12;
        cone.rotation.y = Math.sin(m.t * 0.9) * 0.18;
      },
    };
  },
};

const douse = new Cue();
const shower: ItemDef = {
  id: 'shower', slot: 'head', name: 'Communal shower', grade: 'offbook', blurb: 'Hot water between four and four fifteen.',
  trait: {
    text: 'Get hurt and it comes on: foes within 3.5 m are soaked, shoved back and take 1.5× tool damage. Once every 5 s.',
    hooks: (() => {
      const mem = per(() => ({ t: 0 }));
      return {
        tick: (g, dt) => void (mem(g).t -= dt),
        hurt: (g) => {
          const m = mem(g);
          if (m.t > 0) return;
          m.t = 5;
          douse.fire();
          const { x, z } = g.hero;
          g.fx.ring(x, z, 3.5, 0x9cc8dc);
          puff(g, 'splash', x, z, 1.2, 8, 0.8);
          g.blast(x, z, 3.5, 'hero', g.base() * 1.5, { push: 11, status: 'damp', via: 'implant' });
        },
      };
    })(),
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    const R = 0.6;
    const Y = 0.34;
    // riser at the back, over the top, rose at the front
    rods(s, [[0, 0, -0.26], [0, 0.12, -R], [0, 0.86, -R], [0, 1.08, -0.4], [0, 1.1, -0.06], [0, 0.96, 0.1]], 0.045, C.steel, { sides: 4 });
    s.cyl(0.07, 0.25, 0.14, { at: [0, 0.88, 0.15], rot: [-0.5, 0, 0], color: C.pale, tile: 'enamel', sides: 8 });
    for (const x of [-0.1, 0.1]) s.box(0.1, 0.1, 0.12, { at: [x, 0.42, -R - 0.07], color: x < 0 ? C.red : C.blue, tile: 'enamel' });
    // rail
    const N = 12;
    const p = (k: number, y: number, r = R): V3 => [Math.sin((k / N) * TAU) * r, y, Math.cos((k / N) * TAU) * r];
    for (let i = 0; i < N; i++) rod(s, p(i, Y), p(i + 1, Y), 0.035, C.bracket, { tile: 'plain' });
    const g = root(stage, s);
    // the curtain, drawn round the back and sides in two halves
    const half = (dir: number) => {
      const c = new Shape();
      for (let i = 0; i < 4; i++) {
        const k0 = 6 + dir * i;
        const k1 = 6 + dir * (i + 1);
        const [a, b] = dir > 0 ? [k0, k1] : [k1, k0];
        const z0 = i % 2 ? 0.07 : -0.05;
        const color = i % 2 ? 0x9ac2cc : 0xd8b9a0;
        leaf(c, p(a, -0.74, R + 0.06 + z0), p(b, -0.74, R + 0.06 - z0), p(b, 0, R), p(a, 0, R), { color, tile: 'curtain' });
      }
      return part(stage, g, c, [0, Y, 0]);
    };
    const l = half(1);
    const r = half(-1);
    const ll = new Lag(l, 1, 40, 4, 0.35);
    const lr = new Lag(r, 1, 50, 4, 0.35);
    const drip = new Steam(stage, g, [0, 0.8, 0.2], 2, 0.06);
    return {
      object: g,
      update: (dt, m) => {
        const v = douse.fade(dt, 0.7);
        ll.step(dt, m);
        lr.step(dt, m);
        l.scale.set(1 + v * 0.35, 1 - v * 0.2, 1 + v * 0.35);
        r.scale.copy(l.scale);
        drip.step(dt, v);
      },
    };
  },
};

const ring = new Cue();
const alarm: ItemDef = {
  id: 'alarm', slot: 'head', name: 'Night shift alarm', grade: 'offbook', from: 2, blurb: 'Somebody has to be awake. The board has chosen you.',
  trait: {
    text: 'Goes off every 8 s: your next tool or arm hit also does 3× tool damage to everything within 2.5 m of it.',
    hooks: (() => {
      const mem = per(() => ({ t: 4, on: false }));
      return {
        tick: (g, dt) => {
          const m = mem(g);
          if (m.on || (m.t -= dt) > 0) return;
          m.on = true;
          ring.v = 1;
          g.fx.ring(g.hero.x, g.hero.z, 1.6, 0xf2ba2e, 0.3);
        },
        hit: (g, h) => {
          const m = mem(g);
          if (!m.on || !mine(h.via)) return;
          m.on = false;
          m.t = 8;
          const { x, z } = h.foe;
          g.after(0.04, () => {
            ring.v = 0;
            g.fx.ring(x, z, 2.5, 0xffe2a0, 0.3);
            puff(g, 'star', x, z, 0.8, 5, 0.7);
            g.blast(x, z, 2.5, 'hero', g.base() * 3, { push: 7, via: 'implant' });
            g.impact(0.5);
          });
        },
      };
    })(),
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    for (const x of [-1, 1]) rod(s, [0.12 * x, 0.02, 0], [0.36 * x, 0.3, 0], 0.07, C.brass, { r2: 0.04, sides: 4 });
    const g = root(stage, s);
    const b = new Shape();
    b.cyl(0.46, 0.46, 0.3, { rot: [Math.PI / 2, 0, 0], color: 0x9c3f4a, tile: 'enamel', sides: 11 });
    disc(b, 0.39, 0xe4d8b4, { at: [0, 0, 0.16], sides: 11, glow: 0.4 });
    for (let i = 0; i < 4; i++) b.box(0.05, 0.1, 0.02, { at: [Math.sin((i * TAU) / 4) * 0.31, Math.cos((i * TAU) / 4) * 0.31, 0.17], rot: [0, 0, (-i * TAU) / 4], color: C.dark, tile: 'plain' });
    rods(b, [[-0.13, 0.44, 0], [-0.12, 0.76, 0], [0.12, 0.76, 0], [0.13, 0.44, 0]], 0.03, C.brass);
    const body = part(stage, g, b, [0, 0.56, 0]);
    const bell = (x: number) => part(stage, body, new Shape().lathe([[0.21, 0], [0.17, 0.12], [0, 0.2]], { color: 0xa8762c, top: C.brass, tile: 'steel', sides: 7 }), [0.3 * x, 0.44, 0], [0, 0, -0.6 * x]);
    const bl = bell(1);
    const br = bell(-1);
    const hammer = part(stage, body, rod(new Shape(), [0, 0, 0], [0, 0.2, 0], 0.025, C.iron).box(0.1, 0.08, 0.08, { at: [0, 0.2, 0], color: C.bracket, tile: 'plain' }), [0, 0.42, 0]);
    const hand = part(stage, body, new Shape().box(0.045, 0.32, 0.02, { at: [0, 0.13, 0], color: C.dark, tile: 'plain' }), [0, 0, 0.185]);
    part(stage, body, new Shape().box(0.06, 0.22, 0.02, { at: [0, 0.09, 0], color: C.red, tile: 'plain' }), [0, 0, 0.175], [0, 0, -1.1]);
    const lag = new Lag(body, -1, 130, 6, 0.4);
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        const v = ring.v;
        const j = Math.sin(m.t * 62) * v;
        hammer.rotation.z = j * 0.7;
        bl.position.y = 0.44 + Math.max(0, j) * 0.04;
        br.position.y = 0.44 + Math.max(0, -j) * 0.04;
        body.rotation.z += j * 0.07;
        body.position.y = 0.56 + Math.abs(j) * 0.04;
        hand.rotation.z = -Math.floor(m.t * 2) * (TAU / 16);
      },
    };
  },
};

const suck = new Cue();
const cooker: ItemDef = {
  id: 'cookerhood', slot: 'head', name: 'Extractor hood', grade: 'offbook', from: 2, blurb: 'Removes smells, steam and, on setting three, colleagues.',
  trait: {
    text: 'Every 6 s it draws foes within 6 m up to 2.5 m closer and coats them in grease: they take 30% more damage for 3 s.',
    hooks: (() => {
      const mem = per(() => ({ t: 2 }));
      return {
        tick: (g, dt) => {
          const m = mem(g);
          if ((m.t -= dt) > 0) return;
          const { x, z } = g.hero;
          if (!g.nearest(x, z, 5.5, (f) => f.awake)) return;
          m.t = 6;
          suck.fire();
          g.fx.ring(x, z, 6, 0x9a9c84, 0.3);
          for (const f of g.foesIn(x, z, 6)) {
            const dx = x - f.x;
            const dz = z - f.z;
            const d = Math.hypot(dx, dz) || 1;
            shift(f, dx / d, dz / d, Math.max(0, Math.min(2.5, d - 1.3)));
            g.afflict(f, 'rusty', 3);
            g.fx.burst('smoke', f.x, f.y + 0.8, f.z, { dx: dx / d, dz: dz / d, power: 0.4, n: 4 });
          }
        },
      };
    })(),
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    // the canopy: a wide lip, then a pyramid up to the duct
    s.box(1.12, 0.13, 0.86, { at: [0, 0.08, 0], color: C.steel, tile: 'steel' });
    s.box(1.08, 0.44, 0.82, { at: [0, 0.36, 0], color: 0x98a29e, top: 0xc2cac6, tile: 'steel', taper: [0.3, 0.38] });
    s.box(1.14, 0.05, 0.88, { at: [0, 0.15, 0], color: C.bracket, tile: 'plain' });
    for (let i = 0; i < 3; i++) s.box(0.09, 0.07, 0.04, { at: [0.2 + i * 0.13, 0.08, 0.44], color: i ? C.dark : C.red, tile: 'plain', glow: i ? 0 : 0.6 });
    const g = root(stage, s);
    const d = new Shape();
    const path: V3[] = [[0, 0, 0], [0, 0.34, 0], [0, 0.52, -0.14], [0, 0.56, -0.42], [0, 0.5, -0.62]];
    d.tube(path, 0.17, { color: 0x8f9996, top: 0xb4bcb8, tile: 'corrugated', sides: 7, steps: 6, uv: 2 });
    d.cyl(0.2, 0.2, 0.07, { at: [0, 0.03, 0], color: C.bracket, tile: 'plain', sides: 7, open: true });
    const duct = part(stage, g, d, [0, 0.55, 0], [0, 0.5, 0]);
    const lag = new Lag(duct, -1, 80, 4, 0.5);
    const smoke = new Steam(stage, duct, [0, 0.5, -0.68], 2, 0.13);
    return {
      object: g,
      update: (dt, m) => {
        const v = suck.fade(dt, 0.6);
        lag.step(dt, m);
        duct.scale.set(1 + v * 0.35, 1 + Math.sin(m.t * 40) * 0.06 * v, 1 + v * 0.35);
        g.rotation.z = Math.sin(m.t * 50) * 0.03 * v;
        smoke.step(dt, v);
      },
    };
  },
};

const heard = new Cue();
const ears: ItemDef = {
  id: 'soundears', slot: 'head', name: 'Listening horns', grade: 'offbook', from: 3, blurb: 'For hearing trouble early. Mostly you hear pigeons.',
  trait: {
    text: 'Dodge while a foe within 4.5 m is winding up and you get the dodge straight back; that foe is dizzy for 1.5 s.',
    hooks: {
      dodge: (g) => {
        const h = g.hero;
        const f = g.nearest(h.x, h.z, 4.5, (q) => q.awake && q.tell > 0.05);
        if (!f) return;
        h.charges++;
        h.dodgeCd = 0;
        heard.fire();
        if (f.def.role !== 'boss') g.afflict(f, 'dizzy', 1.5);
        g.fx.ring(f.x, f.z, f.r + 0.7, 0xf2ba2e, 0.35);
        g.fx.burst('star', f.x, f.y + f.h + 0.2, f.z, { power: 0.4, n: 5 });
      },
    },
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.box(0.62, 0.1, 0.12, { at: [0, 0.08, 0], color: C.bracket, tile: 'plain' });
    // rubber tubes down to where ears would be
    for (const x of [-1, 1]) rods(s, [[0.3 * x, 0.12, -0.12], [0.42 * x, -0.1, -0.16], [0.24 * x, -0.2, -0.05]], 0.04, C.dark, { tile: 'rubber' });
    const g = root(stage, s);
    const horn = (x: number) => {
      const b = new Shape().lathe([[0.05, 0], [0.09, 0.28], [0.19, 0.62], [0.42, 0.98]], { color: 0x6d6a44, top: 0xa49c62, tile: 'grime', sides: 9 });
      const o = lining(new Shape().add(b), new Shape().lathe([[0.02, 0.2], [0.17, 0.62], [0.42, 0.98]], { color: 0x23221c, top: 0x6a5c40, tile: 'grime', sides: 9 }));
      o.cyl(0.44, 0.44, 0.05, { at: [0, 0.96, 0], color: C.brass, tile: 'steel', sides: 9, open: true });
      return part(stage, g, o, [0.26 * x, 0.16, 0], [0.32, 0, -0.95 * x]);
    };
    const l = horn(1);
    const r = horn(-1);
    const sl = new Spring(0, 60, 6);
    const sr = new Spring(0, 60, 6);
    return {
      object: g,
      update: (dt, m) => {
        const v = heard.fade(dt, 0.8);
        // each one listens to something else
        const a = sl.step(Math.sin(Math.floor(m.t * 0.7) * 2.4) * 0.35 + v * 0.5, dt);
        const b = sr.step(Math.sin(Math.floor(m.t * 0.9 + 0.5) * 3.1) * 0.35 + v * 0.5, dt);
        const go = Math.sin(m.t * 12) * 0.05 * Math.min(1, m.speed / 4);
        l.rotation.set(0.32 + a, 0, -0.95 + go + v * 0.4);
        r.rotation.set(0.32 + b, 0, 0.95 + go - v * 0.4);
      },
    };
  },
};

// ───────────── one of one ─────────────

const crystal = stamp(() => {
  const s = new Shape();
  s.cone(0.13, 0.3, { at: [0, 0.15, 0], color: 0xcfe4e8, tile: 'plain', sides: 4, glow: 0.8 });
  s.cone(0.13, 0.4, { at: [0, -0.2, 0], rot: [Math.PI, 0, 0], color: 0xfff2cc, tile: 'plain', sides: 4, glow: 0.8 });
  return s;
});
const tinkle = new Cue();
const chandelier: ItemDef = {
  id: 'chandelier', slot: 'head', name: 'Ballroom chandelier', grade: 'oneoff', blurb: 'There is no ballroom. There is one line in the inventory.',
  mods: { lamp: 0.2 },
  trait: {
    text: 'Every finisher shakes crystals loose: they drop on up to 5 foes within 6 m for 1.2× tool damage each.',
    hooks: {
      finisher: (g) => {
        const h = g.hero;
        tinkle.fire();
        const list = g.foesIn(h.x, h.z, 6).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z));
        for (let i = 0; i < Math.min(5, list.length); i++) {
          const f = list[i];
          g.after(0.08 + i * 0.07, () => {
            if (f.dead) return;
            g.shoot({
              from: 'hero', via: 'implant', x: f.x, z: f.z, y: f.y + 4.5, vx: f.vx * 0.3, vz: f.vz * 0.3, vy: -6, gravity: 40, r: 0.5, life: 1, dmg: g.base() * 1.2, push: 1,
              object: crystal(g.stage),
              onHit: (q, s) => q.fx.burst('glass', s.x, s.y, s.z, { power: 0.5, n: 8 }),
              onLand: (q, s) => q.fx.burst('glass', s.x, s.y, s.z, { power: 0.4, n: 6 }),
            });
          });
        }
      },
    },
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    // a gallows off the back of the collar, so it can hang
    rods(s, [[0, 0, -0.26], [0, 0.5, -0.5], [0, 1, -0.34], [0, 1.1, 0]], 0.045, C.iron, { sides: 4 });
    const g = root(stage, s);
    const c = new Shape();
    rod(c, [0, 0, 0], [0, -0.3, 0], 0.03, C.brass);
    c.lathe([[0, -0.72], [0.12, -0.62], [0.05, -0.5], [0.14, -0.38], [0.04, -0.26]], { color: C.brass, tile: 'steel', sides: 6 });
    const N = 6;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const b = ((i + 1) / N) * TAU;
      const p = (r: number, y: number, k = a): V3 => [Math.sin(k) * r, y, Math.cos(k) * r];
      rods(c, [p(0.06, -0.58), p(0.38, -0.7), p(0.62, -0.5)], 0.032, C.brass);
      rod(c, p(0.62, -0.5), p(0.62, -0.32), 0.045, 0xe8e2cc, { tile: 'plain' });
      c.cone(0.06, 0.16, { at: p(0.62, -0.24), color: 0xffdc90, tile: 'plain', glow: 1, sides: 3 });
      // swags of glass
      leaf(c, p(0.62, -0.52), p(0.56, -0.72, (a + b) / 2), p(0.62, -0.52, b), p(0.57, -0.58, (a + b) / 2), { color: 0xc4dce0, tile: 'plain', glow: 0.35 });
    }
    const hang = part(stage, g, c, [0, 1.08, 0]);
    const lag = new Lag(hang, 1, 26, 1.7, 0.7);
    return {
      object: g,
      update: (dt, m) => {
        if (tinkle.v === 1) lag.kick(2.5, 2);
        const v = tinkle.fade(dt, 0.5);
        lag.step(dt, m);
        hang.rotation.y += (0.25 + v * 3) * dt;
      },
    };
  },
};

const vent = new Cue();
const stag: ItemDef = {
  id: 'pipestag', slot: 'head', name: 'The plant room stag', grade: 'oneoff', from: 2, blurb: 'Ran the lower plant room for years. Nobody liked to raise it.',
  trait: {
    text: 'Finishers open both valves: two 7 m jets of steam to your front left and right, 1.6× tool damage and a hard shove.',
    hooks: {
      finisher: (g) => {
        vent.fire();
        const h = g.hero;
        for (const side of [-0.42, 0.42]) {
          const yaw = h.yaw + side;
          const dx = Math.sin(yaw);
          const dz = Math.cos(yaw);
          for (let i = 1; i <= 6; i++) g.fx.burst('steam', h.x + dx * i * 1.15, g.land.heightAt(h.x + dx * i * 1.15, h.z + dz * i * 1.15) + 0.9, h.z + dz * i * 1.15, { dx, dz, power: 0.55, n: 4 });
          g.fx.beam(h.x + dx * 0.5, h.y + 1.9, h.z + dz * 0.5, h.x + dx * 7, h.y + 0.8, h.z + dz * 7, 0xe4ecea, 0.14, 0.28);
          for (const f of g.foesIn(h.x + dx * 3.5, h.z + dz * 3.5, 3.6)) {
            const fx = f.x - h.x;
            const fz = f.z - h.z;
            if (Math.abs(fx * dz - fz * dx) < 0.75 + f.r && fx * dx + fz * dz > 0) g.hurtFoe(f, g.base() * 1.6, dx, dz, { via: 'implant', push: 10 });
          }
        }
      },
    },
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    s.box(0.36, 0.16, 0.2, { at: [0, 0.08, 0], color: C.iron, tile: 'rust' });
    disc(s, 0.13, 0xffffff, { at: [0, 0.13, 0.12], rot: [-0.4, 0, 0], tile: 'dial', uv: 0, glow: 0.3, sides: 8 });
    for (const x of [-1, 1]) {
      const P = 0xa3aba4;
      const q: V3[] = [[0.12 * x, 0.12, 0], [0.42 * x, 0.32, -0.08], [0.66 * x, 0.72, -0.16], [0.56 * x, 1.12, -0.06]];
      rods(s, q, 0.085, P, { tile: 'pipe', sides: 4 });
      rod(s, q[1], [0.62 * x, 0.34, 0.34], 0.065, P, { tile: 'pipe', sides: 4 });
      rod(s, q[2], [0.94 * x, 0.94, 0.1], 0.065, P, { tile: 'pipe', sides: 4 });
      rod(s, q[2], [0.9 * x, 0.66, -0.36], 0.065, P, { tile: 'pipe', sides: 4 });
      // joints
      s.box(0.2, 0.2, 0.2, { at: q[1], rot: [0.3, 0.4, 0.5], color: C.bracket, tile: 'plain' });
      s.box(0.2, 0.2, 0.2, { at: q[2], rot: [0.3, 0.4, 0.5], color: C.rust, tile: 'plain' });
    }
    const g = root(stage, s);
    const wheel = (x: number) => part(stage, g, new Shape().torus(0.15, 0.04, { color: C.red, tile: 'enamel', seg: 6, sides: 3 }).box(0.28, 0.05, 0.05, { color: C.red, tile: 'enamel' }), [0.66 * x, 0.34, 0.4], [0, 0.3 * x, 0]);
    const l = wheel(1);
    const r = wheel(-1);
    const a = new Steam(stage, g, [0.55, 1.16, -0.06], 2, 0.12);
    const b = new Steam(stage, g, [-0.55, 1.16, -0.06], 2, 0.12);
    return {
      object: g,
      update: (dt, m) => {
        const v = vent.fade(dt, 0.7);
        l.rotation.z += v * 16 * dt;
        r.rotation.z -= v * 16 * dt;
        a.step(dt, v);
        b.step(dt * 1.1, v);
        g.rotation.z = Math.sin(m.t * 48) * 0.04 * v;
      },
    };
  },
};

const halo = stamp(() => {
  const s = new Shape();
  for (let i = 0; i < 14; i++) {
    const p = (k: number, r: number): V3 => [Math.sin((k / 14) * TAU) * r, 0, Math.cos((k / 14) * TAU) * r];
    s.quad(p(i, 1), p(i + 0.7, 1), p(i + 0.7, 0.86), p(i, 0.86), { color: 0xffd690, tile: 'plain', glow: 1 });
  }
  return s;
});
const streetlamp: ItemDef = {
  id: 'streetlamp', slot: 'head', name: 'Lamp post 14', grade: 'oneoff', from: 2, blurb: 'Reported missing by lamp posts 13 and 15.',
  mods: { lamp: 0.25 },
  trait: {
    text: 'Lights up the toughest foe within 9 m. Your hits on it do 35% more, and when it dies the bulb goes: 2.5× tool damage within 3 m.',
    hooks: (() => {
      const mem = per(() => ({ f: null as Foe | null, t: 0, disc: null as THREE.Mesh | null }));
      return {
        tick: (g, dt) => {
          const m = mem(g);
          const h = g.hero;
          if ((m.t -= dt) <= 0) {
            m.t = 0.4;
            if (m.f && (m.f.dead || !g.foes.includes(m.f) || Math.hypot(m.f.x - h.x, m.f.z - h.z) > 11)) m.f = null;
            if (!m.f) for (const f of g.foesIn(h.x, h.z, 9)) if (f.awake && (!m.f || f.hpMax > m.f.hpMax)) m.f = f;
          }
          if (!m.disc) {
            m.disc = halo(g.stage);
            // taken off: nobody will tick this again
            g.bus.on('equip', () => (m.disc!.visible = false));
          }
          const d = m.disc;
          if (d.parent !== g.land.root) g.land.root.add(d);
          d.visible = !!m.f && !m.f.dead;
          if (m.f) {
            d.position.set(m.f.x, m.f.y + 0.05, m.f.z);
            d.rotation.y += dt;
            d.scale.setScalar(m.f.r + 0.55);
          }
        },
        hit: (g, h) => {
          if (h.foe === mem(g).f && !h.killed) extra(g, h.foe, h.amount * 0.35, h.dx, h.dz);
        },
        kill: (g, f) => {
          const m = mem(g);
          if (f !== m.f) return;
          m.f = null;
          const { x, z } = f;
          g.after(0.1, () => {
            g.fx.ring(x, z, 3, 0xffe2a0);
            puff(g, 'glass', x, z, 0.6, 6, 0.8);
            g.blast(x, z, 3, 'hero', g.base() * 2.5, { push: 8, via: 'implant' });
          });
        },
      };
    })(),
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    // concrete column up the back, steel arm forwards
    s.box(0.2, 1.1, 0.2, { at: [0, 0.42, -0.4], color: 0x8f8b84, top: C.concrete, tile: 'concrete', taper: 0.65 });
    s.box(0.16, 0.12, 0.3, { at: [0, 0, -0.28], color: C.bracket, tile: 'plain' });
    s.box(0.24, 0.2, 0.05, { at: [0, 0.42, -0.53], color: C.bracket, tile: 'number' });
    rods(s, [[0, 0.95, -0.4], [0, 1.24, -0.28], [0, 1.36, 0.1], [0, 1.34, 0.66]], 0.05, C.iron, { sides: 4 });
    const g = root(stage, s);
    const l = new Shape();
    l.lathe([[0.36, -0.2], [0.3, -0.06], [0.1, 0.03], [0, 0.04]], { color: 0x5c6a70, tile: 'enamel', sides: 8 });
    lining(l, new Shape().lathe([[0.36, -0.2], [0.1, 0.02]], { color: C.lamp, tile: 'plain', glow: 0.9, sides: 8 }));
    l.ball(0.17, { at: [0, -0.18, 0], color: 0xffe6b0, tile: 'plain', glow: 1, seg: 6 });
    const lamp = part(stage, g, l, [0, 1.33, 0.76]);
    const lag = new Lag(lamp, 1, 45, 2.5, 0.8);
    return { object: g, update: (dt, m) => lag.step(dt, m) };
  },
};

const storkBody = (s: Shape): Shape => {
  s.lump(0.2, { at: [0, 0.5, 0], scale: [0.8, 0.85, 1.5], color: 0xe6e4da, tile: 'feather' });
  s.box(0.2, 0.12, 0.26, { at: [0, 0.5, -0.32], rot: [0.35, 0, 0], color: 0x2a2a30, tile: 'feather', taper: [0.7, 1] });
  return s;
};
const flying = stamp(() => {
  const s = new Shape().add(storkBody(new Shape()), { at: [0, -0.5, 0] });
  rods(s, [[0, 0.05, 0.24], [0, 0.1, 0.52], [0, 0.06, 0.92]], 0.045, 0xd8482e, { tile: 'plain', sides: 4 });
  s.box(0.14, 0.14, 0.18, { at: [0, 0.1, 0.52], color: 0xe6e4da, tile: 'feather' });
  rod(s, [0, -0.04, -0.3], [0, -0.06, -0.8], 0.035, 0xd8482e, { tile: 'plain' });
  for (const x of [-1, 1]) {
    leaf(s, [0, 0.08, 0.2], [0, 0.08, -0.2], [0.55 * x, 0.26, -0.24], [0.55 * x, 0.26, 0.16], { color: 0xe6e4da, tile: 'feather' });
    leaf(s, [0.55 * x, 0.26, 0.16], [0.55 * x, 0.26, -0.24], [0.98 * x, 0.2, -0.3], [0.92 * x, 0.2, 0.02], { color: 0x2a2a30, tile: 'feather' });
  }
  return s;
});
const flown = new Cue();
const nest: ItemDef = {
  id: 'storknest', slot: 'head', name: 'Stork, tenanted', grade: 'oneoff', from: 3, blurb: 'Came with the chimney. Has a longer lease than anybody.',
  trait: {
    text: 'Every 2.6 s the stork goes for the nearest foe within 9 m: 1.7× tool damage. One time in six it brings back a coupon.',
    hooks: (() => {
      const mem = per(() => ({ t: 1 }));
      return {
        tick: (g, dt) => {
          const m = mem(g);
          if ((m.t -= dt) > 0) return;
          const h = g.hero;
          const f = g.nearest(h.x, h.z, 9, (q) => q.awake && g.land.sight(h.x, h.z, q.x, q.z));
          if (!f) return;
          m.t = 2.6;
          flown.fire();
          const d = Math.hypot(f.x - h.x, f.z - h.z) || 1;
          g.fx.burst('feather', h.x, h.y + 2.6, h.z, { power: 0.3, n: 4 });
          g.shoot({
            from: 'hero', via: 'implant', x: h.x, z: h.z, y: h.y + 2.1, vx: ((f.x - h.x) / d) * 11, vz: ((f.z - h.z) / d) * 11, vy: -1, r: 0.4, life: 1.3, homing: 3, push: 5, dmg: g.base() * 1.7,
            object: flying(g.stage),
            onHit: (q, s) => {
              q.fx.burst('feather', s.x, s.y, s.z, { power: 0.6, n: 7 });
              if (q.rng() < 1 / 6) q.dropLoot(s.x, s.z, { coupons: 1 });
            },
          });
        },
      };
    })(),
  },
  model: (stage) => {
    const s = clampRing(new Shape());
    // a stub of chimney, then years of sticks
    s.cyl(0.2, 0.22, 0.24, { at: [0, 0.12, 0], color: 0xa5604a, tile: 'brick', sides: 7, uv: 3 });
    s.lathe([[0.2, 0.18], [0.5, 0.24], [0.62, 0.42], [0.5, 0.5], [0.28, 0.4], [0, 0.38]], { at: [0, 0, -0.16], color: 0x5e4a34, top: 0x9a805a, tile: 'grass', sides: 9, uv: 2 });
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      const p = (r: number, y: number, k: number): V3 => [Math.sin(a + k) * r, y, Math.cos(a + k) * r - 0.16];
      rod(s, p(0.44, 0.3 + (i % 3) * 0.07, 0), p(0.84, 0.26 + (i % 4) * 0.1, 0.5), 0.032, i % 2 ? 0x8a7048 : 0x6a5238, { tile: 'plank' });
    }
    // something else it collected
    leaf(s, [0.42, 0.44, 0.14], [0.6, 0.4, 0.04], [0.72, 0.06, 0.12], [0.52, 0.06, 0.24], { color: C.red, tile: 'knit' });
    const g = root(stage, s);
    const b = storkBody(new Shape());
    rod(b, [0.05, 0.02, 0], [0.05, 0.4, 0], 0.034, 0xd8482e, { tile: 'plain' });
    rods(b, [[-0.06, 0.4, 0], [-0.07, 0.22, 0.12], [-0.04, 0.16, -0.06]], 0.032, 0xd8482e, { tile: 'plain' });
    const bird = part(stage, g, b, [0, 0.4, -0.18], [0, 0.35, 0]);
    const h = new Shape();
    rods(h, [[0, 0, 0], [0, 0.22, 0.1], [0, 0.4, 0.06]], 0.06, 0xe6e4da, { tile: 'feather', sides: 4 });
    h.box(0.14, 0.14, 0.18, { at: [0, 0.44, 0.09], color: 0xe6e4da, tile: 'feather' });
    h.box(0.05, 0.05, 0.46, { at: [0, 0.42, 0.38], color: 0xd8482e, tile: 'plain', taper: [1, 0.96] });
    const neck = part(stage, bird, h, [0, 0.58, 0.22]);
    bird.scale.setScalar(1.3);
    const wobble = new Lag(bird, -1, 90, 4, 0.35);
    const nod = new Spring(0, 120, 7);
    return {
      object: g,
      update: (dt, m) => {
        const v = flown.fade(dt, 1.5);
        wobble.step(dt, m);
        // every so often it throws its head back and clatters
        const c = m.t % 5;
        const back = c < 1.1 ? -1.5 : 0;
        neck.rotation.x = nod.step(back + (c < 1.1 ? Math.sin(m.t * 40) * 0.25 : 0) + m.speed * 0.02, dt);
        neck.rotation.y = c < 1.1 ? 0 : Math.sin(Math.floor(m.t * 0.7) * 2.3) * 0.8;
        // when it's out, it's out
        bird.scale.setScalar(v > 0.3 ? 0.001 : 1.3);
      },
    };
  },
};

export const ODD_HEADS: ItemDef[] = [divingbell, tannoyhat, shower, alarm, cooker, ears, chandelier, stag, streetlamp, nest];
