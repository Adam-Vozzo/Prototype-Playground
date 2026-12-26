import * as T from 'three';
import type { Events, V3 } from '../game/types';
import { stitches } from '../world/plan/stitches';
import { chemistry } from '../sim/elements';
import { itemMesh } from '../sim/goods/standing';
import { Skin } from '../look/materials';
import type { Frame } from '../sim/strokes';
import { needle } from './hero/acting';
import { clamp, DOWN, UP, type Me } from './me';

/**
 * The two fusses made over what is found. A patch, a spool or a temper is sat down with and sewn in: three seconds, any button ends it.
 * A stitch is held up to the light, and then a small figure of gold thread stands in the air in front of Ravel and does the thing, over
 * and over, until the player has done it too. Nothing is explained that can be shown.
 */
export interface Lesson {
  update(dt: number): void;
  /** Ravel's hands are full of it, and the player waits. */
  busy(): boolean;
  /** After the hero is posed. */
  draw(dt: number): void;
  dispose(): void;
}
export const SEW = 3,
  HOLD = 2.5;

const teach: Record<string, { text: string; action: string }> = {
  running: { text: 'Dash. Once in the air as well', action: 'dash' },
  tacking: { text: 'Hold to aim a pin, let go to throw. In soft things it makes a step', action: 'aim' },
  catch: { text: 'Throw your line at a ring. Tap to be pulled, hold to swing', action: 'line' },
  ladder: { text: 'Jump at a wall, then jump again off it', action: 'jump' },
  bell: { text: 'Keep it held as you fall', action: 'jump' },
  toll: { text: 'Ring your own bell', action: 'toll' },
  wick: { text: 'Light the Crook, and again to put it out', action: 'wick' },
  plumb: { text: 'Under water, crouch to put on the lead. Crouch again to take it off', action: 'crouch' },
  bias: { text: 'Fall, then Jump: all of it goes the way you point', action: 'jump' },
  unpick: { text: 'Hold it on red thread, and pull with the beat', action: 'use' },
};

