// GLSL shared by the composite, bloom and grade programs (ENGINE.md 3.2, 4.1, 4.2): the header,
// eblib's lattice hash and value noise in world pixels, the Bayer and ripple matrices, band
// cutting, colour (luminance, OKLab, tonemap, the palette as constant arrays), the LIGHT table of
// contracts.ts, and THE WET RULE: eblib.wet_water() ported as one table (WET) and one rule
// (wetRule, with its terms wetTank, wetSurface, wetLight, wetSteps).
import { FOOD_H, FOOD_W, H, LIGHT, PAL, W } from '../../contracts';
import { LUT_TOTAL, LUT_X, PAL_COUNT, PAL_LINEAR, PAL_OKLAB, partnerBits, subPaletteBits } from '../palette';

const f = (v: number): string => {
  const s = Number.isInteger(v) ? v.toFixed(1) : String(v);
  return s.includes('e') ? v.toFixed(8) : s;
};
const vec3s = (a: Float32Array, n: number) => Array.from({ length: n }, (_, i) => `vec3(${f(a[i * 3])}, ${f(a[i * 3 + 1])}, ${f(a[i * 3 + 2])})`).join(',\n  ');
const uvec2s = (a: Uint32Array, n: number) => Array.from({ length: n }, (_, i) => `uvec2(${a[i * 2] >>> 0}u, ${a[i * 2 + 1] >>> 0}u)`).join(', ');
const arr = (a: readonly number[]) => `float[${a.length}](${a.map(f).join(', ')})`;
const v3 = (a: readonly number[]) => `vec3(${a.map(f).join(', ')})`;

/** THE WET RULE's numbers: eblib.wet_water() and what it calls (water_light, water_ramp,
 *  tank_weight, tank_hold, tank_surface, tank_steps, wet_layers, wet_rule), RULINGS R3 and
 *  ART_BIBLE.md section 6. One rule continuous in the depth `d` under the line and in the height
 *  `h` of the water column: tau = smoothstep(h, SHEET_H, TANK_H) takes it from ref-1's sheet to
 *  ref-2's tank. Every term moves band edges; the layer steps come up from the bed as level edges
 *  (tank_steps), never dithered across a layer. This table and wetRule() below are the only port.
 *
 *  Round 2 polish (RULINGS R15, "every light stops at the line"). Two things differ from the
 *  painter, both by ruling:
 *  - No pool reaches under the line, so the painter's `food01` (a banded pool turning the water
 *    V1-V3) is gone. Food under water is a level 0..3 the composite finds from the emitters
 *    themselves: 3 beside an emitter (the 1 px halo of lit water), 2 and 1 on the solid a colony
 *    grows on, 2 and 3 px out. It still shows only where it is at least as bright as the band.
 *  - The tank's own light (`hold`, the far halls' baked scalar; "a room may bake its own") counts
 *    its depth from the pool's lid when the body's level stands above it (`dT`, from the pipeline's
 *    tank origin), so a room flooded past its soffit keeps ref-2's bands under the lid instead of
 *    sinking to W2. What the line itself gives (skin, S(x)) still dies with the real depth `d`. */
