/** Kinds 20–39: tarmac, markings, signs. See generic.ts for the rules. */
export const SURF_ROAD = /* glsl */ `
void surfRoad(int k, inout Surf s) {
  if (k == 20) { s.color *= 0.86 + 0.28 * fbm(vRoad.xy * vec2(0.05, 0.9)); s.gloss = uWet; }
  if (k == 22) { vec4 t = texture(tSigns, vUv2); s.color = t.rgb; s.glow = t.rgb * vInfo.x; }
}
`;
