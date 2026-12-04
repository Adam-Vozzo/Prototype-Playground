// The player's rig and drawing (ENGINE.md section 1, 4.1 "How an animal reaches the screen";
// assignment 9). Cosmetic only: it reads the pose player.ts publishes and never writes anything
// the sim reads. Node-safe (no DOM), so the player can be drawn into a DynLayer in Node.
//
// Round 1 draws the locked bit patterns of eblib.py section 12 (PLAYER_STAND, PLAYER_DIM,
// PLAYER_REST, PLAYER_CURL), copied pixel for pixel below, with the sac sizes of CREATURES.md 3.2:
//   ember (g under 0.15)   1 px O1                (PLAYER_DIM's slack sac)
//   half  (0.15 to 0.55)   2 x 2 under the chin, 3 O1 and a 1 px O2 core
//   full  (0.55 and up)    PLAYER_STAND's sac: oOOo / oOOo / oo, 6 O1 and 4 O2 (the painter wins
//                          over 3.2's "4 x 3 O1, 2 x 2 O2"; RULINGS R11: under the chin)
// Colours by eblib.put_player: body B1 (warm ink, never black), eye B4, sac O1 with an O2 core,
// and the B3 rim on back, gills and tail tip as DYN.RIM_DARK (B3 only where the backdrop is darker
// than L* 24, else B1), so the animal is found at any glow against any wall. Under the line the
// composite turns every pixel but the sac (KEEP_WET) to K1: the wet rule costs nothing here.
// The spine rig of CREATURES.md 3.1 is round 2; round 1 adds only a sac follower (f 2 Hz,
// z 0.6), a four-frame leg shuffle on the 1 px stubs, a climbing pose (PLAYER_STAND turned head
// up, belly to the wall) and the sac fading after a death.
import { DT, DYN, LIGHT, P, type DynLayer, type LampList } from '../contracts';

/* ---------- the locked patterns (eblib.py section 12), facing right ---------- */

export const PLAYER_STAND = [
  '.........gg.........',
  '..........gggrrrrr..',
  '......rrrrrr######e#',
  '..rrrr########oOOo#.',
  'tttt##########oOOo..',
  '.....##....##..oo...',
] as const;
export const PLAYER_DIM = [
  '.........gg.........',
  '..........gggrrrrr..',
  '......rrrrrr######e#',
  '..rrrr#############.',
  'tttt###########o....',
  '.....##....##.......',
] as const;
export const PLAYER_CURL = [
  '....rrrrr.....',
  '..rr#####rr...',
  '.r#########rg.',
  't####oo#####gg',
  'tt###oo###ttg.',
  '.tttttttttt...',
] as const;
export const PLAYER_REST = [
  '.........gg.........',
  '..........gggrrrr...',
  '......rrrrrr######e#',
  't.rrrr#######ooo###.',
  'tt###########oOo##..',
] as const;

/** What player.ts publishes every tick for the rig. World px; the box is the collision box. */
export type PoseName = 'stand' | 'low' | 'rest' | 'curl' | 'climb';
export interface BodyPose {
  pose: PoseName;
  facing: 1 | -1;
  side: 1 | -1;                 // climb: the side the wall or rung is on (the belly faces it)
  x0: number; y0: number;       // box left and top
  w: number; h: number;
  speed: number;                // px/s along the ground or the wall, for the leg shuffle
  air: boolean;
  glow: number;                 // the sim's glow (also the lamp)
  alive: boolean;
  deadFor: number;              // seconds since death; the sac fades over 2 s
}

/* ---------- tones and the ramp ---------- */

const T_FLESH = 1, T_RIM = 2, T_EYE = 3, T_O1 = 4, T_O2 = 5;
const RAMP = new Uint8Array(6 * 4);
const setTone = (t: number, pal: number, mode: number, param: number, bloom: number) => {
  RAMP[t * 4] = pal + 1; RAMP[t * 4 + 1] = mode; RAMP[t * 4 + 2] = param; RAMP[t * 4 + 3] = bloom;
};
setTone(T_FLESH, P.B1, DYN.INK, 0, 0);
setTone(T_RIM, P.B3, DYN.RIM_DARK, P.B1 + 1, 0);
setTone(T_EYE, P.B4, DYN.INK, 0, 0);
setTone(T_O1, P.O1, DYN.INK | DYN.KEEP_WET, 0, 170);
setTone(T_O2, P.O2, DYN.INK | DYN.KEEP_WET, 0, 255);