export function makeLesson(me: Me): Lesson {
  const { p, g } = me;
  const skin = new Skin();
  let prop: T.Object3D | null = null,
    waited = 0,
    beat = 0;
  const at = new T.Vector3(),
    to = new T.Vector3(),
    q = new T.Vector3();
  const show = { id: '', t: 0, age: 0, fade: 0, over: 0, mid: new T.Vector3(), right: new T.Vector3() };

  const hunted = () => g.things.near(p.pos, 14, 'creature').some((e) => e.target === p && (e.menace ?? 0) > 0.25);
  const enough = () => {
    for (const a of ['jump', 'strike', 'use', 'dash'] as const)
      if (g.input.pressed(a)) {
        g.input.consume(a);
        return true;
      }
    return false;
  };
  /** On the ground and at leisure: 1. Never going to be: -1. Not yet: 0. */
  function leisure(dt: number) {
    waited += dt;
    if (p.move === 'dead' || p.seizedBy || waited > 5 || p.move === 'swim' || p.deep || hunted()) return -1;
    return p.grounded && (p.move === 'ground' || p.move === 'dash' || p.move === 'slide') && waited > 0.12 ? 1 : 0;
  }
  function hold(kind: 'patch' | 'spool' | 'temper' | 'stitch') {
    prop = itemMesh(kind, '', skin);
    prop.scale.setScalar(0.01);
    g.scene.add(prop);
    me.drop();
    p.vel.set(0, 0, 0);
    p.attack = p.lock = null;
    beat = 0;
  }
  function let_go() {
    prop?.removeFromParent();
    prop = null;
    waited = 0;
    if (p.move === 'sit') me.to('ground');
  }

  function update(dt: number) {
    const s = p.sewing,
      l = p.learning;
    if (s) {
      if (!s.t) {
        const ok = leisure(dt);
        if (!ok) return;
        if (ok > 0) hold(s.kind);
        s.t = 1e-3;
        if (ok < 0) s.t = SEW;
      } else {
        s.t += dt;
        me.to('sit');
      }
      if (s.t < SEW && !(s.t > 0.35 && (enough() || p.hp <= 0 || me.stun > 0))) return;
      let_go();
      p.sewing = null;
      return s.done();
    }
    if (l) {
      if (!l.t) {
        const ok = leisure(dt);
        if (!ok) return;
        if (ok > 0) {
          hold('stitch');
          l.t = 1e-3;
        } else l.t = HOLD;
        const it = stitches[l.id];
        if (g.ui.stitch) void g.ui.stitch(l.id);
        else if (it) g.ui.title(it.name, it.gives);
      } else l.t += dt;
      if (l.t < HOLD && !(l.t > 0.9 && (enough() || p.hp <= 0 || me.stun > 0))) return;
      let_go();
      p.learning = null;
      begin(l.id);
      return l.done();
    }
    if (show.id) figure(dt);
  }

  /* ---------- the figure of thread ---------- */

  function begin(id: string) {
    if (!acts[id]) return;
    // Not before the picture has swung back round behind.
    Object.assign(show, { id, t: -0.9, age: 0, fade: 0, over: 0 });
    const how = teach[id];
    g.ui.hint('stitch-' + id, how.text, how.action);
  }
  /** Ahead of where the player is looking and off to whichever side has room, on whatever floor is there, side on. It keeps up with whoever is being taught. */
  function place() {
    const e = g.camera.matrixWorld.elements;
    show.right.set(e[0], 0, e[2]).normalize();
    to.crossVectors(UP, show.right).normalize();
    at.copy(p.pos).addScaledVector(UP, 0.9);
    const wall = g.solids.ray(at, to, 3.6);
    at.addScaledVector(to, wall ? Math.max(0.5, wall.distance - 0.5) : 2.4);
    let side = 1;
    const wide = [1, -1].map((s) => g.solids.ray(at, q.copy(show.right).multiplyScalar(s), 5.5)?.distance ?? 5.5);
    if (wide[0] < 4.4 && wide[1] > wide[0] + 0.5) side = -1;
    at.addScaledVector(show.right, side * Math.min(2.5, Math.max(0, Math.max(wide[0], wide[1]) - 1.8)));
    const floor = g.solids.ray(at, DOWN, 3);
    show.mid.copy(at).setY(floor ? floor.point.y : p.pos.y);
  }
  const did = (id: string) => {
    if (show.id !== id || show.over) return;
    show.over = 1e-3;
    g.sound.play('get.sewn', p.pos, { pitch: 1.2 });
    g.fx.burst('thread', q.copy(show.mid).setY(show.mid.y + 0.8), { count: 30, color: 0xffc45a, speed: 4 });
  };
  const on = <K extends keyof Events>(name: K, fn: (e: Events[K]) => void) => g.bus.on(name, fn);
  const stops = [
    on('dash', () => did('running')),
    on('pin', (e) => e.kind === 'throw' && did('tacking')),
    on('line', (e) => e.kind === 'latch' && did('catch')),
    on('jump', (e) => did(e.kind === 'wall' ? 'ladder' : e.kind === 'air' ? 'bias' : '')),
    on('toll', () => did('toll')),
    on('unpick', () => did('unpick')),
    on('area', () => void (show.id = '')),
    on('room', () => void (show.id = '')),
  ];
  function figure(dt: number) {
    if (p.move === 'glide') did('bell');
    if (p.flame) did('wick');
    if (p.deep) did('plumb');
    show.age += dt;
    show.t += dt;
    if (show.t < 0) return;
    if (show.t <= dt * 1.01 && !show.over && (show.age < 1.5 || show.mid.distanceTo(p.pos) > 6.5)) place();
    if (show.over) show.over += dt;
    if (show.over > 0.5 || show.age > 50) {
      show.id = '';
      return;
    }
    const act = acts[show.id];
    if (show.t > act.long) show.t = 0;
    show.fade = clamp(Math.min(show.t / 0.25, (act.long - show.t) / 0.3), 0, 1) * (show.over ? 1 - show.over * 2 : 1);
    stage.draw(g, show.mid, show.right, show.fade);
    act.play(show.t);
  }

  /* ---------- in the hands ---------- */

  function draw(dt: number) {
    if (!prop) return;
    const s = p.sewing,
      l = p.learning,
      { strokes } = chemistry(g),
      near = (x: number, y: number, z: number, out: V3) => out.set(x, y, z).applyAxisAngle(UP, p.yaw).add(p.pos);
    skin.light(g.light, near(0, 1, 0.3, q), dt);
    if (s) {
      const k = Math.min(1, s.t / 0.3) * (1 - clamp((s.t - SEW + 0.25) / 0.25, 0, 1));
      near(0.09, 0.45, 0.33, prop.position);
      prop.rotation.set(-0.7, p.yaw + 0.3, 0.1);
      prop.scale.setScalar(Math.max(0.01, 0.5 * k));
      needle(s.kind, s.t, to);
      near(to.x, to.y, to.z, to);
      if (s.kind !== 'temper') strokes.line(prop.position, to, 0.045, 'thread', 0, gold, 0.95 * k, 0.4);
      // Once a pull, once a turn, or every blow.
      const n = Math.floor(s.t * (s.kind === 'temper' ? 1.5 : 1.9) + (s.kind === 'temper' ? 0.42 : 0));
      if (n > beat) {
        beat = n;
        if (s.kind === 'temper') {
          g.sound.play('clink', prop.position, { pitch: 1.1 + 0.1 * n });
          g.fx.burst('spark', prop.position, { count: 12, speed: 4, color: 0xffa040 });
          g.shake(0.12);
        } else g.sound.play('mend-start', prop.position, { gain: 0.5, pitch: 1 + 0.09 * n });
      }
      return;
    }
    if (!l) return;
    const up = T.MathUtils.smoothstep(l.t, 0.25, 0.8),
      away = T.MathUtils.smoothstep(l.t, 1.95, 2.35);
    near(0, 0.95 + 0.85 * up - 0.95 * away, 0.3 - 0.2 * up, prop.position);
    prop.rotation.set(0, l.t * (1.5 + 5 * away), 0);
    prop.scale.setScalar(Math.max(0.01, (0.35 + 0.5 * up) * (1 - 0.95 * away)));
    strokes.card(prop.position, 1.6 + 2.2 * up - 2 * away, 'halo', 0, gold, 0.8, 1);
    // Threads come out of it, find the hands, and go in at the sleeves.
    for (let n = 0; n < 10; n++) {
      const a = n * 0.628 + l.t * 1.4,
        far = (1.9 + 0.5 * Math.sin(n * 2.7)) * up * (1 - away);
      at.copy(prop.position);
      for (let i = 1; i <= 7; i++) {
        const r = (far * i) / 7,
          b = a + i * 0.26;
        q.copy(prop.position).add(to.set(Math.cos(b) * r, Math.sin(b * 1.7 + n) * r * 0.45, Math.sin(b) * r));
        strokes.line(at, q, 0.05, 'thread', 0, gold, (1 - i / 8) * up, 0.7);
        at.copy(q);
      }
    }
    for (const side of [0.2, -0.2]) strokes.line(prop.position, near(side, 1.42 - 0.5 * away, 0.1, q), 0.07, 'thread', 0, gold, up, 0.6);
    if (l.t > 2.05 && beat === 0) {
      beat = 1;
      g.fx.burst('thread', near(0, 0.9, 0.15, q), { count: 26, color: 0xffc45a, speed: 3.4 });
      g.fx.burst('ring', p.pos.clone(), { count: 1, size: 2.2 });
      g.rigging.kick(DOWN, 0.4);
    }
  }
  return {
    update,
    busy: () => !!((p.sewing && p.sewing.t > 0) || (p.learning && p.learning.t > 0)),
    draw,
    dispose() {
      for (const s of stops) s();
      prop?.removeFromParent();
      skin.dispose();
    },
  };
}

