import { islands } from '../city/shore.ts';
import { clamp, streetScale, type Route, type Survey, type Track, type View } from './survey.ts';

type Ink = CanvasRenderingContext2D;
const dark = '#050b15';
export const mint = '#92f8d4';
export const yellow = '#ffd166';

/** Street arrows belong to the deck, below the next flyover and its
 * railings. Stagger opposing runs so their heads never form a cross. */
function traffic(c: Ink, view: View, track: Track, route?: Route) {
  const { road, reachable } = track;
  const { scale } = view;
  const count = Math.max(1, Math.round(road.length * scale / 98));
  for (let i = 0; i < count; i++) {
    const s = road.length * (i + (reachable ? .5 : .24)) / count;
    const lane = route?.lane(road.id, s);
    const p = road.at(s, lane);
    if (Math.abs(p.x - view.x) * scale > view.width / 2 + 10 ||
        Math.abs(p.z - view.z) * scale > view.height / 2 + 10) continue;
    const guided = lane !== undefined;
    const f = lane && route
      ? road.at(s + 2, route.lane(road.id, s + 2) ?? lane).sub(road.at(s - 2, route.lane(road.id, s - 2) ?? lane))
      : road.tangent(s);
    const half = clamp(road.half(s) * scale * .82, 2.2, 5);
    const length = half + 3;
    c.save();
    c.translate(p.x, p.z);
    c.rotate(Math.atan2(f.z, f.x));
    c.scale(1 / scale, 1 / scale);
    c.beginPath();
    c.moveTo(length, 0);
    c.lineTo(-.7, -half);
    c.lineTo(.1, -half * .27);
    c.lineTo(-length, -half * .27);
    c.lineTo(-length, half * .27);
    c.lineTo(.1, half * .27);
    c.lineTo(-.7, half);
    c.closePath();
    c.strokeStyle = guided ? mint : '#112234';
    c.lineWidth = guided ? 1 : 1.7;
    c.stroke();
    c.fillStyle = guided ? '#123f36' : reachable ? '#f3f8ff' : '#a0bcce';
    c.fill();
    c.restore();
  }
}

/** Draw the very same banks, slips and breakwaters as the 3D city. The
 * small ink blocks inside them are deliberately schematic at this scale. */
export function coastline() {
  const banks = new Path2D(), blocks = new Path2D(), hatch = new Path2D();
  let seed = 143;
  const roll = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const [zone, outline] of islands) {
    const xs = outline.map(p => p[0]), zs = outline.map(p => p[1]);
    banks.moveTo(...outline[0]);
    for (const p of outline) banks.lineTo(...p);
    banks.closePath();
    if (zone === 'flats' || zone === 'cape') continue;
    const unit = zone === 'dock' || zone === 'terminal' ? 174 : 108;
    for (let x = Math.min(...xs); x < Math.max(...xs); x += unit) {
      for (let z = Math.min(...zs); z < Math.max(...zs); z += unit * .74) {
        if (roll() < .2) continue;
        blocks.rect(x + 12, z + 12, unit * (.4 + .45 * roll()), unit * (.27 + .33 * roll()));
      }
    }
  }
  for (let x = -15000; x < 15000; x += 120) {
    hatch.moveTo(x - 6500, 6500);
    hatch.lineTo(x + 6500, -6500);
  }
  return { banks, blocks, hatch };
}

/** Work in plan metres. Pen widths, arrows and lettering stay legible
 * independently of zoom, pixel density and window aspect. */
