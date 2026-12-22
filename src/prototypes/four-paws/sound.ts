import { createAudio } from '../../lib/audio';
import type { Cue } from './game';

export function footSounds(signal: AbortSignal) {
  let ctx: AudioContext | undefined;
  let enabled = true;
  function unlock() {
    if (!enabled || !window.AudioContext) return;
    ctx ??= createAudio(signal);
    if (ctx.state === 'suspended') void ctx.resume();
  }
  function note(from: number, to: number, duration: number, gain: number, delay = 0, robot = false) {
    if (!enabled || !ctx) return;
    const osc = ctx.createOscillator(),
      volume = ctx.createGain();
    const now = ctx.currentTime + delay;
    osc.type = robot ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + duration);
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.linearRampToValueAtTime(gain, now + 0.008);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(volume).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
  return {
    unlock,
    toggle() {
      enabled = !enabled;
      if (enabled) {
        unlock();
        note(350, 480, 0.13, 0.05);
      }
      return enabled;
    },
    play(cue: Cue, i: number, robot: boolean) {
      const key = [294, 370, 440, 587][i] ?? 220;
      if (cue === 'lift') note(key * 0.7, key, 0.115, 0.041, 0, robot);
      if (cue === 'plant') {
        note(174, 50, 0.135, 0.105);
        note(key, key * 0.92, 0.1, 0.036, 0, robot);
      }
      if (cue === 'miss' || cue === 'blocked') note(220, 95, 0.28, 0.062, 0, robot);
      if (cue === 'biscuit') {
        note(494, 659, 0.17, 0.09, 0, robot);
        note(880, 988, 0.34, 0.078, 0.12, robot);
      }
      if (cue === 'slip') note(310, 49, 0.73, 0.082, 0, robot);
      if (cue === 'skid') {
        note(340, 55, 0.94, 0.081, 0, robot);
        for (const t of [0, 0.12, 0.29, 0.49]) note(74, 167, 0.113, 0.065, t);
      }
      if (cue === 'bump') {
        // The plank hits a rubber stop, then the spring squeaks.
        note(150, 49, 0.18, 0.1);
        note(480, 850, 0.095, 0.038, 0.035, true);
        note(850, 590, 0.105, 0.032, 0.12, true);
      }
      if (cue === 'finish')
        [294, 370, 440, 587, 880].forEach((f, n) => note(f, f, 0.55, 0.092, 0.11 * n, robot));
    },
  };
}
