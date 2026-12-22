/**
 * What tomorrow does with the three things only yesterday can start (seeds.ts).
 * The boat that was let go comes back for you. What was in the egg is grown.
 * The light that was lit has begun to look for people. None of them is tied to
 * land you kept: they come to wherever you are.
 */
import { AdditiveBlending, Box3, BoxGeometry, type BufferGeometry, ConeGeometry, Group, Mesh } from 'three';
import { dress, Kit, type Look } from '../kit';
import { mat, plaster } from '../materials';
import { clamp, ROUND, smooth } from '../time';
import type { Frame, PlaceSpec, Solid } from '../types';
import { PLACES } from './index';
import { crisp, ease, V, type P2 } from './shapes';

/** The short way round the ring. */
const round = (dx: number) => dx - ROUND * Math.round(dx / ROUND);
const around = (x: number) => ((x % ROUND) + ROUND) % ROUND;
const turnTo = (from: number, to: number) => {
  const d = to - from;
  return d - Math.PI * 2 * Math.round(d / (Math.PI * 2));
};
/** These go all the way round, so they can never be culled by where they began. */
const everywhere = (g: BufferGeometry): BufferGeometry => {
  g.boundingBox = new Box3(V(0, -40, -400), V(ROUND, 220, 400));
  return g;
};
/** What each of them is busy with, so that they do not crowd you. */
const busy = { ferry: false, bird: false, sailing: false, top: false };

// ---------------------------------------------------------------- the ship

const S = 11, DECK = 6.65, BOW = 19.6, BEAM = 9.1, PLANK = 15, LAST = 2326, FIRST = 74;
/** Half the width of the deck at a distance from the middle of the boat. */
const wide = (lx: number) => clamp(BEAM - ((Math.abs(lx) - 0.3) * (BEAM - 0.2)) / (BOW - 0.3), 0, BEAM);
/** The way it goes, past the best of the day: hour (as x) and z. */
const WAY: P2[] = [[0, 0], [300, -60], [600, 10], [800, 40], [1000, 130], [1200, 70], [1370, -70], [1540, 40], [1700, 90], [1860, -40], [2060, 40], [2220, -20], [2400, 0]];
function wayAt(x: number): number {
  const i = clamp(WAY.findIndex((p) => p[0] > x) - 1, 0, WAY.length - 2), [a, u] = WAY[i], [c, v] = WAY[i + 1];
  return u + (v - u) * smooth(a, c, x);
}

function hull(): BufferGeometry {
  const k = new Kit(), PAPER = '#fdf6e6', SHADE = '#8fb4d8';
  const face = (look: Look, inner: Look, p: [number, number, number][]) => {
    const q = p.map((v) => v.map((c) => c * S) as [number, number, number]);
    k.triangle(look, q).triangle(inner, [q[0], q[2], q[1]]);
  };
  for (const m of [-1, 1]) {
    const mid: [number, number, number] = [0, 0.62, 0.86 * m];
    face(m > 0 ? PAPER : SHADE, PAPER, m > 0 ? [[-1.15, 0, 0], [1.15, 0, 0], mid] : [[1.15, 0, 0], [-1.15, 0, 0], mid]);
    for (const e of [-1, 1]) {
      const a: [number, number, number] = [1.15 * e, 0, 0], bow: [number, number, number] = [2.1 * e, 0.88, 0];
      face(e * m > 0 ? SHADE : PAPER, SHADE, e * m > 0 ? [a, bow, mid] : [bow, a, mid]);
    }
    // The folded peak, for a sail.
    face(m > 0 ? SHADE : PAPER, PAPER, m > 0 ? [[-1.05, 0.55, 0.05], [1.05, 0.55, 0.05], [0, 2.05, 0]] : [[1.05, 0.55, -0.05], [-1.05, 0.55, -0.05], [0, 2.05, 0]]);
  }
  k.slab('#e8c9a4', 0, DECK - 0.1, 0, [[-BOW + 0.7, 0], [-0.3, BEAM - 0.3], [0.3, BEAM - 0.3], [BOW - 0.7, 0], [0.3, 0.3 - BEAM], [-0.3, 0.3 - BEAM]], 0.2, [-Math.PI / 2, 0, 0]);
  for (const e of [-1, 1]) {
    k.cyl('#27479c', e * 12.4, DECK, 0, 0.12, 2.6, 0.09, 10).ball({ color: '#ffe2b4', glow: 1 }, e * 12.4, DECK + 2.9, 0, 0.42, 1, 0, 16);
  }
  return everywhere(k.build());
}

