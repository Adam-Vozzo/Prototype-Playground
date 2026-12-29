import type { Course, Point } from './course';
import { cell, terrace, voxel, type Terrain } from './terrain';
import { type Camera, random, surface } from './stack';
import { animated, breeze, millSails, tree, waypost, type Scenery } from './scenery';
import { architecture, district } from './district';
import { currents, drift, outlets } from './ambient';
import { zones, type Zone } from './zones';
import { intersects, projectVolume, Volume } from './volume';
import { distance, type Valley } from './valley';
import { oval } from './sprites';
import { blossom, flowering } from './sky';

export type Prop = {
  p: Point;
  model: Scenery;
  yaw: number;
  shadow: number;
  solid: boolean;
  mill?: boolean;
};
type Hidden = (x: number, y: number, height: number) => boolean;

function details() {
  const stone = new Volume(), post = new Volume(), thorns = new Volume();
  stone.box(-2, -1, -1, 1, 1, 1, 0x555555);
  stone.box(-1, 2, -1, 0, 2, 0, 0xbbbbbb);
  stone.box(2, -1, 0, 2, 0, 1, 0x555555);
  post.box(0, -2, 0, 0, 3, 0, 0x454545);
  post.box(-1, 3, -1, 1, 4, 1, 0x888888);
  post.dot(0, 5, 0, 0xffffff);
  const tuft = (flower: boolean) => animated((v, bend) => {
    v.box(-1, -1, 0, 1, 1, 0, 0);
    v.dot(-1, 1, 0, 0x555555);
    v.dot(1, 2, 0, 0x555555);
    v.box(0, 1, 0, 0, 2, 0, 0x454545);
    v.dot(bend, 2, 0, 0x454545);
    v.box(bend, 3, 0, bend + (flower ? 1 : 0), 3, 0, flower ? 0xffffff : 0x454545);
  }, breeze);
  for (const [x, z, h] of [[-3, -1, 3], [0, 1, 5], [3, -1, 3]]) {
    for (let y = 0; y <= h; y++) thorns.disc(x, y, z, (h - y) * .41, y === h ? 0xffffff : 0xff3649);
  }
  return { post, stone, grass: tuft(false), bloom: tuft(true), thorns };
}

// The entire footprint must fit on dry columns, including the corners
// after rotation. Embed its plinth into the slope up to its modelled depth.
function foundation(land: Terrain, p: Point, radius: number, depth: number) {
  if (land.waterDistance(p.x, p.z) < radius) return;
  let low = p.y, high = p.y;
  const r = radius + cell * Math.SQRT1_2;
  for (let z = Math.ceil((p.z - r) / cell) * cell; z <= p.z + r; z += cell) {
    for (let x = Math.ceil((p.x - r) / cell) * cell; x <= p.x + r; x += cell) {
      if ((x - p.x) ** 2 + (z - p.z) ** 2 > r * r) continue;
      if (land.waterDistance(x, z) < .13) return;
      const h = land.height(x, z);
      low = Math.min(low, h);
      high = Math.max(high, h);
      if (high - low > depth) return;
    }
  }
  return { ...p, y: high };
}

