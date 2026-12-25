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
  STITCH = 0.046;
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
  bonnet: { coat: '#44607c', trim: '#ece0c0', legs: '#6a4a3c', hat: '#ece0c0', skin: 2 },
  child: { coat: '#c49a48', trim: '#9c4038', legs: '#44607c', hat: '#6a3a30', skin: 0 },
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
}

const up = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  tone = new T.Color(),
  key = new T.Color(),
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
  };
  all.forEach(square);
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
    const w = (W * STITCH * o.size) / 2,
      h = H * STITCH * o.size,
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
    const k = Math.max(0.25, dir.dot(o.normal));
    for (let c = 0; c < 4; c++) col.setXYZ(o.n * 4 + c, tone.r + key.r * k, tone.g + key.g * k, tone.b + key.b * k);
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

/** Somebody at each side of every door one walks through. */
export function byDoors(r: Room, skip: string[] = []): Folk[] {
  const out: Folk[] = [];
  for (const q of Object.values(r.doors)) {
    if (q.face === 'up' || q.face === 'down' || skip.includes(q.id)) continue;
    const [s, c] = [Math.sin(q.yaw), Math.cos(q.yaw)];
    for (const e of [-1, 1]) {
      const x = q.at[0] + s * 1.6 + c * e * (q.wide / 2 + 1.15),
        z = q.at[2] + c * 1.6 - s * e * (q.wide / 2 + 1.15),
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
