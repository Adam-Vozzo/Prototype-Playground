/**
 * Things to hit with. Origin in the fist, shaft along +Y (see hero/frame.ts).
 *
 * The wrench is the yardstick: ×1 every 0.33 s, 2 m, 120°. Quick tools are short, long tools are narrow, slams are slow,
 * and each keeps to within a fifth of the wrench on one foe unless its trait or its clumsiness pays for the difference.
 */
import * as THREE from 'three';
import { dist, Spring } from '../core/math';
import type { ItemDef } from '../core/types';
import { extra } from './yard';
import { Shape } from '../look/mesh';
import { ALONG_Z, C, clamp, Clock, Dangle, drag, group, knock, Pulse, put, SIDE } from './held';

/** Handle: from below the fist to `top`, with something bright to hold. */
const shaft = (top: number, r: number, color: number, o: { from?: number; tile?: 'plank' | 'steel' | 'grime' | 'pipe'; grip?: number } = {}): Shape => {
  const from = o.from ?? -0.2;
  const s = new Shape().bar([0, from, 0], [0, top, 0], r, { color, tile: o.tile ?? 'grime', sides: 5 });
  return s.cyl(r + 0.022, r + 0.022, 0.2, { at: [0, 0, 0], color: o.grip ?? C.rubber, tile: 'rubber', sides: 5 });
};

// State a trait shares with its model.
const valve = { turned: 0, gust: new Pulse(0.5) };
const fan = { k: 0, idle: 0 };
const stopButton = { press: new Pulse(0.35), wait: new Clock() };
const board = new Pulse(0.4);
const cup = new Pulse(0.3);
let mopAt = -1;
let weightAt = -1;
let boardAt = -1;

