/** Water that falls: a strip that runs down through the points of a profile, in the air of the room, drawn in torn lengths like the water it lands in. */
import * as T from 'three';
import { air, calm, fogPars } from '../../../look/air';
import type { P3, Room } from '../../types';

export interface FallLook {
  color: number;
  /** Where it is thin and where it breaks. */
  light: number;
  /** Light of its own: the room's is 1. */
  glow?: number;
  /** Metres a second. */
  speed?: number;
  /** How much of it is torn open, 0..1. */
  torn?: number;
}
/** `line`: the middle of the sheet from its lip down; `across`: from its middle to its edge as you see it, at each point (one, or one for each). */
export function fall(r: Room, line: P3[], across: P3 | P3[], look: FallLook) {
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = [],
    side = (i: number) => (Array.isArray(across[0]) ? (across as P3[])[i] : (across as P3)),
    N = 6;
  let long = 0;
  line.forEach((p, i) => {
    if (i) long += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1], p[2] - line[i - 1][2]);
    const s = side(i),
      w = Math.hypot(...s);
    for (let k = 0; k <= N; k++) {
      const t = (k / N) * 2 - 1,
        // It bellies out: a sheet that falls flat is a board.
        out = (1 - t * t) * 0.35 * Math.min(1, long / 2),
        q = r.p(p[0] + s[0] * t - (s[2] / w) * out, p[1] + s[1] * t, p[2] + s[2] * t + (s[0] / w) * out);
      pos.push(q.x, q.y, q.z);
      uv.push(t * w, long);
      if (i && k) {
        const a = (i - 1) * (N + 1) + k - 1,
          b = a + N + 1;
        index.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const wide = Math.hypot(...side(0)),
    mesh = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: {
          ...air,
          color: { value: new T.Color(look.color) },
          light: { value: new T.Color(look.light) },
          run: { value: new T.Vector4(calm ? 0.8 : (look.speed ?? 4.2), look.glow ?? 1, look.torn ?? 0.4, wide) },
          deep: { value: long },
        },
        transparent: true,
        side: T.DoubleSide,
        vertexShader: `varying vec3 vWorld; varying vec2 vAt; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vAt = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */ `
          uniform vec3 color, light; uniform vec4 run; uniform float deep; varying vec2 vAt;
          ${fogPars}
          void main(){
            vec2 p = (floor(vAt * 11.) + .5) / 11.;
            // It gathers speed: lengths are drawn out towards the bottom.
            float y = sqrt(p.y + .6) * 2.6, t = uTime * run.x;
            float slow = airNoise(vec2(p.x * .8 + 4., y * .9 - t * .42)), rope = airNoise(vec2(p.x * 2.3, y * .8 - t * .55)), fine = airNoise(vec2(p.x * 7., y * 1.5 - t * .9));
            float h = slow * .35 + rope * .45 + fine * .2, down = p.y / deep;
            vec3 c = color * mix(.55, 1., smoothstep(.34, .36, h) * .5 + smoothstep(.46, .48, h) * .5);
            c = mix(c, light, smoothstep(.585, .6, h) * .55 + smoothstep(.68, .69, h) * .45);
            c = mix(c, light, step(.62, fine) * smoothstep(.75, 1., down) * .7);
            float edge = run.w - abs(p.x) - (rope * .9 + fine * .35) * (.35 + .75 * down);
            float open = step(.0, edge) * step(run.z * .62 * smoothstep(.1, .6, down), rope * .6 + fine * .4 + .12);
            if(open < .5) discard;
            gl_FragColor = vec4(airy(c * run.y), 1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
  mesh.name = 'fall';
  r.m.group.add(mesh);
  return mesh;
}
