import * as T from 'three';
import type { Matter, V3 } from '../game/types';
import { air, calm, fogPars, LIVE } from './air';
import type { Light } from './light';

export { air, setAir, fogPars } from './air';

/** Holes stay the right size far away: a mip's faded alpha is sharpened by how far down the chain it came from. */
const cutPars = /* glsl */ `
  float holes(float a){
    vec2 px = vUv * vec2(textureSize(map, 0));
    float lod = max(0., .5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px)))));
    return a * (1. + lod * .3);
  }`;

/**
 * The camera only stops for solid things, so loose ones (a lamp, reeds, washing) can end up in front of the lens or of
 * the hero. `unveiled(k)` is true where this pixel of one should give way: near the eye, and in a tube from the eye to
 * just short of the hero. k is how loose it is, 0..1.
 */
const veilPars = /* glsl */ `
  uniform vec3 uHero;
  bool unveiled(float k){
    if(k < .02) return false;
    vec3 to = uHero - cameraPosition, q = vWorld - cameraPosition;
    float len = length(to), along = dot(q, to) / max(len, .01);
    vec3 off = q - to / max(len, .01) * along;
    off.y *= .65; // the hero is taller than wide
    // As wide as the hero with room round them: a slot no wider than their chest shows a bit of coat and no more.
    // A return from a close-up can look across the whole arena.
    float tube = (1. - smoothstep(.66, 1.2, length(off))) * (1. - smoothstep(len - .26, len - .02, along)) * step(len, 36.);
    float gone = k * max(tube, 1. - smoothstep(.7, 1.45, length(q)));
    // Interleaved gradient noise. Each pixel keeps its own threshold through a pan.
    return gone > fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))));
  }`;

/**
 * A white square, for whatever has no painting of its own. A material with no texture at all would be a program of its
 * own, and every program is built one after another before anything can be shown (world/warm.ts).
 */
const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
white.needsUpdate = true;

/**
 * Painted, vertex-lit scenery. `map` alpha is a hard cutout where the wall is `double`. `thin`: the geometry says,
 * corner by corner, what may give way to the camera.
 *
 * Two programs do for every wall. The plain one (painted or not, one-sided, still) never throws a pixel away, so the
 * card can skip what is hidden behind it. The other (CUT) does whatever its switches say.
 */
