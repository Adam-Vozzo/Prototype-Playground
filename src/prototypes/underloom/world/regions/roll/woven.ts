/**
 * The people in the cloth. They are as flat as they are drawn, and go on with their day only while nobody looks.
 *
 * What one sees holds still, a hand's breadth after one has begun to see it: whoever turns round quickly catches the last step. What one doesn't see walks,
 * and it walks towards you, because they would like to be asked. Through the Lens you are nobody, and they go on in full view. Once they know you (#truth) they
 * stop pretending: they look, they make room, and whoever stands by a door holds it.
 *
 *   woven(r, folk)   one crowd, one draw
 *   onWall(r, ...)   a place on the nearest wall in a direction, for a figure to stand
 *   byDoors(r)       two at every door
 *   fronts(r, ...)   houses, as flat as their people; paste(r, ...) the same on any cloth, lying or hanging
 */
import * as T from 'three';
import { blind } from '../../../game/blind';
import type { V3 } from '../../../game/types';
import { worldMaterial } from '../../../look/materials';
import { known as inBook, recipe, sheet, texture, type TextureName } from '../../../look/paint';
import type { Room } from '../../types';

/** Stitches in one figure's box, and texels to a stitch. */
const W = 26,
  H = 46,
  PX = 2,
  /** Metres to a stitch, for somebody two metres tall. */
  STITCH = 0.046,
  /** Grown people are a good deal taller than you; and thread catches more light than a wall does, or nobody would see them. */
  GROWN = 1.4,
  SHEEN = 1.7;
export const kinds = ['walker', 'bonnet', 'child', 'tall', 'shawl', 'cap', 'plume', 'cook', 'you'] as const;
type Kind = (typeof kinds)[number];
/** side: standing, seen from the side. a, b: a step. front, left: looking at you. up, down: dancing. offer: a hand held out. back. */
const poses = ['side', 'a', 'b', 'front', 'left', 'up', 'down', 'offer', 'back'] as const;
type Pose = (typeof poses)[number];

/* ---------- what they look like ---------- */

const line = '#2c211d',
  skin = ['#dcb48e', '#a87550', '#c79a74', '#7c5440'];
