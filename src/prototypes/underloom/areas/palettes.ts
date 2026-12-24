import type { AreaId, Palette } from '../game/types';

/** Zone palettes from docs/underloom/research-art.md. One hue family owns each place. */
export const palettes: Record<AreaId | 'shaft', Palette> = {
  /** Hub. Sepia, late, warm stoves. */
  selvage: {
    fog: 0xbeab8a,
    fogNear: 10,
    fogFar: 130,
    skyTop: 0x8f7f68,
    skyLow: 0xc7b694,
    cloud: 0xd9c9a6,
    far: 0xcdbb98,
    sun: 0xffd9a0,
    sunDir: [-0.55, 0.62, 0.45],
    sunPower: 0.85,
    ambient: 0x9a8c78,
    ground: 0x5a4a3a,
    shadow: 0x2b231c,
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
    fog: 0xa3a0b8,
    fogNear: 14,
    fogFar: 170,
    skyTop: 0x62607f,
    skyLow: 0xc3c0d0,
    cloud: 0xd9d4de,
    far: 0xb4b1c6,
    sun: 0xf3e9dc,
    sunDir: [0.5, 0.72, 0.38],
    sunPower: 0.95,
    ambient: 0x8f8a9c,
    ground: 0x4e4858,
    shadow: 0x26222e,
    accent: 0x4a8a82,
  },
};
/** Same meaning everywhere: thread you can climb, swing or use; danger; safety and speech. */
export const signal = { thread: 0xe9b44c, threat: 0xd9482b, safe: 0xe6dcc0 };
