/** Standard-issue legs. */
import { Spring, TAU } from '../core/math';
import type { ItemDef } from '../core/types';
import { Shape, type V3 } from '../look/mesh';
import { C, part, rod, rods, root } from './worn';

const boots: ItemDef = {
  id: 'boots', slot: 'legs', name: 'Felt boots', grade: 'issue', blurb: 'Issued in 1961. Returned never.',
  legs: { dodge: 'roll', dist: 3.6, time: 0.34, cd: 1.2, safe: 0.26, gait: 'walk' },
  model: (stage) => {
    const s = new Shape();
    s.cyl(0.14, 0.12, 0.26, { at: [0, 0.07, -0.01], color: 0x5c5046, top: 0x6e6052, tile: 'fur', sides: 7 });
    s.cyl(0.155, 0.155, 0.07, { at: [0, 0.2, -0.01], color: 0xb5a684, tile: 'fur', sides: 7 });
    s.box(0.23, 0.12, 0.36, { at: [0, 0, 0.07], color: 0x584c42, tile: 'fur', taper: [0.8, 0.8] });
    s.box(0.26, 0.05, 0.42, { at: [0, -0.075, 0.07], color: 0x2c2826, tile: 'rubber' });
    s.box(0.25, 0.05, 0.05, { at: [0, 0.03, 0.12], color: C.bracket, tile: 'plain' });
    return { object: stage.mesh(s), right: stage.mesh(s) };
  },
};

const castors: ItemDef = {
  id: 'castors', slot: 'legs', name: 'Office chair base', grade: 'issue', blurb: 'From Rents and Permits. The clerk was still on it.',
  mods: { speed: 0.04 },
  legs: { dodge: 'skate', dist: 5, time: 0.46, cd: 1.35, safe: 0.24, gait: 'roll' },
  model: (stage) => {
    const s = new Shape();
    // seat and gas lift
    s.box(0.66, 0.13, 0.62, { at: [0, 0.64, 0], color: 0x8a4a56, top: 0xa8606a, tile: 'canvas', taper: 0.92 });
    s.box(0.7, 0.05, 0.66, { at: [0, 0.56, 0], color: C.bracket, tile: 'plain' });
    s.cyl(0.05, 0.05, 0.36, { at: [0, 0.4, 0], color: C.pale, tile: 'chrome', sides: 6 });
    s.cyl(0.1, 0.13, 0.16, { at: [0, 0.28, 0], color: C.dark, tile: 'plain', sides: 6 });
    rods(s, [[0.1, 0.54, 0.1], [0.44, 0.5, 0.16], [0.5, 0.52, 0.17]], 0.03, C.dark, { tile: 'plain' });
    const g = root(stage, s);
    const star = new Shape();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const p = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
      rod(star, p(0.06, 0.24), p(0.56, 0.17), 0.06, 0x3c444a, { r2: 0.04, sides: 4, tile: 'plain' });
      star.cyl(0.09, 0.09, 0.12, { at: p(0.56, 0.09), rot: [0, a + 0.6, Math.PI / 2], color: i % 2 ? C.dark : 0x4a5258, tile: 'rubber', sides: 7 });
    }
    const base = part(stage, g, star);
    const yaw = new Spring(0, 20, 2.2);
    let was = 0;
    return {
      object: g,
      update: (dt, m) => {
        if (m.dodge > was + 0.4) yaw.kick(9);
        was = m.dodge;
        base.rotation.y = yaw.step(-m.turn * 0.15, dt) + m.t * 0.05;
      },
    };
  },
};

const blocks: ItemDef = {
  id: 'blocks', slot: 'legs', name: 'Breeze-block shoes', grade: 'issue', blurb: 'Two per tenant. Do not go near the canal.',
  mods: { guard: 0.08, speed: -0.05 },
  trait: { text: 'Landing a dodge thumps everything within 2.2 m for 0.9× tool damage.' },
  legs: {
    dodge: 'hop', dist: 2.8, time: 0.4, cd: 1.5, safe: 0.32, gait: 'stomp',
    land: (g, x, z) => {
      g.fx.ring(x, z, 2.2, 0xc8c0b0, 0.25);
      g.fx.burst('dust', x, g.land.heightAt(x, z) + 0.1, z, { power: 0.8, n: 10 });
      g.blast(x, z, 2.2, 'hero', g.base() * 0.9, { push: 8, via: 'dodge' });
      g.impact(0.35);
    },
  },
  model: (stage) => {
    const s = new Shape();
    const W = 0.3;
    const D = 0.76;
    const H = 0.32;
    // two hollows through the top, toes to heel
    for (const x of [-1, 1]) s.box(0.07, H, D, { at: [((W - 0.07) / 2) * x, 0.06, 0.08], color: 0x8f8a80, top: C.concrete, tile: 'concrete' });
    for (const z of [-1, 0, 1]) s.box(W - 0.14, H, 0.09, { at: [0, 0.06, 0.08 + ((D - 0.09) / 2) * z], color: 0x8f8a80, top: C.concrete, tile: 'concrete' });
    s.box(W - 0.14, 0.02, D - 0.1, { at: [0, 0, 0.08], color: 0x3a3634, tile: 'plain' });
    // tied on
    s.box(W + 0.04, H + 0.04, 0.08, { at: [0, 0.06, 0.08], color: C.bracket, tile: 'plain' });
    s.cyl(0.11, 0.12, 0.2, { at: [0, 0.28, -0.02], color: 0x4a4440, tile: 'canvas', sides: 6 });
    s.box(0.26, 0.08, 0.08, { at: [0, 0.27, 0.1], rot: [0, 0, 0.4], color: C.bracket, tile: 'plain' });
    return { object: stage.mesh(s), right: stage.mesh(s) };
  },
};

