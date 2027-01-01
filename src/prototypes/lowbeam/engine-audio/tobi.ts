// A short, slightly unequal four-into-one header and a single turbo.
// Both channels cover the same 720 degrees, even when a gear change cuts in.
export function tobiCrank(ctx: BaseAudioContext, rate: number, cycle: number) {
  const length = cycle * 48;
  const crank = ctx.createBuffer(2, length, rate);
  const exhaust = crank.getChannelData(0);
  const inlet = crank.getChannelData(1);
  const pipe = new Float32Array(cycle);
  const intake = new Float32Array(cycle);
  const jet = new Float32Array(cycle);
  const tau = 2 * Math.PI;
  for (let i = 0; i < cycle; i++) {
    const t = i / rate;
    // A positive blowdown pulse followed by the depression as the gas
    // expands through the turbine. The long tail overlaps the next stroke.
    const front = (1 - Math.exp(-9300 * t)) * Math.exp(-470 * t) * (1 - 540 * t);
    pipe[i] = .78 * front + .23 * Math.sin(tau * 94 * t) * Math.exp(-158 * t)
      + .15 * Math.sin(tau * 208 * t) * Math.exp(-256 * t)
      + .08 * Math.sin(tau * 526 * t) * Math.exp(-455 * t);
    // Longer draw through the plenum, then the reed-like closing edge.
    intake[i] = (.36 * Math.sin(tau * 302 * t) + .18 * Math.sin(tau * 604 * t)
      + .13 * Math.sin(tau * 924 * t)) * Math.exp(-327 * t);
    jet[i] = (1 - Math.exp(-2600 * t)) * Math.exp(-321 * t);
  }

  // Firing order 1-3-4-2. The longer outer runners send their reflected
  // waves back a little later. Four strokes per cycle give a strong 2nd order.
  const travel = [18, -14, 10, -7];
  const charge = [1.11, .81, 1.04, .76];
  for (let j = 0; j < 4 * length / cycle; j++) {
    const cyl = j % 4;
    const start = length + Math.round(j * cycle / 4 + (Math.random() - .5) * 26);
    const power = charge[cyl] * (.68 + Math.random() * .64);
    let flow = 0;
    let rumble = 0;
    for (let i = 0; i < cycle; i++) {
      const k = start + i + travel[cyl];
      flow += .61 * (Math.random() - .5 - flow);
      rumble += .082 * (flow - rumble);
      exhaust[k % length] += power * (pipe[i] + jet[i] * (flow * .64 + rumble * 2));
      exhaust[(k + 103 + travel[cyl]) % length] -= power * .32 * pipe[i];
      const draw = start + 226 + i;
      inlet[draw % length] += power * (intake[i] + jet[i] * 1.29 * flow);
      inlet[(draw + 69) % length] -= power * .38 * intake[i];
    }
  }
  for (let i = 0; i < length; i++) {
    const x = exhaust[i];
    exhaust[i] = 1.61 * x / Math.sqrt(1 + 3.25 * x * x);
  }
  return crank;
}

// A small recirculation valve starts with a breath, then closes and opens
// more slowly as the pressure drops. Reuse a single filtered noise source.
export function tobiValve(gain: AudioParam, frequency: AudioParam) {
  let last = -1;
  return (now: number, pressure: number, shift: boolean) => {
    if (pressure < .18 || now - last < .18) return;
    last = now;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    frequency.cancelScheduledValues(now);
    const spacing = (shift ? .061 : .081) * (1.21 - .31 * pressure);
    const peak = (shift ? 1.1 : 1.38) * pressure;
    const count = shift ? 3 : 3 + Math.round(2 * pressure);
    let t = now;
    for (let i = 0; i < count; i++) {
      const amp = peak * .8 ** i;
      const pitch = (1520 + 1060 * pressure) * .91 ** i;
      frequency.setValueAtTime(pitch, t);
      frequency.exponentialRampToValueAtTime(pitch * .7, t + spacing * .86);
      if (i) gain.setValueAtTime(0, t);
      gain.linearRampToValueAtTime(amp, t + .012);
      gain.exponentialRampToValueAtTime(.11 * amp, t + spacing * .9);
      gain.linearRampToValueAtTime(0, t + spacing);
      t += spacing * (1 + i * .19);
    }
  };
}
