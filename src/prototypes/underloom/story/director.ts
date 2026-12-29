/**
 * Scripted moments: who has the camera, what is said, and how it is skipped. A moment is written as one async function that waits for
 * things in order. Skipping makes every wait nothing and every line unsaid, except for a question, which is always put.
 * Rules (docs/underloom/world.md): under forty seconds, never for something the room could show, and the same outcome skipped or watched.
 */
import * as T from 'three';
import type { Loom } from '../game/game';
import type { Entity, Game, TalkLine, V3 } from '../game/types';
import { focusOf } from '../game/registry';
import { frameHero, pictureEye } from '../player/camera';
import { makeScreen, type Screen } from './screen';

/** Thrown into a script whose place has gone from under it: a death, a gate, the game shut. */
const Gone = Symbol('gone');
type Point = V3 | Entity;
const isV3 = (p: Point): p is V3 => (p as V3).isVector3;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);

export interface Stage {
  readonly game: Game;
  readonly skipped: boolean;
  /** Stand the camera at `from`, looking at `look`. A cut, or a move of `over` seconds. Goes on drifting by `drift` metres a second. */
  shot(from: V3, look: Point, opts?: { over?: number; fov?: number; drift?: V3 }): Promise<void>;
  /** A clear view of somebody: `face`, `whole`, or both of two people. Finds its own place to stand. */
  frame(who: Entity | [Entity, Entity], how?: 'face' | 'whole' | 'far', opts?: { over?: number; side?: number; drift?: number }): Promise<void>;
  /** Seconds. */
  wait(s: number): Promise<void>;
  /** Until this is so, or `most` seconds have gone. */
  until(ok: () => boolean, most: number): Promise<void>;
  say(who: Entity, lines: TalkLine[]): Promise<void>;
  /** Words nobody says, at the foot of the picture. Resolves when they have gone. */
  caption(text: string, seconds?: number): Promise<void>;
  /** Every step until the end, or until what it returns is called. */
  every(f: (dt: number, t: number) => void): () => void;
  /** Something moving from 0 to 1 over a time. At the end at once, when skipped. */
  over(seconds: number, f: (k: number) => void): Promise<void>;
  sound(name: string, at?: V3 | null, opts?: { gain?: number; pitch?: number }): void;
  /** Names going by over the picture. Resolves when they have. */
  credits(rows: { role: string; names: string[] }[], seconds: number): Promise<void>;
  /** Somewhere else, through the dark. `first` runs there before anything can be seen, so that the first picture is of the new place: the player's own, unless it asks for one. */
  travel(room: string, seconds: number, first: () => void): Promise<void>;
  /** Runs when the moment is over, however it ends. */
  finally(f: () => void): void;
}
export interface MomentOptions {
  /** Leave the hero free to walk about. The camera is theirs too, unless a shot is asked for. */
  free?: boolean;
  /** Leave the bars and the instruments as they are. */
  bare?: boolean;
  /** It goes from place to place, so an arrival doesn't end it. */
  travels?: boolean;
}

interface Wait {
  ok(): boolean;
  /** Seconds left. */
  left: number;
  go(): void;
  no(why: unknown): void;
}

