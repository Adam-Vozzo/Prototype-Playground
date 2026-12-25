/** Legs off the books, and the two there's only one of. */
import { Spring, TAU } from '../core/math';
import type { ItemDef } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { C, Cue, disc, Lag, leaf, leave, lining, part, per, puff, rod, rods, root, stamp, Steam } from './worn';

const jar = stamp(() => new Shape().cyl(0.13, 0.13, 0.24, { color: 0x7a2f4e, tile: 'plain', sides: 6, glow: 0.3 }).cyl(0.14, 0.14, 0.08, { at: [0, 0.15, 0], color: C.bracket, tile: 'plain', sides: 6 }));
const pram: ItemDef = {
  id: 'pram', slot: 'legs', name: 'Coach-built pram', grade: 'offbook', blurb: 'No baby. Eleven jars of plums, all doing well.',
  trait: {
    text: 'Dodging throws 3 jars of plums off the back: each bursts for tool damage within 1.7 m and slows.',
    hooks: {
      dodge: (g) => {
        const h = g.hero;
        const back = Math.atan2(-h.dodgeDir.x, -h.dodgeDir.z);
        for (let i = -1; i <= 1; i++) {
          const a = back + i * 0.75;
          g.shoot({
            from: 'hero', via: 'implant', x: h.x, z: h.z, y: h.y + 0.9, vx: Math.sin(a) * 3.6, vz: Math.cos(a) * 3.6, vy: 4.2, gravity: 17, spin: 8, r: 0.2, life: 2,
            splash: 1.7, push: 4, status: 'damp', dmg: g.base(), object: jar(g.stage),
            onLand: (q, s) => {
              q.fx.burst('glass', s.x, q.land.heightAt(s.x, s.z) + 0.2, s.z, { power: 0.4, n: 4 });
              q.fx.burst('splash', s.x, q.land.heightAt(s.x, s.z) + 0.2, s.z, { power: 0.6, n: 7, color: 0x8a3458 });
              q.fx.ring(s.x, s.z, 1.7, 0xb84a78, 0.25);
            },
          });
        }
      },
    },
  },
  legs: { dodge: 'skate', dist: 4.8, time: 0.46, cd: 1.45, safe: 0.26, gait: 'roll' },
  model: (stage) => {
    const s = new Shape();
    const B = 0x34486a;
    // the tub, on straps
    s.box(0.66, 0.36, 1.2, { at: [0, 0.6, 0.14], rot: [Math.PI, 0, 0], color: 0x46608c, top: B, tile: 'leather', taper: [0.72, 0.72] });
    s.box(0.7, 0.05, 1.24, { at: [0, 0.77, 0.14], color: C.enamel, tile: 'plain' });
    s.box(0.66, 0.1, 0.34, { at: [0, 0.74, 0], color: C.bracket, tile: 'plain' });
    // hood up at the far end, as the babies like it
    const hood = new Shape();
    const N = 4;
    for (let i = 0; i < N; i++) {
      const p = (k: number, x: number): V3 => {
        const a = (k / N) * 1.6;
        return [x * 0.38, 0.78 + Math.sin(a) * 0.6, 0.36 + Math.cos(a) * 0.44];
      };
      hood.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), { color: i % 2 ? 0x44639a : 0x5d80b8, tile: 'leather' });
      rod(s, p(i + 1, -1.04), p(i + 1, 1.04), 0.026, C.enamel, { tile: 'plain' });
      for (const x of [-1, 1]) {
        const c: V3 = [0.38 * x, 0.78, 0.36];
        if (x > 0) hood.quad(c, p(i + 1, 1), p(i, 1), c, { color: 0x3f5b8c, tile: 'leather' });
        else hood.quad(c, p(i, -1), p(i + 1, -1), c, { color: 0x3f5b8c, tile: 'leather' });
      }
    }
    s.add(hood);
    lining(s, hood);
    // push bar behind
    rods(s, [[-0.26, 0.74, -0.42], [-0.27, 0.98, -0.82], [0.27, 0.98, -0.82], [0.26, 0.74, -0.42]], 0.038, C.pale, { tile: 'chrome' });
    // springs
    for (const x of [-1, 1]) rods(s, [[0.27 * x, 0.26, 0.6], [0.3 * x, 0.42, 0.74], [0.28 * x, 0.5, 0.52]], 0.03, C.pale, { tile: 'chrome' });
    const g = root(stage, s);
    const wheels = [0.56, -0.34].map((z, k) => {
      const w = new Shape();
      const R = k ? 0.32 : 0.27;
      for (const x of [-0.4, 0.4]) {
        const t = new Shape().torus(R - 0.03, 0.04, { rot: [0, Math.PI / 2, 0], color: C.enamel, tile: 'plain', seg: 8, sides: 2 });
        for (let i = 0; i < 2; i++) {
          const y = Math.sin(i * 1.57 + 0.5);
          const z = Math.cos(i * 1.57 + 0.5);
          const q = R - 0.03;
          leaf(t, [0, y * q - z * 0.024, z * q + y * 0.024], [0, y * q + z * 0.024, z * q - y * 0.024], [0, -y * q + z * 0.024, -z * q - y * 0.024], [0, -y * q - z * 0.024, -z * q + y * 0.024], { color: C.pale, tile: 'plain' });
        }
        w.add(t, { at: [x, 0, 0] });
      }
      rod(w, [-0.4, 0, 0], [0.4, 0, 0], 0.03, C.iron);
      return { o: part(stage, g, w, [0, R, z]), R };
    });
    const body = new Lag(g.children[0], -1, 160, 5, 0.16);
    const j = new Shape();
    for (const x of [-0.12, 0.13]) j.cyl(0.08, 0.08, 0.16, { at: [x, 0.08, 0.02 * Math.sign(x)], color: 0x7a2f4e, tile: 'plain', sides: 6, glow: 0.2, open: true }).cyl(0.085, 0.085, 0.05, { at: [x, 0.18, 0.02 * Math.sign(x)], color: C.bracket, tile: 'plain', sides: 6 });
    const jars = part(stage, g, j, [0, 0.78, -0.36]);
    const rattle = new Lag(jars, -1, 260, 4, 0.4);
    return {
      object: g,
      update: (dt, m) => {
        body.step(dt, m);
        rattle.step(dt, m);
        for (const w of wheels) w.o.rotation.x += (m.vz / w.R) * dt;
      },
    };
  },
};

