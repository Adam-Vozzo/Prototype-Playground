import { defineScene } from '../engine/kit';
import { SKIN, hand, head } from './figure';
export const studio = defineScene({ loop: 6, build(k) {
  k.sky({ stops: [[-0.2, 0xe9c9a0], [0.02, 0xf4dcae], [0.14, 0xc9d3cb], [0.34, 0x7fb0c4], [1, 0x285a86]] });
  k.light({ dir: [-0.5, 0.75, 0.55], tones: 'day', rim: { color: 0xffd9a0, power: 0.4 }, area: { r: 60, at: [0, 10, 0] } });
  k.clay('a', { res: 3, at: [-22, 0, 0] }, (c) => head(c));
  k.clay('b', { res: 3, at: [0, 0, 0] }, (c) => head(c, { mouth: 0.9, mood: -1, eyes: 1, strong: true, skin: SKIN.warm }));
  k.clay('c', { res: 3, at: [22, 0, 0] }, (c) => head(c, { eyes: 0, mood: 0.6, skin: SKIN.brown }));
  k.clay('h1', { res: 3, at: [40, 14, 0], rot: [0, -60, 0] }, (c) => hand(c, 1, 'grip', SKIN.fair));
  k.clay('h2', { res: 3, at: [54, 14, 0], rot: [0, -60, 0] }, (c) => hand(c, 1, 'open', SKIN.fair));
}, audio: { layers: [] } });
