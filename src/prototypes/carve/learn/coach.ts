import type { Point } from '../pose.worker.ts';
import { FORMS, type Form, type FormName } from './forms.ts';

/**
 * Watches your joints and says what to move. No drawing and no page in here, so it can be tested
 * with made-up bodies (scripts/test-carve-coach.mjs).
 *
 * Everything is measured in the mirrored picture you see on screen: x to the right, y down. You are
 * either facing the camera with an imaginary board running left to right, or side-on with its nose
 * pointing at the screen. Each set of moves starts with you standing tall, so bends and leans are
 * compared with your own body rather than an average one.
 */
export type Face = 'front' | 'side';
export type CheckId = 'apart' | 'bend' | 'upright' | 'tall' | 'hands' | 'low' | 'tuck' | 'middle' | 'forward' | 'point' | 'sit' | 'toes' | 'flat' | 'look' | 'heelside' | 'toeside' | 'stand';
export type CueId =
  | 'lost' | 'feet' | 'near' | 'far' | 'face' | 'turn' | 'swap' | 'tall0' | 'wider' | 'closer' | 'bend' | 'rise' | 'chest' | 'level' | 'hands' | 'lower' | 'fists' | 'front' | 'back'
  | 'point' | 'sit' | 'press' | 'flatten' | 'look' | 'heels' | 'toes' | 'stand';
export type Part = 'ankles' | 'knees' | 'hips' | 'shoulders' | 'hands' | 'fronthand' | 'head' | 'body';
export type Way = 'up' | 'down' | 'out' | 'in' | 'toes' | 'heels' | 'nose' | 'tail';

export interface Cue { id: CueId; text: string; why: string; part?: Part; way?: Way }
export interface Move {
  face: Face;
  /** What the coach says as the move begins. */
  title: string;
  hint: string;
  form: FormName;
  from?: FormName;
  checks: CheckId[];
  /** Seconds to hold it once everything is right. */
  hold: number;
}

/** Everything measured from one picture. Angles in degrees. */
export interface Reading {
  seen: boolean;
  feet: boolean;
  /** Height of the body as a share of the picture. */
  size: number;
  facing: Face;
  /** Side-on with the wrong shoulder towards the screen, or facing away. */
  wrongWay: boolean;
  still: number;
  knee: number;
  back: number;
  lean: number;
  width: number;
  shift: number;
  hips: number;
  /** Where your weight sits over the board: negative on the heels, positive on the toes. */
  edge: number;
  looking: boolean;
  outFront: number;
  outBack: number;
  handFront: number;
  handBack: number;
  tucked: boolean;
  handsUp: boolean;
}
export interface XY { x: number; y: number }
export interface Joints { head: XY; shoulders: [XY, XY]; elbows: [XY, XY]; hands: [XY, XY]; hips: [XY, XY]; knees: [XY, XY]; ankles: [XY, XY] }

const L = { nose: 0, earL: 7, earR: 8, shoulderL: 11, shoulderR: 12, elbowL: 13, elbowR: 14, wristL: 15, wristR: 16, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankleL: 27, ankleR: 28, heelL: 29, heelR: 30, toeL: 31, toeR: 32 };
const DEG = 180 / Math.PI;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mid = (a: XY, b: XY): XY => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y);
/** Prefer whichever side of the body the camera can see. */
const seenMid = (a: XY & { v: number }, b: XY & { v: number }): XY => {
  const wa = a.v ** 3 + 1e-3;
  const wb = b.v ** 3 + 1e-3;
  return { x: (a.x * wa + b.x * wb) / (wa + wb), y: (a.y * wa + b.y * wb) / (wa + wb) };
};

/** Your own proportions, measured while you stand tall. `tilt` is how far a crooked screen leans you along the board, per unit of height. */
export interface Ref { leg: number; torso: number; shoulder: number; body: number; hipGap: number; ankleGap: number; hipDx: number; shoulderDx: number; back: number; tilt: number }

