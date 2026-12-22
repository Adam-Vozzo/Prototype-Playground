import * as THREE from 'three';
import { depthMaterial, material } from './glsl';
import { CANYON, centre, clamp, ground, halfWidth, ICE_GAP, iceTop, lerp, noise, smooth } from './mountain';

/**
 * Glacier ice: a fluted face along the canyon, arches you ride under, and broken blocks on the
 * open side. The surface is real geometry; the depth inside it (cracks, bubbles, buried light)
 * is traced a short way under the surface in the shader.
 */
const VERTEX = `in float aThick; out vec3 vP, vN; out float vThick;
void main() { vP = position; vN = normal; vThick = aThick; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`;

const FRAGMENT = /* glsl */ `
in vec3 vP, vN; in float vThick;
float veins(vec2 p) { return abs(vnoise(p) - 0.5) * 2.0; }
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float along = dot(vP.xz, normalize(vec2(-N.z, N.x) + 1e-4)); vec2 q = vec2(vP.z + vP.x * 0.6, vP.y);
  float d = distance(vP, uEye), near = sat(1.3 - d / 45.0);
  // Melt has fluted the face: ripples run down it.
  vec3 n1 = dnoise(q * vec2(1.3, 0.10)), n2 = dnoise(q * vec2(4.2, 0.30) + 9.0), n3 = dnoise(q * vec2(9.0, 5.0));
  vec3 T = normalize(cross(vec3(0, 1, 0), N) + 1e-4);
  float steep = 1.0 - sat(N.y);
  N = normalize(N - (T * (n1.x * 0.30 + n2.x * 0.16 * near + n3.x * 0.05 * near) + vec3(0, 1, 0) * (n1.y * 0.22 + n3.y * 0.05 * near)) * steep);
  // Look a little way into the ice: two buried layers sliding against the surface.
  vec3 R = refract(-V, N, 0.76); vec2 in1 = q + vec2(dot(R, vec3(0.6, 0, 1)), R.y) * 0.10, in2 = q + vec2(dot(R, vec3(0.6, 0, 1)), R.y) * 0.25;
  float cloudy = fbm(in1 * vec2(0.55, 0.20)), deep = fbm(in2 * vec2(0.24, 0.13) + 5.0), crack = smoothstep(0.30, 0.0, veins(in2 * vec2(0.55, 0.20))) * 0.30 * vnoise(in1 * 1.7), mott = fbm(in1 * vec2(2.2, 0.42) + 7.0) * 0.60 + fbm(q * vec2(5.0, 1.5)) * 0.40;
  vec3 body = mix(vec3(0.038, 0.098, 0.165), vec3(0.115, 0.225, 0.305), smoothstep(0.28, 0.72, deep));
  body = mix(body, vec3(0.330, 0.480, 0.560), smoothstep(0.42, 0.80, cloudy) * 0.75);
  body = mix(body, vec3(0.60, 0.78, 0.84), crack);
  // Mottled: patches of trapped air next to clear, dark ice.
  body *= 0.62 + 0.80 * smoothstep(0.30, 0.66, mott); body = mix(body, vec3(0.47, 0.60, 0.68), smoothstep(0.56, 0.80, mott) * 0.55);
  // Thin edges and crests carry light through the ice: turquoise, then white.
  float thin = 1.0 - vThick;
  body = mix(body, vec3(0.40, 0.66, 0.70), thin * 0.50);
  // Frozen drips and wind-packed rime on the raised flutes.
  float drip = vnoise(q * vec2(2.3, 0.10) + 31.0) * 0.6 + vnoise(q * vec2(7.0, 0.32)) * 0.4;
  float rime = max(smoothstep(0.58, 0.86, n1.z * 0.62 + n2.z * 0.30 + thin * 0.22), smoothstep(0.52, 0.72, drip + (mott - 0.5) * 0.30) * 0.95);
  float ledge = smoothstep(0.42, 0.66, N.y + (n3.z - 0.5) * 0.3 + (cloudy - 0.5) * 0.4);
  vec4 g = groundLight(vec2(vP.x, -vP.z));
  float up = max(vP.y - (uFogPlane.x + uFogPlane.y * (-vP.z - uFogPlane.z)), 0.0);
  float vis = smoothstep(-0.05, 0.06, uSunTan - g.z + up * 0.030) * mix(1.0, farShadow(vP + N * 0.3, 0.002, 2.0), 0.9);
  float ndl = dot(N, uSun), wrap = sat((ndl + 0.35) / 1.35);
  vec3 amb = ambient(N);
  float glow = pow(sat(dot(-V, uSun) * 0.5 + 0.5), 3.0) * (0.25 + 0.75 * thin);
  vec3 col = body * (amb * 1.35 + uSunCol * vis * wrap * 0.55 + uSunCol * glow * 0.42 * vec3(0.45, 0.95, 1.0));
  vec3 snow = vec3(0.90, 0.94, 0.97) * (amb + uSunCol * vis * sat((ndl + 0.12) / 1.12));
  col = mix(col, snow, max(rime * 0.72, ledge));
  float gloss = 1.0 - max(rime * 0.8, ledge);
  vec3 Rf = reflect(-V, N); float f = 0.03 + 0.97 * pow(1.0 - sat(dot(N, V)), 5.0);
  col += gloss * (f * mix(uBounce, skyColor(vec3(Rf.x, abs(Rf.y), Rf.z)), 0.8) * 0.35 + uSunCol * vis * pow(sat(dot(N, normalize(V + uSun))), 40.0) * 0.25);
  outColor = vec4(col, 1.0);
}`;

