// Render at the same rate as the other effects so a hit costs one buffer start.
export const crushRate = 24000;

export function crushSamples(seed: number) {
  const pcm = new Float32Array(crushRate * 0.96);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const step = 2 * Math.PI / crushRate;

  // A short burst of filtered noise. High, brittle cracks for the rind,
  // broader, softer slaps where the pulp hits the floor.
  function burst(at: number, level: number, hz: number, decay: number) {
    const start = Math.round(at * crushRate);
    const pole = 1 - Math.exp(-step * hz);
    const fade = Math.exp(-1 / (crushRate * decay));
    let body = 0, low = 0;
    for (let i = start, amp = level; i < pcm.length && amp > level * 0.002; i++, amp *= fade) {
      body += pole * (random() * 2 - 1 - body);
      low += pole * 0.22 * (body - low);
      pcm[i] += (body - low) * amp;
    }
  }

  // A collapsing cavity pitches down. Tiny air pockets in the spray chirp up.
  function pop(at: number, level: number, hz: number, endHz: number, decay: number) {
    const start = Math.round(at * crushRate);
    const fade = Math.exp(-1 / (crushRate * decay));
    let phase = 0;
    for (let i = start, env = 1; i < pcm.length && env > 0.002; i++, env *= fade) {
      phase += step * (endHz + (hz - endHz) * env * env);
      pcm[i] += Math.sin(phase) * level * env;
    }
  }

  // Split, then buckle under the blow.
  burst(0, 0.38, 4750, 0.014);
  pop(0, 0.38, 224, 65, 0.048);
  for (let i = 0; i < 22; i++) {
    burst(random() ** 2 * 0.07, 0.085 + random() * 0.25, 1600 + random() * 6600, 0.001 + random() * 0.006);
  }
  pop(0.079, 0.52, 147, 55, 0.093);
  burst(0.066, 0.87, 710, 0.062);

  // Juice leaves in clumps. A few stray drops keep falling after the splash.
  function splat(at: number, level: number, spread: number, count: number) {
    burst(at, level * 0.34, 3250, spread * 0.44);
    for (let i = 0; i < count; i++) {
      const t = at + random() ** 1.4 * spread;
      const hz = 500 * 2 ** (random() * 2.99);
      const size = (1150 / hz) ** 0.37;
      const amp = level * (0.048 + random() * 0.16) * size;
      burst(t, amp, hz * 1.8, 0.0024 * size);
      pop(t, amp, hz, hz * (1.1 + random() * 0.55), (0.003 + random() * 0.0055) * size);
    }
  }
  splat(0.026, 0.54, 0.16, 68);
  splat(0.085, 0.92, 0.24, 142);
  splat(0.157, 0.77, 0.26, 130);
  splat(0.238, 0.79, 0.132, 67);
  splat(0.329 + random() * 0.027, 0.74, 0.086, 39);
  splat(0.438 + random() * 0.045, 0.61, 0.084, 23);
  splat(0.543 + random() * 0.04, 0.46, 0.097, 16);

  // The big drops displace a pocket of air just after contact.
  for (let k = 0; k < 23; k++) {
    const t = 0.156 + random() ** 1.5 * 0.469;
    const strength = (0.092 + 0.143 * random()) * (1.25 - t);
    const hz = 330 + 825 * random();
    pop(t, strength, hz, hz * (1.27 + random() * 0.86), 0.009);
    pop(t + 0.003, strength * 0.5, hz * 1.8, hz * 1.35, 0.007);
    burst(t - 0.003, strength * 1.4, 2400, 0.003);
  }

  // Short, dark reflections from the stone floor at 28, 47 and 83 ms.
  let air = 0;
  for (let i = 0; i < pcm.length; i++) {
    const echo = (i >= 677 ? pcm[i - 677] : 0)
      + (i >= 1123 ? pcm[i - 1123] : 0) - (i >= 1999 ? pcm[i - 1999] : 0);
    air += 0.49 * (echo - air);
    const fade = Math.min(1, (pcm.length - 1 - i) / (0.05 * crushRate));
    pcm[i] = 0.58 * Math.tanh(pcm[i] * 1.3 + air * 0.39) * fade;
  }
  return pcm;
}
