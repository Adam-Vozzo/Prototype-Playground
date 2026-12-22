import { createAudio } from '../../lib/audio';
import type { Matter } from './game';

const seconds = {
  toss: .37, impact: .53, meld: 1.18, pull: .26, release: .32, reset: .64,
  cartilage: .56, foam: .85, mercury: .46, tear: .54, snap: .115,
};
type Cue = keyof typeof seconds;
const pitch: Record<Matter, number> = { wax: 1, cartilage: 1.09, foam: 1.23, mercury: 0.74 };
const rate = 24000;

// Render a short, finite sample for each gesture. A spray of tiny transients
// costs one playback node, even when the solver reports many contacts.
function synthesize(ctx: AudioContext, cue: Cue) {
  const mono = new Float32Array(Math.ceil(seconds[cue] * rate));
  const random = Math.random;

  // A membrane with an inharmonic overtone, or noise driving a resonant
  // cavity. The cutoff wavers as it closes, like air escaping a pinched tube.
  function sweep(at: number, length: number, start: number, end: number, peak: number, attack: number, damping = 0) {
    const offset = Math.floor(at * rate);
    const count = Math.min(Math.ceil(length * rate), mono.length - offset);
    let phase = 0, low = 0, band = 0;
    const wobble = random() * 6.28;
    for (let i = 0; i < count; ++i) {
      const t = i / count;
      const env = t < attack ? t / attack : ((1 - t) / (1 - attack)) ** 2;
      const freq = end + (start - end) * (1 - t) ** 3;
      const wave = freq * (1 + .13 * Math.sin(wobble + i * .004) + .045 * Math.sin(i * .013));
      if (damping) {
        const f = 2 * Math.sin(Math.PI * wave / rate);
        low += f * band;
        band += f * ((random() * 2 - 1) - low - damping * band);
        mono[offset + i] += peak * env * band;
      } else {
        phase += Math.PI * 2 * wave / rate;
        mono[offset + i] += peak * env * Math.sin(phase + .55 * Math.sin(phase * 1.71));
      }
    }
  }

  // Tiny ruptures in the film sound dry and sharp, with lower bubbles
  // trapped underneath that sweep upwards as they contract.
  function bubbles(at: number, span: number, count: number, peak: number) {
    for (let i = 0; i < count; ++i) {
      const size = random(), t = random() ** 1.8;
      const hz = 130 + 940 * (1 - size) ** 2;
      const delay = at + t * span, level = peak * (1 - .7 * t);
      if (random() < .66) {
        sweep(delay, .003 + size * .017, 1300 + random() * 1900, hz, level * 1.8, .08, .28);
      } else {
        sweep(delay, .009 + size * .032, hz, hz * (1.27 + random()), level, .075);
      }
    }
  }

  switch (cue) {
    case 'cartilage':
      sweep(0, .38, 284, 87, .28, .065);
      sweep(.11, .42, 102, 196, .14, .15);
      break;
    case 'foam':
      sweep(0, .85, 830, 2600, .075, .4, .65);
      bubbles(.01, .79, 124, .056);
      break;
    case 'mercury':
      sweep(0, .33, 124, 35, .38, .012);
      for (let i = 0; i < 8; i++) sweep(.17 * random(), .22, 1700 + random() * 700, 370, .045, .04);
      break;
    case 'tear':
      sweep(0, .4, 123, 38, .38, .04);
      sweep(0, .48, 252, 1770, .19, .25, .32);
      bubbles(0, .45, 27, .069);
      break;
    case 'snap':
      sweep(0, .074, 2010 + random() * 1400, 220, .26, .018, .4);
      sweep(.003, .102, 410 + random() * 280, 100, .24, .028);
      bubbles(.013, .058, 6, .08);
      break;
    case 'toss':
      sweep(0, .3, 135, 950, .23, .28, .64);
      sweep(.018, .19, 230, 62, .115, .035);
      bubbles(.02, .23, 12, .047);
      break;
    case 'impact':
      // Fast brittle slap followed by the weight of the material.
      sweep(0, .09, 2450, 440, .24, .024, .58);
      sweep(0, .37, 115, 43, .34, .022);
      sweep(.008, .41, 615, 92, .36, .07, .27);
      bubbles(.006, .41, 82, .084);
      break;
    case 'meld':
      // Pressure rises again after the initial impact, then seeps away.
      sweep(.038, .62, 100, 523, .23, .42, .15);
      sweep(.26, .87, 335, 59, .29, .16, .18);
      sweep(.45, .58, 119, 52, .075, .23);
      sweep(.19, .63, 1420, 286, .045, .33, .08);
      bubbles(.1, .95, 96, .053);
      bubbles(.47, .27, 17, .037);
      break;
    case 'pull':
      sweep(0, .24, 102 + random() * 95, 246 + random() * 180, .265, .38, .14);
      sweep(.019, .18, 890, 426, .036, .2, .13);
      bubbles(.01, .21, 23, .044);
      break;
    case 'release':
      sweep(0, .15, 1290, 147, .21, .038, .25);
      sweep(.006, .26, 193, 47, .18, .03);
      bubbles(0, .2, 24, .084);
      break;
    case 'reset':
      sweep(0, .56, 730, 68, .21, .26, .32);
      bubbles(0, .48, 26, .046);
      break;
  }

  // A pair of short, asymmetric reflections gives the wet sound a hard rim.
  const buffer = ctx.createBuffer(2, mono.length + 1000, rate);
  for (let side = 0; side < 2; ++side) {
    const channel = buffer.getChannelData(side);
    const delay = side ? 407 : 289;
    for (let i = 0; i < mono.length; ++i) {
      const sample = Math.tanh(mono[i] * 1.5) * .57;
      channel[i] += sample;
      channel[i + delay] += sample * .14;
      channel[i + 2 * delay] -= sample * .065;
    }
  }
  return buffer;
}

