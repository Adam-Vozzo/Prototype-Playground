import * as T from 'three';
import type { Entity, V3 } from '../game/types';
import type { Creature } from '../fauna/creature';
import { chemistry } from '../sim/elements';
import type { Pins } from './pins';
import { clamp, type Me } from './me';

/** Ringing your own hat. */
export interface Toll {
  input(dt: number): void;
  draw(): void;
}
/** How far it carries to do something, how fast it goes, and how far off it is merely heard. */
const FAR = 9,
  SPEED = 26,
  HEARD = 38;
const LAG = 0.05, // from the button to the clapper
  AGAIN = 0.95,
  RAYS = 44;

interface Ring {
  at: V3;
  r: number;
  far: number;
  call: boolean;
  /** How far it gets in each direction before a wall. */
  reach: number[];
  seen: Set<Entity>;
}
export function makeToll(me: Me, pins: () => Pins): Toll {
  const { p, g } = me;
  const rings: Ring[] = [];
  const a = new T.Vector3(),
    b = new T.Vector3(),
    brass = new T.Color(0xffe2a0),
    thin = new T.Color(0xd8f2ee);
  let since = 9,
    due = -1,
    held = 0,
    called = true;

  function ring(call: boolean) {
    const at = me.hero.hat.getWorldPosition(new T.Vector3()),
      wet = p.deep || p.move === 'swim',
      full = call || p.thread >= 1,
      // Water carries it further. Nobody has told the fish.
      far = (full ? FAR : 4) * (wet ? 1.35 : 1);
    if (full && !call) p.thread--;
    const reach = Array.from({ length: RAYS }, (_, i) => {
      const w = (i / RAYS) * Math.PI * 2,
        h = g.solids.ray(at, a.set(Math.sin(w), 0, Math.cos(w)), far);
      return h ? h.distance : far;
    });
    rings.push({ at, r: 0.3, far, call, reach, seen: new Set([p]) });
    p.tolled = { t: 0, true: full };
    g.sound.play('hero.toll', at, { pitch: call ? 1.9 : full ? 1 : 1.12, gain: call ? 0.5 : full ? 1 : 0.55 });
    g.bus.emit('toll', { at: at.clone(), radius: far, call });
    if (!call) g.bus.emit('bell', { at: at.clone(), pitch: 0.8, source: p });
    g.fx.burst('ring', at.clone(), { count: 1, size: call ? 0.7 : 1.4 });
    if (full && !call) g.rigging.kick(a.set(0, -1, 0), 0.28);
    me.noise(call ? 14 : HEARD * (full ? 1 : 0.5), 'toll');
  }
  function input(dt: number) {
    since += dt;
    if (p.tolled && (p.tolled.t += dt) > 1.4) p.tolled = null;
    const i = g.input,
      can = !me.frozen && me.stun <= 0 && !p.unpicking;
    if (can && i.buffered('toll', 0.12)) {
      if (!me.knows('toll')) {
        i.consume('toll');
        me.fumble('toll');
      } else if (since > AGAIN && due < 0) {
        i.consume('toll');
        since = 0;
        due = LAG;
        held = 0;
        called = !me.notion('whistle');
        if (p.attack && p.attack.kind !== 'plunge') p.attack = null;
        p.mending = 0;
        p.tolled = { t: -LAG, true: true };
      }
    }
    if (due >= 0 && (due -= dt) < 0) ring(false);
    // Kept in: the whistle's thin note after it.
    if (!called) {
      held = i.held('toll') ? held + dt : -9;
      if (held < 0) called = true;
      else if (held > 0.42) {
        called = true;
        ring(true);
        pins().recallAll(true);
      }
    }
    for (const w of rings) {
      w.r += SPEED * dt;
      for (const e of g.things.near(w.at, Math.min(w.r, w.far))) {
        if (w.seen.has(e)) continue;
        w.seen.add(e);
        if (w.call || e.gone) continue;
        if (e.tags.has('creature')) (e as Partial<Creature>).tolled?.(w.at);
        // Thin things sing along until they can't.
        else if ((e.traits?.fragile ?? 99) <= 5 && e.hit && w.far >= FAR && g.solids.sight(w.at, a.copy(e.pos).setY(e.pos.y + e.height / 2))) {
          b.subVectors(e.pos, w.at).setY(0.2).normalize();
          e.hit({ kind: 'strike', damage: 9, from: p, at: a.clone(), dir: b.clone(), knock: 1 }, g);
        }
      }
    }
    while (rings.length && rings[0].r > rings[0].far + 2.5) rings.shift();
  }
  function draw() {
    const { strokes } = chemistry(g);
    for (const w of rings)
      for (let n = 0; n < (w.call ? 1 : 3); n++) {
        const r = w.r - n * 0.85;
        if (r < 0.25 || r > w.far) continue;
        const fade = (1 - r / w.far) ** 0.7 * [1, 0.55, 0.3][n],
          y = w.at.y - 0.12 - Math.min(0.5, r * 0.09) + n * 0.1;
        for (let i = 0; i < RAYS; i++) {
          const far = Math.min(w.reach[i], w.reach[(i + 1) % RAYS]);
          if (r > far) continue;
          const w0 = (i / RAYS) * Math.PI * 2,
            w1 = ((i + 1.04) / RAYS) * Math.PI * 2,
            // The air shivers as it goes by.
            s = (k: number) => 0.045 * Math.sin(((k % RAYS) / RAYS) * Math.PI * 2 * 9 + w.r * 5);
          a.set(w.at.x + Math.sin(w0) * r, y + s(i), w.at.z + Math.cos(w0) * r);
          b.set(w.at.x + Math.sin(w1) * r, y + s(i + 1), w.at.z + Math.cos(w1) * r);
          strokes.line(a, b, [0.17, 0.12, 0.09][n], 'thread', 0, w.call ? thin : brass, fade * clamp((far - r) / 0.6, 0.25, 1), 0.7);
        }
      }
  }
  return { input, draw };
}