const tracks: ItemDef = {
  id: 'tracks', slot: 'legs', name: 'Snow plough tracks', grade: 'offbook', from: 2, blurb: 'Cleared the forecourt every winter. Also the flower beds.',
  mods: { guard: 0.08, speed: -0.05 },
  trait: {
    text: 'Dodging rams foes aside, and any foe you drive into is ground for 2× tool damage a second.',
    hooks: (() => {
      const mem = per(() => ({ t: 0 }));
      return {
        tick: (g, dt) => {
          const m = mem(g);
          const h = g.hero;
          if ((m.t -= dt) > 0 || h.act === 'dodge' || Math.hypot(h.vx, h.vz) < 1.2) return;
          m.t = 0.25;
          for (const f of g.foesIn(h.x, h.z, 0.62)) {
            const d = Math.hypot(f.x - h.x, f.z - h.z) || 1;
            if (((f.x - h.x) * Math.sin(h.yaw) + (f.z - h.z) * Math.cos(h.yaw)) / d < 0.2) continue;
            g.hurtFoe(f, g.base() * 0.5, (f.x - h.x) / d, (f.z - h.z) / d, { via: 'dodge', push: 2 });
            g.fx.burst('spark', f.x, f.y + 0.3, f.z, { power: 0.3, n: 3 });
          }
        },
      };
    })(),
  },
  legs: { dodge: 'ram', dist: 4.6, time: 0.5, cd: 1.8, safe: 0.45, gait: 'roll' },
  model: (stage) => {
    const s = new Shape();
    // hull and turntable
    s.box(0.5, 0.26, 0.86, { at: [0, 0.42, -0.02], color: 0x6b7a70, top: 0x8a9a8c, tile: 'plate', taper: [0.86, 0.8] });
    s.cyl(0.24, 0.28, 0.14, { at: [0, 0.62, 0], color: C.bracket, tile: 'plain', sides: 8 });
    // exhaust
    rods(s, [[0.2, 0.5, -0.4], [0.24, 0.84, -0.5], [0.24, 0.92, -0.62]], 0.05, C.iron, { tile: 'rust', sides: 4 });
    for (const x of [-1, 1]) {
      const side: [number, number][] = [[-0.66, 0.2], [-0.5, 0.02], [0.5, 0.02], [0.7, 0.22], [0.56, 0.42], [-0.54, 0.42]];
      s.slab(side, 0.26, { at: [0.42 * x, 0, 0], rot: [0, -Math.PI / 2, 0], color: 0x35383a, tile: 'rubber' });
      for (const z of [-0.44, -0.02, 0.42]) disc(s, 0.14, z ? 0x9aa39c : C.bracket, { at: [0.56 * x, 0.22, z], rot: [0, (Math.PI / 2) * x, 0], tile: 'steel', sides: 6 });
      s.box(0.32, 0.05, 0.96, { at: [0.43 * x, 0.49, 0], color: 0xffffff, tile: 'hazard', uv: 2 });
    }
    // the blade on the front
    s.box(1.12, 0.3, 0.07, { at: [0, 0.22, 0.82], rot: [-0.25, 0, 0], color: 0xb8a03a, top: C.bracket, tile: 'grime' });
    const g = root(stage, s);
    // the cleats walk along the ground run and up the nose: one row, shifted
    const c = new Shape();
    for (const x of [-1, 1]) for (let i = 0; i < 6; i++) {
      const z = -0.52 + i * 0.19;
      c.quad([0.42 * x - 0.17, 0.44, z + 0.08], [0.42 * x + 0.17, 0.44, z + 0.08], [0.42 * x + 0.17, 0.44, z], [0.42 * x - 0.17, 0.44, z], { color: 0x7a7e7c, tile: 'steel' });
    }
    const cleats = part(stage, g, c);
    const steam = new Steam(stage, g, [0.24, 0.94, -0.64], 2, 0.1);
    let run = 0;
    return {
      object: g,
      update: (dt, m) => {
        run = (run + m.vz * dt + 19) % 0.19;
        cleats.position.z = run;
        g.position.y = m.speed > 0.5 ? Math.abs(Math.sin(m.t * 30)) * 0.012 : 0;
        steam.step(dt, Math.min(1, m.speed / 6 + m.dodge));
      },
    };
  },
};

