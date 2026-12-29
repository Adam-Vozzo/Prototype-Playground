/**
 * The weather of the Crown, while there is any. One clock for all of it: a stroke every EACH seconds, five for the iron and the sixth for whoever
 * is up here. The sixth looks for something taller first: a live mast or a rod close by, a pin left standing, or a roof. A second and a half before,
 * the Crook hums, a thread of light says who it is going to be, and a ring on the ground says where; half a second before, it has made up its mind.
 *
 *   weather(r, { rain, clock, copper })   `clock: false`: only rain. `copper`: gutters between the marks 'bare.a' and 'bare.b' are live at every stroke
 *   gale(r, at, size, way, o)      a wind that comes and goes, so that one can wait for it and lean
 */
import * as T from 'three';
import { applyElement, chemistry } from '../../../sim/elements';
import { air, calm } from '../../../look/air';
import { calmDown, falling, splashes } from '../../../look/weather';
import type { Entity, V3 } from '../../../game/types';
import type { Mark, P3, Room } from '../../types';
import { MASTS, MASTX } from './roof';

export const EACH = 2.5,
  SIX = 6;
/** How near something taller has to be, metres on the level; how near a stroke is too near; and how long before it one is told, and it stops looking. */
const COVER = 6,
  HURTS = 1.9,
  TELLS = 1.5,
  SURE = 0.55;
export const marks = (r: Room, name: string): Mark[] => (r.has(name) ? r.marks(name) : []);
/** 'all is still': the one who brought it has gone. */
export const still = (r: Room) => r.flag('#kite');

interface Rod {
  tip: V3;
  /** Where its iron ends, for the light to run down. */
  foot: number;
  near: number;
}
const ink = new T.Color(0xeaf4ff),
  hot = new T.Color(0xbfe0ff),
  warn = new T.Color(0xffe2a0),
  a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3(),
  UP = new T.Vector3(0, 1, 0);
const flat = (p: V3, q: V3) => Math.hypot(p.x - q.x, p.z - q.z),
  noise = (i: number, k: number) => {
    const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };

export interface Weather {
  /** Which of the six comes next, 1 to 6, and how many seconds are left to it. */
  readonly next: { n: number; left: number };
}
export function weather(r: Room, o: { rain?: boolean; lee?: number; clock?: boolean; copper?: boolean; rods?: { tip: P3; near?: number }[]; wet?: { at: P3; w: number; d: number }[] } = {}): Weather | null {
  if (still(r)) return null;
  const { game } = r,
    hero = game.player,
    [w, h, d] = r.plan.size!;
  if (o.rain ?? true) {
    const rain = falling('rain', r.p(-w / 2, 0, -d / 2), r.p(w / 2, h, o.lee ?? d / 2), { thick: 0.34, wind: [2.4, 0.6], color: 0x9aa6b2, size: 2.2 });
    r.m.group.add(rain.mesh);
    r.off(() => rain.dispose());
    // The storm may end next door, with this room standing ready.
    const wet = [rain];
    let left = 1;
    r.every((dt) => {
      if (!still(r) || left <= 0) return;
      left = Math.max(0, left - dt / 5);
      for (const q of wet) q.level(left);
    });
    for (const q of o.wet ?? []) {
      const s = splashes(r.p(...q.at), q.w, q.d);
      r.m.group.add(s.mesh);
      wet.push(s);
      r.off(() => s.dispose());
    }
  }
  if (o.clock === false) return null;
  const rods: Rod[] = [
    ...marks(r, 'rod').map((q) => ({ tip: q.at.clone(), foot: q.at.y - 6, near: COVER })),
    ...(o.rods ?? []).map((q) => ({ tip: r.p(...q.tip), foot: r.p(...q.tip).y - 5, near: q.near ?? COVER })),
  ];
  // Every mast that is anywhere near, whichever room its head is in. A mark on one of them is the same rod.
  for (const m of MASTS) {
    if (!m.live) continue;
    const tip = new T.Vector3(MASTX, m.top + 3.4, m.z);
    if (Math.max(r.box.min.x - tip.x, tip.x - r.box.max.x, r.box.min.z - tip.z, tip.z - r.box.max.z) > 26) continue;
    const same = rods.find((q) => q.tip.distanceTo(tip) < 1);
    if (same) same.foot = 148;
    else rods.push({ tip, foot: 148, near: COVER });
  }
  rods.sort((p, q) => p.tip.z - q.tip.z);
  const runs = o.copper ? marks(r, 'bare.a').map((q, i) => ({ a: q.at.clone(), b: marks(r, 'bare.b')[i].at.clone(), wide: q.yaw })) : [];

  /** A stroke being drawn. */
  const seen: { from: V3; to: V3; foot: number; t: number; wide: number; seed: number }[] = [];
  let flash = 9,
    bright = 0,
    was = -1,
    hum: { stop(): void; level(k: number): void } | null | undefined = null,
    told = false;
  const aim = new T.Vector3(), aimAcross = new T.Vector3();
  const now = { n: 1, left: EACH };

  /** What it would rather have than you: the tallest thing within reach that is taller than your hat. */
  function better(): { tip: V3; foot: number; pin?: Entity } | null {
    let best: { tip: V3; foot: number; pin?: Entity } | null = null;
    for (const q of rods) if (q.tip.y > aim.y + 1.8 && flat(q.tip, aim) < q.near && (!best || q.tip.y > best.tip.y)) best = q;
    if (best) return best;
    for (const e of game.things.near(aim, COVER + 1, 'pin')) {
      if ((e as Entity & { state?: string }).state !== 'stuck' || e.gone || e.pos.y < aim.y + 0.4) continue;
      if (!best || e.pos.y > best.tip.y) best = { tip: e.pos.clone(), foot: e.pos.y - 3, pin: e };
    }
    if (best) return best;
    // A roof. A canvas one will do.
    c.copy(aim).addScaledVector(UP, 1.7);
    const over = game.solids.ray(c, UP, 14);
    if (over) return { tip: over.point.clone(), foot: over.point.y };
    if (game.solids.zone('shelter', a.copy(aim).addScaledVector(UP, 0.8))) return { tip: a.copy(aim).addScaledVector(UP, 4).clone(), foot: aim.y + 4 };
    return null;
  }
  function strike(tip: V3, foot: number, power: number) {
    const far = hero.pos.distanceTo(tip);
    seen.push({ from: tip.clone().add(new T.Vector3(noise(was, 1) * 9, 46, noise(was, 2) * 9)), to: tip.clone(), foot, t: 0, wide: 0.125 + Math.min(far, 80) * 0.003, seed: was });
    if (seen.length > 3) seen.shift();
    flash = 0;
    bright = power * Math.max(0.35, 1 - far / 90);
    game.sound.play('shock', tip, { pitch: 0.5, gain: 0.5 + power * 0.5 });
    game.sound.play('thunder', tip, { gain: 0.3 + power * 0.7 });
    if (far < 40) game.fx.burst('spark', tip, { count: power > 0.6 ? 26 : 10, speed: 6 });
  }
  function sixth() {
    const other = better();
    if (other) {
      strike(other.tip, other.foot, 0.7);
      game.fx.burst('spark', other.tip, { count: 18, speed: 5 });
      if (other.pin) {
        applyElement(other.pin, 'charge', 1, game);
        game.ui.hint('crown:pin', 'It took the pin. Leave one standing near you, higher than your hat, and the sixth is for that');
      }
      return;
    }
    strike(aim, aim.y, 1);
    game.shake(0.5, aim);
    const p = hero.pos;
    if (flat(p, aim) < HURTS && p.y > aim.y - 1.5 && p.y < aim.y + 7) {
      applyElement(hero, 'charge', 1, game);
      game.ui.hint('crown:six', 'Five for the iron, one for you. When the Crook hums, stand by something taller, or don’t be there');
    }
  }
  /** On copper, with the masts just struck. */
  function underfoot() {
    if (!hero.grounded) return;
    const p = hero.pos;
    for (const q of runs) {
      b.subVectors(q.b, q.a);
      const l = b.lengthSq(),
        t = a.subVectors(p, q.a).dot(b) / l;
      if (t < -0.02 || t > 1.02) continue;
      c.copy(q.a).addScaledVector(b, t);
      if (flat(c, p) > q.wide / 2 + 0.1 || Math.abs(c.y - p.y) > 0.8) continue;
      applyElement(hero, 'charge', 1, game);
      game.ui.hint('crown:copper', 'Copper is live when the masts are struck. Wood is not, and neither is the air');
      return;
    }
  }

  const quiet = () => {
    hum?.stop();
    hum = null;
    told = false;
  };
  r.every((dt) => {
    if (still(r)) {
      if (told) quiet();
      if (flash < 9) (flash = 9), (air.uBolt.value = 0);
      return;
    }
    const beat = Math.floor(game.time / EACH),
      n = (beat % SIX) + 1,
      left = EACH - (game.time - beat * EACH);
    now.n = n;
    now.left = left;
    const { strokes } = chemistry(game),
      here = r.box.containsPoint(a.copy(hero.pos).setY(hero.pos.y + 0.5)) && hero.hp > 0;
    if (here) {
      /* being told */
      // In the lee of the vane one hears only the distant rods. A stroke
      // already committed out on the boards must still fall where it was aimed.
      const sheltered = o.lee !== undefined && game.solids.zone('shelter', a.copy(hero.pos).addScaledVector(UP, 0.8));
      if (sheltered && told && left > SURE) quiet();
      if (n === SIX && left < TELLS && !game.ui.busy && (!sheltered || told)) {
        if (left > (o.copper ? 1.1 : SURE) || !told) aim.copy(hero.pos), (aim.y = ground(hero.pos));
        if (!told) {
          told = true;
          hum = game.sound.loop?.('beat.drone', () => hero.pos, { level: 0 });
          game.sound.play('eel.charge', hero.pos, { pitch: 0.7 });
        }
        const k = 1 - left / TELLS,
          other = better(),
          to = other?.tip ?? b.copy(aim).setY(aim.y + 1.6);
        hum?.level(k);
        // Who it is going to be: a thread of light, from the cloud down.
        strokes.line(c.copy(to).setY(to.y + 34), to, 0.05 + 0.1 * k, 'thread', 0, warn, 0.2 + 0.6 * k, 0.94);
        strokes.card(to, 0.7 + k * 1.1, 'halo', 0, warn, 0.25 + 0.45 * k, 1);
        if (!other) ringed(strokes, aim, HURTS, 0.25 + 0.65 * k);
        if (!calm && Math.random() < dt * 18 * k) game.fx.burst('spark', a.copy(hero.pos).setY(hero.pos.y + 1.5), { count: 1, speed: 1.5 });
      } else if (told && n === SIX && left >= TELLS) quiet();
      /* the copper filling up */
      if (runs.length && left < 1.2) {
        const k = 1 - left / 1.2;
        for (const q of runs) {
          b.subVectors(q.b, q.a);
          c.set(-b.z, 0, b.x).normalize().multiplyScalar(q.wide / 2);
          // A ladder of sparks across the bare metal, right to the ends of the shoes.
          for (let i = 0; i <= 6; i++) {
            a.copy(q.a).addScaledVector(b, i / 6).sub(c).y += 0.12;
            const end = aimAcross.copy(a).addScaledVector(c, 2);
            strokes.line(a, end, 0.16 + 0.19 * k, 'arc', Math.floor(game.time * 14) + i, hot, 0.45 + 0.55 * k, 0.88);
          }
        }
      }
    } else if (told) quiet();
    /* the stroke */
    if (beat !== was) {
      const first = was < 0;
      was = beat;
      if (here && !first) {
        const past = ((beat - 1) % SIX) + 1;
        if (past === SIX) {
          if (told) sixth();
        } else if (rods.length) {
          const q = rods[(past - 1) % rods.length];
          strike(q.tip, q.foot, o.lee !== undefined && !calm ? 0.62 : 0.4);
        } else strike(r.p((past - 3) * 16, h * 0.7, -d), r.p(0, h * 0.7, 0).y, 0.25);
        if (runs.length) underfoot();
      }
      quiet();
    }
    /* what is seen of it */
    for (const s of seen) {
      if ((s.t += dt) > 0.24) continue;
      // Fix the path for the life of the flash. A fine white thread runs
      // inside a much softer blue one, through the very same bends.
      const fade = Math.min(1, (0.24 - s.t) / 0.17);
      const fork = (from: V3, to: V3, n: number, width: number, spread: number) => {
        a.copy(from);
        for (let i = 1; i <= n; i++) {
          const k = i / n, bend = Math.sin(k * Math.PI) ** 0.68 * spread;
          b.lerpVectors(from, to, k);
          b.x += noise(i, s.seed) * bend;
          b.z += noise(i + 40, s.seed) * bend;
          // Pure additive strokes are square cards. Keep the long
          // axis of the stroke between the two ends of the line.
          strokes.line(a, b, width * 6, 'halo', 0, hot, fade * 0.48, 0.96);
          strokes.line(a, b, width, 'thread', 0, ink, fade, 0.96);
          a.copy(b);
        }
      };
      fork(s.from, s.to, 39, s.wide, 1.55);
      if (s.foot < s.to.y - 1) fork(s.to, c.copy(s.to).setY(s.foot), 9, s.wide * 0.72, 0.18);
      strokes.card(s.to, 2.4 + s.wide * 6, 'halo', 0, ink, 0.6 * fade, 1);
    }
    // One flash for a stroke, never two; and for whoever would rather not, only the sixth, as a slow faint swell.
    if (here || flash < 1) {
      flash += dt;
      air.uBolt.value = calm ? (bright > 0.6 ? Math.max(0, Math.sin(Math.min(1, flash / 1.6) * Math.PI)) * 0.15 : 0) : Math.max(0, 1 - flash / 0.32) * bright * 0.7;
    }
  });
  const ground = (p: V3) => game.solids.ray(c.copy(p).setY(p.y + 0.4), DOWN, 24)?.point.y ?? p.y;
  r.onLeave(() => (quiet(), calmDown()));
  r.off(() => (quiet(), calmDown()));
  return { next: now };
}
const DOWN = new T.Vector3(0, -1, 0);
/** A ring of thread on the ground. */
function ringed(strokes: { line(a: V3, b: V3, w: number, k: 'thread', f: number, c: T.Color, al?: number, add?: number): void }, at: V3, R: number, alpha: number) {
  for (let i = 0; i < 18; i++) {
    const [p, q] = [i, i + 0.7].map((j) => (j / 18) * Math.PI * 2);
    strokes.line(a.set(at.x + Math.cos(p) * R, at.y + 0.06, at.z + Math.sin(p) * R), b.set(at.x + Math.cos(q) * R, at.y + 0.06, at.z + Math.sin(q) * R), 0.09, 'thread', 0, warn, alpha, 1);
  }
}

