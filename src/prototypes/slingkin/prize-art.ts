import { tiers, type Tier } from './wardrobe.ts';
import { clamp, TAU } from './stack.ts';

type Context = CanvasRenderingContext2D;
const white = '#fff', gold = '#ffd125', sun = '#fff59e';
const unit = (n: number) => clamp(n, 0, 1);
const out = (n: number) => 1 - (1 - unit(n)) ** 3;
const sides = [-1, 1];

export const silver = { shade: '#121212', ray: '#343434', deep: '#494949', mid: '#b0b0b0', pale: white };
export const lights = {
  Classic:   { shade: '#122814', ray: '#2a511f', deep: '#3a821b', mid: '#80e127', pale: '#eeffbd' },
  Rare:      { shade: '#061d38', ray: '#004260', deep: '#006bb7', mid: '#11c3ee', pale: '#cbffff' },
  Epic:      { shade: '#250a42', ray: '#521b8c', deep: '#6b15c4', mid: '#b758ff', pale: '#ffd4ff' },
  Legendary: { shade: '#331600', ray: '#793300', deep: '#ed5900', mid: gold, pale: sun },
};

// Scan across a faceted shard one pixel row at a time. Tilting the axis
// keeps the facets pixel sharp even when the crystal is in motion.
function gem(ctx: Context, x: number, y: number, r: number, tier?: Tier, lean = 0, glint = false) {
  const { deep, mid, pale } = tier ? lights[tier] : silver;
  const h = Math.round(r), w = Math.round(h * .62);
  for (let i = -h; i <= h; i++) {
    const dx = Math.round(x - i * lean), dy = Math.round(y) + i;
    const b = Math.round(w * (1 - Math.abs(i) / h));
    ctx.fillStyle = glint ? white : mid;
    ctx.fillRect(dx - b, dy, b * 2 + 1, 1);
    if (b < 1) continue;
    ctx.fillStyle = i < 0 ? white : pale;
    ctx.fillRect(dx - b, dy, b, 1);
    ctx.fillStyle = glint ? pale : i < 0 ? mid : deep;
    ctx.fillRect(dx + 1, dy, b, 1);
    ctx.fillStyle = i < 0 ? pale : mid;
    ctx.fillRect(dx, dy, 1, 1);
  }
}

// The only hint before the reveal is a brief silver echo of the impact
// ring. Fainter outer echoes disappear first, as the charge begins.
export function seal(ctx: Context, tier: Tier, cx: number, fall: number, charge: number) {
  const { rank } = tiers[tier];
  for (let ring = 0; ring < rank; ring++) {
    const fade = unit(1 - charge * (2 + ring * .22));
    const radius = out(fall - .15 * ring) * (.68 + .32 * fade);
    if (!fade) break;
    if (radius < .08) continue;
    ctx.globalAlpha = fade * (.8 - .13 * ring);
    const turn = (fall * .35 + charge ** 2 * .9) * (ring % 2 ? -1 : 1);
    for (let i = 0; i < 180; i++) {
      if (i % 15 > 10 || (ring === 2 && i % 3)) continue;
      const a = i * TAU / 180 + turn;
      const x = cx + Math.cos(a) * (91 + ring * 19) * radius;
      const y = 101 + Math.sin(a) * (68 + ring * 8) * radius;
      const size = i % 15 === 0 ? 4 : 2;
      ctx.fillStyle = i % 15 < 3 ? white : silver.mid;
      ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
    }
  }
  ctx.globalAlpha = 1;
}

// The light moves from outside to inside before the latch releases.
// During the reel the left and right crystals answer alternating strikes.
export function chargeLights(ctx: Context, cx: number, charge: number, beat: number, fold: number) {
  if (fold >= 1) return;
  const charging = beat < 0;
  const count = charging ? 2 : 4;
  for (let i = 0; i < count; i++) {
    for (const side of sides) {
      const hit = charging ? unit(charge * 1.8 - i * .3) : unit(beat - i * 2 - (side > 0 ? 1 : 0));
      const pulse = Math.sin(Math.PI * hit);
      const x = charging ? 88 + i * 26 - hit ** 3 * 90 : (134 - 20 * i) * (1 - fold);
      const y = charging ? 95 - pulse * (9 + i * 6) : 155 - i * 6 - fold * 68;
      const r = charging ? 7 + 4 * pulse : (5 + 3 * pulse) * (1 - fold);
      if (r < 1) continue;
      ctx.globalAlpha = charging ? .7 + .3 * hit : (.25 + .75 * hit) * (1 - fold);
      if (charging) {
        ctx.fillStyle = white;
        ctx.fillRect(Math.round(cx + side * x), Math.round(y), side * Math.round(26 * pulse), 2);
      }
      gem(ctx, cx + side * x, y, r, undefined, 0, pulse > .64);
    }
  }
  ctx.globalAlpha = 1;
}

// Stamp a beveled, sealed token in the last slot. Its face is independent
// of all the silhouettes that went past on the reel.
export function mystery(ctx: Context, cx: number, cy: number, size: number) {
  const r = Math.round(size * .44);
  if (!r) return;
  for (let i = -r; i <= r; i++) {
    const span = r - Math.abs(i);
    ctx.fillStyle = i > 0 ? silver.mid : white;
    ctx.fillRect(cx - span, cy + i, 2 * span + 1, 1);
    const face = span - Math.ceil(r * .15);
    if (face <= 0) continue;
    ctx.fillStyle = i < 0 ? '#242424' : '#090909';
    ctx.fillRect(cx - face, cy + i, 2 * face + 1, 1);
  }
  const u = Math.max(1, Math.round(r / 8));
  ctx.fillStyle = white;
  for (const [i, row] of ['01110','11011','00011','00110','00100','00000','00100'].entries()) {
    for (let j = 0; j < row.length; j++) {
      if (row[j] === '1') ctx.fillRect(cx + Math.round((j - 2.5) * u), cy + Math.round((i - 3.5) * u), u, u);
    }
  }
}