const CUES: Record<CueId, (o: { side: string; foot: string }) => Omit<Cue, 'id'>> = {
  lost: () => ({ text: 'Step into the picture', why: 'Stand 2 to 3 metres from the screen.' }),
  feet: () => ({ text: 'Step back until I can see your feet', why: 'Or tip the screen down a little.' }),
  near: () => ({ text: 'Step back a little', why: 'I need some room above your head.' }),
  far: () => ({ text: 'Come a little closer', why: 'You are too small for me to read well.' }),
  face: () => ({ text: 'Turn to face me', why: 'Square on, as if the board ran left to right under you.' }),
  turn: ({ side }) => ({ text: 'Turn side-on', why: `Point your ${side} shoulder at the screen, as if the board did too.` }),
  swap: ({ side }) => ({ text: 'Turn the other way', why: `Your ${side} shoulder should be nearest the screen.` }),
  tall0: () => ({ text: 'Stand up tall and still', why: 'I am measuring you, so I can tell when you bend.' }),
  wider: () => ({ text: 'Step your feet wider', why: 'A little wider than your shoulders. A wide base is hard to tip over.', part: 'ankles', way: 'out' }),
  closer: () => ({ text: 'Bring your feet in', why: 'Just wider than your shoulders is plenty.', part: 'ankles', way: 'in' }),
  bend: () => ({ text: 'Bend your knees more', why: 'Let your hips sink straight down, as if a chair were just below you.', part: 'hips', way: 'down' }),
  rise: () => ({ text: 'Come up a little', why: 'Soft knees, not a full squat.', part: 'hips', way: 'up' }),
  chest: () => ({ text: 'Lift your chest', why: 'Bend at the knees and keep your back long.', part: 'shoulders', way: 'up' }),
  level: () => ({ text: 'Stand in the middle', why: 'Same weight on both feet, shoulders level.', part: 'shoulders' }),
  hands: () => ({ text: 'Hands out to the sides', why: 'Low and wide, one over each end of the board.', part: 'hands', way: 'out' }),
  lower: () => ({ text: 'Get lower', why: 'The closer you are to the snow, the softer the landing.', part: 'hips', way: 'down' }),
  fists: () => ({ text: 'Fists in to your chest', why: 'Hands that reach out are how wrists get hurt.', part: 'hands', way: 'in' }),
  front: ({ foot }) => ({ text: 'Slide your hips over your front foot', why: `That is your ${foot} foot. Bend that knee a bit more.`, part: 'hips', way: 'nose' }),
  back: () => ({ text: 'Come back to the middle', why: 'Same weight on both feet.', part: 'hips', way: 'tail' }),
  point: ({ side }) => ({ text: 'Point where you want to go', why: `Reach your ${side} hand out along the board, about chest high.`, part: 'fronthand', way: 'nose' }),
  sit: () => ({ text: 'Push your hips back', why: 'Like sitting into a chair. Feel your weight move to your heels.', part: 'hips', way: 'heels' }),
  press: () => ({ text: 'Press your hips forward', why: 'Shins into your boots, weight on the balls of your feet.', part: 'hips', way: 'toes' }),
  flatten: () => ({ text: 'Back over the middle', why: 'Weight on your whole foot, so the board lies flat.', part: 'hips' }),
  look: ({ side }) => ({ text: 'Look at me', why: `Turn your head over your ${side} shoulder. Your eyes lead the board.`, part: 'head' }),
  heels: () => ({ text: 'Lean onto your heels', why: 'Sit back a little and lift your toes.', part: 'hips', way: 'heels' }),
  toes: () => ({ text: 'Lean onto your toes', why: 'Hips forward, knees soft.', part: 'hips', way: 'toes' }),
  stand: () => ({ text: 'Stand back up', why: 'All the way to your ready stance.', part: 'hips', way: 'up' }),
};
export const cueFor = (id: CueId, regular: boolean): Cue => ({ id, ...CUES[id]({ side: regular ? 'left' : 'right', foot: regular ? 'left' : 'right' }) });

