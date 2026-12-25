/**
 * Old Pike, nine metres, who has never been told no. It would like to know what you taste of.
 *
 * Arena: the bottom of a pool, level, 40 x 22 m at the least, under 10 m of water, with two or three places where air comes up.
 *   'pike'   the middle of the bottom (any height: the floor is found under it)
 * It goes for what is in front of its mouth, so that is where to hit it: a blow on the palate as the jaws are about to shut chokes it, a pin in
 * there props them, and a pin with a charge on it more than that. An eel, brought to it, is all it ever wanted. Leave `pike` out of the
 * room's own `life`; this is him. Floating is no way out of it: it comes up for whatever does. Nobody has to fight him: he only turns to look at
 * whoever goes round by the edge, more than 12 m from the middle, and the doors stay open for anybody who has had enough.
 */
import * as T from 'three';
import type { Coat, Mason, P } from '../areas/mason';
import { thing } from '../game/registry';
import type { Entity, V3 } from '../game/types';
import { mists, type Mist } from '../look/air';
import { piece } from './bits';
import { clamp, damp, middle, turnTo, type Body, type BossPlan, type Fight, type Ring } from './fight';
import { under } from './moves';

const skin = (tint: number, more: Coat = {}) => ({ tex: 'silk', tint, cell: 99, solid: false, ...more }) as const satisfies Coat,
  back = skin(0x4e5c3c),
  flank = skin(0x8d9c5e),
  spot = skin(0xc9cf94),
  belly = skin(0xded8ba),
  fin = skin(0xa8643c, { double: true }),
  palate = skin(0xf2c4b4, { double: true }),
  tooth = { tex: 'plain', tint: 0xf4efdc, cell: 99, solid: false } as const satisfies Coat,
  gold = { tex: 'plain', tint: 0xe9b84a, cell: 99, solid: false } as const satisfies Coat,
  black = { tex: 'plain', tint: 0x14161a, cell: 99, solid: false } as const satisfies Coat;
const mix = (a: number, b: number, k: number) => a + (b - a) * k,
  ease = (k: number) => k * k * (3 - 2 * k);
/** Joints of its back, how far between them, and how high it carries its head. */
const N = 9,
  SEG = 0.9,
  LOW = 1.05,
  /** Nearer the middle than this, and it wants to know what you taste of. */
  KEEP = 12;
const SIDES = [1, -1] as const;

