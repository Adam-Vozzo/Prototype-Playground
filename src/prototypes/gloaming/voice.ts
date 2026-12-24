import type { Resident } from '../characters/landing';
import reed from './reed.wav?url';
import { random } from './paint';

// Sunvale Photo Walk's letter timing and formant approach, adapted to a
// sample-based voice. The voiced and airy components come from one dry reed
// recording. Each resident has a different vowel filter and articulation.
const rate = 16000,
  rootHz = 165;
const voices: Record<Resident, [number, number, number, number, number, number]> = {
  // pitch, tract scale, seconds per letter, overlap, variation, breath
  Vey: [281, 1.17, 0.053, 1.34, 2.9, 0.18],
  Marrow: [189, 0.95, 0.061, 1.06, 1.1, 0.05],
  Rook: [118, 0.78, 0.074, 1.42, 1.5, 0.24],
  Sable: [207, 0.98, 0.064, 1.53, 2.2, 0.38],
  Brine: [151, 0.85, 0.069, 1.21, 3.2, 0.11],
  Wick: [252, 1.09, 0.061, 1.19, 1.97, 0.22],
  Mirren: [330, 1.24, 0.047, 1.36, 3.35, 0.16],
};
type Beat = { time: number; end: number; index: number; shift: number; stress: number };
export type Line = ReturnType<typeof phrase>;

export function phrase(speaker: Resident, text: string) {
  const [, , step, overlap, variation] = voices[speaker];
  const rng = random([...text].reduce((k, ch) => (k * 31 + ch.charCodeAt(0)) >>> 0, 31));
  const beats: Beat[] = [];
  let t = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!/[a-z]/i.test(ch)) {
      if (!/['’\-]/.test(ch)) t += step * (/[.?!…]/.test(ch) ? 3.1 : /[,—]/.test(ch) ? 2.08 : 0.89);
      continue;
    }
    const start = i === 0 || text[i - 1] === ' ',
      close = !/[a-z]/i.test(text[i + 1] ?? '');
    const len = step * (close ? 1.15 : start ? 1.07 : 0.92);
    const shift = (rng() * 2 - 1) * variation + Math.sin(i * 0.74) * 0.9 - (0.95 * i) / text.length;
    beats.push({
      time: t,
      end: t + len * overlap,
      index: i,
      shift,
      stress: start ? 1 : close ? 0.89 : 0.68 + rng() * 0.18,
    });
    t += len;
  }
  const last = beats.slice(-5);
  last.forEach((b, i) => {
    b.shift += text.endsWith('?')
      ? (i + 1) * 0.91
      : text.endsWith('!')
        ? 1.78 - Math.abs(i - 2) * 0.75
        : -i * 0.37;
  });
  return { speaker, text, beats, duration: Math.max(2.43, t + 1.04, text.length * 0.058 + 0.77) };
}

export function articulation(line: Line, elapsed: number) {
  let count = 0,
    emphasis = 0;
  for (const b of line.beats) {
    if (b.time > elapsed) break;
    count = b.index + 1;
    const u = (elapsed - b.time) / (b.end - b.time);
    if (u < 1) emphasis = Math.max(emphasis, b.stress * Math.min(1, 8 * u, 2 - 2 * u));
  }
  if (count > 0 && count > (line.beats.at(-1)?.index ?? 0)) count = line.text.length;
  else while (count < line.text.length && !/[a-z]/i.test(line.text[count])) count++;
  return { count, emphasis };
}