const CHAR_TONE: Readonly<Record<string, number>> = {
  '#': T_FLESH, r: T_RIM, g: T_RIM, t: T_RIM, e: T_EYE, o: T_O1, O: T_O2,
};

/** A pattern as a tone grid. Rim, gill and tail are one tone: put_player rims all three. */
function grid(rows: readonly string[]): { w: number; h: number; t: Uint8Array } {
  const h = rows.length, w = rows[0].length, t = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) t[y * w + x] = CHAR_TONE[rows[y][x]] ?? 0;
  return { w, h, t };
}

type Sac = 0 | 1 | 2 | 3;      // none, ember, half, full
const sacOf = (g: number): Sac => (g <= 0.001 ? 0 : g < 0.15 ? 1 : g < 0.55 ? 2 : 3);

/** Stand family (20 x 6): DIM body with the sac of each size; full is PLAYER_STAND. */
function standGrid(sac: Sac): Uint8Array {
  if (sac === 3) return grid(PLAYER_STAND).t;
  const g = grid(PLAYER_DIM).t;
  const at = (x: number, y: number, t: number) => { g[y * 20 + x] = t; };
  if (sac === 0) at(15, 4, 0);
  if (sac === 2) { at(15, 4, T_O2); at(16, 4, T_O1); at(15, 5, T_O1); at(16, 5, T_O1); }
  return g;
}
/** Rest family (20 x 5, lying: sneak, crawl, rest, death): the sac pressed between chin and floor. */
function restGrid(sac: Sac): Uint8Array {
  const g = grid(PLAYER_REST).t;
  if (sac === 3) return g;
  const at = (x: number, y: number, t: number) => { g[y * 20 + x] = t; };
  for (const [x, y] of [[13, 3], [14, 3], [15, 3], [13, 4], [14, 4], [15, 4]]) at(x, y, T_FLESH);
  if (sac === 1) at(14, 4, T_O1);
  if (sac === 2) { at(14, 3, T_O1); at(15, 3, T_O1); at(14, 4, T_O2); at(15, 4, T_O1); }
  return g;
}
/** Curl (14 x 6): asleep, the sac a slow ember (2 x 2 O1 as painted; 1 px at an ember). */
function curlGrid(sac: Sac): Uint8Array {
  const g = grid(PLAYER_CURL).t;
  if (sac >= 2) return g;
  for (const [x, y] of [[5, 3], [6, 3], [5, 4], [6, 4]]) g[y * 14 + x] = T_FLESH;
  if (sac === 1) g[4 * 14 + 5] = T_O1;
  return g;
}

/** Legs on row 5 of the stand family, cols 0-13: the locked frame, stepped out, the locked frame,
 *  tucked in. One frame every 4 ticks of walking (CREATURES.md 3.1: step 4 ticks). */
const LEGS: readonly (readonly number[])[] = [[5, 6, 11, 12], [4, 5, 12, 13], [5, 6, 11, 12], [6, 7, 10, 11]];
function setLegs(g: Uint8Array, frame: number): void {
  for (let x = 0; x < 14; x++) if (g[5 * 20 + x] === T_FLESH) g[5 * 20 + x] = 0;
  for (const x of LEGS[frame & 3]) g[5 * 20 + x] = T_FLESH;
}

/** Turn a 20 x 6 facing-right grid head up (6 x 20): row r becomes column r, so the legs (row 5)
 *  are on the right. `side` -1 mirrors it so the belly faces a wall on the left. */
function headUp(src: Uint8Array, side: 1 | -1): Uint8Array {
  const out = new Uint8Array(6 * 20);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 20; c++) {
    const x = side > 0 ? r : 5 - r, y = 19 - c;
    out[y * 6 + x] = src[r * 20 + c];
  }
  return out;
}