const LIFT = 0.34;
const springs: ItemDef = {
  id: 'bedsprings', slot: 'legs', name: 'Bed springs', grade: 'issue', blurb: 'Out of a double. The other two are with a neighbour.',
  mods: { dodgeCd: 0.05 },
  legs: { dodge: 'hop', dist: 4.4, time: 0.52, cd: 1.35, safe: 0.4, gait: 'bounce', lift: LIFT },
  model: (stage) => {
    const H = LIFT + 0.1;
    const one = () => {
      const g = root(stage, new Shape().box(0.24, 0.08, 0.26, { at: [0, 0.03, 0.01], color: C.bracket, tile: 'plain' }).cyl(0.09, 0.1, 0.14, { at: [0, 0.11, 0], color: C.iron, tile: 'steel', sides: 5 }));
      const s = new Shape();
      // one long wire, three turns, wider at the bottom so you can see it from above
      const N = 17;
      const p = (i: number): V3 => {
        const k = i / N;
        const a = k * TAU * 2.9;
        const r = 0.11 + k * 0.17;
        return [Math.sin(a) * r, -k * H, Math.cos(a) * r];
      };
      for (let i = 0; i < N; i++) rod(s, p(i), p(i + 1), 0.036, 0x4d545c, { tile: 'plain' });
      return { g, coil: part(stage, g, s) };
    };
    const l = one();
    const r = one();
    const sl = new Spring(1, 240, 7);
    const sr = new Spring(1, 240, 7);
    let was = 0;
    return {
      object: l.g, right: r.g,
      update: (dt, m) => {
        const go = Math.min(1, m.speed / 4);
        const hop = m.dodge > was + 0.4;
        was = m.dodge;
        if (hop) (sl.kick(12), sr.kick(12));
        const b = Math.sin(m.t * 12);
        l.coil.scale.y = Math.max(0.4, sl.step(1 + b * 0.22 * go + Math.sin(m.t * 2.2) * 0.02, dt));
        r.coil.scale.y = Math.max(0.4, sr.step(1 - b * 0.22 * go + Math.sin(m.t * 2.2) * 0.02, dt));
      },
    };
  },
};

const HIGH = 0.6;
const stilts: ItemDef = {
  id: 'railingstilts', slot: 'legs', name: 'Balcony railing stilts', grade: 'issue', from: 2, blurb: 'Tenants are asked not to lean on you.',
  mods: { speed: 0.08 },
  legs: { dodge: 'dash', dist: 4.8, time: 0.26, cd: 1.45, safe: 0.2, gait: 'stilt', lift: HIGH },
  model: (stage) => {
    const H = HIGH + 0.1;
    const s = new Shape();
    // a length of railing on end: two posts, a curl of handrail for a foot, bars between
    const P = 0x5f8a94;
    rod(s, [0, 0.12, -0.19], [0, -H + 0.02, -0.16], 0.045, P, { tile: 'grime', sides: 4 });
    rod(s, [0, 0.12, 0.19], [0, -H + 0.02, 0.16], 0.045, P, { tile: 'grime', sides: 4 });
    for (let i = 0; i < 4; i++) rod(s, [0, -0.06 - i * 0.16, -0.18], [0, -0.06 - i * 0.16, 0.18], 0.032, 0x86aab0, { tile: 'grime' });
    // handrail foot, curled up at the toe
    rods(s, [[0, -H + 0.04, -0.26], [0, -H + 0.04, 0.3], [0, -H + 0.12, 0.42], [0, -H + 0.24, 0.42], [0, -H + 0.27, 0.32]], 0.06, 0x7a4836, { tile: 'plank', sides: 4 });
    s.box(0.2, 0.09, 0.46, { at: [0, 0.03, 0], color: C.bracket, tile: 'plain' });
    s.box(0.18, 0.12, 0.3, { at: [0, 0.1, 0.03], color: 0x4a4440, tile: 'leather', taper: 0.8 });
    return { object: stage.mesh(s), right: stage.mesh(s) };
  },
};

export const ISSUE_LEGS: ItemDef[] = [boots, castors, blocks, springs, stilts];
