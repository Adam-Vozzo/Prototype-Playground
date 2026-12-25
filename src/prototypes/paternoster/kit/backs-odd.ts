/** Back kit that makes soup do something else as well. */
import * as THREE from 'three';
import { Spring, TAU } from '../core/math';
import type { Game, ItemDef } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { C, Cue, disc, harness, Lag, lining, part, puff, rod, rods, root, shift, stamp, Steam } from './worn';
import { memo } from './yard';

const away = (g: { hero: { x: number; z: number } }, f: { x: number; z: number }): [number, number, number] => {
  const dx = f.x - g.hero.x;
  const dz = f.z - g.hero.z;
  const d = Math.hypot(dx, dz) || 1;
  return [dx / d, dz / d, d];
};

const fieldkitchen: ItemDef = {
  id: 'fieldkitchen', slot: 'back', name: 'Field kitchen, one-man', grade: 'offbook', blurb: 'Feeds sixty. Sixty have been informed.',
  trait: { text: 'Soup is served to everybody: scalding, 3× tool damage and thrown back, within 3.5 m.' },
  back: {
    cd: 21,
    soup: (g) => {
      const { x, z } = g.hero;
      puff(g, 'soup', x, z, 1, 8, 0.9);
      puff(g, 'steam', x, z, 1.8, 8, 0.7);
      g.fx.ring(x, z, 3.5, 0xe08a2e);
      g.blast(x, z, 3.5, 'hero', g.base() * 3, { push: 10, via: 'implant' });
      g.impact(0.45);
    },
  },
  model: (stage) => {
    const s = harness(new Shape());
    const Z = -0.44;
    // firebox, then the cauldron
    s.box(0.74, 0.36, 0.6, { at: [0, -0.26, Z + 0.04], color: 0x4a5148, top: 0x5f6a5a, tile: 'grime' });
    s.box(0.34, 0.2, 0.03, { at: [0.06, -0.27, Z - 0.27], color: 0xffb070, tile: 'ember', glow: 1, uv: 0 });
    s.box(0.44, 0.05, 0.06, { at: [0.06, -0.4, Z - 0.28], color: C.bracket, tile: 'plain' });
    s.cyl(0.42, 0.36, 0.46, { at: [0, 0.14, Z], color: 0x6a7a5e, top: 0x8f9f7c, tile: 'enamel', sides: 10 });
    s.cyl(0.45, 0.45, 0.07, { at: [0, 0.35, Z], color: C.bracket, tile: 'plain', sides: 10, open: true });
    s.cyl(0.39, 0.39, 0.03, { at: [0, 0.37, Z], color: 0xe0903a, tile: 'plain', sides: 9, glow: 0.45 });
    // stovepipe with a bend in it, and a hat
    rods(s, [[-0.4, -0.2, Z], [-0.54, 0.02, Z], [-0.54, 0.7, Z], [-0.4, 0.92, Z - 0.02], [-0.4, 1.4, Z - 0.02]], 0.1, 0x3c4044, { tile: 'rust', sides: 5 });
    for (const y of [0.5, 1.12]) s.cyl(0.125, 0.125, 0.06, { at: [y > 1 ? -0.4 : -0.54, y, Z], color: C.steel, tile: 'steel', sides: 6, open: true });
    s.cone(0.24, 0.17, { at: [-0.4, 1.55, Z - 0.02], color: 0x54595c, tile: 'steel', sides: 7 });
    const g = root(stage, s);
    const l = new Shape().cone(0.43, 0.14, { at: [0, 0.07, -0.42], color: 0x8f9f7c, tile: 'enamel', sides: 10 }).box(0.2, 0.09, 0.07, { at: [0, 0.16, -0.42], color: C.dark, tile: 'plain' });
    const lid = part(stage, g, l, [0, 0.39, Z + 0.42], [0.32, 0, 0]);
    const ladle = part(stage, g, rod(new Shape(), [0, -0.2, 0], [0.14, 0.42, 0], 0.035, C.pale, { tile: 'chrome' }), [0.24, 0.42, Z - 0.1], [0, 0, -0.3]);
    const lag = new Lag(ladle, -1, 90, 5);
    const flap = new Spring(0.32, 130, 6);
    const smoke = new Steam(stage, g, [-0.4, 1.62, Z - 0.02], 3, 0.13);
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        lid.rotation.x = Math.max(0.03, flap.step(0.2 + m.soup * 1.1 + Math.abs(Math.sin(m.t * 6)) * 0.22 * Math.min(1, m.speed / 4), dt));
        smoke.step(dt, Math.max(0.15, m.soup));
      },
    };
  },
};