/** Each check returns the cue that would fix it, or null when it is right. `e` grows when someone is stuck, and forgives more. */
export const CHECKS: Record<CheckId, { label: string; test: (r: Reading, e: number) => CueId | null }> = {
  apart: { label: 'Feet apart', test: (r, e) => (r.width < 1.12 - 0.2 * e ? 'wider' : r.width > 2.35 + 0.4 * e ? 'closer' : null) },
  bend: { label: 'Knees bent', test: (r, e) => (r.knee < 30 - 10 * e ? 'bend' : r.knee > 98 + 15 * e ? 'rise' : null) },
  upright: { label: 'Back tall', test: (r, e) => (r.back > 48 + 10 * e ? 'chest' : Math.abs(r.lean) > 13 + 5 * e ? 'level' : null) },
  tall: { label: 'Chest up', test: (r, e) => (r.back > 42 + 10 * e ? 'chest' : null) },
  hands: { label: 'Hands wide', test: (r, e) => (Math.min(r.outFront, r.outBack) < 0.28 - 0.12 * e || Math.max(r.handFront, r.handBack) > 1.25 ? 'hands' : null) },
  low: { label: 'Low', test: (r, e) => (r.knee < 66 - 16 * e ? 'lower' : null) },
  tuck: { label: 'Fists in', test: (r) => (r.tucked ? null : 'fists') },
  middle: { label: 'Centred', test: (r, e) => (r.shift > 0.26 + 0.1 * e ? 'back' : r.shift < -0.3 - 0.1 * e ? 'level' : null) },
  forward: { label: 'Over front foot', test: (r, e) => (r.shift < 0.27 - 0.1 * e ? 'front' : null) },
  point: { label: 'Front hand points', test: (r, e) => (r.outFront < 0.42 - 0.1 * e || r.handFront < 0.46 - 0.15 * e ? 'point' : null) },
  sit: { label: 'Hips back', test: (r, e) => (r.hips > -0.125 + 0.04 * e ? 'sit' : null) },
  toes: { label: 'Hips forward', test: (r, e) => (r.edge < 0.045 - 0.015 * e || r.hips < -0.05 - 0.04 * e ? 'press' : null) },
  flat: { label: 'Centred', test: (r, e) => (Math.abs(r.edge) > 0.045 + 0.015 * e ? 'flatten' : null) },
  look: { label: 'Eyes on the screen', test: (r, e) => (r.looking || e > 0.5 ? null : 'look') },
  heelside: { label: 'Heels', test: (r, e) => (r.edge > -0.042 + 0.012 * e ? 'heels' : null) },
  toeside: { label: 'Toes', test: (r, e) => (r.edge < 0.042 - 0.012 * e ? 'toes' : null) },
  stand: { label: 'Up tall', test: (r, e) => (r.knee > 52 + 12 * e ? 'stand' : null) },
};

