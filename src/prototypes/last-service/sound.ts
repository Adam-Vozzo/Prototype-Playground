import { createAudio, noiseBuffer } from '../../lib/audio';
import { hapticTick } from '../../lib/haptics';

export function createSound(signal: AbortSignal) {
  const ctx = createAudio(signal),
    staticNoise = noiseBuffer(ctx, 6),
    bus = ctx.createGain();
  bus.connect(ctx.destination);
  function wash(f: number, type: BiquadFilterType, vol: number) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      g = ctx.createGain();
    source.buffer = staticNoise;
    source.loop = true;
    source.start(0, Math.random() * 3);
    source.connect(filter).connect(g).connect(bus);
    filter.type = type;
    filter.frequency.value = f;
    g.gain.value = vol;
    return g.gain;
  }
  const rain = wash(2100, 'bandpass', 0.085),
    wind = wash(170, 'lowpass', 0.36),
    hum = wash(65, 'bandpass', 0.24);
  function hit(start: number, end: number, len: number, vol: number, noise = false, delay = 0) {
    const t = ctx.currentTime + delay,
      a = ctx.createGain(),
      r = 0.93 + Math.random() * 0.14;
    a.connect(bus);
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(vol * r, t + 0.005);
    a.gain.exponentialRampToValueAtTime(0.00001, t + len);
    let q: AudioParam;
    if (noise) {
      const src = ctx.createBufferSource(),
        b = ctx.createBiquadFilter();
      src.buffer = staticNoise;
      b.type = 'bandpass';
      q = b.frequency;
      src.connect(b).connect(a);
      src.start(t, Math.random());
      src.stop(t + len);
    } else {
      const src = ctx.createOscillator();
      src.type = 'triangle';
      src.connect(a);
      q = src.frequency;
      src.start(t);
      src.stop(t + len);
    }
    q.setValueAtTime(start * r, t);
    q.exponentialRampToValueAtTime(end * r, t + len);
  }
  let thunder = 7,
    step = 0,
    beep = 0;
  return {
    departure() {
      hit(1150, 1060, 0.7, 0.09);
      hit(1050, 970, 0.7, 0.09, false, 0.8);
      hit(3400, 330, 1.32, 0.41, true, 1.3);
      hit(115, 36, 0.42, 0.22, false, 2.54);
      hit(47, 180, 6, 0.23, false, 3);
      hit(190, 710, 7, 0.56, true, 3);
      for (let i = 0; i < 14; i++) hit(480, 62, 0.26, 0.25, true, 3 + Math.sqrt(i) * 1.55);
    },
    enable(on: boolean) {
      bus.gain.setTargetAtTime(+on, ctx.currentTime, 0.012);
      if (on) void ctx.resume();
    },
    update(dt: number, inside: boolean, speed: number, signalStrength: number) {
      const t = ctx.currentTime;
      rain.setTargetAtTime(inside ? 0.015 : 0.09, t, 0.22);
      wind.setTargetAtTime(inside ? 0.06 : 0.45, t, 0.32);
      hum.setTargetAtTime(inside ? 0.54 : 0.12, t, 0.22);
      if ((thunder -= dt) < 0) {
        hit(185, 34, 3, inside ? 0.25 : 1.3, true);
        hit(92, 45, 1.9, 0.14, false, 0.2);
        thunder = 11 + Math.random() * 18;
      }
      step += speed * dt;
      if (step > 1.62) {
        step = 0;
        hit(126, 47, 0.16, 0.12);
        hit(inside ? 690 : 1900, 240, 0.24, 0.19, true);
        hit(3150, 1000, 0.13, 0.07, true, 0.055);
      }
      if (signalStrength > 0 && (beep -= dt) < 0) {
        beep = 1.25 - signalStrength;
        hit(780, 700 + signalStrength * 620, 0.12, 0.042);
      }
    },
    cue(
      name:
        | 'radio'
        | 'scan'
        | 'lock'
        | 'hurt'
        | 'weapon'
        | 'enemy'
        | 'charge'
        | 'chip'
        | 'door'
        | 'death',
    ) {
      switch (name) {
        case 'radio':
          hit(2800, 800, 0.22, 0.16, true);
          hit(1240, 1100, 0.09, 0.07, false, 0.1);
          break;
        case 'scan':
          hit(140, 1650, 0.4, 0.05);
          hit(4000, 240, 0.19, 0.15, true);
          break;
        case 'charge':
          hit(100, 760, 0.84, 0.06);
          hit(460, 5100, 0.76, 0.13, true);
          break;
        case 'lock':
          hit(1590, 1460, 0.16, 0.09);
          hit(1590, 1450, 0.14, 0.09, false, 0.11);
          break;
        case 'hurt':
          hit(410, 30, 0.51, 0.4);
          hit(2600, 116, 0.45, 0.43, true);
          hapticTick();
          break;
        case 'weapon':
        case 'enemy': {
          const k = name === 'weapon' ? 1 : 0.52;
          hit(330, 35, 0.31, 0.47 * k);
          hit(4900, 180, 0.33, 0.81 * k, true);
          hit(720, 140, 0.62, 0.45 * k, true, 0.033);
          hit(1550, 430, 0.8, 0.16 * k, true, 0.18);
          hit(3740, 1640, 0.11, 0.18 * k, true, 0.26);
          if (k === 1) hapticTick();
          break;
        }
        case 'chip':
          hit(1700, 620, 0.14, 0.2, true);
          hit(350, 1400, 0.32, 0.12);
          hapticTick();
          break;
        case 'door':
          hit(580, 140, 0.48, 0.23, true);
          hit(125, 75, 0.26, 0.15);
          break;
        case 'death':
          hit(96, 24, 2.7, 0.32);
          hit(1500, 74, 2.4, 0.53, true);
          break;
      }
    },
  };
}