// Two comets trace opposite passes of a tipped orbit. Their tails wind
// around the medal before it is painted, leaving the model unobstructed.
function orbit(ctx: Context, cx: number, cy: number, t: number) {
  const reach = out(t / tiers.Rare.peak);
  if (!reach) return;
  for (const side of sides) {
    for (let i = 72; i >= 0; i--) {
      const a = 1.3 * t - (1 - reach) * 2 - i * .032;
      const dx = Math.cos(a) * 115;
      const x = cx + side * dx * reach;
      const y = cy + side * (Math.sin(a) * 29 - dx * .21) * reach;
      if (i === 0) gem(ctx, x, y, 8 * reach + 1, 'Rare');
      else {
        const width = i > 39 ? 1 : i > 17 ? 2 : 3;
        ctx.fillStyle = i > 48 ? '#037faf' : i > 16 ? '#33e8ff' : white;
        ctx.fillRect(Math.round(x), Math.round(y), width, width);
      }
    }
  }
}

function prisms(ctx: Context, cx: number, cy: number, t: number) {
  const peak = tiers.Epic.peak;
  for (const side of sides) {
    for (let i = 0; i < 7; i++) {
      const f = out((t - i * .055) / .25);
      if (f < .1) continue;
      const bob = 3 * Math.sin(3 * t + i);
      const x = cx + side * [74, 107, 131, 92, 65, 145, 103][i] * f;
      const y = cy + ([-24, -6, 17, 31, 49, -24, -40][i] + bob) * f;
      const size = [22, 28, 12, 16, 9, 7, 5][i] * f;
      gem(ctx, x, y, size, 'Epic', side * [.34, .81, 1.1, .93, .45, .6, .23][i], Math.abs(t - peak - i * .045) < .06);
    }
  }
}

// Outer flight feathers, then a second, shorter overlapping row. The
// shoulders stay pinned to the medal while the tips rise and settle.
function wings(ctx: Context, cx: number, cy: number, t: number) {
  const peak = tiers.Legendary.peak;
  const stretch = out((t - .09) / .82);
  const lift = 3 * Math.sin(t * 2.4) - 5 * Math.exp(-(((t - peak) / .23) ** 2));
  for (let i = 0; i < 10; i++) {
    const inner = i >= 6;
    const n = inner ? i - 6 : i;
    const progress = out((t - .11 - .055 * i) / .39);
    if (!progress) continue;
    const base = inner ? 33 : 39;
    const tip = (inner ? 108 - n * 9 : 160 - n * 13) + 3 * Math.sin(t * 2 + i);
    const length = Math.round((tip - base) * progress);
    const start = (inner ? -11 : -6) + n * 6;
    const end = (inner ? -23 + 23 * n : -47 + 22 * n) + lift + (1 - stretch) * 74;
    for (let j = 0; j < length; j++) {
      const u = j / length, x = base + j;
      const arch = (inner ? 7 : 13) * Math.sin(Math.PI * u);
      const y = Math.round(cy + start + (end - start) * u + arch - (1 - progress) * u * 6);
      const width = Math.round((1 - u ** 2.6) * (inner ? 11 : 14) * progress);
      const shine = Math.abs((t - peak + .15) * 330 - x) < 17;
      for (const side of sides) {
        const dx = cx + side * x;
        ctx.fillStyle = '#210b00';
        ctx.fillRect(dx, y - width - 2, 1, 2 * width + 5);
        ctx.fillStyle = shine ? gold : inner ? '#ff9900' : '#e95b00';
        ctx.fillRect(dx, y - width, 1, 2 * width + 1);
        ctx.fillStyle = shine ? white : inner ? sun : gold;
        ctx.fillRect(dx, y - width, 1, Math.round(width * 1.45) + 1);
        ctx.fillStyle = inner || shine ? white : sun;
        ctx.fillRect(dx, y - width, 1, Math.round(width * .56) + 1);
      }
    }
  }
  // Falling four-point stars echo the final stereo coin strikes.
  for (const side of sides) {
    for (let i = 0; i < 4; i++) {
      const age = t - peak - i * .075;
      if (age <= 0) continue;
      const x = Math.round(cx + side * (73 + i * 24));
      const y = Math.round(cy + 90 - i * 11 + 4 * Math.sin(t * 3 + i) - 24 * (1 - out(age / .28)));
      const size = Math.round(out(age / .12) * (5 + 2 * Math.cos(age * 5) + 5 * Math.exp(-age * 5)));
      gem(ctx, x, y, Math.max(1, size), 'Legendary');
      ctx.fillStyle = sun;
      ctx.fillRect(x - size, y, size * 2 + 1, 1);
    }
  }
}

export function prizeCrest(ctx: Context, tier: Tier, cx: number, cy: number, post: number) {
  if (tier === 'Rare') orbit(ctx, cx, cy, post);
  if (tier === 'Epic') prisms(ctx, cx, cy, post);
  if (tier === 'Legendary') wings(ctx, cx, cy, post);
}