export const WET = {
  SHEET_H: 25, TANK_H: 40,                          // tank_weight: smoothstep of the column height, px
  SKIN: 0.10, SKIN_D: 6,                            // water_light: base x e^(-d/6)
  LINE: 0.42, LINE_D: 10,                           //   + S x 0.42 x e^(-d/10)
  SHAFT: 0.25, SHAFT_D: 40,                         //   + grate x 0.25 x e^(-d/40)
  TANK: 1.5, TANK_D: 40, TANK_CAP: 0.70, TANK_FLOOR: 0.09,   // + tau x min(1.5 e^(-d/40), 0.70), at least 0.09 tau
  SURFACE: 0.30,                                    // tank_surface: S + 0.30 tau, wherever S is used
  CUTS: [0.07, 0.22, 0.45, 0.75],                   // water_ramp: W1 | W2 W3 W4 W5
  EDGE: 0.05, EDGE_PX: 3,                           // ripple-dithered band edges, 3 rows at most
  // (the painter's food01 term, food x lerp(e^(-d/16), 1, tau) cut at 0.10, 0.28, 0.55, is gone: R15)
  MURK_WALL: [0.72, 0.42], MURK_MACHINE: [0.80, 0.30],   // [sheet, tank] (MURK_SHEET, MURK_TANK); far halls 1.0
  TINT: [0.5, 0.85, 0.9],                           // what shows of a lit surface behind the water
  STEP_WALL: 3, STEP_MACHINE: 4, STEP_FAR_NEAR: 2, STEP_FAR: 1,   // TANK_STEPS: far step 0 -> 2, 1-2 -> 1, 3+ -> 0
  STEP_DITHER_ROWS: 3,                              // tank_steps: RIPPLE x min(1, 3 k / h) breaks each step edge
  RING: 0.45, BED: 0.85,                            // solids: ring 0 max(water x 0.45, K1); bed top max(water x 0.85, W2)
  // R15 "a machine under water keeps its drawing" (wetDraw): the machine's wet ramp is K1 V1 V2, as
  // ref-2 paints the volute (its casing: V1 36 %, V2 22 %, K1 14 % of the pixels). The step is read
  // from what the bake holds: the albedo's linear luminance and the height (eblib units).
  DRAW_IRON_CUT: 0.058,                             // iron darker than 0.46 x the plate colour: a groove, a split line, a shaded belly edge (K1)
  DRAW_IRON_UP: 0.14, DRAW_UP_H: 1.9,               // iron this bright and this proud: a rib, a rim, a flange, a bolt head (V2); else plate (V1)
  DRAW_COPPER: [0.256, 0.153],                      // a pipe's base luminance: [tidal COL.COPPER, the drowned row's darker run] (props.ts pipe)
  DRAW_COPPER_CUT: 0.75, DRAW_COPPER_UP: 1.25,      // x the base: the shaded belly (K1) and the lit top fifth (V2); between them V1
  DRAW_FLANGE_H: 2.4,                               // a copper flange stands this proud (materials.flange: 2.6): V2
} as const;

