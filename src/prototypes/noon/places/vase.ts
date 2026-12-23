/**
 * The Vase. It stands at the edge of a table, and by the time you have walked
 * past it, it has fallen. Its whole life is a function of the hour: walk back
 * and the pieces fly home and close around the ball. Come from later.
 */
import { Box3, BufferAttribute, BufferGeometry, Matrix4, Mesh, Vector3 } from 'three';
import { mat } from '../materials';
import type { PlaceSpec } from '../types';
import { crisp, ease, V, type P2 } from './shapes';

const X = 1360, Z = -150;
/** Where (and so when) it meets the ground, and the ball a little before that: you have to come back at it. */
const BREAK = X + 1.15, BALL = X + 0.95;
const TOP = 5.6, EDGE = 1351.6, FOOT = 1349.4, MID = 3.5;
const TILT = 1306, LEAVE = 1341;
/** Seconds of flight for every metre you walk. */
const PACE = 0.062;
const MILK = '#fbf3df', CLOTH = '#1d7a74', LEG = '#143f58';

const PROFILE: P2[] = [[0.02, 0], [1.2, 0], [1.28, 0.22], [1.08, 0.5], [1.25, 0.95], [1.95, 1.9], [2.5, 3.0], [2.58, 3.9], [2.2, 4.8], [1.4, 5.5], [0.92, 6.05], [0.84, 6.5], [1.12, 6.95], [1.42, 7.15]];
/** Profile as a smooth function of v 0–1: radius, height. */
function outline(v: number): P2 {
  const n = PROFILE.length - 1, f = Math.max(0, Math.min(n - 1e-6, v * n)), i = Math.floor(f), t = f - i;
  const p = (j: number) => PROFILE[Math.max(0, Math.min(n, j))];
  // Keep the foot crisp, let the rest flow.
  if (i < 2) return [p(i)[0] + (p(i + 1)[0] - p(i)[0]) * t, p(i)[1] + (p(i + 1)[1] - p(i)[1]) * t];
  const c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  return [c(p(i - 1)[0], p(i)[0], p(i + 1)[0], p(i + 2)[0]), c(p(i - 1)[1], p(i)[1], p(i + 1)[1], p(i + 2)[1])];
}
function surface(u: number, v: number, inset: number, pos: Vector3, nor: Vector3) {
  const a = u * Math.PI * 2, [r, h] = outline(v), [r1, h1] = outline(Math.min(1, v + 0.004)), [r0, h0] = outline(Math.max(0, v - 0.004));
  const dr = r1 - r0, dh = h1 - h0, l = Math.hypot(dr, dh) || 1;
  nor.set((Math.cos(a) * dh) / l, -dr / l, (Math.sin(a) * dh) / l);
  pos.set(Math.cos(a) * r, h, Math.sin(a) * r).addScaledVector(nor, -inset);
}
/** Cut a polygon by the half plane a·x + b·y <= c. */
function cut(poly: P2[], a: number, b: number, c: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c;
    if (d <= 0) out.push(p);
    if (d < 0 !== e < 0 && d !== e) out.push([p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)]);
  }
  return out;
}