const RISE = 0.42;
const goat: ItemDef = {
  id: 'goatjacks', slot: 'legs', name: 'Goat-pattern jacks', grade: 'offbook', from: 2, blurb: 'Rated for lorries and steep ground. Will not come when called.',
  trait: { text: 'Two dodges in hand. Landing bucks the nearest foe within 2.4 m for 2.2× tool damage and sends it flying.' },
  legs: {
    dodge: 'hop', dist: 3.6, time: 0.38, cd: 1.7, safe: 0.3, charges: 2, gait: 'bounce', lift: RISE,
    land: (g, x, z) => {
      const f = g.nearest(x, z, 2.4);
      if (!f) return;
      const d = Math.hypot(f.x - x, f.z - z) || 1;
      g.hurtFoe(f, g.base() * 2.2, (f.x - x) / d, (f.z - z) / d, { via: 'dodge', push: 17, daze: 0.8 });
      g.fx.burst('star', f.x, f.y + 0.8, f.z, { power: 0.5, n: 6 });
      g.impact(0.42, (f.x - x) / d, (f.z - z) / d);
    },
  },
  model: (stage) => {
    const H = RISE + 0.1;
    const one = () => {
      const s = new Shape();
      // shaggy cuff, then a scissor jack with the knee pointing backwards, then a cloven foot
      s.cyl(0.13, 0.24, 0.3, { at: [0, 0.1, 0], color: 0x8f7c5e, top: 0xb09c78, tile: 'fur', sides: 7 });
      s.box(0.26, 0.06, 0.2, { at: [0, -0.04, -0.02], color: C.bracket, tile: 'plain' });
      const g = root(stage, s);
      const j = new Shape();
      const R = 0xa8453c;
      for (const x of [-0.08, 0.08]) {
        rods(j, [[x, -0.05, -0.02], [x, -0.24, -0.34], [x, -H + 0.12, 0]], 0.05, R, { tile: 'grime', sides: 4 });
        rods(j, [[x, -0.05, -0.02], [x, -0.24, 0.26], [x, -H + 0.12, 0]], 0.045, R, { tile: 'grime', sides: 4 });
      }
      // the screw, with its handle sticking out like a spur
      rod(j, [0, -0.24, 0.3], [0, -0.24, -0.54], 0.036, C.pale);
      j.box(0.2, 0.08, 0.06, { at: [0, -0.24, -0.54], color: C.bracket, tile: 'plain' });
      const hoof = new Shape();
      for (const x of [-1, 1]) hoof.box(0.13, 0.16, 0.3, { at: [0.075 * x, -H + 0.08, 0.06], rot: [0, 0.16 * x, 0], color: 0x33302f, tile: 'rubber', taper: [0.8, 0.62] });
      j.add(hoof);
      return { g, jack: part(stage, g, j) };
    };
    const l = one();
    const r = one();
    const sl = new Spring(1, 200, 9);
    const sr = new Spring(1, 200, 9);
    let was = 0;
    return {
      object: l.g, right: r.g,
      update: (dt, m) => {
        if (m.dodge > was + 0.4) (sl.kick(-8), sr.kick(-8));
        was = m.dodge;
        const b = Math.sin(m.t * 12) * 0.16 * Math.min(1, m.speed / 4);
        // shorter is wider, as with any jack
        const a = Math.max(0.55, sl.step(1 + b, dt));
        const c = Math.max(0.55, sr.step(1 - b, dt));
        l.jack.scale.set(1, a, 2 - a);
        r.jack.scale.set(1, c, 2 - c);
      },
    };
  },
};

