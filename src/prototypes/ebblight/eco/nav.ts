// STUB(foundation): replace this file
// Owner: ecosystem (assignment 10). Nodes, tile classes, distance fields, jump links, tide-step
// costs. The stub has no nodes. Node-safe.
import { COLS, ROWS, type Nav, type NavNode, type Water, type WorldGrid } from '../contracts';

export function createNav(world: WorldGrid, water: Water): Nav {
  void world; void water;
  const nodes: NavNode[] = [];
  const empty = new Int16Array(COLS * ROWS).fill(-1);
  return {
    nodes,
    field: () => empty,
    cost: () => Infinity,
    legal: () => true,
    nearest: () => -1,
    invalidate() {},
  };
}