export function settlement(course: Course, land: Terrain, valley: Valley) {
  const zone = Math.floor(course.world / 4);
  const { stops, cache } = course;
  const anchors = [...stops, cache];
  const [a, b] = stops;
  const forward = -Math.PI / 2 - Math.atan2(b.z - a.z, b.x - a.x);
  const bearing = forward + Math.PI / 4;
  const props: Prop[] = [], water: Point[] = [];
  const rand = random(course.name.split('').reduce((v, c) => (v * 37 + c.charCodeAt(0)) | 0, 19));
  const at = (x: number, z: number) => ({ x, y: land.height(x, z), z });
  const clear = (p: Point, r: number) => props.every(q => distance(q.p, p) > r + q.shadow);
  const plant = (p: Point, model: Volume, shadow: number, solid = false, mill = false, yaw = forward) =>
    props.push({ p, model, shadow, solid, mill, yaw });
  const { post, stone, grass, bloom, thorns } = details();
  const trees = [0, 1, 2].map(i => tree(zone, i));

  for (const p of land.crossings) {
    for (const sign of [-1, 1]) for (const side of [-1, 1]) {
      const q = at(p.x + 2.24 * sign * p.dx + .83 * side * p.dz, p.z + 2.24 * sign * p.dz - .83 * side * p.dx);
      plant(q, post, .24, true);
    }
  }
  for (const p of stops) if (p.kind === 'thorn') plant(p, thorns, .72);

  // Reserve the direct line of each jump as well as the painted, curving road.
  // Loose shots can still hit a trunk, a branch or the side of a house.
  const links: [Point, Point][] = [];
  for (const path of course.trails) for (let j = 1; j < path.length; j++)
    links.push([stops[path[j - 1]], stops[path[j]]]);
  for (const p of stops) if (!p.kind && distance(cache, p) < 10.5) links.push([p, cache]);
  const inLane = (p: Point, r: number) => links.some(([a, b]) => {
    const x = b.x - a.x, z = b.z - a.z;
    const t = Math.min(1, Math.max(0, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
    return (a.x + t * x - p.x) ** 2 + (a.z + t * z - p.z) ** 2 < r * r;
  });
  const crowded = (p: Point, wide: number, rise: number) => {
    for (const angle of [bearing, forward + .12]) {
      const c = Math.cos(angle), s = Math.sin(angle);
      for (const q of anchors) {
        const dx = p.x - q.x, dz = p.z - q.z, depth = dx * s + dz * c;
        const y = angle === bearing ? depth * .54 - (p.y - q.y) * .84 : depth * .69 - (p.y - q.y) * .72;
        if (depth > 0 && y > -.4 && y < rise && Math.abs(dx * c - dz * s) < wide) return true;
      }
    }
    return false;
  };
  const plot = (a: Point, radius: number, preference: number, base = 0, clearance = radius + .94) => {
    let best: Point | undefined, score = -Infinity;
    const tall = zone >= 4 && radius > 1.4;
    for (let i = 0; i < 32; i++) for (const d of [3.15, 3.8, 4.4, 5.45, 6.25]) {
      const angle = preference + Math.PI * i / 16;
      const p = at(a.x + Math.cos(angle) * d, a.z + Math.sin(angle) * d);
      const bank = land.waterDistance(p.x, p.z), road = valley.pathEdge(p.x, p.z);
      if (bank < .54 * radius || road < .61 * radius || !clear(p, radius + .4) ||
          anchors.some(other => distance(p, other) < 2.8) || inLane(p, clearance)) continue;
      const overlap = tall ? crowded(p, 1.95, 7.1) : crowded(p, radius + 1.15, radius * 3.4);
      if (tall && overlap) continue;
      const value = Math.min(bank, radius + .5) + Math.min(road, radius + .3)
        + 3.6 * Math.cos(angle - preference) - (overlap ? 6 : 0) - (radius > 1.4 ? Math.abs(d - 4.55) * .93 : 0);
      if (value <= score) continue;
      const site = base ? foundation(land, p, base, 2 * voxel) : p;
      if (site) { best = site; score = value; }
    }
    return best;
  };
  const first = course.name === 'First Flight', home = course.name === 'Home at Last';
  const part = district(course);
  const approach = terrace(course);
  const side = approach === 'right' ? .34 : [Math.PI + .69, Math.PI + 1.44, .12, Math.PI + .19][part];
  const footing = zone === 11 ? [1.13, 1.41, 1.41, 1.41][part] : 1.68;
  // The whole canopy has to clear the steep final approach, even above
  // water where the last fan carries the sprout high over the rim.
  const landmark = (p: Point) => home
    ? plot(p, 1.55, -1.1 - bearing, 1.13, 4.25)
    : plot(p, 1.55, side - bearing, footing);
  let main = first ? foundation(land, at(-4.4, -.6), 1.52, 2 * voxel)
    : landmark(home ? stops.at(-1)! : approach === 'far' ? stops[1] : stops[0]);
  // A deep inlet can leave no room at the tee. Try the next clearing.
  for (let i = 1; !main && i < stops.length; i++) if (!stops[i].kind) main = landmark(stops[i]);
  // A tight switchback may only have a full plinth beside a launcher.
  // The same clearance checks reserve its approach and exit.
  for (const stop of stops) {
    if (main) break;
    if (stop.kind && stop.kind !== 'thorn') main = landmark(stop);
  }
  const town = architecture(course);
  if (main) plant(main, town.main, 1.37, true, town.mill, forward + .16);
  const near = approach === 'pair' && plot(stops[1], 1.34, .69 - bearing, 1.41);
  let house = first ? foundation(land, at(4.625, -11.375), 1.41, 2 * voxel)
    : near || plot(home ? stops[0] : stops.at(-1)!, 1.34, -.96 - bearing, 1.41);
  // On a looping course the flag may be right beside the start, on
  // the same headland as the landmark. Try the return path in reverse.
  for (let i = stops.length - 2; !house && i >= 0; i--) {
    if (!stops[i].kind) house = plot(stops[i], 1.34, -.96 - bearing, 1.41);
  }
  if (house) plant(house, town.house, 1.24, true, false, forward + (town.house.pose ? .16 : Math.PI / 2));

  // Repeat the local craft beyond the opening landmark. Sit each accent
  // beside a bend and reject it if it would cover the next objective.
  if (zone >= 4) {
    const marker = waypost(zone);
    const path = course.trails[0];
    for (let i = 1; i < path.length - 1; i += zone >= 8 ? 2 : 3) {
      const anchor = stops[path[i]];
      const p = plot(anchor, .93, -1.2 - bearing + i * 2.4, .78, 2.35);
      if (!p || crowded(p, 1.85, 3.75) || !clear(p, 1.6)) continue;
      plant(p, marker, .82, true, false, forward + .16);
    }
  }

  const grow = (p: Point, size: number) => {
    if (!clear(p, .76) || land.waterDistance(p.x, p.z) < .51 || valley.pathEdge(p.x, p.z) < .65 ||
        anchors.some(q => distance(p, q) < 2.28) || inLane(p, size * .4 + 1.28) ||
        crowded(p, size * .38 + .73, size * 1.49)) return;
    if (zone === 1 && main && distance(p, main) < 3.65) return;
    const model = trees[Math.floor(rand() * 3)];
    const base = zone === 8 ? .65 : [0, 3, 4, 7, 9, 11].includes(zone) ? .32 : .75;
    const site = foundation(land, p, base, 2 * voxel);
    if (site) plant(site, model, size * .34, true);
  };
  if (first) {
    for (const [x, z, size] of [[-5.92, 1.7, 1.7], [-6.36, -.21, 1.52], [-2.16, -9.73, 2.1],
      [-2.8, -8, 1.48], [2.59, -13.2, 1.52], [9.89, .62, 2.1], [4.6, 2.16, 1.77], [-2.63, 2.34, 1.48]]) grow(at(x, z), size);
  }
  if (!first && main && !home) {
    for (const [dx, dz, size] of [[-1.4, 1.88, 2.13], [-.25, 2.48, 1.62], [1.33, -2.35, 1.72]]) {
      grow(at(main.x + Math.cos(forward) * dx + Math.sin(forward) * dz,
        main.z + Math.cos(forward) * dz - Math.sin(forward) * dx), size);
    }
  }
  const xs = anchors.map(p => p.x), zs = anchors.map(p => p.z);
  const xEnd = Math.max(...xs) + 12, zEnd = Math.max(...zs) + 12;
  const xStart = Math.min(...xs) - 12, zStart = Math.min(...zs) - 12;
  for (let i = first ? 2 : 1; i < stops.length; i += 2) {
    const a = stops[i];
    if (a.kind === 'thorn') continue;
    const p = plot(a, .83, (i * 2.4 + rand()) % 6.28);
    if (!p) continue;
    grow(p, 2.08 + rand() * .52);
    for (let j = 0; j < 3; j++) grow(at(p.x + Math.cos(i + j * 2.1) * 1.6, p.z + Math.sin(i + j * 2.1) * 1.6), 1.42 + rand() * .55);
  }
  for (let z = zStart; z < zEnd; z += 1.55) for (let x = xStart; x < xEnd; x += 1.55) {
    const p = at(x + rand() * 1.4, z + rand() * 1.4);
    const bank = land.waterDistance(p.x, p.z);
    if (bank < -.3) {
      if (bank > -6 && rand() < .24) water.push(p);
      continue;
    }
    if (bank < .58 || valley.pathEdge(p.x, p.z) < .27 || rand() > .35 ||
        !clear(p, .43) || anchors.some(q => distance(p, q) < 1.78)) continue;
    const type = rand();
    const site = foundation(land, p, type < .24 ? .45 : .24, voxel);
    if (site) plant(site, type < .24 ? stone : type < .4 ? bloom : grass, type < .24 ? .32 : .13);
  }

  return landscape(land, props, water, home ? main : undefined, zones[zone].hazard);
}

export function landscape(land: Terrain, props: Prop[], water: Point[] = [], mother?: Point, hazard: Zone['hazard'] = 'water') {
  const sources = outlets(props);
  const sails = new Map<number, Volume>();
  function blades(frame: number) {
    if (!sails.has(frame)) sails.set(frame, millSails(frame));
    return sails.get(frame)!;
  }
  const solids = props.filter(q => q.solid).map(({ p, model, yaw }) => {
    const field = model.bake();
    return { p, field, c: Math.cos(yaw), s: Math.sin(yaw), reach: field.w * voxel * .71 + .5 };
  });
  // A jump can pass beneath an awning, but it should never end there.
  // Check the whole column above a landing with extra takeoff clearance.
  const occupied = (x: number, y: number, z: number, radius: number, height: number) => {
    for (const { p, field, c, s, reach } of solids) {
      const a = x - p.x, b = z - p.z;
      if (Math.abs(a) > reach || Math.abs(b) > reach || y > p.y + voxel * field.top) continue;
      if (intersects(field, (c * a - s * b) / voxel, (y - p.y) / voxel, (s * a + c * b) / voxel, radius / voxel, height / voxel)) return true;
    }
    return false;
  };
  const blocked = (x: number, y: number, z: number) => occupied(x, y, z, .34, .82);
  land.blocked = blocked;
  land.unsafeRest = (x, y, z) => occupied(x, y, z, .42, Infinity);

  let layer: CanvasRenderingContext2D, image: ImageData;
  let angle = NaN, scale = NaN, tilt = NaN;
  let bloomStart: number | undefined;
  const projections = new Map<Volume, Map<number, ReturnType<typeof projectVolume>>>();
  function draw(ctx: CanvasRenderingContext2D, cam: Camera, feet: Point, t: number, hidden: Hidden, depth: Float32Array, won = false, reduced = false) {
    if (mother && won) bloomStart ??= t;
    else bloomStart = undefined;
    const age = bloomStart === undefined ? 0 : t - bloomStart;
    const { width, height } = ctx.canvas, u = cam.scale;
    if (!layer || layer.canvas.width !== width || layer.canvas.height !== height) {
      layer = surface(width, height);
      image = layer.createImageData(width, height);
    }
    if (cam.angle !== angle || u !== scale || cam.tilt !== tilt) {
      angle = cam.angle; scale = u; tilt = cam.tilt;
      projections.clear();
    }
    const player = cam.point(feet);
    const pixels = new Uint32Array(image.data.buffer);
    pixels.fill(0);
    currents(ctx, cam, water, hazard, t, hidden);

    function render(prop: Prop, model: Volume, x: number, y: number) {
      const { p, yaw } = prop;
      let cache = projections.get(model);
      if (!cache) projections.set(model, cache = new Map());
      let view = cache.get(yaw);
      if (!view) cache.set(yaw, view = projectVolume(model.bake(), cam, yaw, voxel));
      const left = Math.round(x) - view.ox, top = Math.round(y) - view.oy;
      const end = Math.min(height, top + view.height), right = Math.min(width, left + view.width);
      const fade = prop.solid && y > player.y && Math.abs(x - player.x) < view.ox + u &&
        top < player.y && y < player.y + view.height;
      for (let row = Math.max(top, 0); row < end; row++) {
        let i = (row - top) * view.width + Math.max(0, -left);
        for (let col = Math.max(left, 0); col < right; col++, i++) {
          let colour = view.ink[i];
          if (!colour) continue;
          const k = row * width + col, h = p.y + view.depth[i];
          if (h < depth[k] || hidden(col, row, h)) continue;
          depth[k] = h;
          if (age && p === mother) colour = flowering(colour, view.depth[i], age);
          pixels[k] = fade && (col - player.x) ** 2 + (row - player.y + .55 * u) ** 2 < u * u * 1.96
            ? (colour & 0xffffff) | 0x44000000 : colour;
        }
      }
    }
    for (const prop of props) {
      const { x, y } = cam.point(prop.p), s = prop.shadow * u;
      // Tall spires and overhanging branches can enter the frame long
      // before their footings. Cull by the model, not its contact shadow.
      const field = prop.model.bake();
      const rim = (prop.mill ? 16 : field.w * Math.SQRT1_2) * voxel * u;
      if (x < -rim || x > width + rim || y < -rim * cam.tilt + field.bottom * voxel * u * cam.lift ||
          y > height + rim * cam.tilt + field.top * voxel * u * cam.lift) continue;
      if (s > 3 && !hidden(x, y, prop.p.y + .28)) oval(ctx, x + .17 * s, y, s, s * cam.tilt * .7, '#000');
      const pose = prop.model.pose?.(t + Math.abs(prop.p.x * .21 + prop.p.z * .13));
      render(prop, pose ?? prop.model, x, y);
      if (prop.mill) render(prop, blades(Math.floor(t * 8) % 16), x, y);
    }
    layer.putImageData(image, 0, 0);
    ctx.drawImage(layer.canvas, 0, 0);
    if (!reduced) drift(ctx, cam, sources, t, hidden, depth);
    if (age && mother) blossom(ctx, cam, mother, age);
  }
  return { draw, blocked, props };
}
