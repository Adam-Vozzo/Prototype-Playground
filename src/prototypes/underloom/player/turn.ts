import * as T from 'three';
import type { V3 } from '../game/types';
import { chemistry } from '../sim/elements';
import type { Combat } from './combat';
import { clamp, flat, headingOf, UP, type Me } from './me';

/**
 * On the Bias. Cloth cut on the slant gives: once in the air, everything the hero has by way of speed goes the way they point.
 * The stick says where, the camera how steep, and nothing on the stick is straight up. What counts of a fall is the height of it
 * and not the speed, since the air stops that growing after six metres.
 */
export interface Turn {
  begin(): void;
  /** One step of the breath before it goes. True while it holds the hero where they are. */
  hang(dt: number): boolean;
  /** They have just been thrown `dir`, at a speed: everything that shows and sounds of it. */
  away(dir: V3, speed: number): void;
  /** Something has bounced the hero: the fall that ended there is still to be had for a moment. */
  bounced(drop: number): void;
  update(dt: number): void;
  draw(dt: number): void;
  /** How far has been fallen, as the turn counts it. */
  fallen(): number;
}
/** Height that comes back out of a fall, straight up. */
const KEPT = 0.6;
/** Speeds, m/s: what a turn is worth from nothing, and the most there is. */
const LEAST = 9.1,
  MOST = 38;
/** Seconds of hang for the least and the most of them. */
const HANG = [0.066, 0.116];
const SLANT = Math.PI / 4,
  LEVEL = 0.24; // camera pitch that means the slant
const BANK = 0.5;
const SAFFRON = new T.Color(0xe9b44c),
  PALE = new T.Color(0xf3ead2),
  RUST = new T.Color(0xb1583a),
  SLATE = new T.Color(0x71809a);