export class Sound {
  private life = new AbortController();
  private ctx?: AudioContext;
  private output?: GainNode;
  private clips = new Map<string, AudioBuffer>();
  private audible = true;
  private nextImpact = 0;
  private nextMeld = 0;
  private nextPull = 0;
  private nextSnap = 0;
  private tension = 0;

  get enabled() { return this.audible; }

  set enabled(value: boolean) {
    this.audible = value;
    if (!value) this.tension = 0;
    if (this.ctx) this.output?.gain.setTargetAtTime(value ? 1 : 0, this.ctx.currentTime, .006);
  }

  unlock() {
    if (!this.enabled || this.life.signal.aborted || typeof AudioContext === 'undefined') return;
    if (!this.ctx) {
      try {
        const ctx = createAudio(this.life.signal);
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.ratio.value = 6;
        limiter.knee.value = 6;
        limiter.release.value = .12;
        this.output = ctx.createGain();
        this.output.connect(limiter).connect(ctx.destination);
        this.ctx = ctx;
      } catch {
        this.life.abort();
      }
    } else if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private play(cue: Cue, volume = 1, pitch = 1) {
    const ctx = this.ctx;
    if (!ctx || !this.output || !this.enabled) return;
    const source = ctx.createBufferSource(), level = ctx.createGain();
    // Pulls overlap at high tension. Vary the grain to avoid a looping beat.
    const key = cue === 'pull' || cue === 'snap' ? cue + Math.floor(Math.random() * 4) : cue;
    if (!this.clips.has(key)) this.clips.set(key, synthesize(ctx, cue));
    source.buffer = this.clips.get(key)!;
    source.playbackRate.value = pitch * (.9 + Math.random() * .2);
    level.gain.value = volume;
    source.connect(level).connect(this.output);
    source.start();
  }

  toss(matter: Matter) { this.play('toss', 1, pitch[matter]); }

  impact(speed: number, matter: Matter) {
    if (!this.ctx || !this.enabled || speed < .9 || this.ctx.currentTime < this.nextImpact) return;
    this.nextImpact = this.ctx.currentTime + .115;
    const force = Math.min(1, speed / 11);
    this.play('impact', .08 + .92 * force, (1.21 - force * .3) * pitch[matter]);
    if (matter !== 'wax') this.play(matter, force * .83);
  }

  tear() { this.play('tear', .88); }

  snaps(count: number) {
    if (!this.ctx || !this.enabled || this.ctx.currentTime < this.nextSnap) return;
    this.nextSnap = this.ctx.currentTime + .032;
    this.play('snap', Math.min(.55, .15 + count * .038), .64 + Math.random() * .96);
  }

  meld() {
    if (!this.ctx || !this.enabled || this.ctx.currentTime < this.nextMeld) return;
    this.nextMeld = this.ctx.currentTime + .43;
    this.play('meld');
  }

  pull(amount: number) {
    if (!this.ctx || !this.enabled || amount <= 0) return;
    this.tension = Math.min(1, amount);
    const now = this.ctx.currentTime;
    if (now < this.nextPull) return;
    this.nextPull = now + (.17 - .1 * this.tension) * (.65 + .7 * Math.random());
    this.play('pull', .25 + this.tension * .43, .55 + this.tension * .65 + .3 * Math.random());
  }

  release() {
    if (this.tension > 0) this.play('release', .26 + this.tension * .7);
    this.nextPull = this.tension = 0;
  }

  reset() {
    this.nextImpact = this.nextMeld = this.nextPull = this.nextSnap = this.tension = 0;
    this.play('reset');
  }

  dispose() {
    this.life.abort();
    this.ctx = this.output = undefined;
    this.clips.clear();
  }
}
