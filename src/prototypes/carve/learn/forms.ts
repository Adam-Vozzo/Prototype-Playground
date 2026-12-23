/**
 * Body shapes, described once and used twice: the painted instructor stands in them, and the outline
 * drawn over your own picture is built from them. Plain numbers only, so tests can read them too.
 */
export interface Form {
  /** Bend of the knees in degrees, 0 for straight legs. */
  knee: number;
  /** Lean of the back towards the toes, in degrees from upright. */
  back: number;
  /** Hips in front of the ankles (towards the toes), as a share of leg length. */
  hips: number;
  /** Feet apart, as a multiple of shoulder width. */
  width: number;
  /** Weight along the board: -1 over the back foot, 0 centred, 1 over the front foot. */
  shift: number;
  /** Tilt of the board in degrees, positive onto the toe edge. */
  edge: number;
  arms: ArmsName;
  /** How far the chest opens towards the nose, in radians. */
  open: number;
  /** Which way the face turns: 0 down the board to the nose, -1.2 straight ahead over the toes. */
  look: number;
  /** For shapes that are not standing: hips from the ankles in metres (towards the toes, up). */
  seat?: [number, number];
}

/** Directions of upper arm then forearm, x towards the toes, y up, z towards the tail. */
type Arm = [number, number, number, number, number, number];
export const ARMS = {
  rest: [[0.10, -1, -0.16, 0.22, -0.96, -0.10], [0.10, -1, 0.16, 0.22, -0.96, 0.10]],
  low: [[0.12, -0.66, -0.74, 0.24, -0.38, -0.88], [0.12, -0.66, 0.74, 0.24, -0.38, 0.88]],
  point: [[0.20, -0.10, -0.97, 0.10, 0.04, -1], [0.10, -0.70, 0.70, 0.30, -0.44, 0.84]],
  ahead: [[0.62, -0.66, -0.42, 0.88, -0.16, -0.40], [0.62, -0.66, 0.42, 0.88, -0.16, 0.40]],
  chest: [[0.52, -0.80, -0.28, 0.42, 0.62, 0.66], [0.52, -0.80, 0.28, 0.42, 0.62, -0.66]],
  flail: [[0.20, 0.30, -0.93, 0.10, 0.75, -0.66], [0.10, -0.62, 0.78, 0.10, -0.40, 0.92]],
  brace: [[0.62, -0.22, -0.75, 0.66, -0.16, -0.73], [0.62, -0.22, 0.75, 0.66, -0.16, 0.73]],
  elbows: [[0.25, -0.95, -0.20, 0.92, -0.20, 0.34], [0.25, -0.95, 0.20, 0.92, -0.20, -0.34]],
  reach: [[0.70, -0.70, -0.20, 0.60, -0.80, -0.10], [0.70, -0.70, 0.20, 0.60, -0.80, 0.10]],
  cheer: [[0.10, 0.80, -0.58, 0.05, 1, -0.22], [0.10, 0.80, 0.58, 0.05, 1, 0.22]],
} satisfies Record<string, [Arm, Arm]>;
export type ArmsName = keyof typeof ARMS;

const form = (f: Partial<Form>): Form => ({ knee: 10, back: 4, hips: 0, width: 1.35, shift: 0, edge: 0, arms: 'rest', open: 0.35, look: -0.1, ...f });

export const FORMS = {
  tall: form({}),
  ready: form({ knee: 60, back: 20, hips: -0.10, arms: 'low' }),
  soft: form({ knee: 60, back: 20, hips: -0.10 }),
  folded: form({ knee: 8, back: 68, hips: -0.12, arms: 'reach', look: -0.7 }),
  stiff: form({ knee: 4, back: 6, hips: 0, arms: 'brace' }),
  leanBack: form({ knee: 20, back: 2, shift: -1.3, arms: 'flail' }),
  small: form({ knee: 104, back: 34, hips: -0.20, arms: 'chest' }),
  sit: form({ seat: [-0.60, -0.10], back: 2, edge: -52, arms: 'chest', open: 0.1, look: -0.9 }),
  kneel: form({ seat: [0.50, 0.24], back: 74, edge: 66, arms: 'elbows', open: 0, look: -0.9 }),
  chair: form({ knee: 72, back: 30, hips: -0.29, edge: -15, arms: 'ahead' }),
  heelEase: form({ knee: 50, back: 18, hips: -0.12, edge: -4, arms: 'low' }),
  heelFold: form({ knee: 6, back: 64, hips: -0.24, edge: -10, arms: 'reach', look: -0.9 }),
  toes: form({ knee: 46, back: 8, hips: 0.10, edge: 16, arms: 'low' }),
  toeEase: form({ knee: 44, back: 12, hips: 0.0, edge: 5, arms: 'low' }),
  toeFold: form({ knee: 6, back: 62, hips: -0.06, edge: 9, arms: 'reach', look: -0.9 }),
  front: form({ knee: 44, back: 14, hips: -0.05, shift: 0.62, arms: 'low' }),
  point: form({ knee: 44, back: 12, hips: -0.05, shift: 0.62, arms: 'point', open: 0.6 }),
  carveToe: form({ knee: 58, back: 14, hips: 0.09, edge: 26, arms: 'low', shift: 0.2 }),
  carveHeel: form({ knee: 66, back: 28, hips: -0.24, edge: -24, arms: 'low', shift: 0.2, open: 0.7 }),
  cheer: form({ knee: 26, back: 2, hips: -0.02, arms: 'cheer' }),
} satisfies Record<string, Form>;
export type FormName = keyof typeof FORMS;