export function makeTurn(me: Me, parts: { combat(): Combat }): Turn {
  const { p, g } = me;
  const from = new T.Vector3(),
    q = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    side = new T.Vector3();
  let speed = 0,
    had = 0, // sideways speed when it began
    bank = 0,
    kept = 0;
  /** Thread paid out behind, and small feathers that came off. */
  const seam: { at: V3; t: number }[] = [],
    plumes: { at: V3; t: number; n: number }[] = [];
  let gone = 9, // seconds since the last one went
    knot: V3 | null = null;

  const fallen = () => (p.vel.y < 0 ? Math.max(0, me.peak - p.pos.y) : 0);
  const lift = () => 2 * me.t.jump.rise;

  function begin() {
    const t = me.t;
    // Out of a dash it is worth no more than a run-up, or falling would be for fools.
    const run = p.move === 'dash' ? t.move.sprint * 1.14 : flat(p.vel);
    const down = Math.max(lift() * KEPT * Math.max(fallen(), bank > 0 ? kept : 0), p.vel.y > 0 ? p.vel.y ** 2 : (p.vel.y ** 2 * KEPT * t.jump.rise) / t.jump.fall);
    speed = clamp(Math.hypot(run, Math.sqrt(down)), LEAST, MOST);
    had = run;
    bank = 0;
    const power = (speed - LEAST) / (MOST - LEAST);
    if (p.move !== 'air') me.to('air');
    p.turn = { t: -(HANG[0] + (HANG[1] - HANG[0]) * power), dir: aimed(new T.Vector3()), power };
    p.vel.set(0, 0, 0);
    me.peak = p.pos.y;
    me.rising = false;
    me.since.jump = me.since.ground = 9;
    from.copy(p.pos);
    g.sound.play('hero.turn', p.pos, { pitch: 1.12 - 0.3 * power, gain: 0.7 + 0.3 * power });
    g.sound.play('hero.feather', p.pos, { gain: 0.6 });
    for (let i = 0; i < 2 + Math.round(power * 3); i++) plumes.push({ at: p.pos.clone().add(q.set(Math.sin(i * 1.7) * 0.25, 0.25 + 0.12 * i, Math.cos(i * 1.7) * 0.25)), t: 0, n: i });
  }
  /** Which way, as things are held now. */
  function aimed(out: V3): V3 {
    const stick = Math.min(1, p.wish.length()),
      foe = p.lock;
    if (stick < 0.15 && foe) {
      // Nothing held and an eye on somebody: at them, thrown as high as the distance asks.
      q.copy(foe.pos).sub(p.pos).y += foe.height * 0.6;
      const time = q.length() / speed;
      q.y += 0.5 * (q.y > 0 ? me.t.jump.rise : me.t.jump.fall) * time * time;
      if (q.lengthSq() > 0.5) return out.copy(q).normalize();
    }
    const steep = clamp(SLANT - (g.rigging.pitch - LEVEL) * 1.15, -0.5, 1.5),
      up = Math.PI / 2 + (steep - Math.PI / 2) * T.MathUtils.smoothstep(stick, 0.1, 0.5);
    if (stick < 0.02) return out.copy(UP);
    return out.copy(p.wish).setY(0).normalize().multiplyScalar(Math.cos(up)).setY(Math.sin(up));
  }
  function hang(dt: number): boolean {
    const turn = p.turn;
    if (!turn || turn.t >= 0) return false;
    // Still being pointed until it goes.
    aimed(turn.dir);
    if (flat(turn.dir) > 0.15) me.face(headingOf(turn.dir), dt, 40);
    p.vel.set(0, 0, 0);
    me.peak = p.pos.y;
    if ((turn.t += dt) < -1e-6) return true;
    turn.t = 0;
    p.vel.copy(turn.dir).multiplyScalar(speed);
    // A hop straight up doesn't take away the run they had.
    if (turn.power < 0.25 && p.wish.lengthSq() > 0.04 && flat(p.vel) < had) {
      q.copy(p.wish).setY(0).normalize().multiplyScalar(Math.min(had, me.t.move.run));
      if (flat(p.vel) < flat(q)) p.vel.set(q.x, p.vel.y, q.z);
    }
    if (flat(turn.dir) > 0.15) p.yaw = headingOf(turn.dir);
    send(turn);
    return false;
  }
  function send(turn: NonNullable<typeof p.turn>) {
    me.flung = speed;
    me.since.jump = 0;
    gone = 0;
    seam.length = 0;
    knot = p.pos.clone().addScaledVector(UP, 0.7);
    const at = p.pos.clone();
    g.bus.emit('jump', { at, kind: 'air' });
    g.sound.play('hero.fling', at, { pitch: 1.1 - 0.25 * turn.power, gain: 0.55 + 0.45 * turn.power });
    g.sound.play('dash', at, { pitch: 1.25 - 0.45 * turn.power, gain: 0.45 + 0.55 * turn.power });
    g.fx.burst('dust', at.clone().addScaledVector(UP, 0.5), { count: 5 + Math.round(12 * turn.power), color: 0xe9e6da, size: 0.7, speed: 2 + 4 * turn.power, dir: turn.dir.clone().negate() });
    g.rigging.kick(turn.dir, 0.25 + 0.75 * turn.power);
    if (turn.power > 0.35) g.shake(0.35 * turn.power);
    me.noise(5 + 9 * turn.power, 'jump');
  }
  function update(dt: number) {
    bank -= dt;
    gone += dt;
    const aloft = p.move === 'air' || p.move === 'glide' || p.move === 'plunge',
      fast = p.vel.length();
    if (p.turn) {
      if (p.turn.t >= 0) p.turn.t += dt;
      if (p.move !== 'air' || (p.turn.t > 0.3 + 0.35 * p.turn.power && fast < 11) || p.turn.t > 1.1) p.turn = null;
    }
    // Over once it is only a run again.
    if (me.flung && (!aloft || (gone > 0.2 && flat(p.vel) < me.t.move.run * 1.2 && p.vel.y < 0))) me.flung = 0;
    if (me.flung) parts.combat().fury = clamp((fast - 10) / 28, 0, 0.8);
    else parts.combat().fury = 0;
  }

  function draw(dt: number) {
    const { strokes } = chemistry(g),
      turn = p.turn;
    /* where it is about to go, drawn as a tailor would: two rows of tacking on the slant */
    if (turn && turn.t < 0) {
      const long = 1.6 + 3 * turn.power;
      a.copy(p.pos).addScaledVector(UP, 0.7);
      side.crossVectors(turn.dir, q.copy(g.camera.position).sub(a)).normalize().multiplyScalar(0.11);
      const k = clamp(1 + turn.t / HANG[1], 0.35, 1);
      for (let i = 0; i < 6; i++) {
        const n = (i + 0.5) / 6;
        if (n > k) break;
        q.copy(a).addScaledVector(turn.dir, 0.35 + n * long);
        b.copy(q).addScaledVector(turn.dir, long * 0.09);
        strokes.line(q.add(side), b.add(side), 0.07, 'thread', 0, SAFFRON, 0.95, 0.5);
        strokes.line(q.addScaledVector(side, -2), b.addScaledVector(side, -2), 0.07, 'thread', 0, PALE, 0.9, 0.3);
      }
    }
    /* thread paid out behind, that goes slack and sinks */
    if (me.flung && gone < 1.2 && p.move === 'air') {
      q.copy(p.pos).addScaledVector(UP, 0.62);
      const last = seam[seam.length - 1];
      if (!last || last.at.distanceToSquared(q) > 0.3) seam.push({ at: q.clone(), t: 0 });
      if (seam.length > 34) seam.shift();
    }
    for (let i = 0; i < seam.length; i++) {
      const s = seam[i];
      s.t += dt;
      s.at.y -= dt * Math.min(1.6, s.t * 2.2);
      s.at.x += Math.sin(i * 1.9 + s.t * 4) * dt * 0.35 * Math.min(1, s.t * 2);
      s.at.z += Math.cos(i * 2.3 + s.t * 4) * dt * 0.35 * Math.min(1, s.t * 2);
    }
    while (seam.length && seam[0].t > 0.95) seam.shift();
    for (let i = 1; i < seam.length; i++) {
      const s = seam[i],
        fade = clamp((0.95 - s.t) / 0.6, 0, 1);
      strokes.line(seam[i - 1].at, s.at, 0.075, 'thread', 0, SAFFRON, 0.95 * fade, 0.35);
    }
    if (me.flung && seam.length && p.move === 'air') strokes.line(seam[seam.length - 1].at, q.copy(p.pos).addScaledVector(UP, 0.62), 0.075, 'thread', 0, SAFFRON, 0.95, 0.35);
    /* a cross-stitch where the air was turned */
    if (knot && gone < 0.7) {
      const s = 0.2 * Math.min(1, gone * 14),
        fade = clamp((0.7 - gone) * 3, 0, 1);
      side.setFromMatrixColumn(g.camera.matrixWorld, 0);
      for (const n of [1, -1]) strokes.line(a.copy(knot).addScaledVector(side, -s).addScaledVector(UP, -s * n), b.copy(knot).addScaledVector(side, s).addScaledVector(UP, s * n), 0.08, 'thread', 0, n > 0 ? RUST : PALE, fade, 0.2);
    }
    for (const f of plumes) {
      // Down in slow swings, the way they do.
      f.t += dt;
      f.at.y -= dt * (0.55 + 0.5 * Math.abs(Math.cos(f.t * 3 + f.n)));
      f.at.x += Math.cos(f.t * 3 + f.n) * dt * 0.8;
      const tip = 0.9 * Math.sin(f.t * 3 + f.n);
      strokes.line(q.copy(f.at), a.copy(f.at).add(b.set(Math.sin(tip) * 0.24, Math.cos(tip) * 0.24, 0.05 * f.n)), 0.13, 'feather', 0, f.n % 2 ? PALE : SLATE, Math.min(1, (1.5 - f.t) * 3), 0);
    }
    while (plumes.length && plumes[0].t > 1.5) plumes.shift();
  }
  return {
    begin,
    hang,
    update,
    draw,
    fallen,
    away(dir, fast) {
      speed = fast;
      p.turn = { t: 0, dir: dir.clone(), power: clamp((fast - LEAST) / (MOST - LEAST), 0, 1) };
      p.yaw = headingOf(dir);
      send(p.turn);
    },
    bounced(drop) {
      if (drop < 1.5) return;
      kept = drop;
      bank = BANK;
    },
  };
}
