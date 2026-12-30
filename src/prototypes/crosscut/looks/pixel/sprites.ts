import type { Actor } from '../../fight';
import type { Gesture } from '../gesture';
import { Pix, ink, type Ink } from './pixels';

// Hand-placed figures, all facing right. Digits run from shadow to light.
const wanderer = `
.......3344...........
.....2333444..........
....223333444.........
...12233333444........
..1122333333444.......
..11223333333344......
.112223333222234......
.11222332kkkkkk24.....
.1122233kkkkkkkk4.....
.1122232kkwwkkwwk.....
..112232kkwwkkwwk.....
..1112232kkkkkkk2.....
...1112232222222......
....11122244gg2.......
...122333344gg32......
..1223333333313321....
..1223333333133321....
.11223333313333221....
.1122gggggggggg221....
.1122333133332221.....
112223333133322221....
1122233133332222211...
11222.33313322.2211...
.11...223.222...1.....`;
const warden = `
4...................4.
44.................44.
344...............443.
.3443...33333...3443..
..3443334444433344.3..
..23333344444443332...
..223333344444433322..
..122333333333333322..
..12233222222222.332..
..1223kkkkkkkkkkk32...
..1223kwwkkkkkwwk32...
..1122kkwwwkwwwkk22...
...1122kkkkkkkkk22....
.3331122k2k2k2k2..333.
344431122222222113444.
344432113gggg311234443
2333321333gg3331233321
1222213333333333122221
.111.2233k333k3322.11.
....11gggggggggg11....
....1223332k333221....
...122333k2k3333221...
...12233.k2k.33322....
...1122..222..2211....`;
const hunter = `
4.....................
344....33344..........
.3443333334444........
..33333333334444......
..122333333333344.....
.1122333333333334.....
11.12222222222223.....
1..1123kkkkkkkkk2.....
...1122kkkkkwwwwk.....
...1122kkkkkkwwk......
...112222222222233....
....1gg33333333332....
...112gg222222222.....
..11233.ggk22223321...
.112333k3gkk3333321...
.11223kk33gk3333k21...
.1223k.k33kg333k.21...
.122k..kggggggk..1....
1122...122k2221.......
1222..1223k33221......
122...1223kk3321......
122..12233.k3322......
.1...1223...3322......
......12.....22.......`;
const art = { player: wanderer, warden, hunter };
const tones = {
  player: ['#0b4f63', '#129199', '#2fdccb', '#b4fff0'],
  warden: ['#6d2030', '#c44a2e', '#ff8a4c', '#ffdf9e'],
  hunter: ['#641a3c', '#c02c49', '#ff6b61', '#ffc2a0'],
};
type Id = keyof typeof art;
const rows = Object.fromEntries(Object.entries(art).map(([id, s]) => [id, s.slice(1).split('\n')])) as Record<Id, string[]>;
const palettes = Object.fromEntries(Object.entries(tones).map(([id, c]) => [id, {
  1: ink(c[0]), 2: ink(c[1]), 3: ink(c[2]), 4: ink(c[3]), k: ink('#0a0e1c'), w: ink('#fffdea'), g: ink('#ffcf5c'),
}])) as unknown as Record<Id, Record<string, Ink>>;
const edge = ink('#04070f'), steel = ink('#fffbe4'), steelShade = ink('#a9c3cf'), boot = ink('#1c2236'), grip = ink('#e0983f');

const width = 72, height = 64, mid = 36, level = 34;
const sheets = new Map<string, Pix>();