const letter = stamp(() => new Shape().box(0.34, 0.05, 0.24, { color: 0xe4dcc0, tile: 'paper' }).box(0.08, 0.06, 0.08, { at: [0.1, 0.01, -0.05], color: C.red, tile: 'plain' }));
const letterboxes: ItemDef = {
  id: 'letterboxes', slot: 'back', name: 'Stairwell letterboxes', grade: 'offbook', blurb: 'Flats 1 to 12. Flat 7 never collects.',
  trait: { text: 'Soup posts 9 letters: each finds its own way to a foe for 1.1× tool damage.' },
  back: {
    cd: 21,
    soup: (g) => {
      const h = g.hero;
      for (let i = 0; i < 9; i++)
        g.after(i * 0.05, () => {
          const a = h.yaw + Math.PI + (i - 4) * 0.42;
          g.shoot({ from: 'hero', via: 'implant', x: h.x, z: h.z, y: h.y + 1.3, vx: Math.sin(a) * 10, vz: Math.cos(a) * 10, r: 0.32, life: 1.8, homing: 2.6, push: 3, spin: 9, dmg: g.base() * 1.1, object: letter(g.stage), onHit: (q, s) => q.fx.burst('paper', s.x, s.y, s.z, { power: 0.4, n: 5 }) });
        });
    },
  },
  model: (stage) => {
    const s = harness(new Shape());
    const Z = -0.2;
    s.box(1.12, 1.22, 0.3, { at: [0, 0.2, Z], color: 0x59707f, top: 0x7b95a6, tile: 'enamel' });
    s.box(1.2, 0.07, 0.4, { at: [0, 0.83, Z], color: C.steel, tile: 'steel' });
    s.box(1.16, 0.09, 0.33, { at: [0, 0.16, Z], color: C.bracket, tile: 'plain' });
    const cell = (c: number, r: number): V3 => [(c - 1) * 0.36, 0.63 - r * 0.29, Z - 0.16];
    const shut = [0xb9b29a, 0x8a9a86, 0xb9b29a, 0xa86a5c, 0xb9b29a, 0x8a9a86, 0xb9b29a];
    const open: { c: number; r: number; a: number }[] = [{ c: 0, r: 1, a: 1.9 }, { c: 2, r: 0, a: 1.2 }, { c: 1, r: 2, a: 2.3 }, { c: 2, r: 3, a: 1.5 }];
    let k = 0;
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 3; c++) {
        const p = cell(c, r);
        if (open.some((o) => o.c === c && o.r === r)) s.quad([p[0] + 0.15, p[1] - 0.12, p[2] + 0.005], [p[0] - 0.15, p[1] - 0.12, p[2] + 0.005], [p[0] - 0.15, p[1] + 0.12, p[2] + 0.005], [p[0] + 0.15, p[1] + 0.12, p[2] + 0.005], { color: 0x1a1c20, tile: 'plain' });
        else s.quad([p[0] + 0.15, p[1] - 0.12, p[2]], [p[0] - 0.15, p[1] - 0.12, p[2]], [p[0] - 0.15, p[1] + 0.12, p[2]], [p[0] + 0.15, p[1] + 0.12, p[2]], { color: shut[k++ % shut.length], tile: 'enamel' });
      }
    // unread
    for (const [x, y, a] of [[0.36, 0.63, 0.3], [-0.36, 0.34, -0.3], [0.02, 0.05, 0.2]] as const) s.box(0.2, 0.03, 0.26, { at: [x, y - 0.06, Z - 0.24], rot: [0.3, a, 0], color: 0xd8d0b4, tile: 'paper' });
    const g = root(stage, s);
    const doors = open.map((o) => {
      const p = cell(o.c, o.r);
      return part(stage, g, new Shape().box(0.3, 0.24, 0.035, { at: [0.15, 0, 0], color: o.r % 2 ? 0xb9b29a : C.red, tile: 'enamel' }).box(0.12, 0.03, 0.045, { at: [0.17, 0.03, 0], color: C.dark, tile: 'plain' }), [p[0] - 0.15, p[1], p[2]], [0, o.a, 0]);
    });
    const sw = open.map((o, i) => new Spring(o.a, 40 + i * 9, 2.5));
    let was = 0;
    let gait = 0;
    return {
      object: g,
      update: (dt, m) => {
        const hot = Math.max(m.soup, m.dodge, m.hit);
        const kick = hot > was + 0.4;
        was = hot;
        gait += m.speed * dt * 2.9;
        for (let i = 0; i < doors.length; i++) {
          if (kick) sw[i].kick(i % 2 ? 12 : -12);
          const goal = open[i].a + Math.sin(gait + i * 1.7) * 0.55 * Math.min(1, m.speed / 4);
          const v = sw[i].step(goal, dt);
          if (v < 0.05 || v > 2.7) sw[i].v *= -0.5;
          doors[i].rotation.y = Math.max(0.05, Math.min(2.7, v));
        }
      },
    };
  },
};

