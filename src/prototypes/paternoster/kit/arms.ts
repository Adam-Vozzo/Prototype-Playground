/**
 * Bolt-on left arms: each one is a different way to finish a combo. Origin at the elbow, hanging along -Y.
 *
 * The finisher's own swing does the hitting; `effect` runs on the same frame and makes it an event of its own. Extras
 * are dealt as 'implant' so that no trait can set off another. The work mitten (×1.7 in half a second) is the yardstick.
 */
import { clamp as limit, dist, Spring } from '../core/math';
import type { Foe, Game, ItemDef } from '../core/types';
import type { Pickup } from '../sim/game';
import { Shape } from '../look/mesh';
import * as THREE from 'three';
import { ALONG_X, ALONG_Z, C, Carry, clamp, Clock, Dangle, drag, group, heavy, inFan, inLane, knock, Pulse, put, SIDE } from './held';

// Fired by effect(), read by the model, so the metal moves on the frame it lands.
const mitt = new Pulse(0.3);
const piston = new Pulse(0.45);
const jaws = new Pulse(0.5);
let lampAt = 0;
const drill = new Pulse(0.7);
const plates = new Pulse(0.5);
const canopy = new Pulse(0.8);
const shield = new Clock();
const reel = new Pulse(0.7);
const magnet = new Pulse(0.8);
const flap = new Pulse(0.6);
const bell = new Pulse(1.6);
const fridge = new Pulse(0.9);
const spring = new Pulse(0.6);

/** The elbow socket: a short stump and the bright clamp that holds the wrong thing on. */
const socket = (r = 0.085, color: number = C.iron): Shape => clamp(new Shape().cyl(r * 0.85, r, 0.14, { at: [0, -0.05, 0], color, tile: 'steel', sides: 6 }), -0.13, r + 0.035, 0.08);
const boss = (f: Foe): boolean => f.def.role === 'boss';
const ahead = (g: Game, d: number): [number, number] => [g.hero.x + Math.sin(g.hero.yaw) * d, g.hero.z + Math.cos(g.hero.yaw) * d];

