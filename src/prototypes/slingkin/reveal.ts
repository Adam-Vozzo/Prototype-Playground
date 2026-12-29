import { modelIcon, models } from './models';
import { tiers, zoneModelStart, type Tier } from './wardrobe';
import { lights, silver, prizeCrest, chargeLights, mystery, seal } from './prize-art';
import { oval } from './sprites';
import { signatures, stamp } from './signatures';
import { star } from './sky';
import { treasure } from './treasure';
import { clamp, random, surface, TAU } from './stack';

// The clock is shared by painting and audio. No timers run behind a skipped panel.
export const beats = { drop: .29, charge: .58, open: 1.09, lock: 3.62, reveal: 3.91 };
export const rollBeat = (beats.lock - beats.open) / 8;
const spin = 1.46, slots = 24;
const limit = (v: number) => clamp(v, 0, 1);
const smooth = (v: number) => v * v * (3 - 2 * v);
const ease = (v: number) => 1 - (1 - v) ** 3;
const gold = '#ffcf2e', light = '#fff7ac', white = '#fff';
const w = 352, h = 226, cx = w / 2, cy = 66;
type Context = CanvasRenderingContext2D;

export function reel(t: number) {
  const u = limit((t - spin) / (beats.lock - spin));
  return slots * (1 - (1 - u) ** 1.75);
}

const rand = random(6983);
const sparks = Array.from({ length: 110 }, () => ({
  a: rand() * TAU, speed: .5 + rand() * .52, phase: rand(), size: rand(),
}));

function twinkle(ctx: Context, x: number, y: number, r: number, color: string) {
  star(ctx, x, y, r, color);
  if (r >= 3) star(ctx, x, y, r - 2, white);
  if (r >= 4) {
    ctx.fillStyle = white;
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
  }
}

// Cast tapered shafts in integer pixels. The outside edge of the light is
// an ellipse so even the tallest spikes have complete tips.
function halo(ctx: Context, t: number, power: number, post: number, tier?: Tier) {
  if (!power) return;
  const ink = tier ? lights[tier] : silver;
  const rays = tier ? 16 + tiers[tier].rank * 6 : 24;
  const reach = tier ? 110 + 18 * tiers[tier].rank : 142;
  const depth = tier ? 96 + 14 * tiers[tier].rank : 112;
  const flare = post >= 0 && post < .17;
  const turn = t * .18 + (tier ? .65 * ease(limit(post / tiers[tier].peak)) : 0);
  ctx.globalAlpha = power * (post < 0 || flare ? .94 : .77);
  for (let i = 0; i < rays; i++) {
    const a = i * TAU / rays + turn;
    const dx = Math.cos(a), dy = Math.sin(a);
    const length = (i % 2 ? .78 : 1) / Math.hypot(dx / reach, dy / (dy < 0 ? 58 : depth));
    const max = length * (.76 + power * .24);
    for (let j = 1; j < max; j += 2) {
      const k = j / max, thick = Math.round((i % 2 ? 3 : 6) * Math.sin(Math.PI * k));
      ctx.fillStyle = flare ? i % 2 ? ink.mid : ink.pale : k > .79 || i % 2 ? ink.shade : ink.ray;
      ctx.fillRect(cx + Math.round(j * dx) - thick, cy + Math.round(j * dy) - thick, 2 + 2 * thick, 2 + 2 * thick);
    }
  }
  ctx.globalAlpha = 1;
  if (tier) prizeCrest(ctx, tier, cx, cy, post);
  ctx.globalAlpha = power;
  const radius = (42 + 12 * power) * (1 + .025 * Math.sin(t * 3));
  for (const [i, c] of [ink.deep, tier ? tiers[tier].colour : silver.mid, ink.pale, ink.mid, ink.deep].entries()) {
    const r = radius - [0, 2, 5, 7, 13][i];
    oval(ctx, cx, cy, r, r, c);
  }
  ctx.globalAlpha = 1;
}

