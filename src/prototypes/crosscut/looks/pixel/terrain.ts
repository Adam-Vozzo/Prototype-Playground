import { bearing, centre, court, polar, radial, sector, trees } from '../../court';
import { bayer, hash, noise } from './pixels';
import { lampArt, lampInk } from './sprites';

const tau = 2 * Math.PI;
const { low, high, ring, outer, halfAngle, landing, stairs } = court;
// Leave room for the sleeping forest around the walkable island.
export const margin = 448;
export const sky = '#050a13';

const rgb = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const ramp = (s: string) => s.split(' ').map(rgb);
const slate = ramp('#090f18 #111a25 #192530 #22313b #2d3e47 #3c4f55 #546866 #7d8c7c');
const moss = ramp('#08130f #0d1e19 #142c22 #1d3d2a #2b5231 #456b38 #6d8840 #a1a852');
const leaf = ramp('#050d11 #08171a #0d2424 #14352f #1f4b39 #326344 #55804b #8aa257');
const deep = ramp('#050a13 #060d16 #08121b #0b1a22 #0f242a #143032 #1a3c38 #234a3f');
const brass = ramp('#1d1a1c #2d2622 #433627 #5d4a2e #7d6336 #a8843f #d9ae52 #ffe08a');
type Ramp = number[][];

export const lamps = Array.from({ length: stairs * 2 }, (_, i) =>
  polar(high + 12, Math.floor(i / 2) * sector + (i % 2 ? 1 : -1) * (halfAngle + 0.02)));

