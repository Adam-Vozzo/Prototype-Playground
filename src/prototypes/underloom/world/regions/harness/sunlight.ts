/** Late sun standing in the air of a room, a bar of it behind every window it can come in by. All of a room's are one drawing. */
import * as T from 'three';
import { air } from '../../../look/air';
import type { Room } from '../../types';
import { marks, own } from './moving';

/** The way the light goes: down from the south-west, and it hasn't moved for a long time. */
export const DOWN = new T.Vector3(0.62, -0.42, -0.66).normalize();
let quad: T.BufferGeometry | null = null;

export function barsMaterial(dim: T.IUniform<number>, down = DOWN, tint = 0xffcf82) {
  return new T.ShaderMaterial({
    uniforms: { ...air, down: { value: down }, tint: { value: new T.Color(tint) }, dim },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform vec3 down; attribute vec4 aFrom; attribute vec3 aSize; varying vec4 p;
      void main(){
        vec3 mid = aFrom.xyz + down * aFrom.w * position.y, look = normalize(cameraPosition - mid), wide = normalize(cross(down, look));
        // Straight down it there is nothing to see, and with one's nose in it hardly anything.
        float side = 1. - pow(abs(dot(down, look)), 5.);
        float near = smoothstep(1.5, 9., length(cross(cameraPosition - mid, down)));
        p = vec4(position.x, position.y, aSize.y * side * mix(.35, 1., near), aSize.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(mid + wide * position.x * aSize.x * (1. + .25 * position.y), 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint; uniform float uTime, uLens, dim; varying vec4 p;
      float hash(float n){ return fract(sin(n * 127.1) * 43758.5); }
      float slow(float x){ float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
      void main(){
        // Leading cuts it into bars, and dust going by makes them swim.
        float s = slow(p.x * 4. + p.w + uTime * .04) * .6 + slow(p.x * 11. + p.w - uTime * .06) * .4;
        float a = smoothstep(1., .5, abs(p.x)) * (.5 + .28 * step(.4, s) + .22 * step(.6, s));
        a *= pow(1. - p.y, .8) * smoothstep(0., .05, p.y) * p.z * dim * (1. - .8 * uLens);
        gl_FragColor = vec4(tint * a, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** `level`: how much of it one sees in clean air. Each window's mark 'shaft' is at four fifths of its height; `paneTop` says how wide it is. */
export function sunlight(r: Room, level = 0.2) {
  const tops = marks(r, 'paneTop'),
    list = marks(r, 'pane').flatMap((q, i) => {
      const [x, , z] = own(r, q.at),
        top = tops[i].at,
        wide = Math.max(Math.abs(top.x - q.at.x), Math.abs(top.z - q.at.z)) * 2,
        high = top.y - q.at.y,
        // Which wall it is in: only the west and the south have the sun behind them.
        south = Math.abs(top.x - q.at.x) > Math.abs(top.z - q.at.z);
      if (south ? z < 0 : x > 0) return [];
      // As wide as the window looks from along the beam, and as far as it goes before there is a floor.
      const across = wide * Math.abs(south ? DOWN.x : DOWN.z) + high * 0.16,
        from = q.at.clone().setY(q.at.y + high * 0.62);
      // Below the tall lights, separate the lower panes. These are the bars that cross a hat.
      if ((r.id === 'harness.nave' && !south) || (r.id === 'harness.refectory' && south)) {
        const strips = [0, 1, 2].map(j => {
          const a = q.at.clone();
          a.y += Math.min(5, high * 0.46) + 0.4 * j;
          if (south) a.x += (j - 1) * wide * 0.31;
          else a.z += (j - 1) * wide * 0.31;
          return { from: a, long: (a.y - r.box.min.y + 1) / -DOWN.y, across: wide * 0.24, level: level * (j === 1 ? 1 : 0.65) };
        });
        strips.push({ from, long: (from.y - r.box.min.y) / -DOWN.y, across: wide * 0.86, level: level * 0.55 });
        return strips;
      }
      return [{ from, long: Math.min(60, ((from.y - r.box.min.y + 1) / -DOWN.y) * 1.02), across, level: level * (0.75 + 0.5 * r.rand()) }];
    });
  return bars(r, list);
}

/** What comes in at a hole in the roof instead: almost straight down from the mark, `across` wide and `long`. */
export const skylight = (r: Room, from: T.Vector3, across: number, long: number, level = 0.2) => bars(r, [{ from, long, across, level }], new T.Vector3(0.1, -1, -0.08).normalize(), 0xe8dcc0);

function bars(r: Room, list: { from: T.Vector3; long: number; across: number; level: number }[], down = DOWN, tint?: number) {
  if (!list.length) return null;
  quad ??= (() => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  })();
  const g = new T.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.getAttribute('position'));
  g.setAttribute('aFrom', new T.InstancedBufferAttribute(new Float32Array(list.flatMap((q) => [...q.from.toArray(), q.long])), 4));
  g.setAttribute('aSize', new T.InstancedBufferAttribute(new Float32Array(list.flatMap((q) => [q.across / 2, q.level, r.rand() * 40])), 3));
  g.instanceCount = list.length;
  const dim = { value: 1 },
    mesh = new T.Mesh(
      g,
      barsMaterial(dim, down, tint),
    );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  r.game.scene.add(mesh);
  r.off(() => {
    mesh.removeFromParent();
    g.dispose();
    (mesh.material as T.Material).dispose();
  });
  return { level: (v: number) => void (dim.value = v) };
}
