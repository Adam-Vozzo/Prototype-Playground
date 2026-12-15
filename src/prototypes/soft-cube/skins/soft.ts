/**
 * The original: a matte, soft-touch foam cube, and the reference for touch.
 *
 * On top of the body's whole-cube jelly it deforms LOCALLY, in the vertex shader:
 *  - contact patches: where the cube sinks into a wall (feel.sink) the surface is flattened
 *    against the wall plane, the material beside it bulges sideways, and once the wall is gone
 *    the flat spot stays on the material and springs back over ~250 ms (three patches, one per
 *    room axis: floor + wall + back is the most that can touch at once);
 *  - impact dents: each hit leaves a dimple at hit.localPoint that rides with the cube as it
 *    turns and pops back with a small wobble, faster than the body's jelly spring (three slots plus a held fingertip dent).
 * Normals are rebuilt from finite differences of the same deformation, so the light shows it.
 */
import { sculpt } from './sculpt';
import * as THREE from 'three';
import type { SkinDef } from './types';

const PATCHES = 3;
const DENTS = 4;
/** The flattened patch stops this far short of the wall, so it never z-fights with it. Keep it
 * tiny: the room shades its walls from the UNDEFORMED body, and a wider gap lets that analytic
 * cross-section show beside the patch when the wall is seen at a grazing angle. */
const WALL_EPS = 0.003;
// Local recovery springs (rad/s, damping ratio). The body's jelly is 15 rad/s: these are
// deliberately quicker, so the surface reads as a second, finer layer of softness.
const PATCH_FREQ = 16;
const PATCH_DAMP = 0.62;
const DENT_FREQ = 18;
const DENT_DAMP = 0.5;
/** One texture tile covers this many room units, so the grain has a physical size. */
const GRAIN_TILE = 0.45;
/** How far it sinks into a wall, as a fraction of its reach: lying still, and extra at full speed. */
const SINK_REST = 0.045;
const SINK_HIT = 0.13;

/** A tileable soft-foam grain: fine pores over a broader, fainter mottling. */
function grainTexture(): THREE.DataTexture {
  const n = 256;
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const noise = new Float32Array(n * n);
  for (let i = 0; i < noise.length; i++) noise[i] = rnd();
  // Separable, wrapping box blurs (two passes each ≈ a tent filter).
  const blur = (src: Float32Array, r: number): Float32Array => {
    let a = src;
    for (let pass = 0; pass < 2; pass++) {
      const h = new Float32Array(n * n);
      const v = new Float32Array(n * n);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          let s = 0;
          for (let d = -r; d <= r; d++) s += a[y * n + ((x + d + n) % n)];
          h[y * n + x] = s / (2 * r + 1);
        }
      }
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          let s = 0;
          for (let d = -r; d <= r; d++) s += h[((y + d + n) % n) * n + x];
          v[y * n + x] = s / (2 * r + 1);
        }
      }
      a = v;
    }
    return a;
  };
  const normalise = (a: Float32Array): Float32Array => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < a.length; i++) {
      lo = Math.min(lo, a[i]);
      hi = Math.max(hi, a[i]);
    }
    for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo);
    return a;
  };
  const fine = normalise(blur(noise, 1)); // pores, ~4 texels ≈ 0.007 room units
  const broad = normalise(blur(noise, 5)); // mottling, ~0.03 room units
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const g = Math.round(255 * (0.7 * fine[i] + 0.3 * broad[i]));
    data.set([g, g, g, 255], i * 4);
  }
  const tex = new THREE.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

/** A rounded box with an even grid of vertices across its flat faces too (RoundedBoxGeometry
 * leaves the faces as one big quad, which cannot dent). */
export function denseRoundedBox(size: number, radius: number, segments: number): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(size, size, size, segments, segments, segments);
  const inner = size / 2 - radius;
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const nor = geometry.attributes.normal as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  const q = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    q.set(
      Math.max(-inner, Math.min(inner, p.x)),
      Math.max(-inner, Math.min(inner, p.y)),
      Math.max(-inner, Math.min(inner, p.z)),
    );
    p.sub(q).normalize();
    nor.setXYZ(i, p.x, p.y, p.z);
    pos.setXYZ(i, q.x + p.x * radius, q.y + p.y * radius, q.z + p.z * radius);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  geometry.computeBoundingSphere();
  return geometry;
}

