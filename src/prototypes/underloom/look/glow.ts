import * as T from 'three';
import type { V3 } from '../game/types';
import { air, calm } from './air';

/**
 * Halos round lamps, lit windows and floating things. Everything put into one `Glows` is a single draw. They flicker
 * by themselves, stand a little in front of what is behind them, and go out with distance and the Lens.
 */
export class Glows {
  readonly mesh: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  private list: { at: V3; color: T.Color; size: number; level: number; waver: number }[] = [];
  constructor() {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms: { ...air },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: /* glsl */ `
          attribute vec4 aAt, aInk; attribute float aWaver;
          uniform float uTime, uLens, uWan; uniform vec2 uFogRange; uniform vec4 uWanAt;
          varying vec2 vP; varying vec3 vInk;
          void main(){
            vP = position.xy;
            float id = aAt.x * 3.1 + aAt.z * 1.7;
            vec4 v = viewMatrix * vec4(aAt.xyz, 1.);
            float d = length(v.xyz);
            v.xyz *= 1. - min(.5, aAt.w * .35 / max(d, .01));
            v.xy += position.xy * aAt.w;
            float live = 1. + aWaver * (sin(uTime * 7.3 + id) * sin(uTime * 3.1 + id) - .5 * step(.93, sin(uTime * 1.7 + id * 5.)));
            vInk = aInk.rgb * aInk.a * live * (1. - .7 * uLens) * exp(-d / uFogRange.y * 1.6) * smoothstep(aAt.w * .4, aAt.w * 1.8, d);
            // Out, where the lamps have gone out (air.ts).
            vInk *= 1. - uWan * (1. - uWanAt.w) * smoothstep(uWanAt.z, uWanAt.z - 4., distance(aAt.xz, uWanAt.xy));
            gl_Position = projectionMatrix * v;
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vP; varying vec3 vInk;
          void main(){
            float r = length(vP), a = max(0., 1. - r);
            // Two steps of falloff, like a brush worked in layers, and a hot heart.
            a = a * a * .55 + (1. - smoothstep(.1, .62, r)) * .22 + (1. - smoothstep(.03, .09, r)) * .25;
            gl_FragColor = vec4(vInk * a, 1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.name = 'glows';
  }
  /** Returns its number, for `level`. `waver` 0 is steady, 0.3 a guttering wick. */
  add(at: V3, color: number, size: number, level = 1, waver = 0.08) {
    this.list.push({ at: at.clone(), color: new T.Color(color), size, level, waver: calm ? 0 : waver });
    return this.list.length - 1;
  }
  /** Brighter, dimmer, out. */
  level(i: number, v: number) {
    this.list[i].level = v;
    const a = this.mesh.geometry.getAttribute('aInk') as T.InstancedBufferAttribute | undefined;
    if (!a || a.getW(i) === v) return;
    a.setW(i, v);
    a.needsUpdate = true;
  }
  /** Call once everything is in. */
  show(parent: T.Object3D) {
    const g = this.mesh.geometry,
      put = (name: string, k: number, of: (e: (typeof this.list)[0]) => number[]) =>
        g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(this.list.flatMap(of)), k));
    put('aAt', 4, (e) => [e.at.x, e.at.y, e.at.z, e.size / 2]);
    put('aInk', 4, (e) => [e.color.r, e.color.g, e.color.b, e.level]);
    put('aWaver', 1, (e) => [e.waver]);
    g.instanceCount = this.list.length;
    parent.add(this.mesh);
    return this;
  }
}

/** One halo on its own. Add it to mason.group. For more than a few, put them in one `Glows`. */
export function glow(at: V3, color: number, size: number, level = 1): T.Mesh {
  const g = new Glows();
  g.add(at, color, size, level);
  return g.show(new T.Group()).mesh;
}

/** A bar of light through dusty air, from `at` along `dir`. It always turns its broad side to the eye. */
export function shaft(at: V3, dir: V3, length: number, width: number, color: number, level = 0.3, spread = 1.7): T.Mesh {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: {
        ...air,
        from: { value: at.clone() },
        along: { value: dir.clone().normalize().multiplyScalar(length) },
        size: { value: new T.Vector3(width / 2, (width / 2) * spread, level) },
        color: { value: new T.Color(color) },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform vec3 from, along, size; uniform bool uLight; varying vec3 p; varying float side;
        void main(){
          float near_ = distance(cameraPosition, from + .5 * along) - .5 * length(along);
          if(uLight && near_ >= 38.){ gl_Position = vec4(2., 2., 2., 1.); return; }
          vec3 mid = from + along * position.y, out_ = normalize(cross(along, cameraPosition - mid));
          // Looking straight down it there is nothing to see.
          side = 1. - pow(abs(dot(normalize(along), normalize(cameraPosition - mid))), 6.);
          if(uLight) side *= 1. - smoothstep(22., 38., near_);
          float wide = mix(size.x, size.y, position.y);
          p = vec3(position.x, position.y, wide);
          gl_Position = projectionMatrix * viewMatrix * vec4(mid + out_ * position.x * wide, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 color, size, along; uniform float uTime, uLens; varying vec3 p; varying float side;
        float hash(float n){ return fract(sin(n * 127.1) * 43758.5); }
        float slow(float x){ float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
        void main(){
          // Slats: the light is cut by whatever it came through, in two flat strengths.
          float s = slow(p.x * 5. + uTime * .05) * .6 + slow(p.x * 13. - uTime * .08) * .4;
          // With multisampling the pixel centre can lie beyond the end of the strip.
          // A fractional power there used to leave a dashed white line across the room.
          float a = (1. - smoothstep(.45, 1., abs(p.x))) * (.45 + .3 * step(.42, s) + .25 * step(.6, s));
          a *= pow(max(0., 1. - p.y), 1.3) * smoothstep(0., .04, p.y) * size.z * side * (1. - .8 * uLens);
          gl_FragColor = vec4(color * a, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.name = 'shaft';
  return mesh;
}
