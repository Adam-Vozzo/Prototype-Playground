import * as T from 'three';
import type { Entity, SoundLoop, V3 } from '../game/types';
import type { Lamp } from '../look/light';
import { applyElement, chemistry } from '../sim/elements';
import { thing } from '../game/registry';
import { clamp, damp, UP, type Me } from './me';

/** A flame at the head of the Crook. */
export interface Wick {
  input(dt: number): void;
  /** What a lit Crook does to something it touches. */
  touch(e: Entity, amount: number): void;
  draw(dt: number): void;
  dispose(): void;
}
/** A wind it can't stand up to, m/s. */
const GALE = 8.5;

export function makeWick(me: Me): Wick {
  const { p, g } = me;
  const tip = new T.Vector3(),
    last = new T.Vector3(),
    go = new T.Vector3(),
    q = new T.Vector3(),
    hot = new T.Color(0xffffff),
    glow = new T.Color(0xff9a3c);
  let lamp: Lamp | null = null,
    hum: SoundLoop | null | undefined = null,
    size = 0,
    gutter = 0,
    tick = 0;
  const stood: Entity[] = [];

  const where = (out: V3) => me.hero.tip.getWorldPosition(out);
  function light() {
    if (p.deep || p.move === 'swim' || (p.matter?.wet ?? 0) > 0.6) {
      // A fizz and a thread of steam. It was worth asking.
      g.sound.play('hero.wick-out', p.pos, { gain: 0.5, pitch: 1.3 });
      return void g.fx.burst('steam', where(q), { count: 2, size: 0.4 });
    }
    p.flame = true;
    gutter = 0;
    size = 1.7; // it jumps up, then settles
    where(last);
    g.sound.play('hero.wick-light', last);
    g.fx.burst('ember', last, { count: 7, speed: 2 });
    lamp = Object.assign(g.light.lamp(last.clone(), 0xff9a50, 7.5, 1), { live: true });
    hum = g.sound.loop?.('wick', () => tip, { level: 0.6 });
  }
  function out(how: 'hand' | 'wet' | 'wind') {
    if (!p.flame) return;
    p.flame = false;
    g.sound.play('hero.wick-out', where(q), { pitch: how === 'wet' ? 0.85 : 1 });
    g.fx.burst(how === 'wet' ? 'steam' : 'smoke', q, { count: how === 'hand' ? 2 : 4, size: 0.5 });
    dark();
  }
  function dark() {
    const i = lamp ? g.light.lamps.indexOf(lamp) : -1;
    if (i >= 0) g.light.lamps.splice(i, 1);
    lamp = null;
    hum?.stop();
    hum = null;
  }
  function touch(e: Entity, amount: number) {
    if (!p.flame || !e.matter || e === p) return;
    applyElement(e, 'heat', amount, g, p);
  }
  /** The candle end: a light that stays where it was put. */
  function stand() {
    const node = new T.Group(),
      at = p.pos.clone().add(q.set(Math.sin(p.yaw) * 0.45, 0, Math.cos(p.yaw) * 0.45)),
      floor = g.solids.ray(q.copy(at).addScaledVector(UP, 0.6), new T.Vector3(0, -1, 0), 1.6);
    if (!floor) return void g.sound.play('ui-no');
    at.copy(floor.point);
    while (stood.length > 2) stood.shift()!.gone = true;
    const l = Object.assign(g.light.lamp(at.clone().setY(at.y + 0.3), 0xffa860, 6.5, 0.95), { live: true });
    let left = 90;
    const top = new T.Vector3();
    const tallow = new T.Color(0xeadfb8);
    const e: Entity = {
      ...thing('candle', node, ['prop'], at),
      radius: 0.1,
      height: 0.24,
      matter: { wet: 0, heat: 1, charge: 0, snared: 0 },
      traits: { flammable: 90 },
      scan: () => ({
        id: 'candle-end',
        title: 'Candle End',
        sort: 'YOUR OWN',
        tone: 'use',
        text: 'It stands where you left it and gets on with it. The tooth mark is still there, lower down.',
        facts: [`${Math.ceil(left)} seconds of tallow`, 'Moths will have seen it by now'],
      }),
      hit: () => ((e.gone = true), g.sound.play('hero.wick-out', at), 'dead'),
      update(dt) {
        left -= dt;
        const tall = 0.06 + 0.16 * clamp(left / 90, 0, 1);
        e.matter!.heat = 1;
        if (left <= 0 || e.matter!.wet > 0.2 || g.solids.zone('water', top.copy(at).setY(at.y + 0.1))) return void ((e.gone = true), g.fx.burst('smoke', at, { count: 3 }));
        l.at.copy(at).y += 0.3;
        l.power = 0.9 + 0.1 * Math.sin(g.time * 13 + at.x);
        const { strokes } = chemistry(g);
        top.copy(at).y += tall;
        strokes.line(at, top, 0.21, 'thread', 0, tallow, 1);
        flame(top, 0.24, go.set(0, 0, 0), at.x * 7);
      },
      dispose() {
        const i = g.light.lamps.indexOf(l);
        if (i >= 0) g.light.lamps.splice(i, 1);
        const n = stood.indexOf(e);
        if (n >= 0) stood.splice(n, 1);
      },
    };
    stood.push(e);
    g.things.add(e);
    g.sound.play('hero.wick-light', at, { pitch: 1.3 });
  }
  function flame(at: V3, tall: number, lean: V3, seed: number) {
    const { strokes } = chemistry(g),
      step = Math.floor(g.time * 13 + seed);
    q.copy(at).addScaledVector(UP, tall).addScaledVector(lean, tall);
    strokes.raw(at.x, at.y - tall * 0.12, at.z, q.x, q.y, q.z, tall * (step & 8 ? -0.6 : 0.6), 'flame', step, hot, 1, 0.22);
    q.copy(at).addScaledVector(UP, tall * 0.35);
    strokes.card(q, tall * 4.2, 'halo', 0, glow, 0.34 + 0.05 * Math.sin(g.time * 17 + seed), 1);
  }

  function input(dt: number) {
    const i = g.input;
    if (!me.frozen && me.stun <= 0 && i.buffered('wick', 0.12)) {
      i.consume('wick');
      if (!me.knows('wick')) me.fumble('wick');
      else if (me.notion('candle') && p.crouch && p.grounded && !p.deep) stand();
      else if (p.flame) out('hand');
      else light();
    }
    if (!p.flame) return;
    /* what puts it out */
    if (p.deep || p.move === 'swim' || (p.matter?.wet ?? 0) > 0.45 || g.solids.zone('water', where(q))) return out('wet');
    const blown = me.flow.length() > GALE ? 1 : g.cycle.force > 0.6 && !g.cycle.covered(p.pos) ? 1.4 : 0;
    gutter = clamp(gutter + (blown && !me.notion('candle') ? blown : -2) * dt, 0, 1);
    if (gutter > 0.55) return out('wind');
    /* what it does to what it is held against: things, not neighbours */
    if ((tick -= dt) > 0) return;
    tick = 0.1;
    for (const e of g.things.near(where(q), 0.42)) {
      if (e === p || e === p.carrying || !e.matter || e.tags.has('creature') || e.tags.has('npc') || e.tags.has('pin')) continue;
      touch(e, 0.14);
    }
    if (p.matter && p.matter.wet > 0) p.matter.wet = Math.max(0, p.matter.wet - 0.02);
  }
  function draw(dt: number) {
    if (!p.flame) return;
    where(tip);
    if (last.distanceToSquared(tip) > 4) last.copy(tip);
    // It trails behind the hook, and leans off the wind.
    go.subVectors(last, tip).multiplyScalar(dt > 0 ? 0.045 / dt : 0).clampLength(0, 1.1);
    if (p.wind) go.addScaledVector(p.wind, 0.05 * (1 + 0.3 * Math.sin(g.time * 23)));
    last.lerp(tip, damp(30, dt));
    size += (1 - gutter * 0.75 - size) * damp(7, dt);
    const tall = 0.42 * size * (1 + 0.08 * Math.sin(g.time * 19));
    flame(tip, tall, go, 0);
    if (Math.random() < dt * 2.5) g.fx.burst('ember', tip, { count: 1, speed: 0.8 });
    if (!lamp) return;
    // The brazier's light is steady. This one is being carried by somebody who runs.
    lamp.at.copy(tip).y += 0.15;
    lamp.power = clamp(size, 0.3, 1.5) * (1 + 0.05 * Math.sin(g.time * 15) + 0.04 * Math.sin(g.time * 37));
    hum?.level(0.45 + clamp(go.length(), 0, 1) * 0.5);
  }
  return {
    input,
    touch,
    draw,
    dispose() {
      p.flame = false;
      dark();
    },
  };
}
