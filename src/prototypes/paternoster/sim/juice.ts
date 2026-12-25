/**
 * Turns events into sparks, rings and shoves, all on the frame they happen. Sound does the same from sound/.
 *
 * Four sizes, kept well apart (GAMEFEEL.md §5):
 *   touch  steps, knocks, shots landing                       a puff or a few sparks
 *   hit    a swing or a shell connecting                       + a star at the contact, a bigger spray along the blow
 *   break  a kill, a crate, a chest                            + debris that stays, smoke, a mark on the floor
 *   event  the last blow of a fight, a promoted kill, a boss   + light on the walls, slow motion, a camera punch
 * Hit-stop and shove for swings come from sim.impact, so nothing here adds to them except for the top tier.
 */
import * as THREE from 'three';
import type { App } from '../core/app';
import { clamp } from '../core/math';
import { T } from '../core/tuning';
import type { Burst, Foe, Stuff } from '../core/types';
import { Shape } from '../look/mesh';
import { hapticTick } from '../../../lib/haptics';

export const STUFF_BURST: Record<Stuff, Burst> = { metal: 'spark', wood: 'chip', cloth: 'dust', glass: 'glass', meat: 'dust', stone: 'chip', paper: 'paper', rubber: 'dust', electric: 'bolt' };
/** What falls out as well when something made of this gives way. */
const GUTS: Record<Stuff, Burst> = { metal: 'chip', wood: 'dust', cloth: 'feather', glass: 'spark', meat: 'dust', stone: 'dust', paper: 'dust', rubber: 'chip', electric: 'spark' };
const GRADE_COLOR = { issue: 0xd8dcc8, offbook: 0xf2a23c, oneoff: 0xff6fae } as const;
const STEEL = 0x8e8a8c;