const wear: Record<Kind, { coat: string; trim: string; legs: string; hat: string; skin: number }> = {
  walker: { coat: '#9c4038', trim: '#d8b45c', legs: '#4a3a34', hat: '#3c4a5c', skin: 0 },
  bonnet: { coat: '#4c5a68', trim: '#ece0c0', legs: '#6a4a3c', hat: '#ece0c0', skin: 2 },
  child: { coat: '#c49a48', trim: '#9c4038', legs: '#4c5a68', hat: '#6a3a30', skin: 0 },
  tall: { coat: '#4a4450', trim: '#c49a48', legs: '#38323a', hat: '#2e2a32', skin: 2 },
  shawl: { coat: '#6c7446', trim: '#c9604c', legs: '#54402e', hat: '#c9604c', skin: 1 },
  cap: { coat: '#8c5a3c', trim: '#e4d6b4', legs: '#3e4a44', hat: '#6c7446', skin: 1 },
  plume: { coat: '#7c4460', trim: '#e9c86c', legs: '#ece0c0', hat: '#e9c86c', skin: 3 },
  cook: { coat: '#e4d8bc', trim: '#8a9a98', legs: '#5c4a40', hat: '#f4ecd6', skin: 0 },
  // The coat is a mustard one with a red thread at the wrist, and the hat too big.
  you: { coat: '#d0a040', trim: '#c23c30', legs: '#4c3c3a', hat: '#7a4a34', skin: 2 },
};
const draw = () =>
  sheet(W * PX * kinds.length, H * PX * poses.length, (c, rand) => {
    kinds.forEach((kind, k) =>
      poses.forEach((pose, p) => {
        const q = wear[kind],
          small = kind === 'child' ? 0.68 : kind === 'tall' ? 1.06 : 1,
          wide = kind === 'cook' || kind === 'cap' ? 2 : 0,
          skirt = kind === 'bonnet' || kind === 'shawl' || kind === 'plume' || kind === 'cook',
          face = pose === 'front' || pose === 'left' || pose === 'offer',
          front = face || pose === 'back' || pose === 'up' || pose === 'down';
        // In stitches from the middle of the feet, up.
        const b = (x: number, y: number, w: number, h: number, tone: string) => {
          c.fillStyle = tone;
          const [x0, x1] = [Math.round(x * small), Math.round((x + w) * small)],
            [y0, y1] = [Math.round(y * small), Math.round((y + h) * small)];
          c.fillRect((k * W + W / 2 + x0) * PX, ((p + 1) * H - 1 - y1) * PX, Math.max(1, x1 - x0) * PX, Math.max(1, y1 - y0) * PX);
        };
        // Legs.
        const step = pose === 'a' ? 3 : pose === 'b' ? 1 : 0,
          kick = pose === 'up' ? 3 : pose === 'down' ? -3 : 0;
        if (front) {
          b(-4, 0, 3, 13, q.legs);
          b(1 + Math.max(0, kick), kick > 0 ? 1.5 : 0, 3, 12, q.legs);
          if (kick < 0) b(-6, 1.5, 3, 11, q.legs);
          b(-5, 0, 4, 2, line);
          b(1 + Math.max(0, kick), kick > 0 ? 1 : 0, 4, 2, line);
        } else {
          b(-1.5 - step, 0, 3, 13, q.legs);
          b(-1.5 + step, 0, 3, 13, q.legs);
          b(-1.5 - step, 0, 4, 2, line);
          b(-1.5 + step, 0, 5, 2, line);
        }
        // Coat or gown.
        const w0 = front ? 11 + wide * 2 : 8 + wide;
        for (let i = 0; i < 18; i++) {
          const flare = skirt ? Math.max(0, 10 - i) * 0.55 : i < 4 ? 1 : 0,
            yy = (skirt ? 5 : 10) + i * (skirt ? 1.2 : 0.92);
          b(-w0 / 2 - flare, yy, w0 + flare * 2, 1.4, i === 0 || (skirt && i === 2) ? q.trim : q.coat);
        }
        if (front && pose !== 'back') b(-0.5, 12, 1, 14, q.trim);
        b(-w0 / 2, 17, w0, 1.2, q.trim);
        // Arms.
        const sleeve = (x: number, y: number, h: number) => (b(x, y, 3, h, q.coat), b(x, y - 2, 3, 2, skin[q.skin]));
        if (pose === 'up' || pose === 'down') {
          const s = pose === 'up' ? 1 : -1;
          b(s > 0 ? 5 : -8, 24, 3, 8, q.coat);
          b(s > 0 ? 6 : -9, 31, 3, 3, skin[q.skin]);
          b(s > 0 ? -10 : 5, 20, 5, 3, q.coat);
          b(s > 0 ? -12 : 10, 20, 2, 3, skin[q.skin]);
        } else if (pose === 'offer') {
          b(5, 21, 5, 3, q.coat);
          b(10, 21, 3, 3, skin[q.skin]);
          b(-4, 19, 6, 3, q.coat);
          b(1.5, 19, 2.4, 3, skin[q.skin]);
        } else if (front) {
          sleeve(-w0 / 2 - 2, 15, 11);
          sleeve(w0 / 2 - 1, 15, 11);
        } else sleeve(-1.5 + (pose === 'a' ? 2 : pose === 'b' ? -1 : 0), 14, 11);
        // Head: from the side it has a nose.
        b(-3, 28, 6, 7, skin[q.skin]);
        if (!front) b(3, 30.4, 1.4, 1.6, skin[q.skin]);
        if (face) {
          const look = pose === 'left' ? -1 : 0;
          b(-2 + look, 31, 1, 1.4, line);
          b(1 + look, 31, 1, 1.4, line);
          b(-1, 29, 2, 0.8, '#8c4038');
        } else if (pose === 'back') b(-3, 28, 6, 6, kind === 'child' ? '#7a4a30' : '#4a3830');
        else if (front) {
          // Eyes shut: they are listening to the music.
          b(-2, 31, 1.4, 0.8, line);
          b(1, 31, 1.4, 0.8, line);
        } else {
          b(1, 31, 1, 1.4, line);
          b(-3.6, 29, 2.6, 6, '#4a3830');
        }
        // What is on it.
        if (kind === 'walker' || kind === 'you') {
          const big = kind === 'you' ? 2 : 0;
          b(-5 - big, 34, 10 + big * 2, 1.6, q.hat);
          b(-3 - big / 2, 35, 6 + big, 4 + big, q.hat);
          b(-3 - big / 2, 35.4, 6 + big, 1.2, q.trim);
          if (big) b(1, 40, 1.4, 4, q.trim);
        } else if (kind === 'bonnet') (b(-4, 33, 8, 3, q.hat), b(-4, 29, 1.6, 5, q.hat), front && b(2.6, 29, 1.6, 5, q.hat));
        else if (kind === 'tall') (b(-4.4, 34, 9, 1.2, q.hat), b(-3, 35, 6, 6, q.hat));
        else if (kind === 'shawl') (b(-3.6, 32, 7.2, 4, q.hat), b(-w0 / 2 - 1, 22, w0 + 2, 5, q.hat), b(-w0 / 2, 21, w0, 1, q.trim));
        else if (kind === 'cap') (b(-3.6, 34, 7.2, 2.4, q.hat), b(front ? -3.6 : 1, 33.4, front ? 7.2 : 4.6, 1, q.hat));
        else if (kind === 'plume') (b(-3.4, 34, 6.8, 2, '#4a3830'), b(-2, 36, 1.6, 6, q.hat), b(-4, 38, 2, 4, q.hat));
        else if (kind === 'cook') (b(-3.4, 34, 6.8, 2, q.trim), b(-4.4, 36, 8.8, 4, q.hat));
        else b(-3.4, 33.4, 6.8, 2.6, q.hat);
        if (kind === 'walker' && !front) (b(6, 1, 1, 30, '#6a4a34'), b(3.6, 27, 5, 5, q.trim));
        if (kind === 'shawl' && !front) b(3, 9, 5, 5, '#b08c54');
        if (kind === 'you') b(front ? w0 / 2 - 1 : -1.5 + (pose === 'a' ? 2 : pose === 'b' ? -1 : 0), 14.6, 3, 1, q.trim);
      }),
    );
    // A dark thread round everybody, so that they stand off the wall they are in; and the weave.
    const { width: w, height: h } = c.canvas,
      img = c.getImageData(0, 0, w, h),
      d = img.data,
      had = new Uint8Array(w * h);
    for (let i = 0; i < had.length; i++) had[i] = d[i * 4 + 3] ? 1 : 0;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && had[y * w + x];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (!on(x, y)) {
          if (!(on(x - PX, y) || on(x + PX, y) || on(x, y - PX) || on(x, y + PX))) continue;
          d[i] = 0x34;
          d[i + 1] = 0x28;
          d[i + 2] = 0x24;
          d[i + 3] = 255;
        }
        const k = (y % 2 ? 0.86 : 1.04) * ((x + (y >> 1) * 2) % 4 === 0 ? 0.88 : 1) * (0.93 + rand() * 0.12);
        d[i] *= k;
        d[i + 1] *= k;
        d[i + 2] *= k;
      }
    c.putImageData(img, 0, 0);
  }, 4011);

