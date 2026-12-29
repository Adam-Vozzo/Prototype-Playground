import { building, millSails } from './scenery';
import { Camera, outline, random, surface } from './stack';
import { projectVolume } from './volume';
import { oval } from './sprites';
import { tally, zoneSize, type Book } from './progress';
import { zones } from './zones';

// Both the pause and result skyline share a cached landmark projection.
const postcards: HTMLCanvasElement[] = [];
export function buildingSprite(zone: number) {
  if (postcards[zone]) return postcards[zone];
  const ctx = surface(56, 56), camera = new Camera();
  camera.angle = .46;
  camera.tilt = .38;
  camera.lift = .925;
  camera.scale = 1.5;
  const parts = [building(zone)];
  if (!zone) parts.push(millSails(0));
  for (const part of parts) {
    const { ink, width, height, ox, oy } = projectVolume(part.bake(), camera, 0, 1);
    const image = ctx.createImageData(width, height);
    new Uint32Array(image.data.buffer).set(ink);
    const layer = surface(width, height);
    layer.putImageData(image, 0, 0);
    ctx.drawImage(layer.canvas, 28 - ox, 46 - oy);
  }
  const badge = surface(56, 56);
  outline(badge, ctx.canvas, '#000');
  return postcards[zone] = badge.canvas;
}

// A 12-tree orchard. A region's first clear plants it, gems grow its canopy
// and rescued keepers come to rest underneath. The atlas shows a detail.
export function panorama(zone: number, book: Book, orchard = false) {
  const { tint } = zones[zone];
  const ctx = surface(224, 42), rnd = random(zone * 317 + 19);
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  for (let i = 0; i < 69; i++) {
    const x = Math.floor(rnd() * 224), y = Math.floor(rnd() * 25);
    box(x, y, 1, 1, rnd() < .15 ? tint : '#fff');
    if (i % 21 === 0) { box(x - 1, y, 3, 1, '#fff'); box(x, y - 1, 1, 3, '#fff'); }
  }
  const moon = orchard ? 112 : 39 + (zone * 47 % 140);
  const light = orchard ? moon : moon + 10;
  oval(ctx, light, 17, 14, 14, '#fff');
  for (let i = 0; i < 6; i++) {
    const y = 8 + i * 4;
    box(light - 27 + Math.floor(rnd() * 30), y, 15, 1, '#000');
  }
  for (let row = 0; row < 2; row++) {
    for (let x = 0; x < 224; x += 2) {
      const y = Math.round(20 + row * 7 + 4 * Math.cos(x * .12 + row + zone) + 5 * Math.cos(x * .04 - zone) + rnd() * 2);
      box(x, y, 2, 40 - y, row ? '#222' : '#525252');
      if (rnd() < .27) box(x, y, 2, 1, row ? '#737373' : '#aaa');
      if (rnd() < .13) box(x, y + 2, 1, 3, '#000');
    }
  }
  if (!orchard) ctx.drawImage(buildingSprite(zone), moon - 18, 0, 36, 36);
  box(0, 34, 224, 8, '#000');
  box(0, 34, 224, 2, '#fff');
  for (let i = 0; i < 100; i++) box(Math.floor(rnd() * 224), 34 + Math.floor(rnd() * 8), 3, 1, '#454545');

  function tree(x: number, y: number, colour: string, size: number) {
    box(x - 1, y - size, 3, size + 1, '#000');
    box(x - 1, y - size, 1, size, '#fff');
    const canopy = y - size * 2;
    for (let i = 0; i <= size + 2; i++) {
      const r = Math.min(2 + i * 2, Math.round(size * .65), size + 4 - i);
      const top = canopy + i;
      box(x - r - 1, top, r * 2 + 3, 2, '#000');
      box(x - r, top, r * 2 + 1, 1, '#222');
      box(x - r, top, Math.max(1, r + 1 - Math.floor(i / 2)), 1, '#aaa');
      if (i === 0) box(x - r, top, r * 2 + 1, 1, '#fff');
      if (size >= 6 && (i === 3 || i === size - 1)) box(x + r - 2, top, 2, 2, colour);
    }
  }
  function keeper(x: number, y: number, hero = false) {
    box(x - 3, y - 5, 7, 7, '#000');
    box(x - 2, y - 4, 5, 5, hero ? '#fff' : '#ff75cc');
    for (const dx of [-1, 1]) box(x + dx, y - 3, 1, 2, '#000');
    if (!hero) {
      box(x, y - 6, 1, 2, '#ff75cc');
      box(x + 1, y - 7, 2, 1, '#ffb3da');
    }
    if (hero) {
      box(x, y - 6, 1, 2, tint);
      box(x - 2, y - 7, 2, 1, tint);
      box(x + 1, y - 8, 2, 2, tint);
    }
  }
  for (let i = 0; i < zones.length; i++) {
    const x = i * 18 + 12;
    const { gems, friends, clear, fruit } = tally(book, (orchard ? i : zone) * zoneSize, zoneSize);
    if (orchard) {
      if (clear) tree(x, 34, fruit ? '#ffda2c' : zones[i].tint, Math.min(11, 4 + Math.round(gems / 2)));
      else box(x - 1, 33, 3, 1, '#fff');
      if (friends) keeper(x + 4, 37);
      if (friends >= 3) keeper(x - 3, 38);
    } else if (Math.abs(x - moon) > 24) {
      tree(x, 34, tint, Math.floor(4 + rnd() * 7));
    }
  }
  if (!orchard) {
    const friends = tally(book, zone * zoneSize, zoneSize).friends;
    for (let i = 0; i < friends; i++) keeper(36 + i * 9, 37 + i % 3);
  }
  keeper(112, 39, true);
  ctx.canvas.className = 'sk-panorama';
  ctx.canvas.setAttribute('aria-hidden', 'true');
  return ctx.canvas;
}
