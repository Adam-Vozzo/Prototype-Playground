import { randomStream, smooth } from '../../route.ts';

const tau = 2 * Math.PI;
export type Texture = 'air' | 'spray' | 'cedar' | 'steel' | 'paint';

// A damped mode excited by pressure, with a zero at DC and at Nyquist.
// The bandwidth is in Hz. Nothing in the field needs a running oscillator.
function mode(hz: number, width: number, rate: number) {
  const r = Math.exp(-Math.PI * width / rate);
  const pole = 2 * r * Math.cos(tau * hz / rate);
  let a = 0, b = 0;
  return (x: number) => {
    const y = pole * a - r * r * b + (1 - r) * x;
    const pressure = y - b;
    b = a;
    a = y;
    return pressure;
  };
}

function level(data: Float32Array, rms: number, ceiling = .93) {
  let sum = 0, peak = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i] * data[i];
    peak = Math.max(peak, Math.abs(data[i]));
  }
  const gain = Math.min(ceiling / peak, rms * Math.sqrt(data.length / sum));
  for (let i = 0; i < data.length; i++) data[i] *= gain;
}

// Bake the spectral shape once. Wind, wash and foliage have independent
// playback positions and long, non-repeating envelopes in the road frame.
function texture(ctx: BaseAudioContext, kind: Texture) {
  const rate = 16000;
  // Seconds, lower and upper corners, two broad scattering bands.
  const [duration, low, high, f, w, g, v] = {
    air: [4.37, 56, 458, 184, 128, 744, 432],
    spray: [5.17, 105, 1170, 421, 361, 1540, 1035],
    cedar: [4.73, 311, 1940, 973, 510, 2470, 1120],
    steel: [2.63, 58, 312, 114, 33, 268, 58],
    paint: [1.87, 156, 1870, 441, 152, 1275, 434],
  }[kind];
  const n = Math.round(rate * duration), join = 832;
  const buffer = ctx.createBuffer(1, n, rate), y = buffer.getChannelData(0);
  const random = randomStream(4711 + f), body = mode(f, w, rate), edge = mode(g, v, rate);
  const a = 1 - Math.exp(-tau * low / rate), b = 1 - Math.exp(-tau * high / rate);
  const metal = kind === 'steel', leaves = kind === 'cedar', grain = kind === 'paint';
  let lo = 0, hi = 0, soft = 0, fleck = 0, swell = 0;
  for (let i = 0; i < n + join; i++) {
    const x = random() * 2 - 1;
    hi += b * (x - hi);
    lo += a * (hi - lo);
    soft += b * (hi - lo - soft);
    // Small groups of needles moving together, or fine aggregate rolling
    // under a loaded wheel. The long low band carries the continuous bed.
    if (leaves || grain) {
      if (random() < (grain ? .034 : .0016)) fleck += random() ** 3;
      fleck *= grain ? .918 : .996;
      swell += (grain ? .065 : .009) * (fleck - swell);
    }
    const mid = body(hi), top = edge(x);
    const value = soft * (metal ? .44 : .87) + mid * (metal ? 1.9 : .58)
      + top * ((metal ? .74 : leaves ? .21 : .14) + (leaves ? 1.07 : 1.53) * swell);
    if (i < n) y[i] = value;
    else {
      const j = i - n, angle = .25 * tau * j / join;
      y[j] = value * Math.cos(angle) + y[j] * Math.sin(angle);
    }
  }
  level(y, .16);
  return buffer;
}

