import { distance, type Fight, type Actor, type Effect, type Projectile } from '../../fight';
import type { Tuning } from '../../tuning/tuning.js';
import type { Camera } from '../../camera';
import { createFog } from './fog';
import { lamps, margin, paintIsland } from './terrain';
import { Pix, bayer, hash, ink, lettering, noise, scan } from './pixels';
import { daggerTip, fighterArt } from './sprites';
import { thrownBlade, gesture, type Gesture } from '../gesture';
import { createMagic } from './magic';
import { centre } from '../../court';

const tau = 2 * Math.PI;
const teal = '#46f7df', coral = '#ff785a', gold = '#ffd966', ivory = '#fffbe4', navy = '#04070f';
type Ctx = CanvasRenderingContext2D;

// The live drawing shares the floor's pixel grid through every rotation.
const grid = { x: 0, y: 0, size: 2, height: 0 };
function poly(ctx: Ctx, color: string, ...p: number[]) {
  const m = ctx.getTransform();
  const q = new Array<number>(p.length);
  for (let i = 0; i < p.length; i += 2) {
    q[i] = (m.a * p[i] + m.c * p[i + 1] + m.e - grid.x) / grid.size;
    q[i + 1] = (m.b * p[i] + m.d * p[i + 1] + m.f - grid.y) / grid.size;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = color;
  scan(q, Math.floor(-grid.y / grid.size), Math.ceil((grid.height - grid.y) / grid.size), (y, a, b) => {
    const x0 = Math.round(grid.x + a * grid.size), y0 = Math.round(grid.y + y * grid.size);
    ctx.fillRect(x0, y0, Math.round(grid.x + b * grid.size) - x0, Math.round(grid.y + (y + 1) * grid.size) - y0);
  });
  ctx.setTransform(m);
}
function line(ctx: Ctx, color: string, width: number, ...p: number[]) {
  const w = Math.max(5, width) / 2;
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d * w, ny = dx / d * w;
    poly(ctx, color, p[i] + nx, p[i + 1] + ny, p[i + 2] + nx, p[i + 3] + ny, p[i + 2] - nx, p[i + 3] - ny, p[i] - nx, p[i + 1] - ny);
  }
}
function arc(ctx: Ctx, color: string, width: number, x: number, y: number, r: number, a: number, b: number, squash = 1) {
  if (b <= a) return;
  const w = Math.max(4.6, width) / 2, n = Math.max(3, Math.ceil((b - a) * 7)), p: number[] = [];
  const add = (i: number, d: number) => {
    const at = a + (b - a) * i / n;
    p.push(x + Math.cos(at) * d, y + Math.sin(at) * d * squash);
  };
  for (let i = 0; i <= n; i++) add(i, r + w);
  for (let i = n; i >= 0; i--) add(i, Math.max(0, r - w));
  poly(ctx, color, ...p);
}
function ring(ctx: Ctx, color: string, width: number, x: number, y: number, r: number, progress = 1) {
  arc(ctx, color, width, x, y, r, -Math.PI / 2, tau * progress - Math.PI / 2);
}
function dashed(ctx: Ctx, color: string, width: number, x: number, y: number, r: number, n: number, turn = 0) {
  for (let i = 0; i < n; i++) arc(ctx, color, width, x, y, r, turn + i * tau / n, turn + (i + 0.58) * tau / n);
}
// Light falls in dithered steps. Each colour and radius is made only once.
const glows = new Map<string, HTMLCanvasElement>();
function light(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const m = ctx.getTransform(), s = grid.size, n = Math.max(3, Math.round(r * Math.hypot(m.a, m.b) / s));
  const key = color + n;
  let art = glows.get(key);
  if (!art) {
    if (glows.size > 90) glows.clear();
    const pix = new Pix(n * 2, n * 2), base = ink(color.slice(0, 7)) & 0xffffff;
    const power = parseInt(color.slice(7, 9) || 'ff', 16);
    for (let j = 0; j < n * 2; j++) for (let i = 0; i < n * 2; i++) {
      const q = Math.max(0, 1 - Math.hypot(i + 0.5 - n, j + 0.5 - n) / n);
      const step = Math.floor(q * q * 12 + bayer(i, j) * 0.98) / 12;
      if (step) pix.data[j * n * 2 + i] = ((Math.min(255, Math.round(step * power)) << 24) | base) >>> 0;
    }
    glows.set(key, art = pix.flush());
  }
  const dx = m.a * x + m.c * y + m.e, dy = m.b * x + m.d * y + m.f;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(art, Math.round(grid.x + (Math.round((dx - grid.x) / s) - n) * s), Math.round(grid.y + (Math.round((dy - grid.y) / s) - n) * s), n * 2 * s, n * 2 * s);
  ctx.restore();
}
function sprite(ctx: Ctx, art: HTMLCanvasElement, x: number, y: number, ax: number, ay: number) {
  const m = ctx.getTransform(), s = grid.size;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(art, Math.round(m.a * x + m.e - ax * s), Math.round(m.d * y + m.f - ay * s), Math.round(art.width * s), Math.round(art.height * s));
  ctx.setTransform(m);
}
function label(ctx: Ctx, x: number, y: number, text: string, color: string) {
  const art = lettering(text, color);
  sprite(ctx, art, x, y, Math.floor(art.width / 2), 8);
}
function fighter(ctx: Ctx, actor: Actor, t: number, crowded: boolean, pose: Gesture) {
  const { x, y } = actor, color = actor.id === 'player' ? teal : coral;
  light(ctx, x, y + 24, 112, color + '38');
  arc(ctx, '#03060dcc', 44, x, y + 43, 22, 0, tau, 0.34);
  arc(ctx, color, 4, x, y + 43, 47, 0, tau, 0.34);
  const art = fighterArt(actor, t, crowded, pose);
  sprite(ctx, art.canvas, x, y, art.x, art.y);
  return art;
}

