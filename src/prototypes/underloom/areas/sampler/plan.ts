/**
 * Where everything in the Sampler is, in metres. +x east, -z north, y 0 is the level of the Hoop.
 * The embroidered map on the Hoop's floor is drawn from the same numbers.
 */
export const hoop = { x: 0, z: 34, r: 13 };
export const gate = { x: 0, z: 52, w: 14, d: 10 };
export const bench = { x: -18, z: 51, w: 18, d: 13 };
export const beat = { x: 18.5, z: 51, w: 18, d: 13 };
/** Running Stitch: an apron, the sprint lane, the dashes, and the high road of moving parts. */
export const apron = { x: -41, z: 38, w: 22, d: 24 };
export const lane = { x: -24, w: 5, from: 26, to: -34 };
export const dashes = { x: -46, w: 3.4, from: 26, long: 3.6, gaps: [2, 3, 4, 5, 6, 7, 8, 9] };
/** Where the last dash ends. */
export const dashesEnd = dashes.gaps.reduce((z, g) => z - g - dashes.long, dashes.from);
/** `crest`: where all five slopes meet their shelf. */
export const slopes = { x: -34, z: 11.75, w: 13, d: 22.5, crest: 9 };
export const ladder = { x: -31, z: -53, w: 34, d: 15 };
export const cross = { x: 0, z: 3, inner: 11, outer: 15.5, pit: -5.5 };
export const knot = { x: 3, y: 4, z: -33, w: 32, d: 22 };
export const linen = { x: 11, y: 4, z: -53, w: 15, d: 13 };
export const chain = { x: 26, y: 6, z: -38, w: 9, d: 9 };
export const landing = { x: 61, y: 8, z: -45, w: 10, d: 10 };
export const terrarium = { x: 38, z: 1, w: 40, d: 46, floor: -14 };
/** The needle: from its point, under the Linen, up to its eye above the north-west corner. */
export const needle = { tip: [46, -30, -44], eye: [-52, 62, -70] } as { tip: [number, number, number]; eye: [number, number, number] };
