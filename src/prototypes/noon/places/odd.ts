/** Three places with nothing to find: a table, a curtain and a ball in a groove. */
import { Box3, BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, LatheGeometry, Matrix4, Mesh, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dress } from '../kit';
import { mat, plaster } from '../materials';
import type { PlaceSpec } from '../types';
import { crisp, loft, V, type P2 } from './shapes';

// ---------------------------------------------------------------- the table

const TX = 1080, TZ = -210, LONG = 64;
const WOOD = '#1f4a86', TOP = '#f8efdc', SEAT = '#e88fa2', DARK = '#1b1f4e';
/** Size of things along the table, west to east: a doll's house at one end, a cathedral at the other. */
const sizeAt = (t: number) => 0.24 * 60 ** t;

const table: PlaceSpec = {
  id: 'table',
  name: 'The Long Table',
  line: 'One of these chairs is yours.',
  x: TX, z: TZ, r: 40, flat: 46, level: 4,
  build(b) {
    const y = b.day === 0 ? 11.9 : b.y, k = b.kit(), x0 = TX - LONG / 2;
    const xAt = (t: number) => x0 + LONG * t;
    // Table top: a long wedge. Its edge heights and widths both grow.
    const N = 48;
    const board = (from: number, to: number, high: (t: number) => number) =>
      loft(k, TOP, Array.from({ length: to - from + 1 }, (_, i) => {
        const t = (from + i) / N, s = sizeAt(t), h = high(t), x = xAt(t), d = 0.525 * s;
        return [[x, h, TZ - d], [x, h + 0.06 * s, TZ - d], [x, h + 0.06 * s, TZ + d], [x, h, TZ + d]] as [number, number, number][];
      }));
    if (b.day === 2) for (let i = 0; i < N; i += 6) board(i, i + 5, (t) => y + 0.72 * sizeAt(t) + 3 + 2.4 * Math.sin(i * 1.7));
    else board(0, N, (t) => y + 0.72 * sizeAt(t));
    for (let i = 0; i < N; i++) {
      const a = i / N, c = (i + 1) / N, s = (sizeAt(a) + sizeAt(c)) / 2, w = xAt(c) - xAt(a);
      if (b.day === 1 && s > 0.45) b.solid({ kind: 'box', x: xAt((a + c) / 2), z: TZ, hw: w / 2, hd: 0.52 * s, y0: y + 0.72 * s, y1: y + 0.78 * s });
    }
    const leg = (x: number, z: number, h: number, s: number) => k.cyl(WOOD, x, y, z, 0.022 * s, h, 0.04 * s, 14);
    for (const t of [0.02, 0.2, 0.38, 0.56, 0.73, 0.875, 0.985]) {
      const s = sizeAt(t);
      if (b.day === 2) break;
      for (const g of [-1, 1]) {
        leg(xAt(t), TZ + g * 0.44 * s, 0.73 * s, s);
        if (s > 1.4) b.solid({ kind: 'cyl', x: xAt(t), z: TZ + g * 0.44 * s, r: 0.05 * s, y0: y, y1: y + 0.72 * s });
      }
    }
    // One place setting, one metre to the metre; every other is the same thing at another size.
    const legs = mergeGeometries([-0.19, 0.19].flatMap((x) => [-0.19, 0.19].map((z) => {
      const h = z > 0 ? 0.95 : 0.44;
      return new CylinderGeometry(0.018, 0.018, h, 7, 1, true).translate(x, h / 2, z);
    })))!;
    const seat = mergeGeometries([new BoxGeometry(0.44, 0.05, 0.44).translate(0, 0.455, 0), new BoxGeometry(0.4, 0.26, 0.03).translate(0, 0.81, 0.19)])!;
    const lathe = (o: P2[], n: number) => new LatheGeometry(crisp(o).map(([r, h]) => new Vector2(r, h)), n);
    const plate = lathe([[0.08, 0], [0.125, 0.018], [0.08, 0.01], [0, 0.01]], 22), small = lathe([[0.12, 0], [0.12, 0.014], [0, 0.014]], 10);
    const cup = lathe([[0.028, 0], [0.035, 0], [0.035, 0.08], [0.028, 0.08], [0.028, 0.02]], 14);
    const M = new Matrix4(), put = (g: BufferGeometry, look: string, x: number, h: number, z: number, s: number, turn = 0) =>
      k.matrix(g, look, M.makeRotationY(turn).scale(V(s, s, s)).setPosition(x, h, z));
    const at = V(0, 0, 0);
    let t = 0.035;
    let i = 0, yours = false;
    while (t < 0.97) {
      const s = sizeAt(t);
      // Exactly one of them is your size, and pulled out for you.
      const mine: boolean = s >= 1 && !yours;
      yours ||= mine;
      for (const side of [-1, 1]) {
        const out = (0.72 + (mine && side > 0 ? 0.55 : 0)) * s;
        const up = b.day === 2 ? 1.5 + s * 0.9 * (1 + Math.sin(i * 2.3 + side)) : 0;
        const turn = side > 0 ? 0 : Math.PI;
        if (mine && side > 0 && b.day > 0) {
          at.set(xAt(t), y, TZ + side * out);
          continue;
        }
        put(legs, WOOD, xAt(t), y + up, TZ + side * out, s, turn);
        put(seat, mine && side > 0 ? '#1f8f8a' : SEAT, xAt(t), y + up, TZ + side * out, s, turn);
        if (b.day === 1 && s > 0.75) {
          const z = TZ + side * out;
          b.solid({ kind: 'box', x: xAt(t), z, hw: 0.22 * s, hd: 0.22 * s, y0: y + 0.43 * s, y1: y + 0.48 * s });
          b.solid({ kind: 'box', x: xAt(t), z: z + side * 0.2 * s, hw: 0.21 * s, hd: 0.03 * s, y0: y + 0.5 * s, y1: y + 0.95 * s });
          if (s > 1.6) for (const lx of [-0.19, 0.19]) for (const lz of [-0.19, 0.19]) b.solid({ kind: 'cyl', x: xAt(t) + lx * s, z: z + lz * s, r: 0.025 * s, y0: y, y1: y + 0.43 * s });
        }
      }
      // A plate and a cup at every place.
      if (b.day !== 2)
        for (const side of [-1, 1]) {
          const z = TZ + side * 0.36 * s, h = y + 0.78 * s;
          put(s > 1 ? plate : small, WOOD, xAt(t), h, z, s);
          if (s > 1) put(cup, SEAT, xAt(t) + 0.17 * s, h, z - side * 0.06 * s, s);
        }
      t += Math.max(0.021, (0.62 * s) / LONG);
      i++;
    }
    k.lathe(DARK, xAt(0.93), y + 0.78 * sizeAt(0.93), TZ, crisp([[0.05, 0], [0.55, 0], [0.8, 0.9], [0.5, 2.2], [0.28, 2.9], [0.4, 3.4]].map(([a, h]): P2 => [a, h])), 36);
    b.add(k);
    if (b.day === 0) return;

    // Yours. Step up on it and it lifts you until you can see the whole table.
    const SIT = 0.48, GREEN = '#1f8f8a';
    const top = b.kit().box(GREEN, 0, 0.43, 0, 0.44, 0.05, 0.44).box(GREEN, 0, 0.68, 0.19, 0.4, 0.26, 0.03);
    const under = b.kit();
    for (const lx of [-0.19, 0.19]) {
      top.cyl(WOOD, lx, 0.43, 0.19, 0.018, 0.52, 0.018, 8);
      for (const lz of [-0.19, 0.19]) under.cyl(WOOD, lx, 0, lz, 0.018, 0.44, 0.018, 8);
    }
    const seatOf = new Mesh(top.build(), plaster), legsOf = new Mesh(under.build(), plaster);
    for (const m of [seatOf, legsOf]) {
      m.position.copy(at);
      m.frustumCulled = false;
      b.add(m);
    }
    const stand = b.solid({ kind: 'box', x: at.x, z: at.z, hw: 0.42, hd: 0.5, y0: y, y1: y + SIT });
    const lift = (h: number) => {
      seatOf.position.y = y + h;
      legsOf.scale.y = (0.44 + h) / 0.44;
      stand.y0 = y + h;
      stand.y1 = y + h + SIT;
    };
    if (b.day === 2) return lift(17);
    let h = 0, v = 0, off = 0;
    return {
      update(f) {
        const on = Math.abs(f.x - at.x) < 0.6 && Math.abs(f.z - at.z) < 0.65 && Math.abs(f.y - stand.y1) < 0.4;
        off = on ? 0 : off + f.dt;
        if (!h && !on) return;
        if (!h) b.sound('creak', at.x, y + 1, at.z);
        const want = on ? Math.min(2.4, (17 - h) * 0.9) : off > 2 ? -3.5 : 0, was = h;
        v += (want - v) * (1 - Math.exp(-f.dt * 2));
        h = Math.max(0, h + v * f.dt);
        if (was < 16 && h >= 16) b.sound('chime', at.x, y + h, at.z);
        if (!h) v = 0;
        lift(h);
      },
    };
  },
};