export function juice(app: App): void {
  const { sim, stage, cam } = app;
  const { bus, fx } = sim;
  stage.calm = () => app.calm;
  stage.ground = (x, z) => sim.land.heightAt(x, z);

  const hero = sim.hero;
  let last: { f: Foe; dx: number; dz: number; at: number } | null = null;
  let tickAt = 0;
  /** At most ten a second, or a crowd turns the phone into a razor. */
  const tick = () => {
    const now = performance.now();
    if (now - tickAt < 95) return;
    tickAt = now;
    hapticTick();
  };
  /** Slow the world for `sim` seconds of its own time, then let it go in two steps. Not with reduced motion. */
  let slowed = 0;
  const slow = (k: number, seconds: number) => {
    if (app.calm || T.juice <= 0 || (sim.slow < 1 && k >= sim.slow)) return;
    const id = ++slowed;
    sim.slow = k;
    sim.after(seconds, () => {
      if (id !== slowed) return;
      sim.slow = Math.min(1, k * 2);
      sim.after(seconds * 0.6, () => id === slowed && (sim.slow = 1));
    });
  };
  /** Lean in on the blow; the camera drifts back out on its own. */
  const punch = (k: number) => {
    if (!app.calm) cam.zoom = Math.min(cam.zoom, cam.zoomGoal * (1 - k * T.juice));
  };
  const hold = (s: number) => (sim.stop = Math.max(sim.stop, s * T.juice));

  // ─── hits ───
  bus.on('swing', (e) => {
    const s = e.swing;
    const speed = sim.stat('toolSpeed');
    const reach = s.reach * sim.stat('reach');
    const arc = s.shape === 'spin' ? 360 : s.shape === 'jab' ? Math.min(54, s.arc ?? 46) : (s.arc ?? 110);
    const flip = hero.combo % 2 === 1;
    // the smear is whipping round as the blow lands, not when the button goes down
    sim.after(Math.max(0, s.hitAt / speed - 0.045), () => {
      if (hero.swing !== s) return;
      const y = hero.y + 0.95;
      if (s.shape === 'slam' || s.shape === 'grab') return;
      fx.slash(hero.x, y, hero.z, hero.yaw, reach + 0.1, arc, e.finisher ? 0xffc46a : 0xf4ead0, flip);
    });
    if (s.shape === 'slam' || s.shape === 'grab')
      sim.after(Math.max(0, s.hitAt / speed), () => {
        if (hero.swing !== s) return;
        const x = hero.x + Math.sin(hero.yaw) * reach * 0.75;
        const z = hero.z + Math.cos(hero.yaw) * reach * 0.75;
        const r = (s.radius ?? 1.2) * sim.stat('reach');
        const y = stage.ground(x, z);
        fx.ring(x, z, r * (s.shape === 'slam' ? 1.25 : 0.9), e.finisher ? 0xffc46a : 0xf4ead0, 0.26);
        if (s.shape !== 'slam') return;
        fx.burst('dust', x, y + 0.15, z, { power: e.finisher ? 0.7 : 0.4 });
        fx.burst('chip', x, y + 0.1, z, { power: 0.25, n: 4, color: 0x8c8078 });
        if (e.finisher) {
          fx.mark('scratch', x, z, r * 0.75);
          cam.impact(0.3, 0, 0.6);
        }
      });
  });
  bus.on('hit', (e) => {
    const own = e.via === 'tool' || e.via === 'finisher' || e.via === 'dodge';
    const p = e.power;
    if (e.via === 'implant' && !e.killed && p < 0.3) {
      fx.burst(STUFF_BURST[e.stuff], e.x, e.y, e.z, { dx: e.dx, dz: e.dz, power: 0.1, n: 2 });
      return;
    }
    // contact first: a star where they met, full size at once
    fx.burst('star', e.x, e.y, e.z, { power: clamp((own ? 0.18 : 0.02) + p * 0.55 + (e.crit ? 0.2 : 0), 0, 1), color: e.crit ? 0xffb02a : 0xffe6a0 });
    fx.burst(STUFF_BURST[e.stuff], e.x, e.y, e.z, { dx: e.dx, dz: e.dz, power: p * (own ? 1 : 0.7) });
    if (e.stuff !== 'metal' && e.stuff !== 'electric' && own) fx.burst('spark', e.x, e.y, e.z, { dx: e.dx, dz: e.dz, power: p * 0.5, n: 3 + Math.round(p * 4) });
    if (e.crit) fx.ring(e.foe.x, e.foe.z, e.foe.r + 0.9, 0xffb02a, 0.22);
    if (own) tick();
  });
  bus.on('clang', (e) => {
    fx.burst('star', e.x, 1.1 + e.foe.y, e.z, { power: 0.12, color: 0xc8dce8 });
    fx.burst('spark', e.x, 1.1 + e.foe.y, e.z, { power: 0.45, n: 9, color: 0xd8e4f0 });
  });

  // ─── kills ───
  bus.on('kill', (e) => {
    const f = e.foe;
    last = { f, dx: e.dx, dz: e.dz, at: sim.time };
    if (f.def.role === 'boss') return boss(f, e.dx, e.dz);
    const y = f.y + f.h * 0.5;
    const big = f.promoted ? 1 : 0;
    const p = clamp(Math.max(0.6, e.power) + f.r * 0.25 + big * 0.35, 0, 1.3);
    const s = f.def.stuff;
    fx.burst(STUFF_BURST[s], f.x, y, f.z, { dx: e.dx, dz: e.dz, power: p, n: Math.round(12 + p * 12) });
    fx.burst(GUTS[s], f.x, y, f.z, { dx: e.dx, dz: e.dz, power: p * 0.8, color: GUTS[s] === 'chip' ? STEEL : undefined });
    // they were all machines underneath
    if (s !== 'metal') fx.burst('chip', f.x, y, f.z, { dx: e.dx, dz: e.dz, power: 0.4, n: 5, color: STEEL });
    fx.burst('smoke', f.x, f.y + 0.5, f.z, { power: 0.15 + f.r * 0.4 + big * 0.4, n: 3 + big * 5 });
    fx.mark('bolts', f.x + e.dx * 0.5, f.z + e.dz * 0.5, Math.max(0.55, f.r * 1.7));
    if (s === 'electric' || f.kind === 'geyser') fx.mark('scorch', f.x, f.z, f.r * 2.2);
    if (!big) return;
    fx.burst('star', f.x, y, f.z, { power: 1.1, color: 0xffb02a });
    fx.burst('ember', f.x, y, f.z, { power: 0.9, n: 16 });
    fx.burst('coin', f.x, y, f.z, { power: 0.7, n: 8 });
    fx.ring(f.x, f.z, 4.2, 0xffb02a, 0.45);
    fx.mark('scorch', f.x, f.z, f.r * 2.6);
    stage.burst(f.x, f.y + 1.4, f.z, 9, 0xffb060, 0.95);
    sim.impact(0.75, e.dx, e.dz);
    hold(0.12);
    slow(0.35, 0.07);
    punch(0.07);
    hapticTick();
  });
  /** A boss doesn't fall over; it comes apart, and then it goes. */
  const boss = (f: Foe, dx: number, dz: number) => {
    const s = f.def.stuff;
    const at = (k: number) => ({ x: f.x + (Math.random() - 0.5) * f.r * 2.2, y: f.y + f.h * (0.2 + k * 0.7), z: f.z + (Math.random() - 0.5) * f.r * 2 });
    fx.burst('star', f.x, f.y + f.h * 0.55, f.z, { power: 1.4 });
    fx.burst(STUFF_BURST[s], f.x, f.y + f.h * 0.5, f.z, { dx, dz, power: 1.2, n: 30 });
    fx.ring(f.x, f.z, 6, 0xffd2a0, 0.5);
    stage.burst(f.x, f.y + 2, f.z, 14, 0xffd8a0, 1);
    sim.impact(1, dx, dz);
    hold(0.24);
    slow(0.2, 0.22);
    punch(0.14);
    hapticTick();
    for (let i = 0; i < 7; i++)
      sim.after(0.3 + i * 0.17, () => {
        const q = at(Math.random());
        fx.burst('star', q.x, q.y, q.z, { power: 0.55 });
        fx.burst(i % 2 ? 'glass' : 'spark', q.x, q.y, q.z, { power: 0.8 });
        fx.burst(i % 3 ? 'chip' : 'steam', q.x, q.y, q.z, { power: 0.7, color: i % 3 ? STEEL : undefined });
        fx.burst('smoke', q.x, q.y, q.z, { power: 0.5, n: 3 });
        cam.impact(0.34, 0, 0);
      });
    sim.after(1.6, () => {
      const y = f.y + f.h * 0.4;
      fx.burst('star', f.x, y, f.z, { power: 1.4, color: 0xffb02a });
      fx.burst('chip', f.x, y, f.z, { power: 1.3, n: 30, color: STEEL });
      fx.burst('ember', f.x, y, f.z, { power: 1.2, n: 34 });
      fx.burst('paper', f.x, y + 0.6, f.z, { power: 1.2, n: 26 });
      fx.burst('coin', f.x, y, f.z, { power: 1, n: 16 });
      fx.burst('smoke', f.x, f.y + 0.4, f.z, { power: 1.1, n: 12 });
      fx.ring(f.x, f.z, 9, 0xffb02a, 0.8);
      fx.mark('scorch', f.x, f.z, f.r * 2.6);
      for (let i = 0; i < 6; i++) fx.mark(i % 2 ? 'bolts' : 'oil', f.x + Math.sin(i * 1.9) * f.r * 2, f.z + Math.cos(i * 1.9) * f.r * 1.7, 0.6 + f.r * 0.4);
      stage.burst(f.x, f.y + 2, f.z, 16, 0xffb060, 1);
      sim.impact(0.9, 0, 0);
      hapticTick();
    });
  };
  bus.on('encounter', (e) => {
    // the last blow of a fight gets the pause the others don't
    if (e.state !== 'done' || !last || last.f.def.role === 'boss' || sim.time - last.at > 0.25) return;
    const { f, dx, dz } = last;
    const y = f.y + f.h * 0.55;
    fx.burst('star', f.x, y, f.z, { power: 1.05 });
    fx.burst('spark', f.x, y, f.z, { dx, dz, power: 1, n: 18 });
    fx.burst('ember', f.x, y, f.z, { dx, dz, power: 0.6, n: 10 });
    fx.ring(f.x, f.z, 5.5, 0xffd2a0, 0.55);
    stage.burst(f.x, f.y + 1.4, f.z, 9, 0xffe0b0, 0.85);
    sim.impact(0.7, dx, dz);
    hold(0.14);
    slow(0.3, 0.1);
    punch(0.09);
    hapticTick();
  });

  // ─── things ───
  bus.on('smash', (e) => {
    const y = stage.ground(e.x, e.z) + 0.5;
    fx.burst(STUFF_BURST[e.stuff], e.x, y, e.z, { power: 0.75, n: 15 });
    fx.burst('dust', e.x, y, e.z, { power: 0.5, n: 5 });
    if (e.stuff === 'wood') fx.burst('chip', e.x, y, e.z, { power: 0.5, n: 6, color: 0x7a5a40 });
    cam.impact(0.24, 0, 0);
  });
  bus.on('knock', (e) => fx.burst(STUFF_BURST[e.stuff], e.x, stage.ground(e.x, e.z) + 0.6, e.z, { power: 0.2 }));
  bus.on('open', (e) => {
    const { x, z } = e.prop;
    const y = stage.ground(x, z) + 0.6;
    fx.ring(x, z, 2.4, 0xffc46a, 0.5);
    fx.burst('star', x, y + 0.2, z, { power: 0.5 });
    fx.burst('ember', x, y, z, { power: 0.5, n: 12 });
    fx.burst('dust', x, y, z, { power: 0.3 });
    stage.burst(x, y + 0.6, z, 6, 0xffc27a, 0.7);
  });
  bus.on('gate', (e) => {
    const y = stage.ground(e.x, e.z);
    for (let i = -2; i <= 2; i++) fx.burst('dust', e.x + i * 0.9, y + 0.15, e.z, { power: 0.35, n: 3 });
    if (e.shut) fx.burst('spark', e.x, y + 0.2, e.z, { power: 0.5, n: 14 });
    if (Math.hypot(e.x - hero.x, e.z - hero.z) < 16) cam.impact(e.shut ? 0.42 : 0.25, 0, 0);
  });
  bus.on('drop', (e) => {
    const p = sim.pickups[sim.pickups.length - 1];
    // small change, rounds and flasks have no model of their own
    if (p && !p.object && !p.item) stage.scene.add((p.object = small(p.what as 'coupons' | 'ammo' | 'soup')));
    const y = stage.ground(e.x, e.z) + 0.5;
    if (!e.item) return;
    const c = GRADE_COLOR[(sim.wear.defOf(e.item)).grade];
    fx.burst('star', e.x, y, e.z, { power: 0.45, color: c });
    fx.burst('spark', e.x, y, e.z, { power: 0.45, n: 10, color: c });
    fx.ring(e.x, e.z, 1.7, c, 0.45);
  });
  bus.on('got', (e) => {
    const c = e.what === 'coupons' ? 0xf0b848 : e.what === 'ammo' ? 0xd8c8a8 : 0xf08a34;
    fx.burst('spark', hero.x, hero.y + 1, hero.z, { power: 0.12, n: e.what === 'coupons' ? 4 : 6, color: c });
    if (e.what === 'soup') fx.burst('steam', hero.x, hero.y + 1.7, hero.z, { power: 0.2 });
  });
  bus.on('gotItem', (e) => {
    const c = GRADE_COLOR[sim.wear.defOf(e.item).grade];
    fx.ring(hero.x, hero.z, e.better ? 2.4 : 1.5, c, 0.4);
    fx.burst('spark', hero.x, hero.y + 1.2, hero.z, { power: 0.3, n: e.better ? 14 : 7, color: c });
  });
  bus.on('equip', (e) => {
    if (!e.item || app.mode === 'title') return;
    fx.burst('star', hero.x, hero.y + 1.3, hero.z, { power: 0.3 });
    fx.burst('spark', hero.x, hero.y + 1.3, hero.z, { power: 0.35, n: 9 });
  });
  bus.on('implant', () => fx.burst('bolt', hero.x, hero.y + 1.2, hero.z, { power: 0.3 }));
  bus.on('tenant', (e) => {
    void e;
    fx.ring(hero.x, hero.z, 4, 0xffd8a0, 0.7);
    fx.burst('ember', hero.x, hero.y + 1, hero.z, { power: 0.5, n: 14 });
  });

  // ─── the Fitter ───
  bus.on('shoot', (e) => {
    const a = hero.aimYaw;
    const x = hero.x + Math.sin(a) * 0.85 + Math.cos(a) * 0.3;
    const z = hero.z + Math.cos(a) * 0.85 - Math.sin(a) * 0.3;
    const y = hero.y + 1.45;
    const heavy = e.sound === 'thump';
    if (e.sound === 'hose') return fx.burst('splash', x, y, z, { dx: Math.sin(a), dz: Math.cos(a), power: 0.12, n: 3 });
    if (e.sound === 'zap') return fx.burst('bolt', x, y, z, { power: 0.15 });
    fx.burst('star', x, y, z, { power: heavy ? 0.45 : 0.12, color: 0xffd27a });
    if (heavy) fx.burst('smoke', x, y, z, { dx: Math.sin(a), dz: Math.cos(a), power: 0.2, n: 3 });
    // a spent case, out to the side
    if (e.sound !== 'twang' && e.sound !== 'whirr') fx.burst('chip', x, y, z, { dx: Math.cos(a), dz: -Math.sin(a), power: 0.05, n: 1, color: 0xd8a848 });
  });
  bus.on('dry', () => fx.burst('dust', hero.x + Math.sin(hero.aimYaw) * 0.8, hero.y + 1.45, hero.z + Math.cos(hero.aimYaw) * 0.8, { power: 0.05, n: 2 }));
  bus.on('dodge', (e) => {
    const y = hero.y + 0.15;
    const { x: dx, z: dz } = hero.dodgeDir;
    if (e.kind === 'dash' || e.kind === 'skate' || e.kind === 'ram') fx.burst('spark', e.x, y, e.z, { dx: -dx, dz: -dz, power: 0.45, n: 10 });
    fx.burst('dust', e.x, y, e.z, { dx: -dx, dz: -dz, power: 0.55 });
    if (e.kind === 'hop') fx.ring(e.x, e.z, 1.1, 0xc8bcb0, 0.25);
  });
  bus.on('land', (e) => fx.burst('dust', e.x, hero.y + 0.1, e.z, { power: 0.3 }));
  bus.on('step', (e) => {
    const side = (e.left ? 0.14 : -0.14);
    const x = e.x + Math.cos(hero.yaw) * side;
    const z = e.z - Math.sin(hero.yaw) * side;
    const heavy = e.gait === 'stomp' ? 0.22 : 0.02;
    if (sim.land.mood.weather === 'rain') fx.burst('splash', x, hero.y + 0.05, z, { power: heavy + 0.04, n: 3 });
    else fx.burst('dust', x, hero.y + 0.08, z, { power: heavy, n: e.gait === 'stomp' ? 4 : 1, color: sim.land.mood.weather === 'snow' ? 0xe4e8f4 : undefined });
  });
  bus.on('soup', () => {
    fx.burst('steam', hero.x, hero.y + 1.8, hero.z, { power: 0.35 });
    fx.burst('soup', hero.x + Math.sin(hero.yaw) * 0.3, hero.y + 1.5, hero.z + Math.cos(hero.yaw) * 0.3, { power: 0.2, n: 6 });
    sim.after(0.28, () => fx.ring(hero.x, hero.z, 1.8, 0xcdf2a4, 0.4));
  });
  bus.on('heroHurt', (e) => {
    const p = clamp(0.25 + e.share * 2, 0, 1);
    // stuffing out of the coat
    fx.burst('star', hero.x, hero.y + 1.1, hero.z, { power: 0.2 + p * 0.4, color: 0xff7a4a });
    fx.burst('feather', hero.x, hero.y + 1.1, hero.z, { power: p * 0.6, n: 2 + Math.round(p * 5), color: 0xf0e0c8 });
    fx.burst('spark', hero.x, hero.y + 1.1, hero.z, { power: p * 0.5, n: 6 });
    hapticTick();
  });
  bus.on('heroDown', () => {
    fx.burst('glass', hero.x, hero.y + 1.7, hero.z, { power: 0.9 });
    fx.burst('smoke', hero.x, hero.y + 0.6, hero.z, { power: 0.7 });
    fx.burst('feather', hero.x, hero.y + 1, hero.z, { power: 0.8, color: 0xf0e0c8 });
    cam.impact(0.8, 0, 0);
    punch(0.1);
  });
  bus.on('heroUp', () => {
    fx.burst('ember', hero.x, hero.y + 0.8, hero.z, { power: 0.8, n: 18 });
    fx.burst('star', hero.x, hero.y + 1.4, hero.z, { power: 0.8 });
    stage.burst(hero.x, hero.y + 1.6, hero.z, 9, 0xffd8a0, 0.9);
  });
  bus.on('grade', () => {
    fx.ring(hero.x, hero.z, 3.4, 0xffe0a0, 0.6);
    fx.burst('ember', hero.x, hero.y + 0.6, hero.z, { power: 0.8, n: 22, color: 0xffd27a });
    fx.burst('star', hero.x, hero.y + 1.6, hero.z, { power: 0.7 });
    stage.burst(hero.x, hero.y + 2, hero.z, 8, 0xffe0a0, 0.8);
  });

  // ─── the staff ───
  bus.on('foeSpawn', (e) => {
    const f = e.foe;
    if (!f.awake || f.def.role === 'boss' || Math.hypot(f.x - hero.x, f.z - hero.z) > 18) return;
    fx.burst('smoke', f.x, f.y + 0.3, f.z, { power: 0.25, n: 4 });
    fx.ring(f.x, f.z, f.r + 0.8, 0xd8c8b8, 0.35);
  });
  // the glint that says "now": a second sign beside the shape on the floor and the sound
  bus.on('tell', (e) => fx.burst('star', e.foe.x, e.foe.y + e.foe.h + 0.15, e.foe.z, { power: 0.04, color: 0xff8a5a }));
  bus.on('hype', (e) => fx.ring(e.foe.x, e.foe.z, e.foe.r + 0.9, 0xffb060, 0.4));
  bus.on('boss', (e) => {
    const f = e.foe;
    if (e.state === 'dead') return;
    fx.ring(f.x, f.z, e.state === 'in' ? 7 : 5.5, 0xffb060, 0.7);
    fx.burst('smoke', f.x, f.y + 0.3, f.z, { power: 0.8, n: 8 });
    fx.burst('dust', f.x, f.y + 0.2, f.z, { power: 0.9 });
    if (e.state === 'phase') {
      fx.burst('star', f.x, f.y + f.h * 0.6, f.z, { power: 1.1 });
      fx.burst('spark', f.x, f.y + f.h * 0.6, f.z, { power: 1, n: 22 });
      stage.burst(f.x, f.y + 2, f.z, 11, 0xffc890, 0.9);
      hold(0.1);
      punch(0.06);
    }
    cam.impact(0.6, 0, 0);
  });
  bus.on('floor', () => {
    slowed++;
    sim.slow = 1;
    last = null;
  });

  /** Coupons are a torn strip, rounds come in a tin, soup in a flask. */
  const shapes: Partial<Record<string, Shape>> = {};
  const small = (what: 'coupons' | 'ammo' | 'soup'): THREE.Object3D => {
    const s = (shapes[what] ??= (() => {
      const q = new Shape();
      if (what === 'coupons')
        q.box(0.3, 0.03, 0.17, { at: [0, 0.17, 0], rot: [0.5, 0, 0.12], color: 0xf6d684, glow: 0.45, tile: 'plain' })
          .box(0.05, 0.035, 0.17, { at: [0.02, 0.172, 0], rot: [0.5, 0, 0.12], color: 0xb85a3a, glow: 0.3, tile: 'plain' })
          .box(0.28, 0.03, 0.16, { at: [0.05, 0.1, 0.05], rot: [0.3, 0.5, -0.1], color: 0xe0b45c, glow: 0.35, tile: 'plain' });
      else if (what === 'ammo')
        q.box(0.4, 0.26, 0.28, { at: [0, 0.16, 0], color: 0x8fa3b4, tile: 'enamel', glow: 0.12 })
          .box(0.42, 0.06, 0.3, { at: [0, 0.31, 0], color: 0xe8dcc0, tile: 'plain', glow: 0.25 })
          .cyl(0.035, 0.035, 0.16, { at: [-0.1, 0.4, 0], color: 0xe0a848, sides: 5, glow: 0.4, tile: 'plain' })
          .cyl(0.035, 0.035, 0.16, { at: [0.02, 0.41, 0.03], color: 0xe0a848, sides: 5, glow: 0.4, tile: 'plain' })
          .cyl(0.035, 0.035, 0.16, { at: [0.12, 0.39, -0.03], color: 0xe0a848, sides: 5, glow: 0.4, tile: 'plain' });
      else
        q.cyl(0.13, 0.15, 0.4, { at: [0, 0.24, 0], color: 0xc85a34, sides: 8, tile: 'enamel', glow: 0.15 })
          .cyl(0.1, 0.13, 0.1, { at: [0, 0.48, 0], color: 0xe8dcc0, sides: 8, tile: 'chrome', glow: 0.2 })
          .cyl(0.09, 0.09, 0.12, { at: [0, 0.58, 0], color: 0xe8dcc0, sides: 8, tile: 'plain', glow: 0.3 });
      return q;
    })());
    const g = new THREE.Group();
    g.add(stage.mesh(s));
    return g;
  };
}