const skates: ItemDef = {
  id: 'tinskates', slot: 'legs', name: 'Roof-tin skates', grade: 'offbook', from: 3, blurb: 'Cut from the weather side. Curled by the weather.',
  mods: { speed: 0.05 },
  trait: {
    text: 'You skate right through a crowd: every foe you pass within 1 m is cut for 1.8× tool damage.',
    hooks: (() => {
      const mem = per(() => ({ n: 0, cut: new Set<number>() }));
      return {
        dodge: (g) => void mem(g).cut.clear(),
        tick: (g) => {
          const h = g.hero;
          if (h.act !== 'dodge') return;
          const m = mem(g);
          for (const f of g.foesIn(h.x, h.z, 1)) {
            if (m.cut.has(f.id)) continue;
            m.cut.add(f.id);
            g.hurtFoe(f, g.base() * 1.8, h.dodgeDir.x, h.dodgeDir.z, { via: 'dodge', push: 3 });
            g.fx.burst('spark', f.x, f.y + 0.6, f.z, { power: 0.5, n: 6 });
            g.impact(0.3, h.dodgeDir.x, h.dodgeDir.z);
          }
        },
      };
    })(),
  },
  legs: { dodge: 'skate', dist: 6.6, time: 0.5, cd: 1.55, safe: 0.3, gait: 'roll', lift: 0.08 },
  model: (stage) => {
    const one = () => {
      const s = new Shape();
      const W = 0.13;
      // a strip of roof that curls right over at the toe and up at the heel
      const path: [number, number][] = [[-0.62, 0.02], [-0.5, -0.12], [-0.3, -0.17], [0.3, -0.17], [0.52, -0.12], [0.68, 0.02], [0.72, 0.2], [0.62, 0.34], [0.47, 0.33], [0.41, 0.22], [0.48, 0.14]];
      for (let i = 1; i < path.length; i++) {
        const [z0, y0] = path[i - 1];
        const [z1, y1] = path[i];
        leaf(s, [W, y0, z0], [-W, y0, z0], [-W, y1, z1], [W, y1, z1], { color: i % 2 ? 0x7fa3b4 : 0x94b6c4, tile: 'corrugated', uv: 3 });
      }
      s.box(0.05, 0.1, 0.7, { at: [0, -0.12, 0], color: 0xa8673e, tile: 'rust' });
      s.box(0.22, 0.12, 0.34, { at: [0, -0.02, 0.05], color: 0x4a4440, tile: 'leather', taper: 0.85 });
      s.cyl(0.12, 0.11, 0.2, { at: [0, 0.1, -0.02], color: 0x5a524a, tile: 'leather', sides: 6 });
      s.box(0.28, 0.07, 0.09, { at: [0, 0, 0.1], color: C.bracket, tile: 'plain' });
      return stage.mesh(s);
    };
    return { object: one(), right: one() };
  },
};