export class Director {
  on = false;
  private waits: Wait[] = [];
  private steps = new Set<{ f(dt: number, t: number): void; t: number }>();
  private from = new T.Vector3();
  private look = new T.Vector3();
  private was = { pos: new T.Vector3(), look: new T.Vector3(), fov: 60 };
  private shot: { from: V3; look: Point; t: number; over: number; fov: number; drift: V3 | null } | null = null;
  /** Going back to the player's own camera: seconds left. */
  private back = 0;
  private skipped = false;
  private held = false;
  private travels = false;
  /** While it goes from place to place: the room the hero is in, wherever the picture is. That is the one to save. */
  stood: string | null = null;
  private ends: (() => void)[] = [];
  private quit: (() => void) | null = null;
  /** Which run this is, so that a script that was cut off can't start waiting again in somebody else's. */
  private run = 0;
  private screen: Screen | null = null;
  constructor(private game: Game) {
    const gone = () => this.stop();
    game.signal.addEventListener('abort', gone, { once: true });
    game.bus.on('area', () => this.travels || gone());
    game.bus.on('death', ({ who }) => who === game.player && gone());
  }
  /** End whatever is running, without finishing it. */
  stop() {
    this.back = 0; // the last shot may be in a different room
    const list = this.waits;
    this.waits = [];
    for (const w of list) w.no(Gone);
    this.quit?.();
  }
  /** Run one. Resolves true when it was seen, or skipped, to its end; false if it was cut off or another was running. */
  async play(script: (s: Stage) => Promise<void>, opts: MomentOptions = {}): Promise<boolean> {
    if (this.on || this.game.signal.aborted) return false;
    const { game } = this;
    const run = ++this.run;
    this.on = true;
    this.skipped = false;
    this.held = !opts.free;
    this.travels = !!opts.travels;
    this.stood = opts.travels ? game.save.room : null;
    const screen = (this.screen ??= makeScreen(game));
    screen.open(!opts.bare, () => this.skip());
    if (this.held) game.player.freeze(true);
    let whole = false;
    const cut = new Promise<never>((_, no) => (this.quit = () => no(Gone)));
    cut.catch(() => {});
    try {
      await Promise.race([script(this.stage(run)), cut]);
      whole = true;
    } catch (e) {
      if (e !== Gone) console.error('underloom scene:', e);
    } finally {
      this.run++;
      this.quit = null;
      this.caption(null);
      for (const f of this.ends.splice(0)) f();
      this.steps.clear();
      this.waits = [];
      screen.close();
      if (this.shot) {
        this.keep();
        // A skipped close-up may never have been on screen. Don't fly back
        // through the subject during the first second of a live fight.
        this.back = still() || this.skipped || !whole ? 0 : 0.9;
        this.shot = null;
      }
      if (this.held) game.player.freeze(false);
      this.on = this.held = this.travels = false;
      this.stood = null;
    }
    return whole;
  }
  skip() {
    if (!this.on || this.skipped) return;
    this.skipped = true;
    this.caption(null);
    const list = this.waits;
    this.waits = [];
    for (const w of list) w.go();
  }
  private caption(text: string | null) {
    this.screen?.caption(text);
  }
  private until(run: number, ok: () => boolean, left: number) {
    if (run !== this.run) return Promise.reject(Gone);
    return this.skipped ? Promise.resolve() : new Promise<void>((go, no) => this.waits.push({ ok, left, go, no }));
  }
  private stage(run: number): Stage {
    const d = this,
      { game } = this,
      until = (ok: () => boolean, left: number) => d.until(run, ok, left);
    const s: Stage = {
      game,
      get skipped() {
        return d.skipped;
      },
      async shot(from, look, { over = 0, fov = 46, drift } = {}) {
        d.keep();
        d.back = 0;
        d.shot = { from: from.clone(), look: isV3(look) ? look.clone() : look, t: 0, over: still() ? 0 : over, fov, drift: still() ? null : (drift ?? null) };
        if (over) await until(() => false, over);
      },
      async frame(who, how = 'face', { over = 0, side, drift = 0.05 } = {}) {
        const { from, look, fov } = compose(game, who, how, side),
          to = new T.Vector3().crossVectors(look.clone().sub(from), new T.Vector3(0, 1, 0)).normalize().multiplyScalar(drift);
        await s.shot(from, look, { over, fov, drift: to });
      },
      wait: (secs) => until(() => false, secs),
      until,
      async say(who, lines) {
        if (!lines.length) return;
        await game.ui.talk(who, d.skipped ? unsaid(game, lines) : lines);
        if (run !== d.run) throw Gone;
        if (d.held) game.player.freeze(true);
      },
      async caption(text, seconds = 1.4 + text.length * 0.055) {
        if (d.skipped) return;
        d.caption(text);
        await until(() => false, seconds);
        d.caption(null);
      },
      every(f) {
        const it = { f, t: 0 };
        d.steps.add(it);
        return () => void d.steps.delete(it);
      },
      async over(seconds, f) {
        if (!d.skipped) {
          const it = { t: 0, f: (_dt: number, t: number) => f(Math.min(1, t / seconds)) };
          d.steps.add(it);
          await until(() => it.t >= seconds, seconds + 1);
          d.steps.delete(it);
        }
        f(1);
      },
      sound(name, at, o) {
        if (!d.skipped) game.sound.play(name, at, o);
      },
      async credits(rows, seconds) {
        if (d.skipped) return;
        const go = d.screen!.credits(rows);
        d.ends.push(() => go(null));
        await s.over(seconds, (k) => d.skipped || go(k));
        go(null);
        await s.wait(0.9);
      },
      async travel(room, seconds, first) {
        // Better a little longer in this picture than in the dark. Nor does it wait in the dark for what is behind arches: one looks where the picture looks.
        const { world } = game as Loom;
        if (world) await until(() => world.stood(room.split(':')[0]), 5);
        const off = game.bus.on('area', () => {
          off();
          d.shot = null;
          d.back = 0;
          first();
        });
        d.ends.push(off);
        await game.go('world', room, { quiet: true, patience: 200, seconds: d.skipped ? 0.3 : seconds });
        if (run !== d.run) throw Gone;
      },
      finally: (f) => void d.ends.push(f),
    };
    return s;
  }
  /** Remember what the picture is now, to move away from it. */
  private keep() {
    const c = this.game.camera;
    this.was.pos.copy(c.position);
    c.getWorldDirection(this.was.look).multiplyScalar(6).add(c.position);
    this.was.fov = c.fov;
  }

