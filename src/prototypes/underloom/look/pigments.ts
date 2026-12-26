import * as T from 'three';

export type Ramp = string[];
/** Shadows lean cool and violet, lights lean to cream, everything stays close to grey so a tint can own the hue. */
export const ramps = {
  stone: ['#2c2729', '#4a4342', '#6f6660', '#958b80', '#b5ab9b', '#d0c7b4', '#ebe3cf'],
  chalk: ['#3c3536', '#6b605b', '#968a7e', '#b9ad9d', '#d3c8b6', '#e6dcc9', '#f6eedd'],
  wood: ['#231d1e', '#40352f', '#665547', '#8c7865', '#ad9880', '#cbb89d', '#e6d7bd'],
  metal: ['#1f1d20', '#3b383a', '#5d5958', '#827d78', '#a8a298', '#cbc5b7', '#ece6d6'],
  copper: ['#2b2723', '#4a4a40', '#68756a', '#86998c', '#a2b6a7', '#c0cfbd', '#dfe5d1'],
  brass: ['#2f2620', '#574631', '#816a45', '#a98f5f', '#c9b07b', '#e2cf9e', '#f6ebc8'],
  cloth: ['#332d2f', '#5a5050', '#837875', '#a59a92', '#c0b6aa', '#d8cfc1', '#efe7d8'],
  moss: ['#20231c', '#3a4032', '#5b624c', '#7e8568', '#9fa486', '#bfc1a2', '#dcdcc0'],
  bone: ['#3d332d', '#6d5f51', '#9b8a75', '#c0af96', '#d8cab0', '#e9dfc8', '#f8f2e0'],
  ink: ['#0e0c0f', '#1a171b', '#29262a', '#3c383a', '#55504e', '#746d66', '#989083'],
  rust: ['#221817', '#3d2a24', '#614538', '#825f4c', '#9e7b63', '#b99c81', '#d2bda3'],
  // The three dyes. Muted: the light in their rooms does the shouting.
  madder: ['#200f10', '#43191a', '#6e2b27', '#934239', '#b2645a', '#cb8f82', '#e4bfae'],
  woad: ['#0f131d', '#1c283b', '#2f435f', '#486485', '#6d89a6', '#9db2c5', '#cfdae0'],
  weld: ['#1f1a0f', '#403617', '#6b5c24', '#938138', '#b5a45b', '#d0c48c', '#ebe3bf'],
  /** Snow that is lint: lilac where it is deep in shade, never quite white. */
  lint: ['#4a4560', '#726d8a', '#9a96b0', '#bab7ca', '#d3d1dc', '#e6e4e9', '#f6f4f3'],
  wool: ['#2c231d', '#4f3f33', '#76604c', '#9b8166', '#bba283', '#d7c3a4', '#efe3cc'],
  sand: ['#3b2c1c', '#604a30', '#8b6e47', '#b09062', '#cbae7f', '#e0c99f', '#f3e5c6'],
  amber: ['#2a1a10', '#553016', '#8c5420', '#c07f33', '#e5ab53', '#f7d387', '#fff2c6'],
  slate: ['#16191e', '#2a2f37', '#434b55', '#606a75', '#828c96', '#a9b2b9', '#d8dee0'],
  verdigris: ['#16211e', '#27403a', '#3d6459', '#5a8a7a', '#82ab99', '#acc9b8', '#dcebdd'],
  gilt: ['#2b1c10', '#5a3c1c', '#8d6530', '#ba8e48', '#d9b46c', '#f0d79a', '#fdf3cf'],
  rose: ['#241313', '#472626', '#6f403d', '#97625a', '#b98a7c', '#d5b3a2', '#efdccb'],
  marble: ['#54504a', '#7f7a70', '#a59f93', '#c4beb0', '#dad5c8', '#ebe7dc', '#fbf9f2'],
  night: ['#0a0d15', '#151b29', '#242e42', '#3a475f', '#586781', '#8290a6', '#bcc7d3'],
  gill: ['#2a1712', '#58301e', '#8e4f2b', '#bf7640', '#dd9d62', '#f0c592', '#fcebcf'],
} satisfies Record<string, Ramp>;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** `n` mixed tubes from a ramp. */
export function mix(ramp: Ramp, n: number) {
  const s = ramp.map(rgb);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * (s.length - 1),
      k = Math.min(s.length - 2, Math.floor(t));
    return s[k].map((c, j) => c + (s[k + 1][j] - c) * (t - k));
  });
}
/** Nearest up close, mipmapped far away, repeating. `data` starts at the bottom row. */
export function texels(data: Uint8Array, w: number, h: number, raw = true): T.DataTexture {
  if (raw) bleed(data, w, h);
  const t = new T.DataTexture(data, w, h, T.RGBAFormat);
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.NearestFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}
const sides = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/** Give the holes in a cutout the colour of their nearest edge, or distant mips turn grey-black. */
function bleed(d: Uint8Array, w: number, h: number) {
  const known = new Uint8Array(w * h);
  let holes = 0;
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3]) known[i] = 1;
    else holes++;
  }
  for (let pass = 0; pass < 8 && holes; pass++) {
    const was = known.slice();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (was[i]) continue;
        for (const [a, b] of sides) {
          const j = ((y + b + h) % h) * w + ((x + a + w) % w);
          if (!was[j]) continue;
          for (let c = 0; c < 3; c++) d[i * 4 + c] = d[j * 4 + c];
          known[i] = 1;
          break;
        }
      }
  }
}