/** All of it: a head with jaws, and a body that goes where the head has been. */
function him(m: Mason, group: T.Object3D) {
  const head = new T.Group(),
    jaw = [new T.Group(), new T.Group()],
    rows: [number, number, number][] = [[0, 0.56, 0.56], [0.9, 0.7, 0.74], [2.2, 0.8, 0.88], [3.6, 0.76, 0.82], [5, 0.54, 0.58], [6.2, 0.28, 0.36], [7, 0.13, 0.26]],
    n = 12;
  group.add(head);
  head.add(...jaw);
  head.rotation.order = 'YXZ';
  const hang = (build: () => void, on: T.Object3D) => {
    const q = piece(m, build);
    q.node.position.set(0, 0, 0);
    on.add(q.node);
    return q;
  };
  // A bill, in two halves: the top one flat, the bottom one longer.
  const bill: [number, number, number][] = [[-0.05, 0.57, 0.56], [0.5, 0.52, 0.42], [1.2, 0.4, 0.24], [1.9, 0.36, 0.15], [2.2, 0.2, 0.05]],
    half = (up: 1 | -1, long: number) => {
      const pt = (i: number, a: number): P => {
        const [z, w, h] = bill[i],
          t = (a / 6) * Math.PI;
        return [Math.cos(t) * w, up * Math.sin(t) * h, z * long];
      };
      for (let i = 1; i < bill.length; i++) {
        for (let a = 0; a < 6; a++) {
          const f: [P, P, P, P] = [pt(i - 1, a), pt(i - 1, a + 1), pt(i, a + 1), pt(i, a)];
          m.quad(...(up > 0 ? f : ([...f].reverse() as typeof f)), up < 0 ? (a > 0 && a < 5 ? belly : flank) : a > 0 && a < 5 ? back : flank);
        }
        const [z0, w0] = bill[i - 1],
          [z1, w1] = bill[i];
        m.quad([-w0, up * 0.01, z0 * long], [w0, up * 0.01, z0 * long], [w1, up * 0.01, z1 * long], [-w1, up * 0.01, z1 * long], palate);
      }
      for (const s of SIDES)
        for (let i = 0; i < 7; i++) {
          const z = 0.5 + i * 0.26,
            j = bill.findIndex(([q]) => q >= z),
            [z0, w0] = bill[j - 1],
            [z1, w1] = bill[j],
            w = mix(w0, w1, (z - z0) / (z1 - z0)) * 0.9;
          m.bar([s * w, 0, z * long], [s * w * 0.94, -up * (i % 2 ? 0.17 : 0.27), z * long + 0.03], 0.05, tooth, 4, 0.008);
        }
    };
  const upper = hang(() => {
    half(1, 1);
    for (const s of SIDES) {
      m.lathe(s * 0.45, 0.24, 0.42, [[0, 0.07], [0.05, 0.17], [0.2, 0.2], [0.32, 0.13], [0.36, 0]], 9, gold);
      m.lathe(s * 0.56, 0.32, 0.47, [[0, 0.03], [0.05, 0.09], [0.14, 0.09], [0.2, 0]], 7, black);
    }
  }, jaw[0]);
  hang(() => half(-1, 1.08), jaw[1]);
  const body = m.part(() => {
    const pt = (i: number, a: number): P => {
      const [s, w, h] = rows[i],
        t = (a / n) * Math.PI * 2;
      return [Math.sin(t) * w, Math.cos(t) * h, -s];
    };
    for (let i = 1; i < rows.length; i++)
      for (let a = 0; a < n; a++) {
        const q = Math.min(a, n - 1 - a);
        m.quad(pt(i, a), pt(i, a + 1), pt(i - 1, a + 1), pt(i - 1, a), q < 2 ? back : q < 4 ? ((i + q) % 2 ? spot : flank) : belly);
      }
    m.poly([[0, 0.5, -4.7], [0, 1.35, -5.5], [0, 1.2, -6.1], [0, 0.3, -6.2]], fin);
    m.poly([[0, -0.4, -4.9], [0, -1.05, -5.6], [0, -0.95, -6.1], [0, -0.3, -6.2]], fin);
    m.poly([[0, 0.2, -6.8], [0, 1.1, -8.3], [0, 0.35, -7.8], [0, 0, -7.6]], fin);
    m.poly([[0, -0.2, -6.8], [0, -1.05, -8.3], [0, -0.35, -7.8], [0, 0, -7.6]], fin);
    for (const s of SIDES) m.poly([[s * 0.55, -0.35, -0.4], [s * 1.3, -0.7, -1], [s * 1.1, -0.75, -1.4], [s * 0.6, -0.4, -0.9]], fin), m.poly([[s * 0.6, -0.55, -3.4], [s * 1.15, -0.95, -3.9], [s * 0.95, -0.95, -4.3], [s * 0.55, -0.55, -3.9]], fin);
  });
  m.place(body, 0, 0, 0);
  body.node.rotation.set(0, 0, 0);
  body.node.position.set(0, 0, 0);
  body.skin.uniforms.uThin.value = 0;
  const meshes = body.node.children.map((o) => {
      o.frustumCulled = false;
      const { geometry: geo } = o as T.Mesh;
      return { geo, at: (geo.attributes.position.array as Float32Array).slice(), nor: (geo.attributes.normal.array as Float32Array).slice() };
    }),
    P = Array.from({ length: N + 1 }, () => new T.Vector3()),
    line = Array.from({ length: N + 1 }, () => ({ at: new T.Vector3(), on: new T.Vector3(), left: new T.Vector3(), up: new T.Vector3() })),
    a = new T.Vector3(),
    c = { at: new T.Vector3(), left: new T.Vector3(), up: new T.Vector3(), on: new T.Vector3() },
    now = { open: 0, roll: 0 };
  let fresh = true,
    wag = 0;
  return {
    head,
    upper,
    P,
    now,
    fresh: () => void (fresh = true),
    /** `at`: the back of its head. `sway`: metres its tail goes to and fro; `beat`: how fast. */
    step(dt: number, at: V3, yaw: number, pitch: number, want: { open?: number; roll?: number; sway?: number; beat?: number; curl?: number }, quick: number) {
      const d = damp(quick, dt);
      now.open += ((want.open ?? 0) - now.open) * d;
      now.roll += ((want.roll ?? 0) - now.roll) * damp(5, dt);
      wag += dt * (want.beat ?? 3);
      head.position.copy(at);
      head.rotation.set(-pitch, yaw, now.roll);
      jaw[0].rotation.x = -now.open * 0.5;
      jaw[1].rotation.x = now.open * 0.62;
      head.updateMatrixWorld(true);
      // The body goes where the head has been.
      P[0].copy(at);
      const dirX = Math.sin(yaw),
        dirZ = Math.cos(yaw);
      for (let i = 1; i <= N; i++) {
        if (fresh) P[i].copy(P[i - 1]).add(a.set(-dirX * SEG, 0, -dirZ * SEG));
        a.copy(P[i]).sub(P[i - 1]);
        // A neck doesn't bend all at once, and the further back the freer.
        a.normalize().lerp(c.on.set(-dirX, -pitch * 0.5, -dirZ), i === 1 ? 0.7 : 0.12 / i);
        if (want.curl) a.add(c.on.set(dirZ, 0, -dirX).multiplyScalar(want.curl * 0.09 * (i / N)));
        P[i].copy(P[i - 1]).addScaledVector(a.normalize(), SEG);
      }
      fresh = false;
      const sway = want.sway ?? 0.35;
      for (let i = 0; i <= N; i++) {
        const l = line[i],
          to = P[Math.max(0, i - 1)],
          fro = P[Math.min(N, i + 1)];
        l.on.copy(to).sub(fro).normalize();
        l.left.set(l.on.z, 0, -l.on.x).normalize();
        l.up.crossVectors(l.on, l.left);
        l.at.copy(P[i]).addScaledVector(l.left, Math.sin(wag - i * 0.62) * sway * (i / N) ** 1.4);
        if (now.roll) l.left.applyAxisAngle(l.on, now.roll * (1 - (i / N) * 0.5)), l.up.applyAxisAngle(l.on, now.roll * (1 - (i / N) * 0.5));
      }
      for (const { geo, at: rest, nor } of meshes) {
        const p = geo.attributes.position as T.BufferAttribute,
          q = geo.attributes.normal as T.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const s = clamp(-rest[i * 3 + 2] / SEG, 0, N - 1e-3),
            j = Math.floor(s),
            k = s - j,
            [l0, l1] = [line[j], line[j + 1]];
          for (const e of ['at', 'left', 'up', 'on'] as const) c[e].lerpVectors(l0[e], l1[e], k);
          const over = Math.max(0, -rest[i * 3 + 2] - N * SEG),
            [x, y] = [rest[i * 3], rest[i * 3 + 1]],
            [nx, ny, nz] = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
          p.setXYZ(i, c.at.x + c.left.x * x + c.up.x * y - c.on.x * over, c.at.y + c.left.y * x + c.up.y * y - c.on.y * over, c.at.z + c.left.z * x + c.up.z * y - c.on.z * over);
          q.setXYZ(i, c.left.x * nx + c.up.x * ny + c.on.x * nz, c.left.y * nx + c.up.y * ny + c.on.y * nz, c.left.z * nx + c.up.z * ny + c.on.z * nz);
        }
        p.needsUpdate = q.needsUpdate = true;
      }
    },
    dispose() {
      head.removeFromParent();
      body.node.removeFromParent();
      for (const { geo } of meshes) geo.dispose();
    },
  };
}

