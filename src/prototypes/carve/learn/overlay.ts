import { outline, type Cue, type Eye, type Joints, type Move, type Part, type XY } from './coach';
import { FORMS } from './forms';

/** Draws on your camera picture: the shape to aim for, your own joints, and an arrow for what to move. */
const CREAM = '#fff3d6';
const TEAL = '#6fd6ca';
const ORANGE = '#ff9d45';
const DARK = 'rgba(14, 24, 36, 0.8)';
const mid = (a: XY, b: XY): XY => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const LIMBS: Record<Part, (keyof Joints)[]> = { ankles: ['knees', 'ankles'], knees: ['hips', 'knees', 'ankles'], hips: ['hips', 'knees'], shoulders: ['shoulders', 'hips'], hands: ['shoulders', 'elbows', 'hands'], fronthand: ['shoulders', 'elbows', 'hands'], head: ['head'], body: [] };

export interface Picture { eye: Eye; w: number; h: number; move: Move | null; cue: Cue | null; good: boolean; regular: boolean; time: number; calm: boolean }

export function drawOverlay(canvas: HTMLCanvasElement, p: Picture) {
  const c = canvas.getContext('2d')!;
  const zoom = 2;
  if (canvas.width !== p.w * zoom || canvas.height !== p.h * zoom) {
    canvas.width = p.w * zoom;
    canvas.height = p.h * zoom;
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  const j = p.eye.joints;
  if (!j || !p.eye.reading.seen) return;
  // The page mirrors this canvas along with the video. The coach already thinks in mirrored coordinates.
  c.setTransform(-zoom, 0, 0, zoom, p.w * zoom, 0);
  c.lineCap = c.lineJoin = 'round';
  const ref = p.eye.ref;
  const torso = Math.max(12, ref?.torso ?? Math.hypot(mid(...j.shoulders).x - mid(...j.hips).x, mid(...j.shoulders).y - mid(...j.hips).y)); // sets line widths
  const feet = mid(...j.ankles);

  const path = (pts: XY[]) => {
    c.beginPath();
    pts.forEach((q, i) => (i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)));
    c.stroke();
  };
  const skeleton = (q: Joints): XY[][] => {
    const neck = mid(...q.shoulders);
    const hip = mid(...q.hips);
    return [[neck, hip], [q.shoulders[0], q.shoulders[1]], [q.hips[0], q.hips[1]], [neck, { x: neck.x + (q.head.x - neck.x) * 0.5, y: neck.y + (q.head.y - neck.y) * 0.5 }],
      ...[0, 1].flatMap((i) => [[q.shoulders[i], q.elbows[i], q.hands[i]], [q.hips[i], q.knees[i], q.ankles[i]]])];
  };

  // ---------- where to be ----------
  if (p.move && ref) {
    const goal = outline(FORMS[p.move.form], p.move.face, ref, feet, p.regular);
    const wide = ref.torso * 0.34;
    c.save();
    c.globalAlpha = p.good ? 0.3 : 0.42;
    // One flat shape: paint it solid on its own layer, then lay it down once.
    const layer = (soft ??= document.createElement('canvas'));
    if (layer.width !== canvas.width || layer.height !== canvas.height) {
      layer.width = canvas.width;
      layer.height = canvas.height;
    }
    const l = layer.getContext('2d')!;
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.clearRect(0, 0, layer.width, layer.height);
    l.setTransform(-zoom, 0, 0, zoom, p.w * zoom, 0);
    l.lineCap = l.lineJoin = 'round';
    l.strokeStyle = l.fillStyle = p.good ? TEAL : CREAM;
    const stroke = (pts: XY[], width: number) => {
      l.lineWidth = width;
      l.beginPath();
      pts.forEach((q, i) => (i ? l.lineTo(q.x, q.y) : l.moveTo(q.x, q.y)));
      l.stroke();
    };
    stroke([mid(...goal.shoulders), mid(...goal.hips)], wide * (p.move.face === 'front' ? 1.25 : 1.05));
    stroke([goal.shoulders[0], goal.shoulders[1]], wide * 0.6);
    for (const i of [0, 1]) {
      stroke([goal.hips[i], goal.knees[i], goal.ankles[i]], wide * 0.62);
      if (p.move.face === 'front') stroke([goal.shoulders[i], goal.elbows[i], goal.hands[i]], wide * 0.36);
    }
    l.beginPath();
    l.arc(goal.head.x, goal.head.y, ref.torso * 0.23, 0, 7);
    l.fill();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(layer, 0, 0);
    c.restore();
  }

  // ---------- where you are ----------
  const lines = skeleton(j);
  c.lineWidth = torso * 0.105;
  c.strokeStyle = DARK;
  lines.forEach(path);
  c.lineWidth = torso * 0.055;
  c.strokeStyle = p.good ? TEAL : CREAM;
  lines.forEach(path);
  const cue = p.cue;
  if (cue?.part) {
    c.strokeStyle = ORANGE;
    c.lineWidth = torso * 0.075;
    const chain = LIMBS[cue.part];
    if (chain.length > 1) for (const i of cue.part === 'fronthand' ? [0] : [0, 1]) path(chain.map((k) => (j[k] as [XY, XY])[i]));
  }
  c.fillStyle = p.good ? TEAL : CREAM;
  for (const k of ['shoulders', 'elbows', 'hands', 'hips', 'knees', 'ankles'] as const)
    for (const q of j[k]) {
      c.beginPath();
      c.arc(q.x, q.y, torso * 0.05, 0, 7);
      c.fill();
    }

  // ---------- what to move, and which way ----------
  if (!cue?.part) return;
  const bob = p.calm ? 0.5 : 0.5 + 0.5 * Math.sin(p.time * 5.5);
  const toe = p.regular ? 1 : -1;
  const nose = -toe;
  const spots: XY[] = cue.part === 'head' ? [j.head] : cue.part === 'fronthand' ? [j.hands[0]] : cue.part === 'hips' ? [mid(...j.hips)] : cue.part === 'shoulders' ? [mid(...j.shoulders)] : cue.part === 'body' ? [mid(...j.hips)] : [...j[cue.part]];
  if (!cue.way) {
    for (const q of spots) {
      c.beginPath();
      c.lineWidth = torso * 0.07;
      c.strokeStyle = ORANGE;
      c.arc(q.x, q.y, torso * (0.34 + 0.06 * bob), 0, 7);
      c.stroke();
    }
    return;
  }
  const centre = mid(...j.shoulders);
  for (const q of spots) {
    const outward = Math.sign(q.x - centre.x) || 1;
    const d: XY = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, out: { x: outward, y: 0 }, in: { x: -outward, y: 0 }, toes: { x: toe, y: 0 }, heels: { x: -toe, y: 0 }, nose: { x: nose, y: 0 }, tail: { x: -nose, y: 0 } }[cue.way];
    if (cue.part === 'hands' && cue.way === 'in') {
      const to = { x: centre.x - q.x, y: centre.y + torso * 0.25 - q.y };
      const l = Math.hypot(to.x, to.y) || 1;
      d.x = to.x / l;
      d.y = to.y / l;
    }
    const gap = torso * (0.24 + 0.16 * bob);
    const len = torso * 0.62;
    const a = { x: q.x + d.x * gap, y: q.y + d.y * gap };
    const b = { x: a.x + d.x * len, y: a.y + d.y * len };
    const side = { x: -d.y, y: d.x };
    const head = torso * 0.24;
    const tip = (w: number, col: string) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      path([a, b]);
      path([{ x: b.x - d.x * head + side.x * head, y: b.y - d.y * head + side.y * head }, b, { x: b.x - d.x * head - side.x * head, y: b.y - d.y * head - side.y * head }]);
    };
    tip(torso * 0.25, DARK);
    tip(torso * 0.14, ORANGE);
  }
}
let soft: HTMLCanvasElement | null = null;