// ───────────── one of one ─────────────

const bulb = stamp(() => {
  const s = new Shape();
  s.cyl(0.16, 0.18, 0.06, { at: [0, 0.03, 0], color: C.iron, tile: 'steel', sides: 6 });
  rods(s, [[0, 0.05, 0], [0.16, 0.4, 0], [-0.06, 0.72, 0]], 0.035, C.red, { tile: 'enamel' });
  s.cone(0.2, 0.26, { at: [-0.16, 0.7, 0], rot: [0, 0, -0.9], color: C.red, tile: 'enamel', sides: 6 });
  s.ball(0.13, { at: [-0.24, 0.62, 0], color: 0xffe6a8, tile: 'plain', glow: 1, seg: 5 });
  return s;
});
const desklamps: ItemDef = {
  id: 'desklamps', slot: 'legs', name: 'Drawing office lamps', grade: 'oneoff', blurb: 'Six of them, all pointing at the floor. They have found something.',
  trait: {
    text: 'Three dashes in hand. Each leaves a hot lamp behind that blows after 1 s: 1.8× tool damage within 2.2 m.',
    hooks: {
      dodge: (g) => {
        const { x, z } = g.hero;
        const o = bulb(g.stage);
        o.rotation.y = g.rng() * TAU;
        leave(g, {
          x, z, r: 0, life: 1, every: 0.5, object: o, each: () => {},
          end: () => {
            g.fx.ring(x, z, 2.2, 0xffd27a, 0.3);
            puff(g, 'glass', x, z, 0.4, 5, 0.7);
            g.fx.burst('ember', x, g.land.heightAt(x, z) + 0.6, z, { power: 0.8, n: 8 });
            g.blast(x, z, 2.2, 'hero', g.base() * 1.8, { push: 7, via: 'implant' });
          },
        });
      },
    },
  },
  legs: { dodge: 'dash', dist: 3.4, time: 0.18, cd: 1.6, safe: 0.2, charges: 3, gait: 'walk', lift: 0.12 },
  model: (stage) => {
    const s = new Shape();
    s.cyl(0.26, 0.3, 0.16, { at: [0, 0.76, 0], color: C.iron, tile: 'steel', sides: 8 });
    s.cyl(0.31, 0.31, 0.07, { at: [0, 0.76, 0], color: C.bracket, tile: 'plain', sides: 8, open: true });
    const g = root(stage, s);
    // two tripods that take turns
    const tripod = (half: number, color: number) => {
      const t = new Shape();
      for (let i = 0; i < 3; i++) {
        const a = ((i * 2 + half) / 6) * TAU + TAU / 12;
        const p = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
        rod(t, p(0.2, 0), p(0.56, 0.34), 0.038, C.pale);
        rod(t, p(0.56, 0.34), p(0.8, -0.4), 0.038, C.pale);
        t.box(0.1, 0.1, 0.1, { at: p(0.56, 0.34), rot: [0, a, 0], color: C.bracket, tile: 'plain' });
        const shade = new Shape().cyl(0.03, 0.21, 0.26, { color, tile: 'enamel', sides: 6, open: true });
                lining(shade, new Shape().cyl(0.05, 0.19, 0.22, { color: 0xffe0a0, tile: 'plain', glow: 1, sides: 6, open: true }));
        t.add(shade, { at: p(0.84, -0.5), rot: [Math.cos(a) * -0.35, 0, Math.sin(a) * 0.35] });
      }
      return part(stage, g, t, [0, 0.74, 0]);
    };
    const A = tripod(0, C.red);
    const B = tripod(1, 0x4f7f9c);
    const yaw = new Spring(0, 90, 7);
    let was = 0;
    return {
      object: g,
      update: (dt, m) => {
        if (m.dodge > was + 0.4) yaw.kick(10);
        was = m.dodge;
        const go = Math.min(1, m.speed / 4);
        const k = m.t * 13;
        const y = yaw.step(0, dt);
        A.rotation.y = Math.sin(k) * 0.26 * go + y;
        B.rotation.y = -Math.sin(k) * 0.26 * go - y;
        A.position.y = 0.74 + Math.max(0, Math.cos(k)) * 0.13 * go;
        B.position.y = 0.74 + Math.max(0, -Math.cos(k)) * 0.13 * go;
        A.rotation.x = Math.sin(m.t * 1.7) * 0.03;
      },
    };
  },
};

