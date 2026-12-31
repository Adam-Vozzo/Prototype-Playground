/**
 * Kinds 0–19. A surface shader changes `s` (see Surf in materials.ts); it doesn't do lighting.
 * In reach: vUv2, vWorld, vLocal, vRoad (s, d, h), vTint, vInfo (glow, seed, sway, –), vDist, hash/vnoise/fbm, every shared uniform in LIGHT.
 * Prefix your helpers, so files don't clash.
 */
export const SURF_GENERIC = /* glsl */ `
void surfGeneric(int k, inout Surf s) {
  if (k == 1) s.color *= 0.9 + 0.2 * fbm(vec2(vUv2.x * 0.3, vUv2.y * 1.2));
}
`;
