/**
 * The odd forms between the places: nothing to solve, plenty to walk towards.
 * Each is a small PlaceSpec with `quiet` set, so tomorrow keeps the ones you
 * passed and forgets the rest. Whatever moves here moves with the hour.
 */
import { CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, PlaneGeometry, Quaternion, SphereGeometry, Vector3 } from 'three';
import { dress, Kit, type Look } from './kit';
import { mat, plaster } from './materials';
import { clamp, SEA, smooth } from './time';
import type { Builder, Frame, PlaceLive, PlaceSpec } from './types';

type Make = (b: Builder, x: number, z: number, y: number) => PlaceLive | void;
const wild = (id: string, x: number, z: number, r: number, make: Make, extra: Partial<PlaceSpec> = {}): PlaceSpec => ({
  id: `w-${id}`, name: '', quiet: true, x, z, r, ...extra,
  build: (b) => make(b, x, z, b.y),
});
const up = new Vector3(0, 1, 0);

/** Tall dark spindles, for their shadows. */
const cypress = (n: number, h: number, spread: number, look: Look = '#1f4a46'): Make => (b, x, z) => {
  const k = b.kit();
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 0.4, d = spread * Math.sqrt((i + 0.3) / n), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * 0.8;
    const y = b.ground(px, pz) - 0.2, hh = h * (0.7 + 0.5 * b.rand()), r = hh * 0.085;
    const lift = b.day === 2 ? 1.5 + b.rand() * 5 : 0;
    k.cyl('#5a4038', px, y + lift, pz, 0.12, 1.4, 0.12, 10);
    k.lathe(look, px, y + lift + 1, pz, [[0.01, 0], [r * 0.8, hh * 0.08], [r, hh * 0.24], [r * 0.8, hh * 0.52], [r * 0.38, hh * 0.82], [0.01, hh]], 28);
    b.solid({ kind: 'cyl', x: px, z: pz, r: r * 0.7, y0: y, y1: y + hh });
  }
  b.add(k);
};

/** Free-standing walls that meet at right angles and enclose nothing. */
const walls = (c: string[], rot = 0): Make => (b, x, z, y) => {
  const k = b.kit(), co = Math.cos(rot), si = Math.sin(rot);
  const wall = (lx: number, lz: number, w: number, h: number, look: Look, turn = 0, door = 0) => {
    const px = x + lx * co + lz * si, pz = z - lx * si + lz * co, r = rot + turn;
    const base = y - 0.5;
    if (door) {
      const c2 = Math.cos(r), s2 = Math.sin(r), side = (w - door) / 2;
      for (const s of [-1, 1]) {
        const o = s * (door / 2 + side / 2);
        k.box(look, px + o * c2, base, pz - o * s2, side, h, 0.5, r);
        b.solid({ kind: 'box', x: px + o * c2, z: pz - o * s2, hw: side / 2, hd: 0.25, rot: r, y0: base, y1: base + h });
      }
      k.box(look, px, base + h * 0.62, pz, door, h * 0.38, 0.5, r);
    } else {
      k.box(look, px, base, pz, w, h, 0.5, r);
      b.solid({ kind: 'box', x: px, z: pz, hw: w / 2, hd: 0.25, rot: r, y0: base, y1: base + h });
    }
  };
  const g = b.day === 0 ? 1.6 : 1;
  wall(0, 0, 18, 7 * g, c[0], 0, 2.6);
  wall(9, -7, 14, 11 * g, c[1], Math.PI / 2);
  wall(-6, -10, 10, 4.2 * g, c[2]);
  wall(-13, 4, 9, 5.4 * g, c[1], Math.PI / 2);
  b.add(k);
};

/** A stair, a landing and no reason. */
const stairs = (look: Look, side: Look, rot: number, n = 22): Make => (b, x, z, y) => {
  const k = b.kit(), co = Math.cos(rot), si = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const lz = -i * 0.72, h = (i + 1) * 0.42, px = x + lz * si, pz = z + lz * co;
    k.box(i % 2 ? look : side, px, y - 0.6, pz, 4.2, h + 0.6, 0.72, rot);
    b.solid({ kind: 'box', x: px, z: pz, hw: 2.1, hd: 0.36, rot, y0: y - 0.6, y1: y + h });
  }
  b.add(k);
};

