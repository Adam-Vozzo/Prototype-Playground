import { counterRoad } from './paired.ts';
import type * as T from 'three';
import type { Frame } from '../../route.ts';
import { alignment, type Junction } from './alignment.ts';
import { roads } from './survey.ts';

/** One directed carriageway. All road distances are clamped local metres. */
export type Link = {
  id: number;
  name: string;
  district: string;
  code: string;
  length: number;
  /** Adjacent link IDs in left-to-right order looking along traffic. */
  next: number[];
  prev: number[];
  frame(s: number): Frame;
  at(s: number, x?: number, h?: number, target?: T.Vector3): T.Vector3;
  tangent(s: number, target?: T.Vector3): T.Vector3;
  half(s: number): number;
  tunnel(s: number): boolean;
  enclosure(s: number): number;
  bridge(s: number): boolean;
};

export const startLink: number = 0;

function atJunction(node: Junction, end: 'from' | 'to') {
  return roads.map((_, i) => i)
    .filter(i => roads[i][end][0] === node)
    .sort((a, b) => roads[a][end][1] - roads[b][end][1]);
}

export const links: Link[] = roads.map((road, id) => {
  const { from, to, name, code, district, bridge, tunnel } = road;
  const geometry = alignment(from, to, road.via, road.hills);
  return {
    id, name, code, district, ...geometry,
    prev: atJunction(from[0], 'to'),
    next: atJunction(to[0], 'from'),
    tunnel: s => !!tunnel && s >= tunnel[0] && s < tunnel[1],
    enclosure(s) {
      if (!tunnel) return 0;
      const d = Math.min(s - tunnel[0], tunnel[1] - s);
      const t = Math.max(0, Math.min(1, (d + 5) / 20));
      return t * t * (3 - 2 * t);
    },
    bridge: s => !!bridge && s >= bridge[0] && s < bridge[1],
  };
});

// Keep the first edition's road IDs stable for existing saves and timers.
const spans=links.map(link=>counterRoad(link,links.length));
export const opposite=spans.map(s=>s.road);
export const allLinks=[...links,...opposite];
export const reverseId=(id:number)=>id<links.length?id+links.length:id-links.length;
export const backStation=(link:Link,s:number)=>link.id<links.length
  ?spans[link.id].backwards(s):spans[link.id-links.length].forwards(s);
