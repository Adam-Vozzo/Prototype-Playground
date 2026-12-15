// Pass 4, the grade (ENGINE.md 3.2 pass 4, 4.1 "Grade", 4.2 items 9 and 10; eblib.py section
// 13): exact pixels straight from the palette; every other pixel takes the mirror fetch under
// the line (brighter things only: round 2's polish), the emitters' halo (sigma 1 taken here at 0.30, plus bloomB at 0.16, both zero on
// bloom blockers), the luminance tonemap, and the snap to its sub-palette: the nearest colour in
// OKLab, with eblib.quantise()'s dither partner, share and dead zone (Bayer in air, the ripple
// matrix in water, no dither on flat pixels). Specks last. Debug views pass straight through.
import { REGION } from '../../contracts';
import { GRADE, mirrorTable } from '../palette';
import { COMPOSITE } from './composite';
import { common } from './common';

export function gradeFS(): string {
  const mt = mirrorTable();
  const mrows = Array.from({ length: 32 }, (_, i) => `vec4(${[0, 1, 2, 3].map((k) => mt[i * 4 + k].toFixed(4)).join(', ')})`).join(', ');
  // sigma-1 weights folded into 3 taps (the 2 px tails land on the 1 px taps)
  const g = (i: number) => Math.exp(-0.5 * i * i);
  const s = g(0) + 2 * (g(1) + g(2) + g(3) + g(4));
  const w0 = g(0) / s, w1 = (g(1) + g(2) + g(3) + g(4)) / s;
  return `${common()}
uniform sampler2D u_hdr, u_meta, u_bloom, u_cols;
uniform int u_toCanvas;      // 1: flip rows for the default framebuffer
uniform int u_tier;
uniform int u_view;          // 0 final, 1 presnap; others are drawn by the composite
uniform int u_sw;
uniform int u_fx;
uniform ivec2 u_origin;
uniform int u_bloomHalf;
out vec4 o;
const int SW_BLOOM = 32, SW_MIRROR = 128, SW_SNAP = 256;
const vec4 MIRROR[32] = vec4[32](${mrows});
const float MIRROR_DEPTH = ${GRADE.MIRROR_DEPTH.toFixed(1)};

ivec2 clampP(ivec2 q) { return clamp(q, ivec2(0), ivec2(W - 1, H - 1)); }

/** eblib.quantise for one pixel. */
int snapIdx(vec3 c, int lut, float thr, float dz) {
  vec3 lab = oklab(clamp(c, 0.0, 1.0));
  uvec2 mem = SUBP[lut];
  int i1 = 0; float d1 = 1e9;
  for (int i = 0; i < NPAL; i++) {
    uint bit = i < 32 ? (mem.x >> uint(i)) & 1u : (mem.y >> uint(i - 32)) & 1u;
    if (bit == 0u) continue;
    vec3 dv = lab - PLAB[i];
    float d = dot(dv, dv);
    if (d < d1) { d1 = d; i1 = i; }
  }
  if (dz >= 0.5) return i1;
  uvec2 pm = PART[i1] & mem;
  int i2 = -1; float d2 = 1e9;
  for (int i = 0; i < NPAL; i++) {
    uint bit = i < 32 ? (pm.x >> uint(i)) & 1u : (pm.y >> uint(i - 32)) & 1u;
    if (bit == 0u) continue;
    vec3 dv = lab - PLAB[i];
    float d = dot(dv, dv);
    if (d < d2) { d2 = d; i2 = i; }
  }
  if (i2 < 0) return i1;
  vec3 seg = PLAB[i2] - PLAB[i1];
  float t = clamp(dot(lab - PLAB[i1], seg) / (dot(seg, seg) + 1e-12), 0.0, 0.5);
  t = clamp((t - dz) / (0.5 - dz), 0.0, 1.0) * 0.5;
  return t > thr ? i2 : i1;
}

vec3 emitAt(ivec2 q) { vec4 h = hdrDec(texelFetch(u_hdr, clampP(q), 0)); return h.rgb * h.a; }

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  if (u_toCanvas == 1) p.y = H - 1 - p.y;
  vec4 m = texelFetch(u_meta, p, 0) * 255.0;
  int flags = int(m.b + 0.5);
  if ((flags & MF_DEBUG) != 0) { o = vec4(texelFetch(u_hdr, p, 0).rgb, 1.0); return; }
  int exact = int(m.g + 0.5) - 1;
  if (exact >= 0) { o = vec4(PALS[exact], 1.0); return; }
  int lut = int(m.r + 0.5);
  vec4 h = hdrDec(texelFetch(u_hdr, p, 0));
  vec3 c = h.rgb;

  // the mirror (eblib.mirror_rows inside wet_rule): bright things above the line streak below it
  if ((flags & MF_MIRROR) != 0 && (u_sw & SW_MIRROR) != 0 && u_tier < 2) {
    int lineRaw = int(texelFetch(u_cols, ivec2(p.x, 0), 0).r * 255.0 + 0.5);
    int dy = p.y - lineRaw;
    if (lineRaw < 254 && dy >= 1 && float(dy) <= MIRROR_DEPTH) {
      vec4 mr = MIRROR[dy];
      int slip = int(mr.y);
      bool gap = hash01((p.x + slip * 2) / 3, p.y, ${GRADE.MIRROR_SEED}u) > 0.18 + 0.5 * float(dy) / MIRROR_DEPTH;
      float wgt = mr.w * mr.z * (gap ? 1.0 : 0.0);
      ivec2 src = ivec2(p.x - slip, lineRaw - 1 - int(mr.x));
      if (wgt > ${GRADE.MIRROR_KEEP.toFixed(2)} && src.y >= 0 && src.x >= 0 && src.x < W) {
        vec4 sm = texelFetch(u_meta, src, 0) * 255.0;
        int sf = int(sm.b + 0.5);
        vec3 sc = hdrDec(texelFetch(u_hdr, src, 0)).rgb;
        // "only bright things streak" (art bible 6): a dash shows where the mirrored thing is
        // brighter than the water it lies on. In a sheet that is every lit surface, as the
        // painter has it; in a lit tank (r10's header tank, a flood) the dim half of a lit wall
        // (joints, shadows) no longer speckles the bright bands with dark dashes (round 1's AD8).
        vec3 mc = sc * ${GRADE.MIRROR_K.toFixed(2)};
        if ((sf & (MF_WET | MF_EMIT)) == 0 && lum(sc) > ${GRADE.MIRROR_MIN.toFixed(2)} && lum(mc) > lum(c)) {
          c = mc;
          // Round 3 (RULINGS R16, "the mirror keeps the colour of what it reflects"): the dash snaps
          // to the wet sub-palette of the SOURCE's owner: brick under the amber (K W B1-B3),
          // verdigris under food (K W V1-V4), stone under a grate (K W S1-S3; none in the upper
          // works, as ref-3) and the water's own ramp under unlit masonry (K W)
          int sl = int(sm.r + 0.5);
          int so = sl >= 16 ? (sl == LUT_WET_ASH_GRATE ? 0 : 3) : sl < 12 ? (sl & 3) : 0;
          lut = so == 1 && (sl >> 2) == ${REGION.ASH} ? LUT_WET_ASH_GRATE : 12 + so;
        }
      }
    }
  }

  // the halo: emitters only, cut by blockers
  if ((flags & MF_NOBLOOM) == 0 && (u_sw & SW_BLOOM) != 0) {
    vec3 near = emitAt(p) * ${w0.toFixed(6)} * ${w0.toFixed(6)};
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      if (i == 0 && j == 0) continue;
      float wi = i == 0 ? ${w0.toFixed(6)} : ${w1.toFixed(6)};
      float wj = j == 0 ? ${w0.toFixed(6)} : ${w1.toFixed(6)};
      near += emitAt(p + ivec2(i, j)) * wi * wj;
    }
    c += ${GRADE.HALO_NEAR.toFixed(2)} * near;
    if (u_tier < 2) {
      vec3 far = u_bloomHalf == 1 ? texture(u_bloom, (vec2(p) + 0.5) / vec2(float(W), float(H))).rgb : texelFetch(u_bloom, p, 0).rgb;
      c += ${GRADE.HALO_FAR.toFixed(2)} * far;
    }
  }

  c = tonemap(c);
  if (u_view == 1 || (u_sw & SW_SNAP) == 0) { o = vec4(l2s(c), 1.0); return; }
  bool wet = (flags & MF_RIPPLE) != 0;
  float thr = wet ? ripple(p) : bayer(p);
  float dz = (flags & MF_FLAT) != 0 ? 0.5 : ${GRADE.DEAD_ZONE.toFixed(2)};
  int idx = snapIdx(c, lut, thr, dz);
  // specks: band W3 or lighter, under the line, positions stepping at 10 Hz
  if ((flags & MF_SPECK) != 0 && u_tier < 2) {
    ivec2 wp = p + u_origin;
    if (hash01(wp.x + u_fx * 37, wp.y, ${COMPOSITE.SPECK_SEED}u) > ${(1 - GRADE.SPECK_RATE).toFixed(4)}) idx = W5;
  }
  o = vec4(PALS[idx], 1.0);
}
`;
}
