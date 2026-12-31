/** Kinds 60–79: leaves, grass, rock, water. See generic.ts for the rules. */
export const SURF_NATURE = /* glsl */ `
void surfNature(int k, inout Surf s) {
  if (k == 60) s.color *= 0.75 + 0.5 * vnoise(vLocal.xz * 0.8 + vLocal.y);
}
`;