const whirl = new Cue();
const roundabout: ItemDef = {
  id: 'roundabout', slot: 'legs', name: 'Forecourt roundabout', grade: 'oneoff', from: 3, blurb: 'The children were told it was away being repaired.',
  mods: { speed: 0.04 },
  trait: {
    text: 'Dodging rams foes and sets it going for 2.5 s: three times a second it clips every foe within 1.8 m for 0.8× tool damage.',
    hooks: (() => {
      const mem = per(() => ({ left: 0, t: 0 }));
      return {
        dodge: (g) => {
          mem(g).left = 2.5 + g.hero.st;
          whirl.fire();
        },
        tick: (g, dt) => {
          const m = mem(g);
          if (m.left <= 0) return;
          m.left -= dt;
          if ((m.t -= dt) > 0) return;
          m.t = 1 / 3;
          const h = g.hero;
          g.fx.ring(h.x, h.z, 1.8, 0xf2ba2e, 0.2);
          for (const f of g.foesIn(h.x, h.z, 1.8)) {
            const dx = f.x - h.x;
            const dz = f.z - h.z;
            const d = Math.hypot(dx, dz) || 1;
            // off at a tangent, like anyone who let go
            g.hurtFoe(f, g.base() * 0.8, (dx + dz * 0.8) / d / 1.28, (dz - dx * 0.8) / d / 1.28, { via: 'implant', push: 6 });
            g.fx.burst('spark', f.x, f.y + 0.6, f.z, { power: 0.3, n: 3 });
          }
        },
      };
    })(),
  },
  legs: { dodge: 'ram', dist: 5.4, time: 0.54, cd: 1.9, safe: 0.42, gait: 'roll' },
  model: (stage) => {
    // the hub holds still under the Fitter; the deck doesn't
    const g = root(stage, new Shape().cyl(0.24, 0.3, 0.42, { at: [0, 0.46, 0], color: C.iron, tile: 'grime', sides: 7 }).cyl(0.31, 0.31, 0.08, { at: [0, 0.62, 0], color: C.bracket, tile: 'plain', sides: 7 }).cyl(0.4, 0.5, 0.16, { at: [0, 0.1, 0], color: 0x2c2a2c, tile: 'rubber', sides: 8 }));
    const d = new Shape();
    const N = 10;
    const R = 0.92;
    const p = (k: number, r: number, y: number): V3 => [Math.sin((k / N) * TAU) * r, y, Math.cos((k / N) * TAU) * r];
    const hue = [0x8f9a98, 0x7c8785];
    for (let i = 0; i < N; i++) {
      d.quad(p(i, R, 0), p(i + 1, R, 0), p(i + 1, 0.24, 0), p(i, 0.24, 0), { color: hue[i % 2], tile: 'plate', uv: 2 });
      d.quad(p(i, R, -0.1), p(i + 1, R, -0.1), p(i + 1, R, 0), p(i, R, 0), { color: i % 2 ? C.red : C.enamel, tile: 'enamel' });
    }
    // five hoops to hold on to
    const paint = [C.red, 0x4f86b0, C.bracket, 0x5f9a68, C.rose];
    for (let i = 0; i < 5; i++) {
      const k = i * 2 + 0.5;
      rods(d, [p(k, 0.4, 0), p(k, 0.44, 0.52), p(k, 0.58, 0.68), p(k, 0.78, 0.66), p(k, 0.88, 0.46), p(k, 0.88, 0)], 0.055, paint[i], { tile: 'plain', sides: 4 });
    }
    const deck = part(stage, g, d, [0, 0.3, 0]);
    const tip = new Lag(deck, -1, 110, 4, 0.16);
    let v = 0.5;
    return {
      object: g,
      update: (dt, m) => {
        tip.step(dt, m);
        const on = whirl.fade(dt, 2.8) > 0.08;
        v += ((on ? 17 : 0.5 + m.speed * 0.9) - v) * Math.min(1, dt * (on ? 9 : 1.4));
        deck.rotation.y += v * dt;
      },
    };
  },
};

export const ODD_LEGS: ItemDef[] = [pram, tracks, goat, skates, desklamps, roundabout];
