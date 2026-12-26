import * as T from 'three';
import type { SoundLoop, V3 } from '../game/types';
import type { Zone } from '../game/solids';
import { aroundOf } from '../fauna/around';
import { chemistry } from '../sim/elements';
import { clamp, damp, UP, type Me } from './me';

/** What the place does to Ravel without meaning anything by it: wind, currents and cold. */
export interface Weather {
  /** Before moving. */
  update(dt: number): void;
  draw(dt: number): void;
  dispose(): void;
}
/** Seconds from warm to stiff in the coldest cold. */
const STIFFEN = 20;
/** Colder than this, thread neither spins itself nor comes back. */
export const STIFF = 0.6;

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

export function makeWeather(me: Me): Weather {
  const { p, g } = me;
  const to = new T.Vector3(),
    at = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    way = new T.Vector3(),
    size = new T.Vector3(),
    ink = new T.Color(),
    white = new T.Color(1, 1, 1);
  const puffs: { at: V3; t: number }[] = [];
  let t = 0,
    lee = 0,
    puff = 0,
    stiff = false,
    rush: SoundLoop | null | undefined = null,
    chill: SoundLoop | null | undefined = null;

  /** Is there something upwind to stand behind? A wall, a chimney, a sheep. 1 up to 2.5 m from it, 0 by 4.5. */
  function shelter(): number {
    const speed = to.length();
    if (speed < 0.5) return 0;
    way.copy(to).divideScalar(-speed);
    let lee = 1;
    // Knees and head: a kerb is only a wall to somebody crouched.
    for (const y of p.crouch ? [0.5] : [0.5, 1.2]) {
      a.copy(p.pos).addScaledVector(UP, y);
      let near = g.solids.ray(a, way, 4.5)?.distance ?? 9;
      for (const e of g.things.near(a, 5.5, 'creature')) {
        if (e.radius < 0.7 || e.gone) continue;
        b.set(e.pos.x, clamp(a.y, e.pos.y, e.pos.y + e.height), e.pos.z).sub(a);
        const along = b.dot(way);
        if (along > 0 && b.addScaledVector(way, -along).length() < e.radius * 0.95) near = Math.min(near, along - e.radius);
      }
      lee = Math.min(lee, clamp((4.5 - near) / 2, 0, 1));
    }
    return lee;
  }
  function update(dt: number) {
    t += dt;
    at.copy(p.pos).addScaledVector(UP, 0.7);
    /* what the air or the water is doing */
    const wet = p.move === 'swim' || p.deep,
      zone = g.solids.zone(wet ? 'water' : 'wind', at);
    to.set(0, 0, 0);
    if (zone?.way) {
      to.fromArray(zone.way);
      // Never a steady push: a steady push is a conveyor belt.
      if (!wet) to.multiplyScalar(1 + 0.17 * Math.sin(t * 1.7) + 0.09 * Math.sin(t * 4.3));
      if (me.notion('sinker')) to.multiplyScalar(0.3);
      if (!wet && me.notion('weathervane')) {
        const n = p.wish.length(),
          with_ = n > 0.1 ? (to.x * p.wish.x + to.z * p.wish.z) / n : 0;
        if (n < 0.1) to.x = to.z = 0;
        else to.addScaledVector(a.copy(p.wish).divideScalar(n), with_ < 0 ? -with_ : with_ * 0.4);
      }
    }
    lee += ((wet || !zone?.way ? 0 : shelter()) - lee) * damp(9, dt);
    p.lee = lee < 0.01 ? 0 : lee;
    to.multiplyScalar(1 - 0.9 * lee);
    me.flow.lerp(to, damp(to.lengthSq() > me.flow.lengthSq() ? 7 : 5, dt));
    if (me.flow.lengthSq() < 1e-3) me.flow.set(0, 0, 0);
    p.wind = !wet && me.flow.lengthSq() > 0.25 ? me.flow : null;

    /* cold */
    const around = aroundOf(g);
    around.tick();
    const zoned = g.solids.zone('cold', at),
      cold = zoned ? (zoned.force ?? 1) : 0,
      warm = clamp(around.warmthAt(at) + (p.flame ? 0.6 : 0), 0, 1),
      was = p.cold ?? 0;
    let now = was;
    if (cold > 0 && warm < 0.25) now += ((cold * (1 - warm * 2) * (1 - 0.75 * lee)) / STIFFEN) * (me.notion('patchwork') ? 0.5 : 1) * dt;
    else now -= (warm > 0.25 ? 0.16 + warm * 0.4 : 0.1) * dt;
    p.cold = now = clamp(now, 0, 1);
    if (!stiff && now > STIFF) {
      stiff = true;
      g.sound.play('hero.thread-stiff', p.pos);
      g.fx.burst('lint', at, { count: 8, color: 0xdfeaf2 });
      g.ui.hint('cold', 'Stiff with cold: thread stops coming back. A fire, a flame or something woolly will put that right');
    } else if (stiff && now < STIFF - 0.15) {
      stiff = false;
      g.sound.play('hero.thread-warm', p.pos);
      g.fx.burst('thread', at, { count: 10, color: 0xffc45a });
    }
    if (now > 0.05) (chill ??= g.sound.loop?.('cold', null, { level: 0 }))?.level(now);
    else if (chill) {
      chill.stop();
      chill = null;
    }

    /* the rush of it past the rim */
    const loud = p.move !== 'glide' ? 0 : g.solids.zone('updraft', at) ? 1 : clamp(me.flow.length() / 10, 0, 1);
    if (loud > 0.1) (rush ??= g.sound.loop?.('updraft', () => p.pos, { level: 0 }))?.level(loud);
    else if (rush) {
      rush.stop();
      rush = null;
    }
  }

  function draw(dt: number) {
    /* breath, when there is any to see */
    const cold = p.cold ?? 0;
    if (cold > 0.12 && p.move !== 'swim' && !p.deep && p.hp > 0) {
      puff -= dt * (1 + Math.hypot(p.vel.x, p.vel.z) * 0.12);
      if (puff < 0) {
        puff = 1.7;
        puffs.push({ at: new T.Vector3(Math.sin(p.yaw) * 0.26, p.height - 0.26, Math.cos(p.yaw) * 0.26).add(p.pos), t: 0 });
      }
    }
    const { strokes } = chemistry(g);
    ink.copy(g.light.ambient).lerp(white, 0.75);
    for (const c of puffs) {
      c.t += dt;
      c.at.addScaledVector(me.flow, dt * 0.5).y += dt * 0.16;
      strokes.card(c.at, 0.16 + c.t * 0.3, 'puff', 1, ink, (0.35 + 0.5 * cold) * (1 - c.t / 1.1), -1);
    }
    while (puffs.length && puffs[0].t > 1.05) puffs.shift();

    /* wind, wherever there is some to be seen */
    for (const z of g.solids.zones) if (z.kind === 'wind' && z.way && z.on !== false) streaks(z);
  }
  /** Pale strokes carried along by a wind, so you can see where it blows and how hard before you step into it. */
  function streaks(z: Zone) {
    const { strokes } = chemistry(g),
      cam = g.camera.position,
      far = z.box.distanceToPoint(cam);
    if (far > 38) return;
    way.fromArray(z.way!);
    const speed = way.length();
    if (speed < 0.4) return;
    way.divideScalar(speed);
    z.box.getSize(size);
    // How long the box is, the way the wind goes.
    const long = Math.min(24, Math.abs(way.x) * size.x + Math.abs(way.y) * size.y + Math.abs(way.z) * size.z),
      n = clamp(Math.round((size.x * size.y * size.z) / 80), 5, 20);
    for (let i = 0; i < n; i++) {
      const trip = (t * speed * 0.75) / long + hash(i + 3),
        k = trip - Math.floor(trip),
        lap = Math.floor(trip) * 7 + i;
      z.box.getCenter(a);
      a.x += (hash(lap) - 0.5) * size.x * (1 - Math.abs(way.x));
      a.y += (hash(lap + 0.31) - 0.5) * size.y * (1 - Math.abs(way.y));
      a.z += (hash(lap + 0.67) - 0.5) * size.z * (1 - Math.abs(way.z));
      a.addScaledVector(way, (k - 0.5) * long);
      const alpha = Math.sin(k * Math.PI) * clamp(speed / 7, 0.4, 0.95) * clamp((38 - far) / 12, 0, 1),
        dash = 0.35 + speed * 0.09;
      for (let s = 0; s < 3; s++) {
        b.copy(a).addScaledVector(way, dash);
        b.y += 0.1 * Math.sin(t * 5 + i * 2 + s * 1.3);
        strokes.line(a, b, 0.13, 'thread', 0, ink, alpha * (0.4 + 0.3 * s), 0.25);
        a.copy(b);
      }
    }
  }
  return {
    update,
    draw,
    dispose() {
      rush?.stop();
      chill?.stop();
    },
  };
}
