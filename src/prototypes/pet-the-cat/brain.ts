/**
 * What the cat feels and how it shows it. Touch arrives as a place, a speed and a direction; out
 * come head tilts, ears, tail, eyes, breathing, and now and then a decision to do something else.
 */
import { Vector3 } from 'three';
import type { Body, PoseName } from './body';
import type { Breed } from './breeds';
import { LEG, LEGS, POS, POSE_SIZE, TAIL, type Extra, type Pose } from './rig';
import type { Hit } from './skin';

export type Zone = 'chin' | 'cheek' | 'ear' | 'forehead' | 'nose' | 'neck' | 'back' | 'rump' | 'flank' | 'chest' | 'belly' | 'paw' | 'leg' | 'tail';
export type Voice = 'meow' | 'trill' | 'grumble' | 'hiss' | 'yawn' | 'mew';

/** How much a cat generally likes being stroked there. */
const LIKE: Record<Zone, number> = {
  chin: 1, cheek: 1, ear: 0.75, forehead: 0.9, nose: 0.05, neck: 0.8, back: 0.65, rump: 0.7, flank: 0.4, chest: 0.5, belly: -0.45, paw: -0.5, leg: -0.1, tail: -0.5,
};
const HEAD_ZONES = new Set<Zone>(['chin', 'cheek', 'ear', 'forehead', 'nose']);

export interface Touch {
  hit: Hit;
  /** Travel over the fur, cm/s, and whether it runs with (+1) or against (−1) the lie of it. */
  speed: number;
  along: number;
  /** Seconds this touch has lasted. */
  held: number;
}

/** What part of a cat a point on the resting model belongs to. */
export function zoneOf(h: Hit, ear: boolean): Zone {
  if (ear) return 'ear';
  const { rx, ry, rz } = h, ax = Math.abs(rx), y = ry - 29.2, z = rz - 21.4;
  if (rz > 16.2 && ry > 24.2) {
    if (y < -2.0) return 'chin';
    if (ax < 1.2 && z > 1.0 && y < -0.3) return 'nose';
    return y > 0.7 && ax < 2.6 ? 'forehead' : 'cheek';
  }
  if (rz < -17) return 'tail';
  if (ry < 4.5) return 'paw';
  if (ry < 13.5) return 'leg';
  if (rz > 9.5) return ry > 23 ? 'neck' : 'chest';
  if (ry < 17.4 && ax < 3.4) return 'belly';
  if (ry > 22.4) return rz < -8.5 ? 'rump' : 'back';
  return 'flank';
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pick = <T>(o: [T, number][]) => {
  let r = Math.random() * o.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of o) if ((r -= w) <= 0) return v;
  return o[0][0];
};

export class Brain {
  readonly extra = { ears: [0, 0, 0, 0, 0, 0], tail: 1, turn: new Float32Array(21) } satisfies Extra;
  readonly pose: Pose = new Float32Array(POSE_SIZE);
  /** What the eyes are on, cat space. */
  readonly look = new Vector3(0, 28, 90);
  blinkL = 0;
  blinkR = 0;
  pupil = 0.45;
  jaw = 0;
  breath = 0;
  /** −1…1, in with + and out with −. */
  breathing = 0;
  rate = 0.42;

  joy = 0;
  anger = 0;
  purr = 0;
  zone: Zone | null = null;
  /** Seconds since anyone last touched it. */
  alone = 0;

  say?: (v: Voice, seconds: number) => void;

  private breed!: Breed;
  private time = 0;
  private phase = 0;
  private nextThought = 9;
  private nextBlink = 2;
  private blinkAt = -1;
  private blinkLen = 0.16;
  private squint = 0;
  private glance = new Vector3(0, 30, 120);
  private glanceUntil = 0;
  private atCamera = true;
  private yaw = 0;
  private pitch = 0;
  private lean = new Float32Array(6); // head pitch, yaw, roll; neck roll; body arch; rump lift
  private side = 0;
  private ears = [0, 0]; // −1 pinned back … 1 pricked
  private earTwitch = [0, 0];
  private earAim = [0, 0];
  private nextEar = 3;
  private flick = 0;
  private tailUp = 0;
  private tailPhase = 0;
  private voice: { kind: Voice; t: number; len: number } | null = null;
  private nextVoice = 16;
  private knead = 0;
  private startle = 0;
  private liked = 0;
  private petted = 0;
  private stood = 0;
  private headAt = new Vector3(0, 30, 12);