export function createIce(scene: THREE.Scene, shadowScene: THREE.Scene) {
  const pos: number[] = [];
  const thick: number[] = [];
  const idx: number[] = [];
  /** Stitch a (rows x cols) sheet of points. */
  const sheet = (cols: number, rows: number, at: (i: number, j: number) => [number, number, number, number], closed = false) => {
    const b = pos.length / 3;
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) {
        const [x, y, z, t] = at(i, j);
        pos.push(x, y, z);
        thick.push(t);
      }
    const w = rows + 1;
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const a = b + i * w + j;
        idx.push(a, a + w, a + w + 1, a, a + w + 1, a + 1);
      }
    void closed;
  };
  const flute = (s: number, y: number) =>
    noise(s / 9, y / 34 + 3) * 2.3 + (1 - Math.abs(noise(s / 3.9 + noise(s / 11, y / 9) * 0.6, y / 26))) ** 2 * 1.35 + noise(s / 1.5, y / 11) * 0.36 + noise(s / 5, y / 3.5) * 0.35;

  // The face. It leans back a little and carries a lip of snow along the top.
  const from = CANYON[0] - 60;
  const to = CANYON[1] + 70;
  const step = 0.42;
  const cols = Math.round((to - from) / step);
  const rows = 44;
  sheet(cols, rows, (i, j) => {
    const s = from + i * step;
    const v = j / rows;
    const end = smooth(from, from + 55, s) * (1 - smooth(to - 60, to, s));
    const top = iceTop(s) * end;
    const wall = centre(s) - halfWidth(s) - ICE_GAP;
    const foot = ground(wall + 2.6, s) - 0.9;
    const y = foot + v * (top + 1.4);
    const f = flute(s, v * top);
    const cornice = smooth(0.8, 0.97, v) * 1.3 - smooth(0.95, 1, v) * 2.4;
    const spread = (1 - v) ** 3 * 1.7;
    return [wall + (f + cornice + spread) * lerp(0.25, 1, end) - v * 1.2 - (1 - end) * 5, y, -s, clamp(0.88 - f * 0.17 - smooth(0.72, 1, v) * 0.42)];
  });

  // Arches of blue ice across the route.
  for (const [s0, r, high] of [[262, 2.5, 8.4], [428, 3.1, 9.2]] as const) {
    const left = centre(s0) - halfWidth(s0) - ICE_GAP - 1;
    const right = centre(s0) + halfWidth(s0) + 7.5;
    const mid = (left + right) / 2;
    const span = (right - left) / 2;
    const base = Math.min(ground(left + 6, s0), ground(right, s0));
    sheet(110, 40, (i, j) => {
      const a = (i / 110) * Math.PI;
      const b = -(j / 40) * Math.PI * 2;
      const cx = mid - Math.cos(a) * span;
      const cy = base + Math.sin(a) ** 0.72 * high - 1.5;
      const nx = -Math.cos(a) * 0.8;
      const ny = Math.sin(a) * 0.9 + 0.25;
      const n = noise(cx / 3 + s0, Math.cos(b) * 1.7 + Math.sin(b) * 1.1) * 0.9 + noise(cx / 1.1, b * 1.3 * 0 + Math.cos(b) * 3 + s0) * 0.35;
      const rad = r * (1.25 - 0.5 * Math.sin(a)) * (1 + 0.26 * n);
      const out = Math.cos(b) * rad;
      const drip = Math.cos(b) < -0.3 ? (Math.max(0, noise(cx * 1.4, Math.sin(b) * 3 + s0)) ** 1.5) * 1.5 : 0;
      return [cx + nx * out, cy + ny * out - drip, -s0 + Math.sin(b) * rad * 1.5 + noise(cx / 7, s0) * 1.5, clamp(0.42 + 0.3 * n - drip * 0.4)];
    });
  }

  // Fallen blocks and low domes on the open side.
  for (let k = 0; k < 17; k++) {
    const s0 = CANYON[0] - 10 + k * 25 + noise(k * 3.7, 5) * 12;
    const size = 2.3 + 2.7 * Math.abs(noise(k * 1.7 + 0.4, 8.5) * 1.8);
    const x0 = centre(s0) + halfWidth(s0) + 6.5 + size * 0.8 + 9 * Math.abs(noise(k * 2.3, 1.5));
    const y0 = ground(x0, s0) - size * 0.25;
    sheet(44, 26, (i, j) => {
      const a = (i / 44) * Math.PI * 2;
      const e = (j / 26) * Math.PI * 0.5 + -0.25;
      const dir = [Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)];
      const n = noise(dir[0] * 1.7 + k * 9, dir[2] * 1.7 + dir[1] * 1.2) * 0.5 + (1 - Math.abs(noise(a * 2.4 + k, e))) * 0.22 * Math.cos(e) + noise(dir[0] * 5 + k, dir[2] * 5) * 0.12;
      const rr = size * (0.8 + n);
      return [x0 + dir[0] * rr, y0 + dir[1] * rr * 0.95, -s0 + dir[2] * rr * 1.35, clamp(0.62 - n * 0.9)];
    });
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aThick', new THREE.Float32BufferAttribute(thick, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const mat = material({ vertex: VERTEX, fragment: FRAGMENT, side: THREE.DoubleSide });
  const dm = depthMaterial('void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }');
  const mesh = new THREE.Mesh(g, mat);
  const cast = new THREE.Mesh(g, dm);
  mesh.frustumCulled = cast.frustumCulled = false;
  scene.add(mesh);
  shadowScene.add(cast);
  return {
    update(s: number) {
      mesh.visible = s > from - 420 && s < to + 160;
      cast.visible = s > from - 110 && s < to + 110;
    },
    dispose() {
      g.dispose();
      mat.dispose();
      dm.dispose();
    },
  };
}