/* ---------- where they are and what they do ---------- */

export interface Folk {
  at: V3;
  /** Which way the wall they are in faces. */
  yaw: number;
  kind?: number;
  size?: number;
  /** crowd: come along the wall to wherever you are. walk: to and fro. stand. dance. back: turned away. door: beside one. */
  act?: 'crowd' | 'walk' | 'stand' | 'dance' | 'back' | 'door';
  /** How far along the wall they may go, to their left and right, metres. */
  go?: [number, number];
  /** Where in the crowd they like to stand, metres from you. */
  off?: number;
  /** door: the hand is held out this way, -1 left, 1 right. */
  hand?: number;
}
interface One extends Required<Folk> {
  /** Along the wall from where they began; which way they face. */
  x: number;
  face: number;
  clock: number;
  pose: Pose;
  /** Seconds since they came into sight. */
  seen: number;
  walked: number;
  aside: number;
  normal: V3;
  right: V3;
  n: number;
}
export interface Crowd {
  all: readonly One[];
  /** Is this one being looked at? */
  seen(o: One): boolean;
  /** Put somebody somewhere, at once. */
  put(o: One, at: V3, yaw: number): void;
  /** Off: nobody moves on their own account. */
  free: boolean;
  room: string;
  /** The dance: where the empty place is, and whether you have been danced to the top. */
  gap?(): V3;
  won?(): boolean;
}
/** Those that are about, for checks. */
export const crowds = new Set<Crowd>();