export function print(c: Ink, view: View, land: ReturnType<typeof coastline>, map: Survey,
                      seen: readonly boolean[], route: Route | undefined) {
  const { x, z, scale, width, height } = view;
  const spanX = width / (2 * scale), spanZ = height / (2 * scale);
  const widthPx = clamp(2.3 + Math.sqrt(scale) * 8, 3, 9);
  const roadWidth = Math.max(9.6, widthPx / scale);
  const stroke = (path: Path2D, color: string, weight: number) => {
    c.lineWidth = weight;
    c.strokeStyle = color;
    c.stroke(path);
  };

  const sea = c.createRadialGradient(width * .52, height * .47, 0, width * .52, height * .47, Math.max(width, height) * .72);
  sea.addColorStop(0, '#0c1c2d');
  sea.addColorStop(.7, '#080f1b');
  sea.addColorStop(1, '#060b14');
  c.fillStyle = sea;
  c.fillRect(0, 0, width, height);
  c.save();
  c.translate(width / 2, height / 2);
  c.scale(scale, scale);
  c.translate(-x, -z);
  const { banks, blocks, hatch } = land;
  c.lineJoin = 'round';
  stroke(banks, '#112b3a66', 110);
  stroke(banks, '#16364b77', 50);
  c.fillStyle = '#152737';
  c.fill(banks);
  c.save();
  c.clip(banks);
  c.fillStyle = '#21384a99';
  c.fill(blocks);
  stroke(hatch, '#7e99bd0f', .8 / scale);
  c.restore();
  stroke(banks, '#365161bb', .85 / scale);
  const grid = scale < .044 ? 2000 : scale < .16 ? 1000 : scale < .37 ? 500 : scale < .8 ? 200 : 100;
  const startX = Math.floor((x - spanX) / grid) * grid, startZ = Math.floor((z - spanZ) / grid) * grid;
  const mesh = new Path2D(), ticks = new Path2D(), tick = 2.5 / scale;
  for (let j = startZ; j < z + spanZ; j += grid) {
    mesh.moveTo(x - spanX, j);
    mesh.lineTo(x + spanX, j);
  }
  for (let i = startX; i < x + spanX; i += grid) {
    mesh.moveTo(i, z - spanZ);
    mesh.lineTo(i, z + spanZ);
    for (let j = startZ; j < z + spanZ; j += grid) {
      ticks.moveTo(i - tick, j); ticks.lineTo(i + tick, j);
      ticks.moveTo(i, j - tick); ticks.lineTo(i, j + tick);
    }
  }
  stroke(mesh, '#799fc017', .7 / scale);
  stroke(ticks, '#8cb3d243', .8 / scale);

  const px = 1 / scale;
  if (streetScale(view)) {
    const casing = clamp(3 * scale, 2.2, 4.6) * px;
    for (const track of map.visible(view)) {
      const { reachable, road: { id } } = track;
      const { pavement, edges, divider, bridge, tunnel, courts } = map.deck(id);
      const rim = seen[id] ? '#fff7e7' : reachable ? '#b2ccda' : '#809db3';
      c.lineCap = 'butt';
      stroke(edges, dark, casing);
      stroke(tunnel, dark, casing);
      c.setLineDash([1.5 * px, 6 * px]);
      stroke(bridge, rim, casing + .6 * px);
      c.setLineDash([]);
      c.fillStyle = reachable ? '#37576d' : '#243c51';
      c.fill(pavement);
      for (const { apron, boundary, bay, walls, indoors } of courts) {
        c.fillStyle = reachable ? '#1d6473' : '#2c475d';
        c.fill(apron);
        c.setLineDash([3.4, 3.8]);
        stroke(boundary, reachable ? '#90d4df' : '#7596a7', .9 * px);
        c.setLineDash([]);
        stroke(walls, dark, 2.8 * px);
        stroke(walls, reachable ? indoors ? yellow : '#79e7ff' : '#98b4be', 1.25 * px);
        stroke(bay, reachable ? '#f1ffff' : '#93adbc', 1.05 * px);
      }
      stroke(edges, rim, clamp(scale, .85, 1.45) * px);
      c.setLineDash([4.2 * px, 4.4 * px]);
      stroke(tunnel, rim, 1.35 * px);
      // Until a lane is four pixels wide, the divider and arrows would
      // sit on top of one another. Let the direction be the first cue.
      if (scale * 4.8 >= 4) {
        c.setLineDash([5, 8]);
        stroke(divider, reachable ? '#d0dfe9' : '#849fb5', clamp(scale * .7, .6, 1.1) * px);
      }
      c.setLineDash([]);
      const part = route?.pieces.get(id);
      if (part) {
        c.lineCap = 'round';
        stroke(part, '#42ffc133', 7.2);
        stroke(part, '#114039', 3.4 + 1.8 * px);
        stroke(part, mint, Math.max(3.4, 2.7 * px));
      }
      traffic(c, view, track, route);
    }
    c.restore();
    return;
  }

  const lanes = (line: Path2D, bridges: Path2D, tunnels: Path2D, used?: Path2D) => {
    c.lineCap = 'round';
    stroke(line, dark, roadWidth + 3.6 * px);
    stroke(line, '#99aec0', roadWidth);
    if (used) stroke(used, '#fff7e7', roadWidth);
    stroke(line, '#24394b', Math.max(1, roadWidth * .31));
    c.lineCap = 'butt';
    c.setLineDash([1.5 * px, 5 * px]);
    stroke(bridges, '#abbdcc', roadWidth + 3 * px);
    c.setLineDash([]);
    stroke(bridges, '#334759', roadWidth * .34);
    c.setLineDash([3.2 * px, 5 * px]);
    stroke(tunnels, '#132333', roadWidth + px);
    c.setLineDash([]);
    c.lineCap = 'round';
  };
  const guidance = (line: Path2D) => {
    stroke(line, '#52f9c120', roadWidth + px * 12);
    stroke(line, '#60ffce42', roadWidth + px * 6);
    stroke(line, '#164a43', roadWidth + px * 3);
    stroke(line, mint, roadWidth + px * 1.5);
  };

  lanes(map.roads, map.bridges, map.tunnels, map.driven);
  if (route) guidance(route.line);

  // Re-ink just the upper span at each grade-separated crossing. Without
  // this mask the player could mistake the crossing for an available turn.
  for (const p of map.overpasses) {
    if (Math.abs(x - p.x) > spanX + roadWidth * 5 || Math.abs(z - p.z) > spanZ + roadWidth * 5) continue;
    c.save();
    c.beginPath();
    c.arc(p.x, p.z, roadWidth * 2.3, 0, Math.PI * 2);
    c.clip();
    const { line, bridge, tunnel } = map.tracks[p.upper];
    lanes(line, bridge, tunnel, seen[p.upper] ? line : undefined);
    const part = route?.pieces.get(p.upper);
    if (part) guidance(part);
    c.restore();
  }
  c.restore();
}
