import { contacts, sequence } from './foley.ts';

const tau = Math.PI * 2;
const rate = 12000;

// An equal-power overlap carries the air across the seam. Shaft and mains
// orders have a whole number of cycles around the loop.
function air(ctx: BaseAudioContext, seed: number, seconds: number, low: number, high: number,
  resonance: number, width: number, orders: number[][] = []) {
  const random = sequence(seed);
  const length = Math.round(seconds * rate);
  const audio = ctx.createBuffer(1, length, rate);
  const out = audio.getChannelData(0);
  const overlap = 800;
  const a = 1 - Math.exp(-tau * low / rate), b = 1 - Math.exp(-tau * high / rate);
  const loss = Math.exp(-Math.PI * width / rate);
  const pole = 2 * loss * Math.cos(tau * resonance / rate);
  let bright = 0, dull = 0, last = 0, prev = 0;
  for (let i = 0; i < length + overlap; i++) {
    const noise = random() * 2 - 1;
    bright += b * (noise - bright);
    dull += a * (bright - dull);
    const resonant = pole * last - loss * loss * prev + (1 - loss) * noise;
    const sample = bright - dull + 1.57 * (resonant - prev);
    prev = last;
    last = resonant;
    if (i < length) out[i] = sample;
    else {
      const j = i - length, angle = .25 * tau * j / overlap;
      out[j] = out[j] * Math.sin(angle) + sample * Math.cos(angle);
    }
  }
  for (const [frequency, amplitude] of orders) {
    const angle = tau * Math.round(frequency * seconds) / length;
    const pole = 2 * Math.cos(angle);
    let a = 0, b = -amplitude * Math.sin(angle);
    for (let i = 0; i < length; i++) {
      const y = pole * a - b;
      b = a;
      a = y;
      out[i] += y;
    }
  }
  return balance(audio);
}

function balance(audio: AudioBuffer) {
  const out = audio.getChannelData(0);
  let power = 0;
  for (let i = 0; i < out.length; i++) power += out[i] * out[i];
  const gain = .15 * Math.sqrt(out.length / power);
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  return audio;
}

// Small waves slap the vertical quay in clumps. On the concrete, the rain
// has a much shorter envelope, with an occasional heavier drop off the roof.
function water(ctx: BaseAudioContext, rain: boolean) {
  const random = sequence(rain ? 5631 : 6638);
  const length = rain ? 52711 : 93713;
  const audio = ctx.createBuffer(1, length, rate);
  const out = audio.getChannelData(0);
  // Each little pocket of air rises in pitch as it collapses. Reuse the
  // individual drops, never the exact sequence on two sides of the door.
  const grains = Array.from({ length: 32 }, () => {
    const size = random();
    const grain = new Float32Array(Math.floor((rain ? 87 : 231) * (1 + 2 * size)));
    const angle = tau * (rain ? 2140 - 1430 * size : 1330 - 1190 * size) / rate;
    let front = 0, back = 0;
    for (let i = 0; i < grain.length; i++) {
      const u = i / grain.length;
      const env = Math.min(1, u * (rain ? 18 : 10)) * (1 - u) * (1 - u);
      front += (rain ? .71 : .34) * (random() * 2 - 1 - front);
      back += (rain ? .31 : .079) * (front - back);
      const bubble = Math.sin(angle * i * (1 + .19 * u));
      grain[i] = env * (front - back + (rain ? .083 : .257) * bubble);
    }
    return grain;
  });
  function scatter(start: number, level: number) {
    const grain = grains[Math.floor(random() * grains.length)];
    let j = Math.floor(start) % length;
    for (let i = 0; i < grain.length; i++) {
      out[j++] += level * grain[i];
      if (j === length) j = 0;
    }
  }
  for (let i = 0; i < (rain ? 2040 : 317); i++) scatter(random() * length, .22 + .54 * random() ** 2);
  if (!rain) for (let i = 0; i < 11; i++) {
    const start = random() * length;
    for (let n = 0; n < 57; n++) scatter(start + random() ** 1.36 * 4710, .18 + .63 * random());
    // Displaced water runs back down the wall below the individual splashes.
    let front = 0, back = 0;
    let j = Math.floor(start);
    const size = Math.floor(4600 + 3700 * random());
    for (let k = 0; k < size; k++) {
      const u = k / size;
      front += .197 * (random() * 2 - 1 - front);
      back += .041 * (front - back);
      out[j++] += 1.83 * Math.min(1, u * 8) * (1 - u) ** 2 * (front - back);
      if (j === length) j = 0;
    }
  }
  return balance(audio);
}

function reflections(ctx: BaseAudioContext) {
  const random = sequence(261);
  const hz = ctx.sampleRate;
  const impulse = ctx.createBuffer(2, Math.ceil(.24 * hz), hz);
  for (let side = 0; side < 2; side++) {
    const out = impulse.getChannelData(side);
    // Ceiling, service columns and opposite walls. The wide, irregular
    // returns have less top end than the immediate shoe or latch contact.
    const taps = side ? [.016, .022, .036, .053, .073] : [.014, .026, .031, .06, .084];
    taps.forEach((t, i) => { out[Math.round(t * hz)] = [.22, -.136, .129, .095, -.061][i]; });
    let scatter = 0;
    const energy = .023 * Math.sqrt(48000 / hz);
    for (let i = Math.ceil(.019 * hz); i < out.length; i++) {
      scatter += .42 * (random() * 2 - 1 - scatter);
      out[i] += scatter * energy * Math.exp(-23 * (i / hz - .019));
    }
  }
  return impulse;
}

const recipes = {
  fan: (ctx: BaseAudioContext) => air(ctx, 8934, 2.51, 72, 618, 234, 58, [[86, .056], [173, .032], [343, .021]]),
  duct: (ctx: BaseAudioContext) => air(ctx, 1133, 3.11, 49, 249, 121, 39),
  ballast: (ctx: BaseAudioContext) => air(ctx, 6248, 1.2, 890, 1570, 950, 71, [[100, .149], [200, .21], [400, .12], [800, .052]]),
  vending: (ctx: BaseAudioContext) => air(ctx, 6597, 1.97, 87, 359, 142, 23, [[48, .052], [96, .114], [145, .071], [293, .048]]),
  wash: (ctx: BaseAudioContext) => water(ctx, false),
  tyres: (ctx: BaseAudioContext) => air(ctx, 8427, 2.76, 205, 4190, 852, 210),
  bluff: (ctx: BaseAudioContext) => air(ctx, 1725, 4.83, 112, 1370, 316, 125),
  rain: (ctx: BaseAudioContext) => water(ctx, true),
};
export type Texture = keyof typeof recipes;

function make(ctx: BaseAudioContext) {
  const order = Object.keys(recipes) as Texture[];
  const ready: Partial<Record<Texture, AudioBuffer>> = {};
  let next = 0;
  return {
    // Spread cold synthesis across the opening fade. A second visit shares
    // the samples, but owns new play heads and a new room response node.
    prepare() {
      if (next === order.length) return;
      const name = order[next++];
      ready[name] = recipes[name](ctx);
    },
    ready,
    room: reflections(ctx),
    contact: contacts(ctx),
  };
}

export type Bank = ReturnType<typeof make>;
const banks = new WeakMap<BaseAudioContext, Bank>();
export function textures(ctx: BaseAudioContext) {
  let bank = banks.get(ctx);
  if (!bank) {
    bank = make(ctx);
    banks.set(ctx, bank);
  }
  return bank;
}