  constructor(private body: Body) {}

  /** A different cat walks in. */
  become(b: Breed) {
    this.breed = b;
    this.joy = this.anger = this.purr = this.petted = 0;
    this.nextThought = 12 + Math.random() * 8;
    this.nextVoice = 9 + Math.random() * 10;
    this.voice = null;
  }

  /** A quick tap rather than a stroke. */
  pat(zone: Zone) {
    const like = LIKE[zone];
    this.startle = Math.min(1, this.startle + (HEAD_ZONES.has(zone) ? 0.55 : 0.3));
    this.joy = clamp(this.joy + like * 0.07, 0, 1);
    if (like < 0) this.anger = clamp(this.anger - (like * 0.22) / this.breed.mood.patience, 0, 1.2);
    if (zone === 'rump') this.lean[5] = Math.min(1, this.lean[5] + 0.45);
    if (HEAD_ZONES.has(zone)) this.blink(0.22);
    this.earTwitch[this.side > 0 ? 0 : 1] = 1;
  }

  speak(kind: Voice, len = { meow: 0.75, mew: 0.42, trill: 0.38, grumble: 0.9, hiss: 0.8, yawn: 1.9 }[kind]) {
    if (this.voice && this.voice.t < this.voice.len) return;
    this.voice = { kind, t: 0, len };
    this.say?.(kind, len);
  }

  private blink(len: number) {
    this.blinkAt = 0;
    this.blinkLen = len;
  }

  /** In a word, how it's going. */
  get mood(): string {
    const { zone } = this;
    if (this.body.walking) return '';
    if (this.anger > 0.75) return 'Had enough';
    if (this.anger > 0.38) return zone && LIKE[zone] < 0 ? `Not keen on ${zone === 'paw' ? 'having paws touched' : zone === 'tail' ? 'tail touching' : 'belly rubs'}` : 'Getting annoyed';
    if (zone && this.joy > 0.72) return 'In heaven';
    if (this.purr > 0.25) return 'Purring';
    if (zone) return this.joy > 0.12 ? 'Warming to you' : 'Sizing you up';
    return this.goalMood();
  }
  private goalMood() {
    return { stand: 'Up and about', sit: 'Waiting for a stroke', loaf: 'Loafing', sphinx: 'Taking it easy', side: 'Flopped' }[this.body.goal];
  }