/**
 * The Roost before it wakes: rain stands round the nest like a wall and none of it falls inside. `closes` true: now it does. Once the Kite has gone it stops,
 * everywhere, while one looks on.
 */
export function wallOfRain(r: Room, closes: () => boolean) {
  if (still(r)) return;
  const [w, h, d] = r.plan.size!,
    fall = (x0: number, z0: number, x1: number, z1: number, thick: number) => {
      const q = falling('rain', r.p(x0, 0, z0), r.p(x1, h * 0.8, z1), { thick, wind: [1.2, 0.3], color: 0xb4c0cc, size: 2.2 });
      r.m.group.add(q.mesh);
      r.off(() => q.dispose());
      return q;
    },
    round = [fall(-w / 2, -d / 2, w / 2, -19.5, 1.9), fall(-w / 2, 23.5, w / 2, d / 2, 1.9), fall(-w / 2, -20, -17.5, 24, 1.9), fall(24.5, -20, w / 2, 24, 1.9)],
    inside = fall(-18.5, -20.5, 25.5, 24.5, 0.36);
  let out = 1,
    k = 0;
  inside.level(0);
  r.every((dt) => {
    const o = Math.max(0, Math.min(1, out + (still(r) ? -dt / 5 : dt))),
      n = Math.max(0, Math.min(1, k + (closes() ? dt / 2 : -dt / 2)));
    if (o === out && n === k) return;
    [out, k] = [o, n];
    for (const q of round) q.level(out);
    inside.level(k * out);
  });
}

