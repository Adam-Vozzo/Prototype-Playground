import * as T from 'three';
import type { Matter, Palette, V3 } from '../game/types';
import type { Light } from './light';

/** Uniforms every surface in the scene shares, so an area change or the Beat recolours everything at once. */
export const air = {
  uFog: { value: new T.Color(0x8fac88) },
  uFogHigh: { value: new T.Color(0x4f7464) },
  uFogRange: { value: new T.Vector2(8, 80) },
  uTime: { value: 0 },
  /** 0..1 the Beat: everything goes dark and shakes. */
  uBeat: { value: 0 },
  /** 0..1 the Lens: the world drops to one hue so scannable things stand out. */
  uLens: { value: 0 },
};
export function setAir(p: Palette) {
  air.uFog.value.setHex(p.fog);
  air.uFogHigh.value.setHex(p.skyTop);
  air.uFogRange.value.set(p.fogNear, p.fogFar);
}

const fogPars = /* glsl */ `
  uniform vec3 uFog, uFogHigh;
  uniform vec2 uFogRange;
  uniform float uTime, uBeat, uLens;
  varying vec3 vWorld;
  vec3 airy(vec3 c){
    float d = distance(vWorld, cameraPosition);
    float f = 1. - exp(-pow(max(0., d - uFogRange.x) / (uFogRange.y - uFogRange.x) * 1.7, 1.25));
    float up = clamp((vWorld.y - cameraPosition.y) / (d + 1.) * 1.3, 0., 1.);
    vec3 fog = mix(uFog, uFogHigh, up * up);
    c = mix(c, fog, f);
    float l = dot(c, vec3(.3, .59, .11));
    c = mix(c, vec3(l) * vec3(.55, .78, .86) * .8, uLens * .8);
    c *= 1. - uBeat * .35;
    return c;
  }`;