// Silver arcs and coins from the coffer follow the same path for every prize.
function fountain(ctx: Context, age: number, amount: number) {
  if (age <= 0 || !amount) return;
  const energy = ease(limit(age * 2.3));
  for (const sign of [-1, 1]) {
    for (let lane = 0; amount > .4 && lane < 2; lane++) {
      const phase = age * 1.65 + lane * .21;
      for (let j = 0; j < 93; j++) {
        const u = j / 93, head = phase % 1;
        const r = Math.round(energy * amount * Math.sin(u * Math.PI) * (lane === 1 ? 3.6 : 2.1));
        if (!r) continue;
        const x = cx + sign * ((125 + lane * 11) * u + 9 * Math.sin(u * 8 + lane + age * 3)) * energy;
        const y = 174 - Math.sin(u * 1.77) * (142 - lane * 24) * energy;
        ctx.fillStyle = Math.abs(u - head) < .07 ? white : lane === 0 ? silver.mid : silver.deep;
        ctx.fillRect(Math.round(x) - r, Math.round(y) - r, 2 * r, 2 * r);
      }
    }
  }
  for (const [i, s] of sparks.entries()) {
    if (i >= 76) break;
    const p = (age * (.58 + s.speed * .6) + s.phase) % 1;
    const side = i % 2 ? -1 : 1;
    const x = cx + side * (11 + p * (85 + s.speed * 150)) * energy;
    const y = 172 - p * ((420 + 268 * s.size) - 735 * p) * energy;
    const room = limit((Math.min(x, w - x, y, h - y) - 11) / 16);
    const r = Math.round(room * amount * (1 + s.size * 3) * energy);
    if (!r) continue;
    if (i % 4 === 0) {
      const b = Math.round(r * Math.abs(Math.cos(i + 19 * age)));
      oval(ctx, x, y, b + 1, r + 1, '#fc7a00');
      oval(ctx, x, y - 1, b, r, gold);
      star(ctx, x, y - 2, 1, white);
    } else if (i % 3) twinkle(ctx, x, y, r, i % 2 ? white : silver.mid);
    else {
      ctx.fillStyle = i % 5 ? white : silver.mid;
      ctx.fillRect(Math.round(x), Math.round(y), r, 1 + r);
    }
  }
}

function fireworks(ctx: Context, post: number, tier: Tier, accent: string) {
  const { rank, peak, colour } = tiers[tier];
  for (let i = 0; i < 1 + 2 * rank; i++) {
    const age = post - [0, .19, .31, .464, .57, peak, peak + .125][i];
    if (age < 0 || age > 1.23) continue;
    const mx = cx + [0, -94, 106, -128, 98, -121, 128][i], my = [cy, 78, 56, 130, 151, 39, 55][i];
    const c = [lights[tier].pale, colour, accent, white, colour, light, gold][i];
    for (let j = 0; j < (i === 0 ? 89 : 36); j++) {
      const { a, speed, size } = sparks[j];
      const distance = (i ? 69 : 168) * (1 - Math.exp(-age * 3)) * speed;
      const x = mx + Math.cos(a + i) * distance, y = my + Math.sin(a + i) * distance + age * (63 * age - 41);
      const room = limit((Math.min(x, w - x, y, h - y) - 10) / 14);
      const r = Math.round((size * 3 + 1) * room * limit(1.35 - age * 1.2));
      if (!r) continue;
      if (j % 3 === 1) twinkle(ctx, x, y, r, c);
      else {
        ctx.fillStyle = j % 4 ? c : white;
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(r * Math.sin(age * (j % 2 ? 17 : 12) + j)), r * 2);
      }
    }
  }
}

function burst(ctx: Context, x: number, y: number, age: number, extent: number, height: number) {
  if (age < 0 || age > .41) return;
  const fade = age / .41, r = ease(fade);
  const rx = r * extent, ry = r * height;
  ctx.globalAlpha = 1 - fade;
  oval(ctx, x, y, rx, ry, light, Math.ceil(4 * (1 - fade)), 23);
  ctx.globalAlpha = 1;
}