/** Reads joints into angles and distances, smoothed enough not to flicker. */
export function createEye(isRegular: () => boolean) {
  const r: Reading = {
    seen: false, feet: false, size: 0, facing: 'front', wrongWay: false, still: 1, knee: 0, back: 0, lean: 0, width: 1, shift: 0, hips: 0, edge: 0, looking: true,
    outFront: 0, outBack: 0, handFront: 0, handBack: 0, tucked: false, handsUp: false,
  };
  let ref: Ref | null = null;
  let joints: Joints | null = null;
  let raw: Ref | null = null;
  let slow: XY | null = null;
  const path: (XY & { t: number })[] = [];
  let last = 0;
  let fresh = true;
  let up = 0;
  let turning = 0;
  let taken: Face | null = null; // taking your word for which way you face

  return {
    reading: r,
    get joints() {
      return joints;
    },
    get ref() {
      return ref;
    },
    /** Forget your proportions, before turning or starting a new set of moves. */
    forget() {
      ref = null;
      taken = null;
      fresh = true;
    },
    /** Stop judging which way you are turned. For when the tracker and the person disagree. */
    trust(face: Face) {
      taken = face;
    },
    /** Remember how you look right now as standing tall. Several good frames are averaged. */
    remember(weight: number) {
      if (!raw) return;
      if (!ref || weight >= 1) ref = { ...raw };
      else for (const k of Object.keys(raw) as (keyof Ref)[]) ref[k] += (raw[k] - ref[k]) * weight;
    },
    feed(image: Point[] | null, w: number, h: number, tMs: number): Reading {
      const dt = last ? clamp((tMs - last) / 1000, 0.005, 0.2) : 0.033;
      last = tMs;
      if (!image) {
        r.seen = r.feet = r.handsUp = false;
        joints = slow = null;
        path.length = 0;
        up = 0;
        fresh = true;
        return r;
      }
      const regular = isRegular();
      const p = (i: number) => {
        const q = image[i];
        const inside = q.x > -0.02 && q.x < 1.02 && q.y > -0.02 && q.y < 1.02;
        return { x: (1 - q.x) * w, y: q.y * h, z: q.z * w, v: q.v * (inside ? 1 : 0.2) };
      };
      let [sl, sr, hl, hr, kl, kr, al, ar] = [L.shoulderL, L.shoulderR, L.hipL, L.hipR, L.kneeL, L.kneeR, L.ankleL, L.ankleR].map(p);
      let [el, er, wl, wr] = [L.elbowL, L.elbowR, L.wristL, L.wristR].map(p);
      const nose = p(L.nose);
      const ears = [p(L.earL), p(L.earR)];
      const pair = <T,>(a: T, b: T): [T, T] => (regular ? [a, b] : [b, a]); // front, back
      const turnedAway = sl.x > sr.x;
      const S0 = mid(sl, sr);
      const H0 = mid(hl, hr);
      const torso0 = Math.max(1, dist(S0, H0));
      const shoulder = Math.abs(sl.x - sr.x);
      // How square you are to the camera: from the side shoulders look narrow, and one is much nearer.
      const open = shoulder / torso0;
      const deep = Math.abs(sl.z - sr.z) / torso0;
      const other = r.facing === 'front' ? open < 0.42 ? deep > open * 1.3 : open < 0.6 && deep > open * 2.1 : open > 0.54 && deep < open * 1.7;
      turning = other ? turning + dt : 0;
      if (taken) r.facing = taken;
      else if (other && (fresh || turning > 0.18)) r.facing = r.facing === 'front' ? 'side' : 'front';
      const side = r.facing === 'side';
      if (!side && turnedAway) {
        // You are watching the screen, so if left and right look swapped it is the tracker that has them mixed up.
        [sl, sr, hl, hr, kl, kr, al, ar] = [sr, sl, hr, hl, kr, kl, ar, al];
        [el, er, wl, wr] = [er, el, wr, wl];
      }
      const S = side ? seenMid(sl, sr) : S0;
      const H = side ? seenMid(hl, hr) : H0;
      const A = side ? seenMid(al, ar) : mid(al, ar);
      const torso = Math.max(1, dist(S, H));
      // Which side is nearer the screen? Shoulders, hips and where the feet point each get a say.
      const feetTo = (p(L.toeL).x - p(L.heelL).x + p(L.toeR).x - p(L.heelR).x) / 2;
      const leftNear = (sr.z - sl.z + hr.z - hl.z + feetTo * 4) / torso;
      r.wrongWay = !taken && side && (regular ? leftNear < -0.7 : leftNear > 0.7);
      const nearV = (a: { v: number }, b: { v: number }) => Math.max(a.v, b.v);
      r.seen = nearV(sl, sr) > 0.5 && nearV(hl, hr) > 0.4 && torso > h * 0.05;
      r.feet = side ? nearV(al, ar) > 0.45 : Math.min(al.v, ar.v) > 0.4;
      r.size = (A.y - nose.y) / h;
      joints = { head: mid(ears[0], ears[1]), shoulders: pair(sl, sr), elbows: pair(el, er), hands: pair(wl, wr), hips: pair(hl, hr), knees: pair(kl, kr), ankles: pair(al, ar) };

      // Directions on screen: towards the toes when side-on, towards the nose of the board when facing.
      const toe = regular ? 1 : -1;
      const ahead = regular ? -1 : 1;
      const leg = Math.abs(A.y - H.y);
      const hipGap = Math.abs(hl.x - hr.x);
      const ankleGap = Math.abs(al.x - ar.x);
      const backNow = Math.atan2((S.x - H.x) * toe, Math.max(1, H.y - S.y)) * DEG;
      raw = { leg, torso, shoulder, body: Math.max(1, A.y - S.y), hipGap, ankleGap, hipDx: (H.x - A.x) * toe, shoulderDx: (S.x - A.x) * toe, back: backNow, tilt: clamp(((S.x - A.x) * ahead) / Math.max(1, A.y - S.y), -0.16, 0.16) };
      const o = ref ?? raw;

      const k = fresh ? 1 : 1 - Math.exp(-dt * 11);
      fresh = false;
      const ease = (key: 'knee' | 'back' | 'lean' | 'width' | 'shift' | 'hips' | 'edge' | 'outFront' | 'outBack' | 'handFront' | 'handBack', v: number) => {
        r[key] += (v - r[key]) * k;
      };

      if (side) {
        // The front leg hides the back one, so read that unless it is the one out of sight.
        const [lead, rear] = pair([kl, al, hl], [kr, ar, hr]);
        const [kn, an, hp] = lead[0].v > rear[0].v * 0.7 ? lead : rear;
        const a = Math.atan2(hp.y - kn.y, hp.x - kn.x);
        const b = Math.atan2(an.y - kn.y, an.x - kn.x);
        let inner = Math.abs(a - b);
        if (inner > Math.PI) inner = Math.PI * 2 - inner;
        ease('knee', 180 - inner * DEG);
        ease('back', backNow - (ref ? clamp(o.back, -10, 10) : 0));
        ease('lean', 0);
        const hx = (H.x - A.x) * toe - o.hipDx;
        const sx = (S.x - A.x) * toe - o.shoulderDx;
        ease('hips', hx / o.leg);
        ease('edge', (hx + sx) / 2 / o.body);
        ease('width', 1.35);
        ease('shift', 0);
        // Turning your head most of the way over your shoulder is plenty.
        r.looking = Math.abs(nose.x - mid(ears[0], ears[1]).x) < torso * 0.15;
      } else {
        // From the front a bent leg looks shorter. Compare with your own straight one.
        const straight = Math.hypot(o.leg, (o.ankleGap - o.hipGap) / 2);
        const now = Math.hypot(leg, (ankleGap - o.hipGap) / 2);
        ease('knee', 2 * Math.acos(clamp(now / straight, 0.2, 1)) * DEG);
        ease('back', Math.acos(clamp(torso / o.torso, 0.1, 1)) * DEG);
        const tilt = ref ? o.tilt : 0;
        ease('lean', (Math.atan2((S.x - H.x) * ahead, Math.max(1, H.y - S.y)) - tilt) * DEG);
        ease('width', ankleGap / Math.max(1, o.shoulder));
        ease('shift', ((H.x - A.x) * ahead - tilt * leg) / Math.max(ankleGap / 2, o.shoulder * 0.4));
        ease('hips', 0);
        ease('edge', 0);
        r.looking = true;
      }
      const [sf, sb] = joints.shoulders;
      const [wf, wb] = joints.hands;
      ease('outFront', ((wf.x - sf.x) * ahead) / o.torso);
      ease('outBack', ((sb.x - wb.x) * ahead) / o.torso);
      ease('handFront', (H.y - wf.y) / torso);
      ease('handBack', (H.y - wb.y) / torso);
      const near = (q: XY) => Math.abs(q.x - S.x) < o.torso * 0.5 && H.y - q.y > torso * 0.3 && H.y - q.y < o.torso * 1.6;
      r.tucked = near(wl) && near(wr);
      const top = nose.y - torso * 0.12;
      up = wl.y < top && wr.y < top && Math.min(wl.v, wr.v) > 0.3 ? up + dt : 0;
      r.handsUp = up > 0.55;

      // Drift over a third of a second, so tracking jitter does not count as moving.
      slow = slow ? { x: slow.x + (S.x - slow.x) * k, y: slow.y + (S.y - slow.y) * k } : { x: S.x, y: S.y };
      path.push({ ...slow, t: tMs });
      while (path.length > 2 && tMs - path[0].t > 350) path.shift();
      const span = (tMs - path[0].t) / 1000;
      r.still = span > 0.2 ? Math.hypot(slow.x - path[0].x, slow.y - path[0].y) / torso / span : 1;
      return r;
    },
  };
}
export type Eye = ReturnType<typeof createEye>;

