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
  /** Water level under the foot, in the room's space. */
  pool?: number;
  /** How much of it is torn open, 0..1. */
  torn?: number;
}
/** `line`: the middle of the sheet from its lip down; `across`: from its middle to its edge as you see it, at each point (one, or one for each). */
export function fall(r: Room, line: P3[], across: P3 | P3[], look: FallLook) {
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = [],
    side = (i: number) => (Array.isArray(across[0]) ? (across as P3[])[i] : (across as P3)),
    N = 16;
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
      uv.push(t, long);
      if (i && k) {
        const a = (i - 1) * (N + 1) + k - 1,
          b = a + N + 1;
        index.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
  });
  // The apron shares the fall's draw. It lies on the actual water
  // surface, past the end of the profile in texture space.
  if (look.pool !== undefined) {
    const end = line.length - 1, [x, , z] = line[end], [sx, , sz] = side(end),
      width = Math.hypot(sx, sz), ax = sx / width, az = sz / width,
      size = Math.min(1.2, width * 0.82), first = pos.length / 3,
      foot = r.p(x - az * 0.29, look.pool + 0.055, z + ax * 0.29);
    for (const v of [-1, 1]) for (const u of [-1, 1]) {
      const a = (width + size * 0.5) * u, b = size * v;
      pos.push(foot.x + ax * a - az * b, foot.y, foot.z + az * a + ax * b);
      uv.push(u, long + 2 + v);
    }
    index.push(first, first + 2, first + 3, first, first + 3, first + 1);
    if (!calm) {
      let wait = 0;
      const at = new T.Vector3();
      r.every((dt) => {
        if ((wait -= dt) > 0) return;
        wait = 0.19 / Math.min(width, 2);
        const u = (Math.random() - 0.5) * width * 1.4;
        at.set(foot.x + ax * u, foot.y + 0.05, foot.z + az * u);
        r.game.fx.burst('steam', at, { count: 1, speed: size, color: look.light });
        r.game.fx.burst('splash', at, { count: 2, speed: 0.75, size: 0.45, color: look.light });
      });
    }
  }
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
        depthWrite: false,
        forceSinglePass: true,
        side: T.DoubleSide,
        vertexShader: `varying vec3 vWorld; varying vec2 vAt; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vAt = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */ `
          uniform vec3 color, light; uniform vec4 run; uniform float deep; varying vec2 vAt;
          ${fogPars}
          void main(){
            float t = uTime * run.x;
            vec3 c;
            float alpha;
            if (vAt.y > deep) {
              vec2 p = vAt - vec2(0., deep + 2.);
              float d = length(p), froth = airNoise(p * 5. + t * .24);
              float wave = airNoise(vec2(d * 8. - t * 1.5, froth * 3.));
              float rim = d + .29 * (froth - .5) + .15 * (wave - .5);
              alpha = (1. - smoothstep(.46, .82, rim)) * (.32 + .62 * wave);
              c = mix(color, light, .38 + .52 * froth);
            } else {
              // Patterns travel with the flow. The square root puts
              // more distance between crests as the water speeds up.
              float down = vAt.y / deep, y = sqrt(vAt.y + .55) * 2.8 - t;
              float drift = airNoise(vec2(y * .72, 5.3)) - .5;
              float x = vAt.x + drift * .25 * down;
              float rope = airNoise(vec2(x * run.w * 3.4 + 8., y * .88));
              float spray = airNoise(vec2(x * run.w * 12. + rope, y * 2.2));
              float eddy = airNoise(vec2(x * 1.8 + 17., y * .52));
              float strands = .43 * rope + .34 * spray + .23 * eddy;
              float width = 1. - down * .26 + (.35 * eddy + .2 * spray - .36) * (.3 + down);
              float edge = width - abs(x);
              float gaps = smoothstep(.17, .46, strands + .28 - smoothstep(.04, .76, down) * (run.z * .63 + .1));
              float foam = smoothstep(.86, 1., down + .1 * (spray - .5));
              alpha = smoothstep(.0, .17, edge) * mix(gaps, .83, foam) * (.62 + .29 * rope);
              c = mix(color * (.54 + .32 * eddy), light, .53 * smoothstep(.4, .77, strands) + .29 * foam);
            }
            if (alpha < .01) discard;
            gl_FragColor = vec4(airy(c * run.y), alpha);
            #include <colorspace_fragment>
          }`,
      }),
    );
  mesh.name = 'fall';
  mesh.renderOrder = 3;
  r.m.group.add(mesh);
  return mesh;
}
