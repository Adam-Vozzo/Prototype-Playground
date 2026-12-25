/** Every number worth arguing about, in one place. */
export const T = {
  /** 0–1: multiplies every effect. At 0 the game must still be playable. */
  juice: 1,
  hero: {
    hp: 100,
    speed: 5.4,
    accel: 0.06, // time constants, seconds
    stop: 0.09,
    r: 0.36,
    /** Damage of a ×1 light swing at 12 V. */
    tool: 10,
    gun: 9,
    device: 24,
    /** Foes within this angle and range are aimed at for you. */
    assistDeg: 75,
    assistR: 3.4,
    lockR: 13,
    crit: 0.06,
    critDmg: 2,
    soupCd: 22,
    soupHeal: 0.6,
    fuses: 3,
    ammo: 24,
    buffer: 0.16,
    comboGrace: 0.45,
    pickup: 1.5,
  },
  foe: { wake: 9.5, lose: 26, sepR: 1.05 },
  loot: {
    foeItem: 0.045,
    promotedItem: 1,
    crateItem: 0.07,
    foeCoupons: 0.28,
    foeAmmo: 0.12,
    crateAmmo: 0.25,
    crateSoup: 0.12,
  },
  /** Volts of foes on each floor, by turn. */
  level: [
    [12, 14, 36, 62],
    [12, 92, 116, 142],
    [12, 168, 194, 220],
  ],
} as const;

/** Damage and health multiplier for a voltage. 12 V is ×1. */
export const power = (volts: number): number => 1 + Math.max(0, volts - 12) / 25;
/** Overtime needed to go from grade g to g + 1. */
export const overtimeFor = (g: number): number => Math.round(70 + g * 55 + g * g * 6);
