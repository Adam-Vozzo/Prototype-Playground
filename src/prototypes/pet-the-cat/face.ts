/** Eyes, whiskers, tongue and teeth: everything on the face that isn't fur. */
import {
  BufferAttribute, BufferGeometry, Color, ConeGeometry, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, Quaternion, RawShaderMaterial, SphereGeometry, Vector3, Vector4,
} from 'three';
import type { Breed } from './breeds';
import type { CatData } from './data';
import type { Uniforms } from './fur';
import { FUR_LIGHT, LIGHT, WINDOW } from './glsl';
import type { Rig } from './rig';
import type { Skin } from './skin';

const HEAD = /* glsl */ `
  precision highp float; precision highp int; precision highp sampler2DShadow;
`;

const EYE_VERT = HEAD + /* glsl */ `
  uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
  in vec3 position; in vec3 normal;
  out vec3 vL, vNL, vWorld, vN;
  void main() {
    vL = position; vNL = normal;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz; vN = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const EYE_FRAG = HEAD + /* glsl */ `
  in vec3 vL, vNL, vWorld, vN;
  uniform mat4 modelMatrix;
  uniform vec3 cameraPosition, uOuter, uInner;
  uniform vec4 uEye;     // pupil openness, lid height, wetness, seed
  out vec4 o;
  ${LIGHT}
  float h1(float x) { return fract(sin(x * 127.1 + uEye.w) * 43758.5453); }
  float n1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld);
    mat3 m = mat3(modelMatrix);
    vec3 vl = normalize(transpose(m) * v), nl = normalize(vNL);
    // look through the cornea onto the iris behind it
    vec3 r = refract(-vl, nl, 1.0 / 1.34);
    float t = (0.52 - vL.z) / min(r.z, -0.05);
    vec2 q = (vL.xy + r.xy * t) / 0.99;
    float rad = length(q), ang = atan(q.y, q.x);
    float open = uEye.x;
    float hp = mix(0.66, 0.74, open), wp = mix(0.045, 0.70, open);
    float yy = clamp(abs(q.y) / hp, 0.0, 1.0);
    float edge = wp * pow(1.0 - yy * yy, mix(1.15, 0.5, open));
    float pd = abs(q.x) - edge;
    if (abs(q.y) > hp) pd = max(pd, abs(q.y) - hp);
    float aa = fwidth(pd) + 0.012;
    float pupil = smoothstep(aa, -aa, pd);
    float toPupil = clamp(pd / 0.55, 0.0, 1.0);
    float fib = n1(ang * 21.0 + rad * 2.0) * 0.6 + n1(ang * 53.0 - rad * 5.0) * 0.4;
    float fib2 = n1(ang * 9.0 + rad * 7.0);
    vec3 iris = mix(uInner, uOuter, smoothstep(0.05, 0.95, toPupil + (fib2 - 0.5) * 0.35));
    iris *= 0.62 + 0.75 * fib;
    iris *= mix(0.55, 1.0, smoothstep(0.0, 0.12, pd));
    iris *= 1.0 - 0.85 * smoothstep(0.86, 1.03, rad);
    vec3 col = mix(iris, vec3(0.004), pupil);
    vec3 sclera = vec3(0.20, 0.13, 0.10);
    col = mix(col, sclera * 0.35, smoothstep(1.0, 1.10, rad));
    // the iris is a bowl: the side away from the light catches it
    vec3 sl = transpose(m) * SUN, wl = transpose(m) * normalize(WIN - vWorld);
    float sun = windowSun(vWorld);
    if (sun > 0.0) sun *= catShadow(vWorld + n * 0.6, 0.004);
    float bowl = 0.75 + 0.55 * dot(-q, wl.xy);
    vec3 amb = roomLight(n, vWorld);
    float lid = 1.0 - 0.58 * smoothstep(uEye.y - 0.62, uEye.y + 0.02, vL.y + 0.10 * abs(vL.x));
    lid *= 1.0 - 0.35 * smoothstep(-0.45, -0.85, vL.y);
    col *= (amb * 1.9 * bowl + SUN_COL * sun * clamp(sl.z, 0.0, 1.0) * (0.6 + 0.8 * dot(-q, sl.xy))) * lid;
    // cornea: the window, reflected for real, plus the rest of the room
    vec3 rf = reflect(-v, n);
    float fr = 0.025 + 0.975 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
    vec3 env = vec3(5.0, 4.8, 4.5) * smoothstep(0.965, 0.985, dot(rf, normalize(vec3(0.42, 0.72, 0.55)))) + mix(vec3(0.10, 0.07, 0.05), vec3(0.42, 0.42, 0.42), smoothstep(-0.3, 0.8, rf.y)) * 0.8;
    if (rf.x < -0.02) {
      vec3 hit = vWorld + rf * ((${WINDOW.x.toFixed(1)} - vWorld.x) / rf.x);
      float wz = band(hit.z, ${WINDOW.z0.toFixed(1)}, ${WINDOW.z1.toFixed(1)}, 6.0), wy = band(hit.y, ${WINDOW.y0.toFixed(1)}, ${WINDOW.y1.toFixed(1)}, 6.0);
      float w3 = ${((WINDOW.z1 - WINDOW.z0) / WINDOW.cols).toFixed(3)}, h2 = ${((WINDOW.y1 - WINDOW.y0) / WINDOW.rows).toFixed(3)};
      float bz = abs(mod(hit.z - (${WINDOW.z0.toFixed(1)}) + w3 * 0.5, w3) - w3 * 0.5), by = abs(mod(hit.y - (${WINDOW.y0.toFixed(1)}) + h2 * 0.5, h2) - h2 * 0.5);
      env += vec3(17.0, 18.0, 19.5) * wz * wy * smoothstep(1.0, 6.0, bz) * smoothstep(1.0, 6.0, by);
    }
    col += env * fr * mix(0.45, 1.0, lid);
    col += SUN_COL * sun * pow(max(dot(rf, SUN), 0.0), 900.0) * 6.0;
    o = vec4(grade(col), 1.0);
  }`;

const WHISKER_VERT = HEAD + /* glsl */ `
  uniform mat4 modelMatrix, viewMatrix, projectionMatrix, uHeadMat;
  uniform highp sampler2D uPos;
  uniform vec3 cameraPosition; uniform vec4 uSway; uniform float uPixel, uTime;
  in vec3 position; in vec4 iDir; in vec4 iRnd;
  out float vS, vA; out vec3 vWorld, vT;
  void main() {
    int i = int(iRnd.x + 0.5);
    vec3 root = texelFetch(uPos, ivec2(i & 127, i >> 7), 0).xyz;
    float s = position.y;
    mat3 H = mat3(uHeadMat);
    vec3 d = normalize(iDir.xyz), side0 = vec3(sign(iDir.x), 0.0, 0.0);
    float L = iDir.w;
    d = normalize(d + vec3(0.0, uSway.y * 0.5, uSway.x) * (0.6 + 0.4 * iRnd.y));
    vec3 bend = vec3(0.0, -0.20 - 0.18 * iRnd.y + uSway.z, -0.18 + uSway.x * 0.4);
    vec3 p = root + H * (d * L * s + bend * L * s * s * 0.8);
    vec3 t = H * normalize(d + bend * 1.6 * s);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vec3 v = cameraPosition - w.xyz; float dist = length(v); v /= dist;
    vec3 wt = normalize(mat3(modelMatrix) * t);
    float width = 0.034 * (1.0 - 0.9 * s), px = width / (dist * uPixel);
    w.xyz += normalize(cross(wt, v)) * position.x * 0.5 * max(width, 1.0 * dist * uPixel);
    vA = clamp(px, 0.25, 1.0); vS = s; vWorld = w.xyz; vT = wt;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const WHISKER_FRAG = HEAD + /* glsl */ `
  in float vS, vA; in vec3 vWorld, vT;
  uniform vec3 cameraPosition, uColor;
  out vec4 o;
  ${LIGHT}
  void main() {
    vec3 v = normalize(cameraPosition - vWorld), t = normalize(vT);
    float tl = dot(t, SUN), tv = dot(t, v);
    float c = sqrt(max(0.0, 1.0 - tl * tl)) * sqrt(max(0.0, 1.0 - tv * tv)) - tl * tv;
    float sun = windowSun(vWorld);
    if (sun > 0.0) sun *= catShadow(vWorld, 0.003);
    vec3 col = uColor * (roomLight(v, vWorld) * 0.9 + SUN_COL * sun * 0.55) + SUN_COL * sun * pow(max(c, 0.0), 40.0) * 0.6;
    o = vec4(grade(col), vA * (1.0 - 0.7 * vS));
  }`;

const FLESH_FRAG = HEAD + /* glsl */ `
  in vec3 vL, vNL, vWorld, vN;
  uniform vec3 cameraPosition, uColor; uniform float uWet;
  out vec4 o;
  ${LIGHT}
  ${FUR_LIGHT}
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vWorld);
    vec3 c = uColor * (0.9 + 0.1 * sin(vL.x * 40.0) * sin(vL.z * 34.0));
    o = vec4(grade(skinLight(vWorld, n, v, c, uWet, 0.5, 0.0)), 1.0);
  }`;

export class Face {
  readonly group = new Group();
  /** Pupil openness 0 slit … 1 round. */
  pupil = 0.35;
  /** What the eyes are fixed on, in cat space. Each eye turns to meet it. */
  readonly look = new Vector3(0, 28, 80);
  readonly sway = new Vector4();
  private eyes: { mesh: Mesh<SphereGeometry, RawShaderMaterial>; at: Vector3; rest: Matrix4 }[];
  private whiskers: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  private mouth: { mesh: Mesh<BufferGeometry, RawShaderMaterial>; bone: number; rest: Matrix4 }[] = [];
  private flesh: RawShaderMaterial[] = [];

  constructor(data: CatData, private rig: Rig, private skin: Skin, shared: Uniforms) {
    const R = data.eye.r;
    const ball = new SphereGeometry(1, 40, 28);
    const p = ball.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i);
      const bulge = 1 + 0.045 * Math.max(0, (z - 0.35) / 0.65) ** 1.5; // cornea
      p.setXYZ(i, p.getX(i) * bulge, p.getY(i) * bulge, z * bulge);
    }
    ball.computeVertexNormals();
    this.eyes = data.eye.frames.map((f, k) => {
      const w = new Vector3(...(f[2] as [number, number, number]));
      const up = new Vector3(0, 1, 0).addScaledVector(w, -w.y).normalize();
      const rt = new Vector3().crossVectors(up, w);
      const mesh = new Mesh(ball, new RawShaderMaterial({
        glslVersion: GLSL3, vertexShader: EYE_VERT, fragmentShader: EYE_FRAG,
        uniforms: { ...shared, uOuter: { value: new Vector3() }, uInner: { value: new Vector3() }, uEye: { value: new Vector4(0.3, 0.75, 1, k * 3.1) } },
      }));
      mesh.renderOrder = 9;
      this.group.add(mesh);
      const c = data.bones.find((b) => b.name === (k ? 'eyeR' : 'eyeL'))!.at;
      return { mesh, at: new Vector3(...c), rest: new Matrix4().makeBasis(rt, up, w).scale(new Vector3(R, R, R)) };
    });

    // ---- whiskers: four rows on each pad, a few over each eye
    const [hx, hy, hz] = data.head;
    const roots: number[][] = [];
    let seed = 99;
    const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (const s of [1, -1]) {
      for (let row = 0; row < 4; row++)
        for (let k = 0; k < 4 - (row === 3 ? 1 : 0); k++) {
          const y = -1.32 - row * 0.24, z = 1.9 - k * 0.34 - row * 0.04, x = 0.95 + k * 0.17;
          const len = (4.3 + k * 1.15 + (row === 1 || row === 2 ? 1.0 : 0)) * (0.85 + 0.3 * r());
          roots.push([s * x, y, z, s * 1, 0.20 - row * 0.17 + (r() - 0.5) * 0.12, 0.34 - k * 0.24 + (r() - 0.5) * 0.12, len]);
        }
      for (let k = 0; k < 4; k++) roots.push([s * (1.15 + k * 0.28), 1.35 + 0.05 * k, 0.35, s * (0.35 + 0.28 * k), 1, 0.35, 3.6 + r() * 1.6]);
      for (let k = 0; k < 2; k++) roots.push([s * 3.0, -1.0 - k * 0.5, -0.8, s, 0.1 - 0.3 * k, -0.35, 2.6 + r()]);
    }
    const dir = new Float32Array(roots.length * 4), rnd = new Float32Array(roots.length * 4);
    roots.forEach(([x, y, z, dx, dy, dz, len], i) => {
      dir.set([dx, dy, dz, len], i * 4);
      let best = 1e9, at = 0;
      for (let v = 0; v < data.count; v++) {
        const P = data.position;
        const d = (P[v * 3] - hx - x) ** 2 + (P[v * 3 + 1] - hy - y) ** 2 + (P[v * 3 + 2] - hz - z) ** 2;
        if (d < best && data.kind[v * 4] < 60) { best = d; at = v; }
      }
      rnd.set([at, r(), r(), r()], i * 4);
    });
    const g = new InstancedBufferGeometry(), seg = 9, v: number[] = [], idx: number[] = [];
    for (let i = 0; i <= seg; i++) {
      v.push(-1, i / seg, 0, 1, i / seg, 0);
      if (i < seg) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
    g.setIndex(idx);
    g.setAttribute('iDir', new InstancedBufferAttribute(dir, 4));
    g.setAttribute('iRnd', new InstancedBufferAttribute(rnd, 4));
    g.instanceCount = roots.length;
    this.whiskers = new Mesh(g, new RawShaderMaterial({
      glslVersion: GLSL3, vertexShader: WHISKER_VERT, fragmentShader: WHISKER_FRAG, side: 2, transparent: true, depthWrite: false,
      uniforms: { ...shared, uPos: { value: skin.posTex }, uHeadMat: { value: new Matrix4() }, uSway: { value: this.sway }, uColor: { value: new Vector3(1, 1, 1) } },
    }));
    this.whiskers.frustumCulled = false;
    this.whiskers.renderOrder = 20;
    this.group.add(this.whiskers);

    // ---- tongue and canines, only seen when the mouth opens
    const flesh = (hex: string, wet: number) => {
      const c = new Color(hex);
      const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: EYE_VERT, fragmentShader: FLESH_FRAG, uniforms: { ...shared, uSheen: { value: new Vector4(1, 20, 0.3, 0) }, uColor: { value: new Vector3(c.r, c.g, c.b) }, uWet: { value: wet } } });
      this.flesh.push(m);
      return m;
    };
    const put = (geo: BufferGeometry, mat: RawShaderMaterial, bone: string, x: number, y: number, z: number, m: Matrix4) => {
      const mesh = new Mesh(geo, mat);
      this.group.add(mesh);
      this.mouth.push({ mesh, bone: rig.id[bone], rest: m.clone().setPosition(hx + x, hy + y, hz + z) });
    };
    put(new SphereGeometry(1, 20, 14), flesh('#d5767a', 0.5), 'jaw', 0, -2.75, 0.25, new Matrix4().makeRotationX(0.26).scale(new Vector3(0.62, 0.17, 1.35)));
    const ivory = flesh('#efe6d2', 0.8);
    for (const s of [1, -1]) {
      put(new ConeGeometry(0.075, 0.62, 10), ivory, 'head', s * 0.5, -2.45, 1.72, new Matrix4().makeRotationX(Math.PI));
      put(new ConeGeometry(0.06, 0.45, 10), ivory, 'jaw', s * 0.4, -2.72, 1.55, new Matrix4());
    }
    for (const m of this.mouth) m.mesh.frustumCulled = false;
  }

  breed(b: Breed) {
    const set = (v: Vector3, hex: string) => { const c = new Color(hex); v.set(c.r, c.g, c.b); };
    for (const e of this.eyes) {
      set(e.mesh.material.uniforms.uOuter.value, b.iris[0]);
      set(e.mesh.material.uniforms.uInner.value, b.iris[1]);
    }
    set(this.whiskers.material.uniforms.uColor.value, b.whisker);
  }

  update(place: Matrix4, blinkL: number, blinkR: number, mouthOpen: number) {
    const { rig } = this;
    const H = boneMatrix(rig, rig.id.head);
    // the face grows with the head: scale about the head joint
    const s = this.skin.headScale, h = rig.id.head * 3;
    const pivot = new Vector3(rig.J[h], rig.J[h + 1], rig.J[h + 2]);
    const grow = new Matrix4().makeScale(s, s, s).setPosition(pivot.clone().multiplyScalar(1 - s));
    const HS = H.clone().multiply(grow);
    (this.whiskers.material.uniforms.uHeadMat.value as Matrix4).copy(H);
    this.whiskers.matrixAutoUpdate = false;
    this.whiskers.matrix.copy(place);
    this.whiskers.matrixWorldNeedsUpdate = true;
    const back = HS.clone().invert();
    const want = new Vector3(), axis = new Vector3(), q = new Quaternion();
    this.eyes.forEach((e, k) => {
      const m = e.mesh;
      m.matrixAutoUpdate = false;
      want.copy(this.look).applyMatrix4(back);
      want.x += e.at.x * 0.9; // a gaze this close would look cross-eyed if it truly converged
      want.sub(e.at).normalize();
      axis.setFromMatrixColumn(e.rest, 2).normalize();
      q.setFromUnitVectors(axis, want);
      const angle = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
      if (angle > 0.42) q.slerpQuaternions(new Quaternion(), q.clone(), 0.42 / angle); // eyes only turn so far
      m.matrix.copy(HS).multiply(new Matrix4().makeRotationFromQuaternion(q).multiply(e.rest).setPosition(e.at)).premultiply(place);
      m.matrixWorldNeedsUpdate = true;
      const u = m.material.uniforms.uEye.value as Vector4;
      u.x = this.pupil;
      u.y = 0.80 - 1.05 * (k ? blinkR : blinkL);
    });
    for (const p of this.mouth) {
      p.mesh.visible = mouthOpen > 0.04;
      p.mesh.matrixAutoUpdate = false;
      p.mesh.matrix.copy(boneMatrix(rig, p.bone)).multiply(grow).multiply(p.rest).premultiply(place);
      p.mesh.matrixWorldNeedsUpdate = true;
    }
  }

  dispose() {
    this.eyes[0].mesh.geometry.dispose();
    for (const e of this.eyes) e.mesh.material.dispose();
    this.whiskers.geometry.dispose();
    this.whiskers.material.dispose();
    for (const m of this.mouth) m.mesh.geometry.dispose();
    for (const m of this.flesh) m.dispose();
  }
}

/** Skinning matrix of a bone: takes rest space to where the bone has carried it. */
export function boneMatrix(rig: Rig, b: number): Matrix4 {
  const { R, X, J } = rig;
  const o = b * 9, jx = J[b * 3], jy = J[b * 3 + 1], jz = J[b * 3 + 2];
  return new Matrix4().set(
    R[o], R[o + 1], R[o + 2], X[b * 3] - (R[o] * jx + R[o + 1] * jy + R[o + 2] * jz),
    R[o + 3], R[o + 4], R[o + 5], X[b * 3 + 1] - (R[o + 3] * jx + R[o + 4] * jy + R[o + 5] * jz),
    R[o + 6], R[o + 7], R[o + 8], X[b * 3 + 2] - (R[o + 6] * jx + R[o + 7] * jy + R[o + 8] * jz),
    0, 0, 0, 1,
  );
}