export const TOOLS: ItemDef[] = [
  {
    id: 'wrench', slot: 'tool', name: 'Pipe wrench', grade: 'issue',
    blurb: 'Yours. Everything else in the building belongs to the building.',
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'sweep', dmg: 1, reach: 2, arc: 120, hitAt: 0.1, end: 0.32, step: 0.5, push: 3 },
        { shape: 'sweep', dmg: 1, reach: 2, arc: 120, hitAt: 0.1, end: 0.34, step: 0.5, push: 3 },
      ],
    },
    model: (stage) => {
      const s = new Shape();
      s.box(0.075, 0.86, 0.12, { at: [0, 0.2, 0], color: C.red, top: 0xd85a40, tile: 'grime', taper: [1.2, 1.25] });
      s.cyl(0.05, 0.05, 0.05, { at: [0, -0.24, 0], rot: [0, 0, Math.PI / 2], color: C.dark, sides: 6 });
      // fixed jaw, then the hook that slides up and down over it
      s.slab([[-0.13, 0.58], [0.12, 0.6], [0.3, 0.7], [0.3, 0.79], [-0.02, 0.77], [-0.13, 0.86]], 0.13, { rot: SIDE, color: C.zinc, tile: 'steel' });
      s.slab([[-0.13, 0.86], [-0.06, 0.8], [-0.02, 1.0], [0.16, 1.0], [0.34, 0.9], [0.36, 1.02], [0.2, 1.16], [-0.06, 1.14]], 0.11, { rot: SIDE, color: C.chrome, tile: 'steel' });
      s.cyl(0.085, 0.085, 0.09, { at: [0, 0.55, -0.02], color: C.brass, tile: 'steel', sides: 7 });
      return { object: stage.mesh(s) };
    },
  },
  {
    id: 'beater', slot: 'tool', name: 'Carpet beater', grade: 'issue', from: 1,
    blurb: 'Forty years of Sunday mornings. The carpets confessed.',
    mods: { crit: 0.05 },
    tool: {
      stuff: 'wood',
      swings: [
        { shape: 'sweep', dmg: 0.65, reach: 1.9, arc: 130, hitAt: 0.07, end: 0.24, step: 0.35, push: 2 },
        { shape: 'sweep', dmg: 0.65, reach: 1.9, arc: 130, hitAt: 0.07, end: 0.24, step: 0.35, push: 2 },
        { shape: 'sweep', dmg: 0.85, reach: 2, arc: 150, hitAt: 0.09, end: 0.3, step: 0.5, push: 5 },
      ],
    },
    model: (stage) => {
      const s = shaft(0.62, 0.035, C.pale, { grip: C.oxblood });
      clamp(s, 0.5, 0.065, 0.12);
      // one cane, knotted round on itself
      for (const [x, y, z] of [[-0.16, 0.8, 0], [0.16, 0.8, 0.03], [0, 1.04, -0.03]] as const)
        s.torus(0.205, 0.038, { at: [x, y, z], color: C.pale, top: 0xecc98e, tile: 'plank', seg: 8, sides: 3 });
      return { object: stage.mesh(s) };
    },
  },
  {
    id: 'railing', slot: 'tool', name: 'Railing spear', grade: 'issue', from: 1,
    blurb: 'One less place to chain a bicycle.',
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'jab', dmg: 1.15, reach: 3.1, arc: 34, hitAt: 0.11, end: 0.36, step: 0.4, push: 4 },
        { shape: 'jab', dmg: 1.2, reach: 3.3, arc: 34, hitAt: 0.11, end: 0.38, step: 0.6, push: 5 },
      ],
    },
    model: (stage) => {
      const s = shaft(1.18, 0.042, C.navy, { from: -0.24, grip: C.yellow });
      const point = (x: number, y: number, k: number) => {
        s.cyl(0.0001, 0.1 * k, 0.3 * k, { at: [x, y + 0.2 * k, 0], color: C.cream, sides: 4, tile: 'steel' });
        s.cyl(0.1 * k, 0.03, 0.09 * k, { at: [x, y, 0], color: C.cream, sides: 4, tile: 'steel' });
      };
      point(0, 1.16, 1);
      // it came away with some of its neighbours
      s.box(0.62, 0.075, 0.075, { at: [-0.06, 0.66, 0], rot: [0, 0, 0.1], color: C.navy, tile: 'grime' });
      s.bar([-0.24, 0.34, 0], [-0.22, 0.92, 0], 0.036, { color: C.navy });
      point(-0.22, 0.95, 0.8);
      s.bar([0.2, 0.62, 0], [0.26, 0.86, 0.04], 0.036, { color: C.navy });
      s.lump(0.12, { at: [0, -0.28, 0], color: 0xb9b2a2, tile: 'concrete' });
      return { object: stage.mesh(s) };
    },
  },
  {
    id: 'wayout', slot: 'tool', name: 'Way Out sign', grade: 'issue', from: 1,
    blurb: 'Points at the exit. Has been wrong since the building was finished.',
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'sweep', dmg: 1.25, reach: 2.4, arc: 165, hitAt: 0.14, end: 0.42, step: 0.5, push: 5 },
        { shape: 'sweep', dmg: 1.25, reach: 2.4, arc: 165, hitAt: 0.14, end: 0.42, step: 0.5, push: 5 },
      ],
    },
    model: (stage) => {
      const s = shaft(1.22, 0.045, C.zinc, { from: -0.18, tile: 'steel' });
      const arrow = (y: number, dir: number, tilt: number, color: number, k: number) => {
        const q = new Shape();
        const o: [number, number][] = [[-0.3 * k, -0.13], [0.24 * k, -0.13], [0.24 * k, -0.24], [0.5 * k, 0], [0.24 * k, 0.24], [0.24 * k, 0.13], [-0.3 * k, 0.13]];
        q.slab(o, 0.05, { color });
        q.box(0.34 * k, 0.05, 0.062, { at: [-0.04, 0.035, 0], color: color === C.cream ? C.dark : C.cream });
        q.box(0.24 * k, 0.05, 0.062, { at: [-0.09, -0.045, 0], color: color === C.cream ? C.dark : C.cream });
        s.add(q, { at: [0, y, 0.05], rot: [0, dir < 0 ? Math.PI : 0, tilt] });
      };
      arrow(1.02, -1, 0.1, C.chalk, 1.08);
      arrow(0.56, 1, -0.14, C.cream, 0.8);
      s.lump(0.13, { at: [0, -0.24, 0], color: 0xb9b2a2, tile: 'concrete' });
      return { object: stage.mesh(s) };
    },
  },
  {
    id: 'lineprop', slot: 'tool', name: 'Washing-line prop', grade: 'issue', from: 1,
    blurb: 'Somebody on eleven is still looking for these.',
    tool: {
      stuff: 'cloth',
      swings: [
        { shape: 'sweep', dmg: 1.2, reach: 3, arc: 95, hitAt: 0.13, end: 0.42, step: 0.3, push: 4 },
        { shape: 'sweep', dmg: 1.2, reach: 3, arc: 95, hitAt: 0.13, end: 0.43, step: 0.3, push: 4, status: 'damp' },
      ],
    },
    trait: { text: 'Every second swing leaves foes damp and slow.' },
    model: (stage) => {
      const s = shaft(1.24, 0.04, C.pale, { from: -0.24, tile: 'plank' });
      s.bar([0, 1.2, 0], [0.13, 1.4, 0], 0.036, { color: C.pale, tile: 'plank' }).bar([0, 1.2, 0], [-0.13, 1.4, 0], 0.036, { color: C.pale, tile: 'plank' });
      s.bar([-0.52, 1.16, 0], [0.46, 1.24, 0], 0.028, { color: C.dark });
      // long johns on one side, half a sheet on the other
      const johns = new Shape().slab([[-0.17, 0], [0.17, 0], [0.18, -0.62], [0.05, -0.62], [0, -0.26], [-0.05, -0.62], [-0.18, -0.62]], 0.05, { color: C.oxblood, top: 0xc06a58, tile: 'knit' });
      johns.box(0.38, 0.06, 0.075, { at: [0, -0.02, 0], color: C.cream });
      const sheet = new Shape().box(0.4, 0.5, 0.04, { at: [0, -0.24, 0], color: 0xb9c6cc, top: C.white, tile: 'canvas', bend: 0.03 });
      sheet.box(0.41, 0.07, 0.05, { at: [0, -0.4, 0], color: C.chalk });
      const a = put(stage.mesh(johns), -0.3, 1.17, 0);
      const b = put(stage.mesh(sheet), 0.26, 1.21, 0);
      const da = new Dangle(a, 0.45, 3);
      const db = new Dangle(b, 0.36, 3.4);
      return {
        object: group(stage.mesh(s), a, b),
        update: (dt) => {
          da.step(dt);
          db.step(dt);
        },
      };
    },
  },
  {
    id: 'radrib', slot: 'tool', name: 'Radiator section', grade: 'issue', from: 1,
    blurb: 'Three ribs of heating. Never hot, always heavy.',
    mods: { speed: -0.03 },
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'slam', dmg: 1.75, reach: 2.1, radius: 1.25, hitAt: 0.2, end: 0.56, step: 0.7, push: 6 },
        { shape: 'slam', dmg: 1.95, reach: 2.2, radius: 1.45, hitAt: 0.22, end: 0.62, step: 0.7, push: 8, daze: 0.35 },
      ],
    },
    model: (stage) => {
      const s = shaft(0.5, 0.045, C.iron, { tile: 'pipe' });
      clamp(s, 0.42, 0.085, 0.09);
      for (let i = -1; i <= 1; i++) {
        s.box(0.13, 0.5, 0.26, { at: [i * 0.19, 0.78, 0], color: 0xb8a988, top: C.cream, tile: 'enamel' });
        s.box(0.13, 0.08, 0.26, { at: [i * 0.19, 1.07, 0], color: C.cream, taper: [0.7, 0.55], tile: 'enamel' });
        s.box(0.13, 0.08, 0.26, { at: [i * 0.19, 0.49, 0], rot: [Math.PI, 0, 0], color: 0xa89a7c, taper: [0.7, 0.55], tile: 'enamel' });
      }
      for (const y of [0.58, 0.98]) s.box(0.62, 0.09, 0.11, { at: [0, y, 0], color: C.oxblood, tile: 'rust' });
      s.cyl(0.08, 0.08, 0.07, { at: [0.36, 0.98, 0], rot: [0, 0, Math.PI / 2], color: C.red, sides: 6 });
      return { object: stage.mesh(s) };
    },
  },
  {
    id: 'coalshovel', slot: 'tool', name: 'Coal shovel', grade: 'issue', from: 2,
    blurb: 'The last shovelful is yours to deliver.',
    mods: { push: 0.15 },
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'sweep', dmg: 1.1, reach: 2.2, arc: 115, hitAt: 0.12, end: 0.36, step: 0.5, push: 4 },
        { shape: 'sweep', dmg: 1.1, reach: 2.2, arc: 115, hitAt: 0.12, end: 0.36, step: 0.5, push: 4 },
        { shape: 'slam', dmg: 1.45, reach: 2.2, radius: 1.15, hitAt: 0.16, end: 0.48, step: 0.8, push: 12 },
      ],
    },
    model: (stage) => {
      const s = shaft(0.62, 0.042, C.wood, { from: -0.2, tile: 'plank' });
      // D handle
      s.box(0.24, 0.05, 0.05, { at: [0, -0.34, 0], color: C.yellow }).bar([0, -0.18, 0], [0.11, -0.34, 0], 0.024, { color: C.iron }).bar([0, -0.18, 0], [-0.11, -0.34, 0], 0.024, { color: C.iron });
      const b = new Shape();
      b.slab([[-0.24, 0], [0.24, 0], [0.29, 0.44], [0.15, 0.6], [-0.15, 0.6], [-0.29, 0.44]], 0.05, { color: 0x4c5058, top: C.zinc, tile: 'steel' });
      for (const k of [-1, 1]) b.box(0.05, 0.42, 0.15, { at: [k * 0.255, 0.2, 0.08], rot: [0, 0, -k * 0.11], color: 0x4c5058, tile: 'steel' });
      b.box(0.5, 0.05, 0.16, { at: [0, 0.01, 0.08], color: 0x4c5058, tile: 'steel' });
      b.lump(0.12, { at: [-0.08, 0.13, 0.11], color: 0x2c2826 }).lump(0.09, { at: [0.11, 0.12, 0.11], color: C.hot, glow: 0.9, tile: 'ember' });
      s.add(b, { at: [0, 0.6, 0], rot: [0.12, 0, 0] });
      return { object: stage.mesh(s) };
    },
  },
  {
    id: 'stopvalve', slot: 'tool', name: 'Stop-valve wheel', grade: 'offbook', from: 1,
    blurb: 'Righty tighty. Lefty, nobody has dared.',
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'spin', dmg: 0.95, reach: 2.1, hitAt: 0.12, end: 0.38, step: 0.3, push: 4 },
        { shape: 'spin', dmg: 0.95, reach: 2.1, hitAt: 0.12, end: 0.38, step: 0.3, push: 4 },
        { shape: 'spin', dmg: 1.15, reach: 2.4, hitAt: 0.14, end: 0.44, step: 0.3, push: 6 },
      ],
    },
    trait: {
      text: 'Swings go all the way round. Every 12th hit lets off steam: ×1.4 to everyone within 3 m.',
      hooks: {
        hit(g, h) {
          if (h.via !== 'tool' || ++valve.turned < 12) return;
          valve.turned = 0;
          valve.gust.fire();
          const { x, z, y } = g.hero;
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            g.fx.burst('steam', x + Math.sin(a), y + 0.9, z + Math.cos(a), { dx: Math.sin(a) * 2, dz: Math.cos(a) * 2, power: 0.6, n: 4 });
          }
          g.fx.ring(x, z, 3, C.cold, 0.35);
          g.blast(x, z, 3, 'hero', g.base() * 1.4, { push: 10, via: 'implant' });
          g.impact(0.5);
        },
      },
    },
    model: (stage) => {
      const s = shaft(0.84, 0.05, C.iron, { tile: 'pipe' });
      s.cyl(0.12, 0.12, 0.22, { at: [0, 0.84, 0.02], rot: ALONG_Z, color: C.navy, tile: 'grime', sides: 6 });
      clamp(s, 0.6, 0.09);
      const w = new Shape();
      w.torus(0.32, 0.05, { color: C.red, top: 0xe06048, tile: 'grime', seg: 9, sides: 4 });
      for (let i = 0; i < 3; i++) w.box(0.6, 0.055, 0.045, { rot: [0, 0, (i * Math.PI) / 3], color: C.oxblood });
      w.cyl(0.08, 0.08, 0.1, { at: [0, 0, 0.02], rot: ALONG_Z, color: C.brass, sides: 6 });
      const wheel = put(stage.mesh(w), 0, 0.84, 0.18);
      let a = 0;
      return {
        object: group(stage.mesh(s), wheel),
        update: (dt, m) => {
          a += dt * (m.swing * 16 + valve.gust.step(dt) * 30);
          wheel.rotation.z = a;
          wheel.position.z = 0.18 + valve.turned * 0.008;
        },
      };
    },
  },
  {
    id: 'plunger', slot: 'tool', name: 'Long plunger', grade: 'offbook', from: 1,
    blurb: 'Has seen things. Has pulled most of them out.',
    tool: {
      stuff: 'rubber',
      swings: [
        { shape: 'jab', dmg: 0.95, reach: 2.9, arc: 46, hitAt: 0.09, end: 0.3, step: 0.3, push: 0 },
        { shape: 'jab', dmg: 0.95, reach: 2.9, arc: 46, hitAt: 0.09, end: 0.3, step: 0.3, push: 0 },
        { shape: 'jab', dmg: 1.2, reach: 3.1, arc: 56, hitAt: 0.12, end: 0.4, step: 0.3, push: 0, daze: 0.6 },
      ],
    },
    trait: {
      text: 'Hits pull foes 1.2 m towards you. The third holds them dizzy for 0.6 s.',
      hooks: {
        hit(g, h) {
          if (h.via !== 'tool' || h.killed) return;
          cup.fire();
          drag(h.foe, g.hero.x, g.hero.z, 1.2, 1.1);
          g.fx.burst('splash', h.foe.x, h.foe.y + h.foe.h * 0.6, h.foe.z, { dx: -h.dx, dz: -h.dz, power: 0.3, n: 3 });
        },
      },
    },
    model: (stage) => {
      const s = shaft(0.86, 0.04, C.wood, { from: -0.24, tile: 'plank', grip: C.yellow });
      const c = new Shape();
      c.lathe([[0.05, 0], [0.13, 0.05], [0.25, 0.2], [0.29, 0.36]], { color: 0x8e3a2e, top: 0xb85444, tile: 'rubber', sides: 8 });
      c.cyl(0.31, 0.31, 0.055, { at: [0, 0.37, 0], color: 0xd0705a, tile: 'rubber', sides: 8 });
      c.cyl(0.22, 0.22, 0.02, { at: [0, 0.4, 0], color: C.rubber, sides: 7 });
      const rubber = put(stage.mesh(c), 0, 0.84, 0);
      const wob = new Spring(1, 260, 9);
      return {
        object: group(stage.mesh(s), rubber),
        update: (dt, m) => {
          if (cup.v === 1) wob.kick(-9);
          cup.step(dt);
          const k = wob.step(1 - m.swing * 0.18, dt);
          rubber.scale.set(1.5 - k * 0.5, k, 1.5 - k * 0.5);
        },
      };
    },
  },
  {
    id: 'livemop', slot: 'tool', name: 'Mop, live', grade: 'offbook', from: 2,
    blurb: 'Mops the floor. Tests the wiring. Saves a form.',
    tool: {
      stuff: 'electric',
      swings: [
        { shape: 'sweep', dmg: 0.85, reach: 2.2, arc: 130, hitAt: 0.1, end: 0.34, step: 0.4, push: 3, status: 'live' },
        { shape: 'sweep', dmg: 0.9, reach: 2.2, arc: 130, hitAt: 0.1, end: 0.36, step: 0.4, push: 3, status: 'live' },
      ],
    },
    trait: {
      text: 'Hits leave foes live. The second swing jumps to 3 more within 5 m for ×0.6.',
      hooks: {
        hit(g, h) {
          if (h.via !== 'tool' || g.hero.combo !== 1 || mopAt === g.time) return;
          mopAt = g.time;
          let { x, z } = h.foe;
          const been = new Set([h.foe.id]);
          for (let i = 0; i < 3; i++) {
            const f = g.nearest(x, z, 5, (q) => !been.has(q.id) && dist(q.x, q.z, g.hero.x, g.hero.z) > 1);
            if (!f) break;
            been.add(f.id);
            g.fx.beam(x, g.land.heightAt(x, z) + 1, z, f.x, f.y + f.h * 0.6, f.z, 0x9fe8ff, 0.14, 0.09);
            g.fx.burst('bolt', f.x, f.y + f.h * 0.6, f.z, { power: 0.5, n: 5 });
            knock(g, f, 0.6, x, z, { push: 3, status: 'live' });
            x = f.x;
            z = f.z;
          }
        },
      },
    },
    model: (stage) => {
      const s = shaft(1.0, 0.042, C.chalk, { from: -0.24, tile: 'grime' });
      // the flex, wound round and round
      s.tube([[0.06, -0.05, 0], [-0.05, 0.12, 0.05], [0.05, 0.28, -0.05], [-0.05, 0.44, 0.05], [0.05, 0.6, -0.05], [0, 0.78, 0.06]], 0.03, { color: C.yellow, sides: 3, steps: 7 });
      s.box(0.13, 0.17, 0.1, { at: [0, -0.24, 0.05], color: C.dark });
      s.cyl(0.1, 0.13, 0.12, { at: [0, 1.0, 0], color: C.zinc, tile: 'steel', sides: 6 });
      const head = new Shape();
      const tips = new Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2;
        const l = 0.42 + (i % 3) * 0.06;
        const x = Math.sin(a);
        const z = Math.cos(a);
        head.tube([[x * 0.04, 0.03, z * 0.04], [x * 0.27, -l * 0.3, z * 0.27], [x * 0.33, -l, z * 0.33]], 0.062, { color: 0xc9c3b2, top: C.white, tile: 'knit', sides: 3, steps: 2 });
        if (i % 2) tips.lump(0.055, { at: [x * 0.33, -l, z * 0.33], color: 0x9fe8ff, glow: 1 });
      }
      const h = put(stage.mesh(head), 0, 1.04, 0);
      const t = stage.mesh(tips);
      h.add(t);
      const dang = new Dangle(h, 0.4, 2.4);
      return {
        object: group(stage.mesh(s), h),
        update: (dt, m) => {
          dang.step(dt);
          t.scale.setScalar(0.96 + 0.04 * Math.sin(m.t * 5) + m.swing * 0.1);
        },
      };
    },
  },
  {
    id: 'ironingboard', slot: 'tool', name: 'Ironing board', grade: 'offbook', from: 1,
    blurb: 'Folds flat for storage. Folds anything flat.',
    tool: {
      stuff: 'cloth',
      swings: [
        { shape: 'sweep', dmg: 1.15, reach: 2.5, arc: 125, hitAt: 0.13, end: 0.42, step: 0.4, push: 5 },
        { shape: 'sweep', dmg: 1.15, reach: 2.5, arc: 125, hitAt: 0.13, end: 0.42, step: 0.4, push: 5 },
        { shape: 'slam', dmg: 1.6, reach: 2.4, radius: 1.1, hitAt: 0.15, end: 0.52, step: 0.6, push: 0, daze: 0.9 },
      ],
    },
    trait: {
      text: 'The third swing snaps shut: foes within 3 m are folded in and dizzy for 0.9 s.',
      hooks: {
        hit(g, h) {
          if (h.via !== 'tool' || g.hero.combo !== 2 || boardAt === g.time) return;
          boardAt = g.time;
          board.fire();
          for (const f of g.foesIn(h.foe.x, h.foe.z, 3)) {
            drag(f, h.foe.x, h.foe.z, 2.4, 0.5);
            if (f.def.role !== 'boss') g.afflict(f, 'dizzy', 0.9 / Math.sqrt(Math.max(1, f.def.mass)));
          }
          g.fx.burst('dust', h.foe.x, h.foe.y + 0.6, h.foe.z, { power: 0.6 });
          g.impact(0.4);
        },
      },
    },
    model: (stage) => {
      const s = new Shape();
      const o: [number, number][] = [[-0.19, -0.12], [0.19, -0.12], [0.22, 0.66], [0.15, 1.02], [0.05, 1.24], [-0.05, 1.24], [-0.15, 1.02], [-0.22, 0.66]];
      s.slab(o, 0.07, { color: C.chalk, top: 0xa9c4d2, tile: 'curtain' });
      for (const y of [0.16, 0.44, 0.72]) s.box(0.45, 0.07, 0.085, { at: [0, y, 0], color: C.cream });
      s.cyl(0.05, 0.05, 0.2, { at: [0, 0, 0], color: C.rubber, sides: 5 });
      // scorched, just the once
      s.slab([[-0.08, 0], [0.08, 0], [0.06, 0.13], [0, 0.22], [-0.06, 0.13]], 0.09, { at: [0.02, 0.86, 0], color: 0x5a4030 });
      const legs = new Shape();
      for (const k of [-1, 1]) legs.bar([0.12 * k, 0, 0], [-0.17 * k, 0.8, 0], 0.03, { color: C.zinc, tile: 'steel' });
      legs.bar([-0.24, 0.8, 0], [0.24, 0.8, 0], 0.034, { color: C.dark });
      const l = put(stage.mesh(legs), 0, 0.08, -0.06);
      l.rotation.x = -0.32;
      const spr = new Spring(-0.32, 150, 8);
      return {
        object: group(stage.mesh(s), l),
        update: (dt, m) => {
          if (board.v === 1) spr.kick(14);
          board.step(dt);
          l.rotation.x = Math.min(0, spr.step(-0.32 - m.swing * 0.35 - Math.min(0.2, m.speed * 0.03), dt));
        },
      };
    },
  },
  {
    id: 'weathercock', slot: 'tool', name: 'Weathercock', grade: 'offbook', from: 3,
    blurb: 'Knows which way the wind blows, and says so.',
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'sweep', dmg: 0.8, reach: 2.4, arc: 110, hitAt: 0.08, end: 0.27, step: 0.35, push: 2 },
        { shape: 'sweep', dmg: 0.8, reach: 2.4, arc: 110, hitAt: 0.08, end: 0.27, step: 0.35, push: 2 },
        { shape: 'jab', dmg: 0.95, reach: 2.8, arc: 50, hitAt: 0.09, end: 0.32, step: 0.5, push: 4 },
      ],
    },
    trait: {
      text: 'Points out whoever you hit: for 5 s your shoulder gun does 50% more to them.',
      hooks: {
        hit(g, h) {
          const { foe: f } = h;
          if (h.via === 'tool') f.mem.pointed = f.age + 5;
          else if (h.via === 'gun' && !h.killed && (f.mem.pointed ?? 0) > f.age) {
            g.fx.burst('star', f.x, f.y + f.h, f.z, { power: 0.3, n: 2 });
            extra(g, f, h.amount * 0.5, h.dx, h.dz);
          }
        },
      },
    },
    model: (stage) => {
      const s = shaft(0.86, 0.042, C.dark, { from: -0.22, tile: 'steel', grip: C.yellow });
      // the points of the compass, two of them bent
      s.box(0.5, 0.05, 0.05, { at: [0, 0.48, 0], color: C.dark }).box(0.05, 0.05, 0.5, { at: [0, 0.48, 0], rot: [0.15, 0, 0], color: C.dark });
      for (const [x, z] of [[-0.27, 0], [0.27, 0]] as const) s.box(0.1, 0.14, 0.05, { at: [x, 0.48, z], color: C.brass, tile: 'steel' });
      s.ball(0.075, { at: [0, 0.68, 0], color: C.brass, seg: 5 });
      const v = new Shape();
      const gold = { color: 0xb8842f, top: 0xeac266, tile: 'steel' } as const;
      v.box(0.9, 0.045, 0.045, { at: [0, 0.03, 0], color: C.dark });
      v.slab([[-0.6, 0.03], [-0.4, 0.16], [-0.4, -0.1]], 0.05, { color: C.red }).slab([[0.36, 0.03], [0.5, 0.15], [0.5, -0.09]], 0.05, { color: C.red });
      // breast, neck, beak on the left; three tail feathers on the right
      v.slab([[-0.02, 0.06], [0.1, 0.06], [0.22, 0.22], [0.42, 0.2], [0.46, 0.42], [0.32, 0.56], [0.2, 0.42], [0.06, 0.4], [-0.06, 0.6], [-0.18, 0.64], [-0.24, 0.52], [-0.17, 0.44], [-0.2, 0.24]], 0.08, gold);
      v.slab([[-0.24, 0.52], [-0.34, 0.5], [-0.24, 0.58]], 0.06, { color: C.yellow });
      v.slab([[-0.22, 0.62], [-0.06, 0.6], [-0.05, 0.7], [-0.11, 0.66], [-0.14, 0.76], [-0.18, 0.66], [-0.24, 0.72]], 0.06, { color: C.red });
      const vane = put(stage.mesh(v), 0, 0.88, 0);
      const spr = new Spring(0, 60, 2.6);
      let was = 0;
      return {
        object: group(stage.mesh(s), vane),
        update: (dt, m) => {
          // swings about, and never quite settles
          if (m.swing > was) spr.kick(9);
          was = m.swing;
          vane.rotation.y = spr.step(-m.turn * 0.12 + Math.sin(m.t * 0.8) * 0.12, dt);
        },
      };
    },
  },
  {
    id: 'ceilingfan', slot: 'tool', name: 'Ceiling fan', grade: 'offbook', from: 2,
    blurb: 'Three speeds: off, on, and the one with the tape over it.',
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'jab', dmg: 0.43, reach: 2.1, arc: 90, hitAt: 0.06, end: 0.2, step: 0.3, push: 2 },
        { shape: 'jab', dmg: 0.43, reach: 2.1, arc: 90, hitAt: 0.06, end: 0.2, step: 0.3, push: 2 },
        { shape: 'jab', dmg: 0.47, reach: 2.2, arc: 100, hitAt: 0.06, end: 0.2, step: 0.3, push: 4 },
      ],
    },
    trait: {
      text: 'Each hit spins it up, to 30% faster after 12. Two seconds without one winds it down.',
      hooks: {
        hit(_g, h) {
          if (h.via !== 'tool' && h.via !== 'finisher') return;
          fan.k = Math.min(1, fan.k + 1 / 12);
          fan.idle = 0;
        },
        tick(g, dt) {
          if ((fan.idle += dt) > 2) fan.k = Math.max(0, fan.k - dt);
          if (g.hero.act === 'swing') g.hero.st += dt * 0.3 * fan.k;
        },
      },
    },
    model: (stage) => {
      const s = shaft(0.78, 0.042, C.brass, { from: -0.14, tile: 'steel' });
      s.cyl(0.12, 0.05, 0.1, { at: [0, -0.2, 0], rot: [Math.PI, 0, 0], color: C.cream, tile: 'enamel', sides: 7 });
      s.cyl(0.15, 0.11, 0.17, { at: [0, 0.76, 0], color: C.cream, tile: 'enamel', sides: 8 });
      const d = new Shape();
      for (let i = 0; i < 4; i++) {
        const blade = new Shape().slab([[0.1, -0.045], [0.24, -0.1], [0.54, -0.11], [0.58, 0], [0.54, 0.11], [0.24, 0.1], [0.1, 0.045]], 0.035, { color: i ? C.wood : C.yellow, top: i ? C.pale : 0xf6cc5a, tile: 'plank' });
        d.add(blade, { rot: [-Math.PI / 2 + 0.3, 0, (i * Math.PI) / 2] });
      }
      d.cyl(0.14, 0.14, 0.09, { color: C.brass, tile: 'steel', sides: 7 }).ball(0.1, { at: [0, 0.07, 0], color: C.lamp, glow: 0.9, tile: 'plain', seg: 6, cut: 0.6 });
      const disc = put(stage.mesh(d), 0, 0.9, 0);
      const cord = new Shape().bar([0, 0, 0], [0, -0.3, 0], 0.018, { color: C.cream, sides: 3 }).lump(0.05, { at: [0, -0.33, 0], color: C.red });
      const c = put(stage.mesh(cord), 0.11, 0.7, 0);
      const dang = new Dangle(c, 0.3, 1.4);
      let a = 0;
      return {
        object: group(stage.mesh(s), disc, c),
        update: (dt, m) => {
          a += dt * (2 + fan.k * 26 + m.swing * 12);
          disc.rotation.y = a;
          dang.step(dt);
        },
      };
    },
  },
  {
    id: 'liftweight', slot: 'tool', name: 'Lift counterweight', grade: 'oneoff', from: 2,
    blurb: 'Somewhere a lift has gone up and is not coming down.',
    mods: { speed: -0.05 },
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'slam', dmg: 2.15, reach: 2.7, radius: 1.6, hitAt: 0.24, end: 0.6, step: 0.6, push: 8 },
        { shape: 'slam', dmg: 2.4, reach: 2.7, radius: 1.85, hitAt: 0.26, end: 0.64, step: 0.6, push: 10, daze: 0.4 },
      ],
    },
    trait: {
      text: 'The second slam shakes the floor: everyone within 4 m is dizzy for 0.6 s.',
      hooks: {
        hit(g, h) {
          if (h.via !== 'tool' || g.hero.combo !== 1 || weightAt === g.time) return;
          weightAt = g.time;
          const { x, z } = h.foe;
          for (const f of g.foesIn(x, z, 4)) if (f.def.role !== 'boss') g.afflict(f, 'dizzy', 0.6);
          g.fx.ring(x, z, 4, 0xd8c8a8, 0.4);
          g.fx.burst('chip', x, h.foe.y + 0.2, z, { power: 0.9, n: 10 });
          g.fx.mark('scratch', x, z, 1.4);
          g.impact(0.75, h.dx, h.dz);
        },
      },
    },
    model: (stage) => {
      const s = shaft(0.62, 0.05, C.iron, { from: -0.24, tile: 'steel' });
      s.cyl(0.12, 0.12, 0.1, { at: [0, 0.66, 0], rot: ALONG_Z, color: C.yellow, tile: 'hazard', sides: 7 });
      const c = new Shape();
      for (let i = 0; i < 2; i++) c.box(i % 2 ? 0.05 : 0.12, 0.16, i % 2 ? 0.12 : 0.05, { at: [0, -0.08 - i * 0.13, 0], color: C.zinc, tile: 'steel' });
      const chain = stage.mesh(c);
      // plates in a frame: the slab that used to balance you
      const w = new Shape().torus(0.1, 0.035, { at: [0, 0.06, 0], color: C.yellow, seg: 5, sides: 3 });
      for (let i = 0; i < 3; i++) w.box(0.58, 0.18, 0.46, { at: [0, -0.1 - i * 0.2, 0], color: i === 1 ? 0x75504a : 0x865c54, top: i === 1 ? undefined : 0xa67c70, tile: 'rust', vary: 0.08 });
      w.box(0.6, 0.1, 0.48, { at: [0, -0.3, 0], color: C.yellow, tile: 'hazard' });
      for (const k of [-1, 1]) w.box(0.08, 0.68, 0.16, { at: [k * 0.3, -0.3, 0], color: C.zinc, tile: 'steel' });
      const slab = put(stage.mesh(w), 0, -0.34, 0);
      const iron = put(group(chain, slab), 0, 0.66, 0.06);
      const dang = new Dangle(iron, 0.8, 1.1);
      const v = new THREE.Vector3();
      return {
        object: group(stage.mesh(s), iron),
        update: (dt) => {
          dang.step(dt);
          // too heavy to hold off the ground: the chain goes slack and it drags
          iron.getWorldPosition(v);
          const slack = Math.max(0, Math.min(0.5, 1.0 + stage.ground(v.x, v.z) - v.y));
          slab.position.y = -0.34 + slack;
          chain.scale.y = Math.max(0.05, 1 - slack * 2);
        },
      };
    },
  },
  {
    id: 'flatdoor', slot: 'tool', name: 'Door of flat 44', grade: 'oneoff', from: 1,
    blurb: 'Flat 44 is open now. Flat 44 is very open.',
    tool: {
      stuff: 'wood',
      swings: [
        { shape: 'sweep', dmg: 1.45, reach: 2.5, arc: 175, hitAt: 0.17, end: 0.5, step: 0.5, push: 9 },
        { shape: 'sweep', dmg: 1.45, reach: 2.5, arc: 175, hitAt: 0.17, end: 0.5, step: 0.5, push: 9 },
        { shape: 'slam', dmg: 1.8, reach: 2.2, radius: 1.4, hitAt: 0.18, end: 0.58, step: 0.7, push: 7, daze: 0.4 },
      ],
    },
    trait: {
      text: 'While you swing it, shots within 2.6 m go back to whoever sent them.',
      hooks: {
        tick(g) {
          const h = g.hero;
          if (h.act !== 'swing' || h.combo === -1) return;
          for (const s of g.shots) {
            if (s.from !== 'foe' || s.dead || dist(s.x, s.z, h.x, h.z) > 2.6) continue;
            const v = Math.max(12, Math.hypot(s.vx, s.vz));
            const to = s.owner && !s.owner.dead ? s.owner : g.nearest(h.x, h.z, 14);
            const dx = to ? to.x - s.x : -s.vx;
            const dz = to ? to.z - s.z : -s.vz;
            const d = Math.hypot(dx, dz) || 1;
            Object.assign(s, { from: 'hero', owner: null, via: 'implant', dmg: g.base() * 1.5, vx: (dx / d) * v, vz: (dz / d) * v, vy: 0, gravity: 0, y: Math.max(s.y, g.land.heightAt(s.x, s.z) + 1), life: 1.4, push: 7, onHit: undefined, onLand: undefined });
            s.hits.clear();
            g.fx.burst('chip', s.x, s.y, s.z, { power: 0.5, dx: dx / d, dz: dz / d });
            g.impact(0.32, dx / d, dz / d);
          }
        },
      },
    },
    model: (stage) => {
      const s = new Shape();
      const x = -0.27;
      s.box(0.7, 1.4, 0.08, { at: [x, 0.5, 0], color: 0x5f86a0, top: C.chalk, tile: 'grime' });
      for (const y of [0.86, 0.16]) for (const k of [-1, 1]) s.box(0.22, y > 0.5 ? 0.5 : 0.44, 0.11, { at: [x + k * 0.155, y, 0], color: 0x496b83, tile: 'grime' });
      s.box(0.26, 0.09, 0.13, { at: [x, 0.5, 0], color: C.brass, tile: 'steel' });
      s.box(0.17, 0.12, 0.125, { at: [x, 1.1, 0], color: C.brass, tile: 'number' });
      s.box(0.1, 0.22, 0.14, { at: [0.01, 0.02, 0], color: C.brass }).ball(0.07, { at: [0.0, 0.02, 0.1], color: C.brass, seg: 5 });
      for (const y of [0.02, 1.0]) s.box(0.1, 0.16, 0.12, { at: [x - 0.35, y, 0], color: C.yellow, tile: 'steel' });
      const chain = new Shape();
      for (let i = 0; i < 4; i++) chain.box(i % 2 ? 0.03 : 0.06, 0.07, i % 2 ? 0.06 : 0.03, { at: [0, -0.04 - i * 0.065, 0], color: C.chrome });
      const c = put(stage.mesh(chain), 0.07, 0.86, 0.05);
      const dang = new Dangle(c, 0.25, 1.4);
      return { object: group(stage.mesh(s), c), update: (dt) => dang.step(dt) };
    },
  },
  {
    id: 'emergencystop', slot: 'tool', name: 'Emergency stop', grade: 'oneoff', from: 3,
    blurb: 'Penalty for improper use: everything stops.',
    tool: {
      stuff: 'metal',
      swings: [
        { shape: 'slam', dmg: 1.4, reach: 2.2, radius: 1.2, hitAt: 0.15, end: 0.46, step: 0.6, push: 5 },
        { shape: 'slam', dmg: 1.65, reach: 2.2, radius: 1.35, hitAt: 0.17, end: 0.52, step: 0.6, push: 7 },
      ],
    },
    trait: {
      text: 'Pressing it on somebody stops everyone and every shot within 7 m for 1.2 s. Once every 6 s.',
      hooks: {
        hit(g, h) {
          if (h.via !== 'tool' || !stopButton.wait.ready(g, 6)) return;
          stopButton.press.fire();
          const { x, z } = g.hero;
          for (const f of g.foesIn(x, z, 7)) {
            if (f.def.role !== 'boss') g.afflict(f, 'dizzy', 1.2);
            g.fx.burst('spark', f.x, f.y + f.h, f.z, { power: 0.3, n: 2, color: 0xff6a4a });
          }
          for (const s of g.shots) if (s.from === 'foe' && dist(s.x, s.z, x, z) < 7) s.dead = true;
          g.fx.ring(x, z, 7, 0xff6a4a, 0.5);
          g.impact(0.7, h.dx, h.dz);
        },
      },
    },
    model: (stage) => {
      const s = shaft(0.7, 0.05, C.zinc, { from: -0.2, tile: 'steel' });
      s.box(0.4, 0.36, 0.36, { at: [0, 0.76, 0], color: C.yellow, top: 0xf6cc5a, tile: 'grime' });
      s.box(0.42, 0.09, 0.38, { at: [0, 0.62, 0], color: C.dark });
      s.box(0.24, 0.1, 0.4, { at: [0, 0.8, 0], color: C.cream, tile: 'notice' });
      s.cyl(0.13, 0.13, 0.12, { at: [0, 0.98, 0], color: C.dark, sides: 7 });
      const b = new Shape().ball(0.27, { cut: 0.5, seg: 8, scale: [1, 0.72, 1], color: 0xd23a28, top: 0xff6a50, glow: 0.35, tile: 'plain' }).cyl(0.27, 0.24, 0.06, { at: [0, -0.02, 0], color: 0xa82a1e, sides: 8 });
      const button = put(stage.mesh(b), 0, 1.06, 0);
      const cord = new Shape().tube([[0, 0, 0], [0.1, -0.1, 0], [-0.06, -0.2, 0.04], [0.08, -0.3, 0], [0, -0.42, 0]], 0.03, { color: C.dark, sides: 3, steps: 7 });
      const c = put(stage.mesh(cord), 0.12, 0.6, -0.1);
      const dang = new Dangle(c, 0.35, 2);
      return {
        object: group(stage.mesh(s), button, c),
        update: (dt, m) => {
          const k = stopButton.press.step(dt);
          button.position.y = 1.06 - Math.max(k > 0 ? 0.1 : 0, m.swing * 0.04);
          dang.step(dt);
        },
      };
    },
  },
];