export function worldMaterial(map: T.Texture | null, opts: { double?: boolean; sway?: boolean; thin?: boolean } = {}) {
  const { double = false, sway = false, thin = false } = opts,
    cut = double || sway || thin,
    on = (k: unknown) => ({ value: k ? 1 : 0 });
  return new T.ShaderMaterial({
    uniforms: {
      ...air,
      map: { value: map ?? white },
      uWorn: on(map && !double),
      ...(cut && { uHoles: on(map && double), uSway: on(sway), uThin: on(thin), uOneSide: on(!double) }),
    },
    defines: cut ? { CUT: 1 } : {},
    side: cut ? T.DoubleSide : T.FrontSide,
    vertexColors: true,
    vertexShader: /* glsl */ `
      varying vec3 vCol; varying vec2 vUv; varying vec3 vWorld; varying vec3 vN;
      uniform float uTime;
      #ifdef CUT
        // Only a thin wall's geometry has the attribute; for the rest it is never looked at.
        attribute float thin; varying float vThin;
        uniform float uThin, uSway;
      #endif
      void main(){
        vCol = color; vUv = uv;
        vN = mat3(modelMatrix) * normal;
        vec4 w = modelMatrix * vec4(position, 1.);
        #ifdef CUT
          vThin = uThin > .5 ? thin : 0.;
          if(uSway > .5){
            // Roots stay put. A slow lean for the wind, a quick shiver for the leaf.
            float k = uv.y * uv.y, a = uTime * 1.1 + w.x * .5 + w.z * .33;
            float gust = .5 + .5 * sin(uTime * .37 + w.x * .06 - w.z * .05);
            w.x += (sin(a) * .07 * gust + sin(uTime * 5.3 + w.z * 3.1) * .012) * k;
            w.z += (cos(a * .83 + 1.) * .055 * gust) * k;
          }
        #endif
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCol; varying vec2 vUv; varying vec3 vN;
      uniform sampler2D map;
      uniform vec4 uLive[${LIVE}];
      uniform vec3 uLiveTone[${LIVE}], uBleach;
      uniform float uWorn;
      ${fogPars}
      #ifdef CUT
        varying float vThin;
        uniform float uHoles, uOneSide;
        ${cutPars}
        ${veilPars}
      #endif
      void main(){
        #ifdef CUT
          if(uOneSide > .5 && !gl_FrontFacing) discard;
          if(unveiled(vThin)) discard;
        #endif
        vec3 lit = vCol;
        vec4 t = texture2D(map, vUv);
        #ifdef CUT
          if(uHoles > .5 && holes(t.a) < .5) discard;
        #endif
        vec3 own = t.rgb;
        if(uWorn > .5){
          // Weather in patches bigger than any sheet of texture, so a tall wall never shows its repeat.
          vec2 where = vec2(vWorld.x + vWorld.z * .8, vWorld.y * .8 + vWorld.x * .3 - vWorld.z * .4);
          float worn = airNoise(where * .13) * .6 + airNoise(where * .41 + 7.) * .4;
          own *= .84 + .32 * worn;
        }
        // Eleven generations of the same afternoon: what the sun reaches has faded, and only the shade has kept its colour.
        float sun = smoothstep(uBleach.x, uBleach.y, dot(lit, vec3(.3, .59, .11))) * uBleach.z;
        own = mix(own, vec3(dot(own, vec3(.3, .59, .11))) * vec3(1.06, 1.03, .96) + .035, sun);
        // A lit window is painted white and shines by itself; so does a flame, which has no picture on it.
        float most = max(lit.r, max(lit.g, lit.b)), least = min(lit.r, min(lit.g, lit.b));
        float burns = max(step(.9, least) * step(most, 1.12) * smoothstep(.15, .35, own.r - own.b), step(.99, own.b) * step(.85, lit.r) * step(lit.b, lit.r * .8));
        vec3 c = wan(own * lit, burns * uWanAt.w);
        // Fires started since the walls were painted. Slots fill from the front, so the first empty one ends it.
        for(int i = 0; i < ${LIVE}; i++){
          if(uLive[i].w <= 0.) break;
          vec3 to = uLive[i].xyz - vWorld;
          float d = length(to), k = max(0., 1. - d / uLive[i].w);
          if(k <= 0.) continue;
          float face = max(0., dot(vN / max(length(vN), .001) * (gl_FrontFacing ? 1. : -1.), to / max(d, .01)) * .75 + .25);
          // The wall's own colour isn't kept apart from its light; near enough comes from its share of it.
          vec3 matter = own * mix(vec3(.42), lit / max(.08, max(lit.r, max(lit.g, lit.b))), .6) * .6;
          c += matter * uLiveTone[i] * k * k * face * (.7 + 1.1 / (1. + d * d * .5));
        }
        gl_FragColor = vec4(airy(c), 1.);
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
    /** Where it was struck, and how far from there it goes pale. For the big ones: a blow on a hand is not a blow on all of it. */
    uFlashAt: { value: new T.Vector4(0, 0, 0, 1e4) },
    uWet: { value: 0 },
    uHeat: { value: 0 },
    uCharge: { value: 0 },
    uSnare: { value: 0 },
    uFade: { value: 1 },
    /** -1 for the hero. Bodies (0) as well as loose props (1) give way along the sightline. */
    uThin: { value: 0 },
    /** A pale rim that grows with distance, so thin or far animals keep their outline in thick air. */
    uRim: { value: 0 },
    /** Multiplies the paint: small differences between individuals. */
    uTint: { value: new T.Color(1, 1, 1) },
    /** How much more light than its surroundings it catches, so it stands off the floor. More for whoever matters most. */
    uLift: { value: 1.12 },
    /** Lens highlight colour; alpha is strength. */
    uMark: { value: new T.Vector4(0, 0, 0, 0) },
  };
  private a = new T.Color();
  private k = new T.Color();
  private d = new T.Vector3();
  private clock = Math.random() * 0.1;
  private fresh = true;
  materials: T.ShaderMaterial[] = [];

  material(map: T.Texture | null, opts: { double?: boolean; glow?: number } = {}) {
    const m = new T.ShaderMaterial({
      uniforms: { ...air, ...this.uniforms, map: { value: map ?? white }, uGlow: { value: opts.glow ?? 0 }, uOneSide: { value: opts.double === false ? 1 : 0 } },
      // One program whatever the part is (world/warm.ts): a one-sided one throws its backs away itself.
      side: T.DoubleSide,
      vertexShader: skinVertex,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; varying vec2 vUv; varying vec3 vN; varying vec3 vOwn;
        uniform sampler2D map;
        uniform vec3 uAmbient, uKey, uKeyDir, uTint;
        uniform vec4 uMark, uFlashAt;
        uniform float uFlash, uWet, uHeat, uCharge, uSnare, uGlow, uFade, uLift, uThin, uRim, uOneSide, uVeilBodies;
        ${fogPars}
        ${veilPars}
        ${cutPars}
        void main(){
          if(uOneSide > .5 && !gl_FrontFacing) discard;
          vec3 c = vCol * uTint;
          vec4 t = texture2D(map, vUv);
          if(holes(t.a) < .5) discard;
          c *= t.rgb;
          if(uThin >= 0. && unveiled(max(uThin, uVeilBodies))) discard;
          if(uFade < 1. && fract(dot(floor(gl_FragCoord.xy), vec2(.5, .25))) > uFade) discard;
          vec3 n = vN / max(length(vN), .001); // a model without normals still draws
          if(!gl_FrontFacing) n = -n;
          vec3 v = normalize(cameraPosition - vWorld);
          float edge = 1. - max(0., dot(n, v));
          vec3 lit = uAmbient * (.74 + .3 * n.y) + uKey * smoothstep(-.3, .85, dot(n, uKeyDir));
          // Sky catches the upper edges: a thin pale line between a dark coat and a dark floor.
          lit += mix(uFog, uSkyLow, .5) * edge * edge * edge * (.16 + .34 * max(0., n.y));
          lit *= uLift;
          vec3 raw = c;

          float wet = 0.;
          if(uWet > .01){
            // Soaked: deeper and cooler, a hard shine where it faces the light, and beads that run.
            c = mix(c, c * vec3(.42, .5, .56), uWet);
            float shine = pow(max(0., dot(n, normalize(uKeyDir + v))), 26.), run = airNoise(vec2(vOwn.x * 95. + vOwn.z * 80., vOwn.y * 11. + uTime * 1.8));
            // Broken up, or a whole flat facet would light at once.
            shine *= smoothstep(.42, .62, airNoise(vec2(vOwn.x + vOwn.z * .8, vOwn.y * 1.6) * 27.));
            wet = uWet * (step(.3, shine) * .2 + smoothstep(.8, .83, run) * .2 + edge * edge * .22);
          }
          float char_ = 0., ember = 0.;
          if(uHeat > .01){
            // Fire eats in from the edges of a slow noise: black first, then a bright rim that crawls.
            float q = airNoise(vec2(vOwn.x * 9. + vOwn.z * 7., vOwn.y * 9. - uTime * .7)) * .7 + airNoise(vOwn.xy * 31. + uTime * .9) * .3;
            char_ = smoothstep(uHeat * .95, uHeat * .55, q);
            ember = (1. - smoothstep(0., .09, abs(q - uHeat * .68))) * uHeat;
            c = mix(c, c * .22, char_ * .85);
          }
          if(uSnare > .01){
            // Wound in thread: two sets of turns, pale over dark.
            float a = fract((vOwn.y + vOwn.x * .5) * 15.), b = fract((vOwn.y - vOwn.z * .7) * 11. + .3);
            float turns = max(step(a, .2), step(b, .17)) * step(airNoise(vOwn.yx * 5.), uSnare * 1.1);
            c = mix(c, vec3(.74, .67, .5), turns);
            c *= 1. - .5 * step(.2, a) * step(a, .34) * uSnare;
          }
          raw = mix(raw, c, max(uWet, uHeat));
          c *= lit;
          c = mix(c, raw * 1.15, uGlow);
          c += uSkyLow * wet * (.35 + lit * .5);
          c = mix(c, vec3(1.35, .3, .035), min(1., ember * 1.2) * .92) + vec3(.5, .16, .01) * ember * (.8 + .4 * sin(uTime * 17. + vOwn.y * 20.));
          if(uCharge > .01){
            // A crawling hair of light, redrawn a dozen times a second.
            float tick = floor(uTime * 13.);
            float z = airNoise(vec2(vOwn.x + vOwn.z, vOwn.y) * 9. + tick * 7.31);
            c = mix(c, vec3(.5, 1.15, .95), (1. - smoothstep(.0, .045, abs(z - .5))) * uCharge);
          }
          c += mix(uSkyLow, vec3(1.), .5) * smoothstep(.15, .85, edge) * uRim * smoothstep(5., 18., distance(vWorld, cameraPosition));
          // Where the light has gone cold the one we follow keeps their own colours, or they would be one dark thing on dark water.
          c = airy(wan(c, uThin < 0. ? .85 : max(uGlow, .35)));
          // A little warm bounce on the player's silhouette against dark machinery.
          if(uThin < 0.) c += (uVeilBodies * vec3(.26, .19, .11) + uWan * smoothstep(uWanAt.z, uWanAt.z - 4., distance(vWorld.xz, uWanAt.xy)) * vec3(.42, .27, .11)) * (1. - c) * smoothstep(.24, .90, edge);
          c = mix(c, uMark.rgb * (.4 + .5 * dot(lit, vec3(.33)) + .7 * edge * edge), uMark.a);
          // All or nothing: holds, then is gone.
          c = mix(c, vec3(1., .97, .88), smoothstep(.22, .55, uFlash * (1. - .75 * smoothstep(.4, 1., distance(vWorld, uFlashAt.xyz) / uFlashAt.w))) * ${calm ? '.45' : '1.'});
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    });
    m.userData.skin = this;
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
      if (this.fresh) dt = 9;
      this.fresh = false;
    }
    const s = 1 - Math.exp(-dt * 9);
    this.uniforms.uAmbient.value.lerp(this.a, s);
    this.uniforms.uKey.value.lerp(this.k, s);
    this.uniforms.uKeyDir.value.lerp(this.d, s).normalize();
    if (dt < 1) this.uniforms.uFlash.value *= Math.exp(-dt * 13);
  }
  flash(v = 1, at?: V3, far = 1e4) {
    if (at) this.uniforms.uFlashAt.value.set(at.x, at.y, at.z, far);
    this.uniforms.uFlash.value = Math.max(this.uniforms.uFlash.value, v);
  }
  matter(m: Matter) {
    this.uniforms.uWet.value = m.wet;
    this.uniforms.uHeat.value = m.heat >= 1 ? 1 : m.heat * 0.3;
    this.uniforms.uCharge.value = m.charge;
    this.uniforms.uSnare.value = m.snared;
  }
  mark(color: number, strength: number) {
    const c = new T.Color(color);
    this.uniforms.uMark.value.set(c.r, c.g, c.b, strength);
  }
  dispose() {
    this.materials.forEach((m) => m.dispose());
  }
}

/** Shared with the Lens's see-through pass (look/post.ts), which must put every vertex in exactly the same place. */
export const skinVertex = /* glsl */ `
  #include <skinning_pars_vertex>
  // Declared here, three numbers to a corner, so that loaded models (four) and parts built in code (three) share a program.
  attribute vec3 color;
  varying vec3 vCol; varying vec2 vUv; varying vec3 vWorld; varying vec3 vN; varying vec3 vOwn;
  void main(){
    // Skinned when the mesh is (a whole character fused into one draw call); nothing otherwise.
    vec3 transformed = position;
    vec3 objectNormal = normal;
    vOwn = position;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vCol = color;
    vUv = uv;
    vec4 w = modelMatrix * vec4(transformed, 1.);
    vWorld = w.xyz;
    vN = mat3(modelMatrix) * objectNormal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