export const ferry: PlaceSpec = {
  id: 'ferry', name: 'The Ship', quiet: true, x: 1330, z: 0, r: 1, days: [2],
  build(b) {
    if (!b.has('boat')) return;
    const boat = new Mesh(hull(), plaster);
    const plank = new Mesh(new Kit().box('#27479c', 0, -0.16, 0.5, 2.6, 0.16, 1).box('#fdf6e6', 0, -0.02, 0.5, 2, 0.03, 1).build(), plaster);
    boat.add(plank);
    b.add(boat);
    const lamp = b.lamp({ x: 0, y: 0, z: 0, r: 44, color: '#ffe2b4', power: 1.6 });

    const carry = { vx: 0, vz: 0, w: 0, cx: 0, cz: 0 };
    type Box = Extract<Solid, { kind: 'box' }>;
    /** Boxes in the boat's own space: across, along, size, turn, floor and top above the keel. */
    const parts: { q: Box; lx: number; lz: number; r: number; y0: number; y1: number }[] = [];
    const part = (lx: number, lz: number, hw: number, hd: number, r: number, y0: number, y1: number) => {
      const q = b.solid({ kind: 'box', x: 0, z: 0, hw, hd, rot: 0, y0: 900, y1: 901, carry }) as Box;
      parts.push({ q, lx, lz, r, y0, y1 });
    };
    for (let i = -9; i < 9; i++) part((i + 0.5) * 2, 0, 1.01, wide((i + 0.5) * 2) + 0.05, 0, DECK - 0.3, DECK);
    part(0, 0, 10.6, 0.7, 0, DECK - 1, DECK + 9);
    // The hull itself, so nobody stands inside it.
    part(0, 0, 13, 3.4, 0, 0.3, DECK - 0.8);
    for (const e of [-1, 1]) for (const m of [-1, 1]) {
      const a = [m > 0 ? 1.5 : 0, wide(m > 0 ? 1.5 : 0)], c = [BOW, 0.5], dx = (c[0] - a[0]) * e, dz = (c[1] - a[1]) * m;
      part(((a[0] + c[0]) / 2) * e, ((a[1] + c[1]) / 2 + 0.2) * m, Math.hypot(dx, dz) / 2, 0.2, Math.atan2(-dz, dx), DECK - 1, DECK + 4);
    }
    const ramp = b.solid({ kind: 'box', x: 0, z: 0, hw: 1.3, hd: PLANK / 2, rot: 0, y0: 900, y1: 901, y2: 900, carry }) as Box;

    const pos = V(0, 0, 0), was = V(0, 0, 0), goal = V(0, 0, 0), park = V(0, 0, 0), stood = V(0, 0, 0);
    let yaw = 0, yawWas = 0, turn = 0, out = 0, foot = 0, state: 'near' | 'land' | 'wait' | 'sail' = 'near', t = 0, dir = 1, speed = 0, placed = false, said = false, told = false, rest = 0;
    const local = (f: Frame) => {
      const dx = round(f.x - pos.x), dz = f.z - pos.z, c = Math.cos(yaw), s = Math.sin(yaw);
      return { lx: dx * c - dz * s, lz: dx * s + dz * c };
    };
    return {
      reach: 1e6,
      update(f) {
        if (!Number.isFinite(f.y)) return;
        const dt = Math.min(f.dt, 0.05);
        if (!placed) {
          placed = true;
          pos.set(around(f.x + 130), f.y + 46, clamp(f.z - 70, -330, 330));
          yaw = 0.5;
        }
        was.copy(pos);
        yawWas = yaw;
        t += dt;
        const at = local(f), aboard = Math.abs(at.lx) < BOW && Math.abs(at.lz) < wide(at.lx) + 0.4 && f.y > pos.y + DECK - 1.5 && f.y < pos.y + DECK + 3;
        const ease1 = (rate: number, top: number, up: number) => {
          const dx = round(goal.x - pos.x), dz = goal.z - pos.z, d = Math.hypot(dx, dz), v = Math.min(top, d * rate);
          speed += clamp(v - speed, -30 * dt, 14 * dt);
          if (d > 1e-3) {
            const go = Math.min(d, speed * dt);
            pos.x += (dx / d) * go;
            pos.z += (dz / d) * go;
          }
          const rise = goal.y - pos.y;
          pos.y += Math.sign(rise) * Math.min(Math.abs(rise), clamp(Math.abs(rise) * 0.9, 0.5, up) * dt);
          return d;
        };
        busy.ferry = state !== 'near';
        if (state === 'near') {
          // It keeps you company from a little way off, and comes down when you stop.
          const dx = round(f.x - pos.x), dz = f.z - pos.z, d = Math.hypot(dx, dz);
          if (d > 150) goal.set(around(f.x - (dx / d) * 85), 0, clamp(f.z - (dz / d) * 85, -360, 360));
          else goal.set(pos.x, 0, pos.z);
          goal.y = f.y + 30 + Math.sin(f.time * 0.4) * 1.2;
          ease1(0.35, 30, 7);
          yaw += clamp(turnTo(yaw, Math.atan2(-dz, dx) + Math.PI / 2) * 0.3, -0.15, 0.15) * dt;
          out = Math.max(0, out - dt);
          if (!told && t > 9 && d < 175 && f.still < 0.5) {
            told = true;
            b.say('Your boat. It is waiting for you to stand still.');
          }
          if (f.still > 2.2 && d < 260 && t > rest && !busy.bird) {
            state = 'land';
            told = true;
            t = 0;
            // In front of you if there is room there, otherwise wherever there is most.
            const far = 3.4 + PLANK + BEAM;
            let best = -Infinity;
            for (const way of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI]) {
              const cx = f.x - Math.sin(f.yaw + way) * far, cz = f.z - Math.cos(f.yaw + way) * far;
              let room = 14 - Math.abs(way) * 5;
              for (const q of PLACES) if (!q.quiet && (!q.days || q.days.includes(2))) room = Math.min(room, Math.hypot(round(cx - q.x), cz - q.z) - q.r * 0.75 - Math.abs(way) * 5);
              if (room > best) {
                best = room;
                turn = f.yaw + way;
              }
            }
            const fx = -Math.sin(turn), fz = -Math.cos(turn);
            foot = f.y;
            park.set(around(f.x + fx * far), Math.max(f.y - 0.2, b.ground(around(f.x + fx * far), f.z + fz * far) - 1.4), f.z + fz * far);
            goal.copy(park);
            goal.y += 16;
            b.sound('cloth', pos.x, pos.y + 12, pos.z);
            stood.set(f.x, f.y, f.z);
          }
        } else if (state === 'land') {
          const d = ease1(1, 30, 12);
          yaw += clamp(turnTo(yaw, turn) * 1.6, -0.9, 0.9) * dt;
          if (d < 9) goal.y = park.y;
          if (d < 0.4 && Math.abs(pos.y - park.y) < 0.25 && Math.abs(turnTo(yaw, turn)) < 0.03) {
            pos.y = park.y;
            out = Math.min(1, out + dt * 0.7);
            if (out >= 1) {
              state = 'wait';
              t = 0;
              b.sound('thud', pos.x, foot, pos.z, 0.6, 1.3);
              if (Math.abs(turnTo(f.yaw, turn)) > 0.75) b.say('It has landed. Look round.');
            }
          }
          // Changed your mind.
          if (Math.hypot(round(f.x - stood.x), f.z - stood.z) > 24) {
            state = 'near';
            t = 0;
            rest = 2;
          }
        } else if (state === 'wait') {
          speed = 0;
          if (aboard && Math.abs(at.lz) < BEAM - 0.6 && t > 2) {
            state = 'sail';
            t = 0;
            dir = pos.x < ROUND / 2 ? 1 : -1;
            b.sound('creak', pos.x, pos.y + DECK, pos.z);
            b.sound('cloth', pos.x, pos.y + 14, pos.z);
            if (!said) {
              said = true;
              b.say('Somebody let it go. It came back.');
            }
          }
          if (!aboard) {
            t = Math.min(t, 1.2);
            if (Math.hypot(round(f.x - pos.x), f.z - pos.z) > 60) {
              state = 'near';
              t = 0;
              rest = 6;
            }
          }
        } else {
          out = Math.max(0, out - dt * 0.7);
          const left = dir > 0 ? LAST - pos.x : pos.x - FIRST;
          const want = out > 0 ? 0 : clamp(left * 0.4, 0, 17);
          speed += clamp(want - speed, -5 * dt, 2.6 * dt);
          const nx = pos.x + dir * speed * dt, z = wayAt(clamp(nx + dir * 26, 0, ROUND));
          const vz = clamp((z - pos.z) * 0.28, -speed * 0.6, speed * 0.6);
          pos.x = clamp(nx, 1, ROUND - 1);
          pos.z += vz * dt;
          const low = left < 60 ? smooth(4, 60, left) : 1, land = b.ground(pos.x, pos.z);
          pos.y += clamp((land + 34 * low * smooth(0, 6, t) + Math.sin(f.time * 0.5) * 0.5 * low - pos.y) * 0.7, -6, 6) * dt;
          let head = Math.atan2(-vz, dir * Math.max(speed, 0.01));
          // Paper has two bows: whichever is nearer goes first.
          if (Math.abs(turnTo(yaw, head)) > Math.PI / 2) head += Math.PI;
          yaw += clamp(turnTo(yaw, head) * 0.4, -0.16, 0.16) * dt * smooth(1, 6, speed);
          if (!aboard) {
            if (t > 3) {
              state = 'near';
              t = 0;
              rest = 5;
            }
          } else if (left < 5 && speed < 1.5) {
            state = 'wait';
            foot = b.ground(pos.x, pos.z);
            park.copy(pos);
            t = -8;
            out = 0;
          }
        }
        if (state === 'wait' && out < 1) out = Math.min(1, out + dt * 0.7);

        // How it moved, for whoever is standing on it.
        carry.vx = round(pos.x - was.x) / f.dt;
        carry.vz = (pos.z - was.z) / f.dt;
        carry.w = turnTo(yawWas, yaw) / f.dt;
        carry.cx = pos.x;
        carry.cz = pos.z;
        const c = Math.cos(yaw), s = Math.sin(yaw), bob = state === 'wait' ? 0 : 1;
        boat.position.copy(pos);
        boat.rotation.set(0.012 * bob * Math.sin(f.time * 0.7), yaw, 0.01 * bob * Math.sin(f.time * 0.9));
        // Solids are put near the player's side of midnight.
        const ox = f.x + round(pos.x - f.x);
        for (const p of parts) {
          p.q.x = ox + p.lx * c + p.lz * s;
          p.q.z = pos.z - p.lx * s + p.lz * c;
          p.q.rot = yaw + p.r;
          p.q.y0 = pos.y + p.y0;
          p.q.y1 = pos.y + p.y1;
        }
        const drop = pos.y + DECK - foot, reach = PLANK * ease(out);
        plank.visible = out > 0.02;
        plank.position.set(0, DECK + 0.02, BEAM - 0.5);
        plank.rotation.x = Math.atan2(drop, PLANK);
        plank.scale.z = Math.hypot(drop, PLANK) * Math.max(0.02, ease(out)) * 1.03;
        const lz = BEAM - 0.5 + PLANK / 2;
        ramp.x = ox + lz * s;
        ramp.z = pos.z + lz * c;
        ramp.rot = yaw;
        const ready = state === 'wait' && reach > PLANK * 0.98;
        ramp.y1 = ready ? pos.y + DECK : 901;
        ramp.y2 = ready ? foot : 900;
        ramp.y0 = ready ? pos.y + DECK - 0.4 : 900;
        lamp.power = 1.3 * (1 - smooth(5, 6.5, f.hour) * (1 - smooth(17.5, 19, f.hour)));
        lamp.pos.set(ox + 12.4 * c, pos.y + DECK + 2.9, pos.z - 12.4 * s);
        busy.sailing = aboard && state === 'sail';
      },
    };
  },
};