export type Phase = 'find' | 'tall' | 'move' | 'done';
export interface Status {
  phase: Phase;
  index: number;
  total: number;
  move: Move;
  cue: Cue | null;
  checks: { id: CheckId; label: string; ok: boolean }[];
  /** Progress of the hold, 0..1. */
  hold: number;
  good: boolean;
  /** Set for one frame when something worth saying happens. */
  event: '' | 'measured' | 'begin' | 'good' | 'next' | 'done';
  /** The last move was let go after a long try, rather than matched. */
  excused: boolean;
  /** How often each check needed a reminder. */
  reminders: Map<CheckId, number>;
}

const GRACE = 1.4;
const PATIENCE = 9; // seconds to insist on turning before taking someone's word for it
const ENOUGH = 24; // seconds on one move before moving on, since you are too far away to press Skip
/** Walks through a list of moves, holding each until your body matches it. */
export function createSession(moves: Move[], eye: Eye, isRegular: () => boolean) {
  const st: Status = { phase: 'find', index: 0, total: moves.length, move: moves[0], cue: null, checks: [], hold: 0, good: false, event: '', excused: false, reminders: new Map() };
  let face: Face | null = null; // the way you faced when you were measured
  let since = 0;
  let held = 0;
  let calm = 0;
  let wrong: CueId | null = null;
  let wrongFor = 0;
  let shownFor = 0;
  let missing = 0;
  let astray = 0; // how long you have looked turned the wrong way
  let insisted = 0;
  let wasGood = false;
  let nudged: CheckId | null = null;

  const setCue = (id: CueId | null, dt: number, quick = false) => {
    shownFor += dt;
    if (id === wrong) wrongFor += dt;
    else {
      wrong = id;
      wrongFor = 0;
    }
    const now = st.cue?.id ?? null;
    if (id === now) return;
    // Wait until a mistake lasts, and leave each cue up long enough to read.
    if (id === null || quick || !now ? wrongFor >= (id === null ? 0.12 : quick ? 0.25 : 0.45) : wrongFor >= 0.45 && shownFor > 1.3) {
      st.cue = id ? cueFor(id, isRegular()) : null;
      shownFor = 0;
    }
  };
  const begin = (i: number) => {
    st.index = i;
    st.move = moves[i];
    st.phase = 'move';
    st.event = 'begin';
    st.cue = null;
    st.hold = held = since = 0;
    wrong = null;
    wrongFor = 0;
    st.good = wasGood = st.excused = false;
    nudged = null;
  };
  const advance = () => {
    if (st.index + 1 >= moves.length) {
      st.phase = 'done';
      st.event = 'done';
      st.cue = null;
      st.hold = 1;
      return;
    }
    const next = moves[st.index + 1];
    begin(st.index + 1);
    st.event = 'next';
    if (next.face !== face) {
      st.phase = 'find';
      eye.forget();
      calm = astray = insisted = 0;
    }
  };

  return {
    status: st,
    skip: () => advance(),
    /** Start over from the first move. */
    restart() {
      begin(0);
      st.phase = 'find';
      st.reminders.clear();
      face = null;
      calm = astray = insisted = 0;
      eye.forget();
    },
    update(r: Reading, dt: number): Status {
      st.event = '';
      if (st.phase === 'done') return st;
      since += dt;
      const m = st.move;
      // A lost frame or two is only tracking noise.
      const trouble: CueId | null = !r.seen ? 'lost' : !r.feet ? 'feet' : r.size > 0.94 ? 'near' : st.phase !== 'move' && r.size < 0.3 ? 'far' : null;
      missing = trouble ? missing + dt : 0;
      if (missing > 0.4) {
        setCue(trouble, dt, true);
        st.good = false;
        return st;
      }
      if (trouble) return st;

      const turned: CueId | null = r.facing !== m.face ? (m.face === 'front' ? 'face' : 'turn') : r.wrongWay ? (m.face === 'front' ? 'face' : 'swap') : null;
      astray = turned ? astray + dt : Math.max(0, astray - dt * 3);
      if (st.phase === 'find' || st.phase === 'tall') {
        if (turned) {
          // One odd picture is no reason to start again, and nobody should be stuck here for good.
          if (astray < 0.3) return st;
          insisted += r.still < 0.6 ? dt : dt * 0.3;
          if (insisted > PATIENCE) eye.trust(m.face);
          st.phase = 'find';
          calm = 0;
          st.hold = 0;
          setCue(turned, dt, true);
          return st;
        }
        if (st.phase === 'find') {
          st.phase = 'tall';
          since = 0;
        }
        setCue('tall0', dt, true);
        const ok = r.still < 0.32 && (m.face === 'front' || r.knee < 38 || since > 5);
        calm = ok ? calm + dt : Math.max(0, calm - dt * 2);
        st.hold = clamp(calm / 1.1);
        if (ok) eye.remember(calm < 0.35 ? 1 : 0.12);
        if (calm >= 1.1) {
          face = m.face;
          insisted = 0;
          begin(st.index);
          st.event = 'measured';
        }
        return st;
      }

      if (turned && r.still < 1.5 && astray > 0.3) {
        setCue(turned, dt);
        st.good = false;
        held = Math.max(0, held - dt);
        st.hold = clamp(held / m.hold);
        insisted += dt;
        if (insisted > PATIENCE * 0.6) eye.trust(m.face);
        return st;
      }
      // Stuck for a while? The tracker may be reading you badly, so ask for less.
      const forgive = clamp((since - 12) / 12);
      let first: CueId | null = null;
      let at: CheckId | null = null;
      st.checks = m.checks.map((id) => {
        const cue = CHECKS[id].test(r, forgive);
        if (cue && !first) {
          first = cue;
          at = id;
        }
        return { id, label: CHECKS[id].label, ok: !cue };
      });
      const had = st.cue?.id;
      // Give people a moment to hear the move and try it before correcting them.
      setCue(since < GRACE ? null : first, dt);
      if (at && st.cue && st.cue.id !== had && nudged !== at) {
        nudged = at;
        st.reminders.set(at, (st.reminders.get(at) ?? 0) + 1);
      }
      st.good = !first;
      if (st.good) {
        held += dt;
        if (!wasGood && m.hold > 1.5) st.event = 'good';
      } else held = Math.max(0, held - dt * 1.2);
      wasGood = st.good;
      st.hold = clamp(held / m.hold);
      if (held >= m.hold) advance();
      else if (since > ENOUGH && !st.good && r.still < 0.6) {
        advance();
        st.excused = true;
      }
      return st;
    },
  };
}
export type Session = ReturnType<typeof createSession>;