/** The bottom, under its mark. */
const bottom = (r: Ring) => {
  const { at, yaw } = middle(r, 'pike'),
    hit = r.game.solids.ray(at.clone().setY(at.y + 0.5), new T.Vector3(0, -1, 0), 14);
  return { at: at.clone().setY(hit ? hit.point.y : at.y), yaw };
};

async function make(f: Fight): Promise<Body> {
  const { ring, game } = f,
    home = bottom(ring),
    he = him(ring.m, game.scene as unknown as T.Object3D),
    murk: Mist = { box: ring.box.clone(), color: new T.Color(0x35574f), amount: 0 },
    spots = { head: new T.Object3D(), body: new T.Object3D(), tail: new T.Object3D() },
    pos = new T.Vector3(),
    from = new T.Vector3(),
    v = new T.Vector3(),
    w = new T.Vector3();
  let time = 0,
    lunge = 0,
    round = 1,
    y = LOW,
    heat = 0,
    thick = 0,
    /** Seconds that its jaws are still propped. */
    propped = 0,
    fed = false,
    turned = 0,
    /** How far up it was that the hero floated. */
    top = 0;
  const base = home.at.y;
  mists.push(murk);
  game.scene.add(...Object.values(spots));
  /** Not into the tiles. */
  const inside = (p: V3, by = 3) => p.set(clamp(p.x, ring.box.min.x + by, ring.box.max.x - by), p.y, clamp(p.z, ring.box.min.z + by, ring.box.max.z - by)),
    /** How far it can go that way. */
    clear = (way: number, most: number) => {
      let d = 1;
      while (d < most && ring.box.containsPoint(w.set(f.at.x + Math.sin(way) * (d + 3), ring.box.min.y + 1, f.at.z + Math.cos(way) * (d + 3)))) d += 0.5;
      return d;
    },
    travel = () => (f.id === 'rush' || f.id === 'rush2' ? 26 : 15);

  const core = f.part({
    name: 'head',
    on: spots.head,
    radius: 0.75,
    height: 1.7,
    lock: true,
    wall: 0.6,
    shade: 0.8,
    // Bone, all of it, but for the palate.
    soft: () => (f.open ? 1 : he.now.open > 0.5 ? 0.8 : 0),
    struck(hit) {
      // Into the mouth with it, while there is one.
      if (hit.kind !== 'pin' || !f.on || he.now.open < 0.45 || propped > 0) return;
      const live = game.things.all.some((e) => e.kind === 'pin' && (e.matter?.charge ?? 0) > 0.1 && e.pos.distanceTo(hit.at) < 2);
      propped = 6;
      game.fx.burst(live ? 'spark' : 'splash', hit.at, { count: live ? 30 : 12, speed: 6 });
      f.wound(live ? 80 : 26);
      f.down(live ? 5 : 3.2);
      return 'hurt';
    },
  });
  core.skin = he.upper.skin;
  core.focus = (o) => o.copy(spots.head.position);
  f.part({ name: 'body', on: spots.body, radius: 0.85, height: 1.7, wall: 0.8, pogo: true, soft: () => (f.open ? 0.8 : 0.15) });
  f.part({ name: 'tail', on: spots.tail, radius: 0.7, height: 1.4, pogo: true, soft: () => (f.open ? 0.8 : 0.15) });
  /** An eel, near enough. */
  const eel = () => game.things.all.find((e) => e.kind === 'eel' && !e.gone && e.pos.distanceTo(spots.head.position) < 3) ?? null;

  return {
    core,
    lets: () => !!eel(),
    // The middle is his. Round the edge one is only looked at.
    sleeps: () => !eel() && Math.hypot(f.hero.pos.x - home.at.x, f.hero.pos.z - home.at.z) > KEEP,
    pin: () => (he.now.open > 0.6 && f.stage === 'warn' ? core : null),
    roam(dt) {
      const p = f.hero.pos,
        far = f.phase === 1 ? 13 : 6.5,
        a = Math.atan2(f.at.x - p.x, f.at.z - p.z) + round * (f.phase === 1 ? 0.7 : 0.75) * dt * 1.4;
      inside(v.set(p.x + Math.sin(a) * far, 0, p.z + Math.cos(a) * far)).sub(f.at).setY(0);
      const d = v.length(),
        step = Math.min(d, (f.phase === 1 ? 8 : 5.4) * dt);
      if (d > 0.05) {
        // It turns like a barge, and goes where it is pointing.
        f.yaw += clamp(turnTo(f.yaw, Math.atan2(v.x, v.z)), -2.6 * dt, 2.6 * dt);
        f.at.addScaledVector(w.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)).lerp(v.normalize(), 0.5).normalize(), step);
        inside(f.at, 2.4);
      }
      if ((turned -= dt) < 0) (turned = 4 + f.rand() * 5), (round = -round);
    },
    next(could) {
      if (f.hero.move === 'swim' && f.hero.pos.y > base + 3) return 'rise';
      const fit = could.filter((id) => !(propped > 0 && (id === 'snap' || id === 'gulp')));
      return fit.length < could.length && fit.length ? fit[Math.floor(f.rand() * fit.length)] : null;
    },
    warns(id) {
      from.copy(f.at);
      f.floor = base;
      if (id === 'rise') (f.floor = f.hero.pos.y - 0.6), (top = f.floor - base);
      if (/^rush/.test(id)) game.sound.play('hero.under', spots.head.position);
    },
    lands(id) {
      if (id === 'drop') f.shake(0.5, f.aim), game.fx.burst('dust', f.aim, { count: 22, speed: 5 });
      else if (id === 'tail' || id === 'tail2') game.fx.burst('dust', v.copy(f.at).setY(f.floor + 0.2), { count: 18, speed: 5 });
      else if (id === 'snap' || id === 'gulp') game.sound.play('clink', spots.head.position, { pitch: 0.5 }), f.shake(id === 'gulp' ? 0.6 : 0.25);
    },
    spent(id) {
      f.floor = base;
      if (id === 'drop' || id === 'rise') f.at.set(f.aim.x, f.at.y, f.aim.z);
      else if (lunge > 0.05) {
        f.at.x += Math.sin(f.way) * lunge;
        f.at.z += Math.cos(f.way) * lunge;
        inside(f.at, 2);
        lunge = 0;
      }
    },
    turns(phase) {
      from.copy(f.at);
      round = f.rand() < 0.5 ? 1 : -1;
      void phase;
    },
    update(dt) {
      time += dt;
      const { stage, id, k, t, dur } = f,
        warn = stage === 'warn',
        blow = stage === 'blow',
        busy = warn || blow,
        spent = stage === 'spent',
        p = ease(clamp(k * 1.4)),
        done = /^(ends|settles|over)$/.test(stage),
        want: Parameters<typeof he.step>[4] = { sway: 0.4, beat: 4 };
      let quick = 9,
        out = 0,
        yaw = f.yaw,
        pitch = 0,
        high = LOW;
      propped = Math.max(0, propped - dt);
      if (!fed && f.on) {
        const e = eel();
        if (e) {
          // It has never been given anything before.
          fed = true;
          e.gone = true;
          game.fx.burst('splash', e.pos, { count: 14, speed: 4 });
          f.settle();
        }
      }
      if (busy && !/^tail/.test(id) && id !== 'drop') f.yaw = yaw += turnTo(f.yaw, f.way) * damp(6, dt);

      if (stage === 'asleep') {
        // Hangs there. Nothing else in the pool is moving either.
        high = 3 + 0.2 * Math.sin(time * 0.5);
        if (f.hero.pos.distanceTo(home.at) < 26) f.yaw = yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z)) * damp(0.9, dt);
        Object.assign(want, { sway: 0.12, beat: 1.2 });
      } else if (stage === 'wakes') {
        high = mix(3, LOW, ease(k));
        f.yaw = yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - f.at.x, f.hero.pos.z - f.at.z)) * damp(1.6, dt);
        want.open = k > 0.6 ? 0.25 : 0;
      } else if ((id === 'pass' || /^rush/.test(id)) && (busy || spent)) {
        const go = Math.min(clear(f.way, travel()), Math.max(f.apart + 3.4, 7));
        if (warn) Object.assign(want, { curl: Math.sin(time * 15) * p, sway: 0.5, beat: 14, open: 0.35 * p }), (out = -0.7 * p);
        else if (blow) (quick = 24), Object.assign(want, { open: k < 0.55 ? 0.9 : 0, sway: 0.5, beat: 22 }), (out = mix(-0.7, go, k));
        else (f.yaw = yaw += round * 1.5 * dt), Object.assign(want, { sway: 0.5, beat: 5, curl: round * 0.6 });
      } else if (id === 'snap' && (busy || spent)) {
        // The mouth, and the whole of the water on its way into it.
        if (warn) Object.assign(want, { open: 1.05 * p, sway: 0.2, beat: 3 }), (out = -0.6 * p), (pitch = 0.12 * p);
        else if (blow) (quick = 50), (out = 2.2), Object.assign(want, { open: 0, beat: 16 });
        else (out = k < 0.7 ? 2 : 0), Object.assign(want, { open: k < 0.7 ? 0.12 : 0, roll: 0.12 * Math.sin(time * 12) * (1 - k) });
      } else if (id === 'gulp' && (busy || spent)) {
        if (warn) Object.assign(want, { open: 1.35 * p, sway: 0.15, beat: 2 }), (pitch = 0.1 * p), (high = LOW + 0.15 * p);
        else if (blow) (quick = 50), (out = 2.4), (want.open = 0);
        else Object.assign(want, { open: 0.1, roll: 0.16 * Math.sin(time * 9) * (1 - k) }), (out = 2 * (1 - k));
        if (warn && f.rand() < dt * 50) {
          const a = f.yaw + (f.rand() - 0.5) * 1.6,
            r = 3 + f.rand() * 6;
          game.fx.burst('dust', v.set(f.at.x + Math.sin(a) * r, f.floor + 0.3 + f.rand() * 1.4, f.at.z + Math.cos(a) * r), { count: 1, speed: 3, dir: w.set(-Math.sin(a), 0, -Math.cos(a)).clone() });
        }
      } else if (/^tail/.test(id) && (busy || spent)) {
        // Turns its back, and there is seven metres of that.
        const to = f.way + Math.PI + ((warn ? 60 * p : blow ? mix(60, -70, k) : mix(-70, -20, k)) * Math.PI) / 180;
        f.yaw = yaw += turnTo(f.yaw, to) * damp(warn ? 5 : 16, dt);
        high = warn ? mix(LOW, 0.8, p) : 0.8;
        Object.assign(want, { curl: warn ? -0.9 * p : blow ? 1.8 : 0, sway: 0.15, beat: 6 });
      } else if (id === 'drop' && busy) {
        const sure = f.move.sure ?? 0.5,
          j = clamp((t - (dur - sure)) / sure);
        if (warn && j <= 0) {
          const q = ease(clamp(t / (dur - sure) / 0.85));
          v.lerpVectors(from, f.aim, q);
          f.at.set(v.x, f.at.y, v.z);
          high = mix(LOW, 8.4, q);
          pitch = mix(0.6, -1.25, q);
          f.yaw = yaw += turnTo(f.yaw, Math.atan2(f.hero.pos.x - from.x, f.hero.pos.z - from.z)) * damp(2, dt);
        } else (f.at.set(f.aim.x, f.at.y, f.aim.z)), (high = warn ? mix(8.4, 2.1, j * j) : 1.9), (pitch = -1.35), (want.open = j < 0.8 && warn ? 0.9 : 0), (want.beat = 18);
        y = high;
        if (warn) f.omen(f.aim, mix(0.8, 1.7, clamp(k * 1.2)), k);
      } else if (id === 'drop' && spent) (high = k < 0.75 ? 1.8 : LOW), (pitch = k < 0.75 ? -1.3 : 0), Object.assign(want, { sway: 0.7, beat: 15 }); // Its nose is in a drain.
      else if (id === 'rise' && busy) {
        // Whatever floats is food, or was. From underneath, like a cork.
        const sure = f.move.sure ?? 0.5,
          j = clamp((t - (dur - sure)) / sure);
        if (warn && j <= 0) {
          const q = ease(clamp(t / (dur - sure) / 0.85));
          v.lerpVectors(from, f.aim, q);
          f.at.set(v.x, f.at.y, v.z);
          high = mix(LOW, Math.max(LOW, top - 7), q);
          pitch = 1.25 * q;
          if (f.rand() < dt * 40) game.fx.burst('splash', w.set(f.aim.x + (f.rand() - 0.5) * 1.6, base + mix(high, top, f.rand()), f.aim.z + (f.rand() - 0.5) * 1.6), { count: 1, speed: 1 });
        } else f.at.set(f.aim.x, f.at.y, f.aim.z), (high = warn ? mix(Math.max(LOW, top - 7), top - 1.4, j * j) : top - 0.8), (pitch = 1.3), (want.open = warn ? 0.95 : 0), (want.beat = 20);
        y = high;
      } else if (id === 'rise' && spent) (high = k < 0.6 ? top - 1.2 : LOW), (pitch = k < 0.6 ? 0.9 : 0), Object.assign(want, { roll: 0.2 * Math.sin(time * 7) * (1 - k), beat: 9 });
      if (propped > 0) want.open = 0.95 + 0.1 * Math.sin(time * 20);
      if (stage === 'down') Object.assign(want, { roll: 0.7 * Math.sin(clamp(k * 1.2) * Math.PI), sway: 0.3, beat: 9, open: 0.7 }), (high = 0.85);
      if (stage === 'turns') Object.assign(want, { beat: 12 }), inside(f.at.set(f.at.x + Math.sin(f.yaw) * 7 * dt, f.at.y, f.at.z + Math.cos(f.yaw) * 7 * dt), 3), (f.yaw = yaw += round * 1.6 * dt);
      if (done) {
        // Thinks about it, and goes to see if there is anything on the other side of the pool.
        high = 3.2;
        f.yaw = yaw += 0.5 * dt;
        inside(f.at.set(f.at.x + Math.sin(f.yaw) * 2.4 * dt, f.at.y, f.at.z + Math.cos(f.yaw) * 2.4 * dt), 4);
        Object.assign(want, { open: stage === 'ends' && k < 0.4 ? 0.5 : 0, sway: 0.3, beat: 2.4 });
      }

      y += (high - y) * damp(id === 'drop' && busy ? 60 : 3.4, dt);
      lunge = blow ? out : lunge + (out - lunge) * damp(9, dt);
      pos.set(f.at.x + Math.sin(f.way) * lunge, base + y, f.at.z + Math.cos(f.way) * lunge);
      heat += ((id === 'gulp' && busy ? 0.8 : 0) - heat) * damp(6, dt);
      he.upper.skin.uniforms.uHeat.value = heat;
      he.step(dt, pos, yaw, pitch, want, quick);
      spots.head.position.set(0, 0, 0.7).applyMatrix4(he.head.matrixWorld);
      spots.body.position.copy(he.P[3]);
      spots.tail.position.copy(he.P[7]);
      for (const o of Object.values(spots)) o.updateMatrixWorld();
      // Further off than it was, and you can't say where.
      const far = f.on && f.phase === 1 ? 0.11 : f.on && f.phase === 2 ? 0.04 : 0;
      thick += (far - thick) * damp(0.8, dt);
      murk.amount = thick;
      if (f.on && /^rush/.test(id) && warn && f.rand() < dt * 30) game.fx.burst('splash', v.copy(pos).add(w.set((f.rand() - 0.5) * 2, 0.6, (f.rand() - 0.5) * 2)), { count: 1, speed: 1 });
    },
    reset() {
      f.floor = home.at.y;
      f.at.copy(home.at);
      f.yaw = f.way = home.yaw;
      y = 3;
      lunge = heat = propped = 0;
      fed = false;
      he.fresh();
    },
    dispose() {
      he.dispose();
      if (mists.includes(murk)) mists.splice(mists.indexOf(murk), 1);
      for (const o of Object.values(spots)) o.removeFromParent();
    },
  };
}