// A second low-resolution canvas spans the backdrop. Leave space for the
// title and controls, and bring in the winner's own particles on the hit.
function night(ctx: Context, t: number, id?: number) {
  const width = Math.ceil(innerWidth / 2), height = Math.ceil(innerHeight / 2);
  if (ctx.canvas.width !== width || ctx.canvas.height !== height) {
    ctx.canvas.width = width;
    ctx.canvas.height = height;
  }
  const age = t - beats.reveal;
  const launch = limit((t - beats.open) * 2.3);
  const pulse = age > 0 ? ease(limit(age / .75)) : 0;
  const cx = width / 2, cy = height / 2;
  ctx.clearRect(0, 0, width, height);
  const mark = id === undefined ? undefined : signatures[id];
  const pale = id === undefined ? white : lights[models[id].tier].pale;
  const rain = id !== undefined && models[id].tier === 'Legendary' ? age - tiers.Legendary.peak : 0;
  for (const [i, { a, speed, phase, size }] of sparks.entries()) {
    const r = (phase + t * .024 * speed + launch * .17 + pulse * .52 * speed) % 1;
    const meteor = rain > 0 && i % 2 === 0;
    const drift = meteor ? (rain * (.21 + speed * .14) + phase) % 1 : 0;
    const x = meteor ? width * size + (drift - .5) * 51 : cx + Math.cos(a) * (cx * 1.42) * r;
    const y = meteor ? height * drift : cy + Math.sin(a) * (cy * 1.42) * r;
    const dx = Math.abs(x - cx), dy = Math.abs(y - cy);
    const edge = Math.min(x, y, width - x, height - y);
    const room = Math.max(dx - Math.min(135, cy * .53), dy - Math.min(cy * .92, 168));
    if (edge < 6 || room < 2) continue;
    const glint = .5 + .5 * Math.sin(i + t * speed * 3);
    ctx.globalAlpha = limit(Math.min(room, edge) / 23) * (.35 + glint * .65);
    if (meteor) {
      ctx.globalAlpha *= limit(rain * 5);
      const span = Math.min(13, Math.floor(edge - 3), Math.round(3 + 10 * speed * Math.exp(-rain)));
      for (let j = 0; j < span; j++) {
        ctx.fillStyle = j < 3 ? light : j < 7 ? gold : '#c56900';
        ctx.fillRect(Math.round(x - j * 51 / height), Math.round(y - j), 1, 1);
      }
      if (glint > .57) twinkle(ctx, x, y, 2, gold);
    } else if (mark && i % 5 === 0) stamp(ctx, mark, x, y, 1 + .55 * Math.sin(Math.PI * pulse), i % 2 !== 0);
    else twinkle(ctx, x, y, glint > .86 && size > .45 ? 2 : 0, i % 3 ? pale : mark?.accent ?? silver.mid);
  }
  ctx.globalAlpha = 1;
}

