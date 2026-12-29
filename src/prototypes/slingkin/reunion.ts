import { h } from '../../lib/dom';
import { celebrate } from './celebration';
import { portrait } from './block';
import { signatures, stamp } from './signatures';
import { oval } from './sprites';
import { Camera, clamp, random, surface, TAU } from './stack';
import { projectVolume, Volume } from './volume';
import { friend, models, zoneModelStart } from './wardrobe';
import { zones } from './zones';

type Context = CanvasRenderingContext2D;
const cx = 168, cy = 78, reveal = 1.46;
const unit = (n: number) => clamp(n, 0, 1);
const ease = (n: number) => 1 - (1 - unit(n)) ** 3;
const pink = '#ff77c6';
const heart = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
const halo = ['01110001110', '11111011111', '11111111111', '11111111111',
  '01111111110', '00111111100', '00011111000', '00001110000', '00000100000'];
const guests = [
  { x: 45, y: 144, beat: .28 }, { x: 291, y: 144, beat: .47 },
  { x: 94, y: 125, beat: .66 }, { x: 242, y: 125, beat: .85 },
];

// The rescued friends each light their own step. Bake the unlit and
// illuminated stones once and use the same camera for the five performers.
function podium(cam: Camera, large: boolean, light: number) {
  const v = new Volume(), r = large ? 21 : 9;
  for (let y = -10; y < 0; y++) {
    v.disc(0, y, 0, r - (y < -8 || y > -4 ? 0 : 1),
      y === -1 ? 0xc9c9c9 : y === -2 ? light : y === -9 ? 0x707070 : 0x353535);
  }
  v.disc(0, -1, 0, r - 1, 0x161616);
  if (large) {
    v.box(-5, -9, r - 1, 5, -2, r, 0x111111);
    heart.forEach((row, y) => [...row].forEach((pixel, x) => {
      if (+pixel) v.dot(x - 3, -3 - y, r, light);
    }));
  }
  const { ink, width, height, ox, oy } = projectVolume(v.bake(), cam, 0, 2.4);
  const ctx = surface(width, height), image = ctx.createImageData(width, height);
  new Uint32Array(image.data.buffer).set(ink);
  ctx.putImageData(image, 0, 0);
  return (target: Context, x: number, y: number) => target.drawImage(ctx.canvas, x - ox, y - oy);
}

function pixelHeart(ctx: Context, x: number, y: number, scale: number, ink: string, pattern = heart) {
  ctx.fillStyle = ink;
  for (const [i, row] of pattern.entries()) {
    for (let j = 0; j < row.length; j++) {
      if (row[j] === '1') ctx.fillRect(Math.round(x + (j - row.length / 2) * scale),
        Math.round(y + (i - pattern.length / 2) * scale), scale, scale);
    }
  }
}