const snap = { active: 0.14, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 4.6, wide: 1.7, high: 2.6 }], answers: ['beat' as const, 'away' as const], beat: 0.28, pulls: 1.2, far: 5.2 },
  tail = { active: 0.4, harm: 1 as const, danger: [{ kind: 'sweep' as const, long: 7.4, from: 60, to: -70, thick: 1, high: 1.5 }], answers: ['jump' as const], far: 7.4 },
  rush = { active: 0.8, harm: 1 as const, danger: [{ kind: 'lane' as const, long: 26, wide: 1.7, high: 2.2, grows: true }], answers: ['away' as const, 'jump' as const], near: 4, far: 26 };
/** Only for whoever floats: `next` sees to it, and nobody else is offered it. */
const rise = { does: 'You are floating. It comes up from underneath to see why.', tell: 1.9, sure: 0.6, active: 0.16, recover: 2.2, harm: 1 as const, danger: [{ kind: 'disc' as const, on: 'aim' as const, r: 1.2, high: 2.6 }], answers: ['away' as const], only: 'then' as const };
const plan: BossPlan = {
  id: 'pike',
  name: 'Old Pike',
  flag: '#pike',
  wants: 'It would like to know what you taste of, and nobody has ever told it no.',
  owns: ['plumb'],
  legs: under,
  among: ['eel'],
  loose: true,
  eager: ['snap', 'pass', 'tail'],
  wakes: 2.8,
  turns: 1.8,
  ends: 3.4,
  palette: 'treadles',
  phases: [
    {
      says: 'It isn\'t cross. It is having lunch.',
      hp: 140,
      rest: 1.2,
      moves: {
        rise,
        snap: { ...snap, does: 'Hangs in front of you with its mouth open and the water going in, and shuts it. Hit it on the palate as it does.', tell: 1.2, sure: 0.5, recover: 1.9 },
        pass: { ...rush, does: 'Goes past, quite close, to see if any of you comes off.', tell: 1.3, sure: 0.62, active: 0.55, recover: 1.7, danger: [{ kind: 'lane', long: 15, wide: 1.6, high: 2.2, grows: true }], far: 15 },
        tail: { ...tail, does: 'Turns its back on you. There is seven metres of that, and it comes round along the floor.', tell: 1.2, recover: 1.6 },
      },
    },
    {
      says: 'It has been hit on the nose. It goes off to where you can\'t see it, and comes back from somewhere else.',
      hp: 150,
      rest: 1.4,
      moves: {
        rise,
        rush: { ...rush, does: 'Everything in the water stops, and one stream of bubbles doesn\'t. Out of the murk, all the way through.', tell: 1.5, sure: 0.66, recover: 2, weight: 1.6 },
        drop: { does: 'Goes up instead, and its shadow stays, and then it comes down it nose first.', tell: 1.6, sure: 0.72, active: 0.16, recover: 2.2, harm: 1, danger: [{ kind: 'disc', on: 'aim', r: 1.5, high: 3 }], answers: ['away'] },
        snap: { ...snap, does: 'As before, sooner.', tell: 1.05, sure: 0.48, recover: 1.7 },
        tail: { ...tail, does: 'As before, sooner.', tell: 1.05, recover: 1.4 },
      },
    },
    {
      says: 'It will drink the pool to get you, if that is how it has to be done.',
      hp: 170,
      rest: 1,
      moves: {
        rise,
        gulp: { does: 'Opens as far as it goes, red to the gills, and everything that isn\'t tiled comes towards it.', tell: 2.2, sure: 0.6, active: 0.18, recover: 2.6, harm: 2, danger: [{ kind: 'lane', long: 5.4, wide: 2, high: 3.4 }], answers: ['away', 'beat', 'stitch'], beat: 0.3, pulls: 2, far: 9, weight: 1.4 },
        rush: { ...rush, does: 'Through,', tell: 1.2, sure: 0.62, active: 0.7, recover: 0.6, then: 'rush2' },
        rush2: { ...rush, does: 'and back again.', tell: 1.15, sure: 0.62, active: 0.7, recover: 1.8, only: 'then' },
        snap: { ...snap, does: 'As before, sooner.', tell: 0.95, sure: 0.46, recover: 1.5 },
        tail: { ...tail, does: 'As before, sooner.', tell: 0.95, recover: 1.3 },
      },
    },
  ],
  make: async (f) => make(f),
  yard(m, mark) {
    m.box(0, -1, 3, 46, 1, 52, { tex: 'algaetile', tint: 0xc4d0c0, cell: 6 });
    m.zone('water', 0, 0, -0.6, 44, 12, 42, { color: 0x5f9a90 });
    for (const [x, z] of [[-13, 9], [12, -10], [-10, -12], [13, 11]]) {
      m.zone('air', x, 0, z, 1.8, 11, 1.8);
      m.lathe(x, 0, z, [[0, 0.5], [0.12, 0.42], [0.16, 0.2]], 10, gold);
      for (let i = 0; i < 16; i++) m.lathe(x + Math.sin(i * 2.1) * 0.3, 0.5 + i * 0.66, z + Math.cos(i * 1.7) * 0.3, [[0, 0], [0.06, 0.07], [0.12, 0]], 6, { ...tooth, tint: 0xd8f2f4 });
    }
    m.lamp(0, 11, 0, 0xd0f0e4, 36, 1.6);
    mark('pike', 0, 0, -4, 0);
  },
  /** Going round, higher up. It looks, and goes on. */
  after(r) {
    const he = him(r.m, r.game.scene as unknown as T.Object3D),
      home = bottom(r),
      at = home.at.clone(),
      wide = Math.min(r.box.max.x - r.box.min.x, r.box.max.z - r.box.min.z) / 2 - 5;
    let a = 0;
    r.off(() => he.dispose());
    return r.add({
      ...(thing('scenery', new T.Group(), [], at) as Entity),
      name: 'pike',
      update(dt: number) {
        a += dt * 0.16;
        at.set(home.at.x + Math.sin(a) * wide * 1.4, home.at.y + 5 + Math.sin(a * 1.3), home.at.z + Math.cos(a) * wide);
        he.step(dt, at, a + Math.PI / 2, 0, { sway: 0.35, beat: 2.6 }, 6);
      },
    });
  },
};
export default plan;