/** Poles with a ball on each, the balls all at one height whatever the ground does. */
const pins = (n: number, look: Look, pole: Look): Make => (b, x, z, y) => {
  const k = b.kit(), top = y + 9;
  for (let i = 0; i < n; i++) {
    const c = Math.ceil(Math.sqrt(n)), px = x + ((i % c) - (c - 1) / 2) * 7 + (b.rand() - 0.5) * 2, pz = z + (Math.floor(i / c) - (c - 1) / 2) * 7 + (b.rand() - 0.5) * 2;
    const g = b.ground(px, pz), r = 0.5 + b.rand() * 1.1;
    k.cyl(pole, px, g - 0.3, pz, 0.07, top - g + 0.3, 0.07, 8);
    k.ball(look, px, top + (b.day === 2 ? b.rand() * 9 : 0), pz, r, 1, 0, 28);
  }
  b.add(k);
};

/** Things stacked that should not balance. */
const totem = (looks: Look[], h = 1): Make => (b, x, z, y) => {
  const k = b.kit();
  let t = y - 0.3;
  const gap = b.day === 2 ? 1.3 : 0;
  const put = (f: (y: number) => number) => (t = f(t) + gap);
  put((q) => (k.cyl(looks[0], x, q, z, 3.2 * h, 1.4 * h, 3.2 * h, 48), q + 1.4 * h));
  put((q) => (k.cone(looks[1], x, q, z, 1.9 * h, 5.2 * h, 40, [Math.PI, 0, 0]), q));
  put((q) => (k.cone(looks[1], x, q + 5.2 * h, z, 1.9 * h, 5.2 * h, 40, [Math.PI, 0, 0]), q + 5.2 * h));
  put((q) => (k.ball(looks[2], x + 0.6 * h, q + 1.5 * h, z, 1.5 * h), q + 3 * h));
  put((q) => (k.box(looks[3], x - 0.4 * h, q, z, 5.4 * h, 0.7 * h, 2.4 * h, 0.5), q + 0.7 * h));
  put((q) => (k.ring(looks[0], x + 1.1 * h, q + 1.9 * h, z, 1.6 * h, 0.32 * h, [Math.PI / 2, 0, 0]), q + 3.8 * h));
  put((q) => (k.box(looks[2], x + 1.1 * h, q, z, 1.3 * h, 1.3 * h, 1.3 * h, 0.3), q));
  b.add(k);
  b.solid({ kind: 'cyl', x, z, r: 3.2 * h, y0: y - 1, y1: y - 0.3 + 1.4 * h });
};

/** An hour-circle from an observatory for giants, tipped to the pole. */
const armil = (look: Look, inner: Look, r = 15): Make => (b, x, z, y) => {
  const k = b.kit(), cy = y + (b.day === 2 ? r * 1.2 : r * 0.55);
  k.ring(look, x, cy, z, r, 0.55, [-Math.PI / 3, 0, 0], Math.PI * 2, 96);
  k.ring(inner, x, cy, z, r * 0.82, 0.3, [Math.PI / 2, 0.3, 0], Math.PI * 2, 96);
  k.bar(inner, [x, cy - r * 0.5, z + r * 0.86], [x, cy + r * 0.5, z - r * 0.86], 0.16);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, v = new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r).applyAxisAngle(new Vector3(1, 0, 0), -Math.PI / 3);
    k.ball(look, x + v.x, cy + v.y, z + v.z, i % 6 ? 0.8 : 1.3, 1, 0, 14);
  }
  b.add(k);
};

/** Ovoids asleep in the sand. */
const eggs = (n: number, look: Look[]): Make => (b, x, z) => {
  const k = b.kit();
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, d = 4 + 5.2 * Math.sqrt(i) * 1.6, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, r = 1 + b.rand() * 2.6;
    const y = b.ground(px, pz) + (b.day === 2 ? 1 + b.rand() * 8 : 0);
    k.ball(look[i % look.length], px, y + r * 0.35, pz, r, [1, 0.74, 1.32], [b.rand() * 0.5, a, b.rand() * 0.4], 30);
    if (b.day < 2) b.solid({ kind: 'cyl', x: px, z: pz, r: r * 0.9, y0: y - 1, y1: y + r });
  }
  b.add(k);
};