  step(dt: number) {
    if (this.on) this.screen?.update(dt);
    for (const it of [...this.steps]) {
      it.t += dt;
      it.f(dt, it.t);
    }
    for (const w of [...this.waits]) {
      w.left -= dt;
      if (w.left > 0 && !w.ok()) continue;
      const i = this.waits.indexOf(w);
      if (i >= 0) this.waits.splice(i, 1);
      w.go();
    }
    // A conversation gives the hero back when it closes, and it isn't time yet.
    if (this.on && this.held && !this.game.ui.talking) this.game.player.freeze(true);
  }
  view(camera: T.PerspectiveCamera, dt: number) {
    const s = this.shot;
    if (s) {
      s.t += dt;
      const k = s.over && !this.skipped ? ease(Math.min(1, s.t / s.over)) : 1;
      this.from.copy(s.from);
      if (s.drift) this.from.addScaledVector(s.drift, Math.min(s.t, 20));
      if (isV3(s.look)) this.look.copy(s.look);
      else focusOf(s.look, this.look);
      if (k < 1) {
        this.from.lerpVectors(this.was.pos, this.from, k);
        this.look.lerpVectors(this.was.look, this.look, k);
      }
      camera.fov = this.was.fov + (s.fov - this.was.fov) * k;
    } else if (this.back > 0) {
      if (this.game.input.look.x || this.game.input.look.y) {
        this.back = 0;
        return;
      }
      // From where the moment left the picture to where the player's own camera has it.
      this.back = Math.max(0, this.back - dt);
      const k = ease(1 - this.back / 0.9);
      pictureEye(camera, this.from);
      camera.getWorldDirection(this.look).multiplyScalar(6).add(this.from).lerp(this.was.look, 1 - k);
      this.from.lerp(this.was.pos, 1 - k);
      camera.fov = this.was.fov + (camera.fov - this.was.fov) * k;
    } else return;
    camera.position.copy(this.from);
    camera.lookAt(this.look);
    camera.updateProjectionMatrix();
    if (!s) frameHero(this.game, camera.fov);
    camera.updateMatrixWorld();
  }
}

/** What is left of a conversation when it is skipped: everything done, nothing said but the questions. */
function unsaid(game: Game, lines: TalkLine[]): TalkLine[] {
  const out: TalkLine[] = [];
  for (const l of lines) {
    if (!l.choices?.length) l.run?.(game);
    else out.push({ ...l, choices: l.choices.map((c) => ({ ...c, then: () => unsaid(game, c.then() ?? []) })) });
  }
  return out;
}

/** A place to stand from which they can be seen: try the way that would look best, then turn round them until nothing is in the way. */
function compose(game: Game, who: Entity | [Entity, Entity], how: 'face' | 'whole' | 'far', side?: number) {
  const look = new T.Vector3(),
    dir = new T.Vector3(),
    best = { from: new T.Vector3(), room: -1 };
  let back: number, yaw: number, lift: number, fov: number;
  if (Array.isArray(who)) {
    const [a, b] = who.map((e) => focusOf(e, new T.Vector3()));
    look.lerpVectors(a, b, 0.5);
    dir.subVectors(b, a);
    fov = 42;
    back = Math.max(2.6, a.distanceTo(b) * 1.15 + Math.max(who[0].height, who[1].height) * 0.35);
    yaw = Math.atan2(dir.x, dir.z) + (side ?? 1) * (Math.PI / 2 - 0.35);
    lift = 0.06;
  } else {
    focusOf(who, look);
    if (how !== 'face') look.y = who.pos.y + who.height * 0.55;
    fov = how === 'face' ? 34 : 44;
    back = how === 'face' ? Math.max(1.5, (who.face ?? 0.4) * 4.6) : how === 'whole' ? who.height * 1.7 + who.radius : who.height * 4 + 4;
    yaw = who.yaw + (side ?? 0.55);
    lift = how === 'face' ? 0.02 : -0.04;
  }
  for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.4, Math.PI]) {
    dir.set(Math.sin(yaw + turn), lift, Math.cos(yaw + turn)).normalize();
    const room = game.solids.sweep(look, dir, back, 0.2),
      worth = room - Math.abs(turn) * back * 0.12;
    if (worth > best.room) {
      best.room = worth;
      best.from.copy(look).addScaledVector(dir, Math.max(0.6, room - 0.05));
    }
    if (room > back * 0.92) break;
  }
  return { from: best.from, look, fov };
}
