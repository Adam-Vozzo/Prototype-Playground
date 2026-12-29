import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import type { Bar } from '../game/solids';
import { focusOf } from '../game/registry';
import { SURFACES } from '../game/surfaces';
import { veil } from '../sim/elements';
import { pictureEye } from './camera';
import { clamp, flat, massOf, turnTo, UP, type Me } from './me';

/** Where the hero looks: the aim point, the lock, what the line would take, and how easily they are seen. */
export interface Eyes {
  update(dt: number): void;
  /** Choose again what the line would take. Done on firing too, so a quick flick of the view counts. */
  find(): void;
  /** For the line: the bar behind `p.reach`, if it is one. */
  bar: Bar | null;
  /** What `aim` rests on. */
  aimed: Entity | null;
}
const BESIDE = 0.36; // from the skin of a post to the middle of whoever hangs next to it
export const LIGHT = 30; // kg: lighter than this comes to you

export function makeEyes(me: Me): Eyes {
  const { p, g } = me;
  const eye = new T.Vector3(),
    dir = new T.Vector3(),
    chest = new T.Vector3(),
    q = new T.Vector3(),
    f = new T.Vector3(),
    near = new T.Vector3();
  const reach = { at: new T.Vector3(), target: null as Entity | null, kind: 'anchor' as 'anchor' | 'pin' | 'creature' | 'thing' };
  let tick = 0,
    hidden = 0,
    flick = 0,
    dim = 1;

  const e: Eyes = { update, find, bar: null, aimed: null };

  /** Angle off the middle of the view, radians. */
  const off = (at: V3) => dir.angleTo(q.copy(at).sub(eye));
  const loose = () => (g.input.device === 'keys' ? 1 : 1.5);

  function look() {
    pictureEye(g.camera, eye);
    g.camera.getWorldDirection(dir);
    chest.copy(p.pos).addScaledVector(UP, 0.95);
    // Start the ray level with the hero, so walls between them and the camera don't count.
    const skip = Math.max(0, q.copy(chest).sub(eye).dot(dir));
    const from = q.copy(eye).addScaledVector(dir, skip);
    const h = g.solids.ray(from.clone(), dir, 60);
    p.aim.copy(eye).addScaledVector(dir, skip + (h ? h.distance : 60));
    p.sticks = !!h && !!SURFACES[h.surface].soft;
    e.aimed = null;
    let best = (p.aiming ? 0.075 : 0.045) * loose();
    const far = h ? h.distance + skip : 60;
    for (const o of g.things.all) {
      if (!o.hit || o === p || o === p.carrying || o.gone || o.tags.has('pin')) continue;
      focusOf(o, f);
      const d = f.distanceTo(eye);
      if (d > Math.min(45, far + 1.5) || d < skip) continue;
      // Being on the body counts as dead centre.
      const a = Math.max(0, off(f) - (o.radius * 0.8) / d) * (o.tags.has('creature') ? 1 : 1.6);
      if (a >= best || !g.solids.sight(chest, f)) continue;
      best = a;
      e.aimed = o;
    }
    if (p.lock && p.aiming) e.aimed = p.lock;
    if (e.aimed) {
      focusOf(e.aimed, p.aim);
      p.sticks = e.aimed.tags.has('creature') || !!e.aimed.traits?.soft;
    }
  }

  /* ---------- lock ---------- */

  const lockable = (o: Entity) => o.lockable && !o.gone && o !== p && (o.hp === undefined || o.hp > 0);
  function choose(side = 0): Entity | null {
    const range = me.t.camera.lockRange;
    let best: Entity | null = null,
      top = 0;
    for (const o of g.things.near(p.pos, range)) {
      if (!lockable(o) || o === p.lock) continue;
      focusOf(o, f);
      const d = f.distanceTo(chest),
        a = off(f);
      const turn = -turnTo(me.view, Math.atan2(f.x - p.pos.x, f.z - p.pos.z));
      if (side && Math.sign(turn) !== side) continue;
      if (a > 1.5 && d > 4) continue;
      const score = side ? 4 - a * 2 - (d / range) * 0.5 : 3 * (1 - d / range) + 2 * (1 - Math.min(1, a / 0.9)) + (o.scan?.().tone === 'threat' ? 1 : 0);
      if (score <= top || !g.solids.sight(chest, f)) continue;
      top = score;
      best = o;
    }
    return best;
  }
  function locking(dt: number) {
    const i = g.input;
    flick -= dt;
    if (i.pressed('lock') && !me.frozen) {
      if (p.lock) p.lock = null;
      else {
        p.lock = choose();
        g.sound.play(p.lock ? 'ui-move' : 'ui-no');
      }
      hidden = 0;
      return;
    }
    const o = p.lock;
    if (!o) return;
    // A sharp look to one side moves the lock that way.
    if (flick <= 0 && Math.abs(i.look.x) > (i.device === 'pad' ? 0.042 : 0.13)) {
      const next = choose(Math.sign(i.look.x));
      flick = 0.3;
      if (next) {
        p.lock = next;
        g.sound.play('ui-move');
        return;
      }
    }
    hidden = g.solids.sight(chest, focusOf(o, f)) ? 0 : hidden + dt;
    const lost = f.distanceTo(chest) > me.t.camera.lockRange + 4 || hidden > 1.2;
    if (!lost && lockable(o)) return;
    // When one falls, go straight to the next if it is close.
    p.lock = null;
    if (!lost) {
      const next = choose();
      if (next && next.pos.distanceTo(p.pos) < 9) p.lock = next;
    }
  }

  /* ---------- the line's choice ---------- */

  /** How far off a thing is for the line. Up and down matter less: you swing from things above where you look. */
  function stray(at: V3) {
    q.copy(at).sub(eye);
    const h = turnTo(Math.atan2(dir.x, dir.z), Math.atan2(q.x, q.z)) * Math.min(1, flat(q) / 3),
      v = Math.atan2(q.y, flat(q)) - Math.asin(clamp(dir.y, -1, 1));
    return Math.hypot(h, v * (v > 0 ? 0.5 : 0.8));
  }
  function find() {
    const range = me.t.line.range,
      cone = 0.42 * loose() * (p.grounded ? 1 : 1.25);
    let top = -1,
      bar: Bar | null = null;
    reach.target = null;
    const weigh = (at: V3, bonus: number): boolean => {
      const d = at.distanceTo(chest);
      if (d > range || d < 1.6) return false;
      const a = stray(at);
      if (a > cone) return false;
      const score = 3 * (1 - a / cone) + 1.1 * (1 - d / range) + bonus;
      if (score <= top) return false;
      // Behind the hero, between them and the camera.
      if (q.copy(at).sub(chest).dot(dir) < -0.35 * d) return false;
      if (g.solids.ray(chest, q.divideScalar(d), d - 0.4)) return false;
      // In sight, but there is a side between that no body gets past.
      if (g.solids.gated(chest, at)) return false;
      top = score;
      return true;
    };
    for (const o of g.things.all) {
      if (o === p || o.gone || o.carriedBy || o === p.carrying) continue;
      const anchor = o.tags.has('anchor'),
        pin = o.tags.has('pin'),
        beast = o.tags.has('creature');
      if (!anchor && !beast && !pin && !(o.carry || (o.tags.has('pickup') && massOf(o) < LIGHT))) continue;
      focusOf(o, f);
      if (!weigh(f, o === p.lock ? 1.2 : anchor ? 0.35 : beast ? 0.1 : -0.5)) continue;
      reach.at.copy(f);
      reach.target = o;
      reach.kind = pin ? 'pin' : anchor ? 'anchor' : beast ? 'creature' : 'thing';
      bar = null;
    }
    for (const b of g.solids.bars) {
      if (b.owner || b.kind === 'pole') continue;
      // The point of the cable nearest the middle of the view.
      closest(b, near);
      const before = top;
      if (!weigh(near, 0.1)) continue;
      // Not where it is tied, inside the post.
      const L = b.a.distanceTo(b.b),
        free = g.solids.outside(b, near.distanceTo(b.a), BESIDE);
      if (free === null) {
        top = before;
        continue;
      }
      near.lerpVectors(b.a, b.b, L ? free / L : 0);
      reach.at.copy(near);
      reach.target = null;
      reach.kind = 'anchor';
      bar = b;
    }
    p.reach = top > 0 ? reach : null;
    e.bar = p.reach ? bar : null;
  }
  const u = new T.Vector3(),
    w = new T.Vector3();
  /** Point of a bar closest to the ray out of the camera. */
  function closest(b: Bar, out: V3) {
    u.copy(b.b).sub(b.a);
    w.copy(b.a).sub(eye);
    const uu = u.dot(u),
      ud = u.dot(dir),
      wd = w.dot(dir),
      wu = w.dot(u),
      den = uu - ud * ud;
    const k = den < 1e-6 ? 0.5 : clamp((ud * wd - wu) / den, 0.02, 0.98);
    out.copy(b.a).addScaledVector(u, k);
  }

  /* ---------- being seen ---------- */

  function seen() {
    const s = me.hero.skin.uniforms,
      a = s.uAmbient.value,
      k = s.uKey.value;
    const lit = (a.r + a.g + a.b) * 0.33 + (k.r + k.g + k.b) * 0.2;
    let v = clamp(0.25 + lit * 0.95, 0.35, 1);
    v *= p.crouch ? 0.55 : 1;
    v *= 0.72 + 0.28 * clamp(flat(p.vel) / 5, 0, 1);
    q.copy(p.pos).addScaledVector(UP, 0.6);
    if (g.solids.zone('shade', q)) v *= 0.35;
    v *= 1 - veil(g, q);
    if (p.move === 'swim') v *= 0.55;
    dim += (v - dim) * 0.2;
    p.visibility = clamp(dim, 0, 1);
  }

  function update(dt: number) {
    look();
    locking(dt);
    if (tick++ % 3 === 0) {
      if (me.knows('catch')) find();
      else p.reach = null;
    }
    if (tick % 4 === 0) seen();
  }
  return e;
}