/** Painted, vertex-lit scenery. `map` alpha is a hard cutout. */
export function worldMaterial(map: T.Texture | null, opts: { glow?: boolean; double?: boolean; sway?: boolean } = {}) {
  return new T.ShaderMaterial({
    uniforms: { ...air, map: { value: map } },
    defines: { ...(map && { MAP: 1 }), ...(opts.glow && { GLOW: 1 }), ...(opts.sway && { SWAY: 1 }) },
    side: opts.double ? T.DoubleSide : T.FrontSide,
    vertexColors: true,
    vertexShader: /* glsl */ `
      varying vec3 vCol; varying vec2 vUv; varying vec3 vWorld;
      uniform float uTime;
      void main(){
        vCol = color; vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.);
        #ifdef SWAY
          float k = uv.y; // roots stay put
          w.x += sin(uTime * 1.3 + w.x * .7 + w.z) * .06 * k;
          w.z += cos(uTime * 1.1 + w.z * .8) * .05 * k;
        #endif
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCol; varying vec2 vUv;
      uniform sampler2D map;
      ${fogPars}
      void main(){
        vec3 c = vCol;
        #ifdef MAP
          vec4 t = texture2D(map, vUv);
          if(t.a < .5) discard;
          c *= t.rgb;
        #endif
        c = airy(c);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** Lighting and state shared by every mesh of one moving thing. */
export class Skin {
  uniforms = {
    uAmbient: { value: new T.Color(0.6, 0.6, 0.6) },
    uKey: { value: new T.Color(0.5, 0.5, 0.45) },
    uKeyDir: { value: new T.Vector3(0.4, 0.8, 0.3) },
    uFlash: { value: 0 },
    uWet: { value: 0 },
    uHeat: { value: 0 },
    uFade: { value: 1 },
    /** Lens highlight colour; alpha is strength. */
    uMark: { value: new T.Vector4(0, 0, 0, 0) },
  };
  private a = new T.Color();
  private k = new T.Color();
  private d = new T.Vector3();
  private clock = Math.random() * 0.1;
  materials: T.ShaderMaterial[] = [];

  material(map: T.Texture | null, opts: { double?: boolean; glow?: number } = {}) {
    const m = new T.ShaderMaterial({
      uniforms: { ...air, ...this.uniforms, map: { value: map }, uGlow: { value: opts.glow ?? 0 } },
      defines: map ? { MAP: 1 } : {},
      side: opts.double === false ? T.FrontSide : T.DoubleSide,
      vertexColors: true,
      vertexShader: /* glsl */ `
        varying vec3 vCol; varying vec2 vUv; varying vec3 vWorld; varying vec3 vN;
        void main(){
          vCol = vec3(1.);
          #ifdef USE_COLOR
            vCol = color.rgb;
          #endif
          #ifdef USE_COLOR_ALPHA
            vCol = color.rgb;
          #endif
          vUv = uv;
          vec4 w = modelMatrix * vec4(position, 1.);
          vWorld = w.xyz;
          vN = mat3(modelMatrix) * normal;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; varying vec2 vUv; varying vec3 vN;
        uniform sampler2D map;
        uniform vec3 uAmbient, uKey, uKeyDir;
        uniform vec4 uMark;
        uniform float uFlash, uWet, uHeat, uGlow, uFade;
        ${fogPars}
        void main(){
          vec3 c = vCol;
          #ifdef MAP
            vec4 t = texture2D(map, vUv);
            if(t.a < .5) discard;
            c *= t.rgb;
          #endif
          if(uFade < 1. && fract(dot(floor(gl_FragCoord.xy), vec2(.5, .25))) > uFade) discard;
          vec3 n = normalize(vN);
          if(!gl_FrontFacing) n = -n;
          float k = smoothstep(-.35, .9, dot(n, uKeyDir));
          vec3 lit = uAmbient * (.72 + .28 * n.y) + uKey * k;
          vec3 raw = c;
          c *= lit;
          c = mix(c, raw * 1.15, uGlow);
          c = mix(c, c * vec3(.62, .7, .78), uWet * .7);
          c += vec3(1., .32, .06) * uHeat * (.35 + .25 * sin(uTime * 19. + vWorld.y * 9.));
          vec3 v = normalize(cameraPosition - vWorld);
          float rim = pow(1. - max(0., dot(n, v)), 2.5);
          c = airy(c);
          c = mix(c, uMark.rgb * (.55 + .6 * rim), uMark.a);
          c = mix(c, vec3(1., .97, .88), uFlash);
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    });
    this.materials.push(m);
    return m;
  }
  /** Replace the materials of a loaded model with game ones that share this skin. Keeps textures, nearest filtered. */
  dress(root: T.Object3D) {
    const seen = new Map<T.Material, T.ShaderMaterial>();
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const src = o.material as T.MeshStandardMaterial;
      let m = seen.get(src);
      if (!m) {
        if (src.map) {
          src.map.magFilter = T.NearestFilter;
          src.map.minFilter = T.NearestMipmapLinearFilter;
          src.map.needsUpdate = true;
        }
        m = this.material(src.map ?? null, { glow: /glow|lamp|ember/i.test(src.name) ? 1 : 0 });
        seen.set(src, m);
      }
      o.material = m;
      o.frustumCulled = true;
    });
    return root;
  }
  /** Call every frame with the thing's middle. */
  light(light: Light, at: V3, dt: number) {
    if ((this.clock -= dt) < 0) {
      this.clock = 0.12;
      light.at(at, this.a, this.k, this.d);
    }
    const s = 1 - Math.exp(-dt * 9);
    this.uniforms.uAmbient.value.lerp(this.a, s);
    this.uniforms.uKey.value.lerp(this.k, s);
    this.uniforms.uKeyDir.value.lerp(this.d, s).normalize();
    this.uniforms.uFlash.value *= Math.exp(-dt * 14);
  }
  flash(v = 1) {
    this.uniforms.uFlash.value = Math.max(this.uniforms.uFlash.value, v);
  }
  matter(m: Matter) {
    this.uniforms.uWet.value = m.wet;
    this.uniforms.uHeat.value = m.heat >= 1 ? 1 : m.heat * 0.3;
  }
  mark(color: number, strength: number) {
    const c = new T.Color(color);
    this.uniforms.uMark.value.set(c.r, c.g, c.b, strength);
  }
  dispose() {
    this.materials.forEach((m) => m.dispose());
  }
}
