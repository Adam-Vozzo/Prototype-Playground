import { sequence } from '../bay-audio/foley.ts';
import { smooth } from '../route.ts';

const hz = 16000;
const tau = 2 * Math.PI;

function finish(buffer: AudioBuffer, loop = false) {
  const data = buffer.getChannelData(0);
  let power = 0, peak = 0, sum = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    sum += x;
    power += x * x;
    peak = Math.max(peak, Math.abs(x));
  }
  const dc = loop ? sum / data.length : 0;
  const scale = Math.min(.94 / (peak + Math.abs(dc)), .15 * Math.sqrt(data.length / power));
  for (let i = 0; i < data.length; i++) data[i] = (data[i] - dc) * scale;
  return buffer;
}

// Length, low and high corners, body resonance, width and relative level.
const bands = {
  wind: [3.17, 49, 264, 191, 137, .58],
  road: [2.39, 94, 1770, 504, 191, 1.67],
  port: [3.63, 40, 161, 101, 51, .83],
  rain: [3.89, 510, 2830, 1912, 683, .64],
  vent: [1.67, 97, 754, 384, 163, .83],
  gear: [.48, 162, 1210, 778, 161, 1.14],
};
type Loop = keyof typeof bands;
const modes: Partial<Record<Loop, number[][]>> = {
  road: [[104, .079], [208, .131], [312, .076], [416, .022], [924, .019]],
  port: [[47, .042], [93, .021], [142, .018]],
  vent: [[49, .069], [98, .12], [197, .034], [591, .019]],
  gear: [[86, .096], [172, .15], [344, .21], [688, .184], [1032, .083], [1548, .065]],
};

export function texture(ctx: BaseAudioContext, kind: Loop) {
  const [seconds, low, high, centre, width, body] = bands[kind];
  const random = sequence(938 + Math.round(centre * 17));
  const n = Math.round(seconds * hz), overlap = 1024;
  const buffer = ctx.createBuffer(1, n, hz), data = buffer.getChannelData(0);
  const a = 1 - Math.exp(-tau * low / hz), b = 1 - Math.exp(-tau * high / hz);
  const loss = Math.exp(-Math.PI * width / hz), pole = 2 * loss * Math.cos(tau * centre / hz);
  let bright = 0, dull = 0, smoothNoise = 0, last = 0, old = 0;
  for (let i = 0; i < n + overlap; i++) {
    const noise = 2 * random() - 1;
    bright += b * (noise - bright);
    dull += a * (bright - dull);
    smoothNoise += b * (bright - dull - smoothNoise);
    const ring = pole * last - loss * loss * old + (1 - loss) * noise;
    const sample = smoothNoise + body * (ring - old);
    old = last;
    last = ring;
    if (i < n) data[i] = sample;
    else {
      const j = i - n, angle = .25 * tau * j / overlap;
      data[j] = Math.sin(angle) * data[j] + Math.cos(angle) * sample;
    }
  }
  // Keep the mechanical orders in phase at both sides of the overlap.
  for (const [f, gain] of modes[kind] ?? []) {
    const angle = tau * Math.round(f * seconds) / n;
    const pole = 2 * Math.cos(angle);
    let y = 0, prior = -gain * Math.sin(angle);
    for (let i = 0; i < n; i++) {
      data[i] += y;
      const next = pole * y - prior;
      prior = y;
      y = next;
    }
  }
  // Drops in the foreground break up the fine spray. The tail of a drop
  // can straddle the loop point without losing the initial impulse.
  if (kind === 'rain') {
    const drops = Array.from({ length: 32 }, (_, k) => {
      const size = (k / 31) ** 2, angle = tau * (2717 - size * 1830) / hz;
      const drop = new Float32Array(Math.floor(68 + size * 238));
      let spray = 0;
      for (let j = 0; j < drop.length; j++) {
        const u = j / drop.length;
        spray += .71 * (random() * 2 - 1 - spray);
        drop[j] = (.52 + size * 2.16) * Math.min(1, u * 16) * (1 - u) ** 3 *
          (spray + .41 * Math.sin(angle * j * (1 + .11 * u)));
      }
      return drop;
    });
    for (let i = 0; i < 826; i++) {
      const start = Math.floor(random() * n), drop = drops[Math.floor(random() * drops.length)];
      const gain = .74 + random() * .52;
      for (let j = 0; j < drop.length; j++) data[(start + j) % n] += gain * drop[j];
    }
  }
  return finish(buffer, true);
}