/** A field of thin rods that lean as one. */
const reeds = (n: number, spread: number, h: number, look: Look): Make => (b, x, z) => {
  const m = mat({
    vertex: `{vec3 o=M[3].xyz;float t=uHour*6.+uTime*.5*(1.-uCalm);float s=sin(o.x*.13+t)+.6*sin(o.z*.21-t*1.3+o.x*.05);
      vec2 aw=o.xz-uCam.xz;float d=length(aw);aw=aw/max(d,.1)*smoothstep(4.5,.8,d)*.9;
      float q=p.y*p.y;p.xz+=(vec2(.16,.05)*s+aw)*q;p.y-=dot(aw,aw)*q*.3;}`,
  });
  const g = dress(new CylinderGeometry(0.012, 0.032, 1, 4, 4, true).translate(0, 0.5, 0), look);
  const im = new InstancedMesh(g, m, n);
  const M = new Matrix4(), q = new Quaternion();
  for (let i = 0; i < n; i++) {
    const a = b.rand() * 6.283, d = spread * Math.sqrt(b.rand()), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * 0.7;
    const hh = h * (0.6 + 0.7 * b.rand());
    M.compose(new Vector3(px, b.ground(px, pz) - 0.05, pz), q, new Vector3(1 + hh * 0.15, hh, 1 + hh * 0.15));
    im.setMatrixAt(i, M);
  }
  im.computeBoundingBox();
  im.computeBoundingSphere();
  b.add(im, m);
};

/** Paper birds. They fly while the hour does, and backwards when you walk back. */
const birds = (n: number, look: Look, height: number, speed: number): Make => (b, x, z, y) => {
  const base = b.day === 0 ? SEA : y;
  const m = mat({ side: 2, vertex: 'p.y+=abs(p.x)*(.35+.75*sin(uHour*150.+float(gl_InstanceID)*1.7));' });
  const k = new Kit();
  k.slab(look, 0, 0, 0, [[0, -0.5], [1.5, 0.28], [0.35, 0.2], [0, 0.42], [-0.35, 0.2], [-1.5, 0.28]], 0.03);
  const g = k.build().rotateX(-Math.PI / 2);
  const im = new InstancedMesh(g, m, n);
  im.userData.noShadow = false;
  const seeds = Array.from({ length: n }, () => [b.rand(), b.rand(), b.rand()]);
  const M = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(1, 1, 1), h0 = x / 100;
  b.add(im, m);
  return {
    reach: 420,
    update(f: Frame) {
      for (let i = 0; i < n; i++) {
        const [a, r, c] = seeds[i], t = (f.hour - h0) * speed + i * 0.045;
        const R = 34 + r * 16, an = t + a * 0.8;
        p.set(x + Math.cos(an) * R, base + height + Math.sin(t * 2 + a * 6) * 4 + c * 7, z + Math.sin(an) * R * 0.7);
        q.setFromAxisAngle(up, -an - Math.PI);
        im.setMatrixAt(i, M.compose(p, q, s));
      }
      im.instanceMatrix.needsUpdate = true;
    },
  };
};

/** One cloud, raining. The rain hangs in the air until the hour moves; walk west and it goes back up. */
const rain = (): Make => (b, x, z, y) => {
  const top = Math.max(y, b.day === 0 ? SEA : -99) + 30, k = b.kit();
  k.slab('#f2ead8', x, top, z, Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * 2 - 1; return [t * 17, 6.4 * (1 - t * t) * Math.sqrt(Math.max(0, 1 - t * t))] as [number, number]; }), 9);
  b.add(k);
  const n = 700, floor = b.day === 0 ? SEA : y - 0.5;
  const g = dress(new CylinderGeometry(0.03, 0.03, 1.5, 5), '#2f6f9c');
  const m = mat({ uniforms: { uTop: { value: top }, uBot: { value: floor } }, head: 'uniform float uTop,uBot;', vertex: `float span=uTop-uBot;float fall=mod(M[3].y+uHour*620.,span);M[3].y=uTop-fall;` });
  const im = new InstancedMesh(g, m, n), M = new Matrix4();
  for (let i = 0; i < n; i++) im.setMatrixAt(i, M.makeTranslation(x + (b.rand() - 0.5) * 30, b.rand() * 60, z + (b.rand() - 0.5) * 8));
  im.computeBoundingSphere();
  b.add(im, m);
  const pool = new Mesh(dress(new CylinderGeometry(16, 16, 0.12, 64), { color: '#3f86a4', pattern: 'glazed' }), plaster);
  if (b.day === 1) {
    pool.position.set(x, y + 0.02, z);
    pool.scale.z = 0.42;
    b.add(pool);
  }
};

