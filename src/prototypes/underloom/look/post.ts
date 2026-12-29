import * as T from 'three';
import type { Game } from '../game/types';
import { air, calm } from './air';
import { skinVertex, type Skin } from './materials';

const flat = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
/** Layer the Lens draws hidden things on. */
const GHOST = 7;

/** The Lens's copy of a marked thing: see `through`. */
export function ghostMaterial(uMark: T.IUniform) {
  return new T.ShaderMaterial({
    uniforms: { uMark, uLens: air.uLens },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthFunc: T.GreaterDepth,
    vertexShader: skinVertex,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vWorld; varying vec3 vCol; varying vec2 vUv; varying vec3 vOwn;
      uniform vec4 uMark; uniform float uLens;
      void main(){
        float edge = 1. - abs(dot(normalize(vN), normalize(cameraPosition - vWorld)));
        float weave = step(.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 6.));
        gl_FragColor = vec4(uMark.rgb, uMark.a * uLens * (.16 + .3 * edge + .12 * weave));
        #include <colorspace_fragment>
      }`,
  });
}

/**
 * Draws the scene at the game's internal resolution, adds a little bloom round lamps, thread and danger, then grades it
 * to the screen. Four small passes on top of the scene; the three for bloom are a quarter of the size.
 */
export function makePost(renderer: T.WebGLRenderer) {
  // Multisampling smooths the outlines of things and leaves the texels alone. Software renderers can't afford it.
  const gl = renderer.getContext();
  let card = String(gl.getParameter(gl.RENDERER));
  // Only where that name is a blank is the extension asked for: Firefox names the card without it, and complains if it is.
  const info = card === 'WebKit WebGL' ? gl.getExtension('WEBGL_debug_renderer_info') : null;
  if (info) card = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const soft = /swiftshader|llvmpipe|software/i.test(card);
  const samples = soft ? 0 : matchMedia('(pointer: coarse)').matches ? 2 : 4;
  // All depth tests, including the Lens, happen in the multisample buffer. Only the colour is ever read.
  const target = new T.WebGLRenderTarget(4, 4, { samples, type: T.HalfFloatType, resolveDepthBuffer: false });
  const small = [0, 1].map(() => new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false }));
  const pass = (fragmentShader: string, uniforms: Record<string, T.IUniform>) =>
    new T.ShaderMaterial({ uniforms, vertexShader: flat, fragmentShader, depthTest: false, depthWrite: false });

  const bright = pass(
    /* glsl */ `varying vec2 v; uniform sampler2D t; uniform vec2 px;
    vec3 keep(vec2 o){
      vec3 c = texture2D(t, v + o * px).rgb;
      float m = max(c.r, max(c.g, c.b));
      if(!(m < 1e4)) return vec3(0.); // one broken pixel must not become a cloud
      c = min(c, vec3(6.));
      return c * smoothstep(.86, 1.35, m);
    }
    void main(){ gl_FragColor = vec4((keep(vec2(-1, -1)) + keep(vec2(1, -1)) + keep(vec2(-1, 1)) + keep(vec2(1, 1))) * .25, 1.); }`,
    { t: { value: target.texture }, px: { value: new T.Vector2() } },
  );
  const blur = pass(
    /* glsl */ `varying vec2 v; uniform sampler2D t; uniform vec2 px;
    void main(){
      vec3 c = texture2D(t, v).rgb * .227;
      c += (texture2D(t, v + px * 1.385).rgb + texture2D(t, v - px * 1.385).rgb) * .316;
      c += (texture2D(t, v + px * 3.23).rgb + texture2D(t, v - px * 3.23).rgb) * .07;
      gl_FragColor = vec4(c, 1.);
    }`,
    { t: { value: small[0].texture }, px: { value: new T.Vector2() } },
  );
  const last = pass(
    /* glsl */ `
    varying vec2 v;
    uniform sampler2D t, bloom;
    uniform vec4 family[3];
    uniform vec3 dark;
    uniform vec4 under;
    uniform float hurt, frail, lens, wide, now, heat;
    vec3 out_(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
    float rough(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 m = v - .5, at = v;
      // Eyes under water: everything leans and swims in the water's own colour.
      if(under.a > .01) at += vec2(sin(v.y * 21. + now * 1.7), cos(v.x * 17. + now * 1.3)) * .0035 * under.a;
      // Over a kiln: small quick waves that climb, stronger away from the ground.
      if(heat > .01) at.x += (sin(v.y * 90. - now * 5.) + .6 * sin(v.y * 37. - now * 3.1 + v.x * 9.)) * .0015 * heat * smoothstep(.08, .5, v.y);
      vec3 c = texture2D(t, at).rgb;
      // Red is danger, and the water doesn't get it: mixed with green it would be pink.
      if(under.a > .01) c = mix(c, under.rgb * (.35 + 1.6 * lum(c)), under.a * .68 * (1. - .78 * smoothstep(.45, .85, (c.r - max(c.g, c.b)) / max(c.r, .02))));
      c += texture2D(bloom, v).rgb * .62;
      c = out_(c);
      // Lamps fill up towards white instead of running over.
      c = min(c, .78) + .22 * (1. - exp(-max(c - .78, 0.) * 4.5));
      // Grade: whatever is near the place's own hue is pulled right into it, so a hundred browns become one sepia.
      // Greens, blues and reds keep their distance, and the few strong colours that mean something keep everything.
      float l = lum(c), hi = max(c.r, max(c.g, c.b)), sat = (hi - min(c.r, min(c.g, c.b))) / max(hi, .001);
      // While the air turns from one place's into another's, each has its share. (One hue halfway between a red and a grey would take the red out of everything red, and a moment later give it back.)
      vec3 lean = c / max(l, .004) - 1., had = vec3(0.);
      for(int i = 0; i < 3; i++){
        if(family[i].w <= 0.) continue;
        vec3 own = family[i].xyz - 1. + 1e-4;
        float kin = dot(lean, own) / max(length(lean) * length(own), .0001);
        float pull = mix(.06, .72, smoothstep(.2, .92, kin)) * (1. - smoothstep(.55, .85, sat) * smoothstep(.3, .62, hi) * .8);
        had += family[i].w * mix(c, l * mix(vec3(1.), family[i].xyz, .78), pull);
      }
      c = had;
      // Blacks are lifted into the zone's own dark; a slight curve keeps the middle from going to porridge.
      c = c * c * (3. - 2. * c) * .3 + c * .7;
      c = dark + c * (1. - dark);
      float d = length(m * vec2(mix(1., wide, .35), 1.));
      c = mix(c, dark * 1.4 + c * .3, smoothstep(.44, .98, d) * .62);
      if(lens > .01) c *= 1. - lens * .5 * smoothstep(.36, .74, length(m * vec2(wide, 1.)) / .95);
      if(hurt + frail > .005){
        // Fray at the edges of sight, in threads running inward.
        float a = atan(m.y, m.x) * 38.;
        float fray = rough(vec2(floor(a), 1.)) * .16 + rough(vec2(floor(a * 2.7), 5.)) * .08;
        float in_ = smoothstep(.36 + fray, .8, d);
        c = mix(c, vec3(.3, .055, .04), in_ * hurt * .85);
        c = mix(c, dark * .5, in_ * frail * (.62 + .12 * sin(now * 3.4)));
        c = mix(c, vec3(l), frail * .22);
      }
      // Half a step of noise so long skies don't band on 8-bit screens. Too small to see.
      c += (rough(gl_FragCoord.xy) - .5) / 255.;
      gl_FragColor = vec4(c, 1.);
    }`,
    {
      t: { value: target.texture },
      bloom: { value: small[0].texture },
      family: { value: [new T.Vector4(1, 1, 1, 1), new T.Vector4(1, 1, 1, 0), new T.Vector4(1, 1, 1, 0)] },
      dark: { value: new T.Vector3() },
      hurt: { value: 0 },
      frail: { value: 0 },
      under: { value: new T.Vector4() },
      lens: air.uLens,
      wide: { value: 1.78 },
      now: air.uTime,
      heat: air.uKiln,
    },
  );
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), last);
  quad.frustumCulled = false;
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    scene = new T.Scene();
  scene.add(quad);
  const run = (m: T.ShaderMaterial, to: T.WebGLRenderTarget | null) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(scene, cam);
  };

  /** The marked thing again, only where something hides it: flat, faint, woven rather than solid. */
  // Reuse the handful in one view. A map keyed by Skin kept every past room's cast alive.
  const ghosts: T.ShaderMaterial[] = [];
  const ghostOf = (s: Skin) => {
    const i = swapped.length;
    const g = (ghosts[i] ??= ghostMaterial({ value: new T.Vector4() }));
    g.uniforms.uMark.value.copy(s.uniforms.uMark.value);
    return g;
  };
  const swapped: [T.Mesh, T.Material | T.Material[]][] = [];
  function through(game: Game) {
    game.scene.traverseVisible((o) => {
      if (!(o instanceof T.Mesh)) return;
      const skin = (o.material as T.Material).userData?.skin as Skin | undefined;
      if (!skin || skin.uniforms.uMark.value.w < 0.02) return;
      const ghost = ghostOf(skin);
      swapped.push([o, o.material]);
      o.material = ghost;
      o.layers.enable(GHOST);
    });
    if (!swapped.length) return;
    const mask = game.camera.layers.mask;
    game.camera.layers.set(GHOST);
    renderer.autoClear = false;
    renderer.render(game.scene, game.camera);
    renderer.autoClear = true;
    game.camera.layers.mask = mask;
    for (const [o, m] of swapped) {
      o.material = m;
      o.layers.disable(GHOST);
    }
    swapped.length = 0;
  }

  let hurt = 0,
    frail = 0,
    clock = 0,
    tuned: unknown = null,
    bound: unknown = null,
    deaf: (() => void) | null = null;
  const families = last.uniforms.family.value as T.Vector4[],
    /** What share each had when the air began to turn. The first is where it is going. */
    shares = [1, 0, 0],
    dark = last.uniforms.dark.value as T.Vector3,
    tint = new T.Color();
  /** Take the hue the place is known by from its fog, and its black from its shadow. */
  function tune(game: Game) {
    const p = game.world?.mood ?? game.area.palette,
      to = game.world?.to ?? p,
      k = p.grade ?? 1;
    tuned = p;
    if (to !== bound) {
      // It goes somewhere else from here: whoever has the least left makes room.
      const old = families.map((f) => f.clone()).sort((a, b) => b.w - a.w);
      if (old[2].w > 0) old[0].w += old[2].w;
      tint.setHex(to.fog).convertLinearToSRGB();
      const l = tint.r * 0.299 + tint.g * 0.587 + tint.b * 0.114,
        g = to.grade ?? 1;
      families[0].set(1 + (tint.r / l - 1) * g, 1 + (tint.g / l - 1) * g, 1 + (tint.b / l - 1) * g, 0);
      families[1].copy(old[0]);
      families[2].copy(old[1]);
      families.forEach((f, i) => (shares[i] = f.w));
      bound = to;
    }
    const way = game.world?.way ?? 1;
    families.forEach((f, i) => (f.w = i ? shares[i] * (1 - way) : way));
    tint.setHex(p.shadow).convertLinearToSRGB();
    dark.set(tint.r, tint.g, tint.b).multiplyScalar(0.42 * k);
  }

  return {
    /** Lines of vertical resolution to draw at. */
    size(w: number, h: number, lines: number, light = false) {
      air.uLight.value = light;
      const count = light ? 0 : samples;
      if (count !== target.samples) {
        target.dispose();
        target.samples = count;
      }
      if (light) lines = Math.min(480, lines);
      const k = Math.min(1, lines / h),
        tw = Math.max(2, Math.round(w * k)),
        th = Math.max(2, Math.round(h * k));
      target.setSize(tw, th);
      const sw = Math.max(1, tw >> 2),
        sh = Math.max(1, th >> 2);
      for (const s of small) s.setSize(sw, sh);
      bright.uniforms.px.value.set(1 / tw, 1 / th);
      last.uniforms.wide.value = w / Math.max(1, h);
      // Drawn smaller than the screen: hard texels if it's a whole multiple, otherwise let it soften.
      const whole = Math.abs(h / th - Math.round(h / th)) < 0.01;
      target.texture.magFilter = whole ? T.NearestFilter : T.LinearFilter;
    },
    /** Build the four passes before anything has been drawn: see world/warm.ts. */
    warm() {
      const was = renderer.getRenderTarget();
      for (const [m, to] of [[bright, small[0]], [blur, small[1]], [last, null]] as const) {
        quad.material = m;
        renderer.setRenderTarget(to);
        renderer.compile(scene, cam);
      }
      renderer.setRenderTarget(was);
    },
    render(game: Game) {
      deaf ??= game.bus.on('hit', (e) => {
        if (e.target === game.player && (e.result === 'hurt' || e.result === 'dead')) hurt = 1;
      });
      if (game.area && tuned !== (game.world?.mood ?? game.area.palette)) tune(game);
      const dt = Math.min(0.1, Math.max(0, game.time - clock));
      clock = game.time;
      hurt *= Math.exp(-dt * 3.2);
      const p = game.player,
        want = !p || p.hp > 2 ? 0 : p.hp > 1 ? 0.35 : 1;
      frail += (want - frail) * (1 - Math.exp(-dt * 3));

      renderer.setRenderTarget(target);
      renderer.render(game.scene, game.camera);
      if (air.uLens.value > 0.02) through(game);

      run(bright, small[0]);
      blur.uniforms.t.value = small[0].texture;
      blur.uniforms.px.value.set(1 / small[0].width, 0);
      run(blur, small[1]);
      blur.uniforms.t.value = small[1].texture;
      blur.uniforms.px.value.set(0, 1 / small[0].height);
      run(blur, small[0]);

      const pool = game.solids.zone('water', game.camera.position),
        under = last.uniforms.under.value as T.Vector4;
      if (pool) {
        tint.setHex(pool.color ?? 0x3f5f5c);
        under.set(tint.r, tint.g, tint.b, under.w);
      }
      under.w += ((pool ? 1 - (pool.clear ?? 0) : 0) - under.w) * (1 - Math.exp(-dt * 14));
      last.uniforms.hurt.value = hurt * (calm ? 0.5 : 1);
      last.uniforms.frail.value = frail;
      run(last, null);
    },
    /** 0..1 red edge after a blow. Blows on the hero set it by themselves. */
    hurt(v: number) {
      hurt = v;
    },
    dispose() {
      deaf?.();
      target.dispose();
      for (const s of small) s.dispose();
      for (const m of [bright, blur, last, ...ghosts]) m.dispose();
      quad.geometry.dispose();
    },
  };
}
export type Post = ReturnType<typeof makePost>;
