import { tobiCrank } from './tobi.ts';

// The two channels are stems. A shared play head keeps the inlet valves and
// exhaust strokes locked together even during a very fast downshift.
export const referenceRpm = 3000;
const rate = 48000;
const cycle = rate * 120 / referenceRpm;
const tau = Math.PI * 2;

function crank(ctx: BaseAudioContext, mid=false) {
  const length = cycle * 48;
  const buffer = ctx.createBuffer(2, length, rate);
  const pipe = buffer.getChannelData(0);
  const inlet = buffer.getChannelData(1);
  const pulses = new Float32Array(960);
  const valves = new Float32Array(pulses.length);
  const runner = new Float32Array(pulses.length);
  const decay = new Float32Array(pulses.length);

  // Rapid pressure rise, expansion and a negative reflection from the
  // collector. The inlet has a much harder edge and a shorter ring.
  const port=mid?182:235, chamber=mid?408:465;
  const inletPitch=mid?1.31:1;
  for (let i = 0; i < pulses.length; i++) {
    const t = i / rate;
    const pressure = (1 - Math.exp(-11500 * t)) * Math.exp(-600 * t) * (1 - 620 * t);
    pulses[i] = pressure + .15 * Math.sin(tau * port * t) * Math.exp(-320 * t)
      + .075 * Math.sin(tau * chamber * t) * Math.exp(-490 * t);
    valves[i] = (.32 * Math.sin(tau * inletPitch * 359 * t) + .18 * Math.sin(tau * inletPitch * 730 * t)
      + .12 * Math.sin(tau * 1490 * t)) * Math.exp(-480 * t);
    runner[i] = Math.sin(tau * 79 * t) * Math.exp(-190 * t)
      + .33 * Math.sin(tau * 54 * t) * Math.exp(-145 * t);
    decay[i] = (1 - i / pulses.length) ** 4;
  }

  // Two slightly unequal three-cylinder collectors. Each fires every 240
  // crank degrees. Irregular combustion and runner lengths break up the buzz.
  // The short, separate pipes on the mid-engine car do not sum the same
  // comb of reflections as the long, single underfloor exhaust on the coupe.
  const timing = mid ? [0, 9, -4, 8, -6, 12] : [0, 32, 16, 45, -22, 4];
  const charge = mid ? [1.13,.74,.99,.84,1,.71] : [1, .66, .88, .73, 1.12, .63];
  const collector = mid ? [1.25,.32,.93,.36,1.25,.28] : [1.05, .04, .64, .42, 1.19, .14];
  for (let j = 0; j < 6 * length / cycle; j++) {
    const cyl = j % 6;
    const start = Math.round(j * cycle / 6 + timing[cyl] + (mid ? 16 : 27) * (Math.random() - .5)) + length;
    const power = charge[cyl] * (mid ? .81 + Math.random()*.38 : .64 + Math.random() * .72);
    let turbulence = 0;
    let pressure = 0;
    for (let i = 0; i < pulses.length; i++) {
      const k = start + i;
      turbulence += .53 * (Math.random() - .5 - turbulence);
      pressure += .08 * (turbulence - pressure);
      const gas = (turbulence + pressure * 1.85) * decay[i];
      pipe[k % length] += power * (pulses[i] + .66 * gas + .56 * runner[i] * collector[cyl]);
      pipe[(k + (mid ? (cyl%2 ? 47 : 51) : 88)) % length] -= (mid ? .23 : .27) * power * pulses[i];
      inlet[(k + 191) % length] += power * (valves[i] + 1.08 * gas);
    }
  }
  // The pipe compresses the sharp pressure peaks more than the low rumble.
  for (let i = 0; i < length; i++) {
    const x = pipe[i];
    pipe[i] = 1.45 * x / Math.sqrt(1 + 3.7 * x * x);
  }
  return buffer;
}

function road(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(2, 73728, 24000);
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function tunnel(ctx: BaseAudioContext) {
  const hz = ctx.sampleRate;
  const impulse = ctx.createBuffer(2, Math.ceil(.85 * hz), hz);
  for (let channel = 0; channel < 2; channel++) {
    const out = impulse.getChannelData(channel);
    // Scattered concrete reflections build up just behind the first slap.
    let diffuse = 0;
    const amplitude = .018 * Math.sqrt(rate / hz);
    for (let i = Math.floor(.027 * hz); i < out.length; i++) {
      const t = i / hz;
      diffuse += (.56 - t * .5) * (Math.random() * 2 - 1 - diffuse);
      out[i] = amplitude * diffuse * Math.exp(-5.8 * t);
    }
    out[Math.round((channel ? .041 : .029) * hz)] += .62;
    out[Math.round((channel ? .077 : .093) * hz)] -= .39;
    out[Math.round((channel ? .152 : .133) * hz)] += .22;
  }
  return impulse;
}

export type MotorModel = boolean | 'tobi';
type Bank = {
  crank: AudioBuffer;
  mid?: AudioBuffer;
  tobi?: AudioBuffer;
  noise: AudioBuffer;
  tunnel: AudioBuffer;
};
const cache = new WeakMap<BaseAudioContext, Bank>();

export function buffers(ctx: BaseAudioContext, model: MotorModel = false) {
  let bank = cache.get(ctx);
  if (!bank) {
    bank = { crank: crank(ctx), noise: road(ctx), tunnel: tunnel(ctx) };
    cache.set(ctx, bank);
  }
  if (model === 'tobi') {
    bank.tobi ??= tobiCrank(ctx, rate, cycle);
    return { ...bank, crank: bank.tobi };
  }
  if (model) {
    bank.mid ??= crank(ctx, true);
    return { ...bank, crank: bank.mid };
  }
  return bank;
}
