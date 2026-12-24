import * as T from 'three';
import type { Game, Sound, V3 } from '../game/types';
import { createAudio } from '../../../lib/audio';
import { makeDesk, recipes, type Desk } from './synth';
import { Score } from './music';

/** Continuous beds: filter centre, width, gain, and how it wavers. */
const beds: Record<string, { f: number; q: number; gain: number; type?: BiquadFilterType; waver: number; rate: number }> = {
  wind: { f: 420, q: 0.6, gain: 0.3, waver: 220, rate: 0.11 },
  rush: { f: 900, q: 0.7, gain: 0.5, waver: 80, rate: 0.7 }, // air past your ears
  fire: { f: 260, q: 0.5, gain: 0.35, waver: 140, rate: 5.3 },
  water: { f: 620, q: 0.5, gain: 0.22, waver: 260, rate: 0.37 },
  loom: { f: 74, q: 5, gain: 1.1, waver: 14, rate: 0.23 },
  beat: { f: 60, q: 0.7, gain: 1.6, type: 'lowpass', waver: 24, rate: 1.4 },
  slide: { f: 700, q: 0.8, gain: 0.3, waver: 120, rate: 3 },
};
interface Bed {
  gain: GainNode;
  pan: StereoPannerNode;
  level: number;
  want: number;
  at: V3 | null;
}
const HEAR = 42; // metres to silence

