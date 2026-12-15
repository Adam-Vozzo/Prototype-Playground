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
 *
 * ---- Who owns what ----
 * The HOST owns the scene, the clock, the body, the room and the camera. The BODY (physics.ts)
 * is the one authority on where the cube touches the room: use `body.reach`,
 * `body.penetration`, `body.hits`, `body.contacts` and `body.support()`; do not recompute them.
 *
 * ---- Order of one frame ----
 *  1. The host reads input and computes ONE simulation dt (wall-clock, clamped to 0.1 s).
 *     The body and every skin advance by that same dt: do not re-clamp it differently,
 *     or debris drifts out of step with the cube under load.
 *  2. body.update(dt): for each fixed substep (STEP = 1/120 s, 0..12 per frame):
 *        a. skin.fixedUpdate?.({ dt: STEP, body })   <- BEFORE anything is integrated
 *        b. integrate, collide (fills body.hits), update body.contacts and adhesion
 *  3. skin.object.matrix = body.matrix
 *  4. skin.update(frame) once: body.hits holds every impact of this frame's substeps,
 *     contact.began / ended / released are set if they happened in any of them.
 *  5. The host copies skin.color / glow / shadow / caustic to the room and renders.
 * skin.resize?(half) is called outside this loop, whenever the room changes shape.
 *
 * ---- The open front ----
 * The cube is contained at z = +half.z by invisible glass. That surface ('z+') is never in
 * `body.hits`; it appears only in `body.contacts['z+']` (front === true). Skins make NO impact
 * effects there: no decals, debris, splashes, strands or adhesion.
 */
import type * as THREE from 'three';
import type { Feel, SoftBody } from '../physics';

export type { Contact, Feel, Hit, SurfaceId } from '../physics';
export { STEP, SURFACES } from '../physics';

/** 0 low (DPR ≤ 1.25), 1 standard (≤ 1.5), 2 high (≤ 2). Scale particle counts and shader work by it. */
export type Quality = 0 | 1 | 2;

export type MaterialCue = 'stoneFall' | 'gravel' | 'tear' | 'woodFall' | 'peel' | 'drip' | 'squeak' | 'ratThump' | 'sucker' | 'wetSlap' | 'ink'
  | 'buzz' | 'waxCrack'
  | 'crtZap' | 'crtClunk' | 'glassCrack'
  | 'clack' | 'marbleBounce' | 'marbleRoll'
  | 'meatSlap' | 'squelch' | 'boneKnock'
  | 'puff' | 'rustle';

export interface SkinContext {
  /** Secondary sound at the actual separation or collision, in world coordinates. */
  cue?(event: MaterialCue, x: number, strength: number): void;
  /** Add extras here (particles, debris, wall splats) and remove them in dispose(). */
  scene: THREE.Group;
  renderer: THREE.WebGLRenderer;
  /** Cube edge length and corner radius, room units. */
  size: number;
  radius: number;
  /** Live room half extents: read it every frame, it changes on resize. */
  half: THREE.Vector3;
  /** The body's feel, already reset to defaults; change it to suit the material. */
  feel: Feel;
  /** Reduced motion AT CREATION. Prefer the live SkinFrame.reducedMotion. */
  reducedMotion: boolean;
  /** The quality tier at creation (size pools for tier 2; SkinFrame.quality is the live one). */
  quality: Quality;
  /** A short, restrained camera knock for a substantial impact. amount 0..1 (1 = the hardest
   * slam; the eye moves a few hundredths of a unit and settles in ~150 ms). Does nothing under
   * reduced motion. Safe to call from update() or fixedUpdate(). */
  shake(amount: number): void;
}

export interface SkinFrame {
  /** The shared simulation dt, seconds (see "Order of one frame"). */
  dt: number;
  /** Seconds since mount. */
  time: number;
  /** pos, vel, quat, spin, matrix (translate · deform · rotate), reach, penetration,
   * this frame's wall hits, per-surface contacts and adhesion. */
  body: SoftBody;
  /** World camera position, for shaders that need the eye. */
  eye: THREE.Vector3;
  /** Live: the person asked for reduced motion. Keep ambient animation calm. */
  reducedMotion: boolean;
  /** Live quality tier; it changes as the host adapts to the frame rate. */
  quality: Quality;
}

/** One physics substep, handed to Skin.fixedUpdate. The object is reused. */
export interface SkinStep {
  /** Always STEP (1/120 s). */
  dt: number;
  body: SoftBody;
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
  /** Scales the box the room uses for the cube's shadow and contact shading. Default 1
   * (a full-size cube); smaller for a body that does not fill it. */
  shadowSize?: number;
  /** 0 a sharp-cornered box .. 1 nearly a ball: how round a shadow it casts. Left unset, it follows
   * how far the material sinks into walls, since the ones that give are the ones that blob. */
  shadowRound?: number;
  /** 0..1: strength of the moving caustic the room draws under the cube. Default 0. May change. */
  caustic?: number;
  /** Called once per physics substep, BEFORE the body integrates. Put anything that changes
   * `feel` from the body's state here (e.g. feel.sink from speed) so it does not depend on
   * the display's frame rate. Keep it cheap and allocation-free; no rendering work. */
  fixedUpdate?(step: SkinStep): void;
  /** Called once per rendered frame, after the body has moved. */
  update(frame: SkinFrame): void;
  /** The room changed shape (`half` is the same live vector as SkinContext.half, already
   * updated). Clear or re-project anything stuck to a wall or lying on the floor. */
  resize?(half: THREE.Vector3): void;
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
