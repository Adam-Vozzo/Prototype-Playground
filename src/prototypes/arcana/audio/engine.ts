/**
 * The mixer: buses, cosmos bed and worlds, on any BaseAudioContext. `index.ts` runs it live;
 * a test harness can run the very same graph through an OfflineAudioContext.
 */
import type { EventType, PlayingWorld, SoundscapeRecipe } from '../contracts';
import { clamp, pick, rr, semis } from './dsp';
import { EVENTS } from './events';
import { Fader, Kit, type Print, Scope, type ShotOptions } from './kit';
import { LAYERS, glassTone, hold, tine } from './layers';
import { between, moment, stretch } from './loop';
import { Key, hz } from './music';
import { Sfx } from './sfx';

const FADE_IN = 1.5;
const FADE_OUT = 0.8;
/** Layers with `during`: a gust takes a breath to rise, and drops at once. */
const GATE_IN = 0.15;
const GATE_OUT = 0.08;
const MAX_LAYERS = 8;

export type World = PlayingWorld;

export class Engine {
  readonly kit: Kit;
  readonly sfx: Sfx;
  private cosmosBus: Fader;
  private cosmosScope: Scope | null = null;
  private cosmosLevel = 0;
  private worlds = new Set<World>();
  /** Layers of an opening world still waiting for their tick. */
  private arriving: (() => void)[] = [];

  constructor(ctx: BaseAudioContext, made?: (key: string, buf: AudioBuffer) => void, stock?: Map<string, Print>) {
    this.kit = new Kit(ctx, stock, made);
    this.sfx = new Sfx(this.kit, this.kit.gain(1, this.kit.input));
    this.cosmosBus = new Fader(ctx, 0);
    this.cosmosBus.node.connect(this.kit.input);
    this.cosmosBus.node.connect(this.kit.gain(0.7, this.kit.hall));
  }

  /** Call every ~100 ms (or between offline render quanta). */
  tick(): void {
    // A world that is opening comes before buffers that may never be needed.
    const next = this.arriving.shift();
    if (next) next();
    else this.kit.idle();
    this.kit.pump();
    this.sfx.rest();
    if (this.cosmosScope && !this.heardCosmos && this.cosmosBus.value(this.kit.now) === 0) {
      this.cosmosScope.stop(this.kit.now);
      this.cosmosScope = null;
    }
  }

  // ------------------------------------------------------------ the starry room

  /** The room goes quiet while we are inside a card. */
  private get heardCosmos(): number {
    return this.worlds.size ? 0 : this.cosmosLevel;
  }
  cosmos(level: number): void {
    this.cosmosLevel = clamp(Number.isFinite(level) ? level : 0);
    this.settleCosmos();
  }
  private settleCosmos(): void {
    const v = this.heardCosmos;
    if (v && !this.cosmosScope) this.cosmosScope = this.startCosmos();
    this.cosmosBus.to(v, v > this.cosmosBus.value(this.kit.now) ? 2.2 : 1.1);
  }
  private startCosmos(): Scope {
    const { kit } = this;
    const s = new Scope(kit, kit.now);
    s.out.gain.value = 0.36;
    s.out.connect(this.cosmosBus.node);
    const key = new Key('D3', 'lydian');
    // The hush under a dome.
    const hush = s.gain(0.3);
    s.wander(hush.gain, 0.18, 0.36, 0.08);
    const air = s.filter('lowpass', 420, 0.6, hush);
    s.wander(air.frequency, 260, 640, 0.07);
    s.noise('pink', air);
    // A machine turning the sky, very slowly.
    const lp = s.filter('lowpass', 320, 0.9);
    s.wander(lp.frequency, 200, 560, 0.06);
    const wave = kit.wave('cosmos', () => [0.7, 0.42, 0.22, 0.2, 0.07, 0.1, 0.03, 0.04]);
    for (const [m, a, d] of [[38, 0.16, 1.9], [45, 0.09, 1.3], [50, 0.08, 0.8]] as const) {
      const g = s.gain(a, lp);
      s.wander(g.gain, a * 0.35, a, 0.09);
      s.osc(wave, hz(m), g, -d);
      s.osc(wave, hz(m), g, d);
    }
    // Stars: long glass tones, and once in a while a small clear ping.
    const lanes = s.lanes(5, 0.95);
    s.every(0.4, (t) => {
      const m = 74 + key.sweet(Math.floor(Math.random() * 10));
      const { buf, rate } = glassTone(kit, m);
      s.shot(buf, t, { gain: rr(0.1, 0.24) * semis((84 - m) * 0.45), rate, out: pick(lanes) });
      if (Math.random() < 0.3) s.shot(buf, t + rr(0.4, 0.9), { gain: 0.05, rate: rate * 1.5, out: pick(lanes) });
      return rr(1.6, 5);
    });
    s.every(3, (t) => {
      s.shot(tine(kit, 86 + key.sweet(Math.floor(Math.random() * 6))), t, { gain: rr(0.04, 0.09), out: pick(lanes) });
      return rr(4, 11);
    });
    s.every(1, (t) => {
      hold(s, { wave, f: hz(62 + pick(key.colours()) - 12), t, attack: 3.5, hold: 2, release: 4.5, amp: 0.045, voices: 2, spread: 8, to: pick(lanes) });
      return rr(5, 9);
    });
    return s;
  }

