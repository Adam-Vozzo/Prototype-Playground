import { createAudio, noiseBuffer } from '../../lib/audio';

/** Small synthesised sounds. Nothing plays until `wake()` is called from a tap. */
export class Sound {
  on: boolean;
  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private out: GainNode | null = null;
  private bed: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private readonly signal: AbortSignal;

  constructor(signal: AbortSignal, on: boolean) {
    this.signal = signal;
    this.on = on;
  }

  wake() {
    if (!this.on || this.signal.aborted) return;
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = createAudio(this.signal));
    this.noise = noiseBuffer(ctx, 2);
    this.out = ctx.createGain();
    this.out.gain.value = 0.7;
    this.out.connect(ctx.destination);
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = 500;
    filter.Q.value = 0.6;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.out);
    source.start();
    this.bed = { gain, filter };
  }

  toggle(on: boolean) {
    this.on = on;
    if (on) this.wake();
    if (this.out && this.ctx) this.out.gain.setTargetAtTime(on ? 0.7 : 0, this.ctx.currentTime, 0.03);
  }

  /** Continuous rush: water past the blade and the banks. Levels are 0 … 1. */
  rush(level: number, pitch: number) {
    if (!this.bed || !this.ctx) return;
    this.bed.gain.gain.setTargetAtTime(level * 0.32, this.ctx.currentTime, 0.05);
    this.bed.filter.frequency.setTargetAtTime(260 + pitch * 1500, this.ctx.currentTime, 0.05);
  }

  private burst(freq: number, length: number, volume: number, q = 1) {
    const { ctx, noise, out } = this;
    if (!ctx || !noise || !out || !this.on) return;
    const t = ctx.currentTime, source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(freq * 0.45, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + length);
    source.connect(filter).connect(gain).connect(out);
    source.start(t, Math.random(), length);
  }

  private tone(from: number, to: number, length: number, volume: number, type: OscillatorType = 'sine', wait = 0) {
    const { ctx, out } = this;
    if (!ctx || !out || !this.on) return;
    const t = ctx.currentTime + wait, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + length);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  dip() { this.burst(1500, 0.13, 0.3, 1.4); }
  clack() { this.tone(420, 240, 0.06, 0.16, 'triangle'); this.burst(2400, 0.04, 0.2); }
  thud(hard: number) { this.tone(130, 58, 0.16, Math.min(0.5, 0.1 + hard * 0.07)); this.burst(500, 0.08, Math.min(0.3, hard * 0.05)); }
  spring(hard: number) { this.tone(190 + hard * 60, 330 + hard * 160, 0.12, Math.min(0.12, 0.03 + hard * 0.03), 'triangle'); }
  found() { [523, 659, 784].forEach((f, i) => this.tone(f, f * 1.003, 0.7, 0.16, 'sine', i * 0.09)); }
}