/** Where the Old Kite sleeps, in the world's own measure. */
const ROOST = [26, 218.4, -44] as const,
  SPAN = 30,
  coral = new T.Color(0xd4583f),
  cream = new T.Color(0xf4e2b4),
  cord = new T.Color(0x6a5648),
  tails = Array.from({ length: SPAN + 1 }, () => new T.Vector3());
/**
 * What can be seen of the Old Kite from the other side of the roof: the tail it has let go of, forty metres up in the wind, and the only warm colour
 * there is up here. Drawn by whichever room the hero is in. It goes when the Kite does. `hidden`: not just now.
 */
export function tail(r: Room, hidden = () => false) {
  if (still(r)) return;
  const { game } = r,
    { strokes } = chemistry(game);
  if (r.id !== 'crown.roost') sleeper(r);
  r.every(() => {
    if (still(r) || hidden() || !r.box.containsPoint(a.copy(game.player.pos).setY(a.y + 0.5))) return;
    const t = game.time * (calm ? 0.5 : 1);
    tails.forEach((p, i) => {
      const s = i / SPAN,
        way = 3.4 * s * Math.sin(t * 1.3 - s * 8);
      p.set(ROOST[0] + 26 * Math.pow(s, 1.3) + way * 0.4, ROOST[1] + 46 * Math.pow(s, 0.85) + 1.6 * s * Math.sin(t * 1.9 - s * 11), ROOST[2] + 13 * s + way);
      if (!i) return;
      strokes.line(tails[i - 1], p, 0.6, 'thread', 0, cord, 1, 0);
      if (i % 2) return;
      // A bow: two strips that cross, and flap.
      const q = t * 2.2 - s * 9,
        wide = 1.5 + 0.35 * Math.sin(q * 1.7),
        x = Math.cos(0.5 * Math.sin(q)) * wide,
        z = Math.sin(0.5 * Math.sin(q)) * wide,
        ink = i % 4 ? coral : cream;
      for (const k of [-1, 1]) strokes.raw(p.x - x, p.y - k * 0.62, p.z - z, p.x + x, p.y + k * 0.62, p.z + z, 2.6, 'thread', 0, ink, 1, 0);
    });
  });
}