  // ------------------------------------------------------------ card worlds

  /** `recipe.root` sets the pitch class only; each layer sings it in its own register. */
  enterWorld(recipe: SoundscapeRecipe): World {
    const { kit } = this;
    const ctx = kit.ctx;
    const t0 = kit.now + 0.03;
    const space = clamp(recipe.space ?? 0.35);
    const key = new Key(recipe.root, recipe.scale);
    this.sfx.key = key;
    const layers = recipe.layers.filter((l) => l.type in LAYERS && l.gain > 0).slice(0, MAX_LAYERS);

    // Everything passes one filter that opens as we arrive and closes behind us.
    const fade = new Fader(ctx, 0);
    const wetFade = new Fader(ctx, 0);
    const veil = kit.filter('lowpass', 420, 0.7, fade.node);
    fade.node.connect(kit.input);
    wetFade.node.connect(kit.hall);
    veil.frequency.setValueAtTime(420, t0);
    veil.frequency.exponentialRampToValueAtTime(Math.min(19000, kit.sr * 0.45), t0 + 2);

    // Recipes vary in how much they pile up; bring them to a common loudness, mostly.
    // What counts is the fullest moment of the loop: two gusts that never blow together are not twice the wind.
    const windows = layers.map((l) => l.during?.filter(([a, b]) => a !== b).map(stretch));
    const openAt = (i: number, phase: number): boolean => windows[i]?.some(([a, b]) => between(phase, a, b)) ?? true;
    const powerAt = (phase: number): number => Math.sqrt(layers.reduce((sum, l, i) => sum + (openAt(i, phase) ? clamp(l.gain) ** 2 : 0), 0));
    const power = Math.max(...[0, ...windows.flatMap((w) => w ?? []).map(([a]) => a)].map(powerAt)) || 1;
    const norm = clamp((0.8 / power) ** 0.8, 0.45, 2.4);
    const send = (amount: number): number => amount * (0.06 + 1.05 * space ** 1.3);

    const scopes: Scope[] = [];
    let stopped = false;
    // A layer with `during` stands behind a gate, which `cue` opens and shuts with the picture.
    const gates = layers.map((l) => (l.during ? { fader: new Fader(ctx, 0), open: false } : null));
    const start = (l: SoundscapeRecipe['layers'][number], i: number, when: number): void => {
      const def = LAYERS[l.type];
      const s = new Scope(kit, when);
      const g = kit.gain(0);
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(def.trim * clamp(l.gain) * norm, when + 0.6);
      const gate = gates[i]?.fader.node;
      (gate ? s.out.connect(gate) : s.out).connect(g);
      g.connect(kit.gain(1 - 0.3 * space * def.wet, veil));
      g.connect(kit.gain(send(def.wet), wetFade.node));
      this.make(s, l, key);
      scopes.push(s);
    };
    // One layer a tick: each may have buffers to print, and the fade-in hides who came first.
    layers.forEach((l, i) => {
      if (i === 0) start(l, i, t0);
      else this.arriving.push(() => void (stopped || start(l, i, kit.now + 0.03)));
    });

    const sky = new Scope(kit, t0);
    const cues: { at: number; play: () => void }[] = [];
    let phase = NaN;
    for (const e of recipe.events ?? []) {
      const def = EVENTS[e.type];
      if (!def || !(e.gain > 0)) continue;
      this.rehearse(e.type, key);
      // Far things are quieter, duller and more in the room than in front of you.
      const sound = (t: number, far: number, wide: number, exact = false): void => {
        const lp = kit.filter('lowpass', 1900 + 15000 * (1 - far) ** 1.6, 0.6);
        const place = kit.pan(rr(-wide, wide));
        // Beds are levelled to one another, so events are lifted to stay in front of them.
        const g = kit.gain(def.trim * 1.55 * clamp(e.gain) ** 0.7 * (1 - 0.5 * far));
        lp.connect(g).connect(place);
        place.connect(kit.gain(1 - 0.35 * far, veil));
        place.connect(kit.gain(send(def.wet) * (0.7 + 0.7 * far), wetFade.node));
        def.play({ kit, key, t, exact, pace: e.pace, play: (buf, delay = 0, o: ShotOptions = {}) => sky.shot(buf, t + delay, { ...o, out: lp }) });
      };
      for (const at of typeof e.at === 'number' ? [e.at] : (e.at ?? [])) cues.push({ at: moment(at), play: () => sound(kit.now + 0.005, rr(0.06, 0.16), 0.12, true) });
      if (e.every === undefined) continue;
      const every = Math.max(1.5, e.every);
      sky.every(1.2 + every * rr(0.1, 0.7), (t) => {
        sound(t, Math.random() ** 0.8, 0.75);
        return every * rr(0.55, 1.45);
      });
    }
    scopes.push(sky);

    fade.to(1, FADE_IN);
    wetFade.to(1, FADE_IN);

    const world: World = {
      cue: (now) => {
        const was = phase;
        phase = now;
        if (stopped) return;
        // Where the picture is, not how it got there: right on the first frame, after a jump, and over the end of the loop.
        gates.forEach((g, i) => {
          if (!g || g.open === openAt(i, now)) return;
          g.open = !g.open;
          g.fader.to(g.open ? 1 : 0, g.open ? GATE_IN : GATE_OUT);
        });
        // No events on the first frame, nor after a jump: a tab that slept must not catch up on all it missed.
        if ((now - was + 1) % 1 < 0.25) for (const c of cues) if (between(c.at, was, now)) c.play();
      },
      stop: () => {
        if (stopped) return;
        stopped = true;
        const t = kit.now;
        fade.to(0, FADE_OUT);
        wetFade.to(0, FADE_OUT * 0.8);
        veil.frequency.cancelScheduledValues(t);
        veil.frequency.setTargetAtTime(480, t, 0.22);
        scopes.forEach((s) => s.stop(t + FADE_OUT + 0.05));
        setTimeout(() => {
          fade.node.disconnect();
          wetFade.node.disconnect();
        }, 4000);
        this.worlds.delete(world);
        this.settleCosmos();
      },
    };
    this.worlds.add(world);
    this.settleCosmos();
    return world;
  }

