import type { Hit } from './physics';

// Start/end pitch, decay in seconds, vibration in milliseconds.
const profiles: Record<string, [number, number, number, number]> = {
  soft: [145, 68, 0.11, 7],
  water: [420, 940, 0.085, 5],
  slime: [230, 57, 0.19, 10],
  lava: [96, 40, 0.26, 14],
  rock: [185, 43, 0.075, 20],
  mercury: [240, 105, .18, 12],
  prism: [1140, 890, .32, 9],
  opal: [730, 515, .22, 7],
  honey: [155, 45, .24, 11],
  snow: [95, 55, .09, 6],
  moss: [137, 86, .16, 5],
  plasma: [630, 85, .16, 14],
  galaxy: [84, 185, .38, 8],
  aurora: [345, 590, .31, 6],
  kintsugi: [1260, 1100, .21, 12],
};

export function impactFeedback(options: { sound: boolean; haptics: boolean }, root: HTMLElement, signal: AbortSignal) {
  let audio: AudioContext | undefined;
  let last = -Infinity;
  if (window.AudioContext) {
    const unlock = () => {
      if (!options.sound) return;
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume().catch(() => {});
    };
    root.addEventListener('pointerdown', unlock, { signal });
    root.addEventListener('change', unlock, { signal });
    signal.addEventListener('abort', () => void audio?.close(), { once: true });
  }
  return (skin: string, hits: Hit[], time: number, calm: boolean) => {
    if (!hits.length || time - last < 0.1 || (!audio && !options.haptics)) return;
    let speed = 0;
    for (const hit of hits) speed = Math.max(speed, hit.speed);
    if (speed < 1.2) return;
    last = time;
    const strength = Math.min(1, speed / 6);
    const [start, end, decay, pulse] = profiles[skin] ?? profiles.soft;
    if (options.haptics && !calm && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(Math.round(pulse * strength));
    if (!options.sound || audio?.state !== 'running') return;
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = skin === 'rock' || skin === 'lava' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + decay * 0.7);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.09 * strength, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + decay);
  };
}