/* ---------- the rig ---------- */

export interface PlayerRig {
  /** Every tick, cosmetic only. */
  animate(b: BodyPose, reducedMotion: boolean): void;
  /** Once per rendered frame: the body into the dynamic layer, the organ lamp into the list. */
  draw(b: BodyPose, layer: DynLayer, lamps: LampList): void;
  /** The sac's drawn size after its follower, 0..1 (for tests). */
  readonly sac: number;
}

export function createRig(): PlayerRig {
  // Sac follower: a damped spring toward the glow, f 2 Hz, z 0.6 (CREATURES.md 3.1).
  let sac = -1, sacV = 0;
  let stride = 0, legFrame = 0;
  const W_N = 2 * Math.PI * 2, ZETA = 0.6;

  return {
    get sac() { return Math.max(0, sac); },
    animate(b, reducedMotion) {
      let target = b.alive ? b.glow : b.glow * Math.max(0, 1 - b.deadFor / 2);
      if (!b.alive && b.deadFor >= 2) target = 0;
      if (sac < 0 || reducedMotion) { sac = target; sacV = 0; }
      else {
        const a = W_N * W_N * (target - sac) - 2 * ZETA * W_N * sacV;
        sacV += a * DT;
        sac += sacV * DT;
        if (sac < 0) { sac = 0; sacV = 0; }
      }
      // Leg shuffle: one frame per 4 ticks while moving; at rest the locked frame.
      if (b.speed > 4 && !b.air) {
        stride++;
        if (stride >= 4) { stride = 0; legFrame = (legFrame + 1) & 3; }
      } else if (!b.air) { stride = 0; legFrame = 0; }
    },
    draw(b, layer, lamps) {
      const g = sac < 0 ? b.glow : sac;
      const size = sacOf(g);
      const flip = b.facing < 0;
      let tones: Uint8Array, tw: number, th: number, left: number, top: number, fx = flip;
      const right = b.x0 + b.w, feet = b.y0 + b.h;
      if (b.pose === 'climb') {
        const s = standGrid(size);
        setLegs(s, legFrame);
        tones = headUp(s, b.side); tw = 6; th = 20; fx = false;
        // 6 px of body on a 5 px box: the gills overhang on the open side, the belly stays off the wall
        left = Math.round(b.x0) - (b.side > 0 ? 1 : 0); top = Math.round(b.y0);
      } else if (b.pose === 'curl') {
        tones = curlGrid(size); tw = 14; th = 6;
        left = Math.round(b.x0 + b.w / 2 - 7); top = Math.round(feet) - th;
      } else if (b.pose === 'stand') {
        tones = standGrid(size);
        setLegs(tones, b.air ? 1 : legFrame);
        tw = 20; th = 6;
        left = flip ? Math.round(b.x0) : Math.round(right) - tw; top = Math.round(feet) - th;
      } else {
        tones = restGrid(size); tw = 20; th = 5;
        left = flip ? Math.round(b.x0) : Math.round(right) - tw; top = Math.round(feet) - th;
      }
      layer.blit(tones, tw, th, left, top, fx, RAMP);
      // The organ lamp at the sac's centre (eblib.player 'lamp').
      let sx = 0, sy = 0, n = 0;
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
        const t = tones[y * tw + x];
        if (t !== T_O1 && t !== T_O2) continue;
        sx += fx ? tw - 1 - x : x; sy += y; n++;
      }
      const lampOn = b.alive || b.deadFor < 2;
      lamps.heroOn = lampOn;
      if (n > 0) { lamps.heroX = left + sx / n + 0.5; lamps.heroY = top + sy / n + 0.5; }
      else { lamps.heroX = left + tw / 2; lamps.heroY = top + th / 2; }
      const glow = b.alive ? b.glow : b.glow * Math.max(0, 1 - b.deadFor / 2);
      lamps.heroRadius = 16 + 40 * glow;
      lamps.heroGain = LIGHT.HERO_GAIN * (b.alive ? 1 : Math.max(0, 1 - b.deadFor / 2));
    },
  };
}
