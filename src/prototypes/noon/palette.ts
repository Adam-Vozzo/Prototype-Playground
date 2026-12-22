/**
 * The colour of every hour, for each day. Baked to a small lookup texture
 * (hour across, role down) that all shaders read, so ground, sky, fog, sea and
 * shadows always agree about what time it is.
 */
import { ClampToEdgeWrapping, DataTexture, HalfFloatType, LinearFilter, RepeatWrapping, RGBAFormat, DataUtils } from 'three';

/** Rows of the texture. Keep in step with ROLE_GLSL. */
export const ROLES = ['zen', 'mid', 'hor', 'nad', 'sun', 'amb', 'bnc', 'gA', 'gB', 'gC', 'deep', 'ink'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_GLSL = ROLES.map((r, i) => `#define ${r.toUpperCase()} ${i}.`).join('\n') + `\n#define ROLE_N ${ROLES.length}.`;

type Key = { t: number; power: number } & Record<Role, string>;
const k = (t: number, power: number, zen: string, mid: string, hor: string, nad: string, sun: string, amb: string, bnc: string, gA: string, gB: string, gC: string, deep: string, ink: string): Key =>
  ({ t, power, zen, mid, hor, nad, sun, amb, bnc, gA, gB, gC, deep, ink });

/* zenith, middle sky, horizon, below the horizon, sunlight, skylight in shadow, bounce, three grounds, deep water, ink */
const TODAY: Key[] = [
  k(0, 0, '#03050c', '#070b18', '#0c1326', '#04060e', '#000000', '#34427a', '#1c2650', '#2c386a', '#1e2750', '#3c4278', '#02040a', '#8fb8ff'),
  k(3, 0, '#060a1c', '#101a38', '#22345e', '#0a1024', '#000000', '#3a4a86', '#222c58', '#344078', '#25305e', '#4a5088', '#050a18', '#8fb8ff'),
  k(4.5, 0, '#16204a', '#3f4584', '#d98a86', '#2a2850', '#ff9a6a', '#5a5e9c', '#40406e', '#6d6a98', '#544d80', '#8f86ac', '#10142e', '#c9b8ff'),
  k(5.6, 1.9, '#4c86a8', '#e2b6b0', '#ffdca6', '#c98d86', '#ffb887', '#7f86c4', '#a87f9a', '#eab59c', '#c9838f', '#f4d8bc', '#23405a', '#3b2c5c'),
  k(8, 2.2, '#2f8bab', '#96cfce', '#f7edd2', '#cdb49c', '#ffe3b8', '#6f8ccc', '#a89a9c', '#ecc3a4', '#d98f86', '#a9cdbf', '#1d4a5c', '#2c2f5e'),
  k(12, 2.35, '#0d6675', '#3da199', '#f4e9b4', '#c6a052', '#fff1cf', '#5268c4', '#a08a70', '#eedab4', '#e2a836', '#e88f74', '#114452', '#1d2a5e'),
  k(15, 2.2, '#115b6c', '#4c9885', '#f8d088', '#b57a3c', '#ffdf9e', '#4a4ea8', '#96705c', '#eabd78', '#cf7f45', '#efdcb6', '#123e4c', '#251f52'),
  k(17.4, 2.1, '#154b57', '#87895c', '#ff9c3e', '#a5482a', '#ffb872', '#45358a', '#84504a', '#d99a68', '#96566c', '#efc48c', '#15303e', '#20143e'),
  k(18.7, 1.9, '#22305e', '#a04c5e', '#ff6c2c', '#7c2a34', '#ff8a50', '#40307c', '#5c3248', '#a86a64', '#5e3658', '#dc9c74', '#1a1e38', '#160d2e'),
  k(20, 0, '#0f1438', '#392660', '#a83e6c', '#2a1436', '#ff5030', '#54489c', '#45305e', '#6a4482', '#47326a', '#8e5a82', '#0e0e26', '#ff9ec0'),
  k(22, 0, '#060a1c', '#11163a', '#2a2658', '#0a0b20', '#000000', '#40498e', '#262a5c', '#3a3c78', '#282a5a', '#544c8a', '#06081a', '#b8a8ff'),
];
/* The sea: milk, jade and pewter, everything newly made. */
const YESTERDAY: Key[] = [
  k(0, 0, '#02070a', '#051116', '#0a2024', '#030a0e', '#000000', '#163438', '#0c2024', '#28484c', '#1c363a', '#345c5c', '#020c10', '#9ff5e0'),
  k(3, 0, '#051216', '#0c2a30', '#1f5254', '#082024', '#000000', '#1f464a', '#143034', '#38605f', '#284848', '#4a7a76', '#04181c', '#9ff5e0'),
  k(4.5, 0, '#123c46', '#4a8484', '#e8c4a4', '#245058', '#ffc49a', '#62969a', '#4a7478', '#8cb0a8', '#6c948f', '#b4ccc0', '#0a2e34', '#d8fff0'),
  k(5.6, 1.8, '#6fb0b4', '#cfe2d0', '#fff0cc', '#7ab0a8', '#ffd6ac', '#86b4bc', '#a4bcb0', '#efe6d4', '#cfe0d2', '#fbf6ea', '#125058', '#1d4a50'),
  k(8, 2.1, '#58aab4', '#b4dcd4', '#f8f8e8', '#6cb0a8', '#fff2da', '#7cb0c0', '#a8c4bc', '#f4f2e6', '#d4e6da', '#fdfcf4', '#0e5a62', '#164650'),
  k(12, 2.2, '#3f9ea2', '#94d0c4', '#f4f8e4', '#5cb0a4', '#fffbec', '#74acbc', '#a8ccc0', '#f8f8ee', '#d8ebdc', '#ffffff', '#0a6468', '#10424c'),
  k(15, 2.1, '#46988e', '#a0ccb0', '#faf0c8', '#5ca890', '#fff0c8', '#70a0ac', '#a4c0a8', '#f8f2dc', '#dce4c4', '#fffaec', '#0c5a58', '#143c42'),
  k(17.4, 2.0, '#3c7a80', '#b8bc98', '#ffd090', '#58907c', '#ffd094', '#6a84a0', '#9c9c8c', '#f2dcbc', '#d8c49c', '#fbeed4', '#0e444a', '#142c3a'),
  k(18.7, 1.8, '#285a6c', '#a88c8c', '#ffa87c', '#3c6068', '#ffa070', '#567090', '#6c6c78', '#d4b0a0', '#a48c8c', '#ecccb4', '#0c303c', '#0e1c2c'),
  k(20, 0, '#0c2c3c', '#305868', '#a8848c', '#143440', '#ff8060', '#345c70', '#284450', '#5c7c84', '#446068', '#7c9494', '#061c26', '#b0fff0'),
  k(22, 0, '#040f16', '#0c2a34', '#1f4850', '#061820', '#000000', '#1c4048', '#122c34', '#34585c', '#244246', '#467070', '#031218', '#9ff5e0'),
];
/* The sky: tomorrow swaps earth and air. Warm paper above and below, deep blues underfoot. */
const TOMORROW: Key[] = [
  k(0, 0, '#0a0508', '#160b12', '#2a1420', '#0a0508', '#000000', '#3a2438', '#20121e', '#2c2450', '#1e1a3c', '#40305c', '#0a0410', '#ffc8a0'),
  k(3, 0, '#1a0c18', '#3a1a2c', '#6e3040', '#1e0e18', '#000000', '#4a3052', '#2c1a30', '#363068', '#282450', '#503c74', '#120818', '#ffc8a0'),
  k(4.5, 0, '#5c3450', '#b8687c', '#ffb48c', '#8a4c5c', '#ffb090', '#8070a4', '#604c74', '#5a58a0', '#444684', '#7c68ac', '#241430', '#fff0dc'),
  k(5.6, 1.7, '#e8a48c', '#f8cca0', '#fff0c4', '#f0b898', '#ffd8b0', '#8c94d0', '#a890a8', '#4a78b4', '#38609c', '#86acd0', '#503450', '#fff6e4'),
  k(8, 2.0, '#f0b478', '#f8d8a4', '#fff6dc', '#f4cca4', '#fff0d0', '#7c98d8', '#a89ca8', '#2f7ab0', '#1f5c94', '#88c0d0', '#604058', '#fff8ec'),
  k(12, 2.1, '#f2c04c', '#f8dc8c', '#fffae4', '#f6dca0', '#fffae0', '#6c8cd8', '#a8a098', '#1c6fae', '#124e8e', '#6cc0c0', '#5c4c48', '#fffaf0'),
  k(15, 2.0, '#ee9e54', '#f6c484', '#fff2cc', '#f2bc8c', '#fff0c0', '#6878cc', '#a08c94', '#2460a4', '#1c4484', '#6cacb8', '#5c3c48', '#fff6e8'),
  k(17.4, 1.9, '#d86e58', '#f09c70', '#ffe0a0', '#e08c74', '#ffd090', '#6c5cb8', '#907490', '#3a4c98', '#2c3878', '#7c8cb8', '#50283c', '#fff0e0'),
  k(18.7, 1.7, '#8c3c5c', '#d06468', '#ffb074', '#a8505c', '#ffa468', '#5c4498', '#6c4874', '#3c3a80', '#2c2c64', '#7468a0', '#381a34', '#ffe4d0'),
  k(20, 0, '#3a1a40', '#7a3058', '#d8606c', '#481e40', '#ff7050', '#4c3480', '#3c2454', '#3a3070', '#2a2456', '#5c4888', '#1c0c24', '#ffd0b8'),
  k(22, 0, '#160a1c', '#321634', '#60284c', '#1a0c1e', '#000000', '#3c2864', '#26163c', '#2e285c', '#201e46', '#443468', '#0e0618', '#ffc8b0'),
];
/* The day after: nothing has happened here yet. */
const AFTER: Key[] = [
  k(0, 1.1, '#f4efe4', '#f8f4ea', '#fffdf6', '#efe8da', '#fff8ea', '#d8d6e4', '#e0d8cc', '#f6f1e6', '#f0eadc', '#fbf8f0', '#d8d0c0', '#2a2440'),
];

const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function oklab(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = toLin(((n >> 16) & 255) / 255), g = toLin(((n >> 8) & 255) / 255), b = toLin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function linear([L, A, B]: number[]): [number, number, number] {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}
/** Hex colour to linear RGB, for uniforms and vertex tints. */
export const lin = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [toLin(((n >> 16) & 255) / 255), toLin(((n >> 8) & 255) / 255), toLin((n & 255) / 255)];
};

const SETS = [YESTERDAY, TODAY, TOMORROW, AFTER];
const N = 192;
const cache: (Float32Array | undefined)[] = [];

function bake(day: number): Float32Array {
  const hit = cache[day];
  if (hit) return hit;
  const keys = SETS[day];
  const out = new Float32Array(N * ROLES.length * 4);
  ROLES.forEach((role, row) => {
    const labs = keys.map((key) => oklab(key[role]));
    for (let i = 0; i < N; i++) {
      const t = ((i + 0.5) / N) * 24;
      let a = keys.length - 1;
      while (a > 0 && keys[a].t > t) a--;
      const b = (a + 1) % keys.length;
      const span = b ? keys[b].t - keys[a].t : 24 - keys[a].t || 24;
      const f = keys.length > 1 ? (t - keys[a].t) / span : 0;
      const rgb = linear([0, 1, 2].map((c) => labs[a][c] + (labs[b][c] - labs[a][c]) * f));
      const p = role === 'sun' ? keys[a].power + (keys[b].power - keys[a].power) * f : 1;
      const o = (row * N + i) * 4;
      out[o] = rgb[0] * p;
      out[o + 1] = rgb[1] * p;
      out[o + 2] = rgb[2] * p;
      out[o + 3] = 1;
    }
  });
  return (cache[day] = out);
}

export function paletteTexture(day: number): DataTexture {
  const src = bake(day);
  const half = new Uint16Array(src.length);
  for (let i = 0; i < src.length; i++) half[i] = DataUtils.toHalfFloat(src[i]);
  const t = new DataTexture(half, N, ROLES.length, RGBAFormat, HalfFloatType);
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;
  t.wrapT = ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** A palette colour on the CPU, as linear RGB. */
export function palette(day: number, role: Role, hour: number): [number, number, number] {
  const d = bake(day);
  const i = Math.floor((((hour % 24) + 24) % 24) / 24 * N) % N;
  const o = (ROLES.indexOf(role) * N + i) * 4;
  return [d[o], d[o + 1], d[o + 2]];
}
/** The same as a CSS colour. */
export function paletteCss(day: number, role: Role, hour: number): string {
  const g = (c: number) => Math.round(255 * Math.min(1, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
  const [r, gg, b] = palette(day, role, hour);
  return `rgb(${g(r)}, ${g(gg)}, ${g(b)})`;
}
