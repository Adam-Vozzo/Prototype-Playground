// Pass 1, the composite (ENGINE.md 3.2 pass 1, 4.1, 4.2): one fragment per room pixel, top row
// first in its targets. It lights the baked G-buffer with the four light families (ambient floor,
// grate shaft, food pools and gut lamps, the organ lamp), decides hue ownership, lights solid rims
// from the air, applies the dry and wet rules, writes the tide line and the exact pixels, and
// lays the dynamic layer over it. Outputs: hdr (lit linear colour or the exact colour's linear
// value; a = bloom source strength) and meta (sub-palette id, exact index + 1, flags, water band).
// Ports: eblib lamp, organ_lamp, small_lamp, relief, wobble, bands, desat, own, light_families,
// air_field, rim_gather, section_cut's rim, caustics, water_body, wet_rule, row_wobble, tide_line,
// wet_band; ref1_gallery.py stages 5 to 8.
//
// Round 2 polish (RULINGS R15): EVERY light stops at the line, not only the organ's. Above the
// line a pool lands on brick, iron and copper as before. Under it nothing lands on anything: the
// surface behind the water carries the ambient floor alone, no pool turns the water green, and no
// lamp, gut or shaft lights a wall there. A food emitter under water is its own pixels, a 1 px
// halo of lit water (V3) and a tint on the solid it grows on that dies in 3 px (V3, V2, V1):
// floraNear() finds them from the emitters themselves, static and drawn. A far layer takes no
// light at all (its light factor is 0 in the bake). The shaft keeps its one flat band in the
// water (the wet rule's own term) and the organ its halo (R12).
//
// Round 3 (RULINGS R16):
// - ONE OWNER PER PIXEL. The owner is decided from the lights' FLAT levels (their banded
//   intensities, before albedo, relief and caps), amber winning inside its own pool. The old rule
//   compared lit luminances per pixel and dithered where two were close, so two level lights
//   flipped per pixel over a whole plateau (r10, r30: a speckled field 24 x 33 px). Now the border
//   between two lights is a contour of banded fields: a line.
// - A HALO IS DRAWN ON OPEN WATER ONLY. floraNear(): the layer a colony grows on takes V2 then V1
//   (never the halo's V3); the halo (V3, one pixel) is for a pixel of another layer beside the
//   emitter. A bead on a thread gives V2 (two steps under its beads).
// - THE LINE IS DRAWN OVER A GRATING'S RAIL: a thin fixture (layer SOLID outside the play-plane
//   solid: rail, bars, rungs, chain) does not break the tide line.
// - THE PLAYER UNDER WATER LIES ON LIT WATER: the halo's radius has a floor (pipeline.ts HALO_MIN).
// - DENS. The bore does not leak light: the organ's lamp is blocked by a bore's block (u_bore, found
//   in the bake by pipeline.ts), so a den's lamp lights the den and not the shaft wall beyond, and
//   the bore's verdigris takes none. Inside the amber pool an exact cool ink of a den or a machine
//   goes to the amber owner's ramp (K2 -> B1, K3 -> B2); no A shows in a den region.
import { DYN, GEOM, LAYER, MARK, REGION } from '../../contracts';
import { GRADE } from '../palette';
import { common } from './common';

/** Numbers of the composite that are the painters' and not in LIGHT (ref1_gallery.py stage 5). */
export const COMPOSITE = {
  // sh_wall x 1.2 in ref-1 and ref-3, x 1.1 in ref-2. Round 3 (AD6): the stone light of the tidal and
  // drowned rows takes ref-2's 1.1 (r11 at mid tide stood at 3.4 % above L* 50, most of it S4 and S5 in
  // the shaft; the flood row allows 3); the upper works' ash light keeps 1.2. pipeline.ts sets u_grateGain.
  GRATE_GAIN: 1.1, GRATE_GAIN_ASH: 1.2,
  POOL_WOBBLE: 0.012,                // pool(wob=0.012): seam pools; the gate's 0.006
  HERO_WOBBLE: 0.04,                 // organ_lamp(wob=0.04, seed=5)
  HERO_SEED: 5, POOL_SEED: 3, CAUSTIC_GATE_SEED: 11, WETBAND_SEED: 7, SPECK_SEED: 302,
  // relief(k, lo, hi). Round 3 (AD6): the amber's and the grate's highlights stop at 1.6 and 1.4 (the
  // painters' 1.9 carried r11 at mid tide to 3.4 % above L* 50 in B5, S4 and S5; the flood row allows 3)
  REL_AMBER: [0.8, 0.35, 1.4], REL_FOOD: [1.1, 0.3, 2.3], REL_GRATE: [0.7, 0.35, 1.4],
  CAST_SHADOW: 0.3,                  // the wall in the machine's shadow from the lamp (art bible 4)
  CAST_HEIGHT: 2.0,                  // a machine pixel this proud (eblib units) casts it; thin parts are lower
  RIM_COLOUR: [0.36, 0.36, 0.33], RIM_LEVELS: [1.0, 0.3], RIM_TOP: 1.5, RIM_CAP: 0.30, RIM_REACH: 2.0,
  CAUSTIC_REACH: 20, CAUSTIC_GAIN: 1.3, CAUSTIC_FLOOR: 0.2,
  LINE_LIT: 0.40, LINE_GLINT: 0.95,
  WETBAND_K: 0.7,
  SHADOW_K: 0.5,                     // an animal's shadow in grate light
  SLIP_SEED: 401, SLIP_SHARE: 0.14,  // ref2_cistern.slip_rows: hash(y // 2, ., 401) > 0.86 -> +1, < 0.14 -> -1
  RIM_DARK_Y: 0.0409,                // L* 24 as luminance: RIM_DARK shows its colour on darker backdrops
  // R15: food under the line. Offsets round a wet pixel, nearest first: 8 at 1 px (the halo of lit
  // water, and the first ring of the tint), 12 at 2 px, 8 at 3 px (the tint on the colony's own solid).
  FLORA_RING: [8, 20, 28],
  BEAM_TAPER: 0.2,                   // a 30 px shaft is gone 75 px down, as the painter's beam is
  // R16, one owner per pixel: the weight of the food light's flat level (the luminance of LIGHT.FOOD)
  // and of the amber's. At 0.8 x gain 3 the amber's second band and everything inside it beat every
  // food band but the hot one at a head, so "amber wins inside its own pool" and food keeps the
  // amber's outermost band where it is V3 or more. (0.503, what a brick keeps of the amber's
  // luminance, left a V4 blob 20 px tall inside r10's pool.)
  OWN_FOOD: 0.998, OWN_AMBER: 0.8,
} as const;

