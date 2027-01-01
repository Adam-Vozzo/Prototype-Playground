import type { Link } from '../layout/index.ts';
import { carriagewaySpacing } from '../layout/paired.ts';
import type { Navigation, Place } from '../navigation.ts';
import { vergeWidth } from '../service-sites.ts';
import { mint, yellow } from './print.ts';
import { clamp, project, streetScale, type Point, type Route, type Survey, type View } from './survey.ts';

type Ink = CanvasRenderingContext2D;
type Screen = { x: number; y: number };
export type Box = Screen & { w: number; h: number };
type Driver = Point & { angle: number };
export type Marker = { place: Place; anchor: Point; button: HTMLButtonElement };

// Label anchors in the open spaces between these particular carriageways.
// A name belongs to its district even where several roads share the same ink.
const districts: [string, string, number, number][] = [
  ['Cape Zinc', '亜鉛岬', 540, -3950], ['West Terminal', '西埠頭', -4600, -2540],
  ['Salt Market', '塩市場', -3920, 2440], ['Glass Mile', '硝子街', 1180, -740],
  ['Dry Docks', '乾船渠', 3990, -1240], ['Tide Flats', '干潟', -3200, 3790],
  ['Longwater', '長浜', 1650, 3840], ['Lantern Strait', '灯籠海峡', 6550, -1140],
  ['Foundry Row', '鋳物町', -2590, -760], ['Breakwater', '防波堤', 7170, 3520],
  ['High Channel', '高水道', -2260, 25], ['Freight Basin', '貨物港', 6070, 930],
  ['Beacon Hill', '灯台丘', 2750, -3030], ['North Quay', '北埠頭', -270, 1000],
];

const gothic = '"Yu Gothic",Meiryo,"Noto Sans CJK JP",sans-serif';
function hasGothic(c: Ink) {
  c.font = '700 32px ' + gothic;
  const a = c.measureText('川'), b = c.measureText('港');
  return a.actualBoundingBoxLeft !== b.actualBoundingBoxLeft ||
    a.actualBoundingBoxAscent !== b.actualBoundingBoxAscent || a.actualBoundingBoxRight !== b.actualBoundingBoxRight;
}

const dark = '#060c16';
const compass = [[1,0],[-1,0],[0,-1],[0,1],[.707,-.707],[-.707,-.707],[.707,.707],[-.707,.707]];
const inside = (a: Box, b: Box) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

function dart(c: Ink, at: Screen, angle: number, size: number) {
  c.save();
  c.translate(at.x, at.y);
  c.rotate(angle);
  c.scale(size, size);
  c.beginPath();
  c.arc(0, 0, 19, 0, Math.PI * 2);
  c.fillStyle = '#0a101bd9';
  c.fill();
  c.strokeStyle = '#ffd1669e';
  c.lineWidth = 1.5;
  c.stroke();
  c.beginPath();
  c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 7); c.lineTo(-11, 12); c.closePath();
  c.fillStyle = yellow;
  c.fill();
  c.strokeStyle = dark;
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}

// Keel-shaped enamel plates repeat the freeway gantries' coloured top edge.
const caps: Record<string, string> = {
  W: '#ffc556', E: '#64dfff', Q: '#bef1cf', X: '#cca4ff', S: '#ff9974', N: '#8ee4bb', J: '#ff8fba',
};
function highwayShield(c: Ink, code: string, x: number, y: number) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.beginPath();
  c.moveTo(-13, -9); c.lineTo(13, -9); c.lineTo(13, 4);
  c.lineTo(9, 8); c.lineTo(0, 10); c.lineTo(-9, 8); c.lineTo(-13, 4);
  c.closePath();
  c.fillStyle = '#142c3a'; c.fill();
  c.strokeStyle = '#d0e1eb'; c.lineWidth = 1; c.stroke();
  c.fillStyle = caps[code[0]] ?? '#e9f3ff';
  c.fillRect(-13.5, -9.5, 27, 3);
  c.fillStyle = '#f1f8ff';
  c.font = '700 12px Lowbeam, sans-serif';
  c.fillText(code, 0, 2);
  c.restore();
}

/** Spatial mask for road labels and pins. No readbacks from the GPU.
 * A single point is enough at overview scale. At detail scale each node
 * also fills the intermediate cells up to its neighbour. */
