import type { Palette } from '../../../game/types';
import { SUN } from '../../../look/sun';

const air = { sun: 0xfdf1e4, sunDir: SUN, cloud: 0xf0ecee, accent: 0xb08c60 };
/** The Drifts' own air, beside the shared `drifts`, which is the open floors while the wind blows. */
const palettes: Record<string, Palette> = {
  /** The open floors when it has stopped: you can see to the other end for the first time, and the sun gets in. */
  driftsStill: {
    ...air,
    fog: 0xd6cdd6,
    relief: 0.5,
    fogNear: 22,
    fogFar: 260,
    skyTop: 0x9a96b8,
    skyLow: 0xf0e2dc,
    vista: [90, 1800],
    far: 0xc6bccb,
    sun: 0xffe6c4,
    sunPower: 1.16,
    ambient: 0xb4b2cc,
    ground: 0x8f88a4,
    shadow: 0x342c42,
  },
  /** The arrival: a low sun on snow, and blue in every hollow. Clearer than the other floors, for here one sees how far it goes. */
  driftsField: {
    ...air,
    fog: 0xe0dacf,
    haze: 0x959bc8,
    relief: 0.5,
    fogNear: 18,
    fogFar: 210,
    skyTop: 0x8f93bd,
    skyLow: 0xffe2c6,
    vista: [50, 1200],
    far: 0xc4bdd0,
    sun: 0xffe2bc,
    sunPower: 2,
    ambient: 0x8f9ad0,
    ground: 0x7a7aa6,
    shadow: 0x2a2a48,
    faded: 0.2,
  },
  /** Working floors below: brick, iron and boards, with cold light through packed glass. */
  driftsWorks: {
    ...air,
    fog: 0x8a849c,
    fogNear: 9,
    fogFar: 120,
    skyTop: 0x6b667f,
    skyLow: 0xa9a3b8,
    far: 0x8a849c,
    sunPower: 0.7,
    ambient: 0x9a95ac,
    ground: 0x716b80,
    shadow: 0x292433,
  },
  /** Rooms with a stove and somebody in them. */
  driftsHearth: {
    ...air,
    fog: 0x96807a,
    fogNear: 12,
    fogFar: 110,
    skyTop: 0x6f5d58,
    skyLow: 0xb09a8e,
    far: 0x96807a,
    sunPower: 0.7,
    ambient: 0xa3928a,
    ground: 0x7d6a62,
    shadow: 0x2e2224,
  },
  /** Over the flue: red from below, and steam. */
  driftsVent: {
    ...air,
    fog: 0xa07c78,
    fogNear: 8,
    fogFar: 95,
    skyTop: 0x75595e,
    skyLow: 0xb9908a,
    far: 0xa07c78,
    sunPower: 0.7,
    ambient: 0xa48e92,
    ground: 0x8a5f58,
    shadow: 0x321a1e,
  },
  /** No ground, no roof, no edges. */
  driftsWhite: {
    ...air,
    blind: 1,
    fog: 0xf2f0f5,
    fogNear: 2.5,
    fogFar: 17,
    skyTop: 0xf2f0f5,
    skyLow: 0xf2f0f5,
    cloud: 0xf2f0f5,
    vista: [2.5, 17],
    low: { y: -20, color: 0xf2f0f5, thickness: 0, soften: 26 },
    far: 0xf2f0f5,
    sunPower: 0.35,
    ambient: 0xeeecf8,
    ground: 0xdcd9ea,
    shadow: 0x6a667c,
  },
};
export default palettes;