function stage(id: number) {
  const zone = zones[id - zoneModelStart];
  const ctx = surface(cx * 2, 188), cam = new Camera();
  cam.angle = 0;
  cam.tilt = .26;
  cam.lift = Math.sqrt(1 - cam.tilt ** 2);
  const stone = podium(cam, false, 0x484848), lit = podium(cam, false, friend.body);
  const plinth = podium(cam, true, zone.rgb), drawModel = portrait();
  const cast = guests.map(g => ({ ...g, paint: portrait() }));
  // A single cached silhouette keeps the neon border continuous around
  // concave corners and avoids overpainting hundreds of cells each frame.
  const glow = surface(154, 128);
  for (const x of [-3, 0, 3]) for (const y of [-3, 0, 3]) {
    pixelHeart(glow, 77 + x, 64 + y, 13, zone.tint, halo);
  }
  glow.globalAlpha = .66;
  pixelHeart(glow, 77, 64, 13, '#000', halo);
  const rnd = random(id);
  const lights = Array.from({ length: 76 }, () => ({
    x: Math.floor(4 + rnd() * 328), y: Math.floor(5 + rnd() * 132), phase: rnd() * TAU,
  }));
  function draw(t: number) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const age = t - reveal;
    const pop = unit(age / .39);
    for (const { x, y, phase } of lights) {
      const shine = Math.sin(t * 3 + phase);
      ctx.fillStyle = shine > .91 ? '#fff' : shine > 0 ? '#808080' : '#313131';
      const size = shine > .97 ? 2 : 0;
      ctx.fillRect(x - size, y, size * 2 + 1, 1);
      ctx.fillRect(x, y - size, 1, size * 2 + 1);
    }

    // Each incoming heart enlarges the silhouette. On the last one the
    // whole heart opens out into a backdrop in the zone's colour.
    if (age < 0) {
      const charge = guests.reduce((sum, { beat }) => sum + ease((t - beat - .32) / .16), 0);
      const scale = Math.round(2 + charge * 1.4);
      ctx.globalAlpha = .36 + .16 * charge;
      pixelHeart(ctx, cx, cy, scale, pink, halo);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff';
      ctx.fillRect(cx - 4 * scale, cy - 3 * scale, 2 * scale, scale);
    } else {
      const span = .6 + .4 * ease(pop);
      const w = Math.round(span * 77), h = Math.round(span * 64);
      ctx.globalAlpha = .34 + .64 * (1 - pop) + .04 * Math.sin(age * 3);
      ctx.drawImage(glow.canvas, cx - w, cy - h, w * 2, h * 2);
      ctx.globalAlpha = 1;
    }

    for (const { x, y, beat, paint } of cast) {
      const a = t - beat;
      (a < 0 ? stone : lit)(ctx, x, y);
      if (a <= -.255) continue;
      const enter = unit(1 + a / .26), side = Math.sign(x - cx);
      const hop = Math.sin(Math.PI * enter) * 24 +
        Math.sin(Math.PI * unit((age - beat * .22) / .38)) * 19 +
        Math.max(0, Math.sin(a * 3.8)) ** 3 * 4;
      const squash = .24 * Math.sin(Math.PI * unit(a / .15));
      const u = x + side * (1 - enter) * 32;
      paint(ctx, friend, cam, u, y - hop, 21 * ease(enter), -side * .43, squash, a % 3.1 > 2.97);
      if (a >= 0 && a < .42) {
        const arc = a / .42;
        pixelHeart(ctx, x + (cx - x) * arc, y - 48 + (cy + 48 - y) * arc - 38 * Math.sin(Math.PI * arc), 2, '#fff');
      }
    }
    plinth(ctx, cx, 133);
    if (age < .005) return;

    // The burst includes this specific model's flight trail.
    for (let i = 0; i < 48 && age < 1.42; i++) {
      const a = i * 2.4;
      const r = ease(age / .76) * (76 + (i * 23 % 88));
      const x = Math.round(cx + r * Math.cos(a));
      const y = Math.round(cy + .53 * r * Math.sin(a) + 3 * Math.sin(a + 2 * t));
      if (y > 80 || x < 6 || x > 330 || y < 6) continue;
      ctx.globalAlpha = (1 - unit(age - .42)) * .8;
      ctx.fillStyle = i % 3 ? zone.tint : pink;
      ctx.fillRect(x, y, 2, 4);
      ctx.globalAlpha = 1;
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const reach = ease((age - .05 * i) / .5);
        const x = cx + side * (100 - i * 13) * reach;
        const y = cy - (13 + i * 19) * reach + 3 * Math.sin(age * 3 + i);
        stamp(ctx, signatures[id], x, y, 1.25 * reach, side > 0);
      }
    }
    const turn = (1 - ease(pop)) * 2.6 - .31 + .26 * Math.sin(age * 2.3);
    const size = 54 * ease(pop);
    oval(ctx, cx, 133, size * .6, size * .115, zone.tint);
    drawModel(ctx, models[id], cam, cx, 117 - Math.sin(pop * Math.PI) * 13 - 3 * Math.sin(age * 3),
      size, Math.round(turn * 32) / 32, 0, age % 3.8 > 3.68);
  }
  return { canvas: ctx.canvas, draw };
}

export function reunionPanel(id: number, fanfare: (friend?: number) => void, accept: (wear: boolean) => void,
  startSound?: () => void) {
  const zone = zones[id - zoneModelStart], { canvas, draw } = stage(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const label = h('div', { class: 'sk-world' }, zone.name);
  const title = h('h2', { id: 'sk-title', 'aria-live': 'polite' }, 'Friends reunited!');
  const controls = h('div', { class: 'sk-gift-choice' });
  const panel = h('div', { class: 'sk-panel sk-reunion' }, label, title, canvas,
    h('p', {}, 'All 4 story friends rescued'), controls);
  panel.style.setProperty('--tint', zone.tint);
  canvas.setAttribute('aria-hidden', 'true');
  return celebrate({
    panel, controls, canvas, draw, reveal, accept,
    unlock: still.matches ? undefined : startSound, startLabel: 'Meet your model',
    present() {
      label.textContent = zone.name + ' · New model';
      title.textContent = models[id].name;
      fanfare();
    },
    beat(t, previous) {
      // A delayed frame plays only the most recent arrival.
      for (let i = guests.length - 1; i >= 0; i--) {
        if (guests[i].beat > t) continue;
        if (guests[i].beat > previous) fanfare(i);
        break;
      }
    },
  });
}
