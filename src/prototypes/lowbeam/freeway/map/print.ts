import { islands } from '../city/shore.ts';
import { clamp, type Route, type Survey, type View } from './survey.ts';

type Ink = CanvasRenderingContext2D;
const dark = '#050b15';
export const mint = '#92f8d4';
export const yellow = '#ffd166';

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
  const detail = scale >= .93;
  function roadbed(id: number) {
    const { pavement, divider } = map.deck(id);
    stroke(pavement, dark, 4 * px);
    c.fillStyle = '#345064'; c.fill(pavement);
    stroke(pavement, seen[id] ? '#fff7e7' : '#a8bfcd', 1.3 * px);
    c.setLineDash([6, 9]);
    stroke(divider, '#d4e4ea', 1.1 * px);
    c.setLineDash([]);
  }
  const lanes = (line: Path2D, used?: Path2D) => {
    stroke(line, dark, roadWidth + 3.6 * px);
    stroke(line, '#99aec0', roadWidth);
    if (used) stroke(used, '#fff7e7', roadWidth);
    stroke(line, '#24394b', Math.max(1, roadWidth * .31));
  };
  const guidance = (line: Path2D) => {
    if (detail) {
      stroke(line, '#36ffc22b', 8.6);
      stroke(line, mint, 4.2);
      return;
    }
    stroke(line, '#52f9c120', roadWidth + px * 12);
    stroke(line, '#60ffce42', roadWidth + px * 6);
    stroke(line, '#164a43', roadWidth + px * 3);
    stroke(line, mint, roadWidth + px * 1.5);
  };

  c.lineCap = 'round';
  if (detail) {
    for (const { road, extent } of map.tracks) {
      if (extent.east < x - spanX - 16 || extent.west > x + spanX + 16 ||
          extent.south < z - spanZ - 16 || extent.north > z + spanZ + 16) continue;
      roadbed(road.id);
    }
  } else lanes(map.roads, map.driven);
  c.lineCap = 'butt';
  c.setLineDash([1.5 * px, 5 * px]);
  stroke(map.bridges, '#abbdcc', roadWidth + 3 * px);
  c.setLineDash([]);
  if (!detail) stroke(map.bridges, '#334759', roadWidth * .34);
  c.setLineDash([3.2 * px, 5 * px]);
  stroke(map.tunnels, '#132333', roadWidth + px);
  c.setLineDash([]);
  c.lineCap = 'round';
  if (route) guidance(route.line);

  // Re-ink just the upper span at each grade-separated crossing. Without
  // this mask the player could mistake the crossing for an available turn.
  for (const p of map.crossings) {
    if (Math.abs(x - p.x) > spanX + roadWidth * 5 || Math.abs(z - p.z) > spanZ + roadWidth * 5) continue;
    c.save();
    c.beginPath();
    c.arc(p.x, p.z, roadWidth * 2.3, 0, Math.PI * 2);
    c.clip();
    const line = map.tracks[p.upper].line;
    if (detail) roadbed(p.upper);
    else lanes(line, seen[p.upper] ? line : undefined);
    const part = route?.pieces.get(p.upper);
    if (part) guidance(part);
    c.restore();
  }
  c.restore();
}