// Three resonances shape the sampled buzz into a short consonant + vowel.
// For consonants use the unpitched difference between neighbouring cycles.
const vowels: Record<string, number[]> = {
  a: [780, 1210, 2480],
  e: [520, 1820, 2540],
  i: [324, 2190, 2930],
  o: [512, 870, 2470],
  u: [365, 925, 2250],
};
function resonance() {
  let y = 0,
    z = 0;
  let a = 0,
    b = 0,
    k = 0;
  return {
    set(hz: number, band: number) {
      const r = Math.exp((-Math.PI * band) / rate);
      a = 2 * r * Math.cos((2 * Math.PI * hz) / rate);
      b = -r * r;
      k = 1 - r;
    },
    run(x: number) {
      const v = k * x + a * y + b * z;
      z = y;
      y = v;
      return v;
    },
  };
}
export function instrument(source: Float32Array) {
  const cache = new Map<string, Float32Array>();
  function letter(name: Resident, c: string) {
    const id = name + c;
    const existing = cache.get(id);
    if (existing) return existing;
    const [hz, scale, , , , air] = voices[name];
    const vowel =
      c in vowels
        ? c
        : /[blpty]/.test(c)
          ? 'a'
          : /[gdnhx]/.test(c)
            ? 'e'
            : /[cjv]/.test(c)
              ? 'i'
              : /[mrw]/.test(c)
                ? 'o'
                : 'u';
    const nasal = /[mn]/.test(c),
      stop = /[kpgtdb]/.test(c),
      hiss = /[szhfxvcj]/.test(c);
    const onset = c === vowel ? 0 : nasal ? 0.026 : hiss ? 0.017 : stop ? 0.012 : 0.019;
    const dest = vowels[vowel],
      start = [nasal ? 262 : 355, /[bgpmwf]/.test(c) ? 890 : 1850, 2300];
    const filters = dest.map(resonance),
      samples = new Float32Array(rate * 0.21);
    let phase = c.charCodeAt(0) * 24,
      peak = 0.0001;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate,
        u = onset ? Math.min(1, t / onset) : 1;
      if (!(i % 16))
        filters.forEach((filter, j) =>
          filter.set(scale * (start[j] + (dest[j] - start[j]) * u), [132, 171, 220][j]),
        );
      const a = phase | 0;
      const buzz = source[a] + (source[a + 1] - source[a]) * (phase - a);
      phase += (hz / rootHz) * (1.054 - 0.083 * u + (name === 'Brine' ? Math.sin(93 * t) * 0.044 : 0));
      const n = i * 2 + c.charCodeAt(0) * 12;
      const noise = source[n] - source[n + 97];
      const sibilance = (1 - u) * (hiss ? 0.71 : stop ? 0.38 : 0.05);
      const input = buzz * (hiss || stop ? u : 0.86 + 0.14 * u) + noise * (sibilance + air);
      const tone = filters[0].run(input) + filters[1].run(input) * 0.67 + filters[2].run(input) * 0.43;
      const q = nasal ? 0.16 * (1 - u) : 0.034;
      const sound =
        (tone + buzz * q + noise * (air * 0.014 + sibilance * 0.055)) *
        (name === 'Marrow' ? 1 - (0.34 * t) / 0.21 : 1);
      samples[i] = sound;
      if (t < 0.095) peak = Math.max(peak, Math.abs(sound));
    }
    for (let i = 0; i < samples.length; i++) samples[i] /= peak;
    cache.set(id, samples);
    return samples;
  }
  return (line: Line) => {
    const out = new Float32Array(Math.ceil(line.duration * rate));
    for (const b of line.beats) {
      const sample = letter(line.speaker, line.text[b.index].toLowerCase());
      const step = 2 ** (b.shift / 12),
        size = Math.min((sample.length - 1) / step, (b.end - b.time) * rate);
      const onset = Math.round(rate * b.time);
      for (let i = 0; i < size; i++) {
        const j = Math.floor(i * step),
          w = i * step - j;
        const amp = Math.min(1, i / 86, (size - i) / 276) * b.stress * 0.36;
        out[onset + i] += amp * (sample[j] * (1 - w) + sample[j + 1] * w);
      }
    }
    return out;
  };
}

// Make one short buffer per utterance. Re-entering earshot or resuming
// picks up at the current letter instead of playing missed lines in a rush.
export function speech() {
  let ctx: AudioContext | undefined, render: ReturnType<typeof instrument> | undefined;
  let current: Line | undefined, source: AudioBufferSourceNode | undefined, level: GainNode | undefined;
  let pan: StereoPannerNode | undefined,
    began = 0,
    enabled = true,
    unavailable = false;
  function unlock() {
    if (!enabled || unavailable) return;
    try {
      if (!ctx) {
        const audio = (ctx = new AudioContext());
        fetch(reed)
          .then((r) => r.arrayBuffer())
          .then((data) => new OfflineAudioContext(1, 1, rate).decodeAudioData(data))
          .then((buffer) => {
            if (ctx === audio) render = instrument(buffer.getChannelData(0));
          })
          .catch(() => {
            unavailable = true;
          });
      }
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    } catch {
      unavailable = true;
    }
  }
  function stop() {
    if (source && level && ctx) {
      const t = ctx.currentTime;
      level.gain.setTargetAtTime(0, t, 0.009);
      source.stop(t + 0.047);
    }
    current = source = level = pan = undefined;
  }
  function sync(line: Line | undefined, seconds: number, position: number) {
    if (!line || !enabled || !render || !ctx || ctx.state !== 'running') {
      if (current) stop();
      return;
    }
    if (current !== line || Math.abs(ctx.currentTime - began - seconds) > 0.16) {
      stop();
      current = line;
      began = ctx.currentTime - seconds;
      const sound = render(line);
      if (seconds >= sound.length / rate) return;
      const buf = ctx.createBuffer(1, sound.length, rate);
      buf.copyToChannel(sound, 0);
      source = ctx.createBufferSource();
      source.buffer = buf;
      pan = ctx.createStereoPanner();
      level = ctx.createGain();
      level.gain.value = 0;
      level.gain.linearRampToValueAtTime(0.79, ctx.currentTime + 0.017);
      source.connect(level).connect(pan).connect(ctx.destination);
      source.start(0, seconds);
    }
    if (pan) pan.pan.setTargetAtTime(position * 0.51, ctx.currentTime, 0.05);
  }
  return {
    unlock,
    stop,
    sync,
    get enabled() {
      return enabled;
    },
    get failed() {
      return unavailable;
    },
    toggle() {
      enabled = !enabled;
      if (enabled) unlock();
      else stop();
    },
    dispose() {
      stop();
      if (ctx) void ctx.close();
      ctx = undefined;
    },
  };
}