// ---------------------------------------------------------------- what was in the egg

const SHELL = '#fbf2e2', YOLK = '#e9a13c', COBALT = '#27479c';

/** A turned form lying along z, nose to +z, smoothed between its few radii. */
function along(k: Kit, look: Look, pts: P2[], seg = 32, lift = 0) {
  const o: P2[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let j = 0; j < 4; j++) {
      const t = j / 4, f = (n: 0 | 1) => 0.5 * (2 * p[1][n] + (p[2][n] - p[0][n]) * t + (2 * p[0][n] - 5 * p[1][n] + 4 * p[2][n] - p[3][n]) * t * t + (3 * p[1][n] - p[0][n] - 3 * p[2][n] + p[3][n]) * t * t * t);
      o.push([Math.max(0.001, f(0)), f(1)]);
    }
  }
  o.push(pts[pts.length - 1]);
  k.lathe(look, 0, lift, 0, o, seg, [Math.PI / 2, 0, 0]);
}
/** One blade of a wing, from the origin out along +x; pale above, yolk below. */
function blade(side: number, len: number, root: number, tip: number, top: string): BufferGeometry {
  const o: P2[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    o.push([u * len * side, (root + (tip - root) * u) * 0.42 + Math.sin(u * Math.PI) * 0.5]);
  }
  for (let i = 0; i <= 14; i++) {
    const u = 1 - i / 14;
    o.push([u * len * side, -(root + (tip - root) * u) * 0.58 - Math.sin(u * Math.PI) * 0.9]);
  }
  const pts = side > 0 ? o.reverse() : o;
  return new Kit().slab(top, 0, 0.09, 0, pts, 0.18, [Math.PI / 2, 0, 0]).slab(YOLK, 0, -0.09, 0, pts, 0.18, [Math.PI / 2, 0, 0]).build();
}

