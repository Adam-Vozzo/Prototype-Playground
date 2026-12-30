import { direction, distance, shift, type Fight, type Actor, type Effect, type Projectile } from './fight';
import type { Tuning } from './tuning/tuning.js';
import type { Camera } from './camera';
import { createFog } from './fog';
import { margin, paintIsland } from './terrain';

const tau = 2 * Math.PI;
const teal = '#46f7df', coral = '#ff806f', gold = '#ffe792', ivory = '#fffbe4', navy = '#071427';
type Ctx = CanvasRenderingContext2D;

function path(ctx: Ctx, coords: number[]) {
  ctx.beginPath();
  ctx.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
}
function poly(ctx: Ctx, color: string, ...coords: number[]) {
  path(ctx, coords);
  ctx.fillStyle = color;
  ctx.fill();
}
function line(ctx: Ctx, color: string, width: number, ...coords: number[]) {
  path(ctx, coords);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function ring(ctx: Ctx, color: string, width: number, x: number, y: number, r: number, progress = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, -Math.PI / 2, tau * progress - Math.PI / 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
function light(ctx: Ctx, x: number, y: number, r: number, color: string) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0, 7) + '00');
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function label(ctx: Ctx, x: number, y: number, text: string, color: string, size = 17) {
  ctx.textAlign = 'center';
  ctx.font = '800 ' + size + 'px "Segoe UI", sans-serif';
  ctx.strokeStyle = '#091627ea';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
// Faces and weapon silhouettes stay upright while the stance turns toward a target.
function fighter(ctx: Ctx, actor: Actor, t: number, crowded: boolean) {
  const { x, y, id } = actor;
  const self = id === 'player', armor = id === 'warden';
  const fill = self ? teal : armor ? '#ff9665' : coral;
  const dark = self ? '#14acb7' : armor ? '#e36d40' : '#f54858';
  const pale = self ? '#adfff4' : armor ? '#ffdab1' : '#ffbca7';
  const cast = actor.cast;
  const charge = cast ? 1 - cast.remaining / Math.max(0.001, cast.duration) : 0;
  const recoil = actor.recovery / 0.14;
  const moving = actor.goal || (actor.target && !actor.cast && !actor.meleeCooldown);
  const stride = moving ? Math.sin(actor.walk / 22) : 0;
  const bob = Math.sin(t * 3 + x * 0.16) * 1.7 + Math.abs(stride) * 5;
  const flip = Math.cos(actor.facing) < 0 ? -1 : 1;
  ctx.save();
  // Centre the torso and helmet over the point used for projectile contact.
  ctx.translate(x, y + 17);
  light(ctx, 0, 6, 66, fill + '1c');
  ctx.beginPath();
  ctx.ellipse(0, 24, 49, 16, 0, 0, tau);
  ctx.fillStyle = '#050e20b5';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = fill;
  ctx.stroke();
  ctx.scale(flip, 1);
  ctx.rotate(Math.sin(actor.facing) * 0.19 - charge * 0.14 + recoil * 0.18);
  ctx.translate(stride * 2 + 7 * recoil - 6 * charge, 0);
  // Boots, robe and two loose scarf ends.
  const sway = Math.sin(t * 6 + actor.walk * 0.07) * 5;
  poly(ctx, navy, -24, 6, 16, 4, 29 + stride * 10, 26, 6, 24, 0, 15, -10, 28, -33 - stride * 10, 28);
  ctx.translate(0, bob);
  poly(ctx, dark, -13, -11, -52, -35 + sway, -77, -26 + sway, -62, -24 + sway, -70, -18 + sway, -50, -21 + sway, -14, 2);
  poly(ctx, fill, -10, -8, -48, -14 - sway, -80, 2 - sway, -58, -1 - sway, -66, 10 - sway, -43, -2 - sway, -12, 4);
  if (id === 'hunter') {
    // A broad split coat keeps the Hunter readable in the Warden's wave lane.
    ctx.scale(1.11, 1.08);
    poly(ctx, dark, -36, -18, -7, -28, 4, 14, -48, 23, -36, 6);
    poly(ctx, fill, -35, -15, -12, -17, -19, 4, -44, 16, -34, 3);
    poly(ctx, navy, -31, -8, -12, -19, 21, -17, 35, 22, 4, 27, -10, 17, -38, 24);
    poly(ctx, fill, -30, -6, -10, -17, 19, -16, 31, 19, 4, 24, -9, 13, -35, 20);
    poly(ctx, dark, -30, -6, -9, -14, -12, 12, -35, 20, -25, 5);
    poly(ctx, pale, -20, -7, 15, -3, 28, 18, 6, 21, -10, 7);
    poly(ctx, navy, -24, 8, 21, 1, 19, 7, -27, 14);
  } else {
    poly(ctx, fill, -14, -15, 16, -15, 29, 20, -33, 21);
    poly(ctx, navy, -11, -13, 12, -11, 22, 16, -25, 16);
    poly(ctx, dark, -12, -7, 6, -5, -10, 15, -24, 16);
    poly(ctx, fill, -23, 3, 13, 8, 17, 3, -22, -2);
  }
  poly(ctx, navy, -37, -23, -28, -48, -7, -63, 21, -59, 38, -35, 31, -12, 9, 1, -22, -5);
  poly(ctx, fill, -32, -23, -25, -46, -5, -59, 19, -54, 34, -35, 26, -13, 5, -2, -20, -8);
  poly(ctx, dark, -32, -23, -25, -46, -8, -32, 1, -7, -20, -8);
  poly(ctx, pale, -22, -45, -5, -59, 19, -54, 31, -38, -5, -45, -14, -39);
  poly(ctx, navy, -9, -33, 32, -36, 25, -15, 6, -7, -6, -17);
  poly(ctx, ivory, -1, -27, 20, -24, 12, -19, 4, -20);
  poly(ctx, fill, -23, -17, -5, -12, 18, -9, 6, -2, -20, -8);
  if (armor) {
    poly(ctx, dark, -30, -34, -44, -66, -15, -43, 27, -45, 43, -67, 32, -30);
    poly(ctx, pale, -44, -66, -29, -44, 25, -43, 43, -67, 34, -37, -31, -34);
    poly(ctx, fill, -35, -4, -21, -16, 0, -6, -7, 19, -23, 29, -35, 12);
    poly(ctx, dark, -30, -1, -21, -10, -6, -4, -12, 14, -22, 23, -30, 11);
  }
  const swing = cast?.kind === 'melee';
  // Carry the blade low in a clinch so the raised sword reads against clear floor.
  const raise = swing ? -0.61 - charge * 0.18 : cast ? -0.35 - charge * 0.62 : crowded ? 0.84 : 0;
  ctx.translate(swing ? 28 : 26, swing ? 6 - 23 * charge : 9);
  ctx.rotate(raise + (sway / 83) + recoil * 1.36 + Math.sin(actor.facing) * 0.32);
  line(ctx, navy, 10, -12, 12, 15, -14);
  line(ctx, fill, 5, -12, 12, 15, -14);
  if (swing) poly(ctx, navy, 5, -18, 66, -64, 33, -18, 16, -6);
  poly(ctx, ivory, 10, -17, 54, -52, 30, -21, 16, -11);
  line(ctx, fill, 4, 3, -21, 21, -4);
  if (!self && !armor) poly(ctx, ivory, 15, 5, 54, -6, 19, 13);
  ctx.restore();
}


function facing(ctx: Ctx, a: Actor, rich: boolean) {
  const color = a.id === 'player' ? teal : coral;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.facing);
  const cast = a.cast;
  const f = cast ? 1 - cast.remaining / Math.max(0.001, cast.duration) : 0;
  const r = 84 + f * 16;
  poly(ctx, navy, r - 14, -22, r + 30, 0, r - 14, 22, r - 3, 0);
  poly(ctx, cast ? ivory : color, r - 7, -15, r + 22, 0, r - 7, 15, r + 2, 0);
  if (cast) {
    if (rich) light(ctx, r, 0, 92, color + '65');
    if (cast.kind === 'wave') {
      const w = 44 + 52 * f;
      line(ctx, color, 9, r - 20, -w, r + 14, 0, r - 20, w);
      line(ctx, ivory, 4, r - 20, -w, r + 14, 0, r - 20, w);
    } else if (cast.kind === 'dagger') {
      poly(ctx, color, r - 35, 0, r, -11, r + 57, 0, r, 11);
      poly(ctx, ivory, r - 12, 0, r, -6, r + 45, 0, r, 6);
    } else if (cast.kind === 'melee') {
      ctx.beginPath();
      ctx.arc(0, 0, 86, -1.3, -1.1 + 1.9 * f);
      ctx.strokeStyle = ivory;
      ctx.lineWidth = 6;
      ctx.stroke();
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
  ctx.beginPath();
  ctx.arc(0, 0, 88, -1.07, 1.07);
  ctx.lineCap = 'round';
  ctx.strokeStyle = navy;
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 88, angle, 1.07);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.rotate(angle);
  poly(ctx, navy, 74, 10, 88, -22, 102, 10, 88, 5);
  poly(ctx, ivory, 80, 5, 88, -13, 96, 5, 88, 0);
  ctx.restore();
}

function stone(ctx: Ctx, a: Actor, portion: number) {
  ctx.save();
  ctx.translate(a.x, a.y);
  poly(ctx, '#081524', -60, -19, -30, -68, 21, -79, 59, -33, 68, 26, 16, 51, -44, 40);
  poly(ctx, '#9fb5d2', -53, -19, -26, -62, 18, -72, 53, -30, 60, 23, 16, 44, -40, 34);
  poly(ctx, '#d9eaff', -53, -19, -26, -62, 18, -72, -4, -29);
  poly(ctx, '#889fc0', -53, -19, -4, -29, 9, 12, -40, 34);
  poly(ctx, '#728bab', -40, 34, 9, 12, 53, -30, 60, 23, 16, 44);
  poly(ctx, '#bcd4e9', -4, -29, 18, -72, 53, -30, 9, 12);
  poly(ctx, '#152b43', -32, -14, 30, -24, 18, -5, -11, 2);
  poly(ctx, a.id === 'player' ? teal : coral, -20, -12, 11, -12, 1, -5);
  ring(ctx, '#d7e6ff', 6, 0, -9, 82, portion);
  ctx.restore();
}

function impact(ctx: Ctx, fx: Effect, rich: boolean) {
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
    if (rich) ring(ctx, gold, 5, x, y - 8, 85 + f * 56);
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
  else if (type === 'melee') {
    ctx.translate(x, y);
    ctx.rotate(fx.facing - 0.73 + 1.5 * f);
    ctx.beginPath();
    ctx.arc(0, 0, 90, -1.05, 0.85);
    ctx.strokeStyle = ivory;
    ctx.lineWidth = 16 * (1 - f);
    ctx.stroke();
  } else if (type === 'blink' && from) {
    for (const end of [fx, from]) {
      // Leave the landing silhouette clear when two fighters are in sword range.
      const arrival = end === fx;
      ring(ctx, arrival ? color + '91' : color, 7, end.x, end.y, arrival ? 65 + f * 53 : 35 + f * 83);
      if (rich) light(ctx, end.x, end.y, 132, color + (arrival ? '32' : 'aa'));
    }
    if (rich) {
      const d = direction(from, fx);
      for (let i = 0; i < 7; i++) {
        const origin = i % 2 ? from : fx;
        const offset = shift(origin, { x: -d.y, y: d.x }, (i - 3) * 17);
        const far = shift(offset, d, (i % 2 ? 1 : -1) * (56 + 34 * (i % 3)) * (1 - f));
        line(ctx, origin === fx ? color + '92' : color, 5, offset.x, offset.y, far.x, far.y);
      }
    }
  } else if (type === 'evade') ring(ctx, ivory, 4, x, y, 13 + f * 45);
  ctx.restore();
}

function shotView(g: Ctx, shot: Projectile, width: number) {
  const color = shot.owner === 'player' ? teal : coral;
  g.save();
  g.translate(shot.x, shot.y);
  g.rotate(Math.atan2(shot.dir.y, shot.dir.x));
  if (shot.kind === 'wave') {
    const w = width;
    const trail = g.createLinearGradient(-190, 0, 0, 0);
    trail.addColorStop(0, color + '00');
    trail.addColorStop(1, color + '8f');
    g.fillStyle = trail;
    g.fillRect(-Math.min(190, shot.spent), -w, Math.min(190, shot.spent), w * 2);
    poly(g, color, 0, -w, 0, w, -51, w, -15, w - 33, -21, 0, -15, -w + 33, -51, -w);
    line(g, navy, 18, 0, -w, 0, w);
    line(g, shot.boosted ? gold : ivory, 11, 0, -w, 0, w);
    if (shot.boosted) {
      line(g, gold, 7, -54, -w + 20, -36, 0, -54, w - 20);
      poly(g, ivory, -66, -20, 0, 0, -66, 20, -49, 0);
    }
  } else {
    poly(g, navy, -116, 0, -21, -22, 6, 0, -21, 22);
    poly(g, color, -100, 0, -22, -17, 2, 0, -22, 17);
    poly(g, shot.reflected ? gold : ivory, -67, 0, -23, -10, 0, 0, -23, 10);
    if (shot.reflected) ring(g, gold, 4, -22, 0, 26);
  }
  g.restore();
}

export function createView(canvas: HTMLCanvasElement, tuning: Tuning, camera: Camera) {
  const g = canvas.getContext('2d')!;
  const island = paintIsland();
  const fog = createFog();
  // Let the compositor pan the static floor and the small sight mask.
  // Copying both into the combat canvas forced a full frame flush on movement.
  const backdrop = document.createElement('div');
  backdrop.className = 'cc-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.append(island, fog.mask);
  backdrop.style.width = backdrop.style.height = island.width + 'px';
  canvas.after(backdrop);
  let previousTransform = '';
  const v = tuning.values;
  function resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio);
    canvas.width = Math.round(camera.width * dpr);
    canvas.height = Math.round(camera.height * dpr);
  }

  function paint(game: Fight, t: number, reduced: boolean, blinkTarget: Actor | null = null) {
    const { player: p, queuedMove } = game;
    const rich = v['fx.enabled'] && !reduced;
    const hovered = blinkTarget ?? game.attackTargetAt(game.aim);
    const actors = game.actors.filter(a => a === p || game.canSee(p, a));
    canvas.classList.toggle('cc-target', !!hovered);
    const sx = camera.scale * canvas.width / camera.width;
    const sy = camera.scale * canvas.height / camera.height;
    g.setTransform(sx, 0, 0, sy, -sx * camera.left, -sy * camera.top);
    const x = (-margin - camera.left) * camera.scale;
    const y = (-margin - camera.top) * camera.scale;
    const move = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + camera.scale + ')';
    if (previousTransform !== move) backdrop.style.transform = previousTransform = move;
    fog.update(game);
    g.clearRect(camera.left - 1, camera.top - 1, camera.width / camera.scale + 2, camera.height / camera.scale + 2);
    if (p.goal) {
      ring(g, teal, 5, p.goal.x, p.goal.y, 19);
    }
    if (queuedMove) {
      g.setLineDash([17, 11]);
      ring(g, teal, 6, queuedMove.x, queuedMove.y, 27);
      g.setLineDash([]);
      ring(g, ivory, 4, queuedMove.x, queuedMove.y, 5);
    }
    for (const fx of game.effects) {
      if (fx.age >= 0.38 || (fx.owner !== 'player' && !game.canSee(p, fx))) continue;
      // A visible landing must not draw a trail back to a hidden origin.
      if (fx.type === 'blink' && fx.from && fx.owner !== 'player' && !game.canSee(p, fx.from)) {
        if (fx.age < 0.2) ring(g, coral, 4, fx.x, fx.y, 65);
      } else impact(g, fx, rich);
    }
    function shots(kind: Projectile['kind']) {
      for (const shot of game.projectiles) {
        if (shot.kind !== kind || !game.canSee(p, shot)) continue;
        shotView(g, shot, v['wave.radius']);
      }
    }
    shots('wave');
    const rival = game.opponents[0];
    const crowded = p.alive && rival.alive && actors.includes(rival) && distance(p, rival) < 156;
    const playerSide = p.x > rival.x + 34 ? 1 : -1;
    const openSide = (a: Actor) => a === p ? playerSide : -playerSide;
    for (const a of actors) {
      const { x, y } = a;
      if (!a.alive) {
        line(g, '#8da7be78', 9, x - 22, y + 18, x + 22, y - 18);
        line(g, '#8da7be78', 9, x + 22, y + 18, x - 22, y - 18);
      } else if (!a.stone) {
        if (!game.over && (!crowded || (a.cast && a.cast.kind !== 'melee'))) facing(g, a, rich);
        if (!game.over && !crowded && (hovered === a || game.queuedTarget === a.id || p.target === a.id || p.cast?.target === a.id)) {
          g.setLineDash([14, 17]);
          ring(g, game.queuedTarget === a.id ? teal : p.target === a.id ? ivory : '#ffffff8a', 4, x, y, 77);
          g.setLineDash([]);
        }
        if (a.guard) {
          ring(g, gold + 'be', 6, x, y, 64);
          ring(g, gold, 10, x, y, 64, a.guard / v['guard.time']);
        } else if (!crowded && a.boost > 0) {
          ring(g, a === p ? teal : coral, 4, x, y, 81, a.boost / v['boost.window']);
        }
      }
    }
    for (const a of actors.sort((a,b) => a.y - b.y)) {
      if (!a.alive) continue;
      if (a.stone) stone(g, a, a.stone / v['stone.time']);
      else fighter(g, a, rich ? t : 0, crowded);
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
      if (crowded) {
        label(g, a.x + openSide(a) * 188, a.y + 7, text, color, 27);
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
      label(g, beside ? a.x + side * 178 : a.x, labelY, text, color, 27);
    }
  }
  return { paint, resize };
}