// Drawing coordinates relative to the belt. The grip turns with the wrist.
// The separate casting hand can pass behind the hood as the shoulders turn.
type Key = readonly [
  lean: number, dip: number, stance: number,
  wristX: number, wristY: number, blade: number,
  handX: number, handY: number, scarfLift: number,
];
const coil: Key = [-3, 4, 1, 6, 6, -3.04, 8, 3, 6];
const land: Key = [5, 5, 3, 13, 5, -.15, -13, 0, 10];
const stagger: Key = [-6, 2, 4, 9, 6, .78, -14, -5, 7];
const brace: Key = [-2, 3, 2, 9, 3, -1.73, 9, 0, 3];
const parry: Key = [3, 1, 2, 14, 0, -1.1, -10, 5, 7];
const fold: Key = [2, 6, 2, 5, 7, -3, 6, 5, -2];
const spring: Key = [-2, -2, 2, 11, -2, -.68, -13, -3, -3];
const wave: Key[] = [
  [-5, -2, 2, 7, -10, -1.29, -18, -8, -3],
  [5, 1, 2, 13, -1, -.07, 16, -6, 6],
  [3, 3, 2, 11, 5, .6, 12, 1, 11],
];
// The art faces right. Aim the tip down the line to the opponent, keeping
// the wrist outside the hood even on a straight cut up or down the court.
function swordKeys(facing: number, blocked: boolean): Key[] {
  const y = Math.sin(facing), x = Math.abs(Math.cos(facing));
  const high = Math.max(0, -y), low = Math.max(0, y);
  const reach = 8 + 7 * x, lift = 9 * y - 2;
  const hit = Math.atan2(26 * y - lift, 26 * x - reach);
  return [
    [-5, -2, 2, 7, -13 + 3 * y, -2.32 + .61 * y, 11, 4, -3],
    [2 + 4 * x, 2 + low, 4, reach, lift, hit, -15, -4 - 3 * y, 6],
    blocked
      ? [-4, 1, 3, 10, -6 + 8 * y, Math.max(-2.7, hit - 1.28), -13, 6, -4]
      : [3 + 2 * x, 4, 4, 11 - 12 * low, 8 - 8 * high, .99 + 1.36 * y, -12, -8, 12],
  ];
}
// The hand clears the hood even on a vertical throw. The shot renderer
// takes the same tip as the last drawing before the fingers open.
function throwHand(facing: number) {
  return {
    x: Math.round(11 + 6 * Math.abs(Math.cos(facing))),
    y: Math.round(-3 + 12 * Math.sin(facing)),
  };
}
export function daggerTip(facing: number) {
  const hand = throwHand(facing);
  const dx = Math.cos(facing), dy = Math.sin(facing);
  const x = hand.x + Math.round(8 * Math.abs(dx));
  return { x: dx < 0 ? -1 - x : x, y: hand.y + Math.round(8 * dy) };
}
function throwKeys(facing: number): Key[] {
  const { x, y } = throwHand(facing);
  const steep = Math.abs(Math.sin(facing));
  return [
    [-3, 2, 3, 10 - 4 * steep, 4, .28 + .65 * steep, -17, -9, 3],
    [5 - 4 * steep, 1, 3, -2, 4, 2.84, x, y, 7],
    [4 - 3 * steep, 2, 2, -7, 3, 3.06, x - 1, y + 1, 9],
  ];
}

