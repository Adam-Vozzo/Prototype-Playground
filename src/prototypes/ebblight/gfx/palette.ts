// The palette on the GPU side (ENGINE.md 4.1 "The 16 sub-palettes"; eblib.py sections 2 and 13):
// linear and OKLab values of the 39 colours, the 16 sub-palettes the grade snaps to, the dither
// partner rule of eblib.quantise(), and the mirror table of eblib.mirror_rows().
//
// The snap itself runs in the grade shader as a direct search over the sub-palette's members
// (at most 19 colours, nearest in OKLab, partner and share exactly as eblib.quantise computes
// them). ENGINE.md 4.1 planned 32 x 32 x 32 lookup cells per table; a 32-level grid cannot
// separate the four inks (K0 to K3 sit 6 to 9 sRGB levels apart, one cell is 8), and the darks
// are 60 % of every frame, so the search replaces the atlas. Same answer as the painter, per pixel.
import { P, PAL, LUT_COUNT, lutId } from '../contracts';

export const PAL_COUNT = PAL.length;               // 39

/** eblib.s2l on one sRGB byte. */
export function srgbToLinear(b: number): number {
  const c = b / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Linear RGB of every palette colour, 39 x 3. */
export const PAL_LINEAR: Float32Array = (() => {
  const out = new Float32Array(PAL_COUNT * 3);
  PAL.forEach((c, i) => {
    out[i * 3] = srgbToLinear(c >> 16);
    out[i * 3 + 1] = srgbToLinear((c >> 8) & 255);
    out[i * 3 + 2] = srgbToLinear(c & 255);
  });
  return out;
})();

/** eblib.oklab on linear RGB. */
export function oklab(r: number, g: number, b: number, out: Float32Array, o: number): void {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  out[o] = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  out[o + 1] = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  out[o + 2] = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
}

/** OKLab of every palette colour, 39 x 3. */
export const PAL_OKLAB: Float32Array = (() => {
  const out = new Float32Array(PAL_COUNT * 3);
  for (let i = 0; i < PAL_COUNT; i++) oklab(PAL_LINEAR[i * 3], PAL_LINEAR[i * 3 + 1], PAL_LINEAR[i * 3 + 2], out, i * 3);
  return out;
})();

/** Palette names by index ('K0' .. 'C2'). */
export const PAL_NAMES: readonly string[] = (() => {
  const n: string[] = [];
  for (const [k, v] of Object.entries(P)) n[v] = k;
  return n;
})();

const idx = (name: string): number => {
  const i = PAL_NAMES.indexOf(name);
  if (i < 0) throw new Error(`palette: no colour ${name}`);
  return i;
};
/** 'K' -> K0..K3, 'S2-S5' -> S2..S5, 'V1' -> V1. */
function expand(spec: string): number[] {
  const out: number[] = [];
  for (const part of spec.split(/[ ,]+/).filter(Boolean)) {
    const m = /^([A-Z])(\d)?(?:-[A-Z]?(\d))?$/.exec(part);
    if (!m) throw new Error(`palette: bad spec ${part}`);
    if (m[2] === undefined) { for (const n of PAL_NAMES) if (n[0] === m[1]) out.push(idx(n)); continue; }
    const a = Number(m[2]), b = m[3] === undefined ? a : Number(m[3]);
    for (let k = a; k <= b; k++) out.push(idx(`${m[1]}${k}`));
  }
  return out;
}

/** The 16 sub-palettes (ENGINE.md 4.1; membership from art bible section 2 and eblib.LUT_*).
 *  Rows: region dry, ash, den, then below the line; columns: owner NONE, GRATE, FOOD, AMBER. */
//  Round 2 (AD2, R12 "what amber shows"): under the organ's light brick and ashlar take the B ramp
//  and nothing else, as ref6_beds.py's lut_amber ('K0', 'K1' + B); iron, copper and limescale have
//  sub-palettes of their own (LUT_X below), chosen per pixel by the composite from the bake's
//  material bits.
export const SUB_SPECS: readonly (readonly [string, string, string, string])[] = [
  ['K S1 V1', 'K S', 'K V', 'K0 K1 B'],                          // dry
  ['K A1 V1', 'K A', 'K V', 'K0 K1 B'],                          // ash
  ['K S1-S2 V1-V3', 'K S1-S2', 'K V1-V3', 'K0 K1 B'],            // den (round 3, R16: the den sub-palette offers no A)
  ['K W', 'K W S1-S3', 'K W V1-V4', 'K W B1-B3'],                 // below the line
];

/** Sub-palettes past contracts' 16 (gfx/palette.ts's own; interfaces section 13): the organ's
 *  ramp per material (R12), and the upper works' water in grate light, which ref3_pumphall.py
 *  grades without S (LUT_WET_V: "the lower rows' stone is not in this room"). */
export const LUT_X = { AMBER_IRON: 16, AMBER_COPPER: 17, AMBER_SCALE: 18, WET_ASH_GRATE: 19 } as const;
export const LUT_TOTAL = 20;
const X_SPECS: Readonly<Record<number, string>> = {
  [LUT_X.AMBER_IRON]: 'K0 K1 B1-B2',      // iron: ink, with B1 or B2 at most (dark and warm). Round 3 (AD4): no K2 or K3,
                                          // which let a valve's iron go cool inside the amber pool
  [LUT_X.AMBER_COPPER]: 'K0 K1 V',        // copper takes V
  [LUT_X.AMBER_SCALE]: 'K0 K1 S',         // limescale takes S
  [LUT_X.WET_ASH_GRATE]: 'K W',           // ref-3 under the line in the shaft: no stone
};

/** Member lists of the sub-palettes, by lutId (0-15) and LUT_X (16 on). */
export const SUB_PALETTES: readonly (readonly number[])[] = (() => {
  const out: number[][] = new Array(LUT_TOTAL);
  for (let region = 0; region < 3; region++) for (let owner = 0; owner < 4; owner++) {
    out[lutId(region, owner, false)] = expand(SUB_SPECS[region][owner]);
  }
  for (let owner = 0; owner < 4; owner++) out[lutId(0, owner, true)] = expand(SUB_SPECS[3][owner]);
  for (let i = LUT_COUNT; i < LUT_TOTAL; i++) out[i] = expand(X_SPECS[i]);
  return out;
})();

/** eblib.quantise's dither-partner rule: the neighbour on the same ramp, or an ink against a
 *  ramp's dark end ('V1', 'B1', 'W1', 'W2', 'S1', 'A1'). */
const DARK_JOINS = ['V1', 'B1', 'W1', 'W2', 'S1', 'A1'];
export function mayPair(a: number, b: number): boolean {
  if (a === b) return false;
  const na = PAL_NAMES[a], nb = PAL_NAMES[b];
  const same = na[0] === nb[0] && Math.abs(Number(na[1]) - Number(nb[1])) === 1;
  const dj = (na[0] === 'K' && DARK_JOINS.includes(nb)) || (nb[0] === 'K' && DARK_JOINS.includes(na));
  return same || dj;
}

/** Bit sets for the shader: member bits per sub-palette and partner bits per colour, as
 *  (low 32, high 32) pairs. */
export function subPaletteBits(): Uint32Array {
  const out = new Uint32Array(LUT_TOTAL * 2);
  SUB_PALETTES.forEach((m, i) => { for (const c of m) out[i * 2 + (c >> 5)] |= 1 << (c & 31); });
  return out;
}
export function partnerBits(): Uint32Array {
  const out = new Uint32Array(PAL_COUNT * 2);
  for (let a = 0; a < PAL_COUNT; a++) for (let b = 0; b < PAL_COUNT; b++) if (mayPair(a, b)) out[a * 2 + (b >> 5)] |= 1 << (b & 31);
  return out;
}

/** The palette strip: 64 x 1 RGBA8, sRGB, index i at texel i. */
export function paletteStrip(): Uint8Array {
  const out = new Uint8Array(64 * 4);
  PAL.forEach((c, i) => { out[i * 4] = c >> 16; out[i * 4 + 1] = (c >> 8) & 255; out[i * 4 + 2] = c & 255; out[i * 4 + 3] = 255; });
  return out;
}

/* ---------- the grade's numbers (eblib.py section 13 and the frame scripts' stage 9) ---------- */

export const GRADE = {
  DEAD_ZONE: 0.44,                  // eblib.grade dz: dither only in the middle of a pair
  HALO_NEAR: 0.30,                  // eblib.halo near=(1.0, 0.30): sigma 1 px
  HALO_FAR: 0.16,                   // far=(3.0, 0.16): sigma 3 px
  // emission strength per bloom class (eblib.flora_emission k_dim, k_mid, k_hot; actor_emission)
  EMIT_E1: 0.60, EMIT_E2: 0.55, EMIT_E3: 1.0,
  DYN_BLOOM_DIV: 170,               // a dynamic glow's bloom byte / 170: 255 is the sac's 1.5 (eblib O1 x 1.5)
  MIRROR_K: 0.62,                   // eblib.wet_rule: a mirrored pixel is the source x 0.62
  MIRROR_MIN: 0.05,                 // only sources brighter than this streak
  MIRROR_DEPTH: 18,                 // wet_rule's mirror_depth (ENGINE.md 4.2 item 9 said 22; the painter wins)
  MIRROR_SQUASH: 2.0,
  MIRROR_SEED: 3,
  MIRROR_KEEP: 0.25,                // a mirror row shows where its weight is over this
  SPECK_RATE: 0.008,                // ref-1: hash > 0.992 on band W3 or lighter, 3 px or more under the line
  SPECK_DEPTH: 3,
} as const;

/** eblib.mirror_rows as a table, one entry per row under the line (dy = 1 .. depth):
 *  [source rows above the line (line - 1 - this), 1 px slip, keep (0 on every fourth row), weight]. */
export function mirrorTable(depth: number = GRADE.MIRROR_DEPTH): Float32Array {
  const out = new Float32Array(32 * 4);
  for (let dy = 1; dy <= depth && dy < 32; dy++) {
    const o = dy * 4;
    out[o] = Math.round(dy * GRADE.MIRROR_SQUASH);
    out[o + 1] = Math.round(1.4 * Math.sin(dy * 1.3 + GRADE.MIRROR_SEED));
    out[o + 2] = dy % 4 === 3 ? 0 : 1;
    out[o + 3] = 1 - dy / (depth + 1);
  }
  return out;
}

/* ---------- a CPU snap, for tools and tests: the same search the grade shader does ---------- */

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number): number => (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
export const ripple = (x: number, y: number): number => (BAYER4[(y & 3) * 4 + ((((x + ((y >> 1) & 1)) >> 1)) & 3)] + 0.5) / 16;

const labTmp = new Float32Array(3);
/** eblib.quantise for one pixel: linear RGB in, palette index out. */
export function snapPixel(r: number, g: number, b: number, lut: number, thr: number, dz: number): number {
  oklab(Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b)), labTmp, 0);
  const m = SUB_PALETTES[lut];
  let i1 = -1, d1 = Infinity;
  for (const c of m) {
    const dx = labTmp[0] - PAL_OKLAB[c * 3], dy = labTmp[1] - PAL_OKLAB[c * 3 + 1], dw = labTmp[2] - PAL_OKLAB[c * 3 + 2];
    const d = dx * dx + dy * dy + dw * dw;
    if (d < d1) { d1 = d; i1 = c; }
  }
  if (dz >= 0.5) return i1;
  let i2 = -1, d2 = Infinity;
  for (const c of m) {
    if (!mayPair(i1, c)) continue;
    const dx = labTmp[0] - PAL_OKLAB[c * 3], dy = labTmp[1] - PAL_OKLAB[c * 3 + 1], dw = labTmp[2] - PAL_OKLAB[c * 3 + 2];
    const d = dx * dx + dy * dy + dw * dw;
    if (d < d2) { d2 = d; i2 = c; }
  }
  if (i2 < 0) return i1;
  let num = 0, den = 1e-12;
  for (let k = 0; k < 3; k++) {
    const s = PAL_OKLAB[i2 * 3 + k] - PAL_OKLAB[i1 * 3 + k];
    num += (labTmp[k] - PAL_OKLAB[i1 * 3 + k]) * s;
    den += s * s;
  }
  let t = Math.min(0.5, Math.max(0, num / den));
  t = Math.min(1, Math.max(0, (t - dz) / (0.5 - dz))) * 0.5;
  return t > thr ? i2 : i1;
}