const VERTEX_PARS = /* glsl */ `
uniform vec4 uPatch[${PATCHES}];   // xyz: unit direction toward the wall (object space), w: plane offset
uniform float uPress[${PATCHES}];  // how deep the plane cuts into the cube (signed while it wobbles)
uniform vec4 uDent[${DENTS}];      // xyz: centre (object space), w: depth
uniform vec3 uDentDir[${DENTS}];   // which way the dent goes (into the cube)
uniform float uDentInvR2;
uniform float uBulge;
uniform float uBulgeLen;
uniform float uSoftOn;
uniform float uDentVel[${DENTS}];  // how fast each dent is moving: what it pushes aside rings round it
varying vec3 vSoftRest;
varying float vSoftSqueeze;
float softSqueeze;

vec3 softDeform(vec3 p) {
  vec3 q = p;
  for (int i = 0; i < ${DENTS}; i++) {
    vec3 r = p - uDent[i].xyz;
    float fall = exp(-dot(r, r) * uDentInvR2);
    // The dimple itself, and the roll of material it shoves outward round its rim as it moves.
    float rim = exp(-dot(r, r) * uDentInvR2 * .4) - fall;
    q += uDentDir[i] * (uDent[i].w * fall - (uDent[i].w * .14 + uDentVel[i] * .003) * rim);
    softSqueeze += max(0., uDent[i].w) * fall * 9.;
  }
  // Squeezed against a wall, the material just behind the contact spreads sideways.
  vec3 b = q;
  for (int i = 0; i < ${PATCHES}; i++) {
    vec3 u = uPatch[i].xyz;
    float along = dot(u, q);
    float s = along - uPatch[i].w;
    // Spread the entire footprint, with an extra roll of displaced foam
    // just behind the contact. Keep the falloff smooth at the wall.
    float t = max(-s, 0.0) / uBulgeLen;
    float spread = (0.65 + 0.65 * t + 1.4 * t * t) * exp(-t * (1.0 + 0.34 * t));
    b += (q - u * along) * (clamp(uBulge * uPress[i], -0.03, 0.13) * spread);
  }
  q = b;
  // Then nothing may pass the wall: a clamp with a soft shoulder, never beyond the plane.
  for (int i = 0; i < ${PATCHES}; i++) {
    float d = uPress[i];
    if (d > 0.0) {
      vec3 u = uPatch[i].xyz;
      float k = clamp(d * 0.2, 1e-4, 0.006);
      float s = dot(u, q) - uPatch[i].w;
      if (s > -k) q += u * (-k * exp(-(s + k) / k) - s);
      softSqueeze += smoothstep(-.09, .0, s) * min(1., d * 14.);
    }
  }
  return q;
}
`;

const VERTEX_NORMAL = /* glsl */ `
vec3 objectNormal = vec3( normal );
vec3 softPos = vec3( position );
softSqueeze = 0.;
vSoftRest = position;
if (uSoftOn > 0.5) {
  vec3 sn = normalize(objectNormal);
  vec3 st = normalize(cross(sn, abs(sn.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 sb = cross(sn, st);
  const float e = 0.012;
  softSqueeze = 0.;
  softPos = softDeform(position);
  float squeezed = softSqueeze;
  // Only the CHANGE in displacement tilts the normal, so the resting shape keeps its exact normals.
  vec3 d0 = softPos - position;
  vec3 d1 = softDeform(position + st * e) - (position + st * e);
  vec3 d2 = softDeform(position + sb * e) - (position + sb * e);
  vec3 fd = cross(st * e + (d1 - d0), sb * e + (d2 - d0));
  if (dot(fd, fd) > 1e-12) objectNormal = normalize(fd);
  softSqueeze = squeezed;
}
vSoftSqueeze = clamp(softSqueeze, 0., 1.);
`;

interface Patch {
  u: THREE.Vector3;
  d: number;
  v: number;
}
interface Dent {
  a: number;
  v: number;
}

/** A damped spring to zero, stepped finely enough to stay stable at any frame dt. */
function relax(state: { value: number; vel: number }, freq: number, damp: number, dt: number): void {
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    state.vel += (-freq * freq * state.value - 2 * damp * freq * state.vel) * h;
    state.value += state.vel * h;
  }
}