const hidden = new Cue();
const wardrobe: ItemDef = {
  id: 'wardrobe', slot: 'back', name: 'Bedsit wardrobe', grade: 'offbook', blurb: 'There is a sleeve in the door. There is not a jacket in the wardrobe.',
  trait: { text: 'You take your soup in the wardrobe: nothing can hurt you for 2.5 s.' },
  back: {
    cd: 23,
    soup: (g) => {
      g.hero.safe = Math.max(g.hero.safe, 2.5);
      hidden.fire();
      g.fx.ring(g.hero.x, g.hero.z, 1.3, 0xc8a070, 2.4);
      puff(g, 'dust', g.hero.x, g.hero.z, 0.7, 5, 0.4);
    },
  },
  model: (stage) => {
    const s = harness(new Shape());
    const Z = -0.31;
    s.box(0.96, 1.42, 0.46, { at: [0, 0.28, Z], color: 0x5f3b2a, top: 0x855740, tile: 'plank' });
    // cornice and feet
    s.box(1.12, 0.12, 0.6, { at: [0, 1.04, Z], color: 0xa06c48, tile: 'plank' });
    s.box(0.7, 0.16, 0.14, { at: [0, 1.17, Z - 0.16], color: 0xa06c48, tile: 'plank', taper: [0.3, 1] });
    for (const x of [-0.38, 0.38]) s.box(0.14, 0.14, 0.14, { at: [x, -0.48, Z - 0.14], color: 0xa06c48, tile: 'plank', taper: 1.3 });
    // the inside, and the door with the mirror
    s.quad([0.02, -0.36, Z - 0.235], [-0.42, -0.36, Z - 0.235], [-0.42, 0.94, Z - 0.235], [0.02, 0.94, Z - 0.235], { color: 0x17120f, tile: 'plain' });
    s.box(0.42, 1.3, 0.04, { at: [0.24, 0.29, Z - 0.245], color: 0x96654a, tile: 'plank' });
    s.box(0.24, 0.84, 0.02, { at: [0.24, 0.42, Z - 0.27], color: 0xa8c4cc, tile: 'glass', glow: 0.25 });
    s.box(1, 0.1, 0.5, { at: [0, 0.1, Z], color: C.bracket, tile: 'plain' });
    const g = root(stage, s);
    const d = new Shape().box(0.44, 1.3, 0.05, { at: [0.22, 0, 0], color: 0x96654a, tile: 'plank' }).box(0.05, 0.14, 0.08, { at: [0.37, 0, -0.04], color: C.brass, tile: 'steel' });
    const door = part(stage, g, d, [-0.44, 0.29, Z - 0.24], [0, 0.42, 0]);
    // striped pyjama sleeve, caught at the elbow
    const a = new Shape();
    for (let i = 0; i < 4; i++) a.box(0.16 - i * 0.004, 0.14, 0.13, { at: [0, -0.07 - i * 0.14, 0], color: i % 2 ? 0x6f8fb4 : 0xd0c8b0, tile: 'knit' });
    a.box(0.19, 0.08, 0.16, { at: [0, -0.6, 0], color: C.red, tile: 'knit' });
    const arm = part(stage, g, a, [-0.02, 0.36, Z - 0.3], [0.35, 0, 0.3]);
    const lag = new Lag(arm, 1, 45, 2.6, 1.1);
    const sw = new Spring(0.42, 70, 4);
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        const v = hidden.fade(dt, 2.5);
        door.rotation.y = Math.max(0.12, sw.step(v > 0 ? 0.1 : 0.42 + Math.sin(m.t * 6) * 0.16 * Math.min(1, m.speed / 4), dt));
        g.rotation.z = v > 0 ? Math.sin(m.t * 26) * 0.02 : 0;
      },
    };
  },
};