/** The whole vase, already cut into pieces that remember their middles. */
function shards(rand: () => number, count: number): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], tint: number[] = [], cen: number[] = [], out: number[] = [], rnd: number[] = [];
  const P = new Vector3(), N = new Vector3();
  const W = 2.6; // how much wider the skin is than tall, roughly, in uv
  const seeds: P2[] = Array.from({ length: count }, (_, i) => [((i * 0.61803) % 1) + (rand() - 0.5) * 0.09, 0.02 + 0.96 * ((i + 0.5) / count) ** 0.92 + (rand() - 0.5) * 0.05]);
  const all = seeds.flatMap((s) => [-1, 0, 1].map((o): P2 => [s[0] + o, s[1]]));
  for (const s of seeds) {
    let poly: P2[] = [[s[0] - 0.5, 0], [s[0] + 0.5, 0], [s[0] + 0.5, 1], [s[0] - 0.5, 1]];
    for (const q of all) {
      if (q[0] === s[0] && q[1] === s[1]) continue;
      const a = (q[0] - s[0]) * W * W, b = q[1] - s[1];
      if (Math.hypot(q[0] - s[0], b) > 0.8) continue;
      poly = cut(poly, a, b, a * ((q[0] + s[0]) / 2) + b * ((q[1] + s[1]) / 2));
    }
    if (poly.length < 3) continue;
    surface(s[0], s[1], 0.05, P, N);
    const C = P.clone(), O = N.clone(), R = [rand(), rand(), rand(), rand()];
    const put = (u: number, v: number, inset: number, side: number, white: boolean, n?: Vector3) => {
      surface(u, v, inset, P, N);
      const m = n ?? N.multiplyScalar(side);
      pos.push(P.x, P.y, P.z);
      nor.push(m.x, m.y, m.z);
      tint.push(...(white ? [1, 1, 1] : [0.86, 0.56, 0.44]));
      cen.push(C.x, C.y, C.z);
      out.push(O.x, O.y, O.z);
      rnd.push(...R);
    };
    const NU = 44, NV = 30;
    const u0 = Math.floor(Math.min(...poly.map((p) => p[0])) * NU), u1 = Math.ceil(Math.max(...poly.map((p) => p[0])) * NU);
    const v0 = Math.floor(Math.min(...poly.map((p) => p[1])) * NV), v1 = Math.ceil(Math.max(...poly.map((p) => p[1])) * NV);
    for (let j = v0; j < v1; j++)
      for (let i = u0; i < u1; i++) {
        let c = cut(poly, 1, 0, (i + 1) / NU);
        c = cut(c, -1, 0, -i / NU);
        c = cut(c, 0, 1, (j + 1) / NV);
        c = cut(c, 0, -1, -j / NV);
        for (let k = 1; k < c.length - 1; k++) {
          for (const q of [c[0], c[k + 1], c[k]]) put(q[0], q[1], 0, 1, true);
          for (const q of [c[0], c[k], c[k + 1]]) put(q[0], q[1], 0.13, -1, false);
        }
      }
    // Broken edges.
    const E = new Vector3();
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot((q[0] - p[0]) * W, q[1] - p[1]) / 0.05));
      for (let k = 0; k < n; k++) {
        const a: P2 = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n], d: P2 = [p[0] + ((q[0] - p[0]) * (k + 1)) / n, p[1] + ((q[1] - p[1]) * (k + 1)) / n];
        surface((a[0] + d[0]) / 2, (a[1] + d[1]) / 2, 0.06, E, N);
        E.sub(C).normalize();
        const e = E.clone();
        for (const [r, t] of [[a, 0], [d, 0], [d, 0.13], [a, 0], [d, 0.13], [a, 0.13]] as [P2, number][]) put(r[0], r[1], t, 1, false, e);
      }
    }
  }
  const g = new BufferGeometry();
  const at = (name: string, a: number[], n: number) => g.setAttribute(name, new BufferAttribute(new Float32Array(a), n));
  at('position', pos, 3);
  at('normal', nor, 3);
  at('tint', tint, 3);
  at('aux', new Array((pos.length / 3) * 2).fill(0), 2);
  at('aCen', cen, 3);
  at('aOut', out, 3);
  at('aRnd', rnd, 4);
  return g;
}

/** Cut once, used by every day. */
let shared: BufferGeometry | null = null;

