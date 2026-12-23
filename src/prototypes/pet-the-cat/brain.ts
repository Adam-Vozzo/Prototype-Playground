/**
 * What the cat feels and how it shows it. Touch arrives as a place, a speed and a direction; out
 * come head tilts, ears, tail, eyes, breathing, and now and then a decision to do something else.
 */
import { Vector3 } from 'three';
import { turn, type Body, type PoseName } from './body.ts';
import type { Breed } from './breeds';
import { LEG, LEGS, POS, POSE_SIZE, ROT, TAIL, type Extra, type Pose } from './rig.ts';
import type { Hit } from './skin';
import { Habits } from './habits.ts';
import { Tail } from './tail.ts';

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

/** Moves the way a muscle does rather than a servo: it eases off, eases in, and never snaps back. */
class Spring {
  x = 0;
  private v = 0;
  to(goal: number, quick: number, dt: number) {
    const d = this.x - goal, e = Math.exp(-quick * dt), t = (this.v + quick * d) * dt;
    this.x = goal + (d + t) * e;
    this.v = (this.v - quick * t) * e;
    return this.x;
  }
}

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
  rate = 0.42;

  joy = 0;
  anger = 0;
  purr = 0;
  zone: Zone | null = null;
  /** Seconds since anyone last touched it. */
  alone = 99;
  /**
   * Strokes come one after another with the finger lifting in between. To a cat that's one long
   * fuss, not a string of surprises, so the hand stays with it for a moment after it leaves.
   */
  private hand = 0;
  /** Seconds this fuss has been going on, lifted fingers and all. */
  private fuss = 0;
  private felt: Zone | null = null;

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
  private yaw = new Spring();
  private pitch = new Spring();
  private leaning = Array.from({ length: 6 }, () => new Spring());
  private guard = [0, 0]; // each eye, closing as fingers come near
  private lean = new Float32Array(6); // head pitch, yaw, roll; neck roll; body arch; rump lift
  private side = 0;
  private ears = [0, 0]; // −1 pinned back … 1 pricked
  private earTwitch = [0, 0];
  private earAim = [0, 0];
  private nextEar = 3;
  private flick = 0;
  private tailUp = 0;
  private tail = new Tail();
  readonly habits = new Habits();
  private faced = 0;
  private turning = 0;
  private voice: { kind: Voice; t: number; len: number } | null = null;
  private nextVoice = 16;
  private knead = 0;
  private startle = 0;
  private liked = 0;
  private petted = 0;
  private stood = 0;
  private limber = true;
  private nextWash = 9;
  private shift = { to: 0, x: 0, until: 0 };
  private headAt = new Vector3(0, 30, 12);

  private body: Body;

  constructor(body: Body) {
    this.body = body;
  }

  /** A different cat walks in. */
  become(b: Breed) {
    this.breed = b;
    this.joy = this.anger = this.purr = this.petted = this.hand = this.fuss = 0;
    this.alone = 99;
    this.felt = null;
    this.nextThought = 12 + Math.random() * 8;
    this.nextVoice = 9 + Math.random() * 10;
    this.nextWash = 6 + Math.random() * 8;
    this.voice = null;
  }

  /** A quick tap rather than a stroke. */
  pat(zone: Zone) {
    const like = LIKE[zone];
    // the first tap is a surprise; the ones after it aren't
    this.startle = Math.min(1, this.startle + (HEAD_ZONES.has(zone) ? 0.5 : 0.3) * (1 - 0.8 * ss(0, 2.5, this.fuss)));
    this.joy = clamp(this.joy + like * 0.07, 0, 1);
    if (like < 0) this.anger = clamp(this.anger - (like * 0.22) / this.breed.mood.patience, 0, 1.2);
    if (zone === 'rump') this.leaning[5].x = Math.min(1, this.leaning[5].x + 0.3);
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
    if (this.habits.doing) return this.habits.doing === 'wash' ? 'Having a wash' : 'Having a stretch';
    return { stand: 'Up and about', sit: 'Waiting for a stroke', loaf: 'Loafing', sphinx: 'Taking it easy', side: 'Flopped' }[this.body.goal];
  }

  update(dt: number, touch: Touch | null, zone: Zone | null, eye: Vector3, pointer: Vector3 | null, calm: boolean) {
    const { breed, body, lean, extra } = this, { mood } = breed;
    this.time += dt;
    this.zone = zone;
    const near = (a: number, b: number, rate: number) => a + (b - a) * (1 - Math.exp(-dt * rate));
    const stand = body.mix.stand, lying = body.mix.side, low = body.mix.loaf + body.mix.sphinx + lying;

    // ---- the hand
    const newcomer = !!touch && !this.fuss;
    if (touch) { this.fuss += dt; this.felt = zone ?? this.felt; }
    else if (this.alone > 2.6) { this.fuss = 0; this.felt = null; }
    this.hand = touch ? near(this.hand, 1, 4) : near(this.hand, this.alone < 1.1 ? 0.8 : 0, 1.8);
    const { hand, felt } = this;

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
    // a purr builds slowly, carries on for a few seconds after the last stroke, then dies away
    const purr = body.walking ? 0 : ss(0.16, 0.5, this.joy) * (1 - ss(0.2, 0.5, this.anger)) * (1 - ss(1.5, 5.5, this.alone));
    this.purr = near(this.purr, purr, purr > this.purr ? 0.7 : body.walking ? 2 : 1.1);
    if (!purr && this.purr < 0.01) this.purr = 0;
    this.startle = Math.max(0, this.startle - dt * 2.6);
    if (!body.walking) this.decide(dt, zone, calm);

    // ---- breath
    this.rate = near(this.rate, 0.34 + this.anger * 0.5 + (body.walking ? 0.5 : 0) + this.startle * 0.3, 0.8);
    this.phase += dt * this.rate;
    const p = this.phase % 1; // in for 45% of the cycle, out for the rest
    const full = p < 0.45 ? ss(0, 0.45, p) : 1 - ss(0.45, 1, p);
    this.breath = full * 0.34;

    // ---- reactions to the hand, in the cat's own frame
    const want = [0, 0, 0, 0, 0, 0];
    const joy = ss(0.05, 0.4, this.joy) * (1 - ss(0.25, 0.6, this.anger));
    if (touch) this.side = near(this.side, clamp((touch.hit.x - this.headAt.x) / 1.4, -1, 1), 2.6);
    if (felt) {
      const zone = felt, on = hand * ss(0, 0.5, this.fuss) * (0.35 + 0.65 * joy), S = this.side;
      if (touch) this.along = near(this.along, touch.hit.rz, 5);
      if (zone === 'chin') { want[0] = -24 * on; want[2] = 5 * S * on; }
      else if (zone === 'cheek') { want[0] = -5 * on; want[1] = -9 * S * on; want[2] = 17 * S * on; want[3] = -8 * S * on; }
      else if (zone === 'ear') { want[0] = 5 * on; want[2] = 14 * S * on; want[3] = -6 * S * on; }
      else if (zone === 'forehead') { want[0] = -11 * on; want[3] = -2 * S * on; }
      else if (zone === 'nose') { want[0] = 8 * on; want[1] = -6 * S * on; }
      else if (zone === 'neck') { want[0] = -6 * on; want[3] = -5 * S * on; want[4] = 0.3 * on; }
      else if (zone === 'back' || zone === 'flank') { want[4] = (zone === 'back' ? 1 : 0.4) * on * ss(10, -6, this.along); want[5] = on * ss(-1, -10, this.along) * 0.7; want[0] = -5 * on; }
      else if (zone === 'rump') { want[5] = on; want[0] = -8 * on; }
    }
    const melt = calm ? 0.7 : 1;
    for (let i = 0; i < 6; i++) lean[i] = this.leaning[i].to(want[i] * melt, i < 4 ? 4.6 : 4, dt);

    // ---- where it's looking
    this.nextLook(eye, pointer, touch, newcomer);
    const g = this.glance;
    this.look.x = near(this.look.x, g.x, 14);
    this.look.y = near(this.look.y, g.y, 14);
    this.look.z = near(this.look.z, g.z, 14);
    const lx = g.x - this.headAt.x, ly = g.y - this.headAt.y, lz = g.z - this.headAt.z;
    const bliss = ss(0.35, 0.75, this.joy) * (0.4 + 0.6 * hand) * (1 - this.anger);
    const behind = Math.abs(Math.atan2(lx, lz)); // can't look straight behind
    const over = this.regarding > 0 ? 92 : 72; // though for a look back over the shoulder it'll make an effort
    const yaw = clamp((Math.atan2(lx, lz) * 180) / Math.PI, -over, over) * (over > 72 ? 1 : 1 - ss(1.95, 2.5, behind)), pitch = clamp((-Math.atan2(ly, Math.hypot(lx, lz)) * 180) / Math.PI, -34, 30);
    // while it's being stroked it can't be bothered to look round at every little thing
    const heed = (1 - bliss * 0.75) * (1 - lying * 0.72) * (1 - hand * 0.35) * (body.walking ? (this.regarding > 0 ? 1 : 0.3) : 1);
    this.regarding = Math.max(0, this.regarding - dt);
    const quick = this.startle > 0.4 || this.anger > 0.5 ? 8 : body.walking ? (this.regarding > 0 ? 4.5 : 2.8) : 4.4 - 1.6 * Math.max(bliss, hand * 0.6);
    const { habits } = this;
    if (touch || body.walking || this.leaving || body.goal !== (habits.doing === 'stretch' ? 'stand' : 'sit')) habits.stop();
    habits.update(dt);
    const busy = 1 - 0.9 * habits.weight;
    this.yaw.to(yaw * heed, quick, dt);
    this.pitch.to(pitch * heed * 0.8, quick, dt);
    const drift = (f: number, o: number) => Math.sin(this.time * f + o) * Math.sin(this.time * f * 0.37 + o * 2);

    const T = extra.turn;
    const { chest, hip } = body.bend, D = 180 / Math.PI, cb = clamp(chest * D, -58, 58), hb = clamp(hip * D, -50, 50);
    const arch = lean[4], lift = lean[5] * stand;
    const put = (i: number, p: number, y: number, r: number) => { T[i * 3] = p; T[i * 3 + 1] = y; T[i * 3 + 2] = r; };
    // on the move the head rides low, level and still while everything behind it sways
    this.stroll = near(this.stroll, body.walking ? ss(4, 40, body.speed) : 0, 3);
    const w = this.stroll, sc = body.sway.chest * D, sh = body.sway.hip * D, tilt = (body.pose[ROT + 2] - body.lib.stand[ROT + 2]) * stand;
    const headPitch = this.pitch.x * busy + habits.head[0] + lean[0] + this.startle * 7 + drift(0.7, 1) * 1.6 - 3 * w, headYaw = this.yaw.x * busy + habits.head[1] + lean[1] + drift(0.5, 4) * 2.4 - sc * 0.75, headRoll = habits.head[2] + lean[2] + drift(0.4, 2) * 1.6 - tilt;
    put(0, -5 * arch * stand + 9 * lift, hb * 0.55 + sh * 0.6, 0);
    put(1, -2 * arch, -hb * 0.3 + cb * 0.1 - sh * 0.35, -lean[3] * 0.15);
    put(2, 5 * arch * stand - 6 * lift, -hb * 0.25 + cb * 0.25 - sh * 0.25 + sc * 0.35, -lean[3] * 0.15 - tilt * 0.5);
    put(3, 3 * arch * stand - 3 * lift, cb * 0.3 + sc * 0.4, lean[3] * 0.2 - tilt * 0.6);
    put(4, headPitch * 0.22 + 20 * w, headYaw * 0.26 + cb * 0.2, lean[3] * 0.6 + headRoll * 0.1);
    put(5, headPitch * 0.28 + 11 * w, headYaw * 0.30, lean[3] * 0.5 + headRoll * 0.25);
    put(6, headPitch * 0.50 - 32 * w, headYaw * 0.44, headRoll * 0.65);

    // ---- legs, hips and tail, on top of the body's own pose
    const P = this.pose;
    P.set(body.pose);
    P[POS + 1] += (0.5 * arch + 2.3 * lift) * stand - this.startle * 0.35 * stand;
    P[POS] += this.side * (arch + lift) * 0.5 * stand;
    // the last of its weight sinks in after everything else has stopped
    if (!body.walking) P[POS + 1] -= 0.32 * Math.exp(-body.since * 4.5) * Math.sin(body.since * 9) * (stand > 0.5 ? 0.6 : 1);
    // and it never stands or sits quite evenly for long
    const { shift } = this;
    if (this.time > shift.until) { shift.until = this.time + 3 + Math.random() * 5; shift.to = (Math.random() - 0.5) * 2; }
    shift.x = near(shift.x, body.walking ? 0 : shift.to * (calm ? 0.4 : 1), 1.3);
    P[POS] += shift.x * (0.62 * stand + 0.3 * body.mix.sit);
    P[ROT + 2] -= shift.x * (2.3 * stand + 0.9 * body.mix.sit);
    P[POS + 2] += drift(0.31, 5) * 0.35 * stand;
    this.knead = near(this.knead, !body.walking && this.joy > 0.74 && (body.mix.sphinx > 0.9 || body.mix.sit > 0.9) ? 1 : 0, 1.5);
    if (this.face) habits.apply(P, this.face);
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
    // up like a flag on the move, up in greeting when it's pleased, and otherwise as the mood takes it
    this.tailUp = near(this.tailUp, body.walking ? (this.leaving ? 0.94 : 1) : Math.max(lift, joy, 0.42), 2.2);
    const facing = turn(body.heading - this.faced);
    this.turning = near(this.turning, dt > 0 && Math.abs(facing) < 0.6 ? facing / dt : 0, 8);
    this.faced = body.heading;
    this.tail.update(dt, {
      stand, lying: body.mix, carry: this.tailUp, beat: body.phase * Math.PI * 2, stride: body.stepping, hips: sh, turning: this.turning,
      cross, flick: this.flick, calm,
    });
    for (let i = 0; i < 9; i++) {
      P[TAIL + i * 3] += this.tail.pitch[i];
      P[TAIL + i * 3 + 1] += this.tail.yaw[i];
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
      const goal = -ss(0.2, 0.75, this.anger) - 0.35 * joy * (0.5 + 0.5 * hand) - (felt === 'forehead' ? 0.35 * hand : 0) + (1 - joy) * 0.25;
      this.ears[e] = near(this.ears[e], clamp(goal - touched * 0.25, -1, 1), 3.5);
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
    const pleasure = bliss * (0.62 + (felt && HEAD_ZONES.has(felt) ? 0.34 * hand : 0));
    this.squint = near(this.squint, clamp(Math.max(relaxed + pleasure, felt === 'nose' ? 0.7 * hand : 0) - cross * 0.25 - this.startle * 0.2, 0, 1), 3.2);
    this.blinkL = this.blinkR = Math.max(lid, this.squint, shut);
    // an eye closes when fingers come close to it, and takes its time opening again
    const shy = [0, 0];
    if (touch && zone && (zone === 'cheek' || zone === 'forehead')) {
      const hx = touch.hit.rx, hy = touch.hit.ry - 29.2, d = Math.hypot(Math.abs(hx) - 1.9, hy);
      shy[hx > 0 ? 0 : 1] = ss(2.6, 1.2, d);
    }
    for (const e of [0, 1]) this.guard[e] = near(this.guard[e], shy[e], shy[e] > this.guard[e] ? 16 : 2.4);
    this.blinkL = Math.max(this.blinkL, this.guard[0]);
    this.blinkR = Math.max(this.blinkR, this.guard[1]);
    // nor does it want its own paw in its eye
    if (habits.side > 0) this.blinkL = Math.max(this.blinkL, habits.wink);
    else this.blinkR = Math.max(this.blinkR, habits.wink);
    this.pupil = near(this.pupil, clamp(0.40 + cross * 0.45 + this.startle * 0.4 + this.joy * 0.12 + drift(0.23, 7) * 0.06, 0.2, 1), 3);

    // ---- voice
    let jaw = habits.mouth;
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
  private stroll = 0;
  private along = 0;
  private regarding = 0;
  leaving = false;
  /** Carries a point of the head at rest to where it was last frame. */
  face?: (x: number, y: number, z: number, out: { x: number; y: number; z: number }) => { x: number; y: number; z: number };

  /** Spare whoever's watching a look, for a moment. */
  regard(seconds: number) {
    this.regarding = seconds;
    this.atCamera = true;
    this.glanceUntil = this.time + seconds;
  }

  /** Where the head was last frame, so looking and leaning start from the right place. */
  head(x: number, y: number, z: number) {
    this.headAt.set(x, y, z);
  }

  private nextLook(eye: Vector3, pointer: Vector3 | null, touch: Touch | null, newcomer: boolean) {
    // it turns to see whose hand it is once, not at every stroke; after that only if it minds
    const wary = this.anger > 0.4 && this.time > this.glanceUntil;
    if (touch && (newcomer || wary) && !HEAD_ZONES.has(this.zone ?? 'chin')) {
      this.glance.set(touch.hit.x + touch.hit.nx * 6, touch.hit.y + touch.hit.ny * 6, touch.hit.z + touch.hit.nz * 6);
      this.atCamera = false;
      this.glanceUntil = this.time + 1.1 + Math.random() * 0.6;
      return;
    }
    if (this.time > this.glanceUntil) {
      this.glanceUntil = this.time + (this.fuss ? 4 : 1.8) + Math.random() * 4.5;
      this.atCamera = Math.random() < (this.joy > 0.25 ? 0.8 : 0.58);
      if (!this.atCamera) {
        const a = (Math.random() - 0.5) * 2.1, up = Math.random();
        this.glance.set(Math.sin(a) * 160, up < 0.35 ? 2 : 25 + up * 45, Math.cos(a) * 160);
      }
      if (!this.fuss && Math.random() < 0.3) this.earTwitch[Math.random() < 0.5 ? 0 : 1] = 0.8;
    }
    if (pointer && !this.fuss) this.glance.copy(pointer);
    else if (this.atCamera) this.glance.copy(eye);
  }

  /** Every so often, do something of its own accord. */
  private decide(dt: number, zone: Zone | null, calm: boolean) {
    const { body, breed, habits } = this, { mood } = breed, goal = body.goal;
    // a hand at the base of the tail gets a cat to its feet, bottom first
    if (zone === 'rump' && this.joy > 0.24 && goal !== 'stand' && goal !== 'side' && this.liked > 0.2 && this.petted > 1.5) body.go('stand');
    this.stood = goal === 'stand' && !zone ? this.stood + dt : 0;
    // up after a rest: time for a good long stretch
    if (goal !== 'stand') this.limber = false;
    else if (!this.limber && body.settled && !this.leaving) {
      this.limber = true;
      if (!zone && !calm && this.alone > 1 && Math.random() < 0.8) { habits.start('stretch'); if (Math.random() < 0.4) this.speak('yawn'); }
    }
    if (this.stood > 7) { body.go(pick<PoseName>([['sit', 3], ['loaf', 1], ['sphinx', 1]])); this.stood = 0; this.nextThought = 10 + Math.random() * 10; }

    if (this.anger >= 1) {
      this.speak(mood.nerves > 0.45 || Math.random() < 0.35 ? 'hiss' : 'grumble');
      this.flick = 1;
      this.anger = 0.45;
      this.joy *= 0.4;
      this.limber = true; // no stretching on the way out of a huff
      this.onHuff?.();
      return;
    }
    if (habits.doing) return;
    this.nextVoice -= dt * (0.4 + mood.chatty * 0.6);
    if (this.nextVoice < 0) {
      this.nextVoice = 14 + Math.random() * 22;
      if (this.joy < 0.5 && this.alone > 4) { this.atCamera = true; this.glanceUntil = this.time + 2.5; this.speak(Math.random() < 0.6 ? 'meow' : 'mew'); }
      else if (zone && this.joy > 0.3) this.speak('trill');
    }
    if (!body.settled) return;
    // left to itself, a sitting cat washes
    if (goal === 'sit' && !zone && this.alone > 5 && !calm) {
      this.nextWash -= dt;
      if (this.nextWash < 0) { this.nextWash = 16 + Math.random() * 22; habits.start('wash'); return; }
    }
    this.nextThought -= dt * (zone ? 1.35 : 1);
    if (this.nextThought > 0) return;
    this.nextThought = 11 + Math.random() * 15;
    const trust = this.joy * mood.patience;
    const choice = pick<PoseName>([
      ['sit', goal === 'sit' ? 0.1 : 1.2 - this.joy * 0.6],
      ['loaf', goal === 'loaf' ? 0.1 : 0.8],
      ['sphinx', goal === 'sphinx' ? 0.1 : 0.9 + this.joy],
      ['side', goal === 'side' ? 0.6 : goal === 'sphinx' ? trust * 2.6 : trust * 0.8],
      ['stand', goal === 'stand' ? 0.1 : 0.45 + mood.nerves * 0.4],
    ]);
    if ((choice === 'loaf' || choice === 'side') && Math.random() < 0.45) this.speak('yawn');
    body.go(choice, 0.85 + mood.nerves * 0.35);
  }
  /** It's had enough: get up and walk it off. */
  onHuff?: () => void;
}