const fan: ItemDef = {
  id: 'ventfan', slot: 'back', name: 'Stairwell fan', grade: 'offbook', from: 2, blurb: 'Two settings: off, and evacuate.',
  trait: { text: 'Soup starts the fan: foes within 7 m are blown back 4 m and dizzied for 0.6 s, and their shots go back the way they came.' },
  back: {
    cd: 20,
    soup: (g) => {
      const { x, z } = g.hero;
      puff(g, 'dust', x, z, 1.4, 12, 1);
      g.fx.ring(x, z, 7, 0xb9c4c4, 0.45);
      for (const f of g.foesIn(x, z, 7)) {
        const [dx, dz] = away(g, f);
        g.hurtFoe(f, g.base() * 0.6, dx, dz, { via: 'implant', push: 0, daze: 0.6 });
        shift(f, dx, dz, 4);
      }
      for (const s of g.shots)
        if (s.from === 'foe' && Math.hypot(s.x - x, s.z - z) < 8) {
          s.from = 'hero';
          s.via = 'implant';
          s.vx *= -1.3;
          s.vz *= -1.3;
          s.life = Math.max(s.life, 1);
          s.dmg = g.base() * 1.5;
          s.owner = null;
          s.hits.clear();
        }
      g.impact(0.35);
    },
  },
  model: (stage) => {
    const s = harness(new Shape());
    const R = 0.66;
    const ringS = new Shape().cyl(R, R, 0.26, { color: 0x4c6470, top: 0x6f8894, tile: 'enamel', sides: 12, open: true });
    const duct = lining(new Shape().add(ringS), new Shape().cyl(R - 0.05, R - 0.05, 0.26, { color: 0x2a343a, tile: 'grime', sides: 12, open: true }));
    for (const y of [-0.13, 0.13]) for (let i = 0; i < 12; i++) {
      const p = (k: number, r: number): V3 => [Math.sin((k / 12) * TAU) * r, y, Math.cos((k / 12) * TAU) * r];
      if (y > 0) duct.quad(p(i, R + 0.03), p(i + 1, R + 0.03), p(i + 1, R - 0.06), p(i, R - 0.06), { color: i % 2 ? C.bracket : C.dark, tile: 'plain' });
    }
    // stands on its edge behind the shoulders, air out of the back
    s.add(duct, { at: [0, 0.34, -0.36], rot: [-Math.PI / 2, 0, 0] });
    for (const a of [0.5, 0.5 + Math.PI / 2]) rod(s, [Math.sin(a) * R, 0.34 + Math.cos(a) * R, -0.27], [-Math.sin(a) * R, 0.34 - Math.cos(a) * R, -0.27], 0.03, C.iron);
    s.box(0.24, 0.24, 0.18, { at: [0, 0.34, -0.2], color: C.iron, tile: 'steel' });
    const g = root(stage, s);
    const b = new Shape();
    for (let i = 0; i < 5; i++) {
      const sh = new Shape().box(0.3, 0.42, 0.03, { at: [0, 0.33, 0], rot: [0, 0.6, 0], color: i ? 0xb8bcae : C.red, tile: 'enamel', taper: [1.25, 1] });
      b.add(sh, { rot: [0, 0, (i / 5) * TAU] });
    }
    b.cyl(0.13, 0.13, 0.16, { rot: [Math.PI / 2, 0, 0], color: C.bracket, tile: 'plain', sides: 7 });
    const blades = part(stage, g, b, [0, 0.34, -0.42]);
    let v = 1.5;
    return {
      object: g,
      update: (dt, m) => {
        v += ((m.soup > 0 ? 46 : 1.5 + m.speed * 1.2) - v) * Math.min(1, dt * (m.soup > 0 ? 9 : 1.2));
        blades.rotation.z -= v * dt;
        g.position.x = v > 12 ? Math.sin(m.t * 70) * 0.012 : 0;
      },
    };
  },
};