/* ---------- the small theatre: everything below is flat, x across the picture and y up, in metres ---------- */

const gold = new T.Color(0xffc45a),
  red = new T.Color(0xd8483a),
  pale = new T.Color(0xf6ead0),
  blue = new T.Color(0x9fd6dc),
  dark = new T.Color(0x3a2418),
  fire = new T.Color(1, 1, 1);
/** A little larger than life. */
const BIG = 1.25;
type P = [number, number];
interface Doll {
  hips: P;
  lean?: number;
  /** From the shoulder, from the hip. */
  hands: [P, P];
  feet: [P, P];
  /** 1: the bell is overhead, held by its rim. */
  bell?: number;
  /** The Crook in the first hand: angle from upright. */
  crook?: number;
}
const stage = {
  g: null as Me['g'] | null,
  mid: new T.Vector3(),
  right: new T.Vector3(),
  fade: 1,
  a: new T.Vector3(),
  b: new T.Vector3(),
  draw(g: Me['g'], mid: V3, right: V3, fade: number) {
    this.g = g;
    this.mid.copy(mid);
    this.right.copy(right);
    this.fade = fade;
  },
  put(p: P, out: V3) {
    return out.copy(this.mid).addScaledVector(this.right, p[0] * BIG).addScaledVector(UP, p[1] * BIG);
  },
  line(a: P, b: P, color = gold, width = 0.13, alpha = 1) {
    const { strokes } = chemistry(this.g!);
    this.put(a, this.a);
    this.put(b, this.b);
    // Dark first, wider: it has to read against a white sky as well as in a cellar.
    strokes.line(this.a, this.b, width * BIG * 2.1, 'thread', 0, dark, alpha * alpha * this.fade * 0.5, 0);
    strokes.line(this.a, this.b, width * BIG, 'thread', 0, color, alpha * this.fade, 0.3);
  },
  /** Running stitch: a wall, a floor, a way through the air. */
  dashes(points: P[], color = pale, alpha = 0.7) {
    for (let i = 0; i < points.length - 1; i += 2) this.line(points[i], points[i + 1], color, 0.09, alpha);
  },
  card(p: P, size: number, kind: Frame, frame = 0, color = gold, alpha = 1, add = 1) {
    chemistry(this.g!).strokes.card(this.put(p, this.a), size * BIG, kind, frame, color, alpha * this.fade, add);
  },
};
const row = (a: P, b: P, n: number): P[] => Array.from({ length: n * 2 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / (n * 2 - 1), a[1] + ((b[1] - a[1]) * i) / (n * 2 - 1)]);
const plus = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
/** Middle joint of a limb of two halves, bent to one side. */
function joint(a: P, b: P, half: number, side: number): P {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = Math.hypot(dx, dy) || 1,
    h = Math.sqrt(Math.max(0, half * half - (d * d) / 4)) * side;
  return [(a[0] + b[0]) / 2 - (dy / d) * h, (a[1] + b[1]) / 2 + (dx / d) * h];
}
function doll(d: Doll) {
  const lean = d.lean ?? 0,
    neck = plus(d.hips, [Math.sin(lean) * 0.42, Math.cos(lean) * 0.42]),
    head = plus(neck, [Math.sin(lean) * 0.12, Math.cos(lean) * 0.12]);
  for (const [n, f] of d.feet.entries()) {
    const foot = plus(d.hips, f),
      knee = joint(d.hips, foot, 0.27, 1);
    stage.line(d.hips, knee, gold, 0.15, n ? 0.65 : 1);
    stage.line(knee, foot, gold, 0.15, n ? 0.65 : 1);
    stage.line(foot, plus(foot, [0.1, 0]), gold, 0.15, n ? 0.65 : 1);
  }
  // The smock.
  const hem = 0.17;
  stage.line(neck, plus(d.hips, [hem, -0.1]));
  stage.line(neck, plus(d.hips, [-hem, -0.1]));
  stage.line(plus(d.hips, [-hem, -0.1]), plus(d.hips, [hem, -0.1]));
  const hands = d.hands.map((h) => plus(neck, plus(h, [0, -0.04])));
  for (const [n, hand] of hands.entries()) {
    const elbow = joint(neck, hand, 0.22, -1);
    stage.line(neck, elbow, gold, 0.12, n ? 0.65 : 1);
    stage.line(elbow, hand, gold, 0.12, n ? 0.65 : 1);
  }
  stage.line(neck, head);
  const b = d.bell ?? 0,
    rim = plus(head, [0, 0.1 + 0.42 * b]),
    w = 0.25;
  const hat: P[] = [[-w, 0], [-0.16, 0.12], [-0.1, 0.3], [0.1, 0.3], [0.16, 0.12], [w, 0], [-w, 0]];
  for (let i = 0; i < hat.length - 1; i++) stage.line(plus(rim, hat[i]), plus(rim, hat[i + 1]), gold, 0.15);
  if (d.crook !== undefined) {
    const s = Math.sin(d.crook),
      c = Math.cos(d.crook),
      on = (x: number, y: number): P => plus(hands[0], [x * c + y * s, y * c - x * s]);
    const shaft: P[] = [on(0, -0.55), on(0, 0.62), on(0.05, 0.78), on(0.18, 0.8), on(0.24, 0.66)];
    for (let i = 0; i < shaft.length - 1; i++) stage.line(shaft[i], shaft[i + 1], pale, 0.12);
    return { hands, tip: shaft[3] };
  }
  return { hands, tip: hands[0] };
}
const { sin, cos, max, min, floor } = Math;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => T.MathUtils.smoothstep(k, 0, 1);
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const still = (x: number, y = 0): Doll => ({ hips: [x, y + 0.5], hands: [[0.14, -0.34], [-0.12, -0.36]], feet: [[0.08, -0.5], [-0.1, -0.5]] });
const run = (x: number, n = x * 5, y = 0): Doll => ({
  hips: [x, y + 0.47 + 0.03 * Math.abs(cos(n))],
  lean: 0.24,
  hands: [[0.28 * sin(n), -0.24], [-0.28 * sin(n), -0.24]],
  feet: [[-0.36 * sin(n), -0.45 + 0.2 * max(0, cos(n))], [0.36 * sin(n), -0.45 + 0.2 * max(0, -cos(n))]],
});
const leap = (x: number, y: number, up = 1): Doll => ({
  hips: [x, y + 0.5],
  lean: 0.1,
  hands: [[0.2, 0.3 * up], [-0.26, 0.26 * up]],
  feet: [[0.22, -0.26], [-0.2, mix(-0.3, -0.46, up)]],
});
const ground = (a = -2.1, b = 2.1) => stage.dashes(row([a, 0], [b, 0], 14), pale, 0.45);
/** Along an arc thrown from `a` to `b`, `high` over the middle. */
const arc = (a: P, b: P, high: number, k: number): P => [mix(a[0], b[0], k), mix(a[1], b[1], k) + 4 * high * k * (1 - k)];