export function makeSound(game: Game): Sound {
  let ctx: AudioContext | null = null;
  let desk: Desk, dry: GainNode, wet: GainNode, tune: GainNode, master: GainNode, score: Score;
  const live = new Map<string, Bed>();
  const last = new Map<string, number>();
  let voices = 0,
    ambience = 'hub',
    dead = false;
  const right = new T.Vector3(),
    to = new T.Vector3();

  /** Browsers only allow sound after a tap or key. */
  function wake() {
    if (ctx || dead) return;
    ctx = createAudio(game.signal);
    desk = makeDesk(ctx);
    master = ctx.createGain();
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -16;
    squash.ratio.value = 5;
    squash.release.value = 0.2;
    master.connect(squash).connect(ctx.destination);
    dry = ctx.createGain();
    wet = ctx.createGain();
    tune = ctx.createGain();
    dry.connect(master);
    tune.connect(master);
    const room = ctx.createConvolver();
    room.buffer = hall(ctx, 3.2);
    wet.connect(room).connect(master);
    const send = ctx.createGain();
    send.gain.value = 0.35;
    tune.connect(send).connect(room);
    score = new Score(desk, tune);
    score.set(ambience);
    for (const n of Object.keys(beds)) live.set(n, bed(n));
    for (const [n, v] of pending) sound.layer(n, v);
  }
  const pending = new Map<string, number>();
  const kick = () => wake();
  for (const e of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(e, kick, { signal: game.signal, once: true });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume());
    },
    { signal: game.signal },
  );

  function bed(name: string): Bed {
    const b = beds[name],
      c = ctx!;
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      gain = c.createGain(),
      pan = c.createStereoPanner(),
      lfo = c.createOscillator(),
      depth = c.createGain();
    s.buffer = desk.noise;
    s.loop = true;
    f.type = b.type ?? 'bandpass';
    f.frequency.value = b.f;
    f.Q.value = b.q;
    lfo.frequency.value = b.rate;
    depth.gain.value = b.waver;
    lfo.connect(depth).connect(f.frequency);
    gain.gain.value = 0;
    s.connect(f).connect(gain).connect(pan).connect(dry);
    s.start();
    lfo.start();
    return { gain, pan, level: 0, want: 0, at: null };
  }
  /** Loudness and side of a point, heard from the camera. */
  function hear(at: V3) {
    to.copy(at).sub(game.camera.position);
    const d = to.length();
    right.setFromMatrixColumn(game.camera.matrixWorld, 0);
    return { d, gain: Math.max(0, 1 - d / HEAR) ** 1.6, pan: d > 0.5 ? (to.dot(right) / d) * 0.75 : 0 };
  }

  const sound: Sound = {
    muted: false,
    play(name, at, opts = {}) {
      const r = recipes[name];
      if (!r || !ctx || ctx.state !== 'running' || sound.muted) return;
      const now = ctx.currentTime;
      if (now - (last.get(name) ?? -1) < 0.035 || voices > 36) return;
      const h = at ? hear(at) : { d: 0, gain: 1, pan: 0 };
      if (h.gain < 0.01) return;
      last.set(name, now);
      const g = ctx.createGain(),
        p = ctx.createStereoPanner(),
        f = ctx.createBiquadFilter(),
        s = ctx.createGain();
      g.gain.value = (opts.gain ?? 1) * h.gain;
      p.pan.value = h.pan;
      // Distance takes the top off and leaves the echo.
      f.type = 'lowpass';
      f.frequency.value = 16000 * Math.exp(-h.d / 16) + 500;
      s.gain.value = 0.12 + 0.5 * Math.min(1, h.d / 26);
      g.connect(f).connect(p);
      p.connect(dry);
      p.connect(s).connect(wet);
      // Never the same sound twice in a row. Bells are tuned, so they only vary in how hard they are struck.
      const loose = /^(bell|ui|toll)/.test(name) ? 0 : 0.06;
      g.gain.value *= 0.88 + Math.random() * 0.24;
      const dur = r(desk, g, now + 0.002, (opts.pitch ?? 1) * (1 + (Math.random() - 0.5) * 2 * loose));
      voices++;
      setTimeout(
        () => {
          voices--;
          p.disconnect();
          s.disconnect();
        },
        (dur + 0.25) * 1000,
      );
    },
    layer(name, level, at) {
      if (!ctx) {
        pending.set(name, level);
        return;
      }
      const b = live.get(name);
      if (!b) return;
      b.want = level;
      b.at = at ?? null;
    },
    tension(v) {
      if (score) score.tension += (v - score.tension) * 0.06;
    },
    area(name) {
      ambience = name;
      if (score) score.set(name);
    },
    update(dt, g) {
      if (!ctx) return;
      const { sound: vol, music } = g.save.settings;
      const t = ctx.currentTime,
        on = sound.muted ? 0 : 1;
      master.gain.setTargetAtTime(on, t, 0.05);
      dry.gain.setTargetAtTime(vol, t, 0.05);
      wet.gain.setTargetAtTime(vol * 0.8, t, 0.05);
      const press = g.cycle.force;
      tune.gain.setTargetAtTime(music * (1 - press * 0.85), t, 0.2);
      score.update(press);
      const v = g.player.vel.length();
      sound.layer('rush', g.player.grounded ? 0 : Math.min(1, Math.max(0, v - 8) / 16));
      sound.layer('wind', ambience === 'hub' ? 0.35 : 0.6);
      sound.layer('loom', 0.3 + press * 0.4);
      sound.layer('beat', press);
      const k = 1 - Math.exp(-dt * 6);
      for (const [n, b] of live) {
        const h = b.at ? hear(b.at) : { gain: 1, pan: 0 };
        b.level += (b.want * h.gain - b.level) * k;
        b.gain.gain.setTargetAtTime(b.level * beds[n].gain, t, 0.05);
        b.pan.pan.setTargetAtTime(h.pan, t, 0.05);
      }
    },
    dispose() {
      dead = true;
      score?.stop();
    },
  };
  // What the world says through bells, wherever they are struck.
  game.bus.on('bell', ({ at, pitch }) => sound.play(pitch < 0.33 ? 'bell-low' : pitch < 0.67 ? 'bell-mid' : 'bell-high', at, { pitch: 2 ** (((pitch * 3) % 1) * 0.9) }));
  return sound;
}
/** Echo of a very large room: soft early slap, long dark tail. */
function hall(ctx: BaseAudioContext, seconds: number) {
  const n = Math.floor(ctx.sampleRate * seconds),
    b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      low += (Math.random() * 2 - 1 - low) * (0.5 - 0.42 * t);
      d[i] = low * (1 - t) ** 3.2 * (i < 900 ? i / 900 : 1) * 0.5;
    }
  }
  return b;
}