const up = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  tone = new T.Color(),
  key = new T.Color(),
  grey = new T.Color(),
  dir = new T.Vector3();

/** A place on the wall that is first met from (x, y, z) in the direction of `yaw`, with a floor under it if there is one. Null if there is no wall. */
export function onWall(r: Room, x: number, y: number, z: number, yaw: number, far = 30): { at: V3; yaw: number } | null {
  const from = r.p(x, y + 1.2, z),
    n = new T.Vector3(),
    d = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
    s = r.game.solids.reach(from, d, far, n);
  if (s < 0) return null;
  if (n.dot(d) > 0) n.negate();
  const at = from.addScaledVector(d, s);
  at.addScaledVector(v.set(n.x, 0, n.z).normalize(), 0.035).y -= 1.2;
  return { at, yaw: Math.atan2(n.x, n.z) };
}

export function woven(r: Room, folk: (Folk | null | false | undefined)[]): Crowd {
  const g = r.game,
    all = folk.filter((f): f is Folk => !!f).map((f, n): One => {
      const o: One = { kind: n % 8, size: 1, act: 'stand', go: [0, 0], off: 0, hand: 1, ...f, at: f.at.clone(), x: 0, face: n % 2 ? 1 : -1, clock: n * 0.37, pose: 'side', seen: 9, walked: 0, aside: 0, normal: new T.Vector3(), right: new T.Vector3(), n };
      return o;
    }),
    crowd: Crowd = {
      all,
      free: true,
      room: r.id,
      seen,
      put(o, at, yaw) {
        o.at.copy(at);
        o.yaw = yaw;
        o.x = o.aside = 0;
        square(o);
        lay(o);
      },
    };
  const square = (o: One) => {
    o.normal.set(Math.sin(o.yaw), 0, Math.cos(o.yaw));
    o.right.crossVectors(up, o.normal);
    // They are in the wall: where that has a doorway in it they turn round.
    for (const d of Object.values(r.doors)) {
      const by = v.copy(r.p(...d.at)).sub(o.at);
      if (d.face === 'up' || d.face === 'down' || Math.abs(by.dot(o.normal)) > 1.5 || by.y > 2 || by.y < -d.high) continue;
      const s = by.dot(o.right),
        free = Math.max(0, Math.abs(s) - d.wide / 2 - 0.5);
      if (s > 0) o.go = [o.go[0], Math.min(o.go[1], free)];
      else o.go = [Math.max(o.go[0], -free), o.go[1]];
    }
  };
  all.forEach(square);
  crowds.add(crowd);
  r.off(() => void crowds.delete(crowd));
  if (!all.length) return crowd;
  if (!inBook('wovenfolk')) recipe('wovenfolk', draw);
  const geo = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(all.length * 12), 3),
    uv = new T.BufferAttribute(new Float32Array(all.length * 8), 2),
    col = new T.BufferAttribute(new Float32Array(all.length * 12).fill(0.6), 3),
    nor = new T.BufferAttribute(new Float32Array(all.length * 12), 3),
    mat = worldMaterial(texture('wovenfolk' as TextureName), { double: true }),
    mesh = new T.Mesh(geo, mat);
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', uv);
  geo.setAttribute('color', col);
  geo.setAttribute('normal', nor);
  geo.setIndex(all.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)));
  mesh.frustumCulled = false;
  r.m.group.add(mesh);
  r.off(() => {
    mesh.removeFromParent();
    geo.dispose();
    mat.dispose();
  });

  function middle(o: One) {
    return v.copy(o.at).addScaledVector(o.right, o.x + o.aside).setY(o.at.y + 1);
  }
  function seen(o: One) {
    const cam = g.camera;
    middle(o);
    if (v.distanceTo(cam.position) > 70) return false;
    v.applyMatrix4(cam.matrixWorldInverse);
    if (v.z > 0.6) return false;
    const h = -v.z * Math.tan(((cam.fov / 2) * Math.PI) / 180);
    return Math.abs(v.y) < h + 1.1 && Math.abs(v.x) < h * cam.aspect + 0.7;
  }
  function lay(o: One) {
    const w = (W * STITCH * o.size * GROWN) / 2,
      h = H * STITCH * o.size * GROWN,
      p = v.copy(o.at).addScaledVector(o.right, o.x + o.aside),
      u0 = o.kind / kinds.length,
      u1 = (o.kind + 1) / kinds.length,
      v1 = 1 - poses.indexOf(o.pose) / poses.length,
      v0 = v1 - 1 / poses.length,
      [a, b] = o.face > 0 ? [u0, u1] : [u1, u0],
      i = o.n * 4;
    [[-w, 0], [w, 0], [w, h], [-w, h]].forEach(([x, y], k) => {
      pos.setXYZ(i + k, p.x + o.right.x * x, p.y + y, p.z + o.right.z * x);
      nor.setXYZ(i + k, o.normal.x, 0, o.normal.z);
      uv.setXY(i + k, k === 0 || k === 3 ? a : b, k < 2 ? v0 : v1);
    });
    pos.needsUpdate = uv.needsUpdate = nor.needsUpdate = true;
  }
  let lit = 0;
  /** One of them a frame: the lamps they stand by don't go anywhere. */
  function light() {
    const o = all[lit++ % all.length];
    middle(o).addScaledVector(o.normal, 0.35);
    g.light.at(v, tone, key, dir);
    const k = Math.max(0.35, dir.dot(o.normal));
    tone.r += key.r * k;
    tone.g += key.g * k;
    tone.b += key.b * k;
    // It is old wool: daylight brings the colour up, not out.
    tone.lerp(grey.setScalar((tone.r + tone.g + tone.b) / 3), 0.5);
    // Under a lamp a face is a face still, and not a lamp.
    const s = Math.min(SHEEN, 0.95 / Math.max(tone.r, tone.g, tone.b, 0.01));
    for (let c = 0; c < 4; c++) col.setXYZ(o.n * 4 + c, tone.r * s, tone.g * s, tone.b * s);
    col.needsUpdate = true;
  }
  if (!blind) for (let i = 0; i < all.length; i++) light();

  let hush = 0;
  const you = new T.Vector3();
  function live(o: One, dt: number, truth: boolean) {
    const at = middle(o),
      side = you.copy(g.player.pos).sub(at),
      along = side.dot(o.right),
      near = Math.hypot(along, side.dot(o.normal));
    o.clock += dt;
    if (truth) {
      // They look up, and give you the wall if you want it.
      const room = near < 2.2 && o.act !== 'door' ? -Math.sign(along || 1) * 1.1 : 0;
      o.aside += Math.max(-dt * 1.6, Math.min(dt * 1.6, room - o.aside));
      o.face = o.act === 'door' ? o.hand : along < 0 ? 1 : -1;
      o.pose = o.act === 'door' || near < 3.2 ? 'offer' : Math.abs(along) < near * 0.3 ? 'front' : 'left';
      return;
    }
    if (o.act === 'dance') return void (o.pose = Math.floor(o.clock * 1.6) % 2 ? 'up' : 'down');
    if (o.act === 'back') return void (o.pose = 'back');
    if (o.act === 'stand' || o.act === 'door') return void ((o.pose = o.clock % 9 < 6 ? 'side' : 'front'), (o.face = along > 0 ? 1 : -1));
    let to = o.act === 'walk' ? (Math.floor((o.clock * 0.9) / Math.max(1, o.go[1] - o.go[0]) + o.n) % 2 ? o.go[0] : o.go[1]) : Math.max(o.go[0], Math.min(o.go[1], o.x + along + o.off));
    if (o.act === 'crowd' && near > 26) to = o.x;
    const d = to - o.x,
      s = Math.min(Math.abs(d), dt * 1.5);
    if (Math.abs(d) < 0.06) return void ((o.pose = 'side'), (o.face = along > 0 ? 1 : -1));
    o.x += Math.sign(d) * s;
    o.walked += s;
    o.face = Math.sign(d);
    o.pose = Math.floor(o.x * 1.7 + 40) % 2 ? 'a' : 'b';
  }
  const was: string[] = all.map(() => '');
  let first = true;
  r.onEnter(() => (first = true));
  r.every((dt) => {
    const truth = r.flag('#truth'),
      nobody = !!g.player.lens;
    hush -= dt;
    if (!blind) light();
    for (const o of all) {
      const look = seen(o);
      o.seen = look ? o.seen + dt : 0;
      // The last step of whoever turns round quickly. When one comes in, they have all just stopped.
      if (crowd.free && (truth || nobody || !look || (o.seen < 0.16 && !first))) live(o, dt, truth);
      else if (o.walked > 1.4 && look) {
        // Feet, a great many, stopping.
        if (hush < 0) g.sound.play('step-cloth', middle(o).clone(), { gain: 0.3, pitch: 0.9 + (o.n % 5) * 0.06 });
        hush = 0.35;
        o.walked = 0;
      }
      const now = `${o.pose}${o.face}${o.x.toFixed(2)}${o.aside.toFixed(2)}`;
      if (now !== was[o.n]) {
        was[o.n] = now;
        if (!blind) lay(o);
      }
    }
    first = false;
  });
  if (!blind) all.forEach(lay);
  return crowd;
}