function facing(ctx: Ctx, a: Actor, rich: boolean) {
  const color = a.id === 'player' ? teal : coral;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.facing);
  const cast = a.cast;
  const f = cast ? 1 - cast.remaining / Math.max(0.001, cast.duration) : 0;
  const r = (cast?.kind === 'dagger' ? 132 : 92) + f * 10;
  poly(ctx, navy, r - 14, -22, r + 30, 0, r - 14, 22, r - 3, 0);
  poly(ctx, cast ? ivory : color, r - 7, -15, r + 22, 0, r - 7, 15, r + 2, 0);
  if (cast) {
    if (rich) light(ctx, r, 0, 92, color + '65');
    if (cast.kind === 'wave') {
      const w = 44 + 52 * f;
      line(ctx, color, 9, r - 20, -w, r + 14, 0, r - 20, w);
      line(ctx, ivory, 4, r - 20, -w, r + 14, 0, r - 20, w);
    } else if (cast.kind === 'dagger') {
      // Open brackets mark a lock. Only the physical dagger has a solid tip.
      for (const side of [-1, 1]) {
        const y = side * (44 - 12 * f);
        line(ctx, navy, 11, r - 9, y, r + 17, y, r + 17, y - side * 11);
        line(ctx, color, 5, r - 9, y, r + 17, y, r + 17, y - side * 11);
      }
    } else if (cast.kind === 'melee') {
      arc(ctx, ivory, 6, 0, 0, 86, -1.3, -1.1 + 1.9 * f);
    } else {
      ring(ctx, color, 7, 0, 0, 100 - 43 * f);
    }
  }
  ctx.restore();
}

// The facing arrows point into the other fighter at sword distance.
// Put the two wind-ups on opposite, unobstructed sides of the exchange.
function swingArc(ctx: Ctx, actor: Actor, side: number) {
  const cast = actor.cast!;
  const progress = 1 - cast.remaining / cast.duration;
  const angle = 1.07 - 2.14 * progress;
  const color = actor.id === 'player' ? teal : coral;
  ctx.save();
  ctx.translate(actor.x, actor.y);
  ctx.scale(side, 1);
  arc(ctx, navy, 16, 0, 0, 88, -1.1, 1.1);
  arc(ctx, actor.id === 'player' ? '#0c5866' : '#944131', 9, 0, 0, 88, -1.07, 1.07);
  arc(ctx, color, 11, 0, 0, 88, angle, 1.07);
  ring(ctx, color, 9, 42, 77, 7);
  ctx.rotate(angle);
  poly(ctx, navy, 74, 10, 88, -22, 102, 10, 88, 5);
  poly(ctx, color, 76, 8, 88, -19, 100, 8, 88, 4);
  poly(ctx, ivory, 81, 4, 88, -12, 95, 4, 88, 0);
  ctx.restore();
}

