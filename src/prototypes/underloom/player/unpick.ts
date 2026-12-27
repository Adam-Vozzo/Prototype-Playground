import * as T from 'three';
import type { Entity, Seam, SoundLoop, V3 } from '../game/types';
import { thing } from '../game/registry';
import { chemistry } from '../sim/elements';
import { clamp, damp, headingOf, UP, type Me } from './me';

/** Red thread, and pulling it out. */
export interface Unpick {
  /** Before the hands look for something to use. */
  input(dt: number): void;
  draw(dt: number): void;
  stop(): void;
}
/** Seconds to a pull, the moment in it that the thread gives, and how near the beat a press has to be to count. */
const PULL = 0.5,
  GIVES = 0.34,
  NEAR = 0.11;
const REACH = 1.55,
  STITCH = 0.24;

export function makeUnpick(me: Me): Unpick {
  const { p, g } = me;
  /** How many pulls are out of each. It keeps: a seam half undone stays that way. */
  const out = new WeakMap<Seam, number>();
  const at = new T.Vector3(),
    q = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    side = new T.Vector3(),
    chest = new T.Vector3(),
    red = new T.Color(0xd8342c),
    deep = new T.Color(0x8e1c1c),
    lit = new T.Color(0xff6a52);
  let near: Entity | null = null,
    t = 0,
    idle = 0,
    beat = 0,
    twice = false,
    gave = false,
    hum: SoundLoop | null | undefined = null;
  /** Thread that has been pulled and is still in the air. */
  const loops: { from: V3; to: V3; t: number; long: number }[] = [];

  const open = (s: Seam) => s.open?.() !== false;
  const pulls = (s: Seam) => Math.max(1, Math.round(s.pulls ?? 6));
  /** The point `k` (0..1) of the way along. */
  function along(line: V3[], k: number, to: V3): V3 {
    let long = 0;
    for (let i = 1; i < line.length; i++) long += line[i].distanceTo(line[i - 1]);
    let left = clamp(k, 0, 1) * long;
    for (let i = 1; i < line.length; i++) {
      const d = line[i].distanceTo(line[i - 1]);
      if (left <= d || i === line.length - 1) return to.copy(line[i - 1]).lerp(line[i], d ? Math.min(1, left / d) : 0);
      left -= d;
    }
    return to.copy(line[0]);
  }
  const done = (s: Seam) => (out.get(s) ?? 0) / pulls(s);

  /** The prompt stands where the loose end is, and moves with it. */
  const grip: Entity = {
    ...thing('seam', new T.Object3D(), ['interact'], new T.Vector3()),
    radius: 0.12,
    height: 0.1,
    interact: {
      label: 'Unpick',
      radius: REACH,
      ready: () => !!near && !p.unpicking && !p.carrying,
      use() {
        if (!near) return;
        if (!me.knows('unpick')) {
          me.fumble('unpick', grip.pos);
          g.ui.toast('Sewn shut, and it only pulls tighter. There is a knack to red thread, and you haven’t learnt it yet.');
          return;
        }
        start(near);
      },
    },
    scan: () => ({
      id: 'red-thread',
      title: 'Red Stitching',
      sort: 'MECHANISM',
      tone: 'use',
      text: 'Close, even and in a hurry. It was put in from this side by someone who did not mean to come back through.',
      facts: me.knows('unpick') ? ['Hold to pull it out', 'On the beat, two come at once'] : ['The end is right there', 'You have not the knack of it yet'],
    }),
    update() {},
  };
  function find(): Entity | null {
    let best: Entity | null = null,
      far = REACH + 0.25;
    chest.copy(p.pos).addScaledVector(UP, 0.8);
    for (const e of g.things.near(chest, 7)) {
      const s = e.seam;
      if (!s || e.gone || !open(s) || done(s) >= 1) continue;
      along(s.line(), done(s), q);
      // Any of it in reach will do: the loose end runs along to meet you.
      let d = q.distanceTo(chest);
      for (const v of s.line()) d = Math.min(d, v.distanceTo(chest));
      if (d < far) {
        far = d;
        best = e;
        at.copy(q);
      }
    }
    return best;
  }
  function start(of: Entity) {
    me.drop();
    p.attack = null;
    t = beat = idle = 0;
    twice = gave = false;
    p.unpicking = { of, k: done(of.seam!), at: at.clone(), beat: 0 };
    p.yaw = headingOf(q.copy(at).sub(p.pos));
    p.vel.set(0, p.vel.y, 0);
    hum = g.sound.loop?.('hero.unpick', () => at, { level: 0 });
    g.input.consume('use');
  }
  function stop() {
    if (!p.unpicking) return;
    p.unpicking = null;
    hum?.stop();
    hum = null;
  }
  function give(of: Entity, s: Seam) {
    const n = pulls(s),
      from = along(s.line(), done(s), new T.Vector3());
    // Two at once for a pull on the beat.
    const k = Math.min(n, (out.get(s) ?? 0) + (twice ? 2 : 1));
    out.set(s, k);
    along(s.line(), k / n, at);
    loops.push({ from, to: at.clone(), t: 0, long: twice ? 1.6 : 1 });
    g.sound.play('hero.unpicked', at, { pitch: 0.8 + (0.55 * k) / n, gain: k === n ? 1 : 0.45 });
    g.fx.burst('thread', from, { count: twice ? 9 : 5, color: 0xd8342c, speed: 2.5 });
    g.rigging.kick(q.copy(p.pos).sub(at), twice ? 0.3 : 0.18);
    me.noise(3, 'unpick');
    s.pulled?.(k, n, g);
    g.bus.emit('unpick', { what: of, k, n });
    if (k < n) return;
    /* the last of it */
    g.hitstop(0.09);
    g.shake(0.25, at);
    const line = s.line();
    for (let i = 0; i < 6; i++) g.fx.burst('thread', along(line, i / 5, new T.Vector3()), { count: 7, color: 0xd8342c, speed: 4 });
    // Good thread is good thread.
    p.thread = Math.min(p.threadMax, p.thread + 3);
    stop();
    s.undone(g);
  }
  function input(dt: number) {
    if (!g.things.all.includes(grip)) {
      grip.gone = false;
      g.things.add(grip);
    }
    const now = p.unpicking;
    if (!now) {
      near = !me.frozen && me.stun <= 0 && p.move !== 'dead' && !p.seizedBy ? find() : null;
      if (near) grip.pos.copy(at).y -= 0.05;
      else grip.pos.set(0, -9999, 0);
      grip.interact!.label = me.knows('unpick') ? 'Hold to unpick' : 'Pull at the red thread';
      return;
    }
    const { of } = now,
      s = of.seam,
      i = g.input;
    chest.copy(p.pos).addScaledVector(UP, 0.8);
    if (!s || of.gone || !open(s) || me.frozen || me.stun > 0 || p.move === 'stagger' || i.pressed('jump') || i.pressed('dash') || i.pressed('strike')) return stop();
    along(s.line(), done(s), at);
    if (at.distanceTo(chest) > REACH + 1.4) return stop();
    // A tap keeps time as well as a hold does.
    idle = i.held('use') ? 0 : idle + dt;
    if (idle > 0.4) return stop();
    t += dt;
    beat = t % PULL;
    if (i.pressed('use') && Math.abs(beat - GIVES) < NEAR) twice = true;
    if (!gave && beat >= GIVES + (twice ? 0 : NEAR)) {
      gave = true;
      give(of, s);
      twice = false;
      if (!p.unpicking) return;
    }
    if (beat < dt * 1.5) gave = false;
    now.k = done(s);
    now.at.copy(at);
    now.beat = beat / PULL;
    // Along the wall with the loose end, if it has got ahead.
    me.face(headingOf(q.copy(at).sub(p.pos)), dt, 10);
    const gap = Math.hypot(at.x - p.pos.x, at.z - p.pos.z);
    if (gap > 1.0 && p.grounded) g.solids.move(p.pos, q.set(at.x - p.pos.x, 0, at.z - p.pos.z).multiplyScalar((damp(5, dt) * (gap - 0.95)) / gap), p.radius, p.height, { step: 0.4, snap: 0.3 });
    hum?.level(beat < GIVES ? 0.3 + beat * 1.6 : 0.1);
  }

  function draw(dt: number) {
    const { strokes } = chemistry(g);
    for (const e of g.things.near(p.pos, 26)) {
      const s = e.seam;
      if (!s || e.gone || !open(s)) continue;
      const line = s.line(),
        k = done(s);
      if (k >= 1 || line.length < 2) continue;
      let long = 0;
      for (let i = 1; i < line.length; i++) long += line[i].distanceTo(line[i - 1]);
      const n = clamp(Math.round(long / STITCH), 2, 40),
        mine = p.unpicking?.of === e,
        // From across the room it is a red line that glints; near to, it is stitches.
        shine = 0.5 + 0.5 * Math.sin(g.time * 3.1 - e.id),
        wide = clamp(e.pos.distanceTo(g.camera.position) * 0.012, 0.075, 0.2);
      for (let i = Math.floor(k * n); i < n; i++) {
        const m = (i + 0.5) / n;
        along(line, m, a);
        along(line, Math.min(1, m + 0.5 / n), b).sub(a);
        const l = b.length() || 1;
        b.divideScalar(l);
        side.subVectors(g.camera.position, a).normalize().cross(b).normalize();
        const run = Math.max(0, 1 - Math.abs(((g.time * 0.5 + e.id * 0.37) % 1.6) - m) * 6) * 0.7,
          tug = mine && i < k * n + 2 ? 0.02 * Math.sin(g.time * 40) : 0;
        q.copy(a).addScaledVector(b, l * 0.8);
        a.addScaledVector(b, -l * 0.8);
        const h = 0.075 + tug;
        const c = run > 0.1 || (shine > 0.97 && !i) ? lit : red;
        strokes.line(chest.copy(a).addScaledVector(side, h), q.clone().addScaledVector(side, -h), wide, 'thread', 0, deep, 1, 0);
        strokes.line(a.addScaledVector(side, -h), q.addScaledVector(side, h), wide, 'thread', 0, c, 1, 0.12 + run * 0.4);
      }
    }
    const now = p.unpicking;
    if (now) {
      // From the cloth to the hand, tight as it gives.
      me.hero.hand.getWorldPosition(b);
      const slack = now.beat < GIVES / PULL ? 0.16 * (1 - (now.beat * PULL) / GIVES) : 0.2;
      a.copy(now.at);
      for (let i = 1; i <= 6; i++) {
        q.copy(now.at).lerp(b, i / 6).y -= Math.sin((i / 6) * Math.PI) * slack;
        strokes.line(a, q, 0.1, 'thread', 0, red, 1, 0.15);
        a.copy(q);
      }
    }
    for (const l of loops) {
      // What came out whips past the shoulder and is gone.
      l.t += dt;
      const k = l.t / 0.5;
      me.hero.hand.getWorldPosition(b);
      a.copy(b);
      for (let i = 1; i <= 7; i++) {
        const u = i / 7;
        q.copy(l.from).lerp(b, Math.min(1, k * 1.8 + 0.2)).sub(b).multiplyScalar(u * (1 - k));
        q.add(b);
        q.y += Math.sin(u * 5 + k * 9) * 0.22 * l.long * u + k * u * 0.5;
        q.x += Math.cos(u * 6 + k * 7) * 0.2 * l.long * u;
        strokes.line(a, q, 0.085, 'thread', 0, red, 1 - k, 0.2);
        a.copy(q);
      }
    }
    while (loops.length && loops[0].t > 0.48) loops.shift();
  }
  return { input, draw, stop };
}