/** Air pressure builds before the diaphragm locks. The far wharf and the
 * water return a darker, diffuse copy after the valve has closed. */
export function horn(ctx: BaseAudioContext) {
  const random = sequence(39017);
  const buffer = ctx.createBuffer(1, Math.round(3.88 * hz), hz), out = buffer.getChannelData(0);
  // One cycle of each component. Only the air pressure, phase and delayed
  // returns need to be evaluated throughout the full decay.
  const body = new Float32Array(2048), lip = new Float32Array(2048);
  for (let i = 0; i < body.length; i++) {
    const p = tau * i / body.length;
    body[i] = Math.sin(p) + .72 * Math.sin(p * 2 + .27) + .42 * Math.sin(p * 3 - .9);
    lip[i] = .23 * Math.sin(p * 4 + .4) + .1 * Math.sin(p * 6);
  }
  let phase = 0, breath = 0, echo = 0, drift = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / hz;
    const valve = smooth(t / .23) * smooth((2.46 - t) / .37);
    breath += .107 * (random() * 2 - 1 - breath);
    if (i % 32 === 0) drift = .21 * Math.sin(t * 9.4) + .13 * Math.sin(t * 16);
    phase += (96.2 + 3.94 * valve + drift + breath * 1.6) * body.length / hz;
    const k = Math.floor(phase) & 2047, pulse = body[k] + (lip[k] + breath * .39) * valve;
    const wall = i >= 4907 ? out[i - 4907] * .31 : 0, quay = i >= 7633 ? out[i - 7633] * .19 : 0;
    echo += .19 * (wall + quay - echo);
    out[i] = (pulse * valve * (.94 + breath * .11) + echo) * smooth((3.88 - t) / .46);
  }
  return finish(buffer);
}

/** A short unloaded rev. Deposit one pressure pulse per firing event so
 * the collector resonances stay put as the crank speeds up and coasts. */
export function blip(ctx: BaseAudioContext, six: boolean) {
  const random = sequence(six ? 3721 : 991);
  const buffer = ctx.createBuffer(1, Math.round(hz * (six ? 2.67 : 2.29)), hz);
  const out = buffer.getChannelData(0), pulse = new Float32Array(913), flow = new Float32Array(pulse.length);
  const body = six ? 87 : 105;
  for (let i = 0; i < pulse.length; i++) {
    const t = i / hz;
    flow[i] = .26 * (1 - i / pulse.length) ** 4;
    pulse[i] = (1 - Math.exp(-6100 * t)) * Math.exp(-381 * t) * (1 - 401 * t) +
      .38 * Math.sin(tau * body * t) * Math.exp(-89 * t) +
      .28 * Math.sin(tau * (body * 2.49) * t) * Math.exp(-163 * t) +
      .17 * Math.sin(tau * 489 * t) * Math.exp(-223 * t);
  }
  const weights = six ? [1, .81, .95, .74, 1.05, .69] : [1, .73, .94, .82];
  let cylinder = 0, air = 0;
  for (let i = 0; i < out.length;) {
    const t = i / hz;
    const load = smooth((t - .17) / .4) * Math.exp(-2.69 * Math.max(t - .62, 0));
    const rpm = (six ? 791 : 868) + (six ? 2490 : 3010) * load;
    const power = weights[cylinder++ % weights.length] * (.84 + random() * .31) * (.21 + .79 * load);
    for (let j = 0; j < pulse.length && i + j < out.length; j++) {
      air += .44 * (random() * 2 - 1 - air);
      out[i + j] += power * (pulse[j] + flow[j] * air);
    }
    i += Math.round(hz * 120 / (rpm * weights.length) * (.978 + .044 * random()));
  }
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.tanh(1.73 * out[i]) * smooth(i / 2970) * smooth((out.length - i) / 9950);
  }
  return finish(buffer);
}
