// One car's engine, made from what makes the sound in a real one: a puff of pressure each time a cylinder fires, sent down
// an exhaust pipe that has its own length and a box at the end. The puffs come faster with revs; the pipe never changes. That's
// why an engine isn't a buzzer. Plain JavaScript: it's loaded as text into an AudioWorklet (see engines.ts for the cars).
const TABLE = 1024;

/** A puff: quick rise, falling tail, a little suck after it. `hard` 0–1 sharpens the front. Averages to zero over the cycle elsewhere. */
function puff(hard) {
  const t = new Float32Array(TABLE + 2), rise = 0.24 - 0.17 * hard, fall = 3.2 + 2.4 * hard;
  for (let i = 0; i <= TABLE; i++) {
    const u = i / TABLE, up = u < rise ? 0.5 - 0.5 * Math.cos((Math.PI * u) / rise) : Math.exp(-(u - rise) * fall);
    const end = u > 0.8 ? 0.5 + 0.5 * Math.cos((Math.PI * (u - 0.8)) / 0.2) : 1;
    t[i] = (up - 0.34 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.45) / 0.55)))) * end;
  }
  return t;
}
const SOFT = puff(0), HARD = puff(1);

/** Two-pole resonator / filter (state variable, stays stable when it moves). */
class Svf {
  constructor(f, q) { this.a = 0; this.b = 0; this.set(f, q); }
  set(f, q) { const g = Math.tan(Math.PI * Math.min(0.45, f / sampleRate)), k = 1 / q; this.g = g; this.k = k; this.d = 1 / (1 + g * (g + k)); }
  run(x) { const h = (x - (this.g + this.k) * this.a - this.b) * this.d, v = this.g * h, bp = v + this.a; this.a = bp + v; const w = this.g * bp, lp = w + this.b; this.b = lp + w; this.lp = lp; this.bp = bp * this.k; return lp; }
}

/** A pipe open at the far end: what comes back is upside down and duller. */
class Pipe {
  constructor(ms, back, dull) { this.n = Math.max(8, Math.round((ms / 1000) * sampleRate)); this.buf = new Float32Array(this.n); this.i = 0; this.back = back; this.k = 1 - Math.exp((-2 * Math.PI * dull) / sampleRate); this.z = 0; }
  run(x) { const old = this.buf[this.i]; this.z += this.k * (old - this.z); const y = x - this.back * this.z; this.buf[this.i] = y; if (++this.i >= this.n) this.i = 0; return y + 0.35 * old; }
}

class MwEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [['rev', 0.05, 0, 1.2], ['load', 0, 0, 1], ['boost', 0, 0, 1], ['pitch', 1, 0.3, 3]].map(([name, defaultValue, minValue, maxValue]) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' }));
  }
  constructor(o) {
    super();
    const v = (this.v = o.processorOptions.voice), n = v.fire.length;
    this.seed = v.seed || 1; this.live = true;
    this.phase = 0; this.rpm = v.idle; this.load = 0; this.spool = 0; this.energy = 0; this.lift = 0; this.flut = 0; this.flutPhase = 0;
    this.cut = 0; this.blip = 0; this.limit = 0; this.drift = 0; this.hunt = 0; this.sway = 0; this.gate = 1; this.pop = 0; this.air = 0; this.whistle = 0; this.dc = [0, 0, 0, 0]; this.ra = this.rb = 0;
    this.last = new Float32Array(n).fill(1); this.amp = new Float32Array(n).fill(1); this.slop = new Float32Array(n);
    this.pipes = v.pipes.map((p) => new Pipe(p[0], p[1], p[2]));
    this.box = [new Svf(900, 0.7), new Svf(900, 0.7)]; this.box2 = [new Svf(900, 0.6), new Svf(900, 0.6)];
    this.body = [0, 1].map((side) => v.formants.map(([f, q]) => new Svf(f * (side ? 1.045 : 0.965), q)));
    this.inBox = new Svf(v.intake[0], 1.6); this.inTop = new Svf(v.intake[1], 1.2); this.hiss = new Svf(1500, 0.7); this.chuff = new Svf(1300, 1.4); this.popBox = new Svf(620, 0.8); this.tick = new Svf(2600, 2.5);
    this.port.onmessage = (e) => {
      const m = e.data;
      if (m === 'stop') this.live = false;
      else if (m.shift > 0) { this.cut = 0.085; this.energy = Math.max(this.energy, v.crackle * 0.8); this.lift = Math.max(this.lift, this.spool * 0.6); }
      else if (m.shift < 0) this.blip = 0.16;
    };
  }
  noise() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0; return this.seed / 2147483648; }
  process(_in, out, P) {
    const v = this.v, L = out[0][0], R = out[0][1] || L, n = L.length, dt = 1 / sampleRate, step = n * dt, kf = v.fire.length;
    // Once per block: where the revs and the throttle are heading.
    let want = v.idle + Math.min(1.05, P.rev[0]) * (v.red - v.idle), load = P.load[0];
    if (this.cut > 0) { this.cut -= step; load *= 0.08; }
    if (this.blip > 0) { this.blip -= step; load = Math.max(load, 0.75); want *= 1.03; }
    this.rpm += (want - this.rpm) * (1 - Math.exp(-step / (want < this.rpm ? 0.075 : 0.05)));
    const was = this.load; this.load += (load - this.load) * (1 - Math.exp(-step / (load > this.load ? 0.05 : 0.07)));
    const rev = (this.rpm - v.idle) / (v.red - v.idle), ld = this.load, boost = P.boost[0];
    if (was > 0.3 && ld <= 0.3 && rev > 0.35) { this.energy = Math.max(this.energy, v.crackle * Math.min(1, rev * 1.3)); this.lift = Math.max(this.lift, this.spool); }
    if (ld > 0.5) { this.energy *= Math.exp(-step / 0.08); this.lift *= Math.exp(-step / 0.1); }
    this.energy *= Math.exp(-step / 0.75); this.lift *= Math.exp(-step / 0.42);
    // Turbo lag.
    const spin = v.turbo ? Math.min(1, ld * (0.2 + 1.05 * Math.max(0, rev)) + boost * 0.3) : 0;
    this.spool += (spin - this.spool) * (1 - Math.exp(-step / (spin > this.spool ? 0.55 : 0.4)));
    // The rev limiter chops.
    if (this.rpm > v.red * 0.994 && ld > 0.4) { this.limit += step * 15; this.gate = this.limit % 1 < 0.5 ? 0.15 : 1; } else { this.limit = 0; this.gate = 1; }
    this.hunt += (this.noise() - this.hunt) * 0.004; this.drift += (this.noise() * 0.018 - this.drift) * 0.016; this.sway += (this.noise() * 1.5 - this.sway) * 0.012;
    const idle = Math.max(0, 1 - rev * 7), hz = (this.rpm * (1 + this.drift + this.hunt * 0.6 * idle)) / 120 * P.pitch[0], inc = hz * dt;
    const hard = Math.min(1, v.hard[0] + (v.hard[1] - v.hard[0]) * (0.75 * ld + 0.25 * rev)), size = (1 + this.sway) * (0.26 + 0.74 * ld) * (0.8 + 0.25 * rev) * this.gate + 0.2 * idle, w = v.width * (0.3 + 0.7 * Math.min(1, hz / 38)), iw = 1 / w;
    const open = Math.min(9000, (v.dark + 420 * idle + (v.bright - v.dark) * Math.min(1, ld * (0.35 + 0.65 * rev) + 0.12 * rev + 0.15 * boost)) * Math.sqrt(P.pitch[0]));
    for (const b of this.box) b.set(open, 0.75); for (const b of this.box2) b.set(open * 1.7, 0.6);
    const drive = 0.7 + v.drive * (0.35 + ld), inv = 1 / Math.tanh(drive), breath = 1.9 * v.breath * (0.12 + ld * 0.9) * (0.2 + 0.8 * rev), honk = v.intake[2] * (0.1 + ld * ld * 0.95) * (0.4 + 0.7 * rev);
    const chuffHz = 11 + 15 * Math.min(1, this.lift * 1.2), wh = (1300 + this.spool * v.whistle[0]) * P.pitch[0], whA = v.whistle[1] * this.spool * this.spool * (0.35 + 0.65 * ld), sizz = v.turbo * 0.012 * this.spool;
    this.hiss.set(900 + 900 * rev + 500 * boost, 0.7); this.chuff.set(850 + 900 * this.lift, 1.3);
    const tilt = 1 - Math.exp(-6.2832 * 420 * dt), low = 1 - Math.exp(-6.2832 * 38 * dt), wide = R !== L, body = this.body, F = v.formants, two = this.pipes.length > 1, soft = 1 - hard;
    for (let i = 0; i < n; i++) {
      this.phase += inc; if (this.phase >= 1) this.phase -= 1;
      let a = 0, b = 0, suck = 0;
      for (let c = 0; c < kf; c++) {
        // Each runner is a slightly different length, so each puff arrives a touch early or late.
        let x = this.phase + v.fire[c] + v.late[c] * hz + this.slop[c]; x -= Math.floor(x);
        if (x < this.last[c] - 0.5) { // This one just fired.
          this.amp[c] = v.even[c] * (1 + this.noise() * (0.09 + 0.24 * idle * v.lope)); this.slop[c] = this.noise() * (0.0016 + 0.006 * idle * v.lope);
          if (this.energy > 0.02 && ld < 0.35 && this.noise() * 0.5 + 0.5 < this.energy * 0.3) this.pop = 0.5 + 0.7 * Math.abs(this.noise());
        }
        this.last[c] = x;
        if (x < w) { const u = x * iw * TABLE, k = u | 0, f = u - k, p = this.amp[c] * ((SOFT[k] + (SOFT[k + 1] - SOFT[k]) * f) * soft + (HARD[k] + (HARD[k + 1] - HARD[k]) * f) * hard); if (two && v.bank[c]) b += p; else a += p; }
        let y = x + 0.42; y -= Math.floor(y); if (y < 0.3) suck += Math.sin((y / 0.3) * Math.PI) * v.even[c];
      }
      const hiss = this.noise();
      this.pop *= 0.9975; if (this.pop < 1e-3) this.pop = 0;
      const bang = this.pop ? this.popBox.run(hiss * this.pop * this.pop) || this.popBox.lp : this.popBox.run(0);
      const flow = Math.max(0, a + b);
      a = this.pipes[0].run(a * size + bang * 0.5); b = two ? this.pipes[1].run(b * size + bang * 0.35) : a; if (two && !wide) a = (a + b) * 0.6;
      // A pipe's mouth radiates changes, not pressure: tilt it brighter from a few hundred hertz up.
      this.ra += (a - this.ra) * tilt; a += (a - this.ra) * v.edge; if (two) { this.rb += (b - this.rb) * tilt; b += (b - this.rb) * v.edge; }
      a = Math.tanh(a * drive) * inv; b = two ? Math.tanh(b * drive) * inv : a;
      // The silencer, then the resonances of box, floor and boot.
      let l = this.box2[0].run(this.box[0].run(a)), r = two && wide ? this.box2[1].run(this.box[1].run(b)) : l, l0 = l * v.direct, r0 = r * v.direct;
      const inL = l, inR = r;
      for (let k = 0; k < F.length; k++) { const bl = body[0][k], br = body[1][k]; bl.run(inL); l0 += bl.bp * F[k][2]; if (wide) { br.run(inR); r0 += br.bp * F[k][2]; } }
      if (!wide) r0 = l0;
      // Air going in, and air rushing through.
      suck -= v.mean; this.inBox.run(suck * honk); this.inTop.run(suck * honk + hiss * honk * 0.1 * suck);
      this.hiss.run(hiss * (0.25 + flow) * breath);
      let mid = this.inBox.bp + this.inTop.bp * v.intake[3] + this.hiss.bp * 0.5;
      if (idle > 0) { this.tick.run((this.phase * kf * 2) % 1 < 0.04 ? hiss * 0.05 * idle : 0); mid += this.tick.bp; }
      if (v.turbo) {
        this.whistle += wh * dt; if (this.whistle > 1) this.whistle -= 1;
        mid += Math.sin(this.whistle * 6.2832) * whA + this.hiss.bp * sizz * 6;
        if (this.lift > 0.03) { // Wastegate shut and the compressor surging: stu-tu-tu.
          this.flutPhase += chuffHz * dt; if (this.flutPhase > 1) this.flutPhase -= 1;
          const e = Math.exp(-this.flutPhase * 5) * (1 - Math.exp(-this.flutPhase * 60)); this.chuff.run(hiss * e * this.lift * v.flutter); mid += this.chuff.bp * 1.6 + this.chuff.lp * 0.4;
        }
      }
      l = (two ? l0 * 0.72 + r0 * 0.28 : l0) + mid; r = (two ? r0 * 0.72 + l0 * 0.28 : r0) + mid;
      // No standing pressure.
      const D = this.dc; D[0] += (l - D[0]) * low; D[1] += (r - D[1]) * low; l -= D[0]; r -= D[1]; D[2] += (l - D[2]) * low; D[3] += (r - D[3]) * low; l -= D[2]; r -= D[3];
      L[i] = l * v.gain; if (R !== L) R[i] = r * v.gain;
    }
    return this.live;
  }
}
registerProcessor('mw-engine', MwEngine);