  update(dt: number, touch: Touch | null, zone: Zone | null, eye: Vector3, pointer: Vector3 | null, calm: boolean) {
    const { breed, body, lean, extra } = this, { mood } = breed;
    this.time += dt;
    this.zone = zone;
    const near = (a: number, b: number, rate: number) => a + (b - a) * (1 - Math.exp(-dt * rate));
    const stand = body.mix.stand, lying = body.mix.side, low = body.mix.loaf + body.mix.sphinx + lying;

    // ---- feelings
    let likes = 0;
    if (touch && zone) {
      likes = LIKE[zone];
      if (zone === 'belly') likes += lying * (mood.patience - 0.75) * 0.9; // a trusting flopped cat allows it, some more than others
      if (zone === 'rump') likes -= mood.nerves * 0.35;
      const { speed } = touch;
      const gentle = speed < 2 ? 0.35 : Math.exp(-(((speed - 18) / (speed < 18 ? 26 : 34)) ** 2));
      let v = likes > 0 ? likes * gentle : likes * (0.5 + 0.5 * ss(1, 12, speed));
      if (!HEAD_ZONES.has(zone) && speed > 4 && touch.along < -0.35) v -= 0.55;
      v -= ss(65, 130, speed) * (0.4 + mood.nerves * 0.6);
      this.joy = clamp(this.joy + (v > 0 ? v * 0.26 * (1.1 - this.joy * 0.6) : v * 0.16) * dt, 0, 1);
      this.anger = clamp(this.anger + (v < 0 ? (-v * 0.42) / mood.patience : -0.10) * dt, 0, 1.25);
      this.petted += dt;
      this.alone = 0;
      this.liked = near(this.liked, clamp(v * 1.5, -1, 1), 3);
    } else {
      this.alone += dt;
      this.joy = Math.max(0, this.joy - dt * (this.alone < 2.5 ? 0.012 : 0.05));
      this.anger = Math.max(0, this.anger - dt * 0.09);
      this.petted = Math.max(0, this.petted - dt * 0.4);
      this.liked = near(this.liked, 0, 2);
    }
    this.purr = near(this.purr, body.walking ? 0 : ss(0.16, 0.5, this.joy) * (1 - ss(0.2, 0.5, this.anger)), 1.2);
    this.startle = Math.max(0, this.startle - dt * 2.6);
    if (!body.walking) this.decide(dt, zone);

    // ---- breath
    this.rate = near(this.rate, 0.34 + this.anger * 0.5 + (body.walking ? 0.5 : 0) + this.startle * 0.3, 0.8);
    this.phase += dt * this.rate;
    const p = this.phase % 1; // in for 45% of the cycle, out for the rest
    this.breathing = p < 0.45 ? Math.sin((p / 0.45) * Math.PI) : -Math.sin(((p - 0.45) / 0.55) * Math.PI);
    const full = p < 0.45 ? ss(0, 0.45, p) : 1 - ss(0.45, 1, p);
    this.breath = full * 0.34;

    // ---- reactions to the hand, in the cat's own frame
    const want = [0, 0, 0, 0, 0, 0];
    const joy = ss(0.05, 0.4, this.joy) * (1 - ss(0.25, 0.6, this.anger));
    if (touch && zone) {
      const h = touch.hit, dx = h.x - this.headAt.x, s = Math.sign(dx || 1);
      this.side = near(this.side, s, 6);
      const k = 0.35 + 0.65 * joy, on = ss(0, 0.35, touch.held) * k, S = this.side;
      if (zone === 'chin') { want[0] = -24 * on; want[2] = 5 * S * on; }
      else if (zone === 'cheek') { want[0] = -5 * on; want[1] = -9 * S * on; want[2] = 17 * S * on; want[3] = -8 * S * on; }
      else if (zone === 'ear') { want[0] = 5 * on; want[2] = 14 * S * on; want[3] = -6 * S * on; }
      else if (zone === 'forehead') { want[0] = -11 * on; want[3] = -2 * S * on; }
      else if (zone === 'nose') { want[0] = 8 * on; want[1] = -6 * S * on; }
      else if (zone === 'neck') { want[0] = -6 * on; want[3] = -5 * S * on; want[4] = 0.3 * on; }
      else if (zone === 'back' || zone === 'flank') { want[4] = (zone === 'back' ? 1 : 0.4) * on * ss(10, -6, h.rz); want[5] = on * ss(-1, -10, h.rz) * 0.7; want[0] = -5 * on; }
      else if (zone === 'rump') { want[5] = on; want[0] = -8 * on; }
    }
    const melt = calm ? 0.7 : 1;
    for (let i = 0; i < 6; i++) lean[i] = near(lean[i], want[i] * melt, i < 4 ? 5 : 4);

    // ---- where it's looking
    this.nextLook(eye, pointer, touch);
    const g = this.glance;
    this.look.x = near(this.look.x, g.x, 14);
    this.look.y = near(this.look.y, g.y, 14);
    this.look.z = near(this.look.z, g.z, 14);
    const lx = g.x - this.headAt.x, ly = g.y - this.headAt.y, lz = g.z - this.headAt.z;
    const bliss = ss(0.35, 0.75, this.joy) * (touch ? 1 : 0.4) * (1 - this.anger);
    let yaw = clamp((Math.atan2(lx, lz) * 180) / Math.PI, -72, 72), pitch = clamp((-Math.atan2(ly, Math.hypot(lx, lz)) * 180) / Math.PI, -34, 30);
    if (Math.abs(Math.atan2(lx, lz)) > 2.4) yaw = 0; // can't look straight behind
    const heed = (1 - bliss * 0.75) * (1 - lying * 0.72) * (body.walking ? 0.55 : 1);
    this.yaw = near(this.yaw, yaw * heed, body.walking ? 3 : 4.2);
    this.pitch = near(this.pitch, pitch * heed * 0.8, 4.2);
    const drift = (f: number, o: number) => Math.sin(this.time * f + o) * Math.sin(this.time * f * 0.37 + o * 2);

    const T = extra.turn;
    const { chest, hip } = body.bend, D = 180 / Math.PI, cb = clamp(chest * D, -58, 58), hb = clamp(hip * D, -50, 50);
    const arch = lean[4], lift = lean[5] * stand;
    const put = (i: number, p: number, y: number, r: number) => { T[i * 3] = p; T[i * 3 + 1] = y; T[i * 3 + 2] = r; };
    const headPitch = this.pitch + lean[0] + this.startle * 9 + drift(0.7, 1) * 1.6, headYaw = this.yaw + lean[1] + drift(0.5, 4) * 2.4, headRoll = lean[2] + drift(0.4, 2) * 1.6;
    put(0, -5 * arch * stand + 9 * lift, hb * 0.55, 0);
    put(1, -2 * arch, -hb * 0.3 + cb * 0.1, -lean[3] * 0.15);
    put(2, 5 * arch * stand - 6 * lift, -hb * 0.25 + cb * 0.25, -lean[3] * 0.15);
    put(3, 3 * arch * stand - 3 * lift, cb * 0.3, lean[3] * 0.2);
    put(4, headPitch * 0.22, headYaw * 0.26 + cb * 0.2, lean[3] * 0.6 + headRoll * 0.1);
    put(5, headPitch * 0.28, headYaw * 0.30, lean[3] * 0.5 + headRoll * 0.25);
    put(6, headPitch * 0.50, headYaw * 0.44, headRoll * 0.65);

    // ---- legs, hips and tail, on top of the body's own pose
    const P = this.pose;
    P.set(body.pose);
    P[POS + 1] += (0.5 * arch + 2.3 * lift) * stand - this.startle * 0.35 * stand;
    P[POS] += this.side * (arch + lift) * 0.5 * stand;
    this.knead = near(this.knead, !body.walking && this.joy > 0.74 && (body.mix.sphinx > 0.9 || body.mix.sit > 0.9) ? 1 : 0, 1.5);
    if (this.knead > 0.02)
      for (const l of [0, 1]) {
        const c = Math.sin(this.time * 5.2 + l * Math.PI), o = LEGS + l * LEG;
        P[o + 1] += Math.max(0, c) * 1.1 * this.knead;
        P[o + 2] += c * 0.5 * this.knead;
        P[o + 3] += Math.max(0, c) * 16 * this.knead;
      }
    if (zone === 'paw' && touch && !body.walking && touch.hit.rz > 0) this.withdraw = near(this.withdraw, 1, 6);
    else this.withdraw = near(this.withdraw, 0, 2.5);
    if (this.withdraw > 0.02) {
      const o = LEGS + (this.side > 0 ? 0 : 1) * LEG, w = this.withdraw * (1 - low * 0.6);
      P[o + 1] += 2.6 * w; P[o + 2] -= 2.2 * w; P[o + 3] += 34 * w; P[o + 6] += 40 * w;
    }
    const cross = ss(0.25, 0.8, this.anger);
    this.flick = Math.max(0, this.flick - dt * 1.5);
    this.tailUp = near(this.tailUp, body.walking ? (this.leaving ? 0.12 : 0.9) : Math.max(lift * 0.9, joy * stand * 0.7), 2.5);
    this.tailPhase += dt * (1.3 + cross * 7 + (body.walking ? 2.5 : 0));
    for (let i = 0; i < 9; i++) {
      const o = TAIL + i * 3, tip = (i / 8) ** 1.5;
      const wave = Math.sin(this.tailPhase - i * 0.55);
      P[o + 1] += wave * (1.1 + cross * 9) * stand * (0.3 + tip) + (1 - stand) * tip * (wave * (1.5 + cross * 15) + this.flick * 26 * Math.sin(this.time * 11 - i * 0.7));
      P[o] += this.tailUp * stand * [74, 24, 6, -4, -9, -13, -16, -18, -18][i] + (1 - stand) * tip * (this.flick * 9 + cross * 5 * Math.max(0, wave));
    }

    // ---- ears
    this.nextEar -= dt;
    if (this.nextEar < 0) {
      this.nextEar = 1.8 + Math.random() * 6;
      const e = Math.random() < 0.5 ? 0 : 1;
      if (Math.random() < 0.4) this.earTwitch[e] = 1;
      else this.earAim[e] = (Math.random() * 2 - 0.7) * 26;
      if (Math.random() < 0.3) this.flick = 1;
    }
    for (const e of [0, 1]) {
      const s = e ? -1 : 1;
      const touched = zone === 'ear' && Math.sign(this.side || 1) === s && touch ? 1 : 0;
      const goal = -ss(0.2, 0.75, this.anger) - 0.35 * joy * (touch ? 1 : 0.5) - (zone === 'forehead' && touch ? 0.35 : 0) + (1 - joy) * 0.25;
      this.ears[e] = near(this.ears[e], clamp(goal - touched * 0.25, -1, 1), 5);
      this.earTwitch[e] = Math.max(0, this.earTwitch[e] - dt * 4.5);
      if (touched && touch!.speed > 3 && Math.random() < dt * 1.6) this.earTwitch[e] = 1;
      const back = Math.max(0, -this.ears[e]), up = Math.max(0, this.ears[e]), tw = Math.sin(this.earTwitch[e] * 14) * this.earTwitch[e];
      this.earAim[e] *= Math.exp(-dt * 0.25);
      extra.ears[e * 3] = back * -10 + up * 5 + tw * 8;
      extra.ears[e * 3 + 1] = s * (back * 48 - up * 5 + tw * 22) + this.earAim[e] * (1 - back);
      extra.ears[e * 3 + 2] = -s * (back * 30 - up * 3 + tw * 7);
    }

    // ---- eyes
    this.nextBlink -= dt;
    if (this.nextBlink < 0) {
      this.nextBlink = 2.5 + Math.random() * 6;
      const fond = this.joy > 0.2 && this.atCamera && Math.random() < 0.6;
      this.blink(fond ? 1.7 : 0.17); // a slow blink is a cat's smile
    }
    let lid = 0;
    if (this.blinkAt >= 0) {
      this.blinkAt += dt;
      const t = this.blinkAt / this.blinkLen;
      lid = t < 0.4 ? ss(0, 0.4, t) : 1 - ss(0.55, 1, t);
      if (t >= 1) this.blinkAt = -1;
    }
    const shut = this.voice?.kind === 'yawn' ? ss(0.15, 0.4, this.voice.t / this.voice.len) * (1 - ss(0.8, 1, this.voice.t / this.voice.len)) : 0;
    const relaxed = 0.10 + 0.22 * low * (1 - Math.min(1, this.startle * 2));
    const pleasure = bliss * (HEAD_ZONES.has(zone ?? 'back') && touch ? 0.96 : 0.62);
    this.squint = near(this.squint, clamp(Math.max(relaxed + pleasure, zone === 'nose' ? 0.7 : 0) - cross * 0.25 - this.startle * 0.2, 0, 1), 3.2);
    this.blinkL = this.blinkR = Math.max(lid, this.squint, shut);
    // an eye closes when fingers come close to it
    if (touch && zone && (zone === 'cheek' || zone === 'forehead')) {
      const hx = touch.hit.rx, hy = touch.hit.ry - 29.2, d = Math.hypot(Math.abs(hx) - 1.9, hy);
      const c = ss(2.6, 1.2, d);
      if (hx > 0) this.blinkL = Math.max(this.blinkL, c); else this.blinkR = Math.max(this.blinkR, c);
    }
    this.pupil = near(this.pupil, clamp(0.40 + cross * 0.45 + this.startle * 0.4 + this.joy * 0.12 + drift(0.23, 7) * 0.06, 0.2, 1), 3);

    // ---- voice
    let jaw = 0;
    if (this.voice) {
      const v = this.voice;
      v.t += dt;
      const t = v.t / v.len;
      if (t >= 1) this.voice = null;
      else if (v.kind === 'yawn') jaw = ss(0.08, 0.45, t) * (1 - ss(0.7, 1, t)) * 1.55;
      else if (v.kind === 'hiss') jaw = ss(0, 0.12, t) * (1 - ss(0.75, 1, t)) * 0.75;
      else if (v.kind === 'trill' || v.kind === 'grumble') jaw = 0.05;
      else jaw = Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.7 * (v.kind === 'mew' ? 0.35 : 0.62);
    }
    this.jaw = near(this.jaw, jaw, 22);
    P[54] = this.jaw;
    if (jaw > 0.9) T[18] -= (jaw - 0.9) * 26; // the head tips back into a yawn
  }
  private withdraw = 0;
  leaving = false;