/* ---------- houses ---------- */

/** Six fronts side by side, 64 by 80 stitches each. The fifth has a stall in it, the last the stove and a door. */
const street = () =>
  sheet(64 * 6 * PX, 160 * PX, (c, rand) => {
    const wall = ['#8c5a44', '#b09468', '#5c6c74', '#7c6250', '#94785a', '#6c4a44'],
      roof = ['#54403c', '#7c4038', '#48424c', '#8a4c38', '#5a4a40', '#3e3a44'];
    for (let i = 0; i < 6; i++) {
      const b = (x: number, y: number, w: number, h: number, tone: string) => {
          c.fillStyle = tone;
          c.fillRect((i * 64 + 32 + Math.round(x)) * PX, (79 - Math.round(y) - Math.round(h)) * PX, Math.round(w) * PX, Math.round(h) * PX);
        },
        w = 25 + ((i * 7) % 6),
        h = 40 + ((i * 11) % 13),
        lit = (x: number, y: number, ww: number, hh: number) => {
          b(x - 1, y - 1, ww + 2, hh + 2, line);
          b(x, y, ww, hh, rand() < 0.72 ? '#ffd88a' : '#4a4854');
          b(x + ww / 2 - 0.5, y, 1, hh, line);
          b(x, y + hh / 2, ww, 1, line);
          b(x - 2, y - 2, ww + 4, 1, '#d8c49c');
        };
      b(-w, 0, w * 2, h, wall[i]);
      // Courses of the wall, and timber on some.
      for (let y = 4; y < h; y += 6) b(-w, y, w * 2, 1, 'rgba(40,28,24,.28)');
      if (i % 2) for (const x of [-w, -8, 7, w - 2]) b(x, 0, 2, h, '#4c3830');
      const peak = i % 3 === 2 ? 14 : 24;
      for (let y = 0; y < peak; y++) {
        const k = i % 3 === 2 ? 1 - (y / peak) * 0.35 : 1 - y / peak;
        b(-(w + 3) * k, h + y, (w + 3) * 2 * k, 1, y % 4 === 0 ? '#2c211d' : roof[i]);
      }
      b(w * 0.4, h + peak * 0.3, 6, 18, wall[(i + 1) % 6]);
      b(w * 0.4 - 1, h + peak * 0.3 + 18, 8, 2, line);
      if (i === 4) {
        // The stall: an awning in stripes, and what is on it.
        for (let x = -20; x < 20; x += 5) b(x, 20, 5, 7, (x / 5) % 2 ? '#c9604c' : '#e9dcc0');
        b(-20, 0, 2, 20, line);
        b(18, 0, 2, 20, line);
        b(-19, 8, 38, 3, '#6a4a34');
        for (let x = -16; x < 16; x += 6) b(x, 11, 4, 3 + (x & 3), ['#c49a48', '#4c5a68', '#9c4038'][(x + 16) % 3]);
      } else if (i === 5) {
        // Somebody's stove, a kettle on it, and the pipe going up.
        b(-14, 0, 16, 16, '#38323a');
        b(-11, 4, 10, 6, '#ff9a4c');
        b(-4, 16, 3, h - 16, '#38323a');
        b(-13, 16, 7, 5, '#8a9a98');
        b(-6, 19, 3, 1, '#8a9a98');
        b(8, 0, 10, 20, line);
        b(9, 0, 8, 19, '#c7372d');
        b(10, 8, 2, 2, '#f8cf76');
      } else {
        b(-5, 0, 10, 19, line);
        b(-4, 0, 8, 18, roof[(i + 2) % 6]);
        b(2, 8, 1, 2, '#e9c86c');
        lit(-w + 6, 8, 8, 9);
        lit(w - 14, 8, 8, 9);
      }
      for (const x of [-w + 6, -4, w - 14]) lit(x, 27, 8, 8);
      if (peak > 20) lit(-3, h + 5, 6, 6);
    }
    const w = c.canvas.width, h = 80 * PX,
      img = c.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4,
          k = (y % 2 ? 0.88 : 1.04) * ((x + (y >> 1) * 2) % 4 === 0 ? 0.88 : 1) * (0.93 + rand() * 0.12);
        for (let j = 0; j < 3; j++) img.data[i + j] *= k;
      }
    c.putImageData(img, 0, 0);
    // The lower row is the ink that soaked through. Keep the same weave and window lights.
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = 90 + img.data[i] * 0.32;
      img.data[i + 1] = 80 + img.data[i + 1] * 0.32;
      img.data[i + 2] = 98 + img.data[i + 2] * 0.32;
    }
    c.putImageData(img, 0, h);
  }, 733);