/** A drop has just landed. The crown it throws up rises and falls as you walk past it. */
const splash = (): Make => (b, x, z, y0) => {
  const y = b.day === 0 ? SEA : y0;
  const m = mat({
    side: 2,
    uniforms: { uAt: { value: x / 100 } }, head: 'uniform float uAt;',
    vertex: `float t=clamp((uHour-uAt)*2.2+.5,0.,1.);float v=p.y;float a=atan(p.z,p.x);
      float rise=sin(PI*pow(t,.7));float teeth=.72+.28*cos(a*17.);
      float r=2.+7.5*pow(t,.6);float h=9.*rise*v*mix(1.,teeth,v);
      p=vec3(cos(a)*(r+v*v*2.6*rise),h+.12*(1.-v),sin(a)*(r+v*v*2.6*rise));
      n=normalize(vec3(cos(a),-.35,sin(a)));`,
  });
  const g = dress(new CylinderGeometry(1, 1, 1, 170, 14, true).translate(0, 0.5, 0), '#f7f1e4');
  const crown = new Mesh(g, m);
  crown.position.set(x, y, z);
  b.add(crown, m);
  const pool = b.kit().cyl('#f7f1e4', x, y - 0.1, z, 12, 0.18, 11.7, 72);
  b.add(pool);
  const beads = new InstancedMesh(dress(new SphereGeometry(0.42, 16, 12), '#f7f1e4'), plaster, 18);
  b.add(beads);
  const M = new Matrix4(), q = new Quaternion(), s = new Vector3(1, 1, 1), p = new Vector3();
  return {
    update(f) {
      const t = clamp((f.hour - x / 100) * 2.2 + 0.5, 0, 1), rise = Math.sin(Math.PI * t ** 0.7);
      for (let i = 0; i < 17; i++) {
        const a = (i / 17) * Math.PI * 2, r = 2 + 7.5 * t ** 0.6 + 2.6 * rise + 1.6 * t, late = smooth(0.25, 0.6, t);
        p.set(x + Math.cos(a) * r, y + 9 * rise + late * 3.4 * (1 - t) * 4 * t + 0.4, z + Math.sin(a) * r);
        beads.setMatrixAt(i, M.compose(p, q, s.setScalar(t > 0.02 && t < 0.98 ? 1 : 0.001)));
      }
      // The drop itself, before and after.
      const dy = t < 0.02 ? 0 : 1;
      p.set(x, y + (t <= 0 ? clamp((x / 100 - 0.227 - f.hour) * 90, 0, 60) : 4 * Math.sin(Math.PI * smooth(0.35, 1, t))) + 0.5, z);
      beads.setMatrixAt(17, M.compose(p, q, s.setScalar(3.2 - dy * 0.8)));
      beads.instanceMatrix.needsUpdate = true;
    },
  };
};

/** A weight on a line from nowhere, swung by the hour. */
const pendulum = (look: Look, L = 34): Make => (b, x, z, y) => {
  const g = new Group(), k = new Kit(), base = b.day === 0 ? SEA : y;
  k.bar('#2a2440', [0, 0, 0], [0, -L, 0], 0.05);
  k.lathe(look, 0, -L - 5.4, 0, [[0.01, 0], [0.5, 0.9], [1.9, 3], [2, 3.8], [1.3, 5], [0.2, 5.5], [0.01, 5.6]], 44);
  g.add(new Mesh(k.build(), plaster));
  g.position.set(x, base + L + 6.6, z);
  b.add(g);
  return { update: (f) => void (g.rotation.x = 0.62 * Math.sin((f.hour - x / 100) * 26)) };
};

/** Somebody's chair, and it faces the sunset. */
const chair = (look: Look, h: number, rot: number): Make => (b, x, z, y) => {
  const k = b.kit(), w = h * 0.34, t = h * 0.035, seat = h * 0.44, lift = b.day === 2 ? h * 0.5 : 0;
  const co = Math.cos(rot), si = Math.sin(rot);
  const at = (lx: number, lz: number): [number, number] => [x + lx * co + lz * si, z - lx * si + lz * co];
  for (const [lx, lz, hh] of [[-w / 2, -w / 2, h], [w / 2, -w / 2, h], [-w / 2, w / 2, seat], [w / 2, w / 2, seat]]) {
    const [px, pz] = at(lx, lz);
    k.box(look, px, y - 0.4 + lift, pz, t, hh + 0.4, t, rot);
    if (!lift) b.solid({ kind: 'box', x: px, z: pz, hw: t / 2, hd: t / 2, rot, y0: y - 1, y1: y + hh });
  }
  k.box(look, x, y + seat + lift, z, w + t, t, w + t, rot);
  for (let i = 0; i < 3; i++) {
    const [px, pz] = at(0, -w / 2);
    k.box(look, px, y + lift + h * (0.62 + i * 0.13), pz, w, h * 0.055, t * 0.6, rot);
  }
  b.add(k);
};