export function prizeScene(id: number, chestNumber: number) {
  const ctx = surface(w, h), sky = surface(1, 1), drawChest = treasure();
  const { tier } = models[id], { rank, colour, peak } = tiers[tier];
  const accent = '#' + models[id].accent.toString(16).padStart(6, '0');
  // Keep each model's wardrobe colours. Only the chest number determines
  // the cast on the reel, so the sequence can't give the prize away.
  const miniatures = new Map<number, HTMLCanvasElement>();
  function miniature(slot: number) {
    const which = (chestNumber * 9 + (slot + zoneModelStart) * 7) % zoneModelStart;
    if (!miniatures.has(which)) miniatures.set(which, modelIcon(which, 100));
    return miniatures.get(which)!;
  }
  const portraits = new Map<number, HTMLCanvasElement>();
  function draw(t: number) {
    const age = t - beats.open, post = t - beats.reveal;
    const charge = limit((t - beats.charge) / (beats.open - beats.charge));
    const fall = limit(t / beats.drop);
    const fold = smooth(limit((t - beats.lock + .06) / .25));
    const pop = limit(post / .32);
    const sweep = smooth(limit((age + .11) / .45));
    const sparkle = post >= 0 ? colour : white;
    // Let the light breathe on each mallet strike under the reel.
    const pulse = Math.max(0, Math.cos(TAU * age / rollBeat)) ** 4;
    const lightUp = post >= 0 ? 1 : (1 - fold) * limit(age * 3.3) * (.7 + .128 * pulse);
    night(sky, t, post >= 0 ? id : undefined);
    ctx.clearRect(0, 0, w, h);
    halo(ctx, t, lightUp, post, post >= 0 ? tier : undefined);
    if (age < 0) seal(ctx, tier, cx, fall, charge);
    for (const { a, speed, phase, size } of sparks) {
      const pull = age < 0 ? 1 - charge ** 3 * .82 : post < 0 ? 1 - fold : 1;
      const x = cx + Math.cos(a) * (38 + 122 * phase) * pull;
      const y = cy + pull * (43 + Math.sin(a) * (15 + 76 * phase) + 4 * Math.sin(t * speed + phase));
      if (post > .2 && y < 115 && Math.abs(x - cx) < 149) continue;
      const glint = Math.sin(phase * 15 + t * speed * 4);
      if (glint > .15) twinkle(ctx, x, y, glint > .84 ? 2 : 0, size > .5 ? sparkle : '#d2d5db');
    }
    if (post < 0) {
      fountain(ctx, age, 1 - fold);
      chargeLights(ctx, cx, charge, age / rollBeat, fold);
    }
    burst(ctx, cx, 149, t - beats.drop, 125, 39);
    burst(ctx, cx, 136, age, 158, 61);
    if (post >= 0) {
      burst(ctx, cx, cy, post, 156, 60);
      if (rank) burst(ctx, cx, 87, post - peak, 167, 78);
      fireworks(ctx, post, tier, accent);
    }
    const hop = -24 * (1 - fall * fall) - 6 * Math.max(0, Math.sin(clamp((t - beats.drop) * 19, 0, Math.PI)));
    const shake = age < 0 ? Math.sin(charge * (12 + 22 * charge)) * charge * .136 : 0;
    const yaw = .48 - 1.19 * (1 - fall) ** 2 + shake;
    const y = 142 + sweep * 59;
    const u = 5.14 - 2.49 * sweep;
    const hinge = limit(age / .34);
    const opening = ease(hinge) + Math.sin(hinge * Math.PI) * .12;
    oval(ctx, cx, y + 5, 13 * u, 5.8 * u, '#1e1811');
    drawChest(ctx, cx - 3 * sweep, y + hop, u, yaw, opening);
    if (t < spin) return;
    if (post < 0) {
      const cursor = reel(t);
      for (let i = Math.floor(cursor) - 2; i <= Math.ceil(cursor) + 2; i++) {
        const d = i - cursor, centre = limit(1 - Math.abs(d));
        const edge = limit((2.54 - Math.abs(d)) * 1.7);
        if (!edge) continue;
        const x = Math.round(cx + d * 63);
        const size = Math.round((53 + 33 * centre) * limit((t - spin) * 5.5) * edge * (1 - fold * .4));
        const y = Math.round(cy + 6 * d * d);
        if (size <= 1) continue;
        ctx.globalAlpha = edge * (1 - fold * (1 - centre));
        if (i === slots) mystery(ctx, x, y, size);
        else ctx.drawImage(miniature(i), x - (size >> 1), y - (size >> 1), size, size);
      }
      ctx.globalAlpha = 1;
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = white;
        ctx.fillRect(cx - 6 + j, cy - 52 + j + 17 * fold, 12 - j * 2, 1);
        ctx.fillRect(cx - 6 + j, cy + 51 - j - 17 * fold, 12 - j * 2, 1);
      }
    } else {
      const flash = 1 - limit(post / .31);
      if (flash) {
        ctx.globalAlpha = flash;
        oval(ctx, cx, cy, 53 + 45 * pop, 54 + 5 * pop, lights[tier].pale);
        ctx.globalAlpha = 1;
      }
      const angle = Math.round((.29 * Math.sin(post * 2.1) - .92 * (1 - ease(pop))) * 18) / 18;
      const size = Math.round(60 + 53 * ease(pop) + 14 * Math.sin(Math.PI * pop));
      if (!portraits.has(angle)) portraits.set(angle, modelIcon(id, 100, angle));
      ctx.drawImage(portraits.get(angle)!, cx - (size >> 1), Math.round(cy - (size >> 1) - 2 * Math.sin(post * 4)), size, size);
    }
  }
  return { canvas: ctx.canvas, sky: sky.canvas, draw };
}