/** Hits the bath will still soak up. The second fuse looks before it blows. */
export interface Bath { n: number; t: number }
export const noBath = (): Bath => ({ n: 0, t: 0 });
const slosh = new Cue();
const bath: ItemDef = {
  id: 'bathtub', slot: 'back', name: 'Cast-iron bath', grade: 'offbook', from: 3, blurb: 'Seven flats shared it. It still thinks it is Sunday.',
  mods: { guard: 0.05 },
  trait: {
    text: 'Soup fills the bath: for 10 s the next 3 hits only slop water. Each soaks and shoves foes within 2.5 m.',
    hooks: (() => {
      const mem = (g: Game) => memo<Bath>(g, 'bath', noBath);
      return {
        soup: (g) => Object.assign(mem(g), { n: 3, t: 10 }),
        tick: (g, dt) => {
          const m = mem(g);
          if (m.n > 0 && (m.t -= dt) <= 0) m.n = 0;
        },
        hurt: (g, amount) => {
          const m = mem(g);
          if (m.n <= 0) return;
          m.n--;
          slosh.fire();
          const h = g.hero;
          // the water took it
          h.hp = Math.min(h.hpMax, h.hp + amount);
          puff(g, 'splash', h.x, h.z, 0.9, 8, 0.8);
          g.fx.ring(h.x, h.z, 2.5, 0x9cc8dc, 0.3);
          for (const f of g.foesIn(h.x, h.z, 2.5)) {
            const [dx, dz] = away(g, f);
            g.hurtFoe(f, g.base(), dx, dz, { via: 'implant', push: 9, status: 'damp' });
          }
        },
      };
    })(),
  },
  back: { cd: 22 },
  model: (stage) => {
    const s = harness(new Shape());
    // worn like a shell: the tub's flat bottom is outwards
    const tub = new Shape().cyl(0.7, 1, 0.56, { at: [0, 0.18, -0.38], rot: [-Math.PI / 2, 0, 0], scale: [0.56, 1, 0.88], color: 0xc9ccc0, top: 0x9fa89f, tile: 'enamel', sides: 10 });
    s.add(tub);
    s.cyl(0.09, 0.09, 0.05, { at: [0, 0.6, -0.67], rot: [-Math.PI / 2, 0, 0], color: C.iron, tile: 'steel', sides: 7 });
    // rolled rim
    const N = 10;
    const rim = (k: number): V3 => [Math.sin((k / N) * TAU) * 0.6, 0.18 + Math.cos((k / N) * TAU) * 0.93, -0.1];
    for (let i = 0; i < N; i++) rod(s, rim(i), rim(i + 1), 0.065, C.enamel, { tile: 'enamel' });
    // claw feet, short and pleased with themselves
    for (const x of [-1, 1]) for (const y of [-0.24, 0.6]) {
      const out = y > 0 ? 1 : -1;
      rod(s, [0.24 * x, y, -0.58], [0.4 * x, y + 0.08 * out, -0.7], 0.09, C.brass, { sides: 4, r2: 0.055 });
      s.box(0.16, 0.16, 0.12, { at: [0.41 * x, y + 0.09 * out, -0.76], rot: [0, 0, 0.5], color: C.brass, tile: 'steel' });
    }
    // waste pipe and taps
    rods(s, [[0, 0.6, -0.68], [0, 0.6, -0.84], [0, 0.9, -0.84]], 0.055, C.steel, { sides: 4 });
    s.box(0.36, 0.08, 0.08, { at: [0, 1.12, -0.14], color: C.brass, tile: 'steel' });
    s.box(0.1, 0.12, 0.1, { at: [-0.18, 1.18, -0.14], color: C.red, tile: 'plain' }).box(0.1, 0.12, 0.1, { at: [0.18, 1.18, -0.14], color: C.blue, tile: 'plain' });
    const g = root(stage, s);
    const c = new Shape();
    rod(c, [0, 0, 0], [0, -0.46, 0], 0.024, C.bracket, { tile: 'plain' });
    c.cyl(0.09, 0.07, 0.07, { at: [0, -0.49, 0], color: C.dark, tile: 'rubber', sides: 6 });
    const plug = part(stage, g, c, [0.5, 0.95, -0.24]);
    const lag = new Lag(plug, 1, 36, 1.6, 1.2);
    return {
      object: g,
      update: (dt, m) => {
        lag.step(dt, m);
        const v = slosh.fade(dt, 0.5);
        g.rotation.z = Math.sin(m.t * 30) * 0.07 * v;
      },
    };
  },
};

