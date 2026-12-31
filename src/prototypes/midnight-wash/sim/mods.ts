import type { Mods } from '../core/types';

/** No parts fitted. A part is a function that changes a few of these; see Mods in core/types.ts for what each does. */
export const neutral = (): Mods => ({
  nearNerve: 1, draftNerve: 1, slideNerve: 1,
  wallNerve: 0, rainNerve: 0, tunnelNerve: 0, oncomingNerve: 0, behindNerve: 0, aheadNerve: 0, hotNerve: 0,
  nerveDrip: 0, shiftNerve: 0, passNerve: 0, flashNerve: 0, hitNerve: 0,
  nearReach: 0, chainTime: 1, chainPower: 1, nearKick: 0, nearCool: 0, nearHeal: 0, nearSpirit: 0,
  slideKick: 1, slideCool: 0, slideHeal: 0, slideSpirit: 0, slideGrip: 1, slideScrub: 1,
  draftReach: 1, draftWide: 1, draftPower: 1, draftHeat: 1, draftHeal: 0, draftShield: 0,
  boostPower: 1, boostCost: 1, boostHeat: 1, tunnelBoost: 0, rainBoost: 0, behindBoost: 0, hotBoost: 0, hurtBoost: 0,
  nearFree: 0, slideFree: 0, passFree: 0, boostGrip: 0,
  hotPower: 0, hurtPower: 0, rainPower: 0, tunnelPower: 0, nervePower: 0, rainCool: 1, tunnelCool: 1, heatLimit: 100, cookedTime: 1,
  rainGrip: 0, hotGrip: 0, draftGrip: 0, fastGrip: 0, brakeGrip: 0,
  wallDamage: 1, hitDamage: 1, wallScrub: 1, mend: 0, guard: 0, bully: 0,
  theirDrain: 1, yourDrain: 1, passSpirit: 0, flashSpirit: 0, hitSpirit: 1,
  traffic: 1, flashClears: 0, notice: 1, shake: 1, jolt: 1,
});
