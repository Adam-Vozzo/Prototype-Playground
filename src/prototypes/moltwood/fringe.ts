import { shoreProp } from './strand.ts';
import { canopy } from './forest.ts';
import { paint, sheet } from './ink.ts';
import type { Atlas, Sheet } from './ink.ts';
import { habitat, HEIGHT, random, WIDTH } from './world.ts';
import type { Game } from './game.ts';

type Edge = 'north' | 'east' | 'south' | 'west';
const span = 135, overlap = 24;
const dark = ['#162e3b', '#152c41', '#573044', '#292549'];
const hue = ['#345f45','#2b5b54','#924547','#67474d'];
const ends: Edge[] = ['north','south','west','east'];

/** A dense canopy beyond the boundary buys camera room for the full height of a guardian.
 * Each strip is baked on first sight. The world and its collision extents stay unchanged. */
export class Fringe {
  strips = new Map<Edge, Sheet>();
  draw(c: CanvasRenderingContext2D, g: Game, atlas: Atlas, x: number, y: number, w: number, h: number) {
    if (x >= overlap && y >= overlap && x + w <= WIDTH - overlap && y + h <= HEIGHT - overlap) return;
    for (const side of ends) {
      if ((side === 'north' && y >= overlap) || (side === 'south' && y + h <= HEIGHT - overlap) ||
          (side === 'west' && x >= overlap) || (side === 'east' && x + w <= WIDTH - overlap)) continue;
      const image = this.strips.get(side) ?? this.bake(g, atlas, side);
      const xx = side === 'east' ? WIDTH - overlap : -span;
      const yy = side === 'south' ? HEIGHT - overlap : -span;
      c.drawImage(image, xx, yy);
    }
  }
  bake(g: Game, atlas: Atlas, side: Edge) {
    const across = side === 'north' || side === 'south';
    const far = side === 'east' || side === 'south';
    const rand = random(g.seed + ends.indexOf(side) * 1234);
    const length = (across ? WIDTH : HEIGHT) + span * 2;
    const out = sheet(across ? length : span + overlap, across ? span + overlap : length);
    const c = out.getContext('2d')!;
    const zone = (d: number) => habitat(g.land, across ? d - span : far ? WIDTH - 1 : 0,
      across ? far ? HEIGHT - 1 : 0 : d - span);
    for (let i = 0; i < length; i += 6) {
      c.fillStyle = g.winter ? '#334973' : hue[zone(i)];
      if (across) c.fillRect(i, 0, 6, span + overlap);
      else c.fillRect(0, i, span + overlap, 6);
    }
    for (let y = 0; y < out.height + 70; y += 23) {
      for (let x = -17; x < out.width + 34; x += 26) {
        const biome = zone(across ? x : y);
        const variant = Math.floor(rand() * 5);
        const type = biome === 3 ? 'fungus' : 'tree';
        const art = atlas.get('prop' + type + biome + variant+'/0', () => g.tide&&!g.winter ?
          shoreProp({x,y,biome,type,variant},0) : canopy(type, biome, variant, g.winter));
        paint(c, art, x + rand() * 22, y + rand() * 17, rand() < .5 ? 1 : -1, 7);
      }
    }
    const ramp = c.createLinearGradient(across ? 0 : far ? 0 : span, across && !far ? span : 0,
      !across && far ? span : 0, across && far ? span : 0);
    const tint = g.winter ? '#262950' : dark[zone(length / 2)];
    ramp.addColorStop(0, tint + '65');
    ramp.addColorStop(.5, tint + 'ba');
    ramp.addColorStop(1, tint + 'ea');
    c.fillStyle = ramp; c.fillRect(0,0,out.width,out.height);
    // Blend a ragged fringe over the playable edge. Never expose a straight canvas seam.
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#fff';
    for (let i = 0; i < length; i += 3) {
      const depth = 10 + Math.round(6 * Math.sin(i * .13) + 5 * rand());
      for (let j = 0; j < overlap; j++) {
        const edge = far ? overlap - j - 1 : span + j;
        c.globalAlpha = Math.min(1, Math.max(0, (j - depth + 6) / 10));
        if (across) c.fillRect(i, edge, 3, 1);
        else c.fillRect(edge, i, 1, 3);
      }
    }
    this.strips.set(side, out);
    return out;
  }
}