// Opposite sides of the same stepped seam. Once the shell covers a row
// even the ends of the scarf and boots tuck inside it.
function seam(ctx: Ctx, x: number, y: number, seal: number, bottom: boolean) {
  const height = (bottom ? 110 : -120) + y;
  const level = 52 - Math.round(36 * seal) * 4 + y;
  ctx.beginPath();
  ctx.moveTo(x - 128, height);
  for (let i = -8; i < 8; i++) {
    const top = level - 4 * Math.abs(i);
    ctx.lineTo(x + i * 16, top);
    ctx.lineTo(x + (i + 1) * 16, top);
  }
  ctx.lineTo(x + 128, height);
  ctx.clip();
}
function stone(ctx: Ctx, a: Actor, portion: number, seal: number) {
  ctx.save();
  ctx.translate(a.x, a.y);
  // The protection ring is instant. Facets rise over the folded fighter.
  ring(ctx, '#d7e6ff', 6, 0, -9, 82, portion);
  if (seal < 1) seam(ctx, 0, 0, seal, true);
  poly(ctx, '#081524', -60, -19, -30, -68, 21, -79, 59, -33, 68, 26, 16, 51, -44, 40);
  poly(ctx, '#9fb5d2', -53, -19, -26, -62, 18, -72, 53, -30, 60, 23, 16, 44, -40, 34);
  poly(ctx, '#d9eaff', -53, -19, -26, -62, 18, -72, -4, -29);
  poly(ctx, '#889fc0', -53, -19, -4, -29, 9, 12, -40, 34);
  poly(ctx, '#728bab', -40, 34, 9, 12, 53, -30, 60, 23, 16, 44);
  poly(ctx, '#bcd4e9', -4, -29, 18, -72, 53, -30, 9, 12);
  poly(ctx, '#152b43', -32, -14, 30, -24, 18, -5, -11, 2);
  poly(ctx, a.id === 'player' ? teal : coral, -20, -12, 11, -12, 1, -5);
  ctx.restore();
}