export const vase: PlaceSpec = {
  id: 'vase',
  name: 'The Vase',
  x: X, z: Z, r: 60, flat: 46,
  build(b) {
    const y = b.y;
    const u = { uPose: { value: new Matrix4() }, uFly: { value: 0 }, uKept: { value: 0 }, uWide: { value: 1.85 }, uSpin: { value: 0 }, uHome: { value: V(X, y + 10.5, Z) }, uHub: { value: V(X, y + 1.9, Z) }, uGround: { value: y + 0.09 } };
    const glaze = mat({
      uniforms: u,
      // `attribute` is only a macro in the vertex stage, so the inputs stay out of the fragment shader.
      head: `
#ifdef attribute
in vec3 aCen,aOut;in vec4 aRnd;
uniform mat4 uPose;uniform float uFly,uKept,uWide,uSpin,uGround;uniform vec3 uHome,uHub;
vec3 turn(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
#endif`,
      vertex: `{
        mat3 R=mat3(uPose);vec3 c=(uPose*vec4(aCen,1.)).xyz,d=R*(p-aCen),m=R*n,o=R*aOut;
        if(uFly>0.){
          vec3 away=c-uHub;
          vec3 v=normalize(away+vec3(.6,.4,0.))*(2.6+3.6*aRnd.x)+vec3(1.6,1.4+5.*aRnd.y,0.);
          float g=9.8,h=max(c.y-uGround,0.),land=(v.y+sqrt(v.y*v.y+2.*g*h))/g;
          float s=min(uFly,land),more=max(uFly-land,0.);
          float up=o.y>0.?1.:-1.;vec3 k=cross(o,vec3(0.,up,0.));float kl=length(k);k=kl>1e-3?k/kl:vec3(1.,0.,0.);
          float a=(acos(clamp(o.y*up,-1.,1.))+6.28318*(aRnd.z>.45?1.:2.))*s/land;
          c+=vec3(v.x*s,v.y*s-.5*g*s*s,v.z*s)+vec3(v.x,0.,v.z)*.3*(1.-exp(-more*1.6));
          c.y=max(c.y,uGround);
          d=turn(d,k,a);m=turn(m,k,a);
        }
        if(uKept>0.){
          float a=uSpin*(1.+.0*aRnd.x),w=uKept*uKept*(3.-2.*uKept);vec3 q=vec3(aCen.x,(aCen.y-3.5),aCen.z);
          float far=uWide+(uWide-1.)*.35*(aRnd.w-.5);
          vec3 e=turn(q*far,vec3(0.,1.,0.),a);e.y+=(uWide-1.)*.35*sin(uTime*.6+aRnd.x*6.28);
          float tip=(uWide-1.)*.35*sin(uTime*.35+aRnd.y*6.28);vec3 ax=normalize(aRnd.xyz-.5);
          vec3 d2=turn(turn(p-aCen,ax,tip),vec3(0.,1.,0.),a),m2=turn(turn(n,ax,tip),vec3(0.,1.,0.),a);
          c=mix(c,uHome+e,w);c.y+=sin(w*3.1416)*3.*aRnd.y;d=mix(d,d2,w);m=normalize(mix(m,m2,w)+1e-4);
        }
        p=c+d;n=m;}`,
      fragment: `if(vC.r>.9){gloss=.5;float h=vL.y,a=atan(vL.z,vL.x)/6.28318;
        vec3 blue=vec3(.012,.065,.36),milk=vec3(.93,.87,.72),rose=vec3(.80,.36,.42);
        float w=fwidth(h)+1e-4;alb=milk;
        #define BAND(lo,hi) (smoothstep(lo-w,lo+w,h)*(1.-smoothstep(hi-w,hi+w,h)))
        alb=mix(alb,blue,BAND(-.1,.62)+BAND(5.35,6.1)+BAND(6.85,7.4));
        alb=mix(alb,blue,BAND(1.5,1.62)+BAND(4.62,4.74));
        /* a row of tall arches walks round the belly, with somebody missing from each */
        float s=fract(a*9.)-.5,ws=fwidth(a*9.);ws=min(ws,.1);float q=(h-1.9)/2.4;
        float arch=max(abs(s)-.33,q>.62?length(vec2(s*1.0,(q-.62)*.87))-.33:-1.);
        alb=mix(alb,blue,BAND(1.9,4.4)*(1.-smoothstep(-ws,ws,arch)));
        float disc=length(vec2(s*2.35,(h-3.0)))-.42;alb=mix(alb,rose,1.-smoothstep(-w,w,disc));}`,
    });
    const skin = new Mesh((shared ??= shards(b.rand, 74)), glaze);
    // It is moved in the shader, so say where it can be.
    skin.geometry.boundingBox = new Box3(V(X - 22, y, Z - 16), V(X + 16, y + 24, Z + 16));
    const A = new Matrix4(), T1 = new Matrix4(), T2 = new Matrix4();
    /** Where the unbroken vase is when you are at x. */
    const setPose = (px: number) => {
      let cx: number, cy: number, th: number;
      const t = Math.max(0, Math.min(1, (px - TILT) / (LEAVE - TILT)));
      const lean = 1.02 * (0.16 * Math.sin(t * Math.PI * 3) * t + t ** 3.2);
      if (px < LEAVE) {
        // Rocks on the edge of its foot, a little further each time.
        th = lean;
        const px0 = th >= 0 ? 1.28 : -1.28;
        cx = FOOT + px0 + (-px0 * Math.cos(th) + MID * Math.sin(th));
        cy = y + TOP + (px0 * Math.sin(th) + MID * Math.cos(th));
      } else {
        const s = Math.min(1, (px - LEAVE) / (BREAK - LEAVE));
        const th0 = 1.02, x0 = FOOT + 1.28 + (-1.28 * Math.cos(th0) + MID * Math.sin(th0)), y0 = y + TOP + 1.28 * Math.sin(th0) + MID * Math.cos(th0);
        cx = x0 + (X - x0) * (0.75 * s + 0.25 * s * s);
        cy = y0 + (y + 2.45 - y0) * (0.18 * s + 0.82 * s * s);
        th = th0 + 1.75 * s;
      }
      u.uPose.value.copy(T1.makeTranslation(cx, cy, Z)).multiply(A.makeRotationZ(-th)).multiply(T2.makeTranslation(0, -MID, 0));
    };

    const k = b.kit();
    const table = (y0: number, high: number) => {
      const w = 26, cx = EDGE - w / 2;
      k.box(CLOTH, cx, y0 + high - 0.8, Z, w, 0.8, 15);
      k.box(MILK, cx, y0 + high - 1.0, Z, w - 0.5, 0.2, 14.5);
      for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const lx = cx + sx * (w / 2 - 1.6), lz = Z + sz * 6;
        k.lathe(LEG, lx, y0, lz, crisp([[0.34, 0], [0.62, high - 2.2], [0.95, high - 1.0]]), 28);
        if (b.day === 1) b.solid({ kind: 'cyl', x: lx, z: lz, r: 0.7, y0, y1: y0 + high });
      }
      b.solid({ kind: 'box', x: cx, z: Z, hw: w / 2, hd: 7.5, y0: y0 + high - 1, y1: y0 + high });
    };

    if (b.day === 0) {
      // Before the table: the vase rides upright on the sea, whole, like a bottle with nothing in it.
      const place = (t: number) => u.uPose.value.copy(T1.makeTranslation(X, 9.7 + Math.sin(t * 0.7) * 0.2, Z)).multiply(A.makeRotationZ(-0.16 + Math.sin(t * 0.5) * 0.06));
      place(0);
      b.add(skin);
      b.solid({ kind: 'cyl', x: X, z: Z, r: 2.4, y0: 8, y1: 17 });
      return { update: (f) => place(f.time) };
    }
    if (b.day === 2) {
      // It comes together and drifts apart, like breathing.
      table(y, TOP);
      b.add(k);
      b.add(skin);
      u.uKept.value = 1;
      u.uHome.value.set(EDGE - 13, y + TOP + 9, Z);
      return {
        update(f) {
          u.uSpin.value = f.time * 0.1;
          u.uWide.value = 1.02 + 1.5 * ease(0.5 - 0.5 * Math.cos(f.time * 0.24));
        },
      };
    }

    table(y, TOP);
    b.add(k);
    b.add(skin);
    let kept = b.found('vase') ? 1 : 0, was = -1;
    const body = { kind: 'cyl' as const, x: X, z: Z, r: 3, y0: y, y1: y + 5 };
    let firm = false;
    const orb = kept ? null : b.orb({
      id: 'vase', x: BALL, y: y + 1.85, z: Z, r: 1.1,
      enabled: (f) => f.x > BREAK,
      onTouch() {
        kept = 0.001;
        b.sound('chord', X, y + 6, Z);
      },
    });
    return {
      update(f) {
        const px = f.x, open = px > BREAK;
        if (!kept || kept < 1) {
          setPose(Math.min(px, BREAK));
          u.uFly.value = Math.max(0, px - BREAK) * PACE;
        }
        if (orb && !orb.found) orb.visible = open;
        if (kept) kept = Math.min(1, kept + f.dt / 4.5);
        u.uKept.value = kept;
        u.uSpin.value = f.time * 0.07;
        // Whole, it is something to walk round. It never closes on someone standing in it.
        const inside = Math.hypot(f.x - X, f.z - Z) < body.r + 0.45;
        const want = !kept && !open && px > BREAK - 7 && (firm || !inside);
        if (want !== firm) {
          firm = want;
          if (firm) b.solid(body);
          else b.unsolid(body);
        }
        if (was >= 0 && !kept && open !== was > BREAK) b.sound(open ? 'shatter' : 'chime', X, y + 1, Z);
        const teeter = TILT + 14;
        if (was >= 0 && !kept && px > teeter !== was > teeter) b.sound('creak', FOOT, y + TOP, Z);
        was = px;
      },
    };
  },
};