/** R15: the pixels within 3 px, nearest ring first (Chebyshev 1; then 2 without its corners; then
 *  the corners and the four at 3). */
const FLORA_NEAR: readonly (readonly [number, number])[] = [
  [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1],
  [-2, 0], [2, 0], [0, -2], [0, 2], [-2, -1], [2, -1], [-2, 1], [2, 1], [-1, -2], [1, -2], [-1, 2], [1, 2],
  [-2, -2], [2, -2], [-2, 2], [2, 2], [-3, 0], [3, 0], [0, -3], [0, 3],
];

const C = COMPOSITE;
const f = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

export function compositeFS(): string {
  return `${common()}
uniform sampler2D u_alb, u_geom, u_light, u_mark, u_food0, u_food1, u_food2, u_pool;
uniform sampler2D u_dyn, u_cols, u_wtile, u_caus;
uniform ivec2 u_origin;          // world px of the room's top-left corner
uniform int u_fx;                // fxStep
uniform int u_tier;              // 0 A, 1 B, 2 C
uniform int u_view;              // debug view (pipeline.ts VIEWS)
uniform int u_sw;                // light switches, bits: ambient grate food organ guts bloom caustics mirror snap
uniform vec3 u_grateCol;
uniform float u_grateGain;       // COMPOSITE.GRATE_GAIN, or GRATE_GAIN_ASH in ash light
uniform ivec2 u_shadowOff;
uniform vec4 u_hero;             // room px x, y, radius, gain (gain 0 = off, and 0 while the organ is under water)
uniform vec4 u_halo;             // round 2 (R12): the submerged organ's halo: room px x, y, radius, on
uniform vec4 u_bore[2];          // round 3: the bores' blocks, room px x0, y0, x1, y1 (x1 exclusive): the organ's light does not pass one
uniform int u_boreN;
uniform float u_ambDec;          // light.r byte -> ambient: 1 / the room's code (AD3: the drowned row is coded apart)
uniform float u_ambUnder;        // the ambient under the line: x 0.35 in the drowned row (ref-2, ref-6), else 1
uniform vec4 u_small[12];        // room px x, y, radius, gain
uniform int u_smallN;
uniform vec4 u_gain[3];          // group gains 0..11
uniform vec4 u_bio[16];          // site biomass 0..63
layout(location = 0) out vec4 o_hdr;
layout(location = 1) out vec4 o_meta;

const int SW_AMB = 1, SW_GRATE = 2, SW_FOOD = 4, SW_ORGAN = 8, SW_GUTS = 16, SW_CAUS = 64;
bool sw(int b) { return (u_sw & b) != 0; }

ivec2 clampP(ivec2 q) { return clamp(q, ivec2(0), ivec2(W - 1, H - 1)); }
vec4 G(ivec2 q) { return texelFetch(u_geom, clampP(q), 0); }
float sdAt(ivec2 q) { return texelFetch(u_geom, clampP(q), 0).b * 255.0 - 128.0; }
int layerOf(vec4 g) { return int(g.a * 255.0 + 0.5) & ${GEOM.LAYER_MASK}; }
float heightAt(ivec2 q) { return texelFetch(u_alb, clampP(q), 0).a * 255.0 / 64.0; }
float grateAt(ivec2 q) { return texelFetch(u_light, clampP(q), 0).g; }
bool waterTile(ivec2 q) {
  if (q.x < 0 || q.x >= W || q.y < 0 || q.y >= H) return false;
  return texelFetch(u_wtile, q / 5, 0).r > 0.0;
}

/** R15: a food emitter that shows at q: baked flora (an exact E pixel of a site) over its
 *  threshold. \`lay\` is the layer it stands on. */
const ivec2 FLORA_NB[28] = ivec2[28](${FLORA_NEAR.map(([x, y]) => `ivec2(${x}, ${y})`).join(', ')});
bool floraAt(ivec2 q, out int lay) {
  lay = -1;
  if (q.x < 0 || q.y < 0 || q.x >= W || q.y >= H) return false;
  vec4 m = texelFetch(u_mark, q, 0) * 255.0;
  int ex = int(m.r + 0.5) - 1;
  if (ex < 26 || ex > 29 || (int(m.a + 0.5) & ${MARK.FAR_STEP}) != 0) return false;
  int s = int(m.g + 0.5);
  if (s > 0 && u_bio[(s - 1) >> 2][(s - 1) & 3] * 255.0 < m.b) return false;
  lay = layerOf(texelFetch(u_geom, q, 0));
  return true;
}
/** R15: a drawn food emitter at q (a bead on a thread, a gut window): an E pixel of the dynamic
 *  layer that keeps its colour under the line. */
bool beadAt(ivec2 q) {
  if (q.x < 0 || q.y < 0 || q.x >= W || q.y >= H) return false;
  vec4 d = texelFetch(u_dyn, q, 0) * 255.0;
  int ix = int(d.r + 0.5) - 1;
  return ix >= 26 && ix <= 29 && (int(d.g + 0.5) & ${DYN.KEEP_WET}) != 0;
}
/** R15, R16: the food level 0..3 of a wet pixel on layer \`lay\` (-1: a play-plane solid's rim).
 *  R16, "a halo is drawn on open water only": 3 (the halo, V3) only where a baked emitter of
 *  ANOTHER layer touches the pixel: lit water beside the colony. The layer the colony grows on
 *  takes the dark tint and never V3: 2 (V2) within three pixels (beads on a dark joint, not a
 *  bright tablet; a play-plane solid's rim keeps 2 only beside an emitter, and V1 is what the
 *  wet rule's own bands leave of it in deep water). A drawn bead (a string, a gut window) gives 2: its halo is two steps
 *  under its beads, so a string reads as beads on a thread and not as a tube. A play-plane solid's
 *  rim is not open water either: 2 at most. A far layer takes the halo only. */
int floraNear(ivec2 p, int lay) {
  int el;
  int best = 0;
  for (int i = 0; i < ${C.FLORA_RING[0]}; i++) {
    ivec2 q = p + FLORA_NB[i];
    if (floraAt(q, el)) { if (el != lay && lay >= 0) return 3; best = 2; }
    else if (best < 2 && beadAt(q)) best = 2;
  }
  if (best > 0) return best;
  if (lay != ${LAYER.WALL} && lay != ${LAYER.MACHINE}) return 0;
  if (u_tier == 2) return 0;
  for (int i = ${C.FLORA_RING[0]}; i < ${C.FLORA_RING[2]}; i++) {
    if (floraAt(p + FLORA_NB[i], el) && el == lay) return 2;
  }
  return 0;
}

/** Food light at a point, before banding: sum of gain x map over the groups the pool mask lets in. */
float foodRaw(vec2 pc) {
  vec2 uv = pc / vec2(float(W), float(H));
  int pm = int(texelFetch(u_pool, clampP(ivec2(pc)), 0).r * 255.0 + 0.5);
  vec4 m0 = vec4(pm & 1, (pm >> 1) & 1, (pm >> 2) & 1, (pm >> 3) & 1);
  vec4 m1 = vec4((pm >> 4) & 1, (pm >> 5) & 1, (pm >> 6) & 1, (pm >> 7) & 1);
  float s = dot(texture(u_food0, uv), u_gain[0] * m0) + dot(texture(u_food1, uv), u_gain[1] * m1)
          + dot(texture(u_food2, uv), u_gain[2]);
  return clamp(s, 0.0, 1.0);
}
float wobbled(float v, vec2 wp, uint seed, float amp) {
  return v > 0.0 ? clamp(v + (vnoise(wp / WOBBLE_PX, seed) - 0.5) * 2.0 * amp * (v > 0.02 ? 1.0 : 0.0), 0.0, 1.0) : 0.0;
}

/** The organ lamp before banding: falloff x visibility, marched on the signed distance. */
float heroRaw(vec2 pc) {
  if (u_hero.w <= 0.0 || !sw(SW_ORGAN)) return 0.0;
  vec2 dv = u_hero.xy - pc;
  float D = length(dv);
  float q = D / u_hero.z;
  float fall = clamp(1.0 - q * q, 0.0, 1.0);
  fall *= fall;
  if (fall <= 0.0) return 0.0;
  // round 3 (R16, "the bore does not leak light"): a ray that meets a bore's block is stopped
  for (int i = 0; i < 2; i++) {
    if (i >= u_boreN) break;
    vec2 d = vec2(abs(dv.x) < 1e-4 ? 1e-4 : dv.x, abs(dv.y) < 1e-4 ? 1e-4 : dv.y);
    vec2 t0 = (u_bore[i].xy - pc) / d, t1 = (u_bore[i].zw - pc) / d;
    vec2 lo = min(t0, t1), hi = max(t0, t1);
    if (max(max(lo.x, lo.y), 0.0) <= min(min(hi.x, hi.y), 1.0)) return 0.0;
  }
  vec2 dir = dv / max(D, 1e-4);
  int steps = u_tier == 0 ? 14 : u_tier == 1 ? 8 : 6;
  float t = 1.0;
  for (int i = 0; i < 14; i++) {
    if (t >= D - 0.5) return fall;
    if (i >= steps) break;
    float s = sdAt(ivec2(floor(pc + dir * t)));
    if (s <= 0.0) return 0.0;
    t += max(s - 0.75, 1.0);
  }
  // out of fetches: lit only if the lamp is near, or the last step stood in open air
  return D - t < 6.0 || sdAt(ivec2(floor(pc + dir * min(t, D)))) > 4.0 ? fall : 0.0;
}

/** Small lamps (grazer guts): two bands each, the brightest wins; unshadowed. */
float gutsAt(vec2 pc, bool useGrad) {
  float g = 0.0;
  if (!sw(SW_GUTS)) return 0.0;
  for (int i = 0; i < 12; i++) {
    if (i >= u_smallN) break;
    vec4 l = u_small[i];
    float q = length(pc - l.xy) / l.z;
    float fl = clamp(1.0 - q * q, 0.0, 1.0);
    fl *= fl;
    float e = useGrad ? length(vec2(dFdx(fl), dFdy(fl))) : 0.0;
    float b = cut2(bandQ(fl, bayer(ivec2(pc)), 0.03, e, useGrad ? 2.0 : 0.0), GUT_CUTS, GUT_VALS);
    g = max(g, b * l.w);
  }
  return g;
}

/** R16, "one owner per pixel where two lights meet": the owner of a pixel from the lights' FLAT
 *  levels: the banded intensity of each family x the luminance of its light (amber: x OWN_AMBER),
 *  before albedo, relief and caps. The brightest owns; amber owns
 *  wherever it is within OWN_CLOSE of the brightest (it wins inside its own pool). Banded fields
 *  meet along contours, so a border is a line, never a field of speckle. 0: no light. */
int ownerOf(float gL, float fL, float aL) {
  float g = gL * lum(u_grateCol), fd = fL * ${f(C.OWN_FOOD)}, a = aL * ${f(C.OWN_AMBER)};
  if (a > 0.0 && a >= OWN_CLOSE * max(g, fd)) return 3;
  if (fd > 0.0 && fd >= g) return 2;
  return g > 0.0 ? 1 : 0;
}
/** The colour of the owner \`pick\` (ownerOf), or the ambient floor where that is as bright. */
vec3 own3(vec3 cg, vec3 cf, vec3 ca, vec3 floorC, int pick, out int owner) {
  vec3 c = pick == 3 ? ca : pick == 2 ? cf : pick == 1 ? cg : vec3(0.0);
  owner = pick;
  if (pick == 0 || lum(floorC) >= lum(c)) { owner = 0; return floorC; }
  return c;
}

/** The lights at an air point for a neutral surface (eblib.air_field): solid rims and water. */
vec3 airLight(vec2 pc, float thr, bool hero, out int owner) {
  ivec2 q = clampP(ivec2(floor(pc)));
  float gr = sw(SW_GRATE) ? grateAt(q) * u_grateGain : 0.0;
  float fr = sw(SW_FOOD) ? wobbled(foodRaw(pc), vec2(q + u_origin), ${C.POOL_SEED}u, ${f(C.POOL_WOBBLE)}) : 0.0;
  float fb = max(cut5(fr, POOL_CUTS, POOL_VALS), gutsAt(pc, false));
  float hr = hero ? wobbled(heroRaw(pc), vec2(q + u_origin), ${C.HERO_SEED}u, ${f(C.HERO_WOBBLE)}) : 0.0;
  float hb = cut5(hr, HERO_CUTS, HERO_VALS) * u_hero.w;
  return own3(u_grateCol * gr, L_FOOD * fb, L_AMBER * hb, vec3(0.0), ownerOf(gr, fb, hb), owner);
}

int lutOf(int region, int owner, bool wet) { return wet ? 12 + owner : region * 4 + owner; }
/** Round 2 (AD2, R12 "what amber shows"; interfaces section 13): the organ's sub-palette by the
 *  material under it. Limescale (MARK.SCALE) takes S and wins over iron; iron (MARK.IRON) K with
 *  B1-B2; copper (GEOM.COPPER) V; anything else is brick or ashlar, the B ramp. */
int amberLut(int region, int mflags, int gflags) {
  if ((mflags & ${MARK.SCALE}) != 0) return LUT_AMBER_SCALE;
  if ((mflags & ${MARK.IRON}) != 0) return LUT_AMBER_IRON;
  if ((gflags & ${GEOM.COPPER}) != 0) return LUT_AMBER_COPPER;
  return region * 4 + 3;
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 pc = vec2(p) + 0.5;
  ivec2 wpi = p + u_origin;
  vec2 wp = vec2(wpi);
  float thrB = bayer(p), thrR = ripple(p);

  /* ---------- the column's water (water/tide.ts packs cols; pipeline.ts adds the column height) ---------- */
  vec4 cw = texelFetch(u_cols, ivec2(p.x, 0), 0) * 255.0;
  int lineRaw = int(cw.r + 0.5);
  bool hasLine = lineRaw != 255;
  // round 2 (AD1): the column's depth origin, the level of its body (pipeline.ts, cols row 1 g b a):
  // a column under a soffit is painted from its pool's real level, never as 1000 px of flood
  vec4 c1 = texelFetch(u_cols, ivec2(p.x, 1), 0) * 255.0;
  bool hasOrg = c1.a > 127.5;
  int org = int(c1.g + 0.5) * 256 + int(c1.b + 0.5) - 2048;
  int line0 = lineRaw == 254 ? (hasOrg ? org : -1000) : lineRaw;
  int lr = int(cw.b + 0.5);
  int lift = lr & 3;
  bool ring = ((lr >> 2) & 1) == 1;
  float wetH = cw.a;
  float colH = c1.r;                                               // the pool's water height (pipeline.ts)
  int lineY = line0 - lift;
  // what a line gives the water under it (its skin, S(x)) counts depth from that line; a column
  // with no line in the frame from its body's level. (Round 2's first pass also took the body's
  // level under a pocket's line, to keep the tank dark there: the tank origin below does that now.)
  int depth0 = lineY;
  // R15: the tank's own light counts from the pool's lid where the level stands above it
  // (pipeline.ts, cols row 2): a room flooded past its soffit keeps its bands under the lid
  vec4 c2 = texelFetch(u_cols, ivec2(p.x, 2), 0) * 255.0;
  bool hasTank = c2.a > 127.5;
  int orgT = int(c2.r + 0.5) * 256 + int(c2.g + 0.5) - 2048;
  float depth = float(p.y - line0);
  float tank = wetTank(colH);
  float S = wetSurface(cw.g / 180.0, tank);       // tank_surface: the line, the caustics and the water use it
  bool waterCol = hasLine && lineRaw != 254 && waterTile(ivec2(p.x, line0 + 1));

  /* ---------- static reads, with the row slip under water ---------- */
  vec4 g0 = G(p);
  int layer0 = layerOf(g0);
  bool solid0 = layer0 == ${LAYER.SOLID};
  vec2 n0 = (g0.rg * 255.0 - 128.0) / 127.0;
  bool underTile = waterTile(p) || (solid0 && waterTile(p + ivec2(round(n0 * 3.0))));
  bool under = hasLine && p.y > line0 && underTile;
  ivec2 q = p;
  if (under && !solid0 && u_tier < 2 && p.y >= line0 + 2) {
    // ref2_cistern.slip_rows: row pairs slip by one pixel, about one pair in seven each way;
    // the pattern steps with fxStep (10 Hz)
    float hs = hash01((p.y + u_origin.y) >> 1, u_fx, ${C.SLIP_SEED}u);
    int s = hs > ${f(1 - C.SLIP_SHARE)} ? 1 : hs < ${f(C.SLIP_SHARE)} ? -1 : 0;
    ivec2 qs = clampP(p + ivec2(s, 0));
    // solids and their neighbours never move; nor does flora, whose halo would crawl onto dry rims
    vec4 m0 = texelFetch(u_mark, p, 0) * 255.0, m1 = texelFetch(u_mark, qs, 0) * 255.0;
    bool flora = (m0.g > 0.5 && (int(m0.a + 0.5) & ${MARK.FAR_STEP}) == 0) || (m1.g > 0.5 && (int(m1.a + 0.5) & ${MARK.FAR_STEP}) == 0);
    if (s != 0 && !flora && layerOf(G(qs)) != ${LAYER.SOLID} && layerOf(G(qs - ivec2(s, 0) * 2)) != ${LAYER.SOLID}) q = qs;
  }
  vec4 alb = texelFetch(u_alb, q, 0);
  vec4 gq = q == p ? g0 : G(q);
  vec4 lt = texelFetch(u_light, q, 0);
  vec4 mk = texelFetch(u_mark, q, 0) * 255.0;
  int gflags = int(gq.a * 255.0 + 0.5);
  int layer = gflags & ${GEOM.LAYER_MASK};
  int region = gflags >> ${GEOM.REGION_SHIFT};
  bool flat_ = (gflags & ${GEOM.FLAT}) != 0;
  bool overS = (gflags & ${GEOM.OVER}) != 0 || layer == ${LAYER.FRONT};
  bool solid = layer == ${LAYER.SOLID};
  float sd = gq.b * 255.0 - 128.0;
  vec2 nrm = (gq.rg * 255.0 - 128.0) / 127.0;
  int exIdx = int(mk.r + 0.5) - 1;
  int site = int(mk.g + 0.5);
  float thrX = mk.b;
  int mflags = int(mk.a + 0.5);
  bool farStepped = (mflags & ${MARK.FAR_STEP}) != 0;

  /* ---------- the four families at this pixel (uniform flow: derivatives first) ---------- */
  float amb = sw(SW_AMB) ? lt.r * 255.0 * u_ambDec : 0.0;
  if (under) amb *= u_ambUnder;
  float kAll = lt.b * 255.0 / 100.0;
  float kOrg = lt.a;
  float grate = sw(SW_GRATE) ? lt.g : 0.0;
  float fRaw = sw(SW_FOOD) ? foodRaw(pc) : 0.0;
  float fW = wobbled(fRaw, wp, ${C.POOL_SEED}u, ${f(C.POOL_WOBBLE)});
  vec2 dF = vec2(dFdx(fRaw), dFdy(fRaw));
  float foodBand = cut5(bandQ(fW, thrB, 0.03, length(vec2(dFdx(fW), dFdy(fW))), 2.0), POOL_CUTS, POOL_VALS);
  float guts = gutsAt(pc, true);
  float hRaw = heroRaw(pc);
  float hW = u_tier == 2 ? hRaw : wobbled(hRaw, wp, ${C.HERO_SEED}u, ${f(C.HERO_WOBBLE)});
  float heroBand = cut5(bandQ(hW, thrB, 0.03, length(vec2(dFdx(hW), dFdy(hW))), 2.0), HERO_CUTS, HERO_VALS);
  // the water's light and its gradient, for every pixel (only water pixels use it)
  float dd = max(float(p.y - depth0), 0.0);      // wet_water counts depth from the lifted line (or the body's level)
  float dT = hasTank ? max(float(p.y - orgT), 0.0) : dd;
  // the shaft in the water is a wedge that narrows as it dies (ref2_cistern.py's beam), never a
  // lit rectangle the width of its well: it loses BEAM_TAPER px on each side per px of depth
  int bw = int(dT * ${f(C.BEAM_TAPER)});
  float grateOn = sw(SW_GRATE) && grateAt(p) > 0.0 && grateAt(p - ivec2(bw, 0)) > 0.0 && grateAt(p + ivec2(bw, 0)) > 0.0 ? 1.0 : 0.0;
  float wl = wetLight(dd, dT, S, grateOn, tank);
  float foodAll = max(foodBand, guts);
  float gWl = length(vec2(dFdx(wl), dFdy(wl)));

  /* ---------- the dynamic layer ---------- */
  vec4 dv = texelFetch(u_dyn, p, 0) * 255.0;
  int dIdx = int(dv.r + 0.5) - 1;
  int dg = int(dv.g + 0.5);
  int dMode = dg & ${DYN.MODE_MASK};
  int dParam = int(dv.b + 0.5);
  float dBloom = dv.a;
  bool dynOn = dIdx >= 0 && (!overS || (dg & ${DYN.OVER}) != 0);
  if (dynOn && dMode == ${DYN.GATE_LIT} && !(grate > 0.0 || heroBand > 0.0)) dynOn = false;
  // an animal's shadow in grate light: one read of the dynamic layer
  vec4 sh = texelFetch(u_dyn, clampP(p - u_shadowOff), 0) * 255.0;
  bool shadowed = sh.r > 0.5 && (int(sh.g + 0.5) & ${DYN.NO_SHADOW}) == 0;

  /* ---------- the static pixel: exact, rim, lit ---------- */
  vec3 col = vec3(0.0);
  int exact = -1;
  int owner = 0;
  float bloom = 0.0;
  bool noBloom = overS || (solid && sd <= -1.0);
  bool showEx = exIdx >= 0;
  if (showEx && !farStepped && site > 0) showEx = u_bio[(site - 1) >> 2][(site - 1) & 3] * 255.0 >= thrX;
  bool floorEx = showEx && (mflags & ${MARK.FLOOR}) != 0;
  bool keepWet = (mflags & ${MARK.KEEP_WET}) != 0;
  if (under && showEx && !keepWet) showEx = false;      // rims, cut lines, far halls: the wet rule draws them

  // the lit colour of the surface (also the colour behind the water)
  vec3 albL = s2l(alb.rgb);
  if (!under && hasLine && lineRaw != 254 && p.y < line0 && waterCol) {
    float top = wetH - floor(hash01(wpi.x, ${C.WETBAND_SEED}, 547u) * 3.0);
    if (float(line0 - p.y) <= top && wetH > 0.0) albL *= ${f(C.WETBAND_K)};
  }
  float h0 = alb.a * 255.0 / 64.0;
  float relA = 1.0, relF = 1.0, relG = 1.0, castK = 1.0;
  if (u_tier < 2 && !solid) {
    vec2 ua = normalize(u_hero.xy - pc + 1e-4);
    float h1 = heightAt(q + ivec2(round(ua)));
    relA = clamp(1.0 - ${f(C.REL_AMBER[0])} * (h1 - h0), ${f(C.REL_AMBER[1])}, ${f(C.REL_AMBER[2])});
    ivec2 q3 = q + ivec2(round(ua * 3.0));
    if (layer == ${LAYER.WALL} && layerOf(G(q3)) == ${LAYER.MACHINE} && heightAt(q3) >= ${f(C.CAST_HEIGHT)}) castK = ${f(C.CAST_SHADOW)};
    if (u_tier == 0) {
      float dl = length(dF);
      if (dl > 1e-5) {
        float hf = heightAt(q + ivec2(round(dF / dl)));
        relF = clamp(1.0 - ${f(C.REL_FOOD[0])} * (hf - h0), ${f(C.REL_FOOD[1])}, ${f(C.REL_FOOD[2])});
      }
      relG = clamp(1.0 - ${f(C.REL_GRATE[0])} * (heightAt(q + ivec2(0, -1)) - h0), ${f(C.REL_GRATE[1])}, ${f(C.REL_GRATE[2])});
    }
  }
  // R12, R13, R15: no light lands on anything under the line (the wet rule draws what is there:
  // the surface behind the water keeps the ambient floor alone), and no far hall or far pier
  // takes any owner's light, wet or dry
  bool farPix = layer == ${LAYER.FAR} || farStepped;
  bool dark = under || farPix;
  float gI = dark ? 0.0 : grate * u_grateGain * kAll * relG * (shadowed && !solid ? ${f(C.SHADOW_K)} : 1.0);
  float fI = dark ? 0.0 : foodAll * kAll * relF;
  float aI = dark ? 0.0 : heroBand * u_hero.w * kAll * kOrg * relA * castK;
  vec3 cg = capLum(desat(albL, L_SAT[1]) * u_grateCol * gI, L_CAP[1]);
  vec3 cf = capLum(desat(albL, L_SAT[2]) * L_FOOD * fI, L_CAP[2]);
  vec3 ca = capLum(desat(albL, L_SAT[3]) * L_AMBER * aI, L_CAP[3]);
  vec3 floorC = desat(albL, L_SAT[0]) * L_AMBIENT * amb * kAll;
  // R16: one owner per pixel, from the flat levels (the shadow of an animal and of a machine are areas too)
  int pick = dark ? 0 : ownerOf(grate * u_grateGain * (shadowed && !solid ? ${f(C.SHADOW_K)} : 1.0), foodAll,
                                kOrg > 0.0 ? heroBand * u_hero.w * castK : 0.0);
  vec3 lit = own3(cg, cf, ca, floorC, pick, owner);

  // caustics: water light thrown back up the wall, a gain on whatever owns the pixel
  float caus = 0.0;
  if (sw(SW_CAUS) && u_tier < 2 && waterCol && (p.y < line0 || under) && abs(depth) <= ${f(C.CAUSTIC_REACH)}) {
    float rise = clamp(1.0 - abs(depth) / ${f(C.CAUSTIC_REACH)}, 0.0, 1.0);
    vec2 o1 = vec2(float(u_fx) * 3.0, 0.0), o2 = vec2(-float(u_fx) * 2.0, float(u_fx));
    float c1 = texture(u_caus, (wp + 0.5 + o1) / 64.0).r;
    float c2 = u_tier == 0 ? texture(u_caus, ((wp + 0.5) * 0.75 + o2) / 64.0).r : 1.0;
    float gate = clamp((vnoise(wp / 160.0, ${C.CAUSTIC_GATE_SEED}u) - 0.30) * 4.0, 0.0, 1.0);
    float c = min(c1, c2) * gate * pow(rise, 0.6) * clamp((S - ${f(C.CAUSTIC_FLOOR)}) * 1.3, 0.0, 1.0);
    float cq = c + (thrR - 0.5) * 0.04;
    caus = cq >= 0.6 ? 1.0 : cq >= 0.25 ? 0.5 : 0.0;
  }
  lit *= 1.0 + ${f(C.CAUSTIC_GAIN)} * caus;

  bool wetPix = false;
  bool denAir = region == ${REGION.DEN};           // round 3: the pixel is a den's (or a solid's edge on a den's air)
  int band = 0;
  bool mirrorOK = false;
  if (showEx && !(floorEx && solid && sd > -2.0)) {
    // an exact pixel: flora over its threshold, section ink and hatch, far halls, fixtures
    exact = exIdx;
    col = PAL[exIdx];
    int bc = mflags & ${MARK.BLOOM_MASK};
    bloom = bc == 2 ? ${f(GRADE.EMIT_E3)} : bc == 1 ? (exIdx == 26 ? ${f(GRADE.EMIT_E1)} : ${f(GRADE.EMIT_E2)}) : 0.0;
    // a light family brighter than the exact colour shows instead; the ambient floor never does
    // (AD3: the drowned row's brighter floor must not put out the dim flora)
    if (floorEx && owner != 0 && lum(lit) > lum(col)) { exact = -1; col = lit; }
  } else if (solid && !under) {
    // the outer two rings of a solid, lit from the air beside them (eblib.rim_gather, section_cut)
    float dpt = clamp(-sd, 0.0, 1.0);
    int ao;
    vec2 ap = pc + nrm * (dpt + ${f(C.RIM_REACH)});
    ivec2 api = ivec2(floor(ap));
    bool apWet = waterTile(api) && (lineRaw == 254 || api.y > line0);
    int apRegion = int(G(api).a * 255.0 + 0.5) >> ${GEOM.REGION_SHIFT};
    vec3 air = airLight(ap, thrB, !apWet, ao);
    if (apWet) { air = vec3(0.0); ao = 0; }             // R15: the air point is water: nothing lands there
    denAir = apRegion == ${REGION.DEN};
    vec3 rim = air * (dpt < 0.5 ? ${f(C.RIM_LEVELS[0])} : ${f(C.RIM_LEVELS[1])}) * vec3(${C.RIM_COLOUR.map(f).join(', ')});
    if (nrm.y < -0.5) rim *= ${f(C.RIM_TOP)};
    rim = capLum(rim, ${f(C.RIM_CAP)});
    col = rim; owner = ao;
    if (exIdx >= 0 && lum(PAL[exIdx]) >= lum(rim)) { exact = exIdx; col = PAL[exIdx]; }
  } else if (under) {
    // the wet rule
    wetPix = true;
    int kind = solid ? (nrm.y < -0.5 ? WK_BED : WK_RING) : farStepped ? WK_FAR : layer == ${LAYER.MACHINE} ? WK_MACHINE : WK_WALL;
    vec3 behind = farStepped && exIdx >= 0 ? PAL[exIdx] : lit;
    if (solid && sd <= -1.0) { exact = K0; col = PAL[K0]; }
    else {
      // R15: food under the line is the emitters themselves: a halo one pixel wide, and a tint
      // on the colony's own solid within 3 px, both flat V and only where V is as bright as the band
      int fb = sw(SW_FOOD) ? floraNear(p, solid ? -1 : farStepped ? ${LAYER.FAR} : layer) : 0;
      int fed;
      col = wetRule(behind, kind, int(mk.g + 0.5), tank, dd, colH, wl, gWl, fb, thrR, band, fed);
      // R15, "a machine under water keeps its drawing": where the tank has taken a machine's last
      // step (band 0: it would be ink) its iron and copper are drawn flat in the darkest steps of
      // the machine's wet ramp, K1 V1 V2 (wetDraw: cut lines and grooves, plate, ribs rims and bolt
      // heads), from the albedo and height the bake already holds. No light is read: ref-2's volute
      // with its pools taken away. The steps climb from the bed with the tank, as every layer's do.
      int mz = solid || farStepped || exIdx >= 0 || band != 0 ? -1
             : wetDraw(lum(s2l(alb.rgb)), h0, (mflags & ${MARK.IRON}) != 0, (gflags & ${GEOM.COPPER}) != 0, u_ambUnder < 1.0);
      if (mz >= 0) { int v = max(mz, fed); exact = v == 0 ? K1 : 20 + v; col = PAL[exact]; }
      else if (fed > 0) { exact = 20 + fed; col = PAL[exact]; }
    }
    // the sub-palette of a wet pixel: the water's own (K W). Where the shaft stands in the water the
    // grate's wet palette, so the mirror of its lit stone may be S (AD8: never a Bayer border of two
    // wet sub-palettes; R12, R15: never the organ's and never food's, which light no surface here)
    owner = grate > 0.0 ? 1 : 0;
    mirrorOK = !solid;
    // R12: the submerged organ lights the water round the animal, the wet rule's top two bands,
    // unshadowed: the flat dark body is seen because it blocks lit water
    if (u_halo.w > 0.0 && sw(SW_ORGAN) && !solid) {
      float hq = 1.0 - length(pc - u_halo.xy) / u_halo.z;
      if (hq > 0.0) {
        float hd = hq + (thrR - 0.5) * 0.16;
        int hb = hd >= 0.45 ? 4 : hd >= 0.0 ? 3 : 0;
        if (hb > band) { band = hb; exact = 30 + hb; col = PAL[exact]; mirrorOK = false; }
      }
    }
  } else {
    col = lit;
  }

  // Round 3 (R16, dens): the den sub-palette offers no A (a cut line of the upper works is S1
  // there, as ref-4's), and inside the amber pool nothing cool: an exact K2 or K3 of a den or of
  // a machine (a valve's yoke, wheel and flanges) goes to the amber owner's ramp, B1 and B2 (the highlight).
  // CONTRACT (bake/bake.ts): only a room whose lut header is den (r00) flags its den REGION.DEN
  // today; D2 (r21) and D3 (r30) have a rest mark and no region, so "no A in a den" and the den's
  // own ambient cannot reach them until the bake flags denRegion(room, solid) for every room with
  // a rest mark. (The amber ramp for a valve's inks and the bore's block need no region.)
  if (!wetPix && exact >= 0) {
    if (denAir && exact >= 9 && exact <= 13) { exact = exact == 9 ? K3 : exact == 10 ? S1 : S1 + 1; col = PAL[exact]; }
    else if (pick == 3 && !solid && (denAir || layer == ${LAYER.MACHINE}) && (exact == K2 || exact == K3)) { exact = exact == K2 ? B1 : B1 + 1; col = PAL[exact]; }
  }

  /* ---------- the tide line (ENGINE.md 4.2 item 7) ---------- */
  bool lineBreak = dynOn && (dg & ${DYN.NO_SHADOW}) == 0;
  // R16: the line is drawn over a grating's rail. A thin fixture (layer SOLID outside the play-plane
  // solid: a grate's rail and bars, a rung, a chain) does not break it
  bool thin0 = solid0 && g0.b * 255.0 - 128.0 > 0.0;
  if (waterCol && (!solid0 || thin0) && !overS && !lineBreak) {
    if (p.y == lineY) {
      bool hot = S > ${f(C.LINE_GLINT)} || ring || (lift > 0 && ((p.x >> 1) & 1) == 0);
      exact = hot ? T2 : (S > ${f(C.LINE_LIT)} && lift == 0) ? T1 : W5;
      col = PAL[exact]; bloom = 0.0; mirrorOK = false;
    } else if (p.y == lineY + 1) {
      exact = W1; col = PAL[W1]; mirrorOK = false;
    }
  }

  /* ---------- the dynamic layer over it ---------- */
  bool dynPix = false;
  if (dynOn) {
    dynPix = true;
    mirrorOK = false;
    bool keep = (dg & ${DYN.KEEP_WET}) != 0;
    bool onLine = waterCol && (p.y == lineY || p.y == lineY + 1);
    if ((under || (onLine && lineBreak && p.y > lineY)) && !keep) {
      exact = K1; col = PAL[K1]; bloom = 0.0; noBloom = true;
    } else if (dMode == ${DYN.THIN}) {
      vec3 behind = exact >= 0 ? PAL[exact] : col;
      col = behind * 0.35 + PAL[dIdx] * 0.65;
      exact = -1; bloom = 0.0;
    } else {
      int idx = dIdx;
      if (dMode == ${DYN.RIM_LIT}) {
        float a = float(dParam & 15) * 0.39269908;
        idx = grateAt(p + ivec2(round(vec2(cos(a), sin(a)) * 2.0))) > 0.0 && sw(SW_GRATE) ? dIdx : K1;
      } else if (dMode == ${DYN.RIM_DARK}) {
        vec3 back = exact >= 0 ? PAL[exact] : col;
        idx = lum(back) < ${f(C.RIM_DARK_Y)} ? dIdx : (dParam > 0 ? dParam - 1 : K1);
      }
      exact = idx; col = PAL[idx];
      bloom = dBloom / ${f(GRADE.DYN_BLOOM_DIV)};
      noBloom = bloom <= 0.0;
    }
  }

  /* ---------- outputs ---------- */
  bool speck = wetPix && !dynPix && !solid && exact < 0 && band >= 2 && depth > ${f(GRADE.SPECK_DEPTH)};
  // R15: an emitter's glow does not spread through the water: its halo there is the one pixel
  // floraNear() gives it, so no bloom lands on a wet pixel
  if (wetPix) noBloom = true;
  int flags = (wetPix || (under && dynPix) ? MF_WET | MF_RIPPLE : 0) | ((flat_ || wetPix) ? MF_FLAT : 0)
            | (noBloom ? MF_NOBLOOM : 0) | (mirrorOK && exact < 0 ? MF_MIRROR : 0) | (speck ? MF_SPECK : 0)
            | (bloom > 0.0 ? MF_EMIT : 0);
  // emitters (O, E, T, C) never streak in the mirror
  if (exact >= 0 && ((exact >= 19 && exact <= 20) || (exact >= 26 && exact <= 29) || exact >= 35)) flags |= MF_EMIT;
  bool wetLut = wetPix || (under && dynPix);
  int lut = lutOf(region, owner, wetLut);
  if (!wetLut && owner == 3) lut = amberLut(region, mflags, gflags);
  if (wetLut && owner == 1 && region == ${REGION.ASH}) lut = LUT_WET_ASH_GRATE;

  /* ---------- debug views (pipeline.ts VIEWS order) ---------- */
  if (u_view >= 2) {
    vec3 v = vec3(0.0);
    if (u_view == 2) v = alb.rgb;
    else if (u_view == 3) v = vec3(alb.a);
    else if (u_view == 4) v = vec3(gq.rg, solid ? 0.25 + 0.75 * clamp(-sd / 8.0, 0.0, 1.0) * 0.5 : 0.5 + clamp(sd / 64.0, 0.0, 0.5));
    else if (u_view == 5) {
      vec3 lc[6] = vec3[6](vec3(0.25, 0.30, 0.55), vec3(0.35, 0.22, 0.18), vec3(0.20, 0.45, 0.50), vec3(0.06), vec3(1.0, 0.0, 1.0), vec3(0.85, 0.85, 0.2));
      v = lc[min(layer, 5)];
      if (flat_) v += vec3(0.12);
      if (overS) v = vec3(0.9, 0.9, 0.2);
      if (under) v = mix(v, vec3(0.1, 0.3, 0.9), 0.35);
    }
    else if (u_view == 6) {
      vec3 oc[4] = vec3[4](vec3(0.12), vec3(0.55, 0.62, 0.60), vec3(0.15, 0.75, 0.35), vec3(0.95, 0.55, 0.15));
      v = exact >= 0 ? vec3(0.0) : oc[owner];
      if (wetPix) v *= vec3(0.5, 0.7, 1.0);
    }
    else if (u_view == 7) v = vec3(amb / 1.75);
    else if (u_view == 8) v = vec3(grate) * (shadowed ? 0.5 : 1.0);
    else if (u_view == 9) v = vec3(0.1, 1.0, 0.45) * foodAll + vec3(0.0, 0.0, 0.15) * fRaw;
    else if (u_view == 10) v = vec3(1.0, 0.56, 0.22) * heroBand / 1.7;
    else if (u_view == 11) v = wetPix ? PAL[30 + band] * 3.0 : (waterCol && p.y == lineY) ? vec3(1.0) : (under ? vec3(0.0, 0.0, 0.4) : vec3(0.03) + vec3(0.0, 0.0, colH / 255.0) * (hasLine ? 1.0 : 0.0));
    else if (u_view == 12) v = l2s(col * bloom);
    else if (u_view == 13) v = dIdx >= 0 ? l2s(PAL[dIdx]) * (dMode == 0 ? 1.0 : 0.6) + (dMode == 0 ? vec3(0.0) : vec3(0.3, 0.0, 0.3)) : vec3(0.04);
    else if (u_view == 14) v = exact >= 0 ? l2s(PAL[exact]) : vec3(0.08, 0.0, 0.08);
    else if (u_view == 15) {
      float k = float(lut);
      v = exact >= 0 ? vec3(0.0) : vec3(fract(k * 0.37), fract(k * 0.61 + 0.2), fract(k * 0.83 + 0.5)) * 0.8 + 0.2;
    }
    o_hdr = vec4(v, 1.0);
    o_meta = vec4(0.0, 0.0, float(MF_DEBUG) / 255.0, 0.0);
    return;
  }

  o_hdr = hdrEnc(vec4(max(col, 0.0), bloom));
  o_meta = vec4(float(lut), float(exact + 1), float(flags), float(band)) / 255.0;
}
`;
}
