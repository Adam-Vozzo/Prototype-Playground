/**
 * The Toll and the Beat. Bells give warning, then the reed comes down and beats the weave flat, wave after wave.
 * One wave: 1.9 s of gathering, when the dust lifts and the light goes, then the blow. Being under something is enough.
 */
import * as T from 'three';
import type { Cycle, Entity, Game, V3 } from '../game/types';
import type { Loom } from '../game/game';
import { random } from '../look/paint';
import { chemistry } from './elements';
import type { Hanging } from './goods/hanging';
import { pickup, prop } from './props';
import { Reed } from './reed';

export const WAVE = 2.75;
const BLOW = 1.9;
const up = new T.Vector3(0, 1, 0),
  down = new T.Vector3(0, -1, 0),
  p = new T.Vector3(),
  q = new T.Vector3(),
  ink = new T.Color();
const NEXT = { calm: 'toll', toll: 'beat', beat: 'hush', hush: 'calm' } as const;

class Turning implements Cycle {
  phase: Cycle['phase'] = 'calm';
  left = Infinity;
  force = 0;
  private game: Loom;
  private reed = new Reed();
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Seconds into the phase. */
  private t = 0;
  private nextBell = 0;
  private bells = 0;
  private wave = -1;
  private struck = false;
  private knell = 0;
  /** Seconds since the last blow, for the picture of it. */
  private since = 9;
  private squashed = new Map<Entity, number>();
  private rain: { x: number; z: number; w: number; d: number; y: number }[] = [];

  constructor(game: Game) {
    this.game = game as Loom;
    const r = random(77);
    for (let i = 0; i < 90; i++) this.rain.push({ x: (r() - 0.5) * 44, z: (r() - 0.5) * 44, w: 0.07 + r() ** 3 * 0.5, d: r() * 0.09, y: 0 });
    game.bus.on('area', () => this.enter('calm', false));
    game.signal.addEventListener('abort', () => this.reed.dispose(), { once: true });
  }
  call() {
    if (this.phase === 'calm' || this.phase === 'hush') this.enter('toll');
  }
  enter(phase: Cycle['phase'], tell = true) {
    const g = this.game,
      t = g.tuning.toll;
    this.phase = phase;
    this.left = phase === 'calm' ? g.area.calm || Infinity : phase === 'toll' ? t.warn : phase === 'beat' ? t.beat : t.hush;
    this.t = 0;
    this.nextBell = 0;
    this.bells = 0;
    this.wave = -1;
    if (phase === 'calm') {
      this.force = 0;
      this.reed.hide();
    }
    if (phase === 'toll') {
      this.reed.fit(g, g.area);
      if (!g.area.sheltered) g.ui.hint('toll', 'The Toll. Get under something before the reed comes down.');
      else g.ui.hint('toll-in', 'The Toll. Selvage is sheltered. Go and watch.');
    }
    if (phase === 'hush') this.comb();
    if (tell) g.bus.emit('cycle', { phase });
  }
  covered(at: V3): boolean {
    const g = this.game;
    if (g.area?.sheltered) return true;
    if (g.solids.zone('shelter', at) || g.solids.zone('shelter', q.copy(at).setY(at.y + 0.5))) return true;
    let roof = 0;
    for (const [x, z] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
      if (g.solids.ray(q.set(at.x + x, at.y + 0.35, at.z + z), up, 34)) roof++;
      else if (roof < 1 && x < 0) return false;
    }
    return roof >= 3;
  }

