/** Paint and building habits of each floor. */
import type { FloorId } from '../core/types';
import type { Tile } from '../look/tiles';
import type { Skyline } from './field';

export interface Cover {
  tile: Tile;
  /** Two shades, alternating by slab. */
  a: number;
  b: number;
  uv: number;
}
export interface Kit {
  id: 'residential' | 'heating' | 'roofs';
  floors: Record<string, Cover>;
  /** Extra light on the worn way through a room, 0–0.4. */
  worn: number;
  steps: { tread: number; riser: number; nose: number; tile: Tile };
  roof: Cover;
  /** Low roofs far below: glowing on the heating floor. */
  deep?: { from: number; tile: Tile; color: number; glow: number };
  city: { colors: readonly number[]; tile: Tile; uv: number; lit: number; dark: number; window: 'pane' | 'slot'; ledge: number };
  /** Things on roofs, with how often. */
  roofBits: readonly (readonly [string, number])[];
  sky: Skyline;
  way: number;
  aside: number;
}

const HOME: Kit = {
  id: 'residential',
  floors: {
    floor: { tile: 'terrazzo', a: 0xa89c9e, b: 0xa0959a, uv: 0.5 },
    slab: { tile: 'slab', a: 0x9c9298, b: 0x948b94, uv: 0.5 },
    asphalt: { tile: 'asphalt', a: 0x8c848e, b: 0x877f8a, uv: 0.4 },
    lino: { tile: 'lino', a: 0xb09c90, b: 0x9c8c8c, uv: 0.5 },
    parquet: { tile: 'parquet', a: 0xb08c68, b: 0xa88460, uv: 0.5 },
    kitchen: { tile: 'tilefloor', a: 0xb8aa98, b: 0x9c98a4, uv: 0.5 },
    grass: { tile: 'grass', a: 0x88906c, b: 0x80886a, uv: 0.5 },
    play: { tile: 'tilefloor', a: 0xa87c70, b: 0xa07668, uv: 0.5 },
    steps: { tile: 'terrazzo', a: 0xb0a4a4, b: 0xb0a4a4, uv: 0.5 },
    bridge: { tile: 'slab', a: 0xa0969a, b: 0x988e94, uv: 0.5 },
    sill: { tile: 'terrazzo', a: 0xa89c9e, b: 0xa89c9e, uv: 0.5 },
    rug: { tile: 'terrazzo', a: 0x9c6c74, b: 0x94666e, uv: 0.5 },
  },
  worn: 0.13,
  steps: { tread: 0xb4a8a6, riser: 0x7c7078, nose: 0xd8c898, tile: 'terrazzo' },
  roof: { tile: 'roofing', a: 0x6c626c, b: 0x645a66, uv: 0.4 },
  city: { colors: [0xb8a898, 0x8c9cac, 0xa89490, 0x9ca4ac, 0xc0b09c], tile: 'panel', uv: 1 / 2.8, lit: 0.3, dark: 0x8c94a4, window: 'pane', ledge: 0.35 },
  roofBits: [['vent', 0.1], ['dish', 0.07], ['aerial', 0.1], ['pots', 0.12], ['skylight', 0.12], ['line4', 0.08], ['gardenroof', 0.12]],
  sky: { near: [3, 3, 2, 4], mid: [-1, -1, -2, 1, 1, 0], far: [1, 2, 2, 0, 3], margin: 17 },
  way: 0xffb868,
  aside: 0xb8d0e0,
};