export default {
  id: 'soft',
  label: 'Soft',
  order: 0,
  create({ size, radius, half, feel, quality }) {
    const color = new THREE.Color(0xe9765a);
    const grain = grainTexture();
    grain.repeat.setScalar(size / GRAIN_TILE);
    const geometry = denseRoundedBox(size, radius, quality === 0 ? 32 : 48);
    // A cast block of soft foam: every face plumps out like a cushion and draws in toward its
    // edges, no two faces quite alike, and it has slumped a little the way it was left to set.
    const h = size / 2;
    sculpt(geometry, p => {
      const ax = Math.abs(p.x) / h, ay = Math.abs(p.y) / h, az = Math.abs(p.z) / h;
      const hi = Math.max(ax, ay, az), lo = Math.min(ax, ay, az), mid = ax + ay + az - hi - lo;
      // 0 at the middle of a face, 1 along an edge.
      const edge = mid * mid;
      const lumps = .011*Math.sin(5.1*p.x+1.7*p.y+.6) + .009*Math.sin(4.3*p.z-2.9*p.x+2.1) + .008*Math.sin(6.2*p.y+3.4*p.z);
      p.multiplyScalar(1 + .042*(1-edge) - .034*edge*edge + lumps*(1-.5*edge));
      const slump = .022*(p.y/h);
      p.x *= 1 - slump; p.z *= 1 - slump;
      p.x += .012*p.y*p.y/h;
    });
    const material = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.62,
      metalness: 0,
      sheen: 1,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0xffd2bd),
      bumpMap: grain,
      bumpScale: 0.45,
    });

    const inner = size / 2 - radius;
    const dentRadius = 0.3 * size;
    const uniforms = {
      uPatch: { value: Array.from({ length: PATCHES }, (_, i) => new THREE.Vector4(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, size)) },
      uPress: { value: new Float32Array(PATCHES) },
      uDent: { value: Array.from({ length: DENTS }, () => new THREE.Vector4()) },
      uDentDir: { value: Array.from({ length: DENTS }, () => new THREE.Vector3(0, 1, 0)) },
      uDentInvR2: { value: 1 / (dentRadius * dentRadius) },
      uBulge: { value: 1.3 / size },
      uBulgeLen: { value: 0.3 * size },
      uSoftOn: { value: 0 },
      uDentVel: { value: new Float32Array(DENTS) },
    };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${VERTEX_PARS}`)
        .replace('#include <beginnormal_vertex>', VERTEX_NORMAL)
        .replace('#include <begin_vertex>', 'vec3 transformed = softPos;');
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'varying vec3 vSoftRest;\nvarying float vSoftSqueeze;\nvoid main() {')
        .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
          // Foam is not one flat colour: denser and deeper in the middle of a face, paler and
          // drier along the worn edges, and it blanches wherever it is being pressed.
          vec3 sa = abs(vSoftRest) / ${(size / 2).toFixed(4)};
          float sHi = max(sa.x, max(sa.y, sa.z)), sLo = min(sa.x, min(sa.y, sa.z));
          float sEdge = smoothstep(.55, 1., sa.x + sa.y + sa.z - sHi - sLo);
          diffuseColor.rgb *= mix(vec3(.93, .9, .9), vec3(1.07, 1.05, 1.02), sEdge);
          // The line the two halves of the mould left round its middle.
          float seam = abs(vSoftRest.y - .012 * sin(vSoftRest.x * 7. + vSoftRest.z * 5.) - .01);
          diffuseColor.rgb *= 1. - .16 * (1. - smoothstep(.002, .0065, seam));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .78, .68), vSoftSqueeze * .5);`)
        .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
          // Light gets a little way into foam and comes back out warm, most where it is thin.
          float softRim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.6);
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .55, .4) * softRim * .3;`);
    };
    material.customProgramCacheKey = () => 'soft-cube-soft-local-5';

    const patches: Patch[] = Array.from({ length: PATCHES }, (_, i) => ({
      u: new THREE.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0),
      d: 0,
      v: 0,
    }));
    const dents: Dent[] = Array.from({ length: DENTS }, () => ({ a: 0, v: 0 }));
    const spring = { value: 0, vel: 0 };
    const invQuat = new THREE.Quaternion();
    const AX = ['x', 'y', 'z'] as const;
    const support = (u: THREE.Vector3) => inner * (Math.abs(u.x) + Math.abs(u.y) + Math.abs(u.z)) + radius;

    // A softer skin than the default: it sinks into what it hits, deeper the faster it lands,
    // and leaves more of the squash to the local contact patch than to the whole body.
    // A firm cushion: it gives a little under a hit and fills straight back out, with one soft
    // wobble. At rest it barely sinks, so lying on the floor it keeps its shape.
    feel.sink = SINK_REST;
    feel.squash = 0.92;
    feel.jellyFreq = 13;
    feel.jellyDamp = 0.32;
    feel.stretch = 0.05;
    feel.maxStrain = 0.36;
    feel.restitution = 0.36;
    let sinkEnv = 0;

    return {
      object: new THREE.Mesh(geometry, material),
      color,
      // The room shades its walls from a plain box. Keep that box just inside the cushion, or the
      // slice of it below the floor prints a hard-edged square beside the cube while it rests.
      shadowSize: 0.94,
      fixedUpdate({ dt, body }) {
        const fast = Math.min(1, body.vel.length() / 5);
        sinkEnv = fast > sinkEnv ? fast : sinkEnv + (fast - sinkEnv) * (1 - Math.exp(-dt / 0.25));
        feel.sink = SINK_REST + SINK_HIT * sinkEnv;
      },
      update({ dt, body, reducedMotion }) {
        // Reduced motion: the surface still gives and recovers, but without the wobble.
        const patchDamp = reducedMotion ? 1 : PATCH_DAMP;
        const dentDamp = reducedMotion ? 1 : DENT_DAMP;
        let active = false;

        // ---- contact patches: one per room axis, against whichever wall is nearer ----
        const e = body.matrix.elements;
        for (let a = 0; a < PATCHES; a++) {
          const patch = patches[a];
          const rx = e[a];
          const ry = e[4 + a];
          const rz = e[8 + a];
          const len = Math.hypot(rx, ry, rz) || 1;
          const ux = rx / len;
          const uy = ry / len;
          const uz = rz / len;
          const sup = body.reach[AX[a]] / len;
          const room = half[AX[a]] - WALL_EPS;
          const centre = body.pos[AX[a]];
          const dPlus = sup - (room - centre) / len;
          const dMinus = sup - (room + centre) / len;
          const side = dPlus >= dMinus ? 1 : -1;
          const depth = Math.max(dPlus, dMinus);

          spring.value = patch.d;
          spring.vel = patch.v;
          relax(spring, PATCH_FREQ, patchDamp, dt);
          patch.d = spring.value;
          patch.v = spring.vel;
          if (depth > 0) {
            // The wall is in the material right now: follow it exactly.
            patch.u.set(ux * side, uy * side, uz * side);
            if (patch.d < depth) {
              patch.d = depth;
              patch.v = 0;
            }
          }
          uniforms.uPatch.value[a].set(patch.u.x, patch.u.y, patch.u.z, support(patch.u) - patch.d);
          uniforms.uPress.value[a] = patch.d;
          if (Math.abs(patch.d) > 1e-4) active = true;
        }

        // ---- impact dents, in the cube's own space ----
        for (const hit of body.hits) {
          const impulse = hit.impulse;
          if (impulse < 0.9) continue;
          const t = Math.min(1, Math.max(0, (impulse - 0.9) / 5));
          const depth = size * (0.025 + 0.05 * t * t * (3 - 2 * t)) * Math.min(1, impulse / 2);
          let slot = 0;
          for (let i = 1; i < DENTS - 1; i++) {
            if (Math.abs(dents[i].a) + Math.abs(dents[i].v) * 0.02 < Math.abs(dents[slot].a) + Math.abs(dents[slot].v) * 0.02) slot = i;
          }
          dents[slot].a = depth;
          dents[slot].v = 0;
          uniforms.uDent.value[slot].set(hit.localPoint.x, hit.localPoint.y, hit.localPoint.z, depth);
          invQuat.copy(body.quat).invert();
          uniforms.uDentDir.value[slot].copy(hit.normal).applyQuaternion(invQuat).normalize();
        }
        // Reserve the final dent for the finger. The rounded-box normal points from
        // the closest point of its inner box toward the touched surface.
        const finger = body.grabLocal;
        if (finger) {
          uniforms.uDent.value[DENTS - 1].set(finger.x, finger.y, finger.z, 0);
          uniforms.uDentDir.value[DENTS - 1].copy(finger).clampScalar(-inner, inner).sub(finger).normalize();
        }
        for (let i = 0; i < DENTS; i++) {
          const dent = dents[i];
          const target = finger && i === DENTS - 1 ? 0.07 * size : 0;
          if (!target && dent.a === 0 && dent.v === 0) continue;
          spring.value = dent.a - target;
          spring.vel = dent.v;
          relax(spring, DENT_FREQ, dentDamp, dt);
          dent.a = spring.value + target;
          dent.v = spring.vel;
          if (Math.abs(dent.a) < 1e-5 && Math.abs(dent.v) < 1e-3) dent.a = dent.v = 0;
          uniforms.uDent.value[i].w = dent.a;
          uniforms.uDentVel.value[i] = dent.v;
          if (dent.a !== 0) active = true;
        }
        uniforms.uSoftOn.value = active ? 1 : 0;
      },
      dispose() {
        geometry.dispose();
        material.dispose();
        grain.dispose();
      },
    };
  },
} satisfies SkinDef;