  update(dt: number) {
    const g = this.game,
      inside = g.area.sheltered ? 0.42 : 1;
    this.left -= dt;
    this.t += dt;
    this.since += dt;
    if (this.left <= 0) this.enter(NEXT[this.phase]);
    let want = 0;
    if (this.phase === 'toll') {
      const near = Math.min(1, this.t / g.tuning.toll.warn);
      if (this.t >= this.nextBell) this.toll(near);
      this.knell *= Math.exp(-dt * 1.1);
      want = near * 0.2 + this.knell * 0.14;
      this.reed.update(dt, true, 62 - near * 30, 0, g.player.pos);
    } else if (this.phase === 'beat') {
      const wave = Math.floor(this.t / WAVE),
        u = this.t - wave * WAVE;
      if (wave !== this.wave) {
        this.wave = wave;
        this.struck = false;
        g.sound.play('beat', null, { gain: 0.35 * inside, pitch: 0.5 });
      }
      if (u >= BLOW && !this.struck && this.left > 0.2) {
        this.struck = true;
        this.blow(inside);
      }
      // The light goes with the breath in, and all at once with the blow.
      want = u < BLOW ? 0.5 + 0.12 * (u / BLOW) : Math.max(0.55, 1 - (u - BLOW) * 0.9);
      if (this.still) want = 0.6;
      this.reed.update(dt, true, u < BLOW ? 6 + 30 * Math.sin((u / BLOW) * Math.PI * 0.5) : -6, u < BLOW ? 0 : 1, g.player.pos);
      this.gather(u, dt, inside);
    } else if (this.phase === 'hush' || this.force > 0.001) this.reed.update(dt, false, 0, 0, g.player.pos);
    this.force += (want * inside - this.force) * (1 - Math.exp(-dt * (want > this.force && this.phase === 'beat' ? 26 : 2.2)));
    if (this.force < 0.002 && !want) this.force = 0;
    this.paint();
    for (const [e, k] of this.squashed) {
      const v = k - dt * 2.4;
      e.node.scale.y = 1 - 0.55 * Math.max(0, v) ** 2;
      if (v <= 0 || e.gone) {
        e.node.scale.y = 1;
        this.squashed.delete(e);
      } else this.squashed.set(e, v);
    }
  }

  /** One stroke of the warning bells: somewhere out in the fog, then answered by everything here that hangs. */
  private toll(near: number) {
    const g = this.game,
      at = g.player.pos,
      a = this.bells * 2.2,
      far = 46 - near * 22;
    this.nextBell = this.t + 5.2 - near * 3.1;
    this.bells++;
    this.knell = 1;
    p.set(at.x + Math.sin(a) * far, at.y + 14, at.z + Math.cos(a) * far);
    g.sound.play('toll', p, { gain: 0.55 + near * 0.45, pitch: this.bells % 2 ? 1 : 0.84 });
    this.jog(0.25 + near * 0.6);
    g.shake((this.still ? 0.03 : 0.1) + (this.still ? 0 : near * 0.18));
    this.sift(4 + Math.round(near * 8));
  }
  /** Everything on a thread takes the shock. */
  private jog(k: number) {
    for (const e of this.game.things.all) (e as Partial<Hanging>).sway?.(k);
  }
  /** Dust shaken out of whatever is overhead. */
  private sift(n: number) {
    const g = this.game;
    for (let i = 0; i < n; i++) {
      p.set(g.player.pos.x + (Math.random() - 0.5) * 18, g.player.pos.y + 1, g.player.pos.z + (Math.random() - 0.5) * 18);
      const h = g.solids.ray(p, up, 16);
      if (h) p.copy(h.point).y -= 0.1;
      else p.y += 5 + Math.random() * 4;
      g.fx.burst('dust', p, { count: 3, dir: down, speed: 0.7 });
    }
  }
  /** Before the blow the air is drawn up: dust stands off the floor. */
  private gather(u: number, dt: number, inside: number) {
    const g = this.game;
    if (u > BLOW || Math.random() > dt * 22 * inside) return;
    p.set(g.player.pos.x + (Math.random() - 0.5) * 16, g.player.pos.y + 0.6, g.player.pos.z + (Math.random() - 0.5) * 16);
    const h = g.solids.ray(p, down, 5);
    if (h && !this.covered(h.point)) g.fx.burst('dust', h.point, { count: 2, dir: up, speed: 1 + u * 1.6 });
  }