/**
 * The shape to aim for, drawn to your own proportions and standing where you stand.
 * Returned in mirrored picture coordinates, like everything else here.
 */
export function outline(form: Form, face: Face, ref: Ref, feet: XY, regular: boolean): Joints {
  const knee = form.knee / DEG;
  const back = form.back / DEG;
  const toe = regular ? 1 : -1;
  const ahead = regular ? -1 : 1;
  const leg = Math.hypot(ref.leg, (ref.ankleGap - ref.hipGap) / 2) || ref.leg;
  const skew = face === 'front' ? ref.tilt * ahead : 0; // lean the drawing with a crooked screen
  const at = (x: number, y: number): XY => ({ x: feet.x + x + y * skew, y: feet.y - y });
  if (face === 'side') {
    const d = leg * Math.cos(knee / 2);
    const hx = form.hips * leg * toe + ref.hipDx * toe;
    const hy = Math.sqrt(Math.max(1, d * d - hx * hx));
    const bow = (leg / 2) * Math.sin(knee / 2) * toe;
    // Knee: halfway along, pushed out square to the line from ankle to hip.
    const k = at(hx / 2 + (hy / d) * bow, hy / 2 - (hx / d) * bow);
    const hip = at(hx, hy);
    const sx = hx + Math.sin(back) * ref.torso * toe;
    const sy = hy + Math.cos(back) * ref.torso;
    const s = at(sx, sy);
    const head = at(sx + Math.sin(back * 0.5) * ref.torso * 0.36 * toe, sy + ref.torso * 0.36);
    const hand = at(sx + ref.torso * 0.22 * toe, sy - ref.torso * 0.85);
    const elbow = at(sx + ref.torso * 0.02 * toe, sy - ref.torso * 0.46);
    return { head, shoulders: [s, s], elbows: [elbow, elbow], hands: [hand, hand], hips: [hip, hip], knees: [k, k], ankles: [at(0, 0), at(0, 0)] };
  }
  const half = (form.width * ref.shoulder) / 2;
  const hipHalf = ref.hipGap / 2;
  const spread = half - hipHalf;
  const d = leg * Math.cos(knee / 2);
  const hy = Math.sqrt(Math.max(1, d * d - spread * spread));
  const hx = form.shift * half * 0.75 * ahead;
  const torso = ref.torso * Math.cos(back * 0.8);
  const joint = (dir: number) => {
    const hip = at(hx + dir * hipHalf, hy);
    const ankle = at(dir * half, 0);
    const k = at((hx + dir * hipHalf + dir * half) / 2 + dir * leg * 0.12 * Math.sin(knee / 2), hy / 2);
    const sx = hx + (dir * ref.shoulder) / 2;
    const s = at(sx, hy + torso);
    const isFront = dir === ahead;
    const t = ref.torso;
    const [e, w] =
      form.arms === 'chest' ? [at(sx + dir * t * 0.12, hy + torso - t * 0.42), at(hx + dir * t * 0.12, hy + torso - t * 0.18)]
      : form.arms === 'point' && isFront ? [at(sx + dir * t * 0.54, hy + torso - t * 0.05), at(sx + dir * t * 1.02, hy + torso)]
      : form.arms === 'low' || form.arms === 'point' ? [at(sx + dir * t * 0.38, hy + torso - t * 0.38), at(sx + dir * t * 0.80, hy + torso - t * 0.58)]
      : [at(sx + dir * t * 0.10, hy + torso - t * 0.55), at(sx + dir * t * 0.13, hy + torso - t * 1.02)];
    return { hip, ankle, k, s, e, w };
  };
  const f = joint(ahead);
  const b = joint(-ahead);
  return { head: at(hx, hy + torso + ref.torso * 0.36), shoulders: [f.s, b.s], elbows: [f.e, b.e], hands: [f.w, b.w], hips: [f.hip, b.hip], knees: [f.k, b.k], ankles: [f.ankle, b.ankle] };
}
export const formOf = (n: FormName): Form => FORMS[n];