export const bird: PlaceSpec = {
  id: 'bird', name: 'What was in it', quiet: true, x: 1200, z: 0, r: 1, days: [2],
  build(b) {
    if (!b.has('egg')) return;
    const body = new Group(), k = new Kit();
    along(k, SHELL, [[0.05, -15], [0.5, -12], [1.1, -8.5], [1.9, -4.5], [2.6, -0.5], [2.85, 2.6], [2.5, 5], [1.9, 6.6], [1.2, 7.4], [0.05, 7.7]], 36);
    // A tail like a fan that has been sat on, and a stripe to say which way is up.
    k.slab(COBALT, 0, 0, -13, [[-0.5, 1], [0.5, 1], [3.4, -5.4], [1.2, -6.4], [0, -6.6], [-1.2, -6.4], [-3.4, -5.4]], 0.16, [Math.PI / 2, 0, 0]);
    body.add(new Mesh(everywhere(k.build()), plaster));
    const neck = new Group(), nk = new Kit();
    along(nk, SHELL, [[0.05, -1.7], [1.2, -1.2], [1.72, 0], [1.5, 1.6], [1.12, 4], [0.95, 6.2], [0.92, 8]], 28);
    neck.add(new Mesh(nk.build(), plaster));
    neck.position.set(0, 0.35, 5.6);
    const head = new Group(), hk = new Kit();
    along(hk, SHELL, [[0.05, -1.5], [0.8, -1.1], [1.28, 0], [1.2, 1.1], [0.8, 2], [0.62, 2.3]], 30);
    along(hk, YOLK, [[0.6, 2.1], [0.44, 2.9], [0.2, 4.1], [0.03, 5.2]], 22);
    head.add(new Mesh(hk.build(), plaster));
    head.position.set(0, 0, 8.1);
    const lids: Mesh[] = [], pupils: Mesh[] = [];
    for (const s of [-1, 1]) {
      const e = new Kit().ball({ color: '#ffffff', glow: 0.12 }, 0, 0, 0, 0.62, [0.42, 1, 1], 0, 24).build();
      const p = new Kit().ball('#141233', 0, 0, 0, 0.33, [0.4, 1, 1], 0, 18).build();
      const eye = new Mesh(e, plaster), pupil = new Mesh(p, plaster);
      eye.position.set(s * 1.02, 0.42, 0.75);
      eye.rotation.y = -s * 0.42;
      pupil.position.set(s * 0.2, 0, 0.06);
      eye.add(pupil);
      head.add(eye);
      lids.push(eye);
      pupils.push(pupil);
    }
    neck.add(head);
    body.add(neck);
    const wings = [-1, 1].map((s) => {
      const inner = new Group(), outer = new Group();
      inner.add(new Mesh(blade(s, 9.6, 6.4, 5, SHELL), plaster));
      outer.add(new Mesh(blade(s, 13.5, 5, 0.7, COBALT), plaster));
      outer.position.x = s * 9.4;
      inner.position.set(s * 1.3, 0.9, 2.4);
      inner.add(outer);
      body.add(inner);
      return { s, inner, outer };
    });
    body.rotation.order = 'YXZ';
    neck.rotation.order = head.rotation.order = 'YXZ';
    b.add(body);

    const pos = V(0, 0, 0), v = V(38, 0, 0), want = V(0, 0, 0), hold = V(0, 0, 0), to = V(0, 0, 0);
    let side = 0, placed = false, yaw = Math.PI / 2, bank = 0, pitch = 0, beat = 0, looking = -1, rest = 5, ny = 0, np = 0, tilt = 0, called = false;
    return {
      reach: 1e6,
      update(f) {
        if (!Number.isFinite(f.y)) return;
        const dt = Math.min(f.dt, 0.05);
        if (!placed) {
          // Far enough off to be a speck, on its way.
          placed = true;
          pos.set(around(f.x - 420), f.y + 90, 60);
        }
        const dx = round(f.x - pos.x), dz = f.z - pos.z, d = Math.hypot(dx, dz), ground = b.ground(around(f.x), f.z), high = f.y - ground > 14 || busy.sailing || busy.top;
        rest -= dt;
        // Stand still under it for a moment and it comes down to see what you are.
        if (looking < 0 && f.still > 1.6 && rest < 0 && d < 520 && !busy.ferry && !high) {
          looking = 0;
          called = false;
          hold.set(-Math.sin(f.yaw), 0, -Math.cos(f.yaw));
          to.set(f.x, f.y, f.z);
        }
        let grip = 1.1;
        if (looking >= 0) {
          want.set(round(around(f.x + hold.x * 22) - pos.x), f.y + 8.2 - pos.y, f.z + hold.z * 22 - pos.z);
          const off = want.length();
          want.multiplyScalar(Math.min(1.1, 52 / Math.max(off, 1)));
          grip = off < 60 ? 2.6 : 1.4;
          if (off < 5) {
            looking += dt;
            if (!called) {
              called = true;
              b.sound('breath', pos.x, pos.y, pos.z, 1.2, 1.15);
            }
          }
          if (looking > 13 || Math.hypot(f.x - to.x, f.z - to.z) > 9 || busy.ferry) {
            looking = -1;
            rest = 32;
            b.sound('cloth', pos.x, pos.y, pos.z, 1.2, 0.7);
          }
        } else if (high) {
          // Company, when you are up here too.
          const a = f.time * 0.24, gx = f.x + Math.cos(a) * 46, gz = f.z + Math.sin(a) * 46;
          want.set(round(around(gx) - pos.x), f.y + 5 + 5 * Math.sin(a * 1.7) - pos.y, gz - pos.z);
          want.multiplyScalar(Math.min(0.9, 46 / Math.max(want.length(), 1)));
        } else {
          // Round and round the day; low over you once a lap.
          const low = smooth(330, 90, d) * (rest < 28 ? 1 : 0), zz = 130 * Math.sin((pos.x / ROUND) * Math.PI * 6);
          want.set(38 - 8 * low, ((low > 0 ? f.y + 15 : 0) * low + (74 + 14 * Math.sin(f.time * 0.13)) * (1 - low) - pos.y) * 0.55, (zz + (f.z + 9 - zz) * smooth(420, 160, d) - pos.z) * 0.4);
        }
        v.lerp(want, 1 - Math.exp(-dt * grip));
        pos.x = around(pos.x + v.x * dt);
        pos.y = Math.max(pos.y + v.y * dt, b.ground(pos.x, pos.z) + 7);
        pos.z = clamp(pos.z + v.z * dt, -395, 395);
        const run = Math.hypot(v.x, v.z), stay = looking >= 0 && run < 9;
        const aim = stay ? Math.atan2(dx, dz) : Math.atan2(v.x, v.z), dy = turnTo(yaw, aim);
        yaw += dy * (1 - Math.exp(-dt * (stay ? 2.2 : 1.5)));
        bank += (clamp(-dy * 1.1, -0.75, 0.75) - bank) * (1 - Math.exp(-dt * 1.6));
        pitch += ((stay ? -0.12 : clamp(-v.y / Math.max(run, 10), -0.5, 0.5)) - pitch) * (1 - Math.exp(-dt * 1.5));
        body.position.copy(pos);
        body.rotation.set(pitch, yaw, bank);

        // Slow wings: quick only when it hangs in the air or climbs.
        const work = stay ? 1 : clamp(0.35 + v.y * 0.08, 0.12, 1), rate = 1.5 + 2.1 * work, was = Math.sin(beat);
        beat += dt * rate;
        if (was > 0 && Math.sin(beat) <= 0 && d < 70) b.sound('cloth', pos.x, pos.y, pos.z, 0.35 * work + 0.1, 0.6);
        for (const w of wings) {
          w.inner.rotation.z = w.s * (0.12 + 0.42 * work * Math.sin(beat));
          w.outer.rotation.z = w.s * (-0.1 + 0.5 * work * Math.sin(beat - 0.95));
          w.inner.rotation.y = w.s * (stay ? 0.12 : 0.05);
        }

        // It looks at you whenever it can.
        const ex = Math.sin(yaw) * 9, ez = Math.cos(yaw) * 9, hx = dx - ex, hz = dz - ez, away = Math.hypot(hx, hz);
        const see = d < 190 ? 1 : 0, ty = clamp(turnTo(yaw, Math.atan2(hx, hz)), -1.5, 1.5) * see, tp = clamp(Math.atan2(pos.y + 0.5 - (f.y + 1.7), away), -0.4, 1.3) * see;
        const kk = 1 - Math.exp(-dt * 2.4);
        ny += (ty - ny) * kk;
        np += (tp - pitch - np) * kk;
        neck.rotation.set(np * 0.62, ny * 0.5, 0);
        // First with one eye, then with the other.
        const one = stay ? (looking % 7 < 3.6 ? 1 : -1) : 0;
        side += (one * 1.12 - side) * kk;
        tilt += (one * 0.2 - tilt) * kk;
        head.rotation.set(np * 0.38, ny * 0.5 + side, tilt);
        const blink = f.time % 5.3 < 0.16 ? 0.06 : 1;
        for (const e of lids) e.scale.y = blink;
        for (const p of pupils) p.scale.setScalar(stay ? 1.12 : 0.9);
        busy.bird = looking >= 0;
      },
    };
  },
};