  private blow(inside: number) {
    const g = this.game,
      hero = g.player,
      safe = this.covered(hero.pos);
    this.since = 0;
    g.sound.play('beat', null, { gain: inside * (safe ? 0.75 : 1) });
    g.shake((safe ? 0.45 : 1.15) * inside * (this.still ? 0.2 : 1));
    this.jog(inside);
    this.sift(Math.round(10 * inside));
    if (g.area.sheltered) return;
    // New places for the streaks, on the ground they'll hit.
    for (const s of this.rain) {
      s.x = hero.pos.x + (Math.random() - 0.5) * 46;
      s.z = hero.pos.z + (Math.random() - 0.5) * 46;
      const h = g.solids.ray(p.set(s.x, hero.pos.y + 26, s.z), down, 60);
      s.y = h ? h.point.y : -999;
    }
    // Where the weight of it lands hardest, the floor shows it.
    for (let i = 0, made = 0; i < this.rain.length && made < 4; i += 9) {
      const s = this.rain[i];
      if (s.y < -900 || Math.hypot(s.x - hero.pos.x, s.z - hero.pos.z) < 3) continue;
      g.fx.shockwave(p.set(s.x, s.y + 0.05, s.z), 5 + (i % 4), 0xe9e2d6);
      made++;
    }
    for (const e of g.things.all) {
      if (e.gone || this.covered(e.pos)) continue;
      const living = e.tags.has('creature') || e.tags.has('player');
      if (living && e.hit) {
        const hit = {
          kind: 'beat' as const,
          damage: e === hero ? 2 : Math.ceil((e.hpMax ?? 10) * 0.6),
          from: null,
          at: e.pos.clone(),
          dir: down.clone(),
          knock: 0,
        };
        e.vel.y = Math.min(e.vel.y, -16);
        const result = e.hit(hit, g);
        g.bus.emit('hit', { target: e, hit, result });
      } else if (e.carry && !e.carriedBy) {
        // Flat for a moment, then flung.
        this.squashed.set(e, 1);
        const a = Math.random() * 6.283,
          k = 34 / (4 + (e.mass ?? 4) * 1.6);
        if (e.traits?.fragile && e.traits.fragile < 8 && Math.random() < 0.3) e.hit?.({ kind: 'beat', damage: 9, from: null, at: e.pos.clone(), dir: down.clone(), knock: 0 }, g);
        else e.vel.set(Math.sin(a) * k, 1.5 + k * 0.3, Math.cos(a) * k);
      }
    }
  }
  /** Streaks coming down and dust going out, for the half second after a blow. */
  private paint() {
    if (this.since > 0.95 || this.game.area.sheltered) return;
    const s = chemistry(this.game).strokes,
      t = this.since;
    ink.copy(this.game.light.ambient).lerp(white, 0.6);
    for (let i = 0; i < this.rain.length; i++) {
      const r = this.rain[i],
        k = t - r.d;
      if (r.y < -900 || k < 0) continue;
      if (k < 0.2) {
        const tail = 15 * (1 - k * 3.4);
        s.raw(r.x, r.y + Math.max(0, tail) + 3 * (1 - k / 0.2) + 4, r.z, r.x, r.y, r.z, r.w, 'streak', 0, ink, 0.7 * (1 - k / 0.2), 0.3);
      }
      if (i % 3 === 0 && k > 0.02) {
        // The air has to go somewhere: along the floor.
        const wide = 1.2 + k * 5.5,
          tall = 0.28 + k * 0.7;
        s.raw(r.x, r.y - 0.1, r.z, r.x, r.y + tall, r.z, wide, 'puff', i, ink, 0.6 * Math.max(0, 1 - k / 0.85), 0);
      }
    }
  }

  /** The combed minute: new lint lies about, wherever the sky could reach. */
  comb() {
    const g = this.game;
    if (g.area.sheltered) return;
    const b = g.area.bounds,
      there = g.things.all.filter((e) => !e.gone && e.kind === 'lint').length;
    for (let i = 0, made = there; i < 60 && made < 18; i++) {
      p.set(b.min.x + Math.random() * (b.max.x - b.min.x), b.max.y + 2, b.min.z + Math.random() * (b.max.z - b.min.z));
      const h = g.solids.ray(p, down, b.max.y - b.min.y + 6);
      if (!h || h.normal.y < 0.8 || g.solids.zone('water', q.copy(h.point).setY(h.point.y + 0.1)) || h.point.y < g.area.floor) continue;
      const at = h.point.clone().setY(h.point.y + 0.4);
      if (made++ % 4 === 3) prop(g, 'lint', at);
      else pickup(g, 'lint', at, 1 + ((Math.random() * 3) | 0));
    }
  }
}
const white = new T.Color(0xfff6e4);

const turnings = new WeakMap<Game, Turning>();
export function makeCycle(game: Game): Cycle {
  const c = new Turning(game);
  turnings.set(game, c);
  return c;
}
/** Straight on to a calm morning, as if the Beat had been slept through. */
export function dawn(game: Game, combed = true) {
  const c = turnings.get(game)!;
  c.enter('calm');
  if (combed) c.comb();
}