/** Street lamps, in the one part of the world that needs them. */
const lampRow = (n: number, dx: number, dz: number, color = '#ffc070'): Make => (b, x, z) => {
  const k = b.kit();
  for (let i = 0; i < n; i++) {
    const px = x + dx * (i - (n - 1) / 2), pz = z + dz * (i - (n - 1) / 2), y = Math.max(b.ground(px, pz), b.day === 0 ? SEA - 2 : -99);
    k.cyl('#1a1730', px, y - 0.4, pz, 0.09, 6.4, 0.06, 10);
    k.cone('#1a1730', px, y + 5.9, pz, 1.05, 0.55, 28);
    k.ball({ color: '#ffd08a', glow: 1 }, px, y + 5.75, pz, 0.32, 1, 0, 14);
    b.lamp({ x: px, y: y + 5.6, z: pz, r: 27, color, power: 0.75 });
    b.solid({ kind: 'cyl', x: px, z: pz, r: 0.12, y0: y, y1: y + 6 });
  }
  b.add(k);
};

/** Low rings, one inside another, as if something had dropped here long ago. */
const ripples = (look: Look[], n = 7): Make => (b, x, z, y) => {
  const k = b.kit();
  for (let i = 0; i < n; i++) {
    const r = 3 + i * 3.4, lift = b.day === 2 ? (n - i) * 1.5 : 0;
    k.ring(look[i % look.length], x, y - 0.12 + lift, z, r, 0.62 - i * 0.05, 0, Math.PI * 2, 80);
  }
  b.add(k);
};

/** A gate with another hour inside it. Walk through. */
function door(id: string, a: [number, number, number], c: [number, number, number], look: Look): PlaceSpec[] {
  const one = (me: [number, number, number], to: [number, number, number], n: string): PlaceSpec => ({
    id: `door-${id}${n}`, name: 'A door', line: 'It is another hour inside.', x: me[0], z: me[1], r: 12, flat: 9, days: [1],
    build(b) {
      const [x, z, rot] = me, y = b.y, k = b.kit(), co = Math.cos(rot), si = Math.sin(rot);
      for (const s of [-1, 1]) {
        k.box(look, x + s * 1.75 * co, y - 0.3, z - s * 1.75 * si, 0.5, 6.1, 0.9, rot);
        b.solid({ kind: 'box', x: x + s * 1.75 * co, z: z - s * 1.75 * si, hw: 0.25, hd: 0.45, rot, y0: y - 1, y1: y + 6 });
      }
      k.box(look, x, y + 5.3, z, 4, 0.5, 0.9, rot);
      k.box(look, x, y - 0.25, z, 3.4, 0.32, 1.5, rot);
      b.add(k);
      const pane = mat({
        side: 2,
        uniforms: { uToX: { value: to[0] } }, head: 'uniform float uToX;',
        after: `{float uTo=hourAt(uToX);vec3 d=normalize(vP-uCam);c=skyCol(d,uTo);float g=smoothstep(.004,-.004,d.y+.012*sin(vP.x*3.+vP.z*3.));
          vec3 gr=mix(pal(GA,uTo),pal(GB,uTo),step(.5,vnoise(vec2(d.x,d.z)/max(.02,-d.y)*.6)))*(pal(SUN,uTo)*.4+pal(AMB,uTo)*.6);c=mix(c,gr,g);
          vec3 sd=sunDirAt(uTo);float sa=acos(clamp(dot(d,sd),-1.,1.));c=mix(c,pal(SUN,uTo)*1.1,(1.-smoothstep(.064,.07,sa))*step(0.,sd.y));}`,
      });
      const m = new Mesh(dress(new PlaneGeometry(3, 5.3).translate(0, 2.65, 0), '#ffffff'), pane);
      m.position.set(x, y, z);
      m.rotation.y = rot;
      m.userData.noShadow = true;
      b.add(m, pane);
      let side = 0;
      return {
        update(f) {
          const lx = (f.x - x) * co - (f.z - z) * si, lz = (f.x - x) * si + (f.z - z) * co, now = Math.sign(lz) || 1;
          if (side && now !== side && Math.abs(lx) < 1.5 && Math.abs(lz) < 1.5) {
            // Come out of the other frame, going the same way through it.
            const c2 = Math.cos(to[2]), s2 = Math.sin(to[2]), out = now * 1.3;
            side = 0;
            b.travel(to[0] + lx * c2 + out * s2, to[1] - lx * s2 + out * c2, f.yaw + to[2] - rot);
            return;
          }
          side = f.near < 8 ? now : 0;
        },
      };
    },
  });
  return [one(a, c, 'a'), one(c, a, 'b')];
}