// ---------------------------------------------------------------- the light

const LX = 2060, LZ = -340, TALL = 27, GALLERY = 6.4;

export const beacon: PlaceSpec = {
  id: 'beacon', name: 'The Lighthouse', quiet: true, x: LX, z: LZ, r: 30, days: [2],
  build(b) {
    if (!b.has('buoy')) return;
    const y = b.y, top = y + TALL, k = b.kit();
    // The drums have come apart and stand on nothing, one over the other.
    for (let i = 0; i < 4; i++) k.cyl(i % 2 ? '#7c6ac0' : '#efe4d4', LX, y + 4.4 + i * 5.2, LZ, 4.6 - i * 0.3, 3.9, 4.6 - (i + 0.75) * 0.3, 44);
    k.lathe('#efe4d4', LX, top - 1.4, LZ, crisp([[0.01, 0], [2.4, 0], [GALLERY, 1.1], [GALLERY, 1.4], [0.01, 1.4]]), 64);
    k.ring('#7c6ac0', LX, top + 0.02, LZ, GALLERY - 0.5, 0.09);
    k.cyl('#1c1838', LX, top, LZ, 0.7, 0.9, 0.5, 28).ball({ color: '#fff0c8', glow: 1 }, LX, top + 2.3, LZ, 1.5, 1, 0, 28);
    k.cone('#7c6ac0', LX, top + 6.4, LZ, 4.2, 2.6, 44).ball('#efe4d4', LX, top + 9.2, LZ, 0.4, 1, 0, 16);
    // The beam reaches a long way past the tower, and has to hold there too.
    (b.add(k) as Mesh).geometry.boundingBox = new Box3(V(-260, -40, -60), V(260, 60, 260));
    b.solid({ kind: 'cyl', x: LX, z: LZ, r: GALLERY, y0: top - 0.5, y1: top });
    b.solid({ kind: 'cyl', x: LX, z: LZ, r: 1.5, y0: top, y1: top + 4 });
    b.lamp({ x: LX, y: top + 2.3, z: LZ, r: 60, color: '#ffe2ac', power: 1.6 });

    const lit = { value: 0.5 };
    const glowing = mat({
      transparent: true, depthWrite: false, side: 2, head: 'uniform float uLit;', uniforms: { uLit: lit },
      // Bright along the edges, so that it reads as a path.
      fragment: 'float e=abs(vL.x)/1.6;alpha=(.32+.6*smoothstep(.8,.97,e))*uLit*(.7+.3*smoothstep(1.,.7,vL.z));',
      after: 'c=vec3(1.,.87,.6)*1.25;',
    });
    glowing.blending = AdditiveBlending;
    const haze = mat({ transparent: true, depthWrite: false, side: 2, head: 'uniform float uLit;', uniforms: { uLit: lit }, fragment: 'alpha=.13*(1.-vL.z*.7);', after: 'c=vec3(1.,.86,.58)*1.3;' });
    haze.blending = AdditiveBlending;
    const path = new Group();
    path.rotation.order = 'YXZ';
    const strip = new Mesh(dress(new BoxGeometry(3.2, 0.05, 1, 1, 1, 60).translate(0, 0, 0.5), '#ffffff'), glowing);
    const cone = () => new Mesh(dress(new ConeGeometry(1, 1, 36, 30, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), '#ffffff'), haze);
    const air = cone(), eye = new Group(), ray = cone();
    air.scale.set(4.5, 4.5, 1);
    path.add(strip, air);
    ray.scale.set(16, 16, 1);
    eye.add(ray);
    eye.rotation.order = 'YXZ';
    for (const m of [strip, air, ray]) {
      m.userData.noShadow = true;
      m.renderOrder = 6;
    }
    for (const g of [path, eye]) b.add(g);
    eye.position.set(LX, top + 2.3, LZ);
    const spot = b.lamp({ x: LX, y: top, z: LZ, r: 60, color: '#ffe2ac', power: 0 });
    const ramp = b.solid({ kind: 'box', x: LX, z: LZ, hw: 1.6, hd: 10, rot: 0, y0: 900, y1: 901, y2: 900 }) as Extract<Solid, { kind: 'box' }>;

    let a = 0.6, len = 120, foot = y, held = false, said = false, look = 0, up = 0;
    const lay = () => {
      // From the edge of the gallery down to the ground, along bearing a.
      const s = Math.sin(a), c = Math.cos(a), r0 = GALLERY - 0.6, run = len - r0, fall = top - foot;
      path.position.set(LX + s * r0, top + 0.02, LZ + c * r0);
      path.rotation.set(Math.atan2(fall, run), a, 0);
      path.scale.z = Math.hypot(run, fall);
      ramp.x = LX + s * (r0 + run / 2);
      ramp.z = LZ + c * (r0 + run / 2);
      ramp.rot = a;
      ramp.hd = run / 2;
      ramp.y1 = top;
      ramp.y2 = foot;
      ramp.y0 = top - 0.3;
    };
    lay();
    return {
      reach: 900,
      update(f) {
        if (!Number.isFinite(f.y)) return;
        const dx = f.x - LX, dz = f.z - LZ, d = Math.hypot(dx, dz), bearing = Math.atan2(dx, dz);
        const onTop = d < GALLERY + 0.3 && f.y > top - 1, off = Math.abs(turnTo(a, bearing)) * d;
        const onPath = !onTop && off < 2.2 && d < len + 1 && f.y > foot + 0.25 && f.y - b.ground(f.x, f.z) > 0.2;
        const beside = Math.abs(d - len) < 9 && off < 7;
        if (onPath || onTop) held = true;
        else if (!beside) held = false;
        if (!held) {
          // It looks for you, and lays itself down in front of your feet.
          const seen = f.near < 520 ? 1 : 0, turnBy = seen ? turnTo(a, bearing) : 0.2;
          a += clamp(turnBy * 0.9, -0.4, 0.4) * f.dt;
          const L = seen ? clamp(d - 4, 36, 250) : 170;
          len += clamp((L - len) * 0.8, -40, 40) * f.dt;
          const gx = LX + Math.sin(a) * len, gz = LZ + Math.cos(a) * len;
          foot += (b.ground(gx, gz) - 0.12 - foot) * (1 - Math.exp(-f.dt * 4));
          lay();
        }
        lit.value += ((held ? 1 : 0.62) - lit.value) * (1 - Math.exp(-f.dt * 2));
        // At the top, the other half of the light goes where you look.
        up += ((onTop ? 1 : 0) - up) * (1 - Math.exp(-f.dt * 1.6));
        look += turnTo(look, onTop ? f.yaw + Math.PI : a + Math.PI) * (1 - Math.exp(-f.dt * 3));
        const gone = 40 + 100 * up;
        eye.rotation.set(0.1 + 0.2 * up, look, 0);
        ray.scale.z = 170;
        spot.power = 2.2 * up;
        spot.pos.set(LX + Math.sin(look) * gone, y + 24, LZ + Math.cos(look) * gone);
        busy.top = onTop;
        if (onTop && !said) {
          said = true;
          b.sound('lamp', LX, top + 2, LZ);
          b.say('It goes where you look.');
        }
      },
    };
  },
};
export const thirdActs: PlaceSpec[] = [ferry, bird, beacon];