/** The constants and helpers every program starts with. */
export function common(): string {
  const sub = subPaletteBits(), part = partnerBits();
  return `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
const int W = ${W}, H = ${H};
const vec2 FOODSZ = vec2(${f(FOOD_W)}, ${f(FOOD_H)});
const int NPAL = ${PAL_COUNT};

/* ---------- palette (contracts PAL; gfx/palette.ts) ---------- */
const vec3 PAL[${PAL_COUNT}] = vec3[${PAL_COUNT}](
  ${vec3s(PAL_LINEAR, PAL_COUNT)});
const vec3 PALS[${PAL_COUNT}] = vec3[${PAL_COUNT}](
  ${PAL.map((c) => `vec3(${f((c >> 16) / 255)}, ${f(((c >> 8) & 255) / 255)}, ${f((c & 255) / 255)})`).join(',\n  ')});
const vec3 PLAB[${PAL_COUNT}] = vec3[${PAL_COUNT}](
  ${vec3s(PAL_OKLAB, PAL_COUNT)});
const uvec2 SUBP[${LUT_TOTAL}] = uvec2[${LUT_TOTAL}](${uvec2s(sub, LUT_TOTAL)});
const int LUT_AMBER_IRON = ${LUT_X.AMBER_IRON}, LUT_AMBER_COPPER = ${LUT_X.AMBER_COPPER}, LUT_AMBER_SCALE = ${LUT_X.AMBER_SCALE}, LUT_WET_ASH_GRATE = ${LUT_X.WET_ASH_GRATE};
const uvec2 PART[${PAL_COUNT}] = uvec2[${PAL_COUNT}](${uvec2s(part, PAL_COUNT)});
const int K0 = 0, K1 = 1, K2 = 2, K3 = 3, S1 = 4, B1 = 14, W1 = 30, W2 = 31, W5 = 34, T1 = 35, T2 = 36;

/* ---------- LIGHT (contracts section 6) ---------- */
const vec3 L_AMBIENT = ${v3(LIGHT.AMBIENT)};
const vec3 L_STONE = ${v3(LIGHT.STONE)};
const vec3 L_ASH = ${v3(LIGHT.ASH)};
const vec3 L_FOOD = ${v3(LIGHT.FOOD)};
const vec3 L_AMBER = ${v3(LIGHT.AMBER)};
const float L_SAT[4] = ${arr(LIGHT.SAT)};
const float L_CAP[4] = ${arr(LIGHT.CAP)};
const float POOL_CUTS[5] = ${arr(LIGHT.POOL_CUTS)};
const float POOL_VALS[5] = ${arr(LIGHT.POOL_VALS)};
const float HERO_CUTS[5] = ${arr(LIGHT.HERO_CUTS)};
const float HERO_VALS[5] = ${arr(LIGHT.HERO_VALS)};
const float GUT_CUTS[2] = ${arr(LIGHT.GUT_CUTS)};
const float GUT_VALS[2] = ${arr(LIGHT.GUT_VALS)};
const float OWN_CLOSE = ${f(LIGHT.OWN_CLOSE)};
const float WOBBLE_PX = ${f(LIGHT.WOBBLE_PX)};

/* ---------- eblib section 4: the lattice hash, value noise ---------- */
uint hashU32(int ix, int iy, uint seed) {
  uint h = uint(ix) * 374761393u + uint(iy) * 668265263u + seed * 2246822519u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return h ^ (h >> 16u);
}
float hash01(int ix, int iy, uint seed) { return float(hashU32(ix, iy, seed)) / 4294967295.0; }
float vnoise(vec2 q, uint seed) {
  vec2 i = floor(q), t = q - i;
  t = t * t * (3.0 - 2.0 * t);
  int x0 = int(i.x), y0 = int(i.y);
  float a = hash01(x0, y0, seed), b = hash01(x0 + 1, y0, seed);
  float c = hash01(x0, y0 + 1, seed), d = hash01(x0 + 1, y0 + 1, seed);
  return a + (b - a) * t.x + (c - a) * t.y + (a - b - c + d) * t.x * t.y;
}

/* ---------- eblib section 3: dither and bands ---------- */
const float B4[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float bayer(ivec2 p) { return (B4[(p.y & 3) * 4 + (p.x & 3)] + 0.5) / 16.0; }
float ripple(ivec2 p) { return (B4[(p.y & 3) * 4 + (((p.x + ((p.y >> 1) & 1)) >> 1) & 3)] + 0.5) / 16.0; }
/** eblib.bands: the dithered field value; e = min(edge, |grad| x px x 0.5) (px <= 0: e = edge). */
float bandQ(float v, float thr, float edge, float grad, float px) {
  float e = px > 0.0 ? min(edge, grad * px * 0.5) : edge;
  return v + (thr - 0.5) * e * 2.0;
}
float cut5(float q, float c[5], float v[5]) { float o = 0.0; for (int i = 0; i < 5; i++) if (q >= c[i]) o = v[i]; return o; }
float cut2(float q, float c[2], float v[2]) { float o = 0.0; for (int i = 0; i < 2; i++) if (q >= c[i]) o = v[i]; return o; }

/* ---------- colour ---------- */
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 desat(vec3 c, float s) { float g = lum(c); return vec3(g) + (c - vec3(g)) * s; }
vec3 capLum(vec3 c, float cap) { return c * min(1.0, cap / (lum(c) + 1e-9)); }
vec3 s2l(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 l2s(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 oklab(vec3 c) {
  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;
  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;
  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  l = pow(max(l, 0.0), 1.0 / 3.0); m = pow(max(m, 0.0), 1.0 / 3.0); s = pow(max(s, 0.0), 1.0 / 3.0);
  return vec3(0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
              1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
              0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s);
}
/** eblib.tonemap: luminance tonemap, hue kept. */
vec3 tonemap(vec3 c) { c = max(c, 0.0); float l = lum(c); return clamp(c * ((1.0 - exp(-l)) / (l + 1e-9)), 0.0, 1.0); }

/* ---------- the hdr target's coding (tier C without float targets: square root in RGBA8) ---------- */
uniform int u_hdrCode;
vec4 hdrEnc(vec4 c) { return u_hdrCode == 1 ? vec4(sqrt(clamp(c.rgb * 0.5, 0.0, 1.0)), clamp(c.a * 0.5, 0.0, 1.0)) : c; }
vec4 hdrDec(vec4 e) { return u_hdrCode == 1 ? vec4(e.rgb * e.rgb * 2.0, e.a * 2.0) : e; }

/* ---------- meta (composite -> grade) ---------- */
// r = sub-palette id, g = exact palette index + 1, b = flags, a = water band
const int MF_WET = 1, MF_FLAT = 2, MF_RIPPLE = 4, MF_NOBLOOM = 8, MF_MIRROR = 16, MF_SPECK = 32, MF_DEBUG = 64, MF_EMIT = 128;

/* ---------- THE WET RULE (RULINGS R3; eblib.wet_water; ENGINE.md 4.2 items 3 to 5): one table, one rule ---------- */
const float WET_SHEET_H = ${f(WET.SHEET_H)}, WET_TANK_H = ${f(WET.TANK_H)};
const float WET_SKIN = ${f(WET.SKIN)}, WET_SKIN_D = ${f(WET.SKIN_D)}, WET_LINE = ${f(WET.LINE)}, WET_LINE_D = ${f(WET.LINE_D)};
const float WET_SHAFT = ${f(WET.SHAFT)}, WET_SHAFT_D = ${f(WET.SHAFT_D)};
const float WET_TANK = ${f(WET.TANK)}, WET_TANK_D = ${f(WET.TANK_D)}, WET_TANK_CAP = ${f(WET.TANK_CAP)}, WET_TANK_FLOOR = ${f(WET.TANK_FLOOR)};
const float WET_SURFACE = ${f(WET.SURFACE)};
const float WET_CUTS[4] = ${arr(WET.CUTS)};
const float WET_EDGE = ${f(WET.EDGE)}, WET_EDGE_PX = ${f(WET.EDGE_PX)};
const vec2 WET_MURK_WALL = vec2(${f(WET.MURK_WALL[0])}, ${f(WET.MURK_WALL[1])});
const vec2 WET_MURK_MACHINE = vec2(${f(WET.MURK_MACHINE[0])}, ${f(WET.MURK_MACHINE[1])});
const vec3 WET_TINT = ${v3(WET.TINT)};
const float WET_STEP_WALL = ${f(WET.STEP_WALL)}, WET_STEP_MACHINE = ${f(WET.STEP_MACHINE)};
const float WET_STEP_FAR_NEAR = ${f(WET.STEP_FAR_NEAR)}, WET_STEP_FAR = ${f(WET.STEP_FAR)};
const float WET_STEP_DITHER_ROWS = ${f(WET.STEP_DITHER_ROWS)};
const float WET_RING = ${f(WET.RING)}, WET_BED = ${f(WET.BED)};
const int WK_WALL = 0, WK_MACHINE = 1, WK_FAR = 2, WK_RING = 3, WK_BED = 4;

/** tau, 0..1 (eblib.tank_weight): smoothstep of the column's water height from sheet to tank. */
float wetTank(float colH) { return smoothstep(WET_SHEET_H, WET_TANK_H, colH); }
/** S(x) of a tank (eblib.tank_surface): the lit tank lights its own line. */
float wetSurface(float S, float tank) { return S + WET_SURFACE * tank; }
/** The water's own light (eblib.water_light + tau x tank_hold, floored). \`d\` is the depth under
 *  the line (or under the body's level where no line shows): the skin and S(x) die with it. \`dT\`
 *  is the depth the tank's light and the shaft count: \`d\`, or the depth under the pool's lid when
 *  the level stands above it (R15: lit water is what a flood is made of). */
float wetLight(float d, float dT, float S, float grateOn, float tank) {
  float wl = WET_SKIN * exp(-d / WET_SKIN_D) + S * WET_LINE * exp(-d / WET_LINE_D) + grateOn * WET_SHAFT * exp(-dT / WET_SHAFT_D);
  wl += tank * min(WET_TANK * exp(-dT / WET_TANK_D), WET_TANK_CAP);
  return max(wl, tank * WET_TANK_FLOOR);
}
/** eblib.tank_steps: bands a layer has dropped. floor(k x clamp(2 tau - 1 + d / h, 0, 1)), its
 *  edge broken by the ripple matrix over 3 rows at most: level edges climbing from the bed. */
float wetSteps(float k, float tank, float d, float colH, float thr) {
  float h = max(colH, 1.0);
  float t = clamp(2.0 * tank - 1.0 + clamp(d / h, 0.0, 1.0), 0.0, 1.0);
  return floor(k * t + thr * min(1.0, WET_STEP_DITHER_ROWS * k / h));
}
/** R15, "a machine under water keeps its drawing": the step of the machine's wet ramp a pixel of
 *  iron or copper is drawn in once the tank has made it ink. 0: K1 (a groove, a cut line, a pipe's
 *  belly), 1: V1 (plate), 2: V2 (a rib, a rim, a flange, a bolt head). -1: not a machine's metal
 *  (masonry and piers stay ink with faint courses, as the rule above paints them). \`la\` is the
 *  albedo's linear luminance, \`h\` its height in eblib units; no light enters. */
int wetDraw(float la, float h, bool iron, bool copper, bool drowned) {
  if (copper) {
    float rel = la / (drowned ? ${f(WET.DRAW_COPPER[1])} : ${f(WET.DRAW_COPPER[0])});
    return h >= ${f(WET.DRAW_FLANGE_H)} || rel >= ${f(WET.DRAW_COPPER_UP)} ? 2 : rel < ${f(WET.DRAW_COPPER_CUT)} ? 0 : 1;
  }
  if (!iron) return -1;
  return la < ${f(WET.DRAW_IRON_CUT)} ? 0 : (la >= ${f(WET.DRAW_IRON_UP)} && h >= ${f(WET.DRAW_UP_H)}) ? 2 : 1;
}
/** THE WET RULE for one pixel under the line (eblib.wet_water). \`behind\` is the surface behind
 *  the water (linear; since R15 it carries the ambient floor only), \`kind\` one of WK_*, \`farStep\`
 *  the far-hall step (mark.g), \`tank\` tau, \`d\` the depth under the (lifted) line, \`colH\` the
 *  column height, \`wl\` the water light (wetLight) with its gradient, \`fb\` the food level 0..3
 *  (R15: from the emitters beside the pixel, never from a pool), \`thr\` the ripple threshold.
 *  Returns the colour, the band it shows (0..4): the band in front for a solid's edge, \`lev\` (the
 *  band after the layer's step) for a layer, which is what the specks key on; and \`fed\`: the V
 *  level 1..3 the pixel shows flat (the caller writes it as an exact colour), 0 for none. Inner
 *  solids (section ink, hatch: MARK.KEEP_WET) keep their exact pixels, as wet_water(hatch=...). */
vec3 wetRule(vec3 behind, int kind, int farStep, float tank, float d, float colH, float wl, float gWl, int fb, float thr, out int band, out int fed) {
  float q = bandQ(clamp(wl, 0.0, 1.0), thr, WET_EDGE, gWl, WET_EDGE_PX);
  int b = 0;
  for (int i = 0; i < 4; i++) if (q >= WET_CUTS[i]) b = i + 1;
  // solids stand in the band in front (no step), turned V1-V3 where food light is as bright
  vec3 water = PAL[30 + b];
  band = b;
  fed = 0;
  if (kind == WK_RING || kind == WK_BED) {
    if (fb > 0 && b < fb + 1) { fed = fb; return PAL[20 + fb]; }
    return kind == WK_RING ? max(water * WET_RING, PAL[K1]) : max(water * WET_BED, PAL[W2]);
  }
  // a layer behind the water: the band stepped down by its steps, brought up from the bed
  float k = kind == WK_MACHINE ? WET_STEP_MACHINE : kind == WK_WALL ? WET_STEP_WALL
          : farStep == 0 ? WET_STEP_FAR_NEAR : farStep <= 2 ? WET_STEP_FAR : 0.0;
  int lev = clamp(b - int(wetSteps(k, tank, d, colH, thr)), 0, 4);
  band = lev;
  if (fb > 0 && lev < fb + 1) { fed = fb; return PAL[20 + fb]; }
  vec3 layered = PAL[30 + lev];
  float murk = kind == WK_FAR ? 1.0 : kind == WK_MACHINE ? mix(WET_MURK_MACHINE.x, WET_MURK_MACHINE.y, tank)
             : mix(WET_MURK_WALL.x, WET_MURK_WALL.y, tank);
  return behind * (1.0 - murk) * WET_TINT + layered * murk;
}
`;
}