const acts: Record<string, { long: number; play(t: number): void }> = {
  running: {
    long: 2.3,
    play(t) {
      stage.dashes(row([-2.1, 0], [-0.6, 0], 5), pale, 0.45);
      stage.dashes(row([1.0, 0], [2.1, 0], 4), pale, 0.45);
      if (t < 0.6) doll(run(mix(-2, -0.7, t / 0.6)));
      else if (t < 0.85) doll(leap(...arc([-0.7, 0], [-0.3, 0.55], 0.1, part(t, 0.6, 0.85))));
      else if (t < 1.05) {
        const x = mix(-0.3, 1.2, part(t, 0.85, 1.05));
        for (let i = 0; i < 5; i++) stage.line([x - 0.3, 0.75 + i * 0.14], [x - 1.1 - 0.2 * (i % 2), 0.75 + i * 0.14], pale, 0.12, 0.8);
        doll({ hips: [x, 1.0], lean: 1.05, hands: [[-0.35, -0.12], [-0.3, 0.06]], feet: [[-0.42, 0.1], [-0.36, -0.2]] });
      } else if (t < 1.3) doll(leap(...arc([1.2, 0.5], [1.5, 0], 0, part(t, 1.05, 1.3)), 0.4));
      else doll(run(mix(1.5, 2.2, part(t, 1.3, 2))));
    },
  },
  tacking: {
    long: 3.2,
    play(t) {
      ground();
      stage.dashes(row([1.7, 0], [1.7, 2.2], 8), pale, 0.7);
      const fly = part(t, 0.7, 0.85),
        x = mix(-1.0, 1.6, fly);
      if (t < 0.7) {
        const d = still(-1.3);
        d.hands = [[mix(0.1, -0.34, ease(part(t, 0.1, 0.5))), 0.16], [0.3, 0.02]];
        doll(d);
        stage.line([-1.75, 1.06], [-1.0, 1.1], pale, 0.13);
      } else {
        stage.line([x - 0.75, 0.9], [x + 0.1, 0.9], pale, 0.15);
        stage.card([x - 0.75, 0.9], 0.24, 'halo', 0, blue, 0.9);
        if (t < 1.3) doll({ ...still(-1.2), hands: [[0.4, 0.04], [-0.2, -0.3]], lean: 0.2 });
        else if (t < 1.7) doll(run(mix(-1.2, -0.1, part(t, 1.3, 1.7))));
        else if (t < 2.1) doll(leap(...arc([-0.1, 0], [1.25, 0.92], 0.5, part(t, 1.7, 2.1))));
        else doll(still(1.25, 0.92 - 0.05 * sin((t - 2.1) * 18) * Math.exp(-(t - 2.1) * 5)));
      }
    },
  },
  catch: {
    long: 2.8,
    play(t) {
      stage.dashes(row([-2.1, 0], [-0.9, 0], 4), pale, 0.45);
      stage.dashes(row([1.2, 0], [2.1, 0], 3), pale, 0.45);
      const ring: P = [0.1, 2.5];
      for (let i = 0; i < 8; i++) stage.line(plus(ring, [0.14 * cos(i * 0.785), 0.14 * sin(i * 0.785)]), plus(ring, [0.14 * cos((i + 1) * 0.785), 0.14 * sin((i + 1) * 0.785)]), pale, 0.12);
      if (t < 0.55) return void doll(run(mix(-2, -1.1, t / 0.55)));
      const out = part(t, 0.55, 0.75);
      if (t < 0.75) {
        const h = doll(leap(-1.1 + 0.1 * out, 0.4 * out)).hands[0];
        return stage.line(h, [mix(h[0], ring[0], out), mix(h[1], ring[1], out)], gold, 0.13);
      }
      if (t < 1.65) {
        const a = mix(-0.75, 0.85, ease(part(t, 0.75, 1.65))),
          far = 1.35,
          hand: P = [ring[0] + sin(a) * far, ring[1] - cos(a) * far];
        const lean = a * 0.8;
        doll({ hips: [hand[0] - 0.2 * cos(a) + 0.1, hand[1] - 0.8], lean, hands: [[hand[0] - (hand[0] - 0.2 * cos(a) + 0.1 + sin(lean) * 0.42), 0.42], [-0.2, -0.3]], feet: [[0.3 * a + 0.1, -0.42], [0.3 * a - 0.12, -0.36]] });
        return stage.line(hand, ring, gold, 0.13);
      }
      if (t < 2.05) return void doll(leap(...arc([1.0, 0.85], [1.5, 0], 0.2, part(t, 1.65, 2.05)), 0.8));
      doll(still(1.5));
    },
  },
  ladder: {
    long: 2.8,
    play(t) {
      ground(-1.2, 1.2);
      for (const x of [-0.75, 0.75]) stage.dashes(row([x, 0], [x, 3], 11), pale, 0.75);
      const hops: [number, P, P][] = [[0.35, [-0.45, 0], [0.5, 0.75]], [0.95, [0.5, 0.65], [-0.5, 1.45]], [1.55, [-0.5, 1.35], [0.5, 2.1]]];
      if (t < 0.35) return void doll(run(mix(-0.7, -0.45, t / 0.35), t * 14));
      for (const [from, a, b] of hops) {
        if (t < from + 0.34) return void doll(leap(...arc(a, b, 0.15, part(t, from, from + 0.34))));
        if (t < from + 0.6 || from > 1.5) {
          const side = b[0] > 0 ? 1 : -1,
            y = b[1] - 0.17 * part(t, from + 0.34, from + 0.6);
          return void doll({ hips: [b[0] - side * 0.02, y + 0.5], lean: -side * 0.1, hands: [[side * 0.2, 0.2], [side * 0.2, 0.06]], feet: [[side * 0.17, -0.2], [side * 0.17, -0.4]] });
        }
      }
    },
  },
  bell: {
    long: 3.2,
    play(t) {
      stage.dashes(row([-2.1, 1.6], [-1.1, 1.6], 4), pale, 0.6);
      stage.dashes(row([1.0, 0], [2.1, 0], 4), pale, 0.6);
      if (t < 0.5) return void doll(run(mix(-2, -1.1, t / 0.5), undefined, 1.6));
      if (t < 0.85) return void doll(leap(...arc([-1.1, 1.6], [-0.6, 1.75], 0.35, part(t, 0.5, 0.85))));
      if (t < 2.6) {
        const k = part(t, 0.85, 2.6),
          sway = sin(t * 4) * 0.08;
        for (let i = 0; i < 3; i++) stage.line([mix(-0.6, 1.4, k) - 0.24 + i * 0.24, mix(1.75, 0, k) + 2], [mix(-0.6, 1.4, k) - 0.28 + i * 0.24, mix(1.75, 0, k) + 2.35], pale, 0.08, 0.6);
        return void doll({ hips: [mix(-0.6, 1.4, k), mix(1.75, 0.02, k) + 0.5], lean: 0.12 + sway, hands: [[0.2, 0.42], [-0.2, 0.42]], feet: [[0.12 + sway, -0.42], [-0.06 + sway * 1.5, -0.38]], bell: 1 });
      }
      doll(still(1.4));
    },
  },
  toll: {
    long: 2.6,
    play(t) {
      ground();
      const d = still(-0.9);
      if (t > 0.5 && t < 0.95) d.hands[1] = [-0.12, 0.4];
      doll(d);
      const r = max(0, t - 0.7) * 3.4;
      if (r > 0 && r < 3.6)
        for (let i = 0; i < 18; i++) {
          const a = -0.5 + (i / 18) * 2.6;
          stage.line([-0.9 + cos(a) * r, 1.15 + sin(a) * r * 0.8], [-0.9 + cos(a + 0.12) * r, 1.15 + sin(a + 0.12) * r * 0.8], pale, 0.14, 1 - r / 3.6);
        }
      // Something with teeth, on its way over, thinks again.
      const hit = part(t, 1.2, 1.25),
        k = min(part(t, 0.5, 1.6), 0.64),
        [x, y] = hit ? [arc([2, 0], [-0.7, 0.3], 0.9, 0.64)[0], max(0.12, arc([2, 0], [-0.7, 0.3], 0.9, 0.64)[1] - 6 * max(0, t - 1.35) ** 2)] : arc([2, 0], [-0.7, 0.3], 0.9, k);
      const jag: P[] = [[-0.3, 0.05], [-0.12, 0.26], [0.2, 0.2], [0.34, 0], [0.1, -0.04], [-0.12, 0.02], [-0.3, -0.12 - 0.06 * hit]];
      for (let i = 0; i < jag.length - 1; i++) stage.line(plus([x, y], jag[i]), plus([x, y], jag[i + 1]), red, 0.14);
    },
  },
  wick: {
    long: 2.8,
    play(t) {
      ground();
      const lit = part(t, 0.6, 0.75),
        out = part(t, 2.2, 2.35),
        d = still(-0.4);
      d.hands[0] = [0.26, mix(-0.24, -0.02, ease(part(t, 0.2, 0.6)))];
      d.crook = 0.15;
      const { tip } = doll(d);
      const k = lit * (1 - out);
      if (k > 0) {
        stage.card(plus(tip, [0, 0.16]), 0.62 * k, 'flame', floor(t * 14) % 8, fire, 1, 0.75);
        stage.card(tip, 2.6 * k, 'halo', 0, new T.Color(0xff9446), 0.6);
      }
      // A web, and then no web.
      const burn = part(t, 1.1, 1.9);
      for (let i = 0; i < 5; i++) {
        if (burn > 0.15 + i * 0.16) continue;
        const a = (i - 2) * 0.42;
        stage.line([1.5, 0.9], [1.5 + sin(a) * 0.95, 0.9 + cos(a) * 0.95], pale, 0.08, 0.8);
        stage.line([1.5 + sin(a) * 0.55, 0.9 + cos(a) * 0.55], [1.5 + sin(a + 0.42) * 0.55, 0.9 + cos(a + 0.42) * 0.55], pale, 0.08, 0.8);
      }
      if (burn > 0 && burn < 1) stage.card([1.5, 1.3], 0.9, 'flame', floor(t * 16) % 8, fire, 1, 0.75);
    },
  },
  plumb: {
    long: 3.6,
    play(t) {
      for (let i = 0; i < 12; i++) stage.line([-2.1 + i * 0.35, 2.3 + 0.05 * sin(i + t * 3)], [-1.85 + i * 0.35, 2.3 + 0.05 * sin(i + 0.8 + t * 3)], blue, 0.1, 0.8);
      ground();
      const down = part(t, 0.5, 1.2),
        x = mix(-1.3, 1.5, part(t, 1.2, 3.5)),
        y = mix(1.55, 0, down * down);
      const d = t < 0.5 ? still(-1.3, 1.55 + 0.04 * sin(t * 6)) : t < 1.2 ? leap(-1.3, y, 1) : run(x, x * 3.4);
      doll({ ...d, lean: 0.06 });
      for (const f of d.feet) stage.card(plus(d.hips, plus(f, [0.05, 0.02])), 0.2, 'ember', 0, pale, down, 0);
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.7 + i * 0.37) % 1;
        if (t > 0.6) stage.card([d.hips[0] + 0.12 + 0.07 * sin(i * 5 + t * 4), mix(d.hips[1] + 0.7, 2.25, k)], 0.07 + 0.05 * (i % 3), 'ember', 0, blue, 1 - k * 0.6, 0.4);
      }
    },
  },
  bias: {
    long: 3,
    play(t) {
      // Off a high place, down past a long drop, and out of the bottom of it on the slant.
      stage.dashes(row([-2.2, 1.75], [-1.35, 1.75], 3), pale, 0.5);
      stage.dashes(row([-1.35, 1.75], [-1.35, 0.1], 6), pale, 0.25);
      stage.dashes(row([1.45, 1.05], [2.3, 1.05], 3), pale, 0.6);
      const low: P = [-0.62, 0.05],
        fall = part(t, 0.5, 1.15);
      if (t < 0.5) return void doll(run(mix(-2.1, -1.4, t / 0.5), t * 9, 1.75));
      if (t < 1.15) {
        doll(leap(mix(-1.35, low[0], fall ** 0.6), mix(1.85, low[1], fall * fall), 1));
        for (let i = 0; i < 3; i++) stage.line([low[0] - 0.2 + i * 0.2, mix(2.6, 1.3, fall) + i * 0.12], [low[0] - 0.2 + i * 0.2, mix(2.6, 1.3, fall) + 0.3 * fall + i * 0.12], pale, 0.05, 0.5 * fall);
        return;
      }
      const hung = part(t, 1.15, 1.42),
        k = part(t, 1.42, 2.05);
      // The line it goes on, tacked out first.
      const n = floor(hung * 5.99);
      for (let i = 0; i < n; i++) {
        const a: P = [low[0] + 0.25 + i * 0.2, low[1] + 0.75 + i * 0.2];
        stage.line(a, plus(a, [0.12, 0.12]), pale, 0.1, 1 - k * 0.7);
      }
      if (hung < 1) return void doll({ hips: [low[0], low[1] + 0.5], lean: -0.35, hands: [[0.12, -0.1], [-0.05, -0.12]], feet: [[0.16, -0.2], [0.02, -0.24]] });
      if (k < 1) {
        const at = arc(low, [1.65, 1.05], 0.62, k);
        for (let i = 1; i < 8; i++) {
          const a = arc(low, [1.65, 1.05], 0.62, max(0, k - i * 0.05)),
            b = arc(low, [1.65, 1.05], 0.62, max(0, k - (i - 1) * 0.05));
          stage.line(plus(a, [0, 0.5]), plus(b, [0, 0.5]), pale, 0.09, 1 - i / 8);
        }
        return void doll({ hips: [at[0], at[1] + 0.5], lean: mix(0.95, 0.1, k), hands: [[0.34, 0.3], [-0.24, -0.1]], feet: [[-0.3, mix(-0.3, -0.46, k)], [-0.42, mix(-0.2, -0.4, k)]] });
      }
      doll(still(1.65 + 0.12 * part(t, 2.05, 2.25), 1.05));
    },
  },
  unpick: {
    long: 3.4,
    play(t) {
      ground();
      const pulls = floor(clamp((t - 0.4) / 0.62, 0, 4)),
        k = ease(clamp(((t - 0.4) / 0.62) % 1, 0, 1)) * (t > 0.4 && pulls < 4 ? 1 : 0),
        d = still(-0.35);
      d.hands[0] = [mix(0.4, -0.3, k), mix(0.0, 0.14, k)];
      d.lean = mix(0.15, -0.1, k);
      const { hands } = doll(d);
      stage.dashes(row([0.65, 0], [0.65, 2], 8), pale, 0.35);
      for (let i = pulls * 2; i < 8; i++) {
        const y = 1.85 - i * 0.24;
        stage.line([0.52, y], [0.78, y - 0.15], red, 0.15);
        stage.line([0.78, y], [0.52, y - 0.15], red, 0.15);
      }
      if (pulls < 4) stage.line(hands[0], [0.6, 1.85 - pulls * 0.48], red, 0.12);
      if (pulls > 0) for (let i = 0; i < pulls * 2; i++) stage.line([-0.75 + 0.13 * sin(i * 2.2), 0.05 + 0.03 * i], [-0.75 + 0.13 * sin(i * 2.2 + 2), 0.07 + 0.03 * i], red, 0.1);
    },
  },
};