  /** Prints the buffers a recipe will need, a piece at a time, so entering it costs nothing. */
  prepare(recipe: SoundscapeRecipe): void {
    const key = new Key(recipe.root, recipe.scale);
    for (const l of recipe.layers.slice(0, MAX_LAYERS)) {
      if (!(l.type in LAYERS)) continue;
      this.kit.prewarm(() => {
        const s = new Scope(this.kit, this.kit.now);
        this.make(s, l, key);
        s.stop(this.kit.now);
      });
    }
    for (const e of recipe.events ?? []) this.rehearse(e.type, key);
  }
  private make(s: Scope, l: SoundscapeRecipe['layers'][number], key: Key): void {
    const tone = clamp(l.tone ?? 0.5);
    LAYERS[l.type].make({ s, kit: this.kit, key, rate: clamp(l.rate ?? 1, 0.25, 4), tone, bright: 2 ** ((tone - 0.5) * 2) });
  }
  /** Runs an event with nobody listening, which prints whichever takes it picks. */
  private rehearse(type: EventType, key: Key): void {
    const def = EVENTS[type];
    if (!def) return;
    for (let i = 0; i < 3; i++) this.kit.prewarm(() => def.play({ kit: this.kit, key, t: 0, play: () => {} }));
  }

  stop(): void {
    for (const w of [...this.worlds]) w.stop();
    this.sfx.stopAll();
    this.cosmosBus.to(0, 0.05);
    this.cosmosScope?.stop(this.kit.now + 0.06);
    this.cosmosScope = null;
  }
}