function impact(ctx: Ctx, fx: Effect, rich: boolean, swordBlocked = false) {
  const { x, y, type, age, from } = fx;
  const color = fx.owner === 'player' ? teal : coral;
  const f = age / (type === 'fall' ? 0.38 : 0.2);
  if (f >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - f;
  if (type === 'stop') {
    ring(ctx, ivory, 6, x, y, 76 - 23 * f);
    line(ctx, ivory, 7, x - 20, y + 72, x + 20, y + 72);
  } else if (type === 'block' || type === 'reflect') {
    ring(ctx, ivory, 9 * (1 - f), x, y - 8, 78 + f * 22);
    if (rich) {
      ring(ctx, gold, 5, x, y - 8, 85 + f * 56);
      light(ctx, x, y - 8, 190, gold + '88');
    }
  } else if (type === 'fall' || type === 'break') {
    const tint = type === 'fall' ? color : '#a3b9d7';
    ring(ctx, tint, 5, x, y, 25 + f * 100);
    if (rich) light(ctx, x, y, 162, gold + 'a8');
    ctx.translate(x, y);
    for (let i = 0; i < 9; i++) {
      ctx.rotate(tau / 9);
      const r = i % 2 ? 120 : 82;
      const offset = 26 + r * f;
      poly(ctx, ivory, 0, -14, r * (1 - f), 0, 0, 14);
      if (rich) poly(ctx, tint, offset, 0, offset + 20, 6, offset + 29, -12);
    }
  } else if (type === 'order') ring(ctx, teal, 5, x, y, 12 + f * 43);
  else if ((type === 'wave' || type === 'dagger' || type === 'stone' || type === 'guard') && rich) {
    light(ctx, x, y, type === 'wave' ? 200 : 150, (type === 'guard' ? gold : type === 'stone' ? '#a3b9d7' : color) + '80');
  } else if (type === 'melee') {
    ctx.translate(x, y);
    ctx.rotate(fx.facing);
    // Follow the mirrored wrist. A parry cuts the trail short at the guard.
    if (Math.cos(fx.facing) < 0) ctx.scale(1, -1);
    const sweep = swordBlocked || !rich ? 0 : Math.min(1, f * 2.3);
    const tail = (swordBlocked ? .9 : 1.7) * (1 - f);
    ctx.rotate(sweep * 1.05);
    arc(ctx, color, 20 * (1 - f), 0, 0, 84, -tail, 0);
    arc(ctx, ivory, 12 * (1 - f), 0, 0, 92, -.9 * tail, .05);
  } else if (type === 'blink' && from) {
    for (const end of [fx, from]) {
      // Leave the landing silhouette clear when two fighters are in sword range.
      const arrival = end === fx;
      ring(ctx, arrival ? color + '91' : color, 7, end.x, end.y, arrival ? 65 + f * 53 : 35 + f * 83);
      if (rich) light(ctx, end.x, end.y, 132, color + (arrival ? '32' : 'aa'));
    }
  } else if (type === 'evade') ring(ctx, ivory, 4, x, y, 13 + f * 45);
  ctx.restore();
}

const flames = {
  teal: ['#fffbe4', '#b5fff0', '#2fe3cd', '#118c98', '#0d4a5e'].map(ink),
  coral: ['#fffbe4', '#ffc08c', '#ff6a45', '#b93340', '#5c1c38'].map(ink),
};
// A shot keeps four small drawings for its direction. The straight white edge
// is the danger. Torn colour and loose threads behind it have already passed.
const waves = new WeakMap<Projectile, HTMLCanvasElement[]>();
function waveArt(shot: Projectile, width: number, unit: number) {
  const known = waves.get(shot);
  if (known) return known;
  const n = Math.ceil(Math.hypot(200, width + 12) / unit) + 1;
  const pal = flames[shot.owner === 'player' ? 'teal' : 'coral'], hot = shot.boosted ? ink(gold) : pal[0];
  const made = [0, 1, 2, 3].map(frame => {
    const pix = new Pix(n * 2, n * 2);
    for (let j = 0; j < n * 2; j++) for (let i = 0; i < n * 2; i++) {
      const dx = (i + 0.5 - n) * unit, dy = (j + 0.5 - n) * unit;
      const u = dx * shot.dir.x + dy * shot.dir.y, v = dy * shot.dir.x - dx * shot.dir.y, side = Math.abs(v);
      if (side > width + 5 || u > 11 || u < -196) continue;
      let c = 0;
      if (u > -7) c = u < 6 && side <= width ? hot : ink(navy);
      else if (side < width) {
        const tongue = noise(v / 13, frame * 2.7, 31), depth = 12 + tongue * 38 + (side / width) ** 3 * 34;
        const back = -u - 7, left = 1 + u / 196;
        if (back < depth * 0.32) c = pal[1];
        else if (back < depth) c = pal[2];
        else if (back < depth + 7) c = pal[3];
        else {
          // Seven thin threads curl apart as they cool.
          const lane = Math.round((v + width) / 34), base = lane * 34 - width;
          const curl = base + Math.sin(back / 17 + lane * 2.1 + frame * 0.9) * (4 + back * 0.07);
          const thread = Math.abs(v - curl) < 2.6 && hash(i, j, 41 + frame) < left + 0.35;
          const chance = left * left * (0.2 + noise(v / 9, u / 48 + frame * 0.8, 33) * 0.7);
          if (thread) c = back < 85 ? pal[2] : pal[3];
          else if (hash(i, j, 40 + frame) > 0.985 && left > 0.1) c = pal[1];
          else if (chance > bayer(i, j) * 0.72 + 0.1) c = pal[4];
        }
        if (shot.boosted && back > 18 && back < 80 && Math.abs(back - 24 - side * 0.35) < 5) c = ink(gold);
      }
      if (c) pix.data[j * n * 2 + i] = c;
    }
    return pix.flush();
  });
  waves.set(shot, made);
  return made;
}

function shotView(g: Ctx, shot: Projectile, width: number, unit: number, t: number, rich: boolean, blade?: ReturnType<typeof thrownBlade>) {
  const color = shot.owner === 'player' ? teal : coral;
  const tip = blade ?? shot;
  if (rich) light(g, tip.x, tip.y, shot.kind === 'wave' ? 270 : 130, color + '66');
  if (shot.kind === 'wave') {
    const art = waveArt(shot, width, unit)[Math.floor(t * 16) % 4];
    g.save();
    if (shot.spent < 200) {
      // Don't let the tail appear behind its caster on release.
      const d = shot.dir, w = width + 20, back = Math.max(14, shot.spent);
      g.beginPath();
      for (const [u, v] of [[20, -w], [20, w], [-back, w], [-back, -w]]) g.lineTo(shot.x + d.x * u - d.y * v, shot.y + d.y * u + d.x * v);
      g.clip();
    }
    sprite(g, art, shot.x, shot.y, art.width / 2, art.height / 2);
    g.restore();
    return;
  }
  g.save();
  g.translate(tip.x, tip.y);
  if (blade) g.scale(blade.size, blade.size);
  g.rotate(Math.atan2(shot.dir.y, shot.dir.x));
  poly(g, navy, -122, 0, -27, -25, 12, 0, -27, 25);
  poly(g, color, -104, 0, -24, -17, 4, 0, -24, 17);
  poly(g, shot.reflected ? gold : ivory, -70, 0, -23, -9, 4, 0, -23, 9);
  line(g, gold, 6, -34, -21, -34, 21);
  if (shot.reflected) ring(g, gold, 4, -22, 0, 30);
  g.restore();
}

const dust = Array.from({ length: 190 }, (_, i) => {
  const a = hash(i, 1, 70) * tau, r = Math.sqrt(hash(i, 2, 70)) * 1650;
  return { x: centre.x + Math.cos(a) * r, y: centre.y + Math.sin(a) * r, r, k: hash(i, 3, 70) };
});

export function createView(canvas: HTMLCanvasElement, tuning: Tuning, camera: Camera) {
  const g = canvas.getContext('2d')!;
  let island: HTMLCanvasElement | null = null;
  let fog: ReturnType<typeof createFog>;
  let unit = 4, ratio = 1, previousSize = 0;
  let lastTime = 0, current: Fight | null = null;
  // Let the compositor pan the static floor and the small sight mask.
  // Copying both into the combat canvas forced a full frame flush on movement.
  const backdrop = document.createElement('div');
  backdrop.className = 'cc-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  canvas.after(backdrop);
  let previousTransform = '';
  const v = tuning.values;
  function resize() {
    const dpr = window.devicePixelRatio;
    ratio = dpr > 1.5 ? dpr / 2 : dpr;
    canvas.width = Math.round(camera.width * ratio);
    canvas.height = Math.round(camera.height * ratio);
    if (island) return;
    // Choose the art size so one drawn pixel fills whole screen pixels at the
    // approved zoom, then keep that art through scrolling and later resizing.
    const normal = Math.min(camera.width / 1792, camera.height / 1640) * ratio;
    unit = Math.max(1, Math.round(4.2 * normal)) / normal;
    island = paintIsland(unit);
    fog = createFog(island.width);
    backdrop.append(island, fog.mask);
  }

  const magic = createMagic(v, dot, () => unit);
  function dot(x: number, y: number, color: string, w = 1, h = w) {
    const s = grid.size, i = Math.floor((x + margin) / unit), j = Math.floor((y + margin) / unit);
    const dx = Math.round(grid.x + i * s), dy = Math.round(grid.y + j * s);
    if (dx < -s || dy < -s || dx > canvas.width || dy > canvas.height) return;
    g.fillStyle = color;
    g.fillRect(dx, dy, Math.round(grid.x + (i + w) * s) - dx, Math.round(grid.y + (j + h) * s) - dy);
  }
  function air(game: Fight, t: number) {
    const p = game.player, high = game.hasHighSight(p), near = game.visionRadius * 0.96;
    lamps.forEach((l, i) => {
      if (distance(p, l) > near) return;
      const lit = high ? 1 : 0.55;
      g.save();
      g.globalAlpha = lit * (0.7 + 0.3 * hash(Math.floor(t * 9 + i * 3.1), i, 60));
      light(g, l.x, l.y - 42, 118, '#ff9a3866');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = lit;
      for (let k = 0; k < 6; k++) {
        const f = (t * (0.32 + hash(k, i, 61) * 0.25) + hash(k, i, 62)) % 1;
        dot(l.x + (hash(k, i, 63) - 0.5) * 26 + Math.sin(f * 7 + k) * 13, l.y - 58 - f * 105, f < 0.35 ? '#ffe08a' : f < 0.7 ? '#ff9a38' : '#8f4327');
      }
      g.restore();
    });
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    dust.forEach((d, i) => {
      const x = d.x + Math.sin(t * (0.2 + d.k * 0.3) + i) * 55, y = d.y + Math.cos(t * (0.17 + d.k * 0.21) + i * 2) * 42;
      if (distance(p, { x, y }) > near || (!high && d.r > 960)) return;
      const pulse = Math.sin(t * (0.8 + d.k * 1.4) + i * 1.7);
      if (pulse > -0.45) dot(x, y, pulse > 0.55 ? '#ffe08a' : pulse > 0 ? '#c18e3c' : '#6b5230');
    });
    g.restore();
  }

  function paint(game: Fight, t: number, reduced: boolean, blinkTarget: Actor | null = null) {
    const { player: p, queuedMove } = game;
    const rich = v['fx.enabled'] && !reduced;
    const hovered = blinkTarget ?? game.attackTargetAt(game.aim);
    const actors = game.actors.filter(a => a === p || game.canSee(p, a));
    canvas.classList.toggle('cc-target', !!hovered);
    const s = camera.scale * ratio;
    grid.size = unit * s;
    grid.height = canvas.height;
    grid.x = Math.round((-margin - camera.left) * s);
    grid.y = Math.round((-margin - camera.top) * s);
    g.setTransform(s, 0, 0, s, grid.x + margin * s, grid.y + margin * s);
    g.imageSmoothingEnabled = false;
    const wide = island!.width * grid.size / ratio;
    if (previousSize !== wide) backdrop.style.width = backdrop.style.height = (previousSize = wide) + 'px';
    const move = 'translate3d(' + grid.x / ratio + 'px,' + grid.y / ratio + 'px,0)';
    if (previousTransform !== move) backdrop.style.transform = previousTransform = move;
    if (current !== game) {
      current = game;
      magic.reset();
    }
    const dt = Math.max(0, Math.min(0.05, t - lastTime));
    lastTime = t;
    fog.update(game);
    g.clearRect(camera.left - 1, camera.top - 1, camera.width / camera.scale + 2, camera.height / camera.scale + 2);
    air(game, rich ? t : 0);
    if (rich) {
      magic.shed(game, dt);
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      magic.draw(game, dt);
      g.restore();
    } else magic.clear();
    if (p.goal) {
      ring(g, navy, 13, p.goal.x, p.goal.y, 21);
      ring(g, teal, 5, p.goal.x, p.goal.y, 21);
    }
    if (queuedMove) {
      dashed(g, teal, 6, queuedMove.x, queuedMove.y, 29, 6, t);
      ring(g, ivory, 4, queuedMove.x, queuedMove.y, 5);
    }
    for (const [i, fx] of game.effects.entries()) {
      if (fx.age >= 0.38 || (fx.owner !== 'player' && !game.canSee(p, fx))) continue;
      // A visible landing must not draw a trail back to a hidden origin.
      if (fx.type === 'blink' && fx.from && fx.owner !== 'player' && !game.canSee(p, fx.from)) {
        if (fx.age < 0.2) ring(g, coral, 4, fx.x, fx.y, 65);
      } else impact(g, fx, rich, fx.type === 'melee' && game.effects[i + 1]?.meleeBlock);
    }
    function shots(kind: Projectile['kind']) {
      for (const shot of game.projectiles) {
        if (shot.kind !== kind || !game.canSee(p, shot)) continue;
        let blade;
        if (shot.kind === 'dagger' && !shot.reflected && shot.spent < 210) {
          const release = game.effects.find(f => f.type === 'dagger' && f.owner === shot.owner && Math.abs(f.age - shot.age) < .01);
          if (release && game.canSee(p, release)) {
            const grip = daggerTip(release.facing);
            blade = thrownBlade(shot, game[shot.target!], { x: grip.x * unit, y: grip.y * unit });
          }
        }
        shotView(g, shot, v['wave.radius'], unit, rich ? t : 0, rich, blade);
      }
    }
    shots('wave');
    const rival = game.opponents[0];
    const crowded = actors.includes(rival) && distance(p, rival) < 156 &&
      (p.alive && rival.alive || game.effects.some(f => f.type === 'melee' && f.age < .055));
    const playerSide = p.x > rival.x + 34 ? 1 : -1;
    const nearBlade = (a: Actor) => game.projectiles.some(s =>
      s.kind === 'dagger' && game.canSee(p, s) && distance(a, s) < 240);
    const openSide = (a: Actor) => a === p ? playerSide : -playerSide;
    for (const a of actors) {
      const { x, y } = a;
      if (!a.alive) {
        line(g, '#8da7be78', 9, x - 22, y + 18, x + 22, y - 18);
        line(g, '#8da7be78', 9, x + 22, y + 18, x - 22, y - 18);
      } else if (!a.stone) {
        if (!game.over && !crowded && (hovered === a || game.queuedTarget === a.id || p.target === a.id || p.cast?.target === a.id)) {
          dashed(g, game.queuedTarget === a.id ? teal : p.target === a.id ? ivory : '#ffffff8a', 4, x, y, 77, 14);
        }
        if (a.guard) {
          if (rich) light(g, x, y, 135, gold + '55');
          dashed(g, '#b5782f', 6, x, y, 74, 12, t * 2);
          ring(g, gold + 'be', 6, x, y, 64);
          ring(g, gold, 10, x, y, 64, a.guard / v['guard.time']);
        } else if (!crowded && a.boost > 0) {
          ring(g, a === p ? teal : coral, 4, x, y, 81, a.boost / v['boost.window']);
        }
      }
    }
    let blade: { art: ReturnType<typeof fighterArt>, actor: Actor } | undefined;
    for (const a of actors.sort((a,b) => a.y - b.y)) {
      const pose = gesture(a, game.effects, rich);
      if (!a.alive && !pose.struck) continue;
      if (pose.seal < 1) {
        if (a.stone) {
          g.save();
          seam(g, a.x, a.y, pose.seal, false);
        }
        const art = fighter(g, a, rich ? t : 0, crowded, pose);
        if (art.sword) blade = { art, actor: a };
        if (a.stone) g.restore();
      }
      if (a.stone) stone(g, a, a.stone / v['stone.time'], pose.seal);
    }
    if (blade?.art.sword) sprite(g, blade.art.sword, blade.actor.x, blade.actor.y, blade.art.x, blade.art.y);
    // Direction stays above the scarf and sword at every angle.
    for (const a of actors) {
      if (a.alive && !a.stone && !game.over && ((!crowded && !nearBlade(a)) || (a.cast && a.cast.kind !== 'melee'))) facing(g, a, rich);
    }
    if (crowded) {
      for (const a of actors) if (a.cast?.kind === 'melee') swingArc(g, a, openSide(a));
    }
    shots('dagger');
    for (const a of actors) {
      if (!a.alive || game.over) continue;
      const isPlayer = a === p;
      const reflected = game.effects.some(fx => fx.type === 'reflect' && fx.owner === a.id && fx.age < 0.36);
      const blocked = game.effects.some(fx => fx.meleeBlock && fx.owner === a.id && fx.age < 0.5);
      const idle = game.phase === 'ready' ? isPlayer ? 'YOU' : a.id.toUpperCase() : '';
      const waiting = isPlayer && a.target && a.meleeCooldown > 0;
      const text = a.stone ? 'STONE' : blocked ? 'BLOCKED' : reflected ? 'REFLECT' : a.guard ? 'GUARD'
        : waiting ? 'Sword ' + (Math.ceil(a.meleeCooldown * 10) / 10).toFixed(1) + 's' : idle;
      if (!text) continue;
      const color = a.stone ? '#dfecff' : blocked || reflected || a.guard ? gold : isPlayer ? teal : coral;
      if (crowded || reflected || nearBlade(a)) {
        label(g, a.x + (actors.includes(rival) ? openSide(a) : -1) * 216, a.y + 7, text, color);
        continue;
      }
      // Leave the facing arrow clear. At the top edge, shift the label
      // beside the fighter until there's room for it above their head.
      const lift = !a.stone && Math.sin(a.facing) < -0.7 ? 142 : 90;
      const beside = a.y - lift < camera.top + 32;
      const right = camera.left + camera.width / camera.scale;
      if (beside && (a.y < camera.top || a.x < camera.left || a.x > right)) continue;
      const side = a.x < (camera.left + right) / 2 ? 1 : -1;
      const labelY = beside ? Math.max(camera.top + 32, a.y + 9) : a.y - lift;
      label(g, beside ? a.x + side * 178 : a.x, labelY, text, color);
    }
  }
  return { paint, resize };
}