// Assemble the coat, legs, scarf and sword on one small sheet. Drawing the
// outline last joins them into one figure at every pose.
export function fighterArt(a: Actor, t: number, crowded: boolean, pose: Gesture) {
  const pix = sheets.get(a.id) ?? new Pix(width, height);
  sheets.set(a.id, pix);
  pix.clear();
  const id: Id = a.id, pal = palettes[id], figure = rows[id];
  const cast = a.cast;
  const moving = !!(a.goal || (a.target && !cast && !a.meleeCooldown));
  const phase = a.walk / 22;
  // A rival can already be stepping away as the knife leaves. Keep its
  // casting arm on the release side until the fingers have opened.
  const throwing = pose.action === 'dagger';
  const facing = throwing ? pose.throwFacing : a.facing;
  const flip = Math.cos(facing) < 0 ? -1 : 1;
  let layer = pix;
  const set = (x: number, y: number, c: Ink) => layer.set(flip > 0 ? mid + Math.round(x) : mid - 1 - Math.round(x), level + y, c);
  const thick = (c: Ink, x0: number, y0: number, x1: number, y1: number, s = 1) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) for (let k = 0; k < s; k++) for (let j = 0; j < s; j++) {
      set(Math.round(x0 + (x1 - x0) * i / n) + j, Math.round(y0 + (y1 - y0) * i / n) + k, c);
    }
  };
  const swing = pose.action === 'melee';
  const ready = crowded ? .12 : -.72;
  const stride = moving ? 2.4 : 0;
  const rest: Key = [
    stride, 0, 0, 8 + Math.round(stride * .4), 3,
    ready + Math.sin(a.facing) * .32 + Math.sin(t * 3) * .03,
    3, 3, 0,
  ];
  const { action, load, drive, follow, deflect } = pose;
  const keys = swing ? swordKeys(facing, pose.swordBlocked)
    : action === 'wave' ? wave : throwing ? throwKeys(facing) : null;
  const drawing = [...rest];
  function blend(key: Key, weight: number) {
    if (!weight) return;
    for (let i = 0; i < key.length; i++) drawing[i] += (key[i] - drawing[i]) * weight;
  }
  blend(brace, pose.guard);
  blend(parry, deflect);
  blend(land, pose.land);
  blend(spring, pose.rise);
  blend(fold, pose.seal);
  if (action === 'blink') blend(coil, load);
  const carry = swing ? follow : 0;
  const power = load + drive + carry;
  if (keys) {
    // Load and drive share one fast arc. The weight of the blade and scarf
    // carries them past the launch pose while the body starts to recover.
    if (power) {
      for (let i = 0; i < drawing.length; i++) {
        drawing[i] = drawing[i] * (1 - power) + keys[0][i] * load + keys[1][i] * drive + keys[2][i] * carry;
      }
    }
    if (!swing) blend(keys[2], follow);
  }
  blend(stagger, pose.struck);
  // Lead with the shoulder. The wrist arcs around the face, then snaps
  // the trailing point through contact. The cloth catches up on the carry.
  const cut = swing ? 4 * load * drive : 0;
  const weight = swing ? power : 0;
  const raise = swing ? 4 * load * (1 - weight) : 0;
  const [tilt, dip, stance, wristX, wristY, bladeAngle, handX, handY, cloth] = drawing;
  const lean = tilt + 2 * cut, angle = bladeAngle - .3 * cut, liftScarf = cloth - 3 * cut;
  const bob = moving ? (Math.abs(Math.sin(phase)) > .55 ? -1 : 0) : Math.sin(t * 3 + a.x) > .3 ? -1 : 0;
  const shoulder = Math.round(lean * .68), neck = bob + Math.round(dip);
  // Turn the sword edge-on as it folds in. The wrist loops outside the
  // face, while the throwing hand makes an overarm arc on its way forward.
  const tuck = action === 'blink' ? load : pose.seal;
  const turn = 4 * tuck * (1 - tuck);
  const hx = Math.round(wristX + turn * 3 + 4 * raise + 3 * cut), hy = bob + Math.round(wristY - 3 * cut);
  let fx = Math.round(handX), fy = bob + Math.round(handY);
  const flick = throwing && cast ? drive / (load + drive) : 0;
  if (throwing && keys) {
    // Lead with the elbow, then flick the wrist down. Sweep above the head
    // so the bright edge and the handguard stay visible through the turn.
    const arc = Math.sin(Math.PI * flick);
    fx += Math.round((keys[1][6] - keys[0][6]) * (Math.sin(flick * Math.PI / 2) - flick) * (load + drive));
    fy -= Math.round(arc * (12 + .4 * keys[1][7]) * (load + drive));
    if (drive > .5) fy -= bob;
  }

  // Two ragged tails. A slow wave runs outward from the neck.
  for (const [k, c] of [[0, pal[2]], [1, pal[3]]]) {
    const n = (crowded ? 8 + Math.round(weight * 5) : moving ? 17 : 13) + Math.round(Math.max(0, liftScarf) * .45 * (crowded ? weight : 1));
    for (let i = 0; i < n; i++) {
      const wave = Math.sin(t * 7 + a.walk * 0.06 - i * 0.48 + k * 1.7) * i * 0.13;
      const u = i / n;
      const y = -2 + k * 3 + (moving ? i * .06 : i * .36) + wave + neck - liftScarf * u * (1.6 - u * .6);
      const s = i < 5 ? 3 : i < n - 4 ? 2 : 1;
      for (let j = 0; j < s; j++) set(shoulder - 6 - i, Math.round(y) + j, j === 0 && k ? pal[4] : c);
    }
  }
  for (const s of [-1, 1]) {
    const step = moving ? Math.sin(phase) * s : s * 0.55;
    const lift = moving ? Math.max(0, Math.cos(phase) * s) * 3 : s > 0 ? 2 * raise : 0;
    const spread = swing && s < 0 ? Math.min(2, stance) : stance;
    const foot = Math.round(step * 5 + (moving ? 0 : s * spread)), y = 10 - Math.round(lift);
    thick(boot, s * 2, 5, foot, y, 2);
    thick(pal[2], foot, y - 1, foot + 1, y - 1);
    thick(pal[3], foot, y, foot + 3, y);
  }
  // A bent sleeve, contrasting cuff and glove. Keep the cuff attached to
  // the lower arm even when the hand whips past the elbow.
  function arm(root: number, x: number, y: number, near: boolean) {
    const high = neck + 1;
    const elbowX = Math.round((root + x) / 2) - (near ? 1 : 0);
    const elbowY = Math.round((high + y) / 2) + (throwing && !near ? 0 : Math.abs(root - x) < 9 ? 3 : 1);
    thick(pal[1], root - 1, high - 1, elbowX - 1, elbowY - 1, 4);
    thick(pal[near ? 3 : 2], root - 1, high - 1, elbowX - 1, elbowY - 1, 3);
    thick(pal[2], elbowX - 1, elbowY - 1, x - 1, y - 1, 3);
    thick(pal[4], elbowX, elbowY - 1, x, y - 1);
    thick(pal[1], x - 1, y, x + 1, y);
    thick(pal[3], x - 1, y - 1, x + 1, y - 1);
  }
  arm(shoulder + (fx < 0 ? -5 : throwing ? 7 : 4), fx, fy, false);
  if (id === 'hunter' && swing) {
    // The off-hand knife passes behind the coat as the shoulders turn.
    const dx = 10 * Math.min(1, Math.max(-1, fx / 8));
    thick(steelShade, fx, fy + 1, fx + dx * .8, fy + 3 * weight);
    thick(steel, fx, fy, fx + dx, fy + 6 * weight - 3);
  }
  if (throwing && cast && (fx < -8 || flick)) {
    const aim = -2.3 + (2.3 + Math.asin(Math.sin(facing))) * flick;
    const dx = Math.cos(aim), dy = Math.sin(aim);
    thick(steelShade, fx + dx * 2, fy + dy * 2, fx + dx * 6, fy + dy * 6, 2);
    thick(steel, fx + dx * 3, fy + dy * 3, fx + dx * 8, fy + dy * 8);
    thick(steel, fx + dx * 3 - dy, fy + dy * 3 + dx, fx + dx * 6 - dy, fy + dy * 6 + dx);
    thick(grip, fx - dx, fy - dy, fx + dx * 2, fy + dy * 2);
    thick(grip, fx + dx * 2 - dy * 2, fy + dy * 2 + dx * 2, fx + dx * 2 + dy * 2, fy + dy * 2 - dx * 2);
  }
  let lastY = -height;
  figure.forEach((row, j) => {
    // Keep the hood and eyes intact. Only the folds below the collar bunch.
    const torso = Math.min(1, (23 - j) / 10);
    const x = Math.round(lean * Math.min(1, (22 - j) / (dip ? 11 : 22)));
    const y = j - 16 + bob + Math.round(dip * torso);
    // The hem lags behind each stride.
    const drag = moving && j > 18 ? -Math.round((j - 18) * 0.4 + Math.sin(phase * 2) * 0.7) : 0;
    for (let i = 0; i < row.length; i++) {
      const c = pal[row[i]];
      if (!c) continue;
      set(i - 11 + x + drag, y, c);
      if (j && y > lastY + 1) set(i - 11 + x + drag, y - 1, c);
    }
    lastY = y;
  });

  const cx = Math.cos(angle), sy = Math.sin(angle);
  const lower = throwing ? Math.max(load, drive, follow) : 0;
  const resting = 14 - turn * 6 - Math.max(0, sy) ** 3 * 7 - 3 * lower;
  const long = resting + (17 - resting) * weight;
  const blade = lower > .3 ? steelShade : steel;
  arm(shoulder + 2, hx, hy, true);
  // Only the striking blade can cross the nearer fighter's helmet.
  // Keep the arm and both fighters in their ordinary depth order.
  if (swing && crowded && drive > 0 && Math.sin(facing) > 0) {
    const key = id + '-sword';
    layer = sheets.get(key) ?? new Pix(width, height);
    sheets.set(key, layer);
    layer.clear();
  }
  thick(steelShade, hx + cx * 3 - sy, hy + sy * 3 + cx, hx + cx * (long - 3) - sy, hy + sy * (long - 3) + cx);
  thick(blade, hx + cx * 3, hy + sy * 3, hx + cx * long, hy + sy * long);
  thick(blade, hx + cx * 3 + 1, hy + sy * 3, hx + cx * (long - 5) + 1, hy + sy * (long - 5));
  thick(grip, hx + cx * 3 - sy * 3, hy + sy * 3 + cx * 3, hx + cx * 3 + sy * 3, hy + sy * 3 - cx * 3);
  thick(grip, hx - cx * 2, hy - sy * 2, hx + cx * 2, hy + sy * 2);
  if (id === 'hunter' && !throwing && !swing) {
    thick(steel, 9, 6 + bob, 19, 3 + bob);
    thick(steelShade, 9, 7 + bob, 17, 5 + bob);
  }
  pix.outline(edge);
  if (layer !== pix) layer.outline(edge);
  return { canvas: pix.flush(), sword: layer !== pix ? layer.flush() : null, x: mid, y: level };
}

export const lampArt = `
......y......
.....yy......
.....yw......
....oywy.....
..o.oywy..o..
..oooywwy.o..
..ooyywwyoo..
.rooywwwyoor.
.roooywyyoor.
..rroooooorr.
bBBBBBBBBBBBb
bbbGbbGbbGbbb
.bbbbbbbbbbb.
...ssSSSSs...
....sSSSs....
....sSSSs....
....ssSSs....
...sssSSSs...
..sssSSSSSs..`.slice(1).split('\n');
export const lampInk: Record<string, string> = {
  y: '#ffd45e', w: '#fff8cf', o: '#ff9a38', r: '#d24d22', b: '#4a3029', B: '#c98a45', G: '#ffc766', s: '#29323d', S: '#59666a',
};
