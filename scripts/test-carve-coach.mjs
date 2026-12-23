// Does the snowboard coach pass good form, and name the right fix for bad form?
// Builds simple 3D bodies of different sizes, films them with a pretend camera (perspective, noise,
// a body never quite square to the lens) and runs every practice move in Carve's lessons.
// Run: node scripts/test-carve-coach.mjs [-v]
import { createEye, createSession, outline } from '../src/prototypes/carve/learn/coach.ts';
import { ARMS, FORMS } from '../src/prototypes/carve/learn/forms.ts';
import { LESSONS } from '../src/prototypes/carve/learn/lessons.ts';

const verbose = process.argv.includes('-v');
let failed = 0;
const check = (ok, text) => {
  if (!ok) failed++;
  if (!ok || verbose) console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${text}`);
};
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const W = 384;
const H = 288;

/** Joints in metres: x towards the toes, y up, z towards your right hand. Left foot at -z. */
function body(f, regular, size = 1) {
  const nose = regular ? -1 : 1; // which way along z the board points
  const leg = 0.43 * size;
  const torso = 0.5 * size;
  const sh = 0.18 * size;
  const hipW = 0.1 * size;
  const half = f.width * sh;
  const d = 2 * leg * Math.cos((f.knee * Math.PI) / 360);
  const hx = f.hips * 2 * leg;
  const spread = half - hipW;
  const hy = 0.08 + Math.sqrt(Math.max(0.01, d * d - hx * hx - spread * spread));
  const hz = f.shift * half * 0.75 * nose;
  const back = (f.back * Math.PI) / 180;
  const S = [hx + Math.sin(back) * torso, hy + Math.cos(back) * torso, hz];
  const j = [];
  const side = (s) => {
    const isFront = s === nose;
    const ankle = [0, 0.08, s * half];
    const hip = [hx, hy, hz + s * hipW];
    const mid = ankle.map((v, i) => (v + hip[i]) / 2);
    const gap = Math.hypot(...ankle.map((v, i) => v - hip[i]));
    const out = Math.sqrt(Math.max(0, leg * leg - (gap / 2) ** 2));
    const knee = [mid[0] + out * 0.95, mid[1] + (out * 0.3 * -hx) / leg, mid[2] + s * out * 0.3];
    const open = f.open * 0.6; // chest turns a little towards the nose
    const shoulder = [S[0] - s * nose * Math.sin(open) * sh, S[1], S[2] + s * Math.cos(open) * sh];
    const a = ARMS[f.arms][isFront ? 0 : 1];
    const reach = (from, x, y, z, l) => {
      const n = Math.hypot(x, y, z);
      return [from[0] + (x / n) * l, from[1] + (y / n) * l, from[2] + ((z * -nose) / n) * l];
    };
    const elbow = reach(shoulder, a[0], a[1], a[2], 0.28 * size);
    const wrist = reach(elbow, a[3], a[4], a[5], 0.26 * size);
    return { ankle, hip, knee, shoulder, elbow, wrist };
  };
  const [l, r] = [side(-1), side(1)];
  const head = [S[0] + Math.sin(back * 0.4) * 0.2 * size, S[1] + 0.2 * size, S[2]];
  return { l, r, head, nose, size, j };
}

/** Film a body. `turn` is how far it is off square and `roll` how crooked the screen is, in degrees. */
function film(b, face, { dist = 2.6, high = 1, turn = 0, roll = 0, noise = 0.004, gaze = 'lens' } = {}) {
  const t = (turn * Math.PI) / 180;
  const base = face === 'front' ? [1, 0] : [0, b.nose]; // from body to lens, in x and z
  const dir = [base[0] * Math.cos(t) - base[1] * Math.sin(t), base[0] * Math.sin(t) + base[1] * Math.cos(t)];
  const right = [dir[1], -dir[0]]; // picture right, before mirroring
  const look = gaze === 'lens' ? dir : [1, 0];
  const add = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  const s = b.size;
  const nose = add(b.head, look[0] * 0.1 * s, 0, look[1] * 0.1 * s);
  const ear = (k) => add(b.head, look[1] * 0.075 * s * k, 0.02 * s, -look[0] * 0.075 * s * k);
  const pts = Array.from({ length: 33 }, () => b.head);
  pts[0] = nose;
  pts[7] = ear(1);
  pts[8] = ear(-1);
  for (const [i, k] of [[11, 'shoulder'], [13, 'elbow'], [15, 'wrist'], [23, 'hip'], [25, 'knee'], [27, 'ankle']]) {
    pts[i] = b.l[k];
    pts[i + 1] = b.r[k];
  }
  // Heels then toes, so the coach can see which way the feet point.
  for (const [i, x] of [[29, -0.05], [31, 0.17]]) {
    pts[i] = add(b.l.ankle, x * s, -0.05, 0);
    pts[i + 1] = add(b.r.ankle, x * s, -0.05, 0);
  }
  const focal = 1.15 * H; // about a 47 degree tall picture
  const depth0 = dist;
  return pts.map((p) => {
    const depth = dist - (p[0] * dir[0] + p[2] * dir[1]);
    const u0 = p[0] * right[0] + p[2] * right[1];
    const up0 = p[1] - high;
    const a = (roll * Math.PI) / 180;
    const u = u0 * Math.cos(a) - up0 * Math.sin(a);
    const up = u0 * Math.sin(a) + up0 * Math.cos(a);
    return {
      x: 0.5 + (u * focal) / depth / W + rand() * noise,
      y: 0.5 - (up * focal) / depth / H + rand() * noise,
      z: ((depth - depth0) * focal) / depth / W + rand() * noise,
      v: 0.95,
    };
  });
}
const mix = (a, b, t) => {
  const o = { ...b };
  for (const k of ['knee', 'back', 'hips', 'width', 'shift', 'open']) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
};

/** Someone who does what they are told, half a second late. */
function practise(moves, { regular = true, size = 1, shot = {}, act = (m) => FORMS[m.form], limit = 90 } = {}) {
  const eye = createEye(() => regular);
  const run = createSession(moves, eye, () => regular);
  const cues = [];
  let form = FORMS.tall;
  let from = form;
  let t = 0;
  let since = 0;
  let key = '';
  let shown = null;
  const dt = 1 / 24;
  for (; t < limit; t += dt) {
    const st = run.status;
    const now = `${st.index}${st.phase === 'move'}`;
    if (now !== key) {
      key = now;
      since = 0;
      from = form;
    }
    since += dt;
    const goal = st.phase === 'move' ? act(st.move) : FORMS.tall;
    const k = Math.min(1, Math.max(0, (since - 0.5) / 0.5));
    form = mix(from, k > 0 ? goal : from, k);
    const pts = film(body(form, regular, size), st.move.face, shot);
    const r = eye.feed(pts, W, H, t * 1000);
    const s = run.update(r, dt);
    if (s.cue?.id !== shown) {
      shown = s.cue?.id;
      if (shown) cues.push({ id: shown, move: s.index, phase: s.phase });
    }
    if (s.phase === 'done') break;
  }
  return { done: run.status.phase === 'done', t, cues, status: run.status, eye };
}

const drills = LESSONS.filter((l) => l.drill);
console.log('Good form passes every lesson');
const people = [
  { name: 'medium, straight on', size: 1, shot: {} },
  { name: 'tall, phone near the floor', size: 1.1, shot: { high: 0.5, dist: 3.1 } },
  { name: 'child, screen on a desk', size: 0.78, shot: { high: 0.95, dist: 2.5 } },
  { name: 'turned 12 degrees off square', size: 1, shot: { turn: 12 } },
  { name: 'turned 12 degrees the other way', size: 1, shot: { turn: -12 } },
  { name: 'screen propped up 6 degrees crooked', size: 1, shot: { roll: 6 } },
  { name: 'crooked the other way', size: 1, shot: { roll: -6 } },
  { name: 'shaky tracking', size: 1, shot: { noise: 0.009 } },
];
for (const l of drills)
  for (const p of people)
    for (const regular of [true, false]) {
      const o = practise(l.drill.moves, { regular, size: p.size, shot: p.shot });
      const nags = o.cues.filter((c) => c.phase === 'move').length;
      check(o.done, `${l.id}: ${p.name}, ${regular ? 'left' : 'right'} foot first: ${o.t.toFixed(0)} s, ${nags} reminders${o.done ? '' : `, stuck on move ${o.status.index} (${o.cues.at(-1)?.id}; ${JSON.stringify(Object.fromEntries(Object.entries(o.eye.reading).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(2) : v])))})`}`);
      check(!o.done || nags <= l.drill.moves.length + 1, `${l.id}: ${p.name}: not nagging (${nags})`);
    }

console.log('Bad form gets the right fix');
const move = (face, checks, form = 'ready') => [{ face, title: '', hint: '', form, checks, hold: 3 }];
const F = (name, over = {}) => ({ ...FORMS[name], ...over });
const mistakes = [
  ['feet together', 'front', ['apart', 'bend', 'upright', 'hands'], F('ready', { width: 0.6 }), 'wider'],
  ['straight legs', 'front', ['apart', 'bend', 'upright', 'hands'], F('ready', { knee: 6, back: 4, hips: 0 }), 'bend'],
  ['straight legs, side-on', 'side', ['bend', 'tall', 'look'], F('ready', { knee: 6, hips: 0 }), 'bend'],
  ['folded at the waist', 'side', ['bend', 'tall', 'look'], F('ready', { back: 66, hips: -0.15 }), 'chest'],
  ['folded, facing', 'front', ['apart', 'bend', 'upright'], F('soft', { back: 72 }), 'chest'],
  ['hands by the sides', 'front', ['apart', 'bend', 'upright', 'hands'], F('soft'), 'hands'],
  ['not low enough', 'front', ['low', 'tuck'], F('small', { knee: 40, back: 12, hips: -0.05 }), 'lower'],
  ['low with arms out', 'front', ['low', 'tuck'], F('small', { arms: 'flail' }), 'fists'],
  ['not sitting back', 'side', ['sit', 'bend', 'tall'], F('soft'), 'sit'],
  ['sitting back, folded over', 'side', ['sit', 'bend', 'tall'], F('chair', { back: 64 }), 'chest'],
  ['heels when toes are asked for', 'side', ['toes', 'tall'], F('chair'), 'press'],
  ['bent over the toes', 'side', ['toes', 'tall'], F('soft', { back: 55, hips: -0.12 }), 'press'],
  ['weight on the back foot', 'front', ['forward', 'bend'], F('ready', { shift: -0.7 }), 'front'],
  ['not pointing', 'front', ['forward', 'point'], F('front', { arms: 'rest' }), 'point'],
  ['still leaning', 'front', ['middle'], F('front'), 'back'],
];
for (const [name, face, checks, bad, want] of mistakes)
  for (const regular of [true, false]) {
    const o = practise(move(face, checks), { regular, act: () => bad, limit: 9 });
    const got = o.cues.filter((c) => c.phase === 'move').map((c) => c.id);
    check(got[0] === want && !o.done, `${name}, ${regular ? 'left' : 'right'} first: wanted "${want}", got "${got.join(', ') || 'nothing'}"${o.done ? ' and passed anyway' : ''}`);
  }

console.log('Getting out of the picture is noticed');
{
  const o = practise(move('front', ['apart']), { shot: { dist: 1.7, high: 1.2 }, limit: 5 });
  check(!o.done && o.cues[0]?.id === 'feet', `too close to see your feet (${o.cues[0]?.id})`);
}

console.log('Standing the wrong way round is noticed');
for (const regular of [true, false]) {
  const eye = createEye(() => regular);
  const run = createSession(move('side', ['bend']), eye, () => regular);
  const turnTo = (face, asRegular) => {
    let id;
    for (let i = 0; i < 40; i++) id = run.update(eye.feed(film(body(FORMS.tall, asRegular), face), W, H, performance.now() + i * 40), 0.04).cue?.id;
    return id;
  };
  check(turnTo('front', regular) === 'turn', 'facing the camera when side-on is wanted');
  const eye2 = createEye(() => regular);
  const run2 = createSession(move('side', ['bend']), eye2, () => regular);
  let id;
  for (let i = 0; i < 60; i++) id = run2.update(eye2.feed(film(body(FORMS.tall, !regular), 'side'), W, H, i * 40), 0.04).cue?.id;
  check(id === 'swap', `other shoulder forward (${id})`);
}

console.log('Nobody gets stuck when the tracker is confused');
{
  // It swears you are facing the wrong way, whatever you do.
  const eye = createEye(() => true);
  const run = createSession(move('side', ['bend']), eye, () => true);
  let t = 0;
  for (; t < 30 && run.status.phase !== 'move'; t += 0.04) run.update(eye.feed(film(body(FORMS.tall, false), 'side'), W, H, t * 1000), 0.04);
  check(t > 6 && t < 14, `gives up insisting after ${t.toFixed(1)} s`);
  // Every eighth picture is nonsense.
  const eye2 = createEye(() => true);
  const run2 = createSession(move('side', ['bend']), eye2, () => true);
  let n = 0;
  for (t = 0; t < 20 && run2.status.phase !== 'move'; t += 0.04) run2.update(eye2.feed(film(body(FORMS.tall, ++n % 8 > 0), n % 8 ? 'side' : 'front'), W, H, t * 1000), 0.04);
  check(t < 5, `measures through odd pictures in ${t.toFixed(1)} s`);
}

{
  const o = practise([...move('front', ['bend']), ...move('front', ['apart'])], { act: () => F('ready', { knee: 6, back: 4, hips: 0 }), limit: 60 });
  check(o.done && o.t > 24 && o.cues.some((c) => c.id === 'bend'), `moves on from a move you cannot do after ${o.t.toFixed(0)} s`);
}

console.log('The outline matches a body in the same shape');
for (const [name, face] of [['ready', 'front'], ['soft', 'side'], ['chair', 'side'], ['toes', 'side'], ['front', 'front'], ['small', 'front']])
  for (const regular of [true, false]) {
    const eye = createEye(() => regular);
    for (let i = 0; i < 20; i++) {
      eye.feed(film(body(FORMS.tall, regular), face, { noise: 0 }), W, H, i * 40);
      eye.remember(1);
    }
    for (let i = 20; i < 40; i++) eye.feed(film(body(FORMS[name], regular), face, { noise: 0 }), W, H, i * 40);
    const me = eye.joints;
    const feet = { x: (me.ankles[0].x + me.ankles[1].x) / 2, y: (me.ankles[0].y + me.ankles[1].y) / 2 };
    const o = outline(FORMS[name], face, eye.ref, feet, regular);
    const off = ['hips', 'shoulders', 'knees'].map((k) => {
      const c = (j) => [(j[0].x + j[1].x) / 2, (j[0].y + j[1].y) / 2];
      const [a, b] = [c(me[k]), c(o[k])];
      return Math.hypot(a[0] - b[0], a[1] - b[1]) / eye.ref.body;
    });
    check(Math.max(...off) < 0.13, `${name} ${face} ${regular ? 'left' : 'right'}: off by ${off.map((v) => (v * 100).toFixed(0)).join('/')}% of body height`);
  }

console.log(failed ? `\n${failed} failed` : '\nAll good');
process.exit(failed ? 1 : 0);
