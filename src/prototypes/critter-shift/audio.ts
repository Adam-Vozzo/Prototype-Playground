import track from './moonrise.mp3';
import type { Journal } from './journal';

export function audioFor(journal: Journal, signal: AbortSignal) {
  const player = new Audio();
  player.preload = 'none';
  player.loop = true;
  player.volume = 0.22;
  let context: AudioContext | undefined;
  let interacted = false;

  function sync() {
    if (journal.music && interacted && !document.hidden) {
      if (!player.src) player.src = track;
      if (player.paused) void player.play().catch(() => { /* Retry on the next gesture. */ });
    } else player.pause();
  }
  function unlock() {
    interacted = true;
    if (journal.effects && window.AudioContext) {
      context ??= new AudioContext();
      if (context.state === 'suspended') void context.resume();
    }
    sync();
  }

  // Short pitch envelopes give a soft wooden tick and a rising bubble pop.
  function pop(hz: number, to: number, seconds: number, volume: number, delay = 0) {
    if (!journal.effects || !context) return;
    const osc = context.createOscillator();
    const env = context.createGain();
    const start = context.currentTime + delay;
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + seconds * 0.55);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(volume, start + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(env).connect(context.destination);
    osc.start(start);
    osc.stop(start + seconds);
  }

  document.addEventListener('visibilitychange', sync, { signal });
  signal.addEventListener('abort', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    void context?.close();
  }, { once: true });
  return {
    unlock,
    click() { pop(480, 240, 0.09, 0.075); },
    makeRoom() {
      pop(470, 155, .26, .06);
      pop(320, 80, .37, .05, .12);
    },
    clearZone() {
      // Two rising bursts coincide with the medal and its shower of stars.
      pop(275, 1140, .35, .065, .17);
      pop(520, 1730, .44, .06, .44);
      pop(1830, 2350, .27, .027, .61);
    },
    slide(count: number, discovery: boolean, value = 4) {
      pop(165, 65, 0.12, 0.075);
      const pitch = count ? 310 + 28 * Math.log2(value) : 0;
      for (let i = 0; i < count; i++) pop(pitch + i * 85, pitch * 1.85 + i * 95, 0.15, 0.09, 0.06 + i * 0.042);
      if (discovery) pop(480, 1520, 0.38, 0.065, 0.22);
    },
  };
}