// ---------------------------------------------------------------- the curtain

const CX = 900, CZ = 300, CW = 34, CH = 27;
const curtain: PlaceSpec = {
  id: 'curtain',
  name: 'The Curtain',
  x: CX, z: CZ, r: 34,
  build(b) {
    const y0 = b.day === 0 ? 11.6 : b.y - 1.5, NX = 220, NY = 26, pos: number[] = [], nor: number[] = [], idx: number[] = [];
    for (const side of [-1, 1]) {
      const base = pos.length / 3;
      for (let j = 0; j <= NY; j++)
        for (let i = 0; i <= NX; i++) {
          pos.push((side * i) / NX, j / NY, 0);
          nor.push(0, 0, 1);
          if (i < NX && j < NY) {
            const a = base + j * (NX + 1) + i, c = a + 1, d = a + NX + 1, e = d + 1;
            if (side > 0) idx.push(a, c, d, c, e, d);
            else idx.push(a, d, c, c, d, e);
          }
        }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
    g.setIndex(idx);
    dress(g, '#ffffff');
    const half = CW / 2;
    g.boundingBox = new Box3(V(CX - half - 4, y0, CZ - 4), V(CX + half + 4, y0 + CH, CZ + 4));
    const u = { uOpen: { value: 0 }, uLift: { value: 0 }, uNear: { value: 0 } };
    const cloth = mat({
      side: DoubleSide,
      uniforms: u,
      head: `uniform float uNear;
#ifdef attribute
uniform float uOpen,uLift;
vec3 hang(float s,float v,float side){
  /* s: 0 at the parting, 1 at the outer edge. Gathered folds get deeper as it opens. */
  float open=uOpen*(1.-.30*pow(1.-v,2.)*step(.5,1.-uLift))*(.94+.06*sin(v*3.));
  float x=side*${half.toFixed(1)}*mix(s,1.-(1.-s)*.16,open);
  float a=s*${half.toFixed(1)}*2.05+side;
  float deep=mix(.42,1.5,open)*(.55+.45*(1.-v));
  float z=sin(a)*deep+.5*sin(a*.37+uTime*.35+v*2.)*(1.-v)*.7+sin(uTime*.5+x*.2)*(1.-v)*.35;
  float y=v*${CH.toFixed(1)}+uLift*(3.+2.*sin(x*.25+uTime*.6))*(1.-v)*2.2;
  return vec3(${CX.toFixed(1)}+x,${y0.toFixed(2)}+y,${CZ.toFixed(1)}+z);
}
#endif`,
      vertex: `{float s=abs(p.x),v=p.y,sd=gl_VertexID<${(NX + 1) * (NY + 1)}?-1.:1.,e=.0015;
        vec3 a=hang(s,v,sd),dx=hang(s+e,v,sd)-a,dy=hang(s,v+.01,sd)-a;
        n=normalize(cross(dx,dy))*sd;p=a;col=vec3(1.);}`,
      fragment: `alb=gl_FrontFacing?vec3(.86,.24,.46):vec3(.02,.21,.26);
        float hem=1.-smoothstep(.035,.037,vL.y);alb=mix(alb,vec3(.95,.88,.72),hem);
        /* seen from the shaded side the sun comes through it, and something round and bright is standing behind */
        {float h=hourAt(P.x),side=dot(N,sunDirAt(h));if(!gl_FrontFacing){
          float thin=pow(abs(N.z),1.5);vec2 q=vec2(P.x-${CX.toFixed(1)},P.y-${(y0 + 11.5).toFixed(1)});float r=length(q),w=fwidth(r)+.02;
          vec3 through=mix(vec3(.62,.05,.17),vec3(1.,.30,.16),thin*.8)*(.22+.62*thin);
          through+=vec3(1.,.66,.30)*(1.-smoothstep(8.2-w,8.2+w,r))*(.45+.55*thin)*(.75+.25*uNear);
          alb=mix(alb,vec3(.30,.04,.12),.8*(1.-hem));emi+=through*uSunOn*(1.-hem*.6)*max(.34,smoothstep(.05,-.12,side));}}`,
    });
    b.add(new Mesh(g, cloth));
    let open = 0, last = 1;
    return {
      update(f) {
        const d = Math.hypot(f.x - CX, (f.z - CZ) * 1.0), want = b.day === 2 ? 0.35 : Math.max(0, Math.min(1, (24 - d) / 13));
        if (want > 0.05 && last <= 0.05 && b.day < 2) b.sound('curtain', CX, y0 + 6, CZ);
        last = want;
        u.uNear.value = 1 - Math.min(1, d / 70);
        if (Number.isFinite(d)) open += (want - open) * (1 - Math.exp(-f.dt * 1.6));
        u.uOpen.value = open;
        u.uLift.value = b.day === 2 ? 1 : 0;
      },
    };
  },
};

// ---------------------------------------------------------------- the follower

const FZ = 310, F0 = 1445, F1 = 1805, FR = 6;
const follower: PlaceSpec = {
  id: 'follower',
  name: 'The Follower',
  x: 1625, z: FZ, r: 40,
  build(b) {
    let high = -99;
    for (let x = F0; x <= F1; x += 6) high = Math.max(high, b.ground(x, FZ));
    const y = b.day === 0 ? 11.2 : high + 1.2, k = b.kit(), len = F1 - F0;
    // The groove: a long half pipe on a row of piers, level from end to end. Cut in
    // short lengths, or it would not follow the curve of the world.
    const lip = 0.5, r = FR + 0.12, A = 0.9, edge = Math.sin(A) * r, rise = r - Math.cos(A) * r;
    const pts: P2[] = [[0, -1.1], [edge + lip, -1.1], [edge + lip, rise]];
    for (let i = 0; i <= 16; i++) { const a = A - (2 * A * i) / 16; pts.push([Math.sin(a) * r, r - Math.cos(a) * r]); }
    pts.push([-edge - lip, rise], [-edge - lip, -1.1]);
    const bays = Math.round(len / 9), along = (o: P2[], paint: string) => loft(k, paint, Array.from({ length: bays + 1 }, (_, i) => o.map(([q, h]) => [F0 + (len * i) / bays, y + h, FZ + q] as [number, number, number])));
    along(pts, '#f7e3c0');
    const w = edge + lip + 0.06;
    along([[0, -0.75], [w, -0.75], [w, -0.25], [-w, -0.25], [-w, -0.75]], '#1f7f86');
    for (let x = F0 + 10; x < F1; x += 20) {
      const g = Math.min(b.ground(x, FZ - 4), b.ground(x, FZ + 4)) - 1;
      if (y - 1.1 - g > 0.3) k.box('#f7e3c0', x, g, FZ, 2.2, y - 1.05 - g, edge * 1.7);
      b.solid({ kind: 'box', x, z: FZ, hw: 1.1, hd: edge * 0.85, y0: g, y1: y - 1.05 });
    }
    b.solid({ kind: 'box', x: (F0 + F1) / 2, z: FZ, hw: len / 2, hd: edge + lip, y0: y - 1.1, y1: y + rise });
    b.add(k);
    const paint = mat({
      fragment: `{vec3 q=normalize(vL);float a=atan(q.y,q.x)/6.28318;float w=fwidth(q.z);
        float s=step(.5,fract(a*4.+.125));alb=mix(vec3(.95,.86,.68),vec3(.015,.085,.36),s);
        float cap=smoothstep(.80-w,.80+w,abs(q.z));alb=mix(alb,vec3(.88,.42,.50),cap);
        float ringy=smoothstep(.74-w,.74+w,abs(q.z))*(1.-cap);alb=mix(alb,vec3(.95,.86,.68),ringy);gloss=.35;}`,
    });
    const ball = new Mesh(dress(new SphereGeometry(FR, 72, 48), '#ffffff'), paint);
    ball.position.set((F0 + F1) / 2, y + FR, FZ);
    b.add(ball);
    // Tomorrow it has had enough of the groove, and keeps you company from above.
    const up = b.day === 2 ? 15 : 0;
    let x = NaN;
    return {
      reach: 420,
      update(f) {
        const to = Math.max(F0 + FR, Math.min(F1 - FR, f.x));
        if (Number.isNaN(x)) x = to;
        x = to;
        ball.position.set(x, y + FR + up + (up ? Math.sin(f.time * 0.5) * 1.5 : 0), FZ);
        ball.rotation.z = -x / FR;
      },
    };
  },
};

export const odd: PlaceSpec[] = [table, curtain, follower];