// ───────────── one of one ─────────────

const drop = new Cue();
const speakers: ItemDef = {
  id: 'speakers', slot: 'back', name: 'Residents’ association PA', grade: 'oneoff', blurb: 'Bought for announcements. Announcements were not what happened.',
  trait: { text: 'Soup drops the bass: 5 beats, each 1.3× tool damage and a shove to everything within 4 m.' },
  back: {
    cd: 22,
    soup: (g) => {
      for (let i = 0; i < 5; i++)
        g.after(i * 0.345, () => {
          const { x, z } = g.hero;
          drop.fire();
          g.fx.ring(x, z, 4, i % 2 ? 0xff6fae : 0xf2ba2e, 0.3);
          g.blast(x, z, 4, 'hero', g.base() * 1.3, { push: 6, via: 'implant' });
          g.impact(0.3);
        });
    },
  },
  model: (stage) => {
    const g = root(stage, harness(new Shape()));
    const cones: THREE.Mesh[] = [];
    const cab = (parent: THREE.Object3D, w: number, h: number, d: number, at: V3, rot: V3, color: number, drivers: [number, number, number][]) => {
      const s = new Shape().box(w, h, d, { at: [0, h / 2, 0], color, tile: 'grime', uv: 2 });
      // a pale baffle, so the drivers show from across a courtyard
      s.quad([w * 0.46, h * 0.06, -d / 2 - 0.012], [-w * 0.46, h * 0.06, -d / 2 - 0.012], [-w * 0.46, h * 0.94, -d / 2 - 0.012], [w * 0.46, h * 0.94, -d / 2 - 0.012], { color: 0xc99a48, tile: 'canvas' });
      const m = part(stage, parent, s, at, rot);
      for (const [x, y, r] of drivers) {
        // surround, then the paper cone going in, then the cap
        const c = disc(new Shape(), r, 0x24262a, { at: [0, 0, -0.03], rot: [0, Math.PI, 0], sides: 10 });
        c.geo(new THREE.CylinderGeometry(0.0001, r * 0.78, 0.09, 8, 1, true), { at: [0, 0, -0.07], rot: [-Math.PI / 2, 0, 0], color: 0x5a4a50, top: 0xf0dcb0, tile: 'plain' });
        cones.push(part(stage, m, c, [x, y, -d / 2 - 0.02]));
      }
      return m;
    };
    const a = cab(g, 0.98, 0.72, 0.42, [0, -0.46, -0.28], [0, 0, 0], 0x6d4a62, [[0, 0.36, 0.3]]);
    a.add(stage.mesh(new Shape().box(1.02, 0.09, 0.46, { at: [0, 0.6, 0], color: C.bracket, tile: 'plain' })));
    const b = cab(a, 0.74, 0.54, 0.36, [0.1, 0.72, 0.02], [0, 0.16, -0.05], 0x46586e, [[-0.17, 0.27, 0.15], [0.17, 0.27, 0.15]]);
    const c = cab(b, 0.46, 0.4, 0.3, [-0.12, 0.54, 0.02], [0, -0.3, 0.09], 0x8a5a3c, [[0, 0.2, 0.14]]);
    b.add(stage.mesh(new Shape().box(0.1, 0.05, 0.02, { at: [0, 0.48, -0.19], color: 0xff6fae, tile: 'plain', glow: 1 })));
    const lb = new Lag(b, -1, 150, 6, 0.25);
    const lc = new Lag(c, -1, 120, 5, 0.35);
    return {
      object: g,
      update: (dt, m) => {
        const v = drop.fade(dt, 0.28);
        lb.step(dt, m);
        lc.step(dt, m);
        // it never quite stops nodding along
        const beat = Math.max(0, Math.sin(m.t * 9.1)) ** 6;
        for (let i = 0; i < cones.length; i++) cones[i].scale.setScalar(1 + beat * 0.06 * (i % 2 ? 0.6 : 1) + v * 0.3);
        b.position.y = 0.72 + v * 0.08;
        c.position.y = 0.54 + v * 0.14;
      },
    };
  },
};