/** Fronts flat against a wall. `wide`, metres; `n`, which of the six, -1 none in particular. */
export function fronts(r: Room, list: ({ at: V3; yaw: number; wide?: number; n?: number } | null)[]) {
  paste(
    r,
    list
      .filter((f): f is NonNullable<typeof f> => !!f)
      .map((f, i) => {
        const w = (f.wide ?? 6) / 2,
          h = w * 2 * (80 / 64),
          [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)];
        // Under the people, who are 35 mm off the wall.
        return { n: f.n ?? (i * 5 + 1) % 4, up: [s, 0, c], at: [[-w, 0], [w, 0], [w, h], [-w, h]].map(([x, y]) => new T.Vector3(f.at.x + c * x - s * 0.018, f.at.y + y, f.at.z - s * x - c * 0.018)) };
      }),
  );
}
/** Houses on anything: the four corners of a piece in the world, from the left of its step round; which of the six; which way it looks; and what part of the house it is. */
export function paste(r: Room, all: { at: V3[]; n: number; up: number[]; reverse?: boolean; seam?: (readonly [number, number, number] | null)[]; of?: [u0: number, v0: number, u1: number, v1: number] }[]) {
  if (blind || !all.length) return;
  if (!inBook('wovenstreet')) recipe('wovenstreet', street);
  const pos: number[] = [],
    uv: number[] = [],
    col: number[] = [],
    nor: number[] = [],
    q = new T.Vector3(),
    mid = new T.Vector3();
  for (const f of all) {
    const [u0, v0, u1, v1] = f.of ?? [0, 0, 1, 1];
    mid.set(0, 0, 0);
    for (const p of f.at) mid.addScaledVector(p, 0.25);
    f.at.forEach((p, i) => {
      pos.push(p.x, p.y, p.z);
      uv.push((f.n + (i % 3 ? u1 : u0)) / 6, ((f.reverse ? 0 : 1) + (i > 1 ? v1 : v0)) / 2);
      nor.push(f.up[0], f.up[1], f.up[2]);
      const seam = f.seam?.[i];
      if (seam) {
        col.push(...seam);
        return;
      }
      q.copy(p).lerp(mid, 0.25);
      r.game.light.at(q.set(q.x + f.up[0] * 0.5, q.y + f.up[1] * 0.5, q.z + f.up[2] * 0.5), tone, key, dir);
      const k = Math.max(0.35, dir.x * f.up[0] + dir.y * f.up[1] + dir.z * f.up[2]);
      const ink = f.reverse ? (i < 2 ? 0.53 : 0.31) : 1.5;
      col.push((tone.r + key.r * k) * ink, (tone.g + key.g * k) * ink, (tone.b + key.b * k) * ink);
    });
  }
  const geo = new T.BufferGeometry(),
    mat = worldMaterial(texture('wovenstreet' as TextureName), { double: true });
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  geo.setIndex(all.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)));
  const mesh = new T.Mesh(geo, mat);
  r.m.group.add(mesh);
  r.off(() => {
    mesh.removeFromParent();
    geo.dispose();
    mat.dispose();
  });
}