  /** Where the head was last frame, so looking and leaning start from the right place. */
  head(x: number, y: number, z: number) {
    this.headAt.set(x, y, z);
  }

  private nextLook(eye: Vector3, pointer: Vector3 | null, touch: Touch | null) {
    const wary = this.anger > 0.35 || this.startle > 0.4;
    if (touch && (wary || touch.held < 0.5) && !HEAD_ZONES.has(this.zone ?? 'chin')) {
      this.glance.set(touch.hit.x + touch.hit.nx * 6, touch.hit.y + touch.hit.ny * 6, touch.hit.z + touch.hit.nz * 6);
      this.atCamera = false;
      this.glanceUntil = this.time + 0.4;
      return;
    }
    if (this.time > this.glanceUntil) {
      this.glanceUntil = this.time + 1.6 + Math.random() * 4.5;
      this.atCamera = Math.random() < (this.joy > 0.25 ? 0.8 : 0.58);
      if (!this.atCamera) {
        const a = (Math.random() - 0.5) * 2.1, up = Math.random();
        this.glance.set(Math.sin(a) * 160, up < 0.35 ? 2 : 25 + up * 45, Math.cos(a) * 160);
      }
      if (Math.random() < 0.3) this.earTwitch[Math.random() < 0.5 ? 0 : 1] = 0.8;
    }
    if (pointer && !touch) this.glance.copy(pointer);
    else if (this.atCamera) this.glance.copy(eye);
  }

