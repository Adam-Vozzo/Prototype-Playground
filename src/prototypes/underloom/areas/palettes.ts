import type { AreaId, Palette } from '../game/types';

/** Zone palettes from docs/underloom/research-art.md. One hue family owns each place. */
export const palettes: Record<AreaId | 'shaft', Palette> = {
  /** Hub. Sepia, late, warm stoves. The shade is cool so lamplight has something to be warm against. */
  selvage: {
    fog: 0xbcab90,
    fogNear: 10,
    fogFar: 130,
    skyTop: 0x8f806c,
    skyLow: 0xc8b89c,
    cloud: 0xdccfb0,
    far: 0xf6eed8,
    sun: 0xf6dfba,
    sunDir: [-0.55, 0.62, 0.45],
    sunPower: 0.94,
    ambient: 0x9da598,
    ground: 0x555447,
    shadow: 0x222826,
    accent: 0x2f6b5e,
  },
  /** The wild shaft seen through gates. Green fog. */
  shaft: {
    fog: 0x8fac88,
    fogNear: 4,
    fogFar: 60,
    skyTop: 0x4f7464,
    skyLow: 0xa9c29b,
    cloud: 0xc2d4ac,
    far: 0x9db894,
    sun: 0xdcebc4,
    sunDir: [0.2, 0.9, -0.3],
    sunPower: 0.6,
    ambient: 0x7c9078,
    ground: 0x3c4a3a,
    shadow: 0x1f271d,
    accent: 0x7fe0cf,
  },
  /** Testing space. Violet haze, bone light. */
  sampler: {
    fog: 0x9f9ab8,
    fogNear: 17,
    fogFar: 176,
    skyTop: 0x5c5881,
    skyLow: 0xc4bfd2,
    cloud: 0xe0d8dc,
    far: 0xb4b1c6,
    sun: 0xf9ead2,
    sunDir: [0.5, 0.72, 0.38],
    sunPower: 1.04,
    ambient: 0x8a849c,
    ground: 0x4a4358,
    shadow: 0x231e2d,
    accent: 0x4a8a82,
    // The Terrarium's floor is at -14 and has air of its own.
    low: { y: -15, color: 0x716c90, thickness: 0.9, soften: 30 },
  },
};
/** Same meaning everywhere: thread you can climb, swing or use; danger; safety and speech. */
export const signal = { thread: 0xe9b44c, threat: 0xd9482b, safe: 0xe6dcc0 };
