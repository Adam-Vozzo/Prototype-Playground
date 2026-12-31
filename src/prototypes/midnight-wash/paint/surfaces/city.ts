/** Kinds 40–59: windows, shopfronts, neon. See generic.ts for the rules. */
export const SURF_CITY = /* glsl */ `
void surfCity(int k, inout Surf s) {
  if (k == 40) { // uv in metres; storeys 3.2, bays 2.4
    vec2 g = vUv2 / vec2(2.4, 3.2), cell = floor(g), f = fract(g);
    float on = step(hash(cell + vInfo.y * 91.0), uWindows), pane = step(0.18, f.x) * step(f.x, 0.82) * step(0.25, f.y) * step(f.y, 0.8);
    vec3 warm = mix(vec3(1.0, 0.68, 0.34), vec3(0.75, 0.88, 1.0), step(0.75, hash(cell * 1.7 + vInfo.y * 13.0)));
    s.color = mix(s.color, vec3(0.05, 0.07, 0.13), pane); s.glow = warm * pane * on * (0.4 + 0.6 * hash(cell + 5.0));
  }
}
`;