/**
 * And under the tail its owner: a dark back over the rim of the nest, breathing. Seen from the Eaves on, long before anybody can know what it is. A little larger
 * than life, which is what anything is that one has not met yet.
 */
function sleeper(r: Room) {
  const { game } = r,
    dark = { tex: 'stormcloth', tint: 0x46526a, cell: 99, solid: false, double: true } as const,
    pale = { ...dark, tint: 0x9fb0c4 },
    S: P3[] = [[0, 7, -0.6], [9.6, 3.6, -2.6], [14.4, 0.2, -4.4], [6.8, 0.5, -8.6], [0, 0.6, -10], [3.6, 3.2, 4.8], [0, 4.2, 5.4]],
    side = (s: number, i: number): P3 => [S[i][0] * s, S[i][1], S[i][2]],
    body = r.m.part(() => {
      for (const s of [-1, 1]) {
        for (const [i, j, k] of [[0, 1, 3], [1, 2, 3], [0, 3, 4], [0, 5, 1], [0, 6, 5], [5, 2, 1]]) r.m.tri(side(s, i), side(s, j), side(s, k), { ...dark, tint: i ? 0x141a26 : 0x222c3e });
        r.m.tri(side(s, 6), side(s, 5), [0, 1.4, 10], pale);
        r.m.bar(side(s, 0), side(s, 1), 0.2, { ...dark, tint: 0xb9a184 }, 4);
        r.m.bar(side(s, 1), side(s, 2), 0.16, { ...dark, tint: 0xb9a184 }, 4);
      }
      r.m.bar(side(1, 6), side(1, 0), 0.22, { ...dark, tint: 0xb9a184 }, 4);
      r.m.bar([0, 6.6, -0.6], [0, 8, -0.6], 1, { ...dark, tint: 0xd8402c }, 6, 0.3);
    }),
    at = r.p(0, 0, 0);
  r.m.place(body, ROOST[0] - at.x, ROOST[1] - 0.6 - at.y, ROOST[2] - at.z, -2.44);
  r.every(() => {
    body.node.visible = !still(r) && r.box.containsPoint(a.copy(game.player.pos).setY(a.y + 0.5));
    if (!body.node.visible) return;
    body.node.scale.y = 1 + 0.07 * Math.sin(game.time * (calm ? 0.7 : 1.3));
  });
}