function occupancy(view: View, map: Survey, route?: Route) {
  const detail = streetScale(view);
  const step = 5, stride = Math.ceil(view.width / step);
  const mask = new Uint8Array(stride * Math.ceil(view.height / step));
  const mark = (x: number, y: number, value: number) => {
    if (x >= 0 && x < view.width && y >= 0 && y < view.height)
      mask[Math.floor(y / step) * stride + Math.floor(x / step)] |= value;
  };
  const divisions = Math.max(1, Math.ceil(view.scale * 18 / step));
  for (const { points, road } of map.visible(view)) {
    const value = route?.pieces.has(road.id) ? 3 : 1;
    let prev = project(points[0], view);
    for (const p of points) {
      const { x, y } = project(p, view);
      if (detail && x > -40 && x < view.width + 40 && y > -40 && y < view.height + 40) {
        const apron = vergeWidth(road.id, p.s);
        if (apron > 1) {
          const edge = project(road.at(p.s, -road.half(p.s) - apron * .6), view);
          mark(edge.x, edge.y, value);
        }
      }
      mark(x, y, value);
      for (let i = 1; i < divisions; i++) mark(x + (prev.x - x) * i / divisions, y + (prev.y - y) * i / divisions, value);
      prev = { x, y };
    }
    if (road.next.length > 1) mark(prev.x, prev.y, 4);
    if (road.prev.length > 1) {
      const start = project(points[0], view);
      mark(start.x, start.y, 4);
    }
  }
  for (const p of detail ? map.crossings : map.overpasses) {
    const { x, y } = project(p, view);
    mark(x, y, 4);
  }
  const margin = detail ? Math.ceil(view.scale * 5) : 0;
  return (b: Box, bits = 7) => {
    const l = Math.max(0, Math.floor((b.x - b.w / 2 - margin) / step));
    const r = Math.min(stride - 1, Math.floor((b.x + b.w / 2 + margin) / step));
    const top = Math.max(0, Math.floor((b.y - b.h / 2 - margin) / step));
    const bottom = Math.floor((b.y + b.h / 2 + margin) / step);
    for (let j = top; j <= bottom; j++) for (let i = l; i <= r; i++) {
      if (mask[j * stride + i] & bits) return true;
    }
    return false;
  };
}

function arrows(c: Ink, road: Link, view: View, route: Route | undefined, boxes: Box[]) {
  const { scale } = view, length = road.length;
  const count = Math.max(1, Math.floor(length * scale / 112));
  for (let i = 0; i < count; i++) {
    const s = length * (i + .5) / count;
    const at = project(road.at(s), view);
    if (at.x < 0 || at.x > view.width || at.y < 0 || at.y > view.height) continue;
    const here = route?.lane(road.id, s) !== undefined;
    if ((!here && length * scale < 50) || boxes.some(b => inside({ ...at, w: 13, h: 13 }, b))) continue;
    const f = road.tangent(s);
    const a = clamp(Math.sqrt(scale) * 1.7 + .54, .77, 1.55);
    c.save();
    c.translate(at.x, at.y);
    c.rotate(Math.atan2(f.z, f.x));
    c.scale(a, a);
    c.beginPath();
    c.moveTo(-3.5, -3.7); c.lineTo(1, 0); c.lineTo(-3.5, 3.7);
    c.strokeStyle = here ? '#124439' : '#07121e';
    c.lineWidth = 2.4;
    c.lineJoin = 'round';
    c.stroke();
    c.restore();
  }
}

/** Set priorities in device-independent pixels. A marker displaced to save
 * a crowded junction gets a leader back to its exact measured milepost. */
