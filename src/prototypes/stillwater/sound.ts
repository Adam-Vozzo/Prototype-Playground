import { block, galleries } from './world';
import type { Game } from './game';

const files = import.meta.glob<string>('./audio/*.mp3', { eager: true, import: 'default', query: '?url' });
// Level, minimum retrigger interval, pitch variation, maximum audible tail.
export const mix = {
  mote: [0.24, 0.065, 0, 0.16],
  shot: [0.27, 0.046, 0.065, 0.19],
  split: [0.29, 0.046, 0.05, 0.21],
  hit: [0.18, 0.045, 0.15, 0.19],
  kill: [0.27, 0.075, 0.11, 0.75],
  dash: [0.43, 0.15, 0.04, 0.65],
  refract: [0.44, 0.2, 0, 1.45],
  hurt: [0.47, 0.25, 0.035, 0.77],
  rise: [0.33, 0.38, 0, 1.65],
  breach: [0.55, 0.12, 0.04, 1.05],
  reward: [0.44, 0.15, 0, 1.25],
  repair: [0.42, 0.15, 0, 1.1],
  boss: [0.36, 1, 0, 2.3],
  won: [0.51, 1, 0, 2.5],
  lost: [0.51, 1, 0, 1.85],
  select: [0.24, 0.05, 0.03, 0.24],
  step: [0.09, 0.1, 0.12, 0.14],
  wood: [0.12, 0.1, 0.12, 0.15],
  water: [0.13, 0, 0, 0],
} as const;
export type Cue = keyof typeof mix;
const fallback: Record<Cue, number[]> = {
  mote: [990, 1485, 0.13],
  shot: [970, 110, 0.105],
  split: [1360, 290, 0.13],
  hit: [410, 95, 0.06],
  dash: [110, 830, 0.18],
  kill: [145, 29, 0.21],
  hurt: [205, 40, 0.32],
  reward: [440, 1320, 0.42],
  repair: [660, 990, 0.35],
  refract: [620, 2480, 0.62],
  rise: [55, 240, 1.55],
  breach: [230, 32, 0.36],
  boss: [124, 41, 1.5],
  won: [392, 1568, 1.2],
  lost: [294, 49, 1.1],
  select: [610, 500, 0.05],
  step: [230, 86, 0.032],
  wood: [155, 52, 0.05],
  water: [0, 0, 0],
};
type Channel = Cue | 'master' | 'effects';
const storageKey = 'stillwater.mix.v1';
export function audio() {
  const levels: Partial<Record<Channel, number>> = {};
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    for (const name of ['master', 'effects', ...Object.keys(mix)] as Channel[]) {
      const v = stored[name];
      if (Number.isFinite(v) && v >= 0 && v <= 1) levels[name] = v;
    }
  } catch {
    /* Private browsing may disable storage. */
  }
  const buses = new Map<Channel, GainNode>();
  const volume = (name: Channel) => levels[name] ?? 1;
  function setVolume(name: Channel, value: number) {
    levels[name] = value;
    const bus = buses.get(name);
    if (bus) bus.gain.setTargetAtTime(value, bus.context.currentTime, 0.012);
    try {
      localStorage.setItem(storageKey, JSON.stringify(levels));
    } catch {
      /* Keep session settings. */
    }
  }
  function bus(ac: AudioContext, name: Channel, target: AudioNode) {
    const node = ac.createGain();
    node.gain.value = volume(name);
    node.connect(target);
    buses.set(name, node);
    return node;
  }
  let ctx: AudioContext | undefined, output: DynamicsCompressorNode, bed: AudioBufferSourceNode | undefined;
  const buffers = new Map<Cue, AudioBuffer>(),
    last = new Map<Cue, number>();
  let beam: GainNode | undefined;
  let waterLevel: GainNode | undefined;
  let selecting = false;
  let stride = 0,
    prior = 0;
  function playOne(ac: AudioContext, event: Cue, preview = false) {
    const [level, gap, variation, limit] = mix[event],
      now = ac.currentTime;
    if (!preview && now - (last.get(event) ?? -10) < gap) return;
    last.set(event, now);
    const data = buffers.get(event);
    const gain = ac.createGain();
    gain.connect(buses.get(event)!);
    if (data) {
      const src = ac.createBufferSource();
      src.buffer = data;
      src.playbackRate.value = 1 + variation * (Math.random() * 2 - 1);
      src.connect(gain);
      gain.gain.value = level;
      if (event === 'water' && !preview) {
        bed = src;
        waterLevel = gain;
        // Join across the encoded padding with a short equal-power crossfade.
        src.loop = true;
        src.loopStart = 0.15;
        src.loopEnd = data.duration - 0.06;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(level, now + 0.6);
      } else {
        const offset = event === 'wood' ? 0.085 : 0.021;
        const end = now + Math.min(limit || 2, (data.duration - offset) / src.playbackRate.value);
        gain.gain.setValueAtTime(level, Math.max(now, end - 0.045));
        gain.gain.linearRampToValueAtTime(0, end);

        src.start(now, offset);
        src.stop(end);
        return;
      }
      src.start();
      return;
    }
    const [from, to, len] = fallback[event];
    if (!len) return;
    const osc = ac.createOscillator();
    osc.type = event === 'hurt' ? 'sawtooth' : event === 'reward' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + len);
    gain.gain.setValueAtTime(level * 0.17, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + len);
    osc.connect(gain);
    osc.start();
    osc.stop(now + len);
  }
  return {
    volume,
    setVolume,
    preview(name: Cue) {
      if (ctx) playOne(ctx, name, true);
    },
    enable() {
      if (typeof AudioContext === 'undefined') return;
      if (!ctx) {
        const ac = (ctx = new AudioContext({ latencyHint: 'interactive' }));
        output = ac.createDynamicsCompressor();
        output.threshold.value = -13;
        output.ratio.value = 5;
        output.attack.value = 0.003;
        output.release.value = 0.14;
        output.connect(bus(ac, 'master', ac.destination));
        const effects = bus(ac, 'effects', output);
        for (const cue of Object.keys(mix) as Cue[]) {
          bus(ac, cue, cue === 'water' ? output : effects);
          const path = files['./audio/' + cue + '.mp3'];
          if (!path) continue;
          void fetch(path)
            .then((r) => r.arrayBuffer())
            .then((b) => ac.decodeAudioData(b))
            .then((buffer) => {
              if (ac !== ctx) return;
              if (cue === 'water') {
                const count = Math.floor(0.1 * buffer.sampleRate);
                const tail = Math.floor((buffer.duration - 0.06) * buffer.sampleRate) - count;
                const head = Math.floor(0.15 * buffer.sampleRate) - count;
                for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
                  const samples = buffer.getChannelData(ch);
                  for (let j = 0; j < count; j++) {
                    const theta = (j / count) * Math.PI * 0.5;
                    samples[tail + j] =
                      samples[tail + j] * Math.cos(theta) + samples[head + j] * Math.sin(theta);
                  }
                }
              }
              buffers.set(cue, buffer);
            })
            .catch(() => console.warn('Stillwater audio unavailable', cue));
        }
      }
      void ctx.resume();
    },
    play(game: Game) {
      const events = new Set(game.sounds.splice(0));
      if (events.delete('select')) selecting = true;
      if (!ctx || ctx.state !== 'running') return;
      if (selecting && buffers.has('select')) {
        events.add('select');
        selecting = false;
      }
      const active = game.state === 'play';
      if (active && game.beams.length) {
        if (!beam) {
          beam = ctx.createGain();
          beam.gain.value = 0;
          beam.connect(buses.get('shot')!);
          for (const hz of [134, 269, 405]) {
            const source = ctx.createOscillator();
            source.type = 'triangle';
            source.frequency.value = hz;
            source.connect(beam);
            source.start();
          }
        }
        beam.gain.setTargetAtTime(game.splitting ? 0.031 : 0.022, ctx.currentTime, 0.035);
      } else if (beam && beam.gain.value > 0.0001) beam.gain.setTargetAtTime(0, ctx.currentTime, 0.028);
      if (active && !bed && buffers.has('water')) playOne(ctx, 'water');
      if (!active && bed) {
        const tail = game.state === 'collapsing' ? 1.4 : 0.12;
        const now = ctx.currentTime;
        const level = waterLevel!.gain;
        const start = level.value;
        level.cancelScheduledValues(now);
        level.setValueAtTime(start, now);
        level.linearRampToValueAtTime(0, now + tail);
        bed.stop(now + tail);
        waterLevel = undefined;
        bed = undefined;
      }
      const elapsed = Math.max(0, Math.min(0.05, game.time - prior));
      prior = game.time;
      if (active && game.dashPulse < 0.42) {
        stride += elapsed * Math.hypot(game.v.x, game.v.y);
        if (stride > 32) {
          stride %= 32;
          events.add(
            galleries(game.bot, game.h, game.seed).some((w) => block(game.bot, w, 1)) ? 'wood' : 'step',
          );
        }
      }
      for (const event of events) playOne(ctx, event);
    },
    dispose() {
      void ctx?.close();
      ctx = undefined;
      buffers.clear();
    },
  };
}
