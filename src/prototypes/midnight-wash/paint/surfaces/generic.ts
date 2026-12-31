/**
 * Kinds 0–19. A surface shader changes `s` (see Surf in materials.ts); it doesn't do lighting.
 * In reach: vUv2, vWorld, vLocal, vRoad (s, d, h), vTint, vInfo (glow, seed, sway, –), vDist, hash/vnoise/fbm, every shared uniform in LIGHT,
 * and tPaint with washes(q metres, vDist) from PAINT: prefer those to fbm, they're cheaper and don't shimmer far off.
 * Prefix your helpers, so files don't clash. Pigment drift, granulation and edges are added to everything afterwards: draw only what the thing is made of.
 */
export const SURF_GENERIC = /* glsl */ `
/** A line every 1 unit, w wide (0–0.5), that pales instead of shimmering when it gets too fine to draw. */
float genLine(float x, float w) { float f = fwidth(x), d = 0.5 - abs(fract(x) - 0.5); return (1.0 - smoothstep(w, w + max(f, 0.001) * 1.2, d)) * (1.0 - smoothstep(0.25, 0.7, f)); }
void surfGeneric(int k, inout Surf s) {
  vec2 p = vUv2; float near = 1.0 - smoothstep(40.0, 150.0, vDist);
  if (k == 1) { // concrete: soot run down by rain, and a paler patch where it was mended
    float run = texture(tPaint, vec2(p.x * 0.19 + vInfo.y, p.y * 0.035)).g, blot = texture(tPaint, p * 0.045 + vInfo.y * 3.0).r;
    s.color = mix(s.color, s.color * vec3(0.7, 0.74, 0.86), smoothstep(0.5, 0.82, run) * (0.35 + 0.5 * near));
    s.color *= mix(vec3(1.0), vec3(1.1, 1.05, 0.96), smoothstep(0.55, 0.7, blot));
  } else if (k == 2) { // metal: one long highlight laid with a flat brush, rust where the paint gave up
    float band = texture(tPaint, vec2(p.x * 0.07 + vInfo.y * 5.0, 0.3)).r, rust = texture(tPaint, p * vec2(0.23, 0.11) + 0.4).a;
    s.color *= 0.86 + 0.34 * smoothstep(0.35, 0.65, band);
    s.color = mix(s.color, vec3(0.34, 0.13, 0.06) * (0.6 + dot(s.color, vec3(0.6))), smoothstep(0.72, 0.8, rust) * 0.55 * near);
  } else if (k == 3) { // glass: a graded wash, dark at the sill, the sky at the head, one dry-brush slash of light
    vec3 r = reflect(normalize(vWorld - cameraPosition), s.n); float slash = texture(tPaint, vec2((p.x + p.y * 0.6) * 0.11 + vInfo.y * 7.0, 0.7)).r;
    s.color = mix(s.color * 0.35 + vec3(0.01, 0.015, 0.04), s.color + uMid * 0.6, smoothstep(-0.1, 0.6, r.y)) * (1.0 + 0.5 * smoothstep(0.6, 0.68, slash));
  } else if (k == 4) { // wood: boards, each its own tone, and the grain pulled along them
    float b = p.y / 0.18, id = floor(b), grain = texture(tPaint, vec2(p.x * 0.06 + hash(vec2(id, vInfo.y)), p.y * 0.9)).r;
    s.color *= mix(1.0, (0.8 + 0.4 * hash(vec2(id, 3.0 + vInfo.y))) * (0.84 + 0.32 * grain), 0.3 + 0.7 * near); s.color *= 1.0 - 0.45 * genLine(b, 0.06);
  } else if (k == 5) { // plaster: patchy limewash, damp rising from below
    float a = texture(tPaint, p * 0.07 + vInfo.y).r, damp = texture(tPaint, vec2(p.x * 0.13, 0.2 + vInfo.y)).g;
    s.color *= mix(vec3(0.88, 0.9, 0.98), vec3(1.08, 1.04, 0.98), smoothstep(0.35, 0.65, a));
    s.color = mix(s.color, s.color * vec3(0.72, 0.78, 0.84), smoothstep(0.2 + damp * 1.4, damp * 0.6, p.y) * 0.6 * step(0.0, p.y));
  } else if (k == 6) { // tiles: some glazed darker, joints that fade before they flicker
    vec2 t = p / 0.3; float far = 1.0 - smoothstep(0.25, 0.7, max(fwidth(t.x), fwidth(t.y)));
    s.color *= 1.0 + (hash(floor(t) + vInfo.y * 50.0) - 0.5) * 0.22 * far; s.color *= 1.0 - max(genLine(t.x, 0.035), genLine(t.y, 0.035)) * 0.28;
  }
}
`;
