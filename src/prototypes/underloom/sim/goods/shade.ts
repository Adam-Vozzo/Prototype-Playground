import * as T from 'three';
import type { Entity, Game, V3 } from '../../game/types';
import { root } from '../../game/bus';
import type { Loom } from '../../game/game';
import type { Mover } from '../../game/solids';
import { air } from '../../look/materials';

const MAX = 244,
  FAR = 9;
/**
 * The dark patch a thing stands in. One draw call for every prop there is, and a thing that hasn't moved costs a
 * comparison. (The hero and the animals have livelier ones of their own.)
 */
class Shades {
  mesh: T.InstancedMesh;
  free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
  constructor(game: Loom) {
    const mat = new T.ShaderMaterial({
      uniforms: air,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
      vertexShader: /* glsl */ `
        varying vec2 vP; varying float vK, vFar;
        void main(){
          vP = position.xz;
          vK = length(instanceMatrix[1].xyz); // the flat axis carries the strength
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.);
          vFar = distance(w.xyz, cameraPosition);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vP; varying float vK, vFar;
        uniform vec3 uFog; uniform vec2 uFogRange;
        void main(){
          float a = smoothstep(1., .45, length(vP)) * vK * (1. - smoothstep(uFogRange.x, uFogRange.y, vFar));
          if(a < .01) discard;
          gl_FragColor = vec4(uFog * .008, a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.InstancedMesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat, MAX);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    for (let i = 0; i < MAX; i++) this.mesh.setMatrixAt(i, none);
    game.scene.add(this.mesh);
    game.signal.addEventListener('abort', () => this.dispose(), { once: true });
  }
  put(slot: number, matrix: T.Matrix4) {
    this.mesh.setMatrixAt(slot, matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  private dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as T.Material).dispose();
    this.mesh.dispose();
    this.mesh.removeFromParent();
  }
}
const none = new T.Matrix4().makeScale(0, 0, 0),
  m = new T.Matrix4(),
  up = new T.Vector3(0, 1, 0),
  down = new T.Vector3(0, -1, 0),
  from = new T.Vector3(),
  size = new T.Vector3(),
  tilt = new T.Quaternion();

const all = new WeakMap<Game, Shades>();
const shades = (game: Game) => {
  game = root(game);
  let s = all.get(game);
  if (!s) all.set(game, (s = new Shades(game as Loom)));
  return s;
};
/** One dark patch on its own, `long` by `deep` metres, for something about to come down there. `dark` 0 hides it. */
export function patch(game: Game) {
  const home = shades(game),
    slot = home.free.pop() ?? -1;
  return (x: number, y: number, z: number, yaw: number, long: number, deep: number, dark: number) => {
    if (slot >= 0) home.put(slot, dark > 0.01 ? m.compose(from.set(x, y + 0.03, z), tilt.setFromAxisAngle(up, yaw), size.set(long, dark, deep)) : none);
  };
}
export interface Shade {
  /** Lay it under the thing, wherever that is now. `wide` is its size next to the thing's radius. */
  under(e: Entity, wide: number, ignore?: Mover | null): void;
  drop(): void;
}
export function shade(game: Game, dark: number): Shade {
  const home = shades(game),
    was: V3 = new T.Vector3(1e6, 0, 0);
  let slot = -1;
  return {
    under(e, wide, ignore) {
      if (was.distanceToSquared(e.pos) < 4e-4) return;
      was.copy(e.pos);
      if (slot < 0 && (slot = home.free.pop() ?? -1) < 0) return;
      const hit = game.solids.ray(from.copy(e.pos).setY(e.pos.y + 0.12), down, FAR, ignore ?? undefined);
      if (!hit) return home.put(slot, none);
      const h = Math.max(0, hit.distance - 0.12) / FAR,
        r = e.radius * wide * (1 + 0.5 * h);
      if (hit.normal.y < 0) hit.normal.negate();
      tilt.setFromUnitVectors(up, hit.normal);
      home.put(slot, m.compose(from.copy(hit.point).addScaledVector(hit.normal, 0.011), tilt, size.set(r, dark * (1 - 0.8 * h), r)));
    },
    drop() {
      if (slot < 0) return;
      home.put(slot, none);
      home.free.push(slot);
      slot = -1;
      was.x = 1e6;
    },
  };
}