// A tyre compresses on the steel lip, unloads, then presses on the slab.
// The short edge, rubber and much wider girder return decay independently.
// In particular the two axle contacts are never baked into one recording.
function joint(ctx: BaseAudioContext, take: number) {
  const rate = 24000, n = Math.round(rate * .32);
  const buffer = ctx.createBuffer(1, n, rate), y = buffer.getChannelData(0);
  const random = randomStream(7382 + 719 * take);
  const rear = take % 2, mass = 1.03 - .092 * rear + .04 * (random() - .5);
  const tyre = mode(141 * mass, 43, rate), tread = mode(592 * mass, 326, rate);
  const rim = mode(347 * mass, 87, rate), skirt = mode(1690, 774, rate);
  const box = mode(78 + 6 * random(), 15, rate), rail = mode(246 + 21 * random(), 14, rate);
  const flange = mode(533 + 54 * random(), 16, rate), web = mode(941 + 48 * random(), 24, rate);
  const lip = .0041 + .0021 * random();
  let air = 0, body = 0, shell = 0, haze = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, u = Math.max(0, t - lip);
    const x = random() * 2 - 1;
    air += .51 * (x - air);
    body += .14 * (air - body);
    const leading = smooth(t / .0017) * Math.exp(-503 * t), trailing = smooth(u / .0026) * Math.exp(-377 * u);
    const squeeze = smooth(t / .0038) * Math.exp(-113 * t), roll = smooth(u / .0041) * Math.exp(-92 * u);
    const grit = tread(air * (squeeze + .47 * roll)) + .77 * skirt(air * (leading + .64 * trailing));
    const force = leading - .78 * trailing + .86 * body * squeeze;
    shell += .24 * (force - shell);
    const hit = tyre(shell) + .61 * rim(force) + (1.23 - .19 * rear) * grit;
    // The box below the slab rings longer than the rubber. Scatter two
    // low-passed returns from the webs without a live convolution or delay.
    const scatter = body * smooth(t / .012) * Math.exp(-32 * t);
    const beam = 1.29 * box(shell + .47 * scatter) + .69 * rail(shell + scatter)
      + .51 * flange(force + .83 * scatter) + .29 * web(force + .61 * scatter);
    const echo = (i < 763 ? 0 : y[i - 763] * .123) - (i < 1213 ? 0 : y[i - 1213] * .072);
    haze += .21 * (echo - haze);
    const p = hit + .91 * beam + haze;
    y[i] = p / Math.sqrt(1 + 44 * p * p) * smooth((n - i) / 865);
  }
  level(y, .125);
  return buffer;
}

// A single distant, breathy cry over the water or a short scratchy contact
// call in the trees. Let the two sides of the syrinx drift and break up.
function call(ctx: BaseAudioContext, coast: boolean, take: number) {
  const rate = 16000, random = randomStream(3781 + take * 401 + (coast ? 97 : 0));
  const length = coast ? .42 + random() * .29 : .146 + random() * .12;
  const n = Math.ceil((length + .29) * rate);
  const buffer = ctx.createBuffer(1, n, rate), y = buffer.getChannelData(0);
  const pitch = coast ? 821 + 136 * random() : 2940 + 655 * random();
  const breath = mode(pitch * 1.28, coast ? 470 : 860, rate);
  let phase = 0, split = 0, flutter = 0, rasp = 0, returnAir = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, u = t / length, x = random() * 2 - 1;
    flutter += .009 * (x - flutter);
    rasp += .13 * (x - rasp);
    const throat = coast ? .87 + .13 * Math.sin(31 * u + 2.74 * Math.sin(9 * u))
      : .26 + .74 * smooth(.47 + .54 * Math.sin(u * 33 + 3.1 * u * u));
    const open = smooth(u * 6.2) * smooth((1 - u) * 1.94) * throat;
    const contour = coast ? .79 + .31 * smooth(u * 6) - .31 * smooth((u - .24) * 1.43)
      : 1.08 - .26 * u + .098 * Math.sin(u * 31 - 2.31 * u * u);
    const step = tau * pitch / rate * (contour + .63 * flutter + .098 * rasp);
    phase += step;
    split += step * (1.019 + .028 * Math.sin(t * 34) + .04 * u);
    const voice = Math.sin(phase) + .43 * Math.sin(split)
      + (coast ? .79 * Math.sin(2 * phase + .25) + .22 * Math.sin(phase * 3) : .08 * Math.sin(2 * phase));
    const direct = open * (voice * (.48 + flutter + .21 * rasp) + 1.48 * breath(x));
    const scatter = (i < 1031 ? 0 : y[i - 1031] * .31) - (i < 1973 ? 0 : y[i - 1973] * .23);
    returnAir += .49 * (scatter - returnAir);
    y[i] = (direct + returnAir) * smooth((n - i) / 910);
  }
  level(y, .16);
  return buffer;
}

export function makeBank(ctx: BaseAudioContext) {
  const loops: Partial<Record<Texture, AudioBuffer>> = {};
  const knocks: AudioBuffer[] = [], birds: AudioBuffer[] = [];
  return {
    rest: 2.43,
    bed: (kind: Texture) => loops[kind] ??= texture(ctx, kind),
    axle: (take: number) => knocks[take] ??= joint(ctx, take),
    bird: (coast: boolean, take: number) => birds[take + (coast ? 3 : 0)] ??= call(ctx, coast, take),
  };
}
