/**
 * A skin is what the cube is made of: its mesh and shader, how its body feels,
 * and any extras it throws around the room (splashes, debris, embers, splats).
 *
 * Add a skin by dropping a file in this folder that default-exports a SkinDef.
 * index.ts discovers them with import.meta.glob; nothing else needs editing.
 *
 * Room coordinates: the room is centred on the origin. The floor is y = -half.y,
 * the ceiling y = +half.y, side walls x = ±half.x, the back wall z = -half.z and
 * the open front (toward the viewer) z = +half.z. The room's short side is 2 units.
 */
import type * as THREE from 'three';
import type { Feel, SoftBody } from '../physics';

export interface SkinContext {
  /** Add extras here (particles, debris, wall splats) and remove them in dispose(). */
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  /** Cube edge length and corner radius, room units. */
  size: number;
  radius: number;
  /** Live room half extents: read it every frame, it changes on resize. */
  half: THREE.Vector3;
  /** The body's feel, already reset to defaults; change it to suit the material. */
  feel: Feel;
  /** True if the person asked for reduced motion: keep ambient animation calm. */
  reducedMotion: boolean;
}

export interface SkinFrame {
  dt: number;
  /** Seconds since mount. */
  time: number;
  /** pos, vel, quat, spin, matrix (translate · deform · rotate) and this frame's wall hits. */
  body: SoftBody;
  /** World camera position, for shaders that need the eye. */
  eye: THREE.Vector3;
}

export interface Skin {
  /** The cube. The host adds it to the scene and sets its matrix from the body every
   * frame (matrixAutoUpdate is turned off), so model it centred on the origin at full size. */
  object: THREE.Object3D;
  /** Colour the cube bleeds onto nearby walls and into its floor reflection. May change. */
  color: THREE.Color;
  /** Linear RGB light the cube gives off onto the room (lava, embers). Default none. May change. */
  glow?: THREE.Vector3;
  /** 0..1: how solid its shadow is (water lets light through). Default 1. */
  shadow?: number;
  update(frame: SkinFrame): void;
  dispose(): void;
}

export interface SkinDef {
  id: string;
  /** Short label for the picker, e.g. "Lava". */
  label: string;
  /** Position in the picker; lower first. */
  order: number;
  create(ctx: SkinContext): Skin;
}
