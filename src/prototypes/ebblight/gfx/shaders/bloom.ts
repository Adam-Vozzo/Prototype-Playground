// Passes 2 and 3, bloom across and bloom down (ENGINE.md 3.2; eblib.halo's far term): the
// emitters only (hdr.rgb x hdr.a, which the composite sets on flora, guts and the sac and zeroes
// everywhere else), blurred with sigma 3 px in 13 taps per direction. Tier B runs both at half
// size: the first pass then averages 2 x 2 hdr texels and the taps are spaced 1.5 texels.
import { common } from './common';

const SIGMA = 3.0;
/** Normalised Gaussian weights for offsets 0..6. */
export function bloomWeights(sigma = SIGMA): number[] {
  const w: number[] = [];
  let sum = 0;
  for (let i = 0; i <= 6; i++) { w.push(Math.exp(-0.5 * (i / sigma) ** 2)); sum += i === 0 ? w[i] : 2 * w[i]; }
  return w.map((v) => v / sum);
}

export function bloomFS(): string {
  const w = bloomWeights();
  return `${common()}
uniform sampler2D u_src;
uniform int u_axis;          // 0 across (reads hdr), 1 down (reads bloomA)
uniform int u_half;          // tier B: targets are 160 x 90
uniform ivec2 u_srcSize;
out vec4 o;
const float BW[7] = float[7](${w.map((v) => v.toFixed(7)).join(', ')});

vec3 emitAt(ivec2 q) {
  q = clamp(q, ivec2(0), u_srcSize - 1);
  if (u_axis == 1) return texelFetch(u_src, q, 0).rgb;
  vec4 h = hdrDec(texelFetch(u_src, q, 0));
  return h.rgb * h.a;
}
vec3 emitHalf(ivec2 q) {      // the 2 x 2 hdr texels under one half-size texel
  if (u_axis == 1) return emitAt(q);
  ivec2 b = q * 2;
  return 0.25 * (emitAt(b) + emitAt(b + ivec2(1, 0)) + emitAt(b + ivec2(0, 1)) + emitAt(b + ivec2(1, 1)));
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 d = u_axis == 0 ? ivec2(1, 0) : ivec2(0, 1);
  vec3 s = vec3(0.0);
  if (u_half == 0) {
    s = emitAt(p) * BW[0];
    for (int i = 1; i <= 6; i++) s += (emitAt(p + d * i) + emitAt(p - d * i)) * BW[i];
  } else {
    // sigma 3 full-size px = 1.5 half-size texels: taps at every half texel, weights reused
    s = emitHalf(p) * BW[0];
    for (int i = 1; i <= 6; i++) {
      int k = (i + 1) / 2;
      s += (emitHalf(p + d * k) + emitHalf(p - d * k)) * BW[i];
    }
  }
  o = vec4(s, 1.0);
}
`;
}
