import * as THREE from 'three';
import { COMMON, depthMaterial, material, shared } from './glsl';
import { BAND, COARSE, bandOf, lerp, rng, type Mountain, type Rock } from './mountain';

/**
 * Subalpine firs. Up close a tree is ~170 bent bough cards cut from an atlas rendered in Blender
 * (tools/carve/boughs.py). Farther out it is a single lit card, baked from that same mesh on load.
 */
const KINDS = 4;
const NEAR = 46; // metres where the mesh hands over to the card
const HALF_W = 0.19; // half-width of a baked card, as a fraction of tree height

function treeGeometry(kind: number): THREE.BufferGeometry {
  const r = rng(300 + kind * 17);
  const pos: number[] = [];
  const nor: number[] = [];
  const tan: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const snowy = [0.14, 0.05, 0.10, 0.02][kind];
  const girth = [0.076, 0.058, 0.084, 0.066][kind];
  const bare = [0.09, 0.17, 0.07, 0.13][kind];
  const push = (p: number[], n: number[], t: number[], u: number, v: number, ao: number) => {
    pos.push(...p);
    nor.push(...n);
    tan.push(t[0], t[1], t[2], ao);
    uv.push(u, v);
    return pos.length / 3 - 1;
  };
  // Trunk, with a slight lean and wander.
  const wander = (y: number) => [Math.sin(y * 5 + kind) * 0.006 * y, Math.cos(y * 4 + kind * 2) * 0.006 * y];
  const rings = 9;
  for (let i = 0; i < rings; i++) {
    const y = (i / (rings - 1)) * 0.98;
    const [wx, wz] = wander(y);
    const rad = 0.0135 * (1 - y) + 0.0012;
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      push([wx + Math.cos(a) * rad, y, wz + Math.sin(a) * rad], [Math.cos(a), 0.1, Math.sin(a)], [0, 1, 0], -1, y, 0.55 + 0.45 * (1 - y / 0.5));
      if (i && k) {
        const b = pos.length / 3 - 1;
        idx.push(b, b - 1, b - 8, b, b - 8, b - 7);
      }
    }
  }
  let turn = r() * 6;
  const levels = 46;
  for (let l = 0; l < levels; l++) {
    const t = l / (levels - 1);
    const y0 = lerp(bare, 0.985, t ** 0.92);
    const up = (y0 - bare) / (1 - bare);
    // Widest a third of the way up; the skirt at the bottom is ragged and half dead.
    const reach = girth * Math.min(1, 0.55 + up * 2.2) * (1 - up) ** 0.55 * (0.80 + 0.34 * Math.sin(l * 0.93 + kind * 2.1) * Math.sin(l * 0.37 + kind)) + 0.014;
    const n = up < 0.12 ? 3 : 6;
    for (let b = 0; b < n; b++) {
      turn += 2.399 + (r() - 0.5) * 0.7;
      const len = reach * (0.62 + 0.62 * r() ** 0.7) * 1.18;
      const y = y0 + (r() - 0.5) * 0.018;
      // Boughs lift at the crown and hang under their snow lower down.
      const pitch = lerp(-0.78, 0.55, up ** 1.8) + (r() - 0.5) * 0.3;
      const droop = lerp(0.5, 0.12, up);
      const ca = Math.cos(turn);
      const sa = Math.sin(turn);
      const roll = r();
      const cell = roll < snowy * 0.55 ? 0 : roll < snowy ? 1 : roll < 0.5 + snowy * 0.5 ? 2 : 3;
      const cu = (cell % 2) * 0.5;
      const cv = 0.5 - (cell >> 1) * 0.5; // flipY: the top row sits at v 0.5..1
      const flip = r() < 0.5 ? -1 : 1;
      const wide = len * lerp(0.62, 0.9, up * up);
      const [wx, wz] = wander(y);
      let px = 0;
      let py = 0;
      const seg = 2;
      const row: number[][] = [];
      for (let i = 0; i <= seg; i++) {
        const q = i / seg;
        const a = pitch - droop * q;
        const cp = Math.cos(a);
        const sp = Math.sin(a);
        const T = [ca * cp, sp, sa * cp];
        const N = [-ca * sp, cp, -sa * sp];
        const B = [-sa, 0, ca];
        const ids: number[] = [];
        for (const e of [-1, 0, 1]) {
          const roof = e === 0 ? 0.02 * len : -0.1 * len * (0.4 + q);
          const p = [wx + ca * px + B[0] * e * wide * 0.5 + N[0] * roof, y + py + N[1] * roof, wz + sa * px + B[2] * e * wide * 0.5 + N[2] * roof];
          // Round the normals off so the tree lights as one soft volume.
          const soft = [N[0] * 0.75 + p[0] * 5 + B[0] * e * 0.3, N[1] * 0.75 + 0.12, N[2] * 0.75 + p[2] * 5 + B[2] * e * 0.3];
          const m = Math.hypot(soft[0], soft[1], soft[2]);
          ids.push(push(p, soft.map((v) => v / m), T, cu + 0.004 + q * 0.492, cv + 0.25 + e * flip * 0.155, 0.32 + 0.68 * Math.min(1, q * 1.15) * (0.72 + 0.28 * up)));
        }
        row.push(ids);
        px += (cp * len) / seg;
        py += (sp * len) / seg;
      }
      for (let i = 0; i < seg; i++)
        for (let e = 0; e < 2; e++) {
          const [a, b2, c, d] = [row[i][e], row[i][e + 1], row[i + 1][e], row[i + 1][e + 1]];
          idx.push(a, b2, d, a, d, c);
        }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aTan', new THREE.Float32BufferAttribute(tan, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

const BARK = /* glsl */ `
vec4 boughTexel(vec2 uv, vec3 P) {
  if (uv.x < 0.0) { float g = vnoise(vec2(P.y * 9.0, atan(P.x, P.z) * 4.0)); return vec4(mix(vec3(0.045, 0.032, 0.026), vec3(0.13, 0.10, 0.085), g), 1.0); }
  return texture(tBough, uv);
}
`;
const LEAF_LIGHT = /* glsl */ `
/** Snow on the boughs scatters light; needles let a little warm light through from behind. */
vec3 leafLight(vec3 albedo, vec3 N, vec3 V, float ao, float vis) {
  float snow = smoothstep(0.32, 0.62, albedo.b);
  albedo *= mix(0.60, 0.50, snow);
  float d = dot(N, uSun);
  float wrap = mix(sat((d + 0.35) / 1.35), sat((d + 0.18) / 1.18), snow);
  float back = pow(sat(dot(-V, uSun)), 4.0) * (1.0 - 0.6 * snow);
  vec3 sun = uSunCol * vis * (wrap * mix(0.35 + 0.65 * ao, 1.0, snow * 0.5) + back * 0.9 * ao);
  vec3 rim = uSunCol * vis * pow(1.0 - sat(abs(dot(N, V))), 3.0) * sat(dot(-V, uSun) * 0.6 + 0.5) * 0.10 * ao;
  return albedo * (sun * mix(1.25, 0.92, snow) + ambient(N) * ao * mix(1.0, 0.85, snow)) + rim * (0.25 + snow);
}
`;

export interface Forest {
  update(eye: THREE.Vector3, forward: THREE.Vector3, s: number, shadowCentre: THREE.Vector3): void;
  dispose(): void;
}

export async function createForest(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  shadowScene: THREE.Scene,
  mountain: Mountain,
  urls: { bough: string; normal: string },
): Promise<Forest> {
  const loader = new THREE.TextureLoader();
  const [bough, normal] = await Promise.all([loader.loadAsync(urls.bough), loader.loadAsync(urls.normal)]);
  bough.colorSpace = THREE.SRGBColorSpace;
  for (const t of [bough, normal]) {
    t.anisotropy = 4;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
  }
  const maps = { tBough: { value: bough }, tBoughN: { value: normal } };
  const geos = Array.from({ length: KINDS }, (_, k) => treeGeometry(k));

  // ---------- bake the far cards ----------
  const CW = 384;
  const CH = 1024;
  const baked = [0, 1].map(
    () =>
      new THREE.WebGLRenderTarget(CW * KINDS, CH, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        magFilter: THREE.LinearFilter,
        anisotropy: 4,
      }),
  );
  {
    const cam = new THREE.OrthographicCamera(-HALF_W, HALF_W, 1.01, -0.01, 0.1, 4);
    cam.position.set(0, 0, 2);
    const bakeScene = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      side: THREE.DoubleSide,
      uniforms: { ...shared, ...maps, uPass: { value: 0 } },
      vertexShader: `${COMMON}
        in vec4 aTan; out vec3 vP, vN; out vec4 vT; out vec2 vUv;
        void main() { vP = position; vN = normal; vT = aTan; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `layout(location = 0) out highp vec4 outColor;
        ${COMMON} uniform sampler2D tBough, tBoughN; uniform float uPass;
        in vec3 vP, vN; in vec4 vT; in vec2 vUv; ${BARK}
        void main() {
          vec4 c = boughTexel(vUv, vP); if (c.a < 0.42) discard;
          vec3 N = normalize(vN);
          if (vUv.x >= 0.0) { vec3 T = normalize(vT.xyz - N * dot(N, vT.xyz)); vec3 m = texture(tBoughN, vUv).xyz * 2.0 - 1.0; N = normalize(T * m.x + cross(N, T) * m.y + N * m.z); }
          if (N.z < -0.2) N.z = -N.z * 0.4;
          outColor = uPass < 0.5 ? vec4(sqrt(c.rgb), 1.0) : vec4(normalize(N) * 0.5 + 0.5, vT.w);
        }`,
    });
    const mesh = new THREE.Mesh(geos[0], mat);
    bakeScene.add(mesh);
    const clear = renderer.getClearColor(new THREE.Color());
    const alpha = renderer.getClearAlpha();
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    baked.forEach((rt, pass) => {
      renderer.setRenderTarget(rt);
      renderer.setClearColor(pass ? 0x8080c0 : 0x22301c, 0);
      renderer.clear();
      mat.uniforms.uPass.value = pass;
      for (let k = 0; k < KINDS; k++) {
        mesh.geometry = geos[k];
        rt.viewport.set(k * CW, 0, CW, CH);
        renderer.setRenderTarget(rt);
        renderer.render(bakeScene, cam);
      }
      rt.viewport.set(0, 0, CW * KINDS, CH);
    });
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, alpha);
    renderer.autoClear = auto;
    mat.dispose();
  }

  // ---------- near trees ----------
  const MAX_NEAR = 90;
  const nearVertex = (extra: string) => `
    in vec4 aTan; in vec4 iPos; in vec4 iMisc;
    out vec3 vP, vN, vL; out vec4 vT; out vec2 vUv; out float vUp;
    void main() {
      float c = cos(iMisc.x), s = sin(iMisc.x);
      mat3 R = mat3(c, 0, -s, 0, 1, 0, s, 0, c);
      vec3 p = R * position * iPos.w;
      float sway = sin(uTime * 1.3 + iMisc.x * 7.0 + p.y * 0.4) * 0.010 + sin(uTime * 2.9 + position.x * 40.0) * 0.004;
      p.x += sway * p.y * position.y;
      vL = position; vP = p + iPos.xyz; vN = R * normal; vT = vec4(R * aTan.xyz, aTan.w); vUv = uv; vUp = p.y;
      ${extra}
    }`;
  const nearMat = material({
    side: THREE.DoubleSide,
    uniforms: maps,
    vertex: nearVertex('gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);'),
    fragment: `uniform sampler2D tBough, tBoughN; in vec3 vP, vN, vL; in vec4 vT; in vec2 vUv; in float vUp; ${BARK}${LEAF_LIGHT}
      void main() {
        vec4 c = boughTexel(vUv, vL); if (c.a < 0.42) discard;
        float d = distance(vP, uEye);
        if (d > ${NEAR}.0 - 6.0 + 6.0 * hash(floor(gl_FragCoord.xy))) discard;
        // Boughs brushing the lens dissolve instead of filling the screen.
        if (d < 2.6 && hash(floor(gl_FragCoord.xy) + 3.0) > smoothstep(0.7, 2.6, d)) discard;
        vec3 V = normalize(uEye - vP), N = normalize(vN);
        if (vUv.x >= 0.0) { vec3 T = normalize(vT.xyz - N * dot(N, vT.xyz)); vec3 m = texture(tBoughN, vUv).xyz * 2.0 - 1.0; N = normalize(T * m.x + cross(N, T) * m.y + N * m.z); }
        else c.rgb = mix(c.rgb, vec3(0.8, 0.84, 0.9), smoothstep(0.55, 0.75, vnoise(vL.xy * vec2(60.0, 26.0)) * sat(0.4 - N.x * uSun.x)));
        // Snow banked against the foot of the trunk.
        if (vUv.x < 0.0) c.rgb = mix(vec3(0.82, 0.86, 0.92), c.rgb, smoothstep(0.22, 0.30, vUp + 0.10 * vnoise(vP.xz * 9.0)));
        vec4 g = groundLight(vec2(vP.x, -vP.z));
        float vis = ridgeShadow(g, vUp, 1.0) * farShadow(vP + N * 0.12, 0.0016, 1.5);
        outColor = vec4(leafLight(c.rgb, N, V, vT.w, vis), 1.0);
      }`,
  });
  const near = geos.map((g) => {
    const ig = new THREE.InstancedBufferGeometry();
    ig.index = g.index;
    for (const [k, a] of Object.entries(g.attributes)) ig.setAttribute(k, a);
    ig.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(MAX_NEAR * 4), 4).setUsage(THREE.DynamicDrawUsage));
    ig.setAttribute('iMisc', new THREE.InstancedBufferAttribute(new Float32Array(MAX_NEAR * 4), 4).setUsage(THREE.DynamicDrawUsage));
    ig.instanceCount = 0;
    const m = new THREE.Mesh(ig, nearMat);
    m.frustumCulled = false;
    scene.add(m);
    return ig;
  });

  // ---------- far cards ----------
  const MAX_FAR = 2600;
  const quad = () => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(MAX_FAR * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('iMisc', new THREE.InstancedBufferAttribute(new Float32Array(MAX_FAR * 4), 4).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    return g;
  };
  const cards = { tCard: { value: baked[0].texture }, tCardN: { value: baked[1].texture } };
  const cardVertex = (facing: string) => `
    in vec4 iPos; in vec4 iMisc; out vec2 vUv; out vec3 vP, vRight, vFace; out float vUp;
    void main() {
      vec3 to = ${facing}; vFace = normalize(vec3(to.x, 0.0, to.z)); vRight = vec3(vFace.z, 0.0, -vFace.x);
      float m = iMisc.z;
      vec3 p = iPos.xyz + vRight * position.x * ${HALF_W} * iPos.w + vec3(0, (position.y * 1.02 - 0.01) * iPos.w, 0);
      vUv = vec2((iMisc.y + 0.5 + position.x * 0.5 * m) / ${KINDS}.0, position.y);
      vRight *= m; vP = p; vUp = p.y - iPos.y;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`;
  const farGeo = quad();
  const farMat = material({
    uniforms: cards,
    side: THREE.DoubleSide,
    vertex: cardVertex('uEye - iPos.xyz'),
    fragment: `uniform sampler2D tCard, tCardN; in vec2 vUv; in vec3 vP, vRight, vFace; in float vUp; ${LEAF_LIGHT}
      void main() {
        vec4 c = texture(tCard, vUv); float d = distance(vP, uEye);
        float lod = max(0.0, log2(max(length(dFdx(vUv * vec2(${CW * KINDS}.0, ${CH}.0))), length(dFdy(vUv * vec2(${CW * KINDS}.0, ${CH}.0))))));
        // Keep the outline ragged as the card shrinks and its fine gaps blur away.
        float torn = (vnoise(vUv * vec2(230.0, 74.0) + vP.xz * 0.05) - 0.45) * min(0.25 + lod * 0.34, 0.95) * smoothstep(0.10, 0.3, vUv.y);
        if (c.a * (1.0 + lod * 0.28) - torn < 0.42) discard;
        if (d < ${NEAR}.0 - 6.0 + 6.0 * hash(floor(gl_FragCoord.xy))) discard;
        c.rgb /= max(c.a, 0.3); c.rgb *= c.rgb;
        vec4 n = texture(tCardN, vUv); vec3 m = normalize(n.xyz * 2.0 - 1.0);
        vec3 N = normalize(vRight * m.x + vec3(0, m.y, 0) + vFace * m.z), V = normalize(uEye - vP);
        vec4 g = groundLight(vec2(vP.x, -vP.z));
        float range = farRange(vP);
        float vis = ridgeShadow(g, vUp, range);
        if (range > 0.0) vis *= mix(1.0, farShadow(vP + uSun * 1.1, 0.0016, 1.5), range);
        outColor = vec4(leafLight(c.rgb, N, V, mix(0.5, 1.0, n.a), vis), 1.0);
      }`,
  });
  const far = new THREE.Mesh(farGeo, farMat);
  far.frustumCulled = false;
  scene.add(far);

  // Shadows: every tree is a card turned to face the sun.
  const castGeo = quad();
  const castMat = depthMaterial(cardVertex('uSun'), cards, 'uniform sampler2D tCard; in vec2 vUv; void main() { if (texture(tCard, vUv).a < 0.4) discard; outColor = vec4(1.0); }');
  const cast = new THREE.Mesh(castGeo, castMat);
  cast.frustumCulled = false;
  shadowScene.add(cast);

  const rocks = createRocks(scene, shadowScene, mountain.rocks);

  const put = (g: THREE.InstancedBufferGeometry, n: number, i: number) => {
    const t = mountain.trees[i];
    (g.attributes.iPos as THREE.BufferAttribute).setXYZW(n, t.x, t.y, -t.s, t.h);
    (g.attributes.iMisc as THREE.BufferAttribute).setXYZW(n, t.turn, t.kind, t.turn > Math.PI ? 1 : -1, 0);
  };
  const flush = (g: THREE.InstancedBufferGeometry, n: number) => {
    g.instanceCount = n;
    for (const k of ['iPos', 'iMisc']) {
      const a = g.attributes[k] as THREE.BufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = n > 0;
    }
  };
  return {
    update(eye, forward, _s, sc) {
      const counts = new Array(KINDS).fill(0);
      let nf = 0;
      let nc = 0;
      const es = -eye.z;
      const from = bandOf(es - 520);
      const to = Math.min(mountain.bands.length - 1, bandOf(es + 520));
      for (let b = from; b <= to; b++) {
        for (const i of mountain.bands[b]) {
          const t = mountain.trees[i];
          const dx = t.x - eye.x;
          const dz = -t.s - eye.z;
          const d2 = dx * dx + dz * dz;
          if (Math.abs(t.x - sc.x) < 110 && Math.abs(t.s + sc.z) < 110 && nc < MAX_FAR) put(castGeo, nc++, i);
          if (dx * forward.x + dz * forward.z < -8) continue;
          if (d2 < NEAR * NEAR && counts[t.kind] < MAX_NEAR) put(near[t.kind], counts[t.kind]++, i);
          if (d2 > (NEAR - 7) * (NEAR - 7) && nf < MAX_FAR) put(farGeo, nf++, i);
        }
      }
      near.forEach((g, k) => flush(g, counts[k]));
      flush(farGeo, nf);
      flush(castGeo, nc);
    },
    dispose() {
      for (const g of [...geos, ...near, farGeo, castGeo]) g.dispose();
      for (const m of [nearMat, farMat, castMat]) m.dispose();
      for (const t of [bough, normal, ...baked]) t.dispose();
      rocks();
    },
  };
}

function createRocks(scene: THREE.Scene, shadowScene: THREE.Scene, rocks: Rock[]) {
  const g = new THREE.IcosahedronGeometry(1, 5);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const r = rng(9);
  const cuts = Array.from({ length: 13 }, () => ({ n: new THREE.Vector3(r() - 0.5, (r() - 0.45) * 0.8, r() - 0.5).normalize(), d: 0.52 + r() * 0.3 }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    for (const c of cuts) {
      const over = v.dot(c.n) - c.d;
      if (over > 0) v.addScaledVector(c.n, -over * 0.94);
    }
    p.setXYZ(i, v.x * 1.15, v.y * 0.86, v.z);
  }
  g.computeVertexNormals();
  const ig = new THREE.InstancedBufferGeometry();
  for (const [k, a] of Object.entries(g.attributes)) ig.setAttribute(k, a);
  const inst = new Float32Array(rocks.length * 4);
  const misc = new Float32Array(rocks.length * 4);
  rocks.forEach((k, i) => {
    inst.set([k.x, k.y, -k.s, k.r], i * 4);
    misc.set([k.turn, i, 0, 0], i * 4);
  });
  ig.setAttribute('iPos', new THREE.InstancedBufferAttribute(inst, 4));
  ig.setAttribute('iMisc', new THREE.InstancedBufferAttribute(misc, 4));
  const vertex = `in vec4 iPos; in vec4 iMisc; out vec3 vP, vN, vL;
    void main() { float c = cos(iMisc.x), s = sin(iMisc.x); mat3 R = mat3(c, 0, -s, 0, 1, 0, s, 0, c);
      vL = position; vN = R * normal; vP = R * position * iPos.w + iPos.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;
  const mat = material({
    vertex,
    fragment: `in vec3 vP, vN, vL;
      void main() {
        vec3 N = normalize(vN), V = normalize(uEye - vP);
        float n = fbm(vL.xz * 5.0 + vL.y * 7.0);
        N = normalize(N + (vec3(vnoise(vP.yz * 7.0), 0.5, vnoise(vP.xy * 7.0)) - 0.5) * 0.7);
        vec3 col = mix(vec3(0.075, 0.07, 0.075), vec3(0.23, 0.205, 0.19), n);
        float snow = smoothstep(0.45, 0.62, N.y + (n - 0.5) * 0.45);
        col = mix(col, vec3(0.88, 0.91, 0.96), snow);
        float vis = ridgeShadow(groundLight(vec2(vP.x, -vP.z)), 0.6, 1.0) * farShadow(vP + N * 0.1, 0.0016, 1.5) * nearShadow(vP + N * 0.02, 0.002);
        outColor = vec4(col * (uSunCol * vis * sat(dot(N, uSun)) + ambient(N) * 0.9), 1.0);
      }`,
  });
  const dm = depthMaterial(vertex.replace('out vec3 vP, vN, vL;', 'vec3 vP, vN, vL;'));
  const m = new THREE.Mesh(ig, mat);
  const c = new THREE.Mesh(ig, dm);
  m.frustumCulled = c.frustumCulled = false;
  scene.add(m);
  shadowScene.add(c);
  return () => {
    g.dispose();
    ig.dispose();
    mat.dispose();
    dm.dispose();
  };
}

export { BAND, COARSE };
