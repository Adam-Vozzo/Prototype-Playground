// Short, overlapping contacts make two stereo textures. The road advances
// with wheel speed. Drops striking the roof and screen continue at rest.
const rate = 16000;

function texture(ctx: BaseAudioContext, roof: boolean) {
  const length = roof ? 114827 : 57737;
  const audio = ctx.createBuffer(2, length, rate);
  const left = audio.getChannelData(0);
  const right = audio.getChannelData(1);

  // Keep the engine, cue variations and weather on independent sequences.
  let seed = roof ? 6458 : 4738;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const taps = Array.from({ length: roof ? 36 : 24 }, (_, n) => {
    const size = random();
    const bead = roof && n >= 28;
    const time = roof ? (bead ? .022 + .036 * size : .006 + .01 * size) : .009 + .018 * size;
    const tap = new Float32Array(Math.ceil(time * rate));
    const ring = 2 * Math.PI * (519 - 127 * size);
    let soft = 0;
    let low = 0;
    for (let i = 0; i < tap.length; i++) {
      const t = i / rate;
      const edge = random() * 2 - 1;
      soft += (.78 - size * .29) * (edge - soft);
      low += .18 * (soft - low);
      const attack = Math.min(1, i / (roof ? 6 : 11));
      const tail = (1 - i / tap.length) ** 4;
      // A bead hits glass with a short, bright tick. The thin roof panel
      // rings below it. The gravel and water in a tyre contact don't ring.
      let pulse = soft - .74 * low;
      if (roof) {
        pulse = .83 * (edge - low) * tail + .32 * soft;
        if (bead) pulse += .092 * Math.sin(t * ring) + .07 * Math.sin(t * ring * 3.59) * tail;
      }
      tap[i] = attack * tail * pulse;
    }
    return tap;
  });

  const count = roof ? 4210 : 2110;
  for (let i = 0; i < count; i++) {
    const start = Math.floor(length * random());
    const tap = taps[Math.floor(random() * taps.length)];
    const pan = .08 + .84 * random();
    const gain = .13 + .87 * random() ** (roof ? 2.6 : 1.6);
    const l = gain * Math.sqrt(1 - pan);
    const r = gain * Math.sqrt(pan);
    const lag = Math.round((.5 - pan) * 17);
    // Wrap decays through the join, including the inter-ear delay.
    let a = start;
    let b = (start + lag + length) % length;
    for (let j = 0; j < tap.length; j++) {
      left[a++] += tap[j] * l;
      right[b++] += tap[j] * r;
      if (a === length) a = 0;
      if (b === length) b = 0;
    }
  }
  return audio;
}

const roads = new WeakMap<BaseAudioContext, AudioBuffer>();
const roofs = new WeakMap<BaseAudioContext, AudioBuffer>();

export function surface(ctx: BaseAudioContext, material: 'asphalt' | 'roof') {
  const roof = material === 'roof';
  const cache = roof ? roofs : roads;
  let buffer = cache.get(ctx);
  if (!buffer) {
    buffer = texture(ctx, roof);
    cache.set(ctx, buffer);
  }
  return buffer;
}
