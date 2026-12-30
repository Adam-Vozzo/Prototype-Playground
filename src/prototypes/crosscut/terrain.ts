import { bearing, centre, court, radial, sector, trees } from './court';

const tau = 2 * Math.PI;
const { low, high, ring, outer, halfAngle, landing } = court;
// Space for crowns and the hanging rock beneath the walkable rim.
export const margin = 160;
export const sky = '#0b1c2e';
// Paint the island once at one pixel per world unit. Treads, cliff mouths and the
// terrace come from the same polar coordinates that constrain walking.
export function paintIsland() {
  const surface = document.createElement('canvas');
  surface.width = court.size + margin * 2;
  surface.height = surface.width;
  const g = surface.getContext('2d', { alpha: false })!;
  g.fillStyle = sky;
  g.fillRect(0, 0, surface.width, surface.height);
  g.translate(centre.x + margin, centre.y + margin);
  let seed = 731;
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const pick = (colors: string[]) => colors[Math.floor(rnd() * colors.length)];
  const x = (r: number, a: number) => Math.cos(a) * r;
  const y = (r: number, a: number) => Math.sin(a) * r;
  function poly(fill: string, ...ps: number[]) {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(ps[0], ps[1]);
    for (let i = 2; i < ps.length; i += 2) g.lineTo(ps[i], ps[i + 1]);
    g.fill();
  }
  function oval(cx: number, cy: number, w: number, h: number, color: string, angle = 0) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(cx, cy, w, h, angle, 0, tau);
    g.fill();
  }
  function halo(cx: number, cy: number, r: number, color: string) {
    const glow = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, color.slice(0, 7) + '00');
    g.fillStyle = glow;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  function band(r1: number, r2: number, a: number, b: number, color: string, dy = 0) {
    g.beginPath();
    g.arc(0, dy, r2, a, b);
    if (r1 > 0) g.arc(0, dy, r1, b, a, true);
    else g.lineTo(0, dy);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function line(r: number, w: number, color: string) {
    band(r - w / 2, r + w / 2, 0, tau, color);
  }
  function paving(start: number, end: number, height: number, colors: string[], gap: number) {
    const n = Math.max(1, Math.round((end - start) / height));
    for (let row = 0; row < n; row++) {
      const r = start + (end - start) * row / n, next = r + (end - start) / n;
      const count = Math.max(5, Math.round((r + height / 2) * tau / (height * 1.48)));
      const offset = rnd() * tau, width = tau / count;
      for (let i = 0; i < count; i++) {
        const a = offset + i * width, b = a + width - gap / next;
        band(r + gap, next, a, b, pick(colors));
        band(r + gap, r + gap + 1.8, a, b, '#9db2bc21');
        if (rnd() < 0.21) {
          const mid = a + width * rnd(), d = r + height * 0.45;
          poly('#11293451', x(r, mid), y(r, mid), x(d, mid + 0.012), y(d, mid + 0.012),
            x(next, mid - 0.005), y(next, mid - 0.005), x(d, mid + 0.007), y(d, mid + 0.007));
        }
      }
    }
  }
  function shrub(cx: number, cy: number, size: number, tree: boolean) {
    const dark = tree ? '#0f292f' : '#173738';
    const mid = tree ? '#1c4942' : '#295246';
    const light = tree ? '#326353' : '#436451';
    oval(cx + 0.53 * size, cy + 0.48 * size, size * 1.05, size * 0.72, '#061c2b77', 0.52);
    if (tree) {
      poly('#202d35', cx - 11, cy + 10, cx - 6, cy - size, cx + 15, cy - size, cx + 9, cy + 18);
      cy -= size * 0.57;
    }
    oval(cx, cy, size, size * 0.92, dark);
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16, d = size * (0.46 + rnd() * 0.32);
      const s = size * (0.2 + 0.24 * rnd());
      oval(cx + x(d, a), cy + Math.sin(a) * d, s, s, Math.cos(a - 0.8) > 0.3 ? dark : mid);
    }
    oval(cx - size * 0.15, cy - size * 0.18, size * 0.68, size * 0.61, mid);
    for (let i = 0; i < (tree ? 70 : 12); i++) {
      const a = rnd() * tau, d = Math.sqrt(rnd()) * size * 0.88;
      const dx = x(d, a), dy = Math.sin(a) * d;
      const s = size * (0.045 + rnd() * 0.11);
      oval(cx + dx, cy + dy - size * 0.18, s, s * 0.65, dx + dy < 0 ? light : '#143d3b', a);
    }
  }
  function lamp(cx: number, cy: number) {
    oval(cx + 31, cy + 19, 51, 15, '#08142088', 0.63);
    oval(cx, cy, 24, 18, '#0b1926');
    poly('#344454', cx - 15, cy, cx - 11, cy - 57, cx + 11, cy - 57, cx + 17, cy);
    poly('#647478', cx - 13, cy, cx - 9, cy - 54, cx - 3, cy - 54, cx - 6, cy + 1);
    oval(cx, cy - 51, 23, 15, '#1b2735');
    oval(cx, cy - 57, 23, 14, '#826444');
    oval(cx, cy - 58, 19, 11, '#362c30');
    halo(cx, cy - 66, 105, '#ffb24961');
    halo(cx, cy - 66, 42, '#ff953bbc');
    poly('#f59f51', cx - 11, cy - 58, cx - 14, cy - 76, cx - 7, cy - 73,
      cx - 1, cy - 99, cx + 6, cy - 79, cx + 11, cy - 83, cx + 10, cy - 61, cx + 1, cy - 53);
    oval(cx, cy - 65, 6, 10, '#ffe2a0', -0.25);
  }

  // Broken stone shelf suspended over the mist, with an uninterrupted upper walk.
  for (let i = 0; i < 94; i++) {
    const a = i * tau / 94, b = (i + 1) * tau / 94 + 0.004;
    const r = outer + 25 + rnd() * 48, depth = 64 + rnd() * 156;
    if (Math.sin(a) > 0) {
      poly(pick(['#132935', '#142532', '#1a3441']), x(r, a), y(r, a), x(r, b), y(r, b),
        x(r - 40, b), y(r, b) + depth, x(r - 80, a), y(r, a) + depth * 0.82);
    }
    band(outer - 15, r, a, b, pick(['#23483e','#2a4a40','#294a43','#2b4842']));
  }
  band(high, outer, 0, tau, '#24463f');
  band(1030, 1310, 0, tau, '#263c40');
  paving(1030, 1310, 71, ['#374d50','#3b5052','#3b5151','#354c50','#3a5054'], 2);
  line(outer - 8, 8, '#829987');
  for (let i = 0; i < 145; i++) {
    const a = rnd() * tau, r = 1000 + rnd() * 400;
    oval(x(r, a), y(r, a), 24 + 102 * rnd(), 9 + 16 * rnd(), '#4d745037', a + Math.PI / 2);
  }
  // Each flight leads out to a small paved landing on the upper circuit.
  for (let i = 0; i < court.stairs; i++) {
    const a = i * sector;
    for (let j = 0; j < 7; j++) {
      const r = high + j * 55;
      const m = a + 0.024 * Math.sin(j * Math.PI / 2);
      const span = 94 / r;
      const stones = ['#435757','#425353','#48595b','#42575a'];
      band(r + 2, r + 54, a - span, m, pick(stones));
      band(r + 2, r + 54, m + 0.002, a + span, pick(stones));
    }
    g.save();
    g.translate(x(landing, a), y(landing, a));
    g.rotate(a);
    oval(0, 0, 134, 134, '#263c40');
    for (let k = 0; k < 12; k++) {
      const b = k * tau / 12;
      band(98, 131, b, b + tau / 12 - 0.018, k % 3 ? '#556b68' : '#60736d');
    }
    oval(0, 0, 95, 95, '#394e53');
    line(77, 2, '#789384');
    for (const s of [-1, 1]) {
      poly('#829b8877', 50 * s, 0, 0, -20, 18 * s, 0, 0, 20);
    }
    g.restore();
  }
  // Recessed court. Long uninterrupted shots remain legible against the slate.
  band(0, low, 0, tau, '#1c383c');
  paving(92, 635, 76, ['#354958','#364e59','#314954','#324953','#394c59','#354c56'], 2.2);
  for (let i = 0; i < 90; i++) {
    const a = rnd() * tau, r = 220 + rnd() * 430;
    halo(x(r, a), y(r, a), 40 + rnd() * 136, rnd() > 0.5 ? '#3e676240' : '#102c393b');
  }
  for (let i = 0; i < court.stairs; i++) {
    const a = i * sector;
    band(642, low, a - halfAngle, a + halfAngle, '#3b5156');
    for (let j = 0; j < 3; j++) {
      band(655 + 45 * j, 698 + 45 * j, a - halfAngle, a + halfAngle,
        pick(['#3a4f56','#3c545c','#435959']));
    }
    band(636, low, a + halfAngle, a + sector - halfAngle, '#294d42');
    for (let k = 0; k < 26; k++) {
      const alpha = a + 0.2 + rnd() * (sector - 0.4);
      const d = 588 + rnd() * 134;
      oval(x(d, alpha), y(d, alpha), 34 + rnd() * 60, 12 + rnd() * 25, pick(['#365649aa','#1c46458c','#405a48ab']), alpha + 1.8);
    }
  }
  // Compass inlay and narrow radial seams lead to the eight exits.
  oval(0, 0, 98, 98, '#304954');
  for (const r of [85, 92, 143, 607]) line(r, 3, '#8ca8a260');
  for (let i = 0; i < 8; i++) {
    const a = i * sector;
    const r = i % 2 ? 83 : 133;
    poly('#7894967a', 0, 0, x(26, a - 0.72), y(26, a - 0.72), x(r, a), y(r, a));
    poly('#112e3d8a', 0, 0, x(26, a + 0.72), y(26, a + 0.72), x(r, a), y(r, a));
    band(150, 590, a - 0.004, a + 0.004, '#162e3c62');
    band(562, 610, a - 0.055, a + 0.055, '#283f4d');
    poly('#839a9788', x(602, a), y(602, a), x(571, a - 0.04), y(571, a - 0.04),
      x(581, a), y(581, a), x(571, a + 0.04), y(571, a + 0.04));
  }
  oval(0, 0, 16, 16, '#142f40');
  oval(0, 0, 10, 10, '#809393');

  // Walkable stone rim with tiny brass lights. Its shadow sits flush to the floor.
  line(ring, 52, '#132f39a8');
  for (let i = 0; i < 56; i++) {
    const a = i * tau / 56, b = (i + 1) * tau / 56 - 0.003;
    band(ring - 20, ring + 20, a, b, pick(['#697b81','#5a7179','#788985','#506775']));
    band(ring + 15, ring + 20, a, b, '#abb9ad9e');
    band(ring - 20, ring - 16, a, b, '#425361');
    const angle = a + (b - a) * 0.5;
    const cx = x(ring, angle), cy = y(ring, angle);
    halo(cx, cy, i % 7 ? 14 : 32, '#ffc8629e');
    oval(cx, cy, i % 7 ? 2.3 : 4, i % 7 ? 2.3 : 4, '#ffdfa1');
  }
  for (let i = 0; i < 3800; i++) {
    const a = rnd() * tau, r = Math.sqrt(rnd()) * outer;
    if (r > low && r < high) continue;
    const size = 0.7 + rnd() * 3;
    oval(x(r, a), y(r, a), size, size * 0.61, i % 4 ? '#0c20252e' : '#d7d8b523', a);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * sector, start = a + halfAngle, end = a + sector - halfAngle;
    // Cliff segments interrupt the perimeter between each pair of stairways.
    band(low, high, start, end, '#142933');
    band(low, low + 25, start, end, '#1c3339');
    for (let row = 0; row < 5; row++) {
      const r = low + 36 * row, count = row % 2 ? 7 : 6;
      for (let k = 0; k < count; k++) {
        const begin = start + (end - start) * k / count;
        const finish = start + (end - start) * (k + 1) / count - 0.004;
        band(r + 3, r + 35, begin, finish, pick(['#253941','#2a3e49','#263a45','#30454b']));
      }
    }
    // The retaining wall faces inward and shades the low court.
    for (let k = 0; k < 6; k++) band(low - 72 + 12 * k, low, start, end, '#07122320');
    band(low, low + 6, start, end, '#102332');
    band(low + 37, low + 55, start, end, '#586d70');
    band(low + 37, low + 42, start, end, '#96a399');
    // Shallow stone stairs, tapered side rails and paired braziers.
    const a0 = a - halfAngle, a1 = a + halfAngle;
    band(low, high, a0, a1, '#142935');
    for (let j = 0; j < 9; j++) {
      const r = low + j * 20;
      band(r + 3, r + 20, a0, a1, pick(['#465c64','#4c6266','#51636b','#485e65']));
      band(r + 3, r + 6, a0, a1, '#9caea8');
      g.globalAlpha = (8 - j) / 22;
      band(r, r + 20, a0, a1, '#071527');
      g.globalAlpha = 1;
      const joint = a + (j % 2 ? -0.048 : 0.035);
      band(r + 5, r + 20, joint - 0.0012, joint + 0.0012, '#324755');
    }
    for (const side of [-1, 1]) {
      const angle = a + side * (halfAngle + 0.018);
      band(low - 14, high + 24, angle - 0.019, angle + 0.019, '#172c35');
      band(low - 10, high + 21, angle - 0.016, angle + 0.016, '#708386', -8);
      band(low - 9, high + 21, angle - 0.015, angle - 0.01, '#abb6a8', -8);
    }
  }
  // Keep the crowns inside the cliff band and leave the walkable lips clear.
  const plants: [number, number, number, boolean][] = [];
  function hedge(r: number, a: number, size: number, tree: boolean) {
    const cx = x(r, a), cy = y(r, a);
    // Leave room for the boots and the selection ring on both approaches.
    size = Math.min(size, (r - low - 54) / 1.22, (high - r - 8) / 1.22);
    plants.push([cx, cy + (tree ? size * 0.57 : 0), size, tree]);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * sector;
    for (let j = 0; j < 11; j++) {
      const r = 886 + rnd() * 32, b = a + 0.235 + rnd() * 0.32;
      hedge(r, b, 34 + rnd() * 37, false);
    }
    for (let j = 0; j < 12; j++) {
      const b = a + sector * (j + rnd()) / 12;
      const r = outer + 68 + rnd() * 16;
      if (j % 5 !== 1) {
        const size = 46 + rnd() * 29, tree = j % 3 !== 0;
        plants.push([x(r, b), y(r, b) + (tree ? size * 0.57 : 0), size, tree]);
      }
    }
  }
  for (const tree of trees) hedge(radial(tree), bearing(tree), tree.radius, true);
  plants.sort((a, b) => a[1] - b[1]);
  for (const plant of plants) shrub(...plant);
  for (let i = 0; i < 8; i++) for (const side of [-1, 1]) {
    const a = i * sector + side * (halfAngle + 0.02);
    lamp(x(high + 12, a), y(high + 12, a));
  }
  return surface;
}