// Paint form and height first, then place the lamps. One pass at load, with
// one texel per art pixel. Nothing here runs again during a duel.
export function paintIsland(unit: number) {
  const size = Math.ceil((court.size + margin * 2) / unit / 2) * 2;
  const surface = document.createElement('canvas');
  surface.width = surface.height = size;
  const g = surface.getContext('2d', { alpha: false })!;
  const image = g.createImageData(size, size);
  const out = image.data;
  const color = new Float32Array(size * size * 3), tall = new Float32Array(size * size);
  const warm = new Float32Array(size * size), bright = new Uint8Array(size * size);
  const origin = centre.x + margin;
  const at = (v: number) => (v + origin) / unit;

  function put(i: number, j: number, colors: Ramp, value: number, height: number) {
    if (i < 0 || j < 0 || i >= size || j >= size) return;
    const c = colors[Math.max(0, Math.min(7, Math.floor(value + (bayer(i, j) - 0.5) * 0.42)))];
    const k = j * size + i;
    color[k * 3] = c[0];
    color[k * 3 + 1] = c[1];
    color[k * 3 + 2] = c[2];
    tall[k] = height;
  }
  // Irregular courses of stone. Returns distance to a joint and one tone per slab.
  let edge = 0, tone = 0;
  function slab(r: number, a: number, start: number, tallness: number, stretch: number, warp: number) {
    const row = Math.floor((r - start) / tallness);
    const count = Math.max(5, Math.round((start + (row + 0.5) * tallness) * tau / (tallness * stretch)));
    const u = ((a / tau + 2 + hash(row, 3)) * count) % count, cell = Math.floor(u), f = u - cell;
    const across = Math.min(f, 1 - f) * tau * r / count;
    const fr = (r - start) / tallness - row, along = Math.min(fr, 1 - fr) * tallness;
    edge = Math.min(across, along, (across + along) * 0.62) + warp;
    tone = hash(row, cell, 9);
  }

  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = (i + 0.5) * unit - origin, y = (j + 0.5) * unit - origin;
    const r = Math.hypot(x, y), a = Math.atan2(y, x);
    const spoke = Math.round(a / sector) * sector, off = Math.abs(a - spoke);
    const broad = noise(x / 150, y / 150, 1) * 0.65 + noise(x / 58, y / 58, 2) * 0.35;
    const clump = noise(x / 19, y / 19, 3), speck = hash(i, j, 4), grit = noise(i / 2.1, j / 2.1, 5);
    // Moss folds through the stone in slow mineral bands with pale grains.
    const fold = Math.sin(noise(x / 120, y / 120, 14) * 15 + noise(x / 44, y / 44, 15) * 3.4);
    const grain = hash(i >> 1, j >> 1, 16) > 0.93 && (i & 1) + (j & 1) === 0;
    const mossy = (value: number, h: number) => put(i, j, moss,
      value + fold * 0.55 + (grit - 0.5) * 2.1 + (clump - 0.5) * 1.2 + (speck > 0.985 ? 2 : grain ? 1 : 0), h + grit * 1.6);
    if (r > outer + 44 + clump * 34) {
      put(i, j, deep, 0.8 + broad * 1.6 + (grit - 0.5) * 1.5, 0);
    } else if (r > outer) {
      mossy(1.4 - (r - outer) / 50, 0);
    } else if (r >= high) {
      const lx = Math.cos(spoke) * landing, ly = Math.sin(spoke) * landing;
      const q = Math.hypot(x - lx, y - ly);
      const wear = broad + (clump - 0.5) * 0.5;
      if (r > outer - 13) {
        slab(r, a, outer - 13, 13, 5, 0);
        put(i, j, slate, (edge < 1.3 ? 2.8 : 5.8) + tone * 1.3 - (r > outer - 4 ? 1.8 : 0) + (speck > 0.9 ? -1 : 0), edge < 1.3 ? 0 : 3);
      } else if (q < 134) {
        const b = Math.atan2(y - ly, x - lx);
        if (q > 97) {
          slab(q, b, 97, 37, 1.6, (clump - 0.5) * 2);
          put(i, j, slate, edge < 2.6 ? 1.2 : 3.3 + tone * 1.4 + (grit - 0.5) * 0.7, edge < 2.6 ? 0 : 3);
          if (wear > 0.67 && edge < 9) mossy(3.2, 2);
        } else {
          const diamond = Math.abs(Math.cos(b - spoke)) * q * 0.45 + Math.abs(Math.sin(b - spoke)) * q;
          const mark = Math.abs(q - 78) < 2.8 || Math.abs(diamond - 21) < 3;
          put(i, j, mark ? brass : slate, mark ? 3.7 + (grit - 0.5) * 2 : 2.5 + (grit - 0.5) * 1.1, mark ? 1 : 2);
        }
      } else if ((r > 1026 && r < 1314) || off * r < 92) {
        slab(r, a, 1026, 72, 1.5, (clump - 0.5) * 4);
        if (wear + fold * 0.07 > 0.56 + (edge < 8 ? -0.13 : 0.06)) mossy(2.2 + wear, 3);
        else put(i, j, slate, edge < 3.2 ? 1 : 2.6 + tone * 0.9 + (grit - 0.5) * 0.9 + (edge < 8 ? 0.6 : 0) + (speck > 0.975 ? 1.6 : grain ? 0.9 : speck < 0.03 ? -1.3 : 0), edge < 3.2 ? 0 : 2.5 + grit * 0.6);
      } else mossy(2 + broad * 1.5, 2);
    } else if (r > low) {
      if (off <= halfAngle) {
        const n = (r - low) / 20, tread = Math.floor(n), f = n - tread;
        const crack = Math.abs(a - spoke - (hash(tread, Math.round(spoke * 9)) - 0.5) * 0.18) * r < 2.2;
        const side = (halfAngle - off) * r;
        if (side < 15 * clump + 3 && broad + grit * 0.3 > 0.6) mossy(2.6 + tread * 0.12, 2);
        else put(i, j, slate, f < 0.24 ? 4.8 + tread * 0.17 + (speck > 0.8 ? -1 : 0) : f > 0.78 ? 0.9 : crack ? 1.4 : 2.7 + tread * 0.13 + (grit - 0.5) * 0.9, f < 0.24 ? 4 : f > 0.78 ? 0 : 3);
      } else {
        // Face, lit coping, then the dark bed under the trees.
        const into = r - low;
        if (into < 38) {
          slab(r, a, low - 2, 20, 2.1, (clump - 0.5) * 3);
          if (into > 13 && noise(a * 60, 3, 8) > 0.65 - into * 0.004) mossy(1.5 + into / 26, 3);
          else put(i, j, slate, edge < 2.6 ? 0 : 1.2 + tone * 1.1 + into / 38 + (grit - 0.5), edge < 2.6 ? 0 : 2);
        } else if (into < 58) {
          slab(r, a, low + 38, 20, 3.1, (clump - 0.5) * 2);
          if (broad + grit * 0.3 > 0.78) mossy(3.6, 4);
          else put(i, j, slate, edge < 2 ? 1.6 : into < 44 ? 6.1 : 4.3 + tone + (grit - 0.5), edge < 2 ? 0 : 5);
        } else mossy(0.9 + broad, 1);
      }
    } else {
      const shade = r > low - 66 && off > halfAngle ? (r - low + 66) / 38 : 0;
      if (Math.abs(r - ring) < 21) {
        slab(r, a, ring - 21, 42, 1.7, (clump - 0.5) * 2.5);
        const lip = r > ring + 14 ? 1.4 : r < ring - 15 ? -1.1 : 0;
        put(i, j, slate, edge < 2.7 ? 1 : 3.7 + tone * 1.3 + lip + (grit - 0.5) * 0.9 + (speck > 0.97 ? 1 : 0), edge < 2.7 ? 0 : 4);
        if (broad + grit * 0.25 > 0.94 && r > ring + 10) mossy(3.2, 4);
      } else if (r > ring) {
        if (off <= halfAngle) {
          slab(r, a, ring + 21, 36, 2.3, (clump - 0.5) * 3);
          if (broad + clump * 0.2 > 0.72) mossy(2.8, 2);
          else put(i, j, slate, edge < 2.8 ? 1.1 : 2.6 + tone * 0.9 + (grit - 0.5) * 0.8, edge < 2.8 ? 0 : 2.5);
        } else mossy(2.7 + broad * 1.3 - shade, 2);
      } else {
        // Keep the duelling floor close in value. Brass is a buried drawing,
        // while the pale stones and moss gather at its edge.
        slab(r, a, 97, 77, 1.55, (clump - 0.5) * 3.4);
        const fringe = (r - 470) / 190 + (broad - 0.5) * 1.8 + (clump - 0.5) * 0.7;
        const crack = tone > 0.72 && Math.abs(noise(x / 34, y / 34, 12) - 0.5) < 0.022;
        let value = edge < 2.7 || crack ? 1.05 : 2.35 + tone * 0.62 + (broad - 0.5) * 1.1 + (grit - 0.5) * 0.6;
        if (edge > 2.7 && edge < 6.5) value += 0.4;
        if (speck > 0.988) value += 1;
        else if (speck < 0.014) value -= 1;
        put(i, j, slate, value, edge < 2.7 || crack ? 0 : 2 + grit * 0.4);
        if (fringe > 1.06 || (fringe > 0.68 && edge < 5)) mossy(1.9 + Math.min(1.2, fringe), 2.6);
        const petal = 540 * Math.abs(Math.cos(4 * a)), slope = 2160 * Math.sin(4 * a) / Math.max(40, r);
        const vein = Math.abs(r - petal) / Math.sqrt(1 + slope * slope);
        const long = Math.round(a / sector) % 2 ? 88 : 140;
        const star = r < long && off * r < 27 * (1 - r / long) + 0.5;
        const line = Math.abs(r - 150) < 3.3 || Math.abs(r - 88) < 2.2 || Math.abs(r - 610) < 2.4;
        if (star) put(i, j, brass, (a - spoke > 0 ? 1.3 : 2.9) + (grit - 0.5) * 1.2, 3);
        else if ((line || (r > 150 && vein < 2.7)) && grit > 0.25 && fringe < 0.7) put(i, j, brass, line ? 2.4 : 1.9 + grit * 0.7, 1);
        if (r < 13) put(i, j, brass, r < 7 ? 5 : 1, 4);
      }
    }
    // Carved rails overlap the terrace and lower lawn at both stair mouths.
    const rail = off - halfAngle - 0.018;
    if (Math.abs(rail) < 0.019 && r > low - 12 && r < high + 22) {
      const pale = Math.abs(rail) < 0.014, joint = (r - low + 24) % 58 < 4;
      const lit = rail < 0 || r > high + 15;
      put(i, j, slate, !pale ? 0 : joint ? 1.8 : (lit ? 6.3 : 4.3) + (grit - 0.5) * 1.2, pale ? 6 : 0);
      if (pale && broad + grit * 0.4 > 0.86) mossy(4.1, 6);
    }
  }

  // Overlapping leaf clusters, each with its own lit top and ragged edge.
  let seed = 731;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function blob(cx: number, cy: number, radius: number, colors: Ramp, lift: number) {
    for (let j = Math.floor(cy - radius); j <= cy + radius; j++) for (let i = Math.floor(cx - radius); i <= cx + radius; i++) {
      const dx = (i - cx) / radius, dy = (j - cy) / radius;
      const n = noise(i / 1.9, j / 1.5, 21), d = Math.hypot(dx, dy) + (n - 0.5) * 0.55;
      if (d > 0.88) continue;
      put(i, j, colors, 2.5 + lift - dx * 1.1 - dy * 2 + (n - 0.45) * 2.7, 4 + (1 - d) * 5 + n * 2);
    }
  }
  function tree(wx: number, wy: number, radius: number, colors: Ramp, lift: number) {
    const cx = at(wx), cy = at(wy), s = radius / unit;
    for (let j = Math.floor(cy - s); j < cy + s * 1.7; j++) for (let i = Math.floor(cx - s); i < cx + s * 1.8; i++) {
      if (i < 0 || j < 0 || i >= size || j >= size) continue;
      const d = Math.hypot((i - cx - s * 0.4) / s, (j - cy - s * 0.45) / s);
      if (d < 0.95 + bayer(i, j) * 0.25) for (let k = 0; k < 3; k++) color[(j * size + i) * 3 + k] *= 0.5;
    }
    blob(cx, cy, s, colors, -1.7);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const b = i * tau / n - 1.5 + rnd() * 0.3;
      blob(cx + Math.cos(b) * s * 0.6, cy + Math.sin(b) * s * 0.58, s * (0.38 + rnd() * 0.13), colors, lift - 0.6);
    }
    for (let i = 0; i < 6; i++) blob(cx + (rnd() - 0.6) * s * 0.8, cy + (rnd() - 0.75) * s * 0.7, s * (0.26 + rnd() * 0.17), colors, lift + 0.4);
  }
  const plants: [number, number, number, Ramp, number][] = [];
  for (let layer = 0; layer < 5; layer++) {
    const r = outer + 82 + layer * 88, n = Math.round(r * tau / (layer ? 112 : 92));
    for (let i = 0; i < n; i++) {
      const b = (i + rnd() * 0.7) * tau / n, d = r + (rnd() - 0.5) * 30;
      plants.push([Math.cos(b) * d, Math.sin(b) * d, (layer ? 66 : 50) + rnd() * 25, layer ? deep : leaf, layer ? 0.5 - layer * 0.35 : -0.7]);
    }
  }
  for (let i = 0; i < stairs; i++) for (let j = 0; j < 9; j++) {
    const b = i * sector + 0.235 + rnd() * 0.32, r = 882 + rnd() * 34;
    plants.push([Math.cos(b) * r, Math.sin(b) * r, 28 + rnd() * 14, moss, -0.6]);
  }
  for (const t of trees) plants.push([Math.cos(bearing(t)) * radial(t), Math.sin(bearing(t)) * radial(t), t.radius * 1.12, leaf, 0.25]);
  plants.sort((a, b) => a[1] - b[1]);
  for (const p of plants) tree(...p);

  // Warm light catches the side of a stone or leaf that faces its lamp.
  function shine(wx: number, wy: number, radius: number, power: number) {
    const cx = at(wx), cy = at(wy), s = radius / unit;
    for (let j = Math.max(1, Math.floor(cy - s)); j < Math.min(size - 1, cy + s); j++) for (let i = Math.max(1, Math.floor(cx - s)); i < Math.min(size - 1, cx + s); i++) {
      const dx = cx - i, dy = cy - j, d = Math.hypot(dx, dy);
      if (d >= s) continue;
      const k = j * size + i, q = 1 - d / s;
      const slope = ((tall[k - 1] - tall[k + 1]) * dx + (tall[k - size] - tall[k + size]) * dy) / (d + 2);
      warm[k] += power * q * q * Math.max(0.12, Math.min(2, 0.85 - slope * 0.16));
    }
  }
  for (const l of lamps) shine(l.x - centre.x, l.y - centre.y - 40, 310, 1.65);
  const studs = 56;
  for (let i = 0; i < studs; i++) {
    const b = (i + 0.5) * tau / studs;
    shine(Math.cos(b) * ring, Math.sin(b) * ring, i % 7 ? 42 : 105, i % 7 ? 0.55 : 0.95);
  }
  const stamp = (i: number, j: number, c: number[]) => {
    if (i < 0 || j < 0 || i >= size || j >= size) return;
    const k = j * size + i;
    color.set(c, k * 3);
    bright[k] = 1;
  };
  for (let i = 0; i < studs; i++) {
    const b = (i + 0.5) * tau / studs, cx = Math.floor(at(Math.cos(b) * ring)), cy = Math.floor(at(Math.sin(b) * ring));
    stamp(cx, cy, rgb('#fff0b0'));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) stamp(cx + dx, cy + dy, rgb(i % 7 ? '#8a6231' : '#ffbd4d'));
  }
  for (const l of lamps) {
    const cx = Math.round(at(l.x - centre.x)), cy = Math.round(at(l.y - centre.y));
    lampArt.forEach((row, j) => [...row].forEach((ch, i) => {
      if (lampInk[ch]) stamp(cx + i - 6, cy + j - 15, rgb(lampInk[ch]));
    }));
  }
  // Seeds and tiny flowers live in the leaves, away from the fighting floor.
  for (let i = 0; i < 620; i++) {
    const b = rnd() * tau, inner = i < 150, r = inner ? 850 + rnd() * 90 : outer + 40 + rnd() * 330;
    if (inner && Math.abs(b - Math.round(b / sector) * sector) < halfAngle + 0.06) continue;
    stamp(Math.floor(at(Math.cos(b) * r)), Math.floor(at(Math.sin(b) * r)), rgb(i % 3 ? '#87672f' : i % 9 ? '#c3943e' : '#ffe08a'));
  }

  const dark = rgb(sky), half = court.size / 2 + margin;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const k = j * size + i, x = (i + 0.5) * unit - origin, y = (j + 0.5) * unit - origin, r = Math.hypot(x, y);
    const fade = (half - Math.max(Math.abs(x), Math.abs(y), r * 0.93)) / 230;
    const gone = fade < bayer(i, j);
    // Step the light through short dithered bands instead of blending it.
    const w = Math.floor(Math.min(1.7, warm[k]) * 7 + bayer(i, j)) / 7;
    const cold = bright[k] ? 1 : r < low ? 1.13 - r / low * 0.14 : r < outer ? 0.76 : 0.66;
    for (let c = 0; c < 3; c++) {
      const base = color[k * 3 + c];
      const lit = bright[k] ? base : base * (cold + w * [2.15, 1.18, 0.34][c]) + w * [21, 9, 0][c];
      out[k * 4 + c] = gone ? dark[c] : Math.min(255, lit);
    }
    out[k * 4 + 3] = 255;
  }
  g.putImageData(image, 0, 0);
  return surface;
}