/** A wind that breathes: `low` of its strength between gusts, all of it at the top of one, `every` seconds apart. Always from the same side. */
export function gale(r: Room, at: P3, size: P3, way: P3, o: { low?: number; every?: number; from?: number } = {}) {
  if (still(r)) return;
  const zone = r.m.zone('wind', ...at, ...size, { way }),
    full = [...zone.way!] as P3;
  r.every(() => {
    const k = breath(r.game.time, o);
    zone.way = [full[0] * k, full[1] * k, full[2] * k];
  });
  return zone;
}
/** How hard it blows at a time, 0..1: up quickly, hold, and die away: long enough to jump on. */
function breath(time: number, o: { low?: number; every?: number; from?: number }) {
  const low = o.low ?? 0.45,
    each = o.every ?? 5,
    t = ((time + (o.from ?? 0)) % each) / each;
  return low + (1 - low) * Math.max(0, Math.min(1, t < 0.5 ? t * 5 - 0.6 : 3.6 - t * 4.4));
}
/** Ribbons tied along a line from the first point to the last. They hang, and stand out straight a second before the gust that goes `way` arrives. */
export function ribbons(r: Room, [from, to]: V3[], way: P3, o: { low?: number; every?: number; from?: number; ahead?: number } = {}) {
  const { game } = r,
    { strokes } = chemistry(game),
    out = new T.Vector3(...way).normalize(),
    N = 7,
    list = Array.from({ length: N }, (_, i) => new T.Vector3().lerpVectors(from, to, (i + 0.5) / N));
  let lift = 0;
  r.every((dt) => {
    if (list[0].distanceTo(game.camera.position) > 60) return;
    const t = game.time,
      hard = still(r) ? 0.06 : breath(t + (o.ahead ?? 1), o);
    lift += (hard - lift) * Math.min(1, dt * 5);
    list.forEach((at, i) => {
      const long = 1.1 + 0.5 * noise(i, 3) + 0.3,
        rise = Math.min(1, lift * (1.05 + noise(i, 7) * 0.12));
      a.copy(at).y -= 0.8 * (1 - ((2 * (i + 0.5)) / N - 1) ** 2) * 0.25;
      for (let s = 1; s <= 5; s++) {
        const u = s / 5,
          // Slack it swings; taut it shivers.
          flap = Math.sin(t * (calm ? 3 : 5 + 9 * rise) - u * 5 + i * 1.7) * u * (0.1 + 0.05 * rise);
        b.copy(a).addScaledVector(out, (long / 5) * Math.sin((rise * Math.PI) / 2));
        b.y -= (long / 5) * Math.cos((rise * Math.PI) / 2) - flap * 0.6;
        b.z += flap;
        strokes.line(a, b, 0.3 - 0.1 * u, 'thread', 0, i % 3 === 1 ? coral : cream, 1, 0);
        a.copy(b);
      }
    });
  });
}
/** Rain finding its way down a slope, from the second point to the first, over `wide` metres at `pace` metres a second. */
export function runnels(r: Room, [foot, head]: P3[], wide: number, pace: number) {
  if (still(r)) return;
  const { game } = r,
    { strokes } = chemistry(game),
    p = r.p(...head),
    q = r.p(...foot),
    long = p.distanceTo(q),
    down = q.clone().sub(p).divideScalar(long),
    side = new T.Vector3(-down.z, 0, down.x).normalize(),
    N = Math.round(long * 1.1);
  r.every(() => {
    if (Math.min(p.distanceTo(game.camera.position), q.distanceTo(game.camera.position)) > 34) return;
    for (let i = 0; i < N; i++) {
      const trip = (game.time * pace * (0.8 + 0.25 * noise(i, 5)) * (calm ? 0.5 : 1)) / long + i / N,
        k = trip % 1,
        lap = Math.floor(trip) * 13 + i,
        x = noise(lap, 2) * 0.46 * wide;
      a.copy(p).addScaledVector(down, k * long).addScaledVector(side, x + 0.05 * Math.sin(k * 40 + i)).y += 0.045;
      b.copy(a).addScaledVector(down, 0.5 + 0.4 * noise(lap, 9));
      strokes.line(a, b, 0.07, 'thread', 0, glint, 0.55 * Math.sin(k * Math.PI), 0.35);
    }
  });
}
const glint = new T.Color(0xf6e2bc);
