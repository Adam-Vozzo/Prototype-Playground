import { mouth } from '../spur.ts';
import { plaza, parkingOffset } from '../../parking-area/plan.ts';
import { shared as opening, centreLine } from '../layout/returns.ts';
import type { Link } from '../layout/index.ts';
import { fuelSite, placeSite, vergeWidth } from '../service-sites.ts';
import { enclosed, stand, workshop } from '../visit.ts';

/** The painted line between the two arms continues up to the nose of
 * the barrier. There is no kerb across a link boundary. */
function innerEdge(id: number, arms: number[]) {
  return arms.length === 2 ? (id === arms[0] ? 1 : -1) : 0;
}

/** A plan of the real pull-in, including the open ends of the workshop.
 * Keep the parking marks aligned to the local bend, even on the return. */
function forecourt(road: Link, s: number, indoors: boolean, park=false) {
  const boundary = new Path2D(), apron = new Path2D(), walls = new Path2D(), bay = new Path2D();
  // The edge and the dashed line on the old shoulder meet at the taper.
  const start = Math.max(0, s - 160), end = Math.min(road.length, s + 160);
  const n = Math.ceil((end - start) / 4);
  let drawing = false;
  for (let i = 0; i <= n; i++) {
    const at = start + i / n * (end - start), p = road.at(at, -road.half(at));
    if (i) apron.lineTo(p.x, p.z);
    else apron.moveTo(p.x, p.z);
    const wide = vergeWidth(road.id, at) > 1;
    if (wide && drawing) boundary.lineTo(p.x, p.z);
    else if (wide) boundary.moveTo(p.x, p.z);
    drawing = wide;
  }
  for (let i = n; i >= 0; i--) {
    const at = start + i / n * (end - start);
    const p = road.at(at, -road.half(at) - vergeWidth(road.id, at));
    apron.lineTo(p.x, p.z);
  }
  apron.closePath();

  function rail(line: Path2D, side: number, length: number) {
    for (let i = -4; i <= 4; i++) {
      const p = road.at(s + length * i / 8, side);
      if (i === -4) line.moveTo(p.x, p.z);
      else line.lineTo(p.x, p.z);
    }
  }
  if (indoors) {
    rail(walls, workshop.front, 2 * workshop.end);
    rail(walls, workshop.back, 2 * workshop.end);
  } else if (park) {
    rail(walls, plaza.kerb, 2 * plaza.deckEnd);
    for (const k of [-1, 1]) for(let i=1; i<=plaza.count+1; i++){
      const at=s+k*(parkingOffset(i)-plaza.step/2);
      const l=road.at(at,plaza.row-plaza.stall/2),r=road.at(at,plaza.row+plaza.stall/2);
      bay.moveTo(l.x,l.z);bay.lineTo(r.x,r.z);
    }
  } else rail(walls, stand.edge, 28);

  const side = indoors ? workshop.centre : stand.centre;
  for (const edge of [-1, 1]) {
    // Two open brackets leave space for the destination dot in the middle.
    for (const sign of [-1, 1]) {
      const a = road.at(s + edge * 6, side + sign * 2);
      const b = road.at(s + edge * 10, side + sign * 2);
      const c = road.at(s + edge * 10, side);
      bay.moveTo(a.x, a.z);
      bay.lineTo(b.x, b.z);
      bay.lineTo(c.x, c.z);
    }
  }
  return { apron, boundary, walls, bay, indoors };
}

export function deckPlan(road: Link, links: readonly Link[]) {
  const { id, length } = road;
  const start = innerEdge(id, links[road.prev[0]].next);
  const end = innerEdge(id, links[road.next[0]].prev);
  const pavement = new Path2D(), edges = new Path2D(), divider = new Path2D();
  const bridge = new Path2D(), tunnel = new Path2D();
  const n = Math.ceil(length / 5);
  for (const side of [1, -1]) {
    let previous: Path2D | undefined, onBridge = false, dividing = false;
    for (let i = 0; i <= n; i++) {
      const s = length * (side === 1 ? i : n - i) / n;
      const half = road.half(s), extra = side < 0 ? vergeWidth(id, s) : 0;
      const cross = side === 1 && opening(id, s);
      const p = road.at(s, cross ? centreLine : side * (half + extra));
      if (i || side === -1) pavement.lineTo(p.x, p.z);
      else pavement.moveTo(p.x, p.z);

      const shared = (s < 57 && side === start) || (length - s < 57 && side === end);
      const path = shared || cross || (side === -1 && mouth(id,s)) ? divider : road.tunnel(s) ? tunnel : edges;
      if (previous === path) path.lineTo(p.x, p.z);
      else {
        previous?.lineTo(p.x, p.z);
        path.moveTo(p.x, p.z);
      }
      previous = path;
      if (road.bridge(s)) {
        if (onBridge) bridge.lineTo(p.x, p.z);
        else bridge.moveTo(p.x, p.z);
        onBridge = true;
      } else onBridge = false;
      if (side > 0 && half > 4.5) {
        const mid = road.at(s);
        if (dividing) divider.lineTo(mid.x, mid.z);
        else divider.moveTo(mid.x, mid.z);
        dividing = true;
      } else dividing = false;
    }
  }
  pavement.closePath();
  const place = placeSite(id), pump = fuelSite(id);
  const courts = [];
  if (place) courts.push(forecourt(road, place.s, enclosed(place),place.kind==='rest'));
  if (pump) courts.push(forecourt(road, pump.s, false));
  return { pavement, edges, divider, bridge, tunnel, courts };
}