  /** Every so often, do something of its own accord. */
  private decide(dt: number, zone: Zone | null) {
    const { body, breed } = this, { mood } = breed, goal = body.goal;
    // a hand at the base of the tail gets a cat to its feet, bottom first
    if (zone === 'rump' && this.joy > 0.24 && goal !== 'stand' && goal !== 'side' && this.liked > 0.2 && this.petted > 1.5) body.go('stand');
    this.stood = goal === 'stand' && !zone ? this.stood + dt : 0;
    if (this.stood > 5) { body.go(pick<PoseName>([['sit', 3], ['loaf', 1], ['sphinx', 1]])); this.stood = 0; this.nextThought = 10 + Math.random() * 10; }

    if (this.anger >= 1) {
      this.speak(mood.nerves > 0.45 || Math.random() < 0.35 ? 'hiss' : 'grumble');
      this.flick = 1;
      this.anger = 0.45;
      this.joy *= 0.4;
      this.onHuff?.();
      return;
    }
    this.nextVoice -= dt * (0.4 + mood.chatty * 0.6);
    if (this.nextVoice < 0) {
      this.nextVoice = 14 + Math.random() * 22;
      if (this.joy < 0.5 && this.alone > 4) { this.atCamera = true; this.glanceUntil = this.time + 2.5; this.speak(Math.random() < 0.6 ? 'meow' : 'mew'); }
      else if (zone && this.joy > 0.3) this.speak('trill');
    }
    if (!body.settled) return;
    this.nextThought -= dt * (zone ? 1.35 : 1);
    if (this.nextThought > 0) return;
    this.nextThought = 11 + Math.random() * 15;
    const trust = this.joy * mood.patience;
    const choice = pick<PoseName>([
      ['sit', goal === 'sit' ? 0.1 : 1.2 - this.joy * 0.6],
      ['loaf', goal === 'loaf' ? 0.1 : 0.8],
      ['sphinx', goal === 'sphinx' ? 0.1 : 0.9 + this.joy],
      ['side', goal === 'side' ? 0.6 : goal === 'sphinx' ? trust * 2.6 : trust * 0.8],
      ['stand', 0.22 + mood.nerves * 0.4],
    ]);
    if ((choice === 'loaf' || choice === 'side') && Math.random() < 0.45) this.speak('yawn');
    body.go(choice, 0.85 + mood.nerves * 0.35);
  }
  /** It's had enough: get up and walk it off. */
  onHuff?: () => void;
}
