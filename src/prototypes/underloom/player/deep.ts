import * as T from 'three';
import type { SoundLoop, V3 } from '../game/types';
import { SURFACES } from '../game/surfaces';
import { GROUND_Y } from '../game/solids';
import { chemistry, slowed } from '../sim/elements';
import { ahead, clamp, DOWN, flat, headingOf, UP, type Me } from './me';

/** Lead soles: walking about on the bottom, with the air there is in a hat. */
export interface Deep {
  /** Lead on, and down. */
  sink(): void;
  /** Lead off: back to swimming. */
  float(): void;
  /** One step of walking, jumping or being knocked about down there. */
  step(dt: number): void;
  /** Air, wherever the hero is. */
  breathe(dt: number): void;
  draw(dt: number): void;
  dispose(): void;
}
/** Seconds of air, and the bubbles it is counted in. */
const AIR = 45,
  BUBBLES = 9;
const G = 9.5, // everything falls as if it had been asked to
  SINK = 3.6,
  LEAP = 7.4;

export function makeDeep(me: Me): Deep {
  const { p, g } = me;
  const q = new T.Vector3(),
    d = new T.Vector3(),
    was = new T.Vector3(),
    pale = new T.Color(0xd6f2f4),
    faint = new T.Color(0x9fd6dc);
  const rising: { at: V3; size: number; t: number; n: number }[] = [];
  let since = 0,
    stride = 0,
    cool = 0,
    past = 0,
    drowning = 0,
    low = false,
    refilling = false,
    kept = BUBBLES,
    n = 0,
    hum: SoundLoop | null | undefined = null;

  const water = (y: number) => g.solids.zone('water', q.copy(p.pos).addScaledVector(UP, y));
  function bubble(at: V3, size = 0.07) {
    if (rising.length < 40) rising.push({ at: at.clone(), size, t: 0, n: n++ });
  }
  /** Right in front of the lens a bubble would be the whole picture: there it is let go of. */
  const clear = (at: V3) => T.MathUtils.smoothstep(at.distanceTo(g.camera.position), 0.6, 1.8);
  const rim = (k: number, out: V3) => {
    const a = (k / BUBBLES) * Math.PI * 2 + g.time * 0.25;
    return out.set(Math.sin(a) * 0.195, -0.01, Math.cos(a) * 0.195).applyMatrix4(me.hero.hat.matrixWorld);
  };

  function sink() {
    g.input.consume('crouch');
    p.deep = true;
    since = past = 0;
    p.grounded = false;
    p.vel.y = Math.min(p.vel.y, -1.5);
    me.to('air');
    g.sound.play('hero.plumb-on', p.pos);
    g.fx.burst('splash', q.copy(p.pos).addScaledVector(UP, 0.7), { count: 8, speed: 1.5 });
    for (let i = 0; i < 6; i++) bubble(q.copy(p.pos).add(d.set(Math.sin(i * 2.4) * 0.3, 0.3 + i * 0.12, Math.cos(i * 2.4) * 0.3)), 0.05 + 0.02 * (i % 3));
  }
  function float() {
    g.input.consume('crouch');
    p.deep = false;
    p.grounded = false;
    p.vel.y = Math.max(p.vel.y, 2.4);
    me.to('swim');
    g.sound.play('hero.plumb-off', p.pos);
    silt(10);
  }
  const silt = (count: number) => g.fx.burst('dust', p.pos.clone(), { count, speed: 0.8, size: 0.6, color: 0xb9b39c });

  function step(dt: number) {
    since += dt;
    cool -= dt;
    const i = g.input,
      z = water(0.55),
      ready = !me.frozen && me.stun <= 0 && p.move !== 'stagger';
    if (p.move === 'stagger' && me.stun <= 0) me.to(p.grounded ? 'ground' : 'air');
    if (!z || (p.grounded && z.box.max.y - p.pos.y < 1.0)) {
      // Walked up out of it.
      p.deep = false;
      me.peak = p.pos.y;
      return me.to(p.grounded ? 'ground' : 'air');
    }
    // Crouch again, or go on holding a jump past its top: either says up.
    past = !p.grounded && p.vel.y < 0 && i.held('jump') && since > 0.8 ? past + dt : 0;
    if (ready && since > 0.25 && (i.pressed('crouch') || past > 0.22)) return float();
    me.peak = p.pos.y;
    me.since.ground = p.grounded ? 0 : 9;
    p.crouch = false;

    /* up and down */
    if (ready && p.grounded && i.buffered('jump', 0.15)) {
      i.consume('jump');
      p.vel.y = LEAP;
      p.grounded = false;
      me.rising = true;
      g.bus.emit('jump', { at: p.pos.clone(), kind: 'ground' });
      g.sound.play('hero.stroke', p.pos, { pitch: 0.8 });
      silt(8);
      me.noise(4, 'jump');
    }
    if (me.rising && (p.vel.y < 0 || !i.held('jump'))) {
      if (p.vel.y > 0) p.vel.y *= 0.5;
      me.rising = false;
    }
    if (!p.grounded) p.vel.y = Math.max(p.vel.y - G * dt, p.vel.y < -SINK ? p.vel.y + 20 * dt : -SINK);

    /* along */
    const run = i.held('dash') && p.wish.lengthSq() > 0.25 && !p.attack && !p.aiming;
    p.sprint = false;
    const top = (run ? 4.4 : 3.2) * me.slow * slowed(p) * (p.carrying ? 0.9 : 1);
    d.copy(p.wish).multiplyScalar(ready ? top : 0);
    // The current leans on you; the lead leans back.
    d.addScaledVector(me.flow, p.grounded ? 0.4 : 0.7).sub(p.vel).setY(0);
    d.clampLength(0, (p.grounded ? 13 : 6) * dt);
    p.vel.x += d.x;
    p.vel.z += d.z;
    if (!p.grounded) p.vel.y += me.flow.y * 0.7 * dt * 4;
    if (ready && cool <= 0 && me.knows('running') && i.buffered('dash', 0.12)) {
      i.consume('dash');
      cool = 0.9;
      const go = p.wish.lengthSq() > 0.04 ? d.copy(p.wish).normalize() : ahead(p.yaw, d);
      p.vel.addScaledVector(go, 6.5);
      p.yaw = headingOf(go);
      g.sound.play('hero.stroke', p.pos, { pitch: 1.1 });
      g.bus.emit('dash', { at: p.pos.clone(), dir: go.clone() });
      for (let k = 0; k < 5; k++) bubble(q.copy(p.pos).add(new T.Vector3(Math.sin(k) * 0.2, 0.3 + 0.15 * k, Math.cos(k) * 0.2)));
      silt(6);
    }
    if (p.lock) me.face(headingOf(q.copy(p.lock.pos).sub(p.pos)), dt, 8);
    else if (p.aiming) me.face(me.view, dt, 12);
    else if (p.wish.lengthSq() > 0.01 && ready && !p.attack) me.face(headingOf(p.wish), dt, 8);

    /* go */
    const ny = p.groundNormal;
    was.copy(p.pos);
    d.copy(p.vel).multiplyScalar(dt);
    if (p.grounded) d.y = -(ny.x * d.x + ny.z * d.z) / Math.max(0.3, ny.y);
    const falling = -p.vel.y,
      r = g.solids.move(p.pos, d, p.radius, p.height, { step: 0.45, snap: p.grounded ? 0.4 : 0 });
    if (r.wall) {
      const into = p.vel.x * r.wall.x + p.vel.z * r.wall.z;
      if (into < 0) {
        p.vel.x -= r.wall.x * into;
        p.vel.z -= r.wall.z * into;
      }
    }
    if (r.ceiling && p.vel.y > 0) p.vel.y = 0;
    const landed = r.grounded && !p.grounded && p.vel.y <= 0;
    p.grounded = r.grounded && p.vel.y <= 0;
    me.ride = p.grounded ? r.mover : null;
    if (p.grounded) {
      p.vel.y = 0;
      p.groundSurface = r.surface;
      const c = g.solids.ray(q.copy(p.pos).addScaledVector(UP, 0.25), DOWN, 0.7);
      if (c && c.normal.y > GROUND_Y) p.groundNormal.copy(c.normal);
      else p.groundNormal.set(0, 1, 0);
      if (SURFACES[r.surface].hurt) p.hurt({ kind: 'fall', damage: 1, from: null, at: p.pos.clone(), dir: UP.clone(), knock: 5 }, g);
    }
    if (landed) {
      p.landed = Math.min(9, falling * 2);
      g.sound.play('step-lead', p.pos, { gain: 1, pitch: 0.85 });
      g.bus.emit('land', { at: p.pos.clone(), surface: r.surface, speed: falling });
      silt(14);
      me.noise(5, 'land');
    }
    if (p.move !== 'stagger') me.to(p.grounded ? 'ground' : 'air');
    if (p.grounded) {
      stride += flat(p.vel) * dt;
      if (stride > 1.05) {
        stride = 0;
        g.sound.play('step-lead', p.pos, { gain: run ? 0.9 : 0.65 });
        g.bus.emit('step', { at: p.pos.clone(), surface: r.surface, speed: flat(p.vel) });
        silt(3);
        me.noise(run ? 5 : 3, 'step');
      }
    }
  }

  function breathe(dt: number) {
    const z = p.move === 'swim' || p.deep ? water(0.55) : null,
      head = p.pos.y + (p.move === 'swim' ? 1.0 : 1.25),
      under = !!z && z.box.max.y > head + 0.1 && p.hp > 0;
    if (!under && p.breath === undefined) return void (hum && (hum.stop(), (hum = null)));
    const had = p.breath ?? 1,
      fresh = !under || !!g.solids.zone('air', q.copy(p.pos).addScaledVector(UP, 1.1));
    if (fresh) {
      if (!refilling && had < 0.85) {
        g.sound.play('hero.air-full', p.pos, { gain: clamp(1.2 - had, 0.3, 1) });
        if (!under) g.sound.play('hero.surface', p.pos);
      }
      refilling = true;
      const now = had + dt / 0.9;
      p.breath = under ? Math.min(1, now) : now >= 1 ? undefined : now;
      low = false;
      drowning = 0;
      kept = Math.ceil((p.breath ?? 1) * BUBBLES);
      return;
    }
    if (p.breath === undefined) {
      g.sound.play('hero.under', p.pos);
      kept = BUBBLES;
    }
    refilling = false;
    p.breath = Math.max(0, had - dt / (AIR * (g.save.settings.assist?.breath ?? 1)));
    const left = Math.ceil(p.breath * BUBBLES);
    if (left < kept) {
      // One of the bubbles under the brim lets go. That is the whole of the gauge.
      kept = left;
      bubble(rim(left, d), 0.1);
      bubble(d, 0.06);
      g.sound.play('hero.bubble', p.pos, { pitch: 1 + 0.05 * (BUBBLES - left) });
    }
    if (!low && p.breath * AIR < 10) {
      low = true;
      g.sound.play('hero.air-low', p.pos);
    }
    drowning = p.breath > 0 ? 0 : drowning + dt;
    if (drowning > 4) {
      drowning = 0;
      p.hurt({ kind: 'drown', damage: 1, from: null, at: q.copy(p.pos).setY(p.pos.y + 1).clone(), dir: UP.clone(), knock: 0 }, g);
    }
  }

  function draw(dt: number) {
    const { strokes } = chemistry(g);
    for (const b of rising) {
      b.t += dt;
      b.at.y += dt * (1.1 + b.size * 6);
      b.at.x += Math.sin(b.t * 9 + b.n) * dt * 0.25;
      strokes.card(b.at, b.size * (1 + b.t * 0.2) * (b.t > 2.4 ? 1.5 : 1), 'bubble', b.t > 2.4 ? 1 : 0, pale, 0.9 * clear(b.at), 0.35);
    }
    for (let i = rising.length - 1; i >= 0; i--) if (rising[i].t > 2.6 || !g.solids.zone('water', rising[i].at)) rising.splice(i, 1);
    if (p.breath === undefined) return;
    // Silver, held in by the brim. The last two shake.
    const left = p.breath * BUBBLES;
    for (let k = 0; k < Math.ceil(left); k++) {
      const part = clamp(left - k, 0, 1),
        s = (0.035 + 0.03 * part) * (left < 2 ? 1 + 0.3 * Math.sin(g.time * 22 + k) : 1);
      strokes.card(rim(k, q), s * 2, 'bubble', 0, k & 1 ? pale : faint, clear(q), 0.3);
    }
    if (left < 2 && Math.floor(g.time * 2) !== Math.floor((g.time - dt) * 2)) p.skin?.flash(0.18);
  }
  return { sink, float, step, breathe, draw, dispose: () => hum?.stop() };
}