const HEAT: Kit = {
  id: 'heating',
  floors: {
    floor: { tile: 'plate', a: 0x8e7e76, b: 0x867670, uv: 0.5 },
    brick: { tile: 'brick', a: 0x8c6c60, b: 0x84645a, uv: 0.5 },
    ash: { tile: 'gravel', a: 0x857a78, b: 0x7d7270, uv: 0.5 },
    concrete: { tile: 'concrete', a: 0x94867e, b: 0x8c7e78, uv: 0.35 },
    mess: { tile: 'tilefloor', a: 0xa08c78, b: 0x907c70, uv: 0.5 },
    steps: { tile: 'plate', a: 0x94847a, b: 0x94847a, uv: 0.5 },
    bridge: { tile: 'plate', a: 0x90807a, b: 0x887872, uv: 0.5 },
    sill: { tile: 'plate', a: 0x988878, b: 0x988878, uv: 0.5 },
    rug: { tile: 'tilefloor', a: 0x9c7060, b: 0x946858, uv: 0.5 },
  },
  worn: 0.1,
  steps: { tread: 0x9a8a80, riser: 0x4a3c3a, nose: 0xe0b030, tile: 'plate' },
  roof: { tile: 'corrugated', a: 0x745c54, b: 0x6a524c, uv: 0.4 },
  deep: { from: 7.5, tile: 'ember', color: 0xf0a060, glow: 0.85 },
  city: { colors: [0x7c5648, 0x6c4c44, 0x8a6250, 0x745a50, 0x604a48], tile: 'brick', uv: 0.36, lit: 0.22, dark: 0x4a3c3c, window: 'slot', ledge: 0.2 },
  roofBits: [['roofpipe', 0.2], ['roofglow', 0.13], ['stackpipe', 0.1], ['vent', 0.1], ['cowl', 0.06], ['coalheap', 0.04]],
  sky: { near: [3, 4, 3, 2], mid: [-2, -1, -1, 1, 1], far: [1, 2, 1, 2, 0], margin: 17 },
  way: 0xffb060,
  aside: 0xd8d0c0,
};

const TOP: Kit = {
  id: 'roofs',
  floors: {
    floor: { tile: 'roofing', a: 0x828498, b: 0x7a7c90, uv: 0.4 },
    snow: { tile: 'snow', a: 0x8e98ae, b: 0x8892aa, uv: 0.4 },
    gravel: { tile: 'gravel', a: 0x7e7e8e, b: 0x767688, uv: 0.5 },
    slab: { tile: 'slab', a: 0x868698, b: 0x7e7e92, uv: 0.5 },
    deck: { tile: 'plank', a: 0x8c7c70, b: 0x847468, uv: 0.5 },
    ice: { tile: 'ice', a: 0x7c8ca4, b: 0x76869e, uv: 0.4 },
    mess: { tile: 'tilefloor', a: 0x948a90, b: 0x847c88, uv: 0.5 },
    steps: { tile: 'plank', a: 0x94867a, b: 0x94867a, uv: 0.5 },
    bridge: { tile: 'plank', a: 0x968678, b: 0x8c7c70, uv: 0.5 },
    sill: { tile: 'slab', a: 0x8c8c9e, b: 0x8c8c9e, uv: 0.5 },
    rug: { tile: 'tilefloor', a: 0x90707c, b: 0x886a78, uv: 0.5 },
  },
  worn: 0.12,
  steps: { tread: 0x9c8c7e, riser: 0x4c4654, nose: 0xc0cce0, tile: 'plank' },
  roof: { tile: 'snow', a: 0x6c768e, b: 0x646e88, uv: 0.3 },
  city: { colors: [0x5c6078, 0x545870, 0x666880, 0x5a5468, 0x4e546c], tile: 'panel', uv: 1 / 2.8, lit: 0.3, dark: 0x5c6880, window: 'pane', ledge: 0.12 },
  roofBits: [['aerial', 0.2], ['cowl', 0.12], ['dish', 0.1], ['skylight', 0.12], ['drift', 0.2], ['chimney', 0.1], ['mastred', 0.05]],
  sky: { near: [3, 4, 4, 2], mid: [-2, -3, -1, -4, 0], far: [-3, -5, 1, -2, 3, -6], margin: 17 },
  way: 0xffb868,
  aside: 0xa8c0e8,
};

export const KITS: Record<FloorId, Kit> = { 0: { ...HOME, city: { ...HOME.city, lit: 0.62 } }, 1: HOME, 2: HEAT, 3: TOP };
