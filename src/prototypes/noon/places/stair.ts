/**
 * The Drowned Stair. Today it climbs out of a dry basin and stops in the air,
 * fifteen metres short of a red ball on a mast. A boat hangs near it at the
 * height of the stain on every wall. Yesterday that height was the sea.
 */
import { Group, Mesh } from 'three';
import { mat } from '../materials';
import type { PlaceSpec } from '../types';
import { crisp, ease, type P2 } from './shapes';

const X = 1000, Z = 230, SEA = 12, LEVEL = -5;
const WHITE = '#fbf4e4', PINK = '#f2b8a6', BLUE = '#1f4f9e', NAVY = '#16294f', ROPE = '#e9d3a4';
/** The flight: foot, top, and the landing at the end of it. */
const Z0 = 199, Z1 = 234, Z2 = 241, HI = SEA - 0.55, HW = 3;
const MAST_Z = Z2 + 15;
/** The part that comes later. */
const RISE = 0.5, RUN = 0.92, MORE = 48;

/** Everything here wears yesterday's waterline. */
const tide = mat({
  fragment: `if(uDay>.5&&uDay<1.5){
    float d=12.-P.y,w=fwidth(P.y)+1e-3;float under=smoothstep(-w,w,d+.02*sin(P.x*3.)+.02*sin(P.z*4.));
    vec3 stain=mix(vec3(.17,.58,.52),vec3(.05,.27,.36),smoothstep(0.,16.,d));
    /* where it stood on the way down */
    float s=fract(d*.62+.12*vnoise(P.xz*.6+P.y*.2));stain*=1.-.22*smoothstep(.9,.96,s)*step(d,9.);
    alb=mix(alb,mix(alb*.5,stain,.8),under);
    /* salt, and shells in it */
    float salt=smoothstep(-w,w,d)*(1.-smoothstep(.34-w,.34+w,d));alb=mix(alb,vec3(.93,.90,.80),salt);
    vec2 q=vec2(P.x+P.z,P.y)*3.2,i=floor(q);float r=h12(i);
    float shell=(1.-smoothstep(.2,.26,length(fract(q)-.5-(r-.5)*.3)))*step(.35+d*.45,r)*under;alb=mix(alb,vec3(.95,.86,.78),shell*(1.-smoothstep(30.,60.,distance(P,uCam))));}`,
});
const ballLook = mat({ fragment: 'gloss=.35;vec3 red=vec3(.80,.035,.012);alb=red;emi=red*.30+red*.5*pow(1.-max(dot(normalize(uCam-P),N),0.),2.5);' });

