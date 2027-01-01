import type { Link } from '../layout/index.ts';

export type DriverPosition = { link:Link; s:number; x:number; speed:number };
type Station = Pick<DriverPosition,'link'|'s'>;

export const lane = 2.4;
export const side = (ids:number[], id:number) => ids[0]===id ? -1 : 1;

// Project an outgoing station onto the incoming deck, looking along traffic.
// Only adjacent links can meet within braking distance on this network.
export function offset(from:Link, to:Link) {
  if (from.next.length===2) return lane*side(from.next,to.id);
  if (to.prev.length===2) return -lane*side(to.prev,from.id);
  return 0;
}

export function distance(from:Station, to:Station) {
  if (from.link===to.link) return to.s-from.s;
  if (from.link.next.includes(to.link.id)) return from.link.length-from.s+to.s;
  if (from.link.prev.includes(to.link.id)) return to.s-from.s-to.link.length;
  return Infinity;
}

// Fast travel may put the player in the shared opening before the barrier.
// Clear the other stream here too, without emptying an overpass above it.
export function startGap(player:DriverPosition,spot:Station) {
  const {link,s}=player;
  if (s<60 && link.prev[0]===spot.link.prev[0]) return Math.abs(spot.s-s);
  if (link.length-s<60 && link.next[0]===spot.link.next[0])
    return Math.abs((spot.link.length-spot.s)-(link.length-s));
  return Math.abs(distance(player,spot));
}

// A crossing in plan is not a connection. Only use the other arm of the same
// junction up to the divider. The first metres are parallel, then both arms
// turn, so a fixed 4.8 m translation would misplace a car near the nose.
export function project(car:DriverPosition, player:DriverPosition) {
  const {link,s}=player;
  if (car.link===link) {
    const dz=car.s-s;
    return Math.abs(dz)<=96 ? {dz,x:car.x} : undefined;
  }
  let at:number;
  if (s<96 && link.prev.includes(car.link.id) && car.link.length-car.s+s<=96) at=0;
  else if (link.length-s<96 && link.next.includes(car.link.id) && link.length-s+car.s<=96) at=link.length;
  else if (s<60 && car.s<60 && link.prev[0]===car.link.prev[0]) at=car.s;
  else if (link.length-s<60 && car.link.length-car.s<60 && link.next[0]===car.link.next[0])
    at=link.length-(car.link.length-car.s);
  else return;

  return projectAt(car,player,at);
}

export function projectAt(car:DriverPosition,player:DriverPosition,at:number) {
  const f=player.link.frame(at);
  const delta=car.link.at(car.s,car.x).sub(f.p);
  return {dz:at-player.s+delta.dot(f.f),x:delta.dot(f.r)};
}