export const ARMS: ItemDef[] = [
  {
    id: 'mitt', slot: 'arm', name: 'Work mitten', grade: 'issue', blurb: 'One size fits nobody.',
    arm: {
      stuff: 'cloth',
      finisher: { shape: 'jab', dmg: 1.7, reach: 2.2, arc: 100, hitAt: 0.16, end: 0.5, step: 0.9, push: 9, daze: 0.35 },
      effect: (g, _x, _z, hit) => {
        mitt.fire();
        for (const f of hit) g.fx.burst('dust', f.x, f.y + f.h * 0.6, f.z, { dx: Math.sin(g.hero.yaw), dz: Math.cos(g.hero.yaw), power: 0.5, n: 4 });
      },
    },
    model: (stage) => {
      const s = new Shape();
      s.cyl(0.075, 0.09, 0.2, { at: [0, -0.1, 0], color: 0x8a94a0, tile: 'knit', sides: 6 });
      s.cyl(0.13, 0.11, 0.09, { at: [0, -0.22, 0], color: C.cream, top: C.white, tile: 'fur', sides: 7 });
      s.box(0.21, 0.25, 0.16, { at: [0, -0.37, 0.01], color: 0xb98d52, top: C.pale, tile: 'leather', taper: [0.86, 0.86] });
      s.box(0.19, 0.08, 0.14, { at: [0, -0.52, 0.01], rot: [Math.PI, 0, 0], color: 0xb98d52, tile: 'leather', taper: [0.7, 0.7] });
      s.box(0.09, 0.19, 0.1, { at: [-0.12, -0.36, 0.05], rot: [0, 0, 0.5], color: 0xb98d52, tile: 'leather', taper: [0.8, 0.8] });
      s.box(0.12, 0.13, 0.02, { at: [0, -0.4, 0.095], color: C.oxblood, tile: 'leather' });
      const o = stage.mesh(s);
      const carry = new Carry(o, 0.35, 0.2);
      o.scale.setScalar(1.2);
      return {
        object: group(o),
        update: (dt, m) => {
          const k = mitt.step(dt);
          carry.step(dt, m, k);
          o.scale.setScalar(1.2 + k * k * 0.7);
        },
      };
    },
  },
  {
    id: 'piston', slot: 'arm', name: 'Piston fist', grade: 'issue', from: 1, blurb: 'Off the lift doors. Still closes them.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'jab', dmg: 1.95, reach: 2.7, arc: 50, hitAt: 0.15, end: 0.5, step: 0.9, push: 17, daze: 0.5 },
      effect: (g, _x, _z, hit) => {
        piston.fire();
        const h = g.hero;
        const [sx, sz] = [Math.sin(h.yaw), Math.cos(h.yaw)];
        g.fx.beam(h.x + sx, h.y + 1, h.z + sz, h.x + sx * 5, h.y + 1, h.z + sz * 5, 0xfff0c8, 0.1, 0.22);
        g.fx.burst('steam', h.x + sx * 0.6, h.y + 1.1, h.z + sz * 0.6, { dx: -sx, dz: -sz, power: 0.6, n: 6 });
        for (const f of inLane(g, 5, 1.3)) if (!hit.includes(f)) knock(g, f, heavy(g, 1.2), h.x, h.z, { push: 12 });
      },
    },
    trait: { text: 'The blow carries on: ×1.2 to foes in a line up to 5 m away.' },
    model: (stage) => {
      const s = socket(0.09);
      s.box(0.27, 0.36, 0.27, { at: [0.02, -0.34, 0], color: C.yellow, top: 0xf6cc5a, tile: 'grime' });
      s.box(0.29, 0.08, 0.29, { at: [0.02, -0.46, 0], color: C.dark, tile: 'steel' });
      s.bar([0.2, -0.18, -0.06], [0.2, -0.46, -0.06], 0.045, { color: C.iron, tile: 'pipe', sides: 5 });
      s.cyl(0.07, 0.05, 0.08, { at: [0.2, -0.13, -0.06], color: C.oxblood, sides: 5 });
      const f = new Shape();
      f.cyl(0.075, 0.075, 0.44, { at: [0.02, 0.1, 0], color: C.chrome, tile: 'steel', sides: 6 });
      f.box(0.36, 0.2, 0.34, { at: [0.02, -0.16, 0], color: C.iron, top: C.zinc, tile: 'steel' });
      for (let i = 0; i < 4; i++) f.box(0.075, 0.1, 0.36, { at: [-0.115 + i * 0.09, -0.29, 0], color: C.oxblood, tile: 'steel' });
      f.box(0.1, 0.14, 0.12, { at: [-0.19, -0.16, 0.12], color: C.iron, tile: 'steel' });
      const fist = put(stage.mesh(f), 0, -0.44, 0);
      const all = group(stage.mesh(s), fist);
      const carry = new Carry(all, 0.45, 0.2);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = piston.step(dt);
          carry.step(dt, m, k);
          // out at once, back with a wheeze
          fist.position.y = -0.44 - 0.42 * k * k + Math.sin(m.t * 2.1) * 0.008;
        },
      };
    },
  },
  {
    id: 'lamppost', slot: 'arm', name: 'Street lamp', grade: 'issue', from: 1, blurb: 'Lights the way home for the whole street, repeatedly.',
    arm: {
      stuff: 'glass',
      finisher: { shape: 'sweep', dmg: 1.45, reach: 3.1, arc: 210, hitAt: 0.17, end: 0.52, step: 0.4, push: 8, daze: 0.9 },
      effect: (g, _x, _z, hit) => {
        const h = g.hero;
        lampAt = 1;
        g.fx.ring(h.x, h.z, 3.1, 0xffcf8a, 0.3);
        for (const f of hit) g.fx.burst('star', f.x, f.y + f.h, f.z, { power: 0.5, n: 3, color: 0xffe6a8 });
      },
    },
    trait: { text: 'A 210° sweep. Everyone it touches is dazzled for 0.9 s.' },
    model: (stage) => {
      const s = socket(0.085, C.navy);
      s.tube([[0, -0.12, 0], [0, -0.42, 0], [0.07, -0.6, 0.02], [0.24, -0.66, 0.04], [0.38, -0.5, 0.05]], 0.05, { color: C.navy, tile: 'steel', sides: 5, steps: 7 });
      s.cyl(0.075, 0.075, 0.06, { at: [0, -0.4, 0], color: C.cream, sides: 6 });
      const lantern = new Shape();
      lantern.cyl(0.23, 0.05, 0.12, { at: [0, 0.2, 0], rot: [Math.PI, 0, 0], color: C.navy, tile: 'steel', sides: 6 });
      lantern.cyl(0.05, 0.05, 0.09, { at: [0, 0.29, 0], color: C.navy, sides: 5 });
      for (let i = 0; i < 3; i++) lantern.box(0.38 - i * 0.02, 0.29, 0.03, { at: [0, 0.01, 0], rot: [0, (i * Math.PI) / 3, 0], color: C.navy });
      lantern.cyl(0.13, 0.13, 0.04, { at: [0, -0.15, 0], color: C.navy, sides: 6 });
      const glass = new Shape().cyl(0.18, 0.12, 0.27, { at: [0, 0.01, 0], color: C.lamp, top: 0xffe8b8, glow: 1, tile: 'plain', sides: 6 });
      const head = put(group(stage.mesh(lantern)), 0.38, -0.44, 0.05);
      const g = stage.mesh(glass);
      head.add(g);
      const sway = new Spring(0, 90, 5);
      return {
        object: group(stage.mesh(s), head),
        update: (dt, m) => {
          lampAt = Math.max(0, lampAt - dt * 2.5);
          head.rotation.z = sway.step(-m.vx * 0.05 - m.turn * 0.05, dt);
          head.rotation.x = m.speed * 0.03 * Math.sin(m.t * 6);
          const f = Math.sin(m.t * 1.7) * Math.sin(m.t * 4.3);
          g.scale.setScalar((f > 0.8 ? 0.9 : 1) + lampAt * 0.5);
        },
      };
    },
  },
  {
    id: 'digger', slot: 'arm', name: 'Digger grab', grade: 'issue', from: 1, blurb: 'Rated for half a tonne of anything that holds still.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'grab', dmg: 1.4, reach: 2.4, radius: 1.45, hitAt: 0.17, end: 0.58, step: 0.6, push: 0, daze: 0.5 },
      effect: (g) => {
        jaws.fire();
        const h = g.hero;
        const [px, pz] = ahead(g, 1.5);
        for (const f of inFan(g, h.x, h.z, h.yaw, 4.8, 120)) drag(f, px, pz, 3.2, 0.3);
        for (const a of [-0.7, 0, 0.7]) g.fx.burst('dust', h.x + Math.sin(h.yaw + a) * 3.6, g.land.heightAt(h.x + Math.sin(h.yaw + a) * 3.6, h.z + Math.cos(h.yaw + a) * 3.6) + 0.2, h.z + Math.cos(h.yaw + a) * 3.6, { dx: -Math.sin(h.yaw + a) * 2, dz: -Math.cos(h.yaw + a) * 2, power: 0.6, n: 5 });
        g.after(0.16, () => {
          g.blast(px, pz, 1.7, 'hero', g.base() * heavy(g, 0.6), { push: 0, via: 'implant' });
          g.fx.burst('chip', px, g.land.heightAt(px, pz) + 0.5, pz, { power: 0.7, n: 8 });
          g.impact(0.45);
        });
      },
    },
    trait: { text: 'Rakes in foes up to 4.8 m ahead, then bites the heap again for ×0.6.' },
    model: (stage) => {
      const s = socket(0.09);
      s.box(0.22, 0.2, 0.22, { at: [0, -0.26, 0], color: C.yellow, tile: 'grime' });
      s.cyl(0.05, 0.05, 0.34, { at: [0, -0.34, 0], rot: ALONG_Z, color: C.dark, sides: 5 });
      for (const k of [-1, 1]) s.bar([k * 0.16, -0.12, 0], [k * 0.2, -0.42, 0], 0.03, { color: C.chrome, tile: 'steel' });
      const half = new Shape();
      half.slab([[-0.02, 0.04], [0.16, 0.06], [0.29, -0.1], [0.27, -0.3], [0.08, -0.4], [0.0, -0.36], [0.15, -0.24], [0.13, -0.08]], 0.36, { color: 0xc98f1e, top: C.yellow, tile: 'grime' });
      for (const z of [-0.13, 0, 0.13]) half.box(0.05, 0.12, 0.06, { at: [0.03, -0.41, z], rot: [0, 0, -0.6], color: C.chrome, taper: 1.6 });
      const a = put(stage.mesh(half), 0.02, -0.36, 0);
      const b = put(stage.mesh(half.mirrored()), -0.02, -0.36, 0);
      const spr = new Spring(0.3, 300, 14);
      a.rotation.z = 0.3;
      b.rotation.z = -0.3;
      const all = group(stage.mesh(s), a, b);
      const carry = new Carry(all, 0.4, 0.3);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = jaws.step(dt);
          carry.step(dt, m, k);
          const open = spr.step(k > 0.6 ? 0 : k > 0 ? 0.6 : 0.3 + m.swing * 0.25, dt);
          a.rotation.z = open;
          b.rotation.z = -open;
        },
      };
    },
  },
  {
    id: 'coredrill', slot: 'arm', name: 'Core drill', grade: 'issue', from: 2, blurb: 'Goes through walls, floors and most excuses.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'jab', dmg: 0.45, reach: 2.6, arc: 60, hitAt: 0.13, end: 0.66, step: 1, push: 0, daze: 0.4 },
      effect: (g) => {
        drill.fire();
        const [x, z] = ahead(g, 1.5);
        const [dx, dz] = [Math.sin(g.hero.yaw), Math.cos(g.hero.yaw)];
        for (let i = 1; i <= 5; i++)
          g.after(i * 0.085, () => {
            g.fx.burst('spark', x, g.land.heightAt(x, z) + 1, z, { dx: -dx, dz: -dz, power: 0.5, n: 4 });
            for (const f of g.foesIn(x, z, 1.25)) g.hurtFoe(f, g.base() * heavy(g, i === 5 ? 0.6 : 0.36), dx, dz, { via: 'finisher', push: i === 5 ? 12 : 0, daze: 0.2 });
            g.impact(i === 5 ? 0.5 : 0.22, dx, dz);
          });
      },
    },
    trait: { text: 'Keeps turning: six bites in half a second, each its own chance of a crit.' },
    model: (stage) => {
      const s = socket(0.09);
      s.box(0.27, 0.2, 0.28, { at: [0.02, -0.24, 0], color: C.sage, top: 0xa3b69c, tile: 'grime' });
      s.box(0.09, 0.08, 0.26, { at: [0.2, -0.22, 0.08], color: C.rubber });
      s.cyl(0.21, 0.21, 0.08, { at: [0.02, -0.37, 0], color: C.yellow, tile: 'hazard', sides: 7 });
      const b = new Shape();
      b.cyl(0.2, 0.0001, 0.62, { at: [0, -0.31, 0], color: 0x7d858c, top: C.zinc, tile: 'steel', sides: 6 });
      // the thread: a flight that winds down to the point
      b.tube([[0.2, -0.02, 0], [0, -0.09, 0.19], [-0.17, -0.15, 0], [0, -0.22, -0.15], [0.13, -0.28, 0], [0, -0.35, 0.11], [-0.09, -0.41, 0], [0, -0.48, -0.06]], (t) => 0.055 - t * 0.02, { color: C.chrome, tile: 'steel', sides: 3, steps: 11 });
      const bit = put(stage.mesh(b), 0.02, -0.4, 0);
      let v = 0;
      const all = group(stage.mesh(s), bit);
      const carry = new Carry(all, 0.85, 0.3);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = drill.step(dt);
          carry.step(dt, m, k);
          v += ((k > 0 ? 46 : m.swing > 0 ? 14 : 1.2) - v) * Math.min(1, dt * 9);
          bit.rotation.y -= v * dt;
          bit.position.y = -0.4 - k * 0.16;
        },
      };
    },
  },
  {
    id: 'steampress', slot: 'arm', name: 'Laundry press', grade: 'issue', from: 2, blurb: 'Sharp creases guaranteed. Consent form in triplicate.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'slam', dmg: 1.35, reach: 2.1, radius: 1.3, hitAt: 0.17, end: 0.56, step: 0.6, push: 4, daze: 0.3 },
      effect: (g) => {
        plates.fire();
        const { x, z, yaw } = g.hero;
        const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
        for (let i = 1; i <= 4; i++) {
          const w = (i - 2.5) * 0.28;
          g.fx.burst('steam', x + Math.sin(yaw + w) * i, g.hero.y + 0.8, z + Math.cos(yaw + w) * i, { dx: dx * 2, dz: dz * 2, power: 0.9, n: 7 });
        }
        for (const f of inFan(g, x, z, yaw, 4.6, 75)) knock(g, f, heavy(g, 0.7), x, z, { push: 11, status: 'damp' });
      },
    },
    trait: { text: 'Lets out a 4.6 m cone of steam: ×0.7, a shove, and everyone in it is damp.' },
    model: (stage) => {
      const s = socket(0.09);
      s.cyl(0.07, 0.07, 0.38, { at: [0.03, -0.2, 0], rot: ALONG_Z, color: C.dark, tile: 'steel', sides: 5 });
      const lower = new Shape();
      lower.box(0.1, 0.56, 0.44, { at: [0, -0.31, 0], color: C.cream, tile: 'quilt' }).box(0.05, 0.6, 0.48, { at: [-0.07, -0.31, 0], color: C.wood, tile: 'plank' });
      const upper = new Shape();
      upper.box(0.1, 0.58, 0.46, { at: [0, -0.31, 0], color: C.zinc, top: C.chrome, tile: 'steel' });
      upper.box(0.1, 0.34, 0.2, { at: [0.09, -0.32, 0], color: C.oxblood, tile: 'grime' });
      upper.cyl(0.04, 0.04, 0.36, { at: [0.19, -0.5, 0], rot: ALONG_Z, color: C.yellow, sides: 5 });
      upper.cyl(0.05, 0.05, 0.14, { at: [0.13, -0.1, 0], color: C.brass, sides: 5 });
      const a = put(stage.mesh(lower), -0.03, -0.2, 0);
      const b = put(stage.mesh(upper), 0.08, -0.2, 0);
      // somebody's trousers are still in it
      const t = new Shape().slab([[-0.15, 0], [0.15, 0], [0.16, -0.34], [0.03, -0.34], [0, -0.1], [-0.03, -0.34], [-0.16, -0.34]], 0.04, { rot: SIDE, color: C.navy, top: 0x56708a, tile: 'canvas' });
      const legs = put(stage.mesh(t), 0.06, -0.72, 0);
      const dang = new Dangle(legs, 0.3, 3);
      b.rotation.z = 0.55;
      const spr = new Spring(0.55, 340, 13);
      const all = group(stage.mesh(s), a, b, legs);
      const carry = new Carry(all, 0.35, 0.15);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = plates.step(dt);
          carry.step(dt, m, k);
          b.rotation.z = Math.max(0.02, spr.step(k > 0.5 ? 0.02 : 0.55 + m.swing * 0.35, dt));
          dang.step(dt);
        },
      };
    },
  },
  {
    id: 'brolly', slot: 'arm', name: 'Storm umbrella', grade: 'offbook', from: 1, blurb: 'Lost property. Finders weepers.',
    arm: {
      stuff: 'cloth',
      finisher: { shape: 'spin', dmg: 1.35, reach: 2.9, hitAt: 0.13, end: 0.48, step: 0.3, push: 16, daze: 0.3 },
      effect: (g) => {
        canopy.fire();
        shield.set(g, 1);
        const { x, z } = g.hero;
        g.fx.ring(x, z, 3.2, C.cold, 0.3);
        g.fx.burst('splash', x, g.hero.y + 1.2, z, { power: 0.8, n: 12 });
      },
    },
    trait: {
      text: 'Snaps open all round. For 1 s no shot gets within 3 m of you.',
      hooks: {
        tick(g) {
          if (!shield.on(g)) return;
          for (const s of g.shots) {
            if (s.from !== 'foe' || s.dead || dist(s.x, s.z, g.hero.x, g.hero.z) > 3) continue;
            s.dead = true;
            g.fx.burst('splash', s.x, s.y, s.z, { power: 0.4, n: 5 });
          }
        },
      },
    },
    model: (stage) => {
      const s = socket(0.075, C.dark);
      s.bar([0, -0.1, 0], [0, -0.78, 0], 0.028, { color: C.chrome, tile: 'steel', sides: 5 });
      s.cyl(0.05, 0.0001, 0.1, { at: [0, -0.8, 0], color: C.yellow, sides: 5 });
      // eight panels, one patched, one missing; ribs all the way round
      const c = new Shape();
      const n = 8;
      const pt = (i: number, r: number, y: number): readonly [number, number, number] => [Math.sin((i / n) * Math.PI * 2) * r, y, Math.cos((i / n) * Math.PI * 2) * r];
      const tip = pt(0, 0, -0.76);
      for (let i = 0; i < n; i++) {
        c.bar(tip, pt(i, 0.45, -0.38), 0.018, { color: C.chrome, sides: 3 });
        if (i === 6) continue;
        const color = i === 2 ? C.yellow : i % 2 ? C.navy : C.cream;
        const [a, b, q] = [pt(i, 0.44, -0.38), pt(i + 1, 0.44, -0.38), pt(i + 0.5, 0.34, -0.44)];
        // outside, then inside
        c.quad(tip, b, q, a, { color, tile: 'canvas' }).quad(tip, a, q, b, { color, tile: 'canvas' });
      }
      const cloth = stage.mesh(c);
      const spr = new Spring(1, 220, 11);
      const all = group(stage.mesh(s), cloth);
      const carry = new Carry(all, 0.6, 0.35);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = canopy.step(dt);
          carry.step(dt, m, k);
          const w = spr.step(k > 0.15 ? 2 : 1 - Math.min(0.3, m.speed * 0.05), dt);
          cloth.scale.set(w, limit(1.4 - w * 0.4, 0.5, 1.15), w);
          cloth.position.y = -0.76 * (1 - cloth.scale.y);
          cloth.rotation.y += dt * 16 * k;
        },
      };
    },
  },
  {
    id: 'letterbox', slot: 'arm', name: 'Letterbox jaw', grade: 'offbook', from: 1, blurb: 'No junk mail. It means it.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'grab', dmg: 1.75, reach: 2.3, radius: 1.2, hitAt: 0.15, end: 0.54, step: 0.8, push: 5, daze: 0.4 },
      effect: (g, x, z, hit) => {
        flap.fire();
        g.fx.burst('paper', x, g.hero.y + 0.9, z, { power: 0.6, n: 7 });
        for (const f of hit) {
          if (f.dead || f.promoted || boss(f) || f.hp > f.hpMax * 0.3) continue;
          knock(g, f, (f.hp * 2) / g.base(), g.hero.x, g.hero.z);
          if (!f.dead) continue;
          g.dropLoot(f.x, f.z, { coupons: 1 });
          g.fx.burst('paper', f.x, f.y + 1, f.z, { power: 1, n: 14 });
          g.impact(0.6);
        }
      },
    },
    trait: { text: 'Swallows ordinary foes under 30% health whole, and posts you a coupon for each.' },
    model: (stage) => {
      const s = socket(0.09);
      const top = new Shape();
      top.box(0.4, 0.26, 0.4, { at: [0.03, -0.29, 0.02], color: 0x6d93aa, top: C.chalk, tile: 'grime' });
      top.box(0.45, 0.07, 0.47, { at: [0.03, -0.15, 0.03], color: C.navy, tile: 'grime' });
      top.box(0.28, 0.1, 0.03, { at: [0.03, -0.28, 0.23], color: C.cream, tile: 'notice' });
      for (let i = 0; i < 4; i++) top.cyl(0.05, 0.0001, 0.12, { at: [-0.1 + i * 0.087, -0.47, 0.18], color: C.white, sides: 4 });
      const jaw = new Shape();
      jaw.box(0.42, 0.14, 0.44, { at: [0.03, -0.1, 0.21], color: 0x6d93aa, tile: 'grime' });
      jaw.box(0.34, 0.03, 0.36, { at: [0.03, -0.025, 0.21], color: C.red });
      for (let i = 0; i < 3; i++) jaw.cyl(0.0001, 0.05, 0.12, { at: [-0.06 + i * 0.09, 0.03, 0.38], color: C.white, sides: 4 });
      jaw.box(0.3, 0.07, 0.03, { at: [0.03, -0.1, 0.44], color: C.brass, tile: 'steel' });
      // unopened
      jaw.box(0.24, 0.02, 0.17, { at: [0.12, 0.02, 0.3], rot: [0.2, 0.5, 0.1], color: C.white, tile: 'paper' });
      const lower = put(stage.mesh(jaw), 0, -0.45, -0.18);
      lower.rotation.x = 0.7;
      const spr = new Spring(0.7, 320, 12);
      const all = group(stage.mesh(s.add(top)), lower);
      const carry = new Carry(all, 0.75, 0.2);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = flap.step(dt);
          carry.step(dt, m, k);
          lower.rotation.x = Math.max(0.03, spr.step(k > 0.6 ? 0.02 : k > 0.2 ? 0.9 : 0.6 + m.swing * 0.5 + Math.sin(m.t * 1.3) * 0.06, dt));
        },
      };
    },
  },
  {
    id: 'drainsnake', slot: 'arm', name: 'Drain snake', grade: 'offbook', from: 2, blurb: 'Forty metres. Nobody has asked what is on the end.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'jab', dmg: 1.55, reach: 3.2, arc: 60, hitAt: 0.14, end: 0.5, step: 0.5, push: 0, daze: 0.4 },
      effect: (g, _x, _z, hit) => {
        const h = g.hero;
        reel.fire();
        let from: { x: number; y: number; z: number } = h;
        let f = hit.length ? hit.reduce((a, b) => (dist(a.x, a.z, h.x, h.z) < dist(b.x, b.z, h.x, h.z) ? a : b)) : g.nearest(h.x, h.z, 5);
        const been = new Set(hit.map((q) => q.id));
        const chain: Foe[] = [];
        for (let i = 0; i < 6 && f; i++) {
          g.fx.beam(from.x, from.y + 0.9, from.z, f.x, f.y + f.h * 0.5, f.z, 0xd4dcda, 0.22, 0.1);
          if (!been.has(f.id)) knock(g, f, heavy(g, 0.9), from.x, from.z, { daze: 0.4 });
          been.add(f.id);
          chain.push(f);
          from = f;
          f = g.nearest(from.x, from.z, 4, (q) => !been.has(q.id)) ?? null;
        }
        // reel them all in
        for (const q of chain) drag(q, h.x + Math.sin(h.yaw) * 1.6, h.z + Math.cos(h.yaw) * 1.6, 3.5, 0.4);
      },
    },
    trait: { text: 'Threads through up to 6 foes, 4 m apart, for ×0.9, then reels them all in.' },
    model: (stage) => {
      const s = socket(0.085);
      // a drum on its side, turned so you can see the coil
      const d = new Shape();
      d.cyl(0.31, 0.31, 0.05, { at: [-0.12, 0, 0], rot: ALONG_X, color: C.oxblood, tile: 'grime', sides: 8 });
      d.cyl(0.24, 0.24, 0.2, { at: [0, 0, 0], rot: ALONG_X, color: C.yellow, tile: 'cable', sides: 7 });
      const rim = new Shape();
      rim.torus(0.31, 0.04, { rot: [0, Math.PI / 2, 0], color: C.red, seg: 8, sides: 3 });
      rim.box(0.04, 0.6, 0.07, { color: C.oxblood }).box(0.04, 0.07, 0.6, { color: C.oxblood });
      rim.bar([0, 0.2, 0], [0.17, 0.2, 0], 0.04, { color: C.chrome });
      const drum = put(stage.mesh(d), 0.06, -0.36, 0.02);
      drum.rotation.y = -0.6;
      const wheel = put(stage.mesh(rim), 0.13, 0, 0);
      drum.add(wheel);
      const t = new Shape();
      t.tube([[0, 0, 0], [0.09, -0.1, 0.05], [-0.09, -0.2, 0.0], [0.08, -0.3, -0.04], [0, -0.4, 0]], 0.042, { color: C.chrome, tile: 'cable', sides: 4, steps: 6 });
      t.cyl(0.13, 0.0001, 0.16, { at: [0, -0.46, 0], color: C.brass, sides: 5 });
      const tail = put(stage.mesh(t), 0.05, -0.56, 0.22);
      const dang = new Dangle(tail, 0.4, 1.6);
      const all = group(stage.mesh(s), drum, tail);
      const carry = new Carry(all, 0.35, 0.25);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = reel.step(dt);
          carry.step(dt, m, k);
          wheel.rotation.x += dt * (k > 0 ? 30 * k : m.speed * 0.4);
          tail.scale.set(1, 1 + k * 0.7, 1);
          dang.step(dt);
        },
      };
    },
  },
  {
    id: 'scrapmagnet', slot: 'arm', name: 'Scrapyard magnet', grade: 'offbook', from: 2, blurb: 'Attracts metal, coins and complaints.',
    arm: {
      stuff: 'electric',
      finisher: { shape: 'grab', dmg: 1.35, reach: 2.4, radius: 1.6, hitAt: 0.16, end: 0.56, step: 0.4, push: 0, daze: 0.4 },
      effect: (g, x, z) => {
        magnet.fire();
        g.fx.ring(x, z, 6.5, 0x9fe8ff, 0.3);
        for (const f of g.foesIn(x, z, 6.5)) {
          if (dist(f.x, f.z, x, z) > 1.2) g.fx.beam(x, g.hero.y + 1, z, f.x, f.y + f.h * 0.6, f.z, 0x9fe8ff, 0.12, 0.05);
          drag(f, x, z, 5, 0.3);
        }
        const loose = (g as Game & { pickups?: Pickup[] }).pickups;
        for (const p of loose ?? []) {
          if (p.what === 'item' || dist(p.x, p.z, x, z) > 14) continue;
          p.x += (g.hero.x - p.x) * 0.8;
          p.z += (g.hero.z - p.z) * 0.8;
        }
        g.after(0.2, () => {
          g.blast(x, z, 1.9, 'hero', g.base() * heavy(g, 0.6), { push: 3, via: 'implant' });
          g.fx.burst('bolt', x, g.hero.y + 0.8, z, { power: 0.8, n: 10 });
          g.impact(0.5);
        });
      },
    },
    trait: { text: 'Drags in every foe within 6.5 m for ×0.6 more, and loose coupons and ammo from 14 m.' },
    model: (stage) => {
      const s = socket(0.085);
      s.box(0.12, 0.2, 0.12, { at: [0, -0.25, 0], color: C.yellow, tile: 'hazard' });
      const d = new Shape();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        d.bar([0, 0, 0], [Math.sin(a) * 0.24, -0.22, Math.cos(a) * 0.24], 0.025, { color: C.zinc, sides: 3 });
      }
      d.cyl(0.34, 0.34, 0.12, { at: [0.0, -0.27, 0], color: C.red, top: 0xdc5a44, tile: 'grime', sides: 9 });
      d.cyl(0.14, 0.18, 0.09, { at: [0, -0.18, 0], color: C.dark, sides: 6 });
      d.cyl(0.29, 0.29, 0.05, { at: [0, -0.35, 0], color: C.zinc, tile: 'steel', sides: 9 });
      // yesterday's catch
      d.box(0.08, 0.05, 0.3, { at: [0.27, -0.38, 0.05], rot: [0.3, 0.7, 0.2], color: C.chrome });
      d.lump(0.08, { at: [-0.14, -0.41, 0.12], color: C.brass }).box(0.05, 0.22, 0.05, { at: [-0.1, -0.45, -0.14], rot: [0.4, 0, 0.5], color: C.iron });
      const disc = put(stage.mesh(d), 0, -0.34, 0);
      const dang = new Dangle(disc, 0.45, 1.8);
      return {
        object: group(stage.mesh(s), disc),
        update: (dt) => {
          const k = magnet.step(dt);
          dang.step(dt);
          disc.scale.setScalar(1 + k * k * 0.35);
        },
      };
    },
  },
  {
    id: 'stairbell', slot: 'arm', name: 'Stairwell bell', grade: 'oneoff', from: 2, blurb: 'Rung for fires, floods and the end of the war. Any of them.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'slam', dmg: 0.9, reach: 2, radius: 1.4, hitAt: 0.18, end: 0.6, step: 0.5, push: 4, daze: 0.4 },
      effect: (g, x, z) => {
        bell.fire();
        [2.4, 3.8, 5.4].forEach((r, i) =>
          g.after(i * 0.17, () => {
            g.fx.ring(x, z, r, 0xf0c468, 0.4);
            for (const f of g.foesIn(x, z, r)) knock(g, f, heavy(g, 0.5), x, z, { push: 5, daze: 0.5 });
            g.impact(0.5 - i * 0.08);
          }),
        );
      },
    },
    trait: { text: 'Rings three times, out to 2.4, 3.8 and 5.4 m: ×0.5 and 0.5 s dizzy each.' },
    model: (stage) => {
      const s = socket(0.09, C.dark);
      s.box(0.34, 0.08, 0.12, { at: [0, -0.21, 0], color: C.wood, tile: 'plank' });
      const b = new Shape();
      b.lathe([[0.32, -0.46], [0.31, -0.4], [0.22, -0.3], [0.18, -0.12], [0.09, -0.02], [0, 0]], { color: 0xa87830, top: 0xf0c468, tile: 'steel', sides: 8 });
      b.cyl(0.28, 0.28, 0.02, { at: [0, -0.44, 0], color: C.rubber, sides: 8 });
      b.torus(0.33, 0.03, { at: [0, -0.45, 0], rot: [Math.PI / 2, 0, 0], color: 0xf0c468, seg: 8, sides: 3 });
      const body = stage.mesh(b);
      const clap = new Shape().bar([0, -0.2, 0], [0, -0.48, 0], 0.025, { color: C.dark, sides: 3 }).ball(0.085, { at: [0, -0.52, 0], color: C.dark, seg: 5 });
      const tongue = stage.mesh(clap);
      const hold = put(new THREE.Group(), 0, -0.22, 0);
      hold.add(body, tongue);
      const dang = new Dangle(hold, 0.5, 0.9);
      const dang2 = new Dangle(tongue, 0.35, 0.7);
      return {
        object: group(stage.mesh(s), hold),
        update: (dt, m) => {
          const k = bell.step(dt);
          dang.step(dt);
          dang2.step(dt);
          body.rotation.z = Math.sin(m.t * 30) * 0.28 * k * k;
          body.scale.setScalar(1 + 0.05 * k * Math.sin(m.t * 60));
        },
      };
    },
  },
  {
    id: 'icebox', slot: 'arm', name: 'Icebox', grade: 'oneoff', from: 3, blurb: 'Contents: one onion, one draught, dated.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'slam', dmg: 1.35, reach: 2.1, radius: 1.35, hitAt: 0.17, end: 0.55, step: 0.5, push: 4 },
      effect: (g) => {
        fridge.fire();
        const h = g.hero;
        const [x, z] = ahead(g, 1.6);
        g.fx.ring(x, z, 4.2, C.cold, 0.45);
        g.fx.burst('glass', x, g.hero.y + 0.8, z, { power: 0.8, n: 10 });
        for (const f of g.foesIn(x, z, 4.2)) {
          if (f.status.damp <= 0.05) {
            g.afflict(f, 'damp', 4);
            continue;
          }
          // already damp: freezes, and has to be soaked again
          f.status.damp = 0;
          knock(g, f, heavy(g, 0.9), h.x, h.z);
          if (!boss(f)) g.afflict(f, 'dizzy', 1.3 / Math.sqrt(Math.max(1, f.def.mass)));
          g.fx.burst('glass', f.x, f.y + f.h * 0.6, f.z, { power: 0.9, n: 9 });
        }
      },
    },
    trait: { text: 'Cold air for 4 m makes foes damp. Any already damp freeze for 1.3 s and take ×0.9.' },
    model: (stage) => {
      const s = socket(0.09);
      s.box(0.4, 0.62, 0.32, { at: [0.05, -0.48, -0.03], color: 0xb9b298, top: 0xd6cfb6, tile: 'enamel' });
      s.box(0.33, 0.52, 0.02, { at: [0.05, -0.48, 0.135], color: 0xa6e2f2, glow: 1, tile: 'ice' });
      s.box(0.33, 0.03, 0.05, { at: [0.05, -0.5, 0.14], color: C.zinc }).lump(0.08, { at: [0.08, -0.4, 0.14], color: C.pale });
      // the works, on the back
      for (let i = 0; i < 3; i++) s.box(0.3, 0.04, 0.04, { at: [0.05, -0.32 - i * 0.14, -0.21], color: C.dark });
      for (let i = 0; i < 3; i++) s.cyl(0.055, 0.0001, 0.18 - (i % 2) * 0.05, { at: [-0.08 + i * 0.13, -0.86, 0.04], color: 0xd8f2f8, glow: 0.4, tile: 'ice', sides: 4 });
      const d = new Shape();
      d.box(0.4, 0.19, 0.1, { at: [-0.2, 0.215, 0.05], color: 0xc6bfa6, top: 0xdcd5bc, tile: 'enamel' });
      d.box(0.4, 0.4, 0.1, { at: [-0.2, -0.1, 0.05], color: 0xc6bfa6, top: 0xdcd5bc, tile: 'enamel' });
      d.box(0.05, 0.1, 0.09, { at: [-0.35, 0.2, 0.13], color: C.iron, tile: 'steel' }).box(0.05, 0.22, 0.09, { at: [-0.35, -0.05, 0.13], color: C.iron, tile: 'steel' });
      d.box(0.14, 0.15, 0.02, { at: [-0.14, -0.06, 0.11], rot: [0, 0, 0.2], color: C.yellow, tile: 'notice' });
      const door = put(stage.mesh(d), 0.25, -0.48, 0.13);
      door.rotation.y = 0.5;
      const spr = new Spring(0.5, 130, 7);
      const all = group(stage.mesh(s), door);
      const carry = new Carry(all, 0.35, 0.2);
      return {
        object: group(all),
        update: (dt, m) => {
          const k = fridge.step(dt);
          carry.step(dt, m, k);
          door.rotation.y = limit(spr.step(k > 0.25 ? 2.1 : 0.45 + Math.abs(m.turn) * 0.05 + m.swing * 0.3, dt), 0, 2.4);
        },
      };
    },
  },
  {
    id: 'liftbuffer', slot: 'arm', name: 'Lift buffer', grade: 'oneoff', from: 3, blurb: 'The last thing a falling lift meets. Now it travels.',
    arm: {
      stuff: 'metal',
      finisher: { shape: 'jab', dmg: 1.6, reach: 2.4, arc: 90, hitAt: 0.16, end: 0.5, step: 0.8, push: 24, daze: 0.4 },
      effect: (g, _x, _z, hit) => {
        spring.fire();
        const h = g.hero;
        g.fx.ring(h.x + Math.sin(h.yaw) * 1.4, h.z + Math.cos(h.yaw) * 1.4, 1.8, 0xe9b232, 0.25);
        for (const f of hit) {
          if (f.def.mass === Infinity) continue;
          const d = dist(f.x, f.z, h.x, h.z) || 1;
          const [dx, dz] = [(f.x - h.x) / d, (f.z - h.z) / d];
          const go = 2.6 / Math.max(1, f.def.mass);
          const wall = g.land.ray(f.x, f.z, dx, dz, go + f.r + 0.4) < go + f.r + 0.3;
          g.after(0.13, () => {
            const mate = g.foesIn(f.x, f.z, 0.45).find((q) => q !== f && !hit.includes(q));
            if (!wall && !mate) return;
            if (mate) knock(g, mate, heavy(g, 1.5), f.x - dx, f.z - dz, { push: 14, daze: 1 });
            knock(g, f, heavy(g, 1.5), f.x - dx, f.z - dz, { daze: 1 });
            g.fx.burst('chip', f.x + dx * f.r, f.y + f.h * 0.5, f.z + dz * f.r, { dx: -dx, dz: -dz, power: 1, n: 12 });
            g.fx.burst('star', f.x, f.y + f.h, f.z, { power: 0.6, n: 4 });
            g.impact(0.8, dx, dz);
          });
        }
      },
    },
    trait: { text: 'Launches foes. Any that land on a wall or another foe take ×1.5 and are dizzy for 1 s.' },
    model: (stage) => {
      const s = socket(0.1, C.dark);
      s.cyl(0.17, 0.2, 0.14, { at: [0.02, -0.23, 0], color: C.sage, tile: 'grime', sides: 7 });
      const coil = new Shape();
      for (let i = 0; i < 4; i++) coil.cyl(0.19, 0.19, 0.045, { at: [0, -0.05 - i * 0.1, 0], rot: [0.16, 0, 0.1], color: i % 2 ? C.oxblood : C.red, tile: 'steel', sides: 7 });
      coil.cyl(0.07, 0.07, 0.4, { at: [0, -0.2, 0], color: C.chrome, tile: 'steel', sides: 5, open: true });
      const c = put(stage.mesh(coil), 0.02, -0.3, 0);
      const plate = new Shape().cyl(0.31, 0.31, 0.09, { at: [0, -0.05, 0], color: C.yellow, tile: 'hazard', sides: 9 }).cyl(0.2, 0.17, 0.07, { at: [0, -0.12, 0], color: C.dark, tile: 'rubber', sides: 7 });
      const p = put(stage.mesh(plate), 0.02, -0.7, 0);
      const spr = new Spring(1, 420, 9);
      const all = group(stage.mesh(s), c, p);
      const carry = new Carry(all, 0.6, 0.25);
      return {
        object: group(all),
        update: (dt, m) => {
          if (spring.v === 1) spr.kick(26);
          carry.step(dt, m, spring.step(dt));
          const k = limit(spr.step(1 - m.swing * 0.3, dt), 0.4, 2.2);
          c.scale.y = k;
          p.position.y = -0.3 - 0.4 * k;
        },
      };
    },
  },
];
