/**
 * Loose Parts. Coloured slices hang about the sky in front of a blank wall, at
 * no two distances. Their shadows slide along it as you walk. Stand where it is
 * twelve minutes past three and the shadows are one perfect disc.
 */
import { Box3, BufferAttribute, BufferGeometry, Mesh, Vector2, Vector3, Vector4 } from 'three';
import type { Kit } from '../kit';
import { mat } from '../materials';
import { sunDir } from '../time';
import type { PlaceSpec } from '../types';
import { ease, V, type P2 } from './shapes';

const X = 1520, Z = 180, WALL = 158, W = 66, TALL = 25;
/** The disc of shadow: middle, radius. */
const UP = 11.2, R = 8.4, ROWS = 13;
const HOURS = 15.2;
const PALE = '#f8ead0', BACK = '#1c5f73', HOLE = '#241a3e';
const PAINT = ['#22409a', '#e8a93a', '#17807c', '#f3b9b4', '#2a1d55', '#6fb7c4', '#f7ecd4', '#cf6f9c'];

interface Slice { g: BufferGeometry; far: number; row: number; l0: number; l1: number; r0: number; r1: number }
/** Slices of a disc, each remembering how far along the light it hangs. */
function slices(rand: () => number, kit: () => Kit): { geometry: BufferGeometry; list: Slice[] } {
  const list: Slice[] = [];
  let c = 0, before = 0;
  for (let i = 0; i < ROWS; i++) {
    const y0 = -R + (2 * R * i) / ROWS, y1 = -R + (2 * R * (i + 1)) / ROWS;
    const half = (y: number) => Math.sqrt(Math.max(0, R * R - y * y));
    const wide = Math.max(half(y0), half(y1)), n = wide < 4 ? 1 : wide < 7 ? 2 : 3;
    const cuts = [-1, ...Array.from({ length: n - 1 }, (_, j) => -1 + (2 * (j + 1)) / n + (rand() - 0.5) * 0.36), 1];
    for (let j = 0; j < n; j++) {
      const pts: P2[] = [], M = 9, slant = (rand() - 0.5) * 1.5;
      for (let q = 0; q <= M; q++) { const y = y0 + ((y1 - y0) * q) / M; pts.push([j === n - 1 ? half(y) : cuts[j + 1] * wide + (slant * q) / M, y]); }
      const other = before;
      for (let q = M; q >= 0; q--) { const y = y0 + ((y1 - y0) * q) / M; pts.push([j === 0 ? -half(y) : cuts[j] * wide + (other * q) / M, y]); }
      before = j === n - 1 ? 0 : slant;
      const k = kit();
      k.slab(PAINT[(c = (c + 3 + Math.floor(rand() * 2)) % PAINT.length)], X, 0, 0, pts, 0.14);
      const first = j === 0, last = j === n - 1;
      list.push({ g: k.build(), far: 0, row: i, l0: first ? -99 : cuts[j] * wide, l1: first ? -99 : cuts[j] * wide + other, r0: last ? 99 : cuts[j + 1] * wide, r1: last ? 99 : cuts[j + 1] * wide + slant });
    }
  }
  // Spread the distances evenly, then deal them out, so neighbours never hang together.
  const order = list.map((_, i) => i).sort(() => rand() - 0.5);
  order.forEach((q, i) => (list[q].far = 3 + 17 * (i / (list.length - 1))));
  const total = list.reduce((a, l) => a + l.g.attributes.position.count, 0), out = new BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['tint', 3], ['aux', 2]] as const) {
    const a = new Float32Array(total * size);
    let o = 0;
    for (const l of list) { a.set(l.g.attributes[name].array, o); o += l.g.attributes[name].array.length; }
    out.setAttribute(name, new BufferAttribute(a, size));
  }
  const far = new Float32Array(total);
  let o = 0;
  for (const l of list) { far.fill(l.far, o, (o += l.g.attributes.position.count)); l.g.dispose(); }
  out.setAttribute('aFar', new BufferAttribute(far, 1));
  return { geometry: out, list };
}