const slam = new Cue();
const doors: ItemDef = {
  id: 'liftdoors', slot: 'back', name: 'Swing doors, floor 19', grade: 'oneoff', from: 2, blurb: 'Push. Pull. The notice was removed for being unhelpful.',
  trait: { text: 'Soup throws the doors open: 2.5× tool damage and dizziness within 3.5 m, and every gadget and dodge is ready again.' },
  back: {
    cd: 26,
    soup: (g) => {
      const h = g.hero;
      slam.fire();
      g.fx.ring(h.x, h.z, 3.5, 0xffb060);
      puff(g, 'dust', h.x, h.z, 1, 6, 0.7);
      for (const f of g.foesIn(h.x, h.z, 3.5)) {
        const [dx, dz] = away(g, f);
        g.hurtFoe(f, g.base() * 2.5, dx, dz, { via: 'implant', push: 8, daze: 1.2 });
      }
      for (let i = 0; i < 3; i++) h.deviceCd[i] = 0;
      h.dodgeCd = 0;
      // more than any legs hold; the next step trims it to fit
      h.charges = 9;
      g.impact(0.5);
    },
  },
  model: (stage) => {
    const s = harness(new Shape());
    s.box(0.2, 1.5, 0.14, { at: [0, 0.3, -0.12], color: C.iron, tile: 'steel' });
    for (const y of [-0.2, 0.3, 0.8]) s.box(0.3, 0.1, 0.18, { at: [0, y, -0.14], color: C.bracket, tile: 'plain' });
    const g = root(stage, s);
    const leafDoor = (x: number) => {
      const d = new Shape();
      const W = 0.8;
      d.box(W, 1.55, 0.09, { at: [(W / 2) * x, 0, 0], color: 0x6d8a74, top: 0x8fae94, tile: 'door', uv: 0 });
      d.box(W - 0.08, 0.24, 0.11, { at: [(W / 2) * x, -0.62, 0], color: C.steel, tile: 'steel' });
      // porthole, lit from a corridor that isn't there
      d.cyl(0.23, 0.23, 0.12, { at: [(W / 2 + 0.02) * x, 0.36, 0], rot: [Math.PI / 2, 0, 0], color: C.pale, tile: 'steel', sides: 9 });
      d.cyl(0.17, 0.17, 0.14, { at: [(W / 2 + 0.02) * x, 0.36, 0], rot: [Math.PI / 2, 0, 0], color: 0xffc878, tile: 'plain', sides: 8, glow: 1 });
      d.box(0.1, 0.34, 0.15, { at: [(W - 0.12) * x, -0.08, 0], color: C.brass, tile: 'steel' });
      return part(stage, g, d, [0.09 * x, 0.34, -0.2], [0, 0.55 * x, 0]);
    };
    const l = leafDoor(1);
    const r = leafDoor(-1);
    const sl = new Spring(0.55, 50, 4);
    const sr = new Spring(0.55, 42, 4);
    let was = 0;
    return {
      object: g,
      update: (dt, m) => {
        const v = slam.fade(dt, 0.5);
        const hot = Math.max(m.dodge, m.hit);
        if (hot > was + 0.4) (sl.kick(7), sr.kick(6));
        was = hot;
        // folded back at speed, spread at rest, flung forwards on soup
        const go = Math.min(1, m.speed / 5);
        const goal = 0.45 + go * 0.5 + Math.sin(m.t * 12) * 0.12 * go - v * 1.5;
        l.rotation.y = sl.step(goal, dt);
        r.rotation.y = -sr.step(goal + Math.sin(m.t * 1.3) * 0.05, dt);
      },
    };
  },
};