/** Somebody at each side of every door one walks through. */
export function byDoors(r: Room, skip: string[] = []): Folk[] {
  const out: Folk[] = [];
  for (const q of Object.values(r.doors)) {
    if (q.face === 'up' || q.face === 'down' || skip.includes(q.id)) continue;
    const [s, c] = [Math.sin(q.yaw), Math.cos(q.yaw)];
    for (const e of [-1, 1]) {
      // At the Press stand close to the slot, inside the last railing.
      const offset = q.wide / 2 + (q.id === 'ro-5' ? 0.6 : 1.15),
        x = q.at[0] + s * 1.6 + c * e * offset,
        z = q.at[2] + c * 1.6 - s * e * offset,
        w = onWall(r, x, q.at[1], z, q.yaw + Math.PI, 2.4);
      // Only where there is wall, and a floor to stand on.
      if (!w || r.game.solids.reach(v.copy(w.at).addScaledVector(dir.set(s, 0, c), 0.5).setY(w.at.y + 0.5), new T.Vector3(0, -1, 0), 1.2) < 0) continue;
      out.push({ ...w, act: 'door', kind: (q.id.length * 3 + e + 8) % 8, hand: -e });
    }
  }
  return out;
}

/** Your own footsteps, half a second late. */
export function late(r: Room) {
  const g = r.game,
    was = g.player.pos.clone(),
    due: { at: V3; t: number }[] = [];
  let gone = 0;
  r.every((dt) => {
    const p = g.player.pos;
    if (g.player.move === 'ground') gone += Math.min(0.5, Math.hypot(p.x - was.x, p.z - was.z));
    was.copy(p);
    if (gone > 1.5) {
      gone = 0;
      due.push({ at: p.clone(), t: 0.5 });
    }
    for (const d of due) d.t -= dt;
    if (due.length && due[0].t <= 0) g.sound.play('step-cloth', due.shift()!.at, { gain: 0.22, pitch: 0.82 });
  });
}