export const parts: PlaceSpec = {
  id: 'parts',
  name: 'Loose Parts',
  line: 'They do fit. Not from here.',
  x: X, z: Z, r: 56, flat: 48,
  build(b) {
    const y = b.y, day = b.day, k = b.kit(), found = b.found('parts');
    // From a point on the wall towards the sun at the right minute, per metre out from the wall.
    const s = sunDir(HOURS), along = new Vector3(s.x / s.z, s.y / s.z, 1);
    const u = { uJoin: { value: found || day !== 1 ? 1 : 0 }, uAlong: { value: along }, uAt: { value: V(0, y + UP, WALL + 0.1) }, uSpin: { value: 0 }, uFar: { value: 9 } };
    const look = mat({
      uniforms: { uJoin: u.uJoin, uAlong: u.uAlong, uAt: u.uAt, uSpin: u.uSpin, uPlane: u.uFar },
      head: `
#ifdef attribute
in float aFar;uniform float uJoin,uSpin,uPlane;uniform vec3 uAlong,uAt;
#endif`,
      vertex: `{float w=clamp(uJoin*1.7-aFar*.035,0.,1.);w=w*w*(3.-2.*w);
        vec3 q=vec3(p.x-${X.toFixed(1)},p.y,p.z);float a=uSpin;
        q.xy=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));n.xy=vec2(n.x*cos(a)-n.y*sin(a),n.x*sin(a)+n.y*cos(a));
        p=q+vec3(${X.toFixed(1)},0.,0.)+uAt+uAlong*mix(aFar,uPlane,w);}`,
    });
    const { geometry, list } = slices(b.rand, b.kit);
    const cloud = new Mesh(geometry, look);
    cloud.geometry.boundingBox = new Box3(V(X - 48, y, WALL), V(X + 12, y + 60, WALL + 24));
    b.add(cloud);

    // The shadow maps are too coarse from across the square, and this shadow has to be perfect:
    // the wall works out for itself which slices stand between it and the sun.
    cloud.userData.noShadow = true;
    const cut = { value: list.map((l) => new Vector4(l.l0, l.l1, l.r0, l.r1)) }, slide = { value: list.map((l) => new Vector2(l.row, 0)) }, sun = new Vector3();
    const slip = (hour: number) => {
      sunDir(Math.max(6, Math.min(18, hour)), sun);
      const j = u.uJoin.value;
      list.forEach((l, i) => {
        const w = ease(j * 1.7 - l.far * 0.035);
        slide.value[i].y = (l.far + (u.uFar.value - l.far) * w) * (s.x / s.z - sun.x / sun.z);
      });
    };
    slip(HOURS);
    const wall = mat({
      uniforms: { uCut: cut, uSlide: slide },
      head: `uniform vec4 uCut[${list.length}];uniform vec2 uSlide[${list.length}];`,
      fragment: `float dark=0.;if(N.z>.5&&P.z>${(WALL - 0.5).toFixed(1)}&&P.y>${(y + 0.5).toFixed(2)}){
        vec2 q=vec2(P.x-${X.toFixed(1)},P.y-${(y + UP).toFixed(3)});float R=${R.toFixed(2)},v=(q.y+R)/(2.*R)*${ROWS.toFixed(1)},w=fwidth(q.x)*.75+1e-4;
        if(v>0.&&v<${ROWS.toFixed(1)}){float hw=sqrt(max(R*R-q.y*q.y,0.)),f=fract(v),row=floor(v);
          for(int i=0;i<${list.length};i++){if(abs(uSlide[i].x-row)>.1)continue;float x=q.x-uSlide[i].y;
            float a=max(-hw,mix(uCut[i].x,uCut[i].y,f)-.09),b=min(hw,mix(uCut[i].z,uCut[i].w,f)+.09);
            dark=max(dark,smoothstep(-w,w,x-a)*smoothstep(-w,w,b-x));}}
        dark*=uSunOn;}`,
      after: `{float h=hourAt(P.x);vec3 shade=alb*mix(pal(BNC,h),pal(AMB,h),N.y*.5+.5)*.62;c=mix(c,min(c,shade),dark);}`,
    });

    // The wall: blank, one small round hole in it, a different colour behind.
    const circle = (r: number, cy: number): P2[] => Array.from({ length: 72 }, (_, i): P2 => [Math.cos((i / 72) * Math.PI * 2) * r, cy + Math.sin((i / 72) * Math.PI * 2) * r]);
    const face: P2[] = [[-W / 2, 0], [W / 2, 0], [W / 2, TALL], [-W / 2, TALL]];
    const hole = day === 2 ? R : 1.05;
    const front = b.kit();
    front.slab(PALE, X, y, WALL - 0.5, face, 1, 0, [circle(hole, UP)]);
    b.add(front, day === 1 ? wall : undefined);
    k.slab(BACK, X, y, WALL - 1.3, face, 0.6, 0, day === 2 ? [circle(hole, UP)] : []);
    if (day !== 2) k.cyl(HOLE, X, y + UP, WALL - 0.95, 1.3, 0.05, 1.3, 40, [Math.PI / 2, 0, 0]);
    // A plinth the whole length, to sit on.
    k.box(BACK, X, y, WALL + 1.2, W, 0.45, 2.4);
    b.add(k);
    // Most people come at it from the north.
    if (day === 1) b.words('THIS IS THE BACK', { x: X, y: y + 12, z: WALL - 1.66, rot: Math.PI, size: 4.4, ink: PALE });
    b.solid({ kind: 'box', x: X, z: WALL - 0.8, hw: W / 2, hd: 0.8, y0: y, y1: y + TALL });
    b.solid({ kind: 'box', x: X, z: WALL + 1.2, hw: W / 2, hd: 1.2, y0: y, y1: y + 0.45 });

    if (day === 0) {
      // Whole, as it was made: the disc floats on the sea like a lily pad nobody has cut yet.
      u.uFar.value = 0;
      u.uAlong.value.set(0, 0, 0);
      return { update: (f) => { u.uAt.value.set(0, 11.2 + Math.sin(f.time * 0.5) * 0.12, WALL + 24); u.uSpin.value = Math.sin(f.time * 0.3) * 0.04; } };
    }
    if (day === 2) {
      // It has cut its own shape out of the wall, and turns in the air in front of it.
      return { update: (f) => { u.uFar.value = 7 + Math.sin(f.time * 0.3) * 2; u.uSpin.value = f.time * 0.12; } };
    }

    let join = found ? 1 : 0, touched = found, grow = 0, drop = -1, told = false;
    const FACE = WALL + 0.2, y0 = y + UP, rest = y + 0.95;
    const orb = found ? null : b.orb({
      id: 'parts', x: X, y: y0, z: FACE, r: 0.95,
      enabled: () => drop > 1.6,
      onTouch() {
        touched = true;
        b.sound('chord', X, y + UP, WALL + 8);
      },
    });
    if (orb) orb.visible = false;
    return {
      update(f) {
        if (f.near < 340) slip(f.hour);
        if (touched && join < 1) u.uJoin.value = join = Math.min(1, join + f.dt / 4);
        if (!orb || orb.found) return;
        if (drop < 0) {
          // Stand in the right minute for a moment and the hole answers.
          const there = Math.abs(f.x - HOURS * 100) < 2.4 && f.near < 70 && f.z > WALL;
          if (there && !told) b.sound('chime', X, y + UP, WALL);
          told = there;
          grow = Math.max(0, Math.min(1, grow + (there ? f.dt / 1.5 : -f.dt / 0.5)));
          orb.visible = grow > 0.02;
          orb.pos.set(X, y0, WALL - 0.7 + 2.0 * ease(grow));
          if (grow >= 1) {
            drop = 0;
            b.sound('tick', X, y0, WALL, 1, 0.6);
          }
          return;
        }
        // Falls out, bounces off the plinth, and rolls to where you can get at it.
        const was = drop;
        drop += f.dt;
        const G = 13, fall = Math.sqrt((2 * (y0 - rest)) / G), t = drop;
        let h = y0 - (G / 2) * t * t, z = WALL + 1.3 + t * 1.6;
        if (t > fall) {
          let q = t - fall, up = 5.2;
          while (q > (2 * up) / G && up > 0.4) { q -= (2 * up) / G; up *= 0.55; }
          h = up > 0.4 ? rest + up * q - (G / 2) * q * q : rest;
          z = WALL + 1.3 + fall * 1.6 + 8 * (1 - Math.exp(-(t - fall) * 0.7));
          if (was <= fall) b.sound('thud', X, rest, z, 0.7, 1.4);
        }
        orb.pos.set(X, h, z);
      },
    };
  },
};