export const WILDS: PlaceSpec[] = [
  // Before dawn
  wild('reeds1', 455, -120, 22, reeds(900, 26, 3.4, '#8d86b8')),
  wild('eggs1', 520, 110, 26, eggs(14, ['#f2d8c6', '#b9a8cc', '#f7ecdc'])),
  wild('lamps1', 330, 40, 24, lampRow(4, 9, 22)),
  wild('birds1', 620, 230, 40, birds(26, '#fbf4e8', 20, 9)),
  wild('ripples1', 480, 330, 28, ripples(['#a8788c', '#f0d2c0'])),
  // Morning
  wild('cyp1', 690, -230, 24, cypress(8, 17, 22, '#2c5a58')),
  wild('pins1', 880, -90, 26, pins(16, '#f7ecd6', '#2c3a68')),
  wild('rain', 940, 120, 22, rain(), { flat: 20 }),
  wild('totem1', 850, 230, 16, totem(['#f3e4cc', '#2f7f8f', '#e3a13a', '#c9788a'])),
  wild('armil1', 1060, 40, 24, armil('#f0d9b8', '#2c4f80')),
  wild('splash', 1120, 200, 18, splash(), { flat: 16 }),
  // Midday
  wild('walls1', 1290, 140, 22, walls(['#e4709a', '#e9a63a', '#f3e6cd'], 0.25), { flat: 24 }),
  wild('stairs1', 1410, 90, 20, stairs('#f4e8d0', '#4a63b4', 2.4), { flat: 14 }),
  wild('walls2', 1160, -190, 22, walls(['#2f74a8', '#f2e4c8', '#e0873c'], -0.5), { flat: 24 }),
  wild('cyp2', 1450, -40, 22, cypress(5, 14, 16, '#27524a')),
  wild('totem2', 1410, 260, 18, totem(['#3c5ca8', '#f0c24a', '#f4e8d2', '#e58a78'], 1.4)),
  // Afternoon
  wild('pendulum', 1630, -130, 20, pendulum('#e9d2a0'), { flat: 18 }),
  wild('armil2', 1640, 230, 26, armil('#efcf9a', '#6c3f6c', 19)),
  wild('birds2', 1610, 60, 40, birds(34, '#3a2a5c', 24, -8)),
  wild('cyp3', 1760, 190, 26, cypress(9, 19, 26, '#3a3a50')),
  wild('pins2', 1780, -270, 26, pins(12, '#f3cf94', '#4a2f5c')),
  // Evening
  wild('chair', 1905, 60, 20, chair('#f0c890', 17, -Math.PI / 2), { flat: 14 }),
  wild('cyp4', 1930, -230, 26, cypress(7, 22, 24, '#2c2444')),
  wild('eggs2', 1950, 180, 24, eggs(9, ['#d8a08c', '#7a4a6c'])),
  wild('reeds2', 1990, -60, 24, reeds(1100, 28, 3.2, '#c88a8c')),
  // Night
  wild('lamps2', 2090, -20, 26, lampRow(4, 16, -14)),
  wild('lamps3', 2160, 200, 26, lampRow(4, 18, 6)),
  wild('ripples2', 2130, -290, 26, ripples(['#3c3a78', '#7a6cb0'])),
  wild('lamps4', 150, 160, 26, lampRow(4, 20, -8, '#a8c8ff')),
  // From the Midnight gate to the lights of the Theatre, so that nobody arrives in the dark with nowhere to go.
  ...([[2340, -316], [2290, -254], [2240, -192]] as const).map(([x, z], i) => wild(`lamps5${'abc'[i]}`, x, z, 22, lampRow(2, -25, 31))),
  ...door('a', [1240, 70, 0.5], [470, 20, 1.2], '#f3e3c4'),
  ...door('b', [1660, -340, 0.2], [2130, 300, -0.4], '#e8c48c'),
];