const grab = new Cue();
const crane: ItemDef = {
  id: 'cranejib', slot: 'back', name: 'Roof crane, folded', grade: 'oneoff', from: 3, blurb: 'Safe working load: one piano, or everyone who has annoyed you.',
  trait: { text: 'Soup drops the hook on the 4 furthest foes within 10 m and sets them down at your feet: 2× tool damage, dizzy for 1.5 s.' },
  back: {
    cd: 20,
    soup: (g) => {
      const h = g.hero;
      grab.fire();
      const far = g.foesIn(h.x, h.z, 10).filter((f) => f.def.role !== 'boss' && f.def.mass !== Infinity && g.land.sight(h.x, h.z, f.x, f.z));
      far.sort((a, b) => Math.hypot(b.x - h.x, b.z - h.z) - Math.hypot(a.x - h.x, a.z - h.z));
      far.slice(0, 4).forEach((f, i) => {
        g.after(0.1 * i, () => {
          if (f.dead) return;
          const [dx, dz, d] = away(g, f);
          g.fx.beam(h.x, h.y + 3, h.z, f.x, f.y + f.h * 0.7, f.z, 0xf2ba2e, 0.18, 0.09);
          g.afflict(f, 'dizzy', 1.5);
          g.hurtFoe(f, g.base() * 2, -dx, -dz, { via: 'implant', push: 0 });
          // carried over in three goes, so it's seen and walls still count
          const go = Math.max(0, d - 1.7 - (i % 2) * 0.4);
          for (let k = 0; k < 3; k++) g.after(k * 0.07, () => !f.dead && ((f.kx = (-dx * go) / 0.33), (f.kz = (-dz * go) / 0.33)));
          g.fx.burst('spark', f.x, f.y + 1, f.z, { power: 0.4 });
        });
      });
      g.impact(0.3);
    },
  },
  model: (stage) => {
    const s = harness(new Shape());
    s.box(0.44, 0.7, 0.26, { at: [0, 0, -0.18], color: 0x7a6a34, tile: 'rust' });
    s.cyl(0.2, 0.2, 0.12, { at: [0, 0.4, -0.22], color: C.iron, tile: 'steel', sides: 7 });
    const g = root(stage, s);
    const j = new Shape();
    // mast up, jib forwards over the head, counterweight behind
    const Y = 0xd8a428;
    rod(j, [-0.1, 0, 0], [-0.07, 1.1, -0.04], 0.045, Y, { tile: 'grime' });
    rod(j, [0.1, 0, 0], [0.07, 1.1, -0.04], 0.045, Y, { tile: 'grime' });
    for (let i = 0; i < 3; i++) rod(j, [i % 2 ? 0.1 : -0.1, 0.08 + i * 0.33, 0], [i % 2 ? -0.08 : 0.08, 0.4 + i * 0.33, -0.03], 0.032, Y, { tile: 'grime' });
    const top = (k: number): V3 => [0, 1.36 + k * 0.1, -0.05 + k * 1.75];
    const low = (k: number, x: number): V3 => [x * (0.13 - k * 0.09), 1.1 + k * 0.32, -0.05 + k * 1.75];
    rod(j, top(0), top(1), 0.045, Y, { tile: 'grime' });
    for (const x of [-1, 1]) rod(j, low(0, x), low(1, x), 0.04, Y, { tile: 'grime' });
    for (let i = 0; i < 5; i++) rod(j, i % 2 ? top(i / 5) : low(i / 5, i % 4 ? 1 : -1), i % 2 ? low((i + 1) / 5, 1) : top((i + 1) / 5), 0.032, Y, { tile: 'grime' });
    rod(j, [0, 1.36, -0.05], [0, 1.2, -0.66], 0.05, Y, { tile: 'grime' });
    j.box(0.42, 0.38, 0.26, { at: [0, 1.1, -0.68], color: C.concrete, tile: 'concrete' });
    j.box(0.12, 0.12, 0.12, { at: [0, 1.56, 1.72], color: 0xff5a48, tile: 'plain', glow: 1 });
    const jib = part(stage, g, j, [0, 0.42, -0.22]);
    const k = new Shape();
    rod(k, [0, 0, 0], [0, -0.5, 0], 0.024, C.dark, { tile: 'plain' });
    k.box(0.15, 0.16, 0.1, { at: [0, -0.55, 0], color: C.red, tile: 'plain' });
    rods(k, [[0, -0.6, 0], [0, -0.72, 0], [0.1, -0.84, 0], [-0.02, -0.92, 0], [-0.12, -0.84, 0]], 0.036, C.steel);
    const hook = part(stage, jib, k, [0, 1.44, 1.6]);
    const lag = new Lag(hook, 1, 22, 1.4, 1);
    const slew = new Spring(0, 24, 3.5);
    return {
      object: g,
      update: (dt, m) => {
        const v = grab.fade(dt, 0.8);
        lag.step(dt, m);
        // the jib is late for every corner
        jib.rotation.y = Math.max(-0.7, Math.min(0.7, slew.step(-m.turn * 0.12 + Math.sin(m.t * 0.7) * 0.12, dt)));
        jib.rotation.x = -0.12 + v * 0.3;
        hook.scale.y = 1 + v * 1.2;
      },
    };
  },
};

export const ODD_BACKS: ItemDef[] = [fieldkitchen, letterboxes, wardrobe, fan, bath, speakers, doors, crane];
