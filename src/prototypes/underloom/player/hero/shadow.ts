import * as T from 'three';
import type { V3 } from '../../game/types';
import type { Solids } from '../../game/solids';
import { air } from '../../look/materials';

/**
 * Soft oval shadow under a moving thing. It falls straight down to whatever is below, at any height, so it
 * doubles as the jump guide. Every blob in a scene is one instance of the same mesh: one draw call in total.
 */
export interface Blob {
  /**
   * `pos` is the point between the feet. `yaw` and `stretch` turn and lengthen it for long bodies
   * (stretch 2 = twice as long as wide along the facing). `strength` fades it, 0..1.
   */
  update(pos: V3, radius: number, solids: Solids, yaw?: number, stretch?: number, strength?: number): void;
  hide(): void;
  dispose(): void;
}

const MAX = 96;
const REACH = 40;
const down = new T.Vector3(0, -1, 0);
const from = new T.Vector3();
const up = new T.Vector3(0, 1, 0);
const tilt = new T.Quaternion();
const spin = new T.Quaternion();
const size = new T.Vector3();
const at = new T.Vector3();
const m = new T.Matrix4();
const none = new T.Matrix4().makeScale(0, 0, 0);

class Pool {
  mesh: T.InstancedMesh;
  free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
  constructor() {
    const g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const material = new T.ShaderMaterial({
      uniforms: air,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      vertexShader: /* glsl */ `
        varying vec2 vP; varying float vK; varying float vFar; uniform bool uLight; uniform vec3 uHero;
        void main(){
          vP = position.xz;
          vK = length(instanceMatrix[1].xyz); // the flat axis carries the strength
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
          // Keep the landing mark even looking down a long drop.
          if(uLight){
            float d = distance(instanceMatrix[3].xz, uHero.xz);
            if(d >= 28.){ gl_Position = vec4(2., 2., 2., 1.); return; }
            vK *= 1. - smoothstep(16., 28., d);
          }
          vFar = distance(w.xyz, cameraPosition);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vP; varying float vK; varying float vFar;
        uniform vec3 uFog; uniform vec2 uFogRange;
        void main(){
          float r = length(vP);
          float a = smoothstep(1., .28, r) * vK;
          a *= 1. - smoothstep(uFogRange.x, uFogRange.y, vFar);
          if(a < .01) discard;
          gl_FragColor = vec4(uFog * .008, a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.InstancedMesh(g, material, MAX);
    this.mesh.name = 'shadows';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    for (let i = 0; i < MAX; i++) this.mesh.setMatrixAt(i, none);
  }
}
const pools = new WeakMap<T.Object3D, Pool>();

export function blobShadow(scene: T.Object3D): Blob {
  let pool = pools.get(scene);
  if (!pool) {
    pool = new Pool();
    pools.set(scene, pool);
    scene.add(pool.mesh);
  }
  const { mesh, free } = pool;
  const slot = free.pop() ?? -1;
  let shown = false;
  const put = (matrix: T.Matrix4) => {
    if (slot < 0) return;
    mesh.setMatrixAt(slot, matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
  const blob: Blob = {
    update(pos, radius, solids, yaw = 0, stretch = 1, strength = 1) {
      from.copy(pos).y += 0.35;
      const hit = solids.ray(from, down, REACH);
      if (!hit) return blob.hide();
      const h = Math.max(0, hit.distance - 0.35);
      // Higher up it draws in and pales a little, but never stops being readable from above.
      const wide = radius * (1 + 0.25 * Math.min(1, h / 1.5)) * (1 - 0.35 * Math.min(1, h / 14));
      const k = strength * (0.72 - 0.26 * Math.min(1, h / 9));
      const n = hit.normal.y < 0 ? hit.normal.negate() : hit.normal;
      tilt.setFromUnitVectors(up, n).multiply(spin.setFromAxisAngle(up, yaw));
      at.copy(hit.point).addScaledVector(n, 0.012);
      put(m.compose(at, tilt, size.set(wide, k, wide * stretch)));
      shown = true;
    },
    hide() {
      if (shown) put(none);
      shown = false;
    },
    dispose() {
      if (slot < 0) return;
      put(none);
      free.push(slot);
      if (free.length === MAX) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        (mesh.material as T.Material).dispose();
        mesh.dispose();
        pools.delete(scene);
      }
    },
  };
  return blob;
}