export function annotate(c: Ink, view: View, map: Survey, nav: Navigation, route: Route | undefined,
                         markers: Marker[], driver: Driver, reserved: Box[], hover?: Place) {
  const { width, height, scale } = view;
  const detail = streetScale(view);
  const small = width < 525 || height < 430;
  const car = project(driver, view), diameter = small ? 32 : 40;
  const selected = route?.trip.place;
  const boxes: Box[] = [...reserved, { ...car, w: diameter + 6, h: diameter + 6 }];
  const fits = (b: Box) => b.x >= b.w / 2 && b.x <= width - b.w / 2 && b.y >= b.h / 2 && b.y <= height - b.h / 2;
  const free = (b: Box) => fits(b) && !boxes.some(q => inside(b, q));
  const occupied = occupancy(view, map, route);
  // Reserve the destination name before ordinary pins fill the junction.
  // Paint it after their leaders and dots. A hover never moves another pin.
  const captions: (Box & { title: string; colour: string })[] = [];
  let hovered: Screen | undefined;
  const letter = '700 ' + (small ? '12' : '14') + 'px Lowbeam, sans-serif';
  function caption(place: Place, at: Screen, colour: string) {
    const title = place.name.toUpperCase();
    c.font = letter;
    const w = Math.ceil(c.measureText(title).width + 19), h = small ? 23 : 26;
    for (const bits of detail ? [7, 6] : [7, 6, 0]) for (const [dx, dy] of compass) {
      // A name can tuck along the edge of a phone, above or below the
      // button. At street scale never cover the traced parking approach.
      const x = Math.round(clamp(at.x + Math.sign(dx) * (w / 2 + 26), w / 2 + 4, width - w / 2 - 4));
      const y = Math.round(clamp(at.y + Math.sign(dy) * (h / 2 + 26), h / 2 + 4, height - h / 2 - 4));
      const box = { x, y, w: w + 5, h: h + 4 };
      if (!free(box) || occupied(box, bits)) continue;
      boxes.push(box);
      captions.push({ x, y, w, h, title, colour });
      return;
    }
  }
  // Trips are sorted by driving distance. Keep the nearest pump legible
  // without giving all the stations precedence over meets or rest stops.
  const pump = markers.find(m => m.place.kind === 'fuel')?.place;
  const priority = (p: Place) => p.id === selected?.id ? 0 : p.id === nav.target?.id ? 1 : p === pump ? 2 : 3;
  const ordered = [...markers].sort((a, b) => priority(a.place) - priority(b.place));
  for (const { place, anchor, button } of ordered) {
    const p = project(anchor, view);
    const primary = priority(place) < 2;
    let at: Screen | undefined, best = Infinity;
    // Never hide the route out from underneath the car. Prefer an open
    // verge to a pin sitting over a fork, especially on a phone.
    if (p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height) {
      const d = primary ? 46 : 44;
      const f = detail && nav.links[place.link].tangent(place.s);
      // On the enlarged chart lead the sign out to the driver's left.
      // Keep the door, stop box and opposing carriageway unobstructed.
      const offsets = f ? [[f.z, -f.x], ...compass] : compass;
      for (const r of detail ? [34, 46, 65, 82] : [0, 26, 34, 46, 65, 82]) {
        if (r >= best || (!primary && r > (small ? 35 : 50))) break;
        for (const [dx, dy] of offsets) {
          const box = { x: p.x + dx * r, y: p.y + dy * r, w: d, h: d };
          if (!free(box)) continue;
          const body = detail ? box : { ...box, w: small ? 28 : 35, h: small ? 28 : 35 };
          const score = r + (occupied(body, 4) ? 60 : 0) + (occupied(body, 2) ? 44 : 0)
            + (r && occupied(body) ? detail ? 70 : 19 : 0);
          if (score < best) { at = box; best = score; }
          if (!r) break;
        }
      }
      if (!at) {
        c.beginPath(); c.arc(p.x, p.y, 3.3, 0, 2 * Math.PI);
        c.fillStyle = '#e2ebf3'; c.strokeStyle = dark; c.lineWidth = 1.5; c.fill(); c.stroke();
      }
    }
    button.hidden = !at;
    if (!at) continue;
    boxes.push({ ...at, w: 44, h: 44 });
    if (place.id === selected?.id) caption(place, at, mint);
    else if (place.id === hover?.id) hovered = at;
    button.style.transform = 'translate(' + Math.round(at.x) + 'px,' + Math.round(at.y) + 'px)';
    if (at.x !== p.x || at.y !== p.y) {
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(at.x, at.y);
      c.lineWidth = 3; c.strokeStyle = dark; c.stroke();
      c.strokeStyle = primary ? mint : '#c2cedd'; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.arc(p.x, p.y, primary ? 4 : 3, 0, 2 * Math.PI);
      c.fillStyle = primary ? mint : '#e2ebf3'; c.fill();
      c.lineWidth = 1.5; c.strokeStyle = dark; c.stroke();
    }
  }

  if (hover && hovered) caption(hover, hovered, '#fff8eb');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = letter;
  for (const { x, y, w, h, title, colour } of captions) {
    c.fillStyle = colour;
    c.beginPath();
    c.moveTo(x - w / 2, y - h / 2);
    c.lineTo(x + w / 2, y - h / 2);
    c.lineTo(x + w / 2, y + h / 2 - 6);
    c.lineTo(x + w / 2 - 6, y + h / 2);
    c.lineTo(x - w / 2, y + h / 2);
    c.closePath();
    c.fill();
    c.fillStyle = '#071827'; c.fillText(title, x, y + 1);
  }

  const bilingual = scale > .05 && hasGothic(c);
  const size = clamp(10 + scale * 40, 11, 18);
  const font = '700 ' + size + 'px Lowbeam, sans-serif';
  for (const [name, local, x, z] of districts) {
    const anchor = project({ x, z }, view);
    if (anchor.x < -32 || anchor.x > width + 32 || anchor.y < -32 || anchor.y > height + 32) continue;
    const words = name.toUpperCase();
    c.font = font;
    const layouts = [[words], words.split(' ')].map(lines => ({
      lines, w: Math.max(...lines.map(l => c.measureText(l).width)) + 13, h: size * lines.length + 10,
    }));
    search: for (const r of [0, 16, 30, 44]) {
      if (r > scale * 900) break;
      for (const [dx, dy] of compass) {
        const p = { x: anchor.x + dx * r, y: anchor.y + dy * r };
        for (const { lines, w, h } of layouts) {
          const box = { ...p, w, h };
          if (!free(box) || occupied(box)) continue;
          const twin = { ...box, y: box.y - size * .58, h: h + size * 1.16 };
          const localName = bilingual && lines.length === 1 && free(twin) && !occupied(twin);
          boxes.push(localName ? twin : box);
          c.strokeStyle = '#0a1320'; c.lineWidth = 3.5; c.fillStyle = '#bacbd8';
          lines.forEach((line, i) => {
            const y = p.y + (i - (lines.length - 1) * .5) * size * 1.08;
            c.strokeText(line, p.x, y);
            c.fillText(line, p.x, y);
          });
          if (localName) {
            c.font = '700 ' + Math.round(size * .91) + 'px ' + gothic;
            c.fillStyle = '#8faabd';
            c.strokeText(local, p.x, p.y - size * 1.16);
            c.fillText(local, p.x, p.y - size * 1.16);
          }
          break search;
        }
        if (!r) break;
      }
    }
  }

  const shields = new Map<string, Screen[]>();
  const tracks = map.visible(view).filter(t => t.reachable);
  if (scale > .034) for (const { road, points } of tracks) {
    // Use positions on the visible span. The centre of a long causeway can
    // be several screens away when a driver is inspecting a single fork.
    let start = 0, end = road.length;
    if (scale > .115) {
      const visible = points.filter(p => Math.abs(p.x - view.x) * scale < width * .5 &&
        Math.abs(p.z - view.z) * scale < height * .5);
      if (!visible.length) continue;
      start = visible[0].s;
      end = visible[visible.length - 1].s;
    }
    if (scale * (end - start) < 67) continue;
    const label = scale > .115 && (end - start) * scale > 162;
    // Basin Wall and Quay Line both carry Q1. Distinguish their names
    // at the fork without repeating a shield for the opposite direction.
    const key = detail && label ? road.code + ' ' + road.name : road.code;
    const list = shields.get(key) ?? [];
    c.font = '700 13px Lowbeam, sans-serif';
    const w = 38 + (label ? c.measureText(road.name).width + 8 : 0);
    // Put the left branch's name to its left and the right one's to
    // its right. The list of arms is already in driving order.
    const arms = start < road.length - end ? nav.links[road.prev[0]].next : nav.links[road.next[0]].prev;
    const outside = arms[1] === road.id ? 1 : -1;
    shield: for (const side of detail ? [outside, -outside] : [0]) for (const t of [.36, .65, .21, .79, .5]) {
      const s = start + t * (end - start);
      const at = project(road.at(s), view);
      if (side) {
        const { r } = road.frame(s);
        const outer = side < 0 ? vergeWidth(road.id, s) : carriagewaySpacing;
        const margin = 12 + (road.half(s) + outer) * scale
          + Math.abs(r.x) * w / 2 + Math.abs(r.z) * 14.5;
        at.x += side * r.x * margin;
        at.y += side * r.z * margin;
      }
      const box = { ...at, w, h: 29 };
      if (!free(box) || occupied(box, detail ? 7 : route?.pieces.has(road.id) ? 4 : 6)) continue;
      if (list.some(p => Math.hypot(p.x - at.x, p.y - at.y) < (detail ? 320 : 230))) continue;
      boxes.push(box);
      list.push(at);
      shields.set(key, list);
      if (label) {
        c.fillStyle = '#0a1220f2'; c.fillRect(at.x - w / 2, at.y - 11, w, 23);
        c.fillStyle = '#d7e6fa'; c.fillText(road.name, at.x + 17, at.y + 1);
      }
      highwayShield(c, road.code, at.x + (38 - w) / 2, at.y);
      break shield;
    }
  }
  if (!detail) {
    for (const p of map.overpasses) boxes.push({ ...project(p, view), w: 11, h: 11 });
    for (const { road } of tracks) arrows(c, road, view, route, boxes);
  }
  dart(c, car, driver.angle, small ? .84 : 1);
}