export const stair: PlaceSpec = {
  id: 'stair',
  name: 'The Drowned Stair',
  line: 'It stops just short.',
  x: X, z: Z, r: 52, flat: 48, level: LEVEL,
  build(b) {
    const y = b.y, day = b.day, k = b.kit(), top = HI - y, run = Z1 - Z0, slope = top / run;
    const found = b.found('stair');

    // The wedge: two walls full of arches, and a flight of steps between them.
    const L = Z2 - Z0, wall: P2[] = [[0, 0], [L, 0], [L, top + 0.62], [run, top + 0.62], [0, 0.9]], holes: P2[][] = [];
    for (let i = 0; i < 6; i++) {
      const c = 8.4 + i * 5.7, r = 2.15, h = slope * (c - r) - 1.1 - r;
      if (h < 0.4) continue;
      const o: P2[] = [[c - r, 0.001], [c - r, h]];
      for (let j = 1; j < 16; j++) o.push([c - Math.cos((j / 16) * Math.PI) * r, h + Math.sin((j / 16) * Math.PI) * r]);
      o.push([c + r, h], [c + r, 0.001]);
      holes.push(o);
    }
    const wedge = (q: ReturnType<typeof b.kit>) => {
      for (const s of [-1, 1]) q.slab(WHITE, X + s * (HW + 0.35), y, Z0, wall, 0.7, -Math.PI / 2, holes);
      const n = 38;
      for (let i = 0; i < n; i++) q.box(i % 2 ? PINK : WHITE, X, y + ((i + 1) * top) / n - 0.5, Z0 + ((i + 0.5) * run) / n, HW * 2, 0.5, run / n + 0.12);
      q.box(PINK, X, HI - 0.5, (Z1 + Z2) / 2, HW * 2, 0.5, Z2 - Z1);
    };

    // The mast, slim and dead straight.
    const mast = (q: ReturnType<typeof b.kit>) => {
      q.lathe(NAVY, X, y, MAST_Z, crisp([[1.1, 0], [0.9, 0.5], [0.2, 0.9], [0.09, SEA + 0.35 - y]]), 20);
      q.cyl(WHITE, X, SEA + 0.3, MAST_Z, 0.34, 0.08, 0.34, 28);
    };
    // Mooring poles, all heights, one waterline.
    const poles: [number, number, number][] = [[976, 252, 17], [971, 243, 15.4], [967.5, 233, 18.6], [1022, 262, 16.2], [1029, 214, 19.5], [1033, 224, 15], [983, 266, 21]];
    const moor = (q: ReturnType<typeof b.kit>, lean = 0) =>
      poles.forEach(([x, z, h], i) => {
        q.cyl(WHITE, x, y, z, 0.34, h - y, 0.26, 20, [lean * (i % 3 - 1), 0, lean * ((i % 2) - 0.5)]);
        if (lean) return;
        for (let j = 0; j < 4; j++) if (12.9 + j * 1.5 < h - 0.8) q.cyl(BLUE, x, 12.9 + j * 1.5, z, 0.33, 0.75, 0.32, 20);
        q.ball(BLUE, x, h + 0.25, z, 0.5, 1, 0, 24);
      });
    // A bathing hut on stilts, with a ladder that goes down as far as the water did.
    const HX = 1024, HZ = 243, HY = 13.4;
    const hut = (q: ReturnType<typeof b.kit>) => {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.cyl(WHITE, HX + sx * 1.9, y, HZ + sz * 1.9, 0.17, HY - y, 0.17, 12);
      q.box(PINK, HX, HY - 0.25, HZ, 5.4, 0.25, 5.4);
      for (let i = 0; i < 8; i++) q.box(i % 2 ? BLUE : WHITE, HX + 0.25 + (i - 3.5) * 0.45, HY, HZ, 0.45, 3.3, 3.4);
      q.slab(NAVY, HX + 0.25, HY + 3.3, HZ, [[-2.2, 0], [2.2, 0], [0, 1.7]], 4);
      q.box(NAVY, HX - 1.57, HY + 0.05, HZ, 0.08, 2.3, 1.1);
      for (const s of [-1, 1]) q.bar(ROPE, [HX - 2.85, SEA - 0.5, HZ + s * 0.35], [HX - 2.85, HY + 0.9, HZ + s * 0.35], 0.05);
      for (let i = 0; i < 5; i++) q.bar(ROPE, [HX - 2.85, SEA - 0.3 + i * 0.42, HZ - 0.35], [HX - 2.85, SEA - 0.3 + i * 0.42, HZ + 0.35], 0.045);
    };
    // The boat. It has not been told.
    const BX = 980, BZ = 214;
    const boatKit = () => {
      const q = b.kit();
      const rib = (t: number, inset: number): P2 => [(1.05 - inset) * Math.max(0.02, (1 - Math.abs(t) ** 2.4)) , (2.9 - inset) * t];
      const N = 22;
      for (let i = 0; i < N; i++) {
        const [w0, l0] = rib(-1 + (2 * i) / N, 0), [w1, l1] = rib(-1 + (2 * (i + 1)) / N, 0);
        const w = (w0 + w1) / 2, l = (l0 + l1) / 2, up = 0.16 * (l / 2.9) ** 2;
        for (const s of [-1, 1]) {
          const a = Math.atan2((w1 - w0) * s, l1 - l0), len = Math.hypot(w1 - w0, l1 - l0) + 0.03;
          q.box(WHITE, s * w * 0.86, -0.15 + up, l, 0.09, 0.42, len, a);
          q.box(BLUE, s * w, 0.24 + up, l, 0.11, 0.26, len, a);
        }
        q.box(PINK, 0, -0.2 + up * 0.7, l, Math.max(0.05, w * 1.75), 0.08, l1 - l0 + 0.01);
      }
      for (const l of [-1.1, 0.5]) q.box(ROPE, 0, 0.26, l, 1.75, 0.07, 0.4);
      return q;
    };
    const boat = new Group();
    boat.add(new Mesh(boatKit().build(), tide));
    const tether = (q: ReturnType<typeof b.kit>) => {
      q.lathe(NAVY, BX, y, BZ - 3, crisp([[0.7, 0], [0.7, 0.4], [0.2, 0.55], [0.16, 0.9], [0.001, 0.95]]), 24);
      q.bar(ROPE, [BX, y + 0.9, BZ - 3], [BX + 0.1, SEA + 0.1, BZ - 2.6], 0.035, 0.035, 6);
    };

    // What grows out of the landing once you have touched the ball: the rest of the stair.
    const on = (i: number) => ({ y: HI + (i + 1) * RISE, z: Z2 + (i + 0.5) * RUN });
    const END = on(MORE - 1);
    const treads = b.kit();
    for (let i = 0; i < MORE; i++) treads.box(i % 2 ? PINK : WHITE, X, on(i).y - 0.24, on(i).z, HW * 2 - i * 0.035, 0.24, RUN + 0.02);
    treads.box(WHITE, X, END.y - 0.3, END.z + 3.4, 5, 0.3, 6);
    treads.box(BLUE, X, END.y - 0.02, END.z + 9, 1.3, 0.14, 9);
    const walkOn = () => {
      for (let i = 0; i < MORE; i += 6) {
        const a = on(i), e = on(Math.min(MORE - 1, i + 5)), z0 = a.z - RUN / 2, z1 = e.z + RUN / 2;
        b.solid({ kind: 'box', x: X, z: (z0 + z1) / 2, hw: HW - 0.3, hd: (z1 - z0) / 2 + 0.05, y0: a.y - 0.8, y1: a.y - RISE, y2: e.y });
      }
      b.solid({ kind: 'box', x: X, z: END.z + 3.4, hw: 2.5, hd: 3.1, y0: END.y - 0.3, y1: END.y });
      b.solid({ kind: 'box', x: X, z: END.z + 9, hw: 0.75, hd: 4.6, y0: END.y - 0.1, y1: END.y + 0.12 });
    };

    if (day === 2) {
      // The boat has learned to fly. The stair has come off its hinges and turned to follow it.
      const g = new Group(), q = b.kit();
      wedge(q);
      const m = new Mesh(q.build(), tide);
      m.position.set(-X, -(y + 6), -(Z0 + 20));
      g.add(m);
      g.position.set(X, y + 13, Z0 + 20);
      b.add(g);
      mast(k);
      moor(k, 0.14);
      b.add(k, tide);
      b.add(boat);
      return {
        update(f) {
          const a = f.time * 0.13;
          boat.position.set(X + Math.cos(a) * 30, y + 21 + Math.sin(f.time * 0.4) * 1.2, Z + Math.sin(a) * 30);
          boat.rotation.set(0, -a, 0.18, 'YXZ');
          boat.scale.setScalar(1.7);
          g.rotation.set(-0.22 + Math.sin(f.time * 0.2) * 0.05, f.time * 0.03, 0.08, 'YXZ');
          g.position.y = y + 13 + Math.sin(f.time * 0.3) * 0.9;
        },
      };
    }

    wedge(k);
    mast(k);
    moor(k);
    hut(k);
    tether(k);
    b.add(k, tide);
    b.add(boat);
    boat.position.set(BX, SEA + 0.12, BZ);
    // Steps underfoot, in short lengths so that people can pass below.
    for (let i = 0; i < 10; i++) {
      const a = i / 10, e = (i + 1) / 10;
      b.solid({ kind: 'box', x: X, z: Z0 + ((a + e) / 2) * run, hw: HW, hd: run / 20 + 0.02, y0: y + a * top - 0.6, y1: y + a * top + (i ? 0 : 0.12), y2: y + e * top });
      for (const s of [-1, 1]) b.solid({ kind: 'box', x: X + s * (HW + 0.35), z: Z0 + ((a + e) / 2) * run, hw: 0.35, hd: run / 20, y0: y + a * top - 0.4, y1: y + a * top + 0.95, y2: y + e * top + 0.95 });
    }
    b.solid({ kind: 'box', x: X, z: (Z1 + Z2) / 2, hw: HW, hd: (Z2 - Z1) / 2, y0: HI - 0.5, y1: HI });
    for (const s of [-1, 1]) {
      b.solid({ kind: 'box', x: X + s * (HW + 0.35), z: (Z1 + Z2) / 2, hw: 0.35, hd: (Z2 - Z1) / 2, y0: HI - 0.5, y1: HI + 0.95 });
      // Piers between the arches.
      for (let i = 0; i < 6; i++) b.solid({ kind: 'box', x: X + s * (HW + 0.35), z: Z0 + 8.4 + i * 5.7 + 2.85, hw: 0.35, hd: 0.7, y0: y, y1: y + 3 });
    }
    poles.forEach(([x, z, h]) => b.solid({ kind: 'cyl', x, z, r: 0.35, y0: y, y1: h }));
    b.solid({ kind: 'box', x: HX, z: HZ, hw: 2.7, hd: 2.7, y0: HY - 0.25, y1: HY });
    b.solid({ kind: 'box', x: HX + 0.25, z: HZ, hw: 1.8, hd: 1.7, y0: HY, y1: HY + 4 });

    const rock = (time: number) => {
      boat.position.y = SEA + 0.12 + Math.sin(time * 0.9) * 0.07;
      boat.rotation.set(Math.sin(time * 0.7) * 0.03, 0.5 + Math.sin(time * 0.23) * 0.1, Math.sin(time * 1.1) * 0.05);
    };

    if (day === 1) {
      if (found) {
        b.add(treads);
        walkOn();
      } else {
        // The same ball, a day late.
        const ball = new Mesh(b.kit().ball('#ffffff', 0, 0, 0, 0.75).build(), ballLook);
        ball.position.set(X, SEA + 1.12, MAST_Z);
        b.add(ball);
      }
      return { update: (f) => rock(f.time) };
    }

    // Yesterday: the treads wait below, and come up one by one.
    const rest = b.add(treads), base = rest.position.y, sunk = END.y - y + 1;
    let t = found ? 1 : 0, go = false;
    rest.visible = found;
    if (found) walkOn();
    if (!found)
      b.orb({
        id: 'stair', x: X, y: SEA + 1.12, z: MAST_Z,
        onTouch() {
          go = true;
          rest.visible = true;
          walkOn();
          b.sound('splash', X, SEA, Z2 + 8, 1.2, 0.7);
          b.sound('stone', X, SEA, Z2 + 16, 1, 1.1);
        },
      });
    return {
      update(f) {
        rock(f.time);
        if (go && t < 1) {
          t = Math.min(1, t + f.dt / 5);
          rest.position.y = base - sunk * (1 - ease(t));
          if (t === 1) go = false;
        }
      },
    };
  },
};
