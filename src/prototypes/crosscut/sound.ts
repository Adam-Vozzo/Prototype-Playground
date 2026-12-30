import { createAudio, noiseBuffer } from '../../lib/audio';
import { abilityClips } from './abilityClips';
import { crushRate, crushSamples } from './crush';
import type { Cue } from './fight';
import type { Tuning } from './tuning/tuning.js';
import { createPlaylist } from './playlist';

type Ability = keyof typeof abilityClips;

// Decode the short clips once on unlock, including a first-key Guard.
function abilityBuffer(ctx: AudioContext, encoded: string) {
  const binary = atob(encoded);
  const buffer = ctx.createBuffer(1, binary.length, 24000);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const sample = binary.charCodeAt(i) - 128;
    data[i] = Math.sign(sample) * (256 ** (Math.abs(sample) / 127) - 1) / 255;
  }
  return buffer;
}

// Keep the two warning sweeps, movement and contact separate from releases.
const bursts: Record<Exclude<Cue, Ability | 'fall'>, [number, number, number, number]> = {
  stop: [1400, 155, 0.07, 0.24],
  order: [875, 260, 0.06, 0.16],
  block: [3500, 850, 0.16, 0.42],
  evade: [2700, 490, 0.11, 0.26], lock: [1800, 5500, 0.2, 0.49],
  raise: [625, 1760, 0.10, 0.32],
  aim: [1100, 220, 0.15, 0.78], restore: [2600, 9200, 0.21, 0.115],
};
export function createCues(signal: AbortSignal, tuning: Tuning) {
  let ctx: AudioContext | undefined;
  let buffer: AudioBuffer;
  let master: GainNode, backing: GainNode, duck: GainNode;
  const playlist = createPlaylist(signal);
  const settings = tuning.values;
  const clips: Partial<Record<Cue, AudioBuffer>> = {};
  const playing = new Map<GainNode, { type: Cue; start: number }>();
  let last: Partial<Record<Cue, number>> = {};
  // Render while the court loads, before the first input unlocks Web Audio.
  const prepared = [17, 2026, 831, 491].map(crushSamples);
  const crushes: AudioBuffer[] = [];
  let nextCrush = 0;

  function levels(initial = false) {
    if (!ctx) return;
    const volume = settings['fx.enabled'] ? settings['fx.volume'] : 0;
    const mix = settings['music.volume'];
    if (initial) {
      master.gain.value = volume;
      backing.gain.value = mix;
    } else {
      master.gain.setTargetAtTime(volume, ctx.currentTime, 0.008);
      backing.gain.setTargetAtTime(mix, ctx.currentTime, 0.008);
    }
    if (volume && mix) playlist.connect(ctx, duck);
  }

  const unsubscribe = tuning.on(id => {
    if (id === 'fx.volume' || id === 'fx.enabled' || id === 'music.volume') levels();
  });
  signal.addEventListener('abort', unsubscribe, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  }, { signal });

  return {
    playlist,
    open() {
      if (!ctx && typeof AudioContext !== 'undefined') {
        ctx = createAudio(signal);
        master = ctx.createGain();
        backing = ctx.createGain();
        duck = ctx.createGain();
        duck.connect(backing).connect(master).connect(ctx.destination);
        buffer = noiseBuffer(ctx, 1);
        for (const name of Object.keys(abilityClips) as Ability[]) {
          clips[name] = abilityBuffer(ctx, abilityClips[name]);
        }
        for (const samples of prepared) {
          const sound = ctx.createBuffer(1, samples.length, crushRate);
          sound.copyToChannel(samples, 0);
          crushes.push(sound);
        }
        prepared.length = 0;
        levels(true);
      }
    },
    restart() {
      if (!ctx) return;
      // Don't let the last splash cover the next opening order.
      const t = ctx.currentTime;
      for (const voice of playing.keys()) {
        voice.gain.cancelScheduledValues(t);
        voice.gain.setTargetAtTime(0, t, 0.01);
      }
      playing.clear();
      duck.gain.cancelScheduledValues(t);
      duck.gain.setTargetAtTime(1, t, 0.04);
      last = {};
    },
    play(type: Cue) {
      if (!ctx || !settings['fx.volume'] || !settings['fx.enabled']) return;
      const t = ctx.currentTime;
      if (t - (last[type] ?? -1) < 0.04) return;
      last[type] = t;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.connect(master);
      // Let the decisive hit clear the music for a beat. A guard only
      // plays the regular impact, so it never gets this dip.
      const death = type === 'fall';
      if (death || type === 'aim' || type === 'lock' || type === 'raise') {
        duck.gain.cancelScheduledValues(t);
        duck.gain.setTargetAtTime(death ? 0.36 : 0.6, t, 0.006);
        duck.gain.setTargetAtTime(1, t + (death ? 0.38 : 0.16), death ? 0.13 : 0.075);
      }
      let clip = clips[type];
      if (death) {
        clip = crushes[nextCrush];
        nextCrush = (nextCrush + 1) % crushes.length;
        // Sword contact and fall arrive on the same tick. Keep the cutting
        // edge, but make room for the impact under any earlier spells or blocks.
        for (const [voice, active] of playing) {
          voice.gain.cancelScheduledValues(t);
          if (active.type === 'melee' && t - active.start < 0.04) {
            voice.gain.setTargetAtTime(0.16, t + 0.075, 0.035);
          } else {
            voice.gain.setTargetAtTime(0.24, t, 0.035);
          }
        }
      }
      if (clip) {
        // Leave room for an incoming lock at the exact instant of teleport.
        if (type === 'blink' && t - Math.max(last.lock ?? -1, last.aim ?? -1) < 0.08) {
          gain.gain.setValueAtTime(0.35, t);
          gain.gain.setValueAtTime(0.35, t + 0.045);
          gain.gain.linearRampToValueAtTime(1, t + 0.14);
        }
        source.buffer = clip;
        source.playbackRate.value = death ? 0.94 + Math.random() * 0.09 : 0.96 + Math.random() * 0.08;
        source.connect(gain);
        playing.set(gain, { type, start: t });
        source.onended = () => playing.delete(gain);
        source.start(t);
        return;
      }
      const [a, b, length, strength] = bursts[type as keyof typeof bursts];
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(a, t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(strength, t + 0.006);
      filter.frequency.exponentialRampToValueAtTime(b, t + length);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      source.connect(filter).connect(gain);
      source.start(t, Math.random() / 2, length);
    },
  };
}
