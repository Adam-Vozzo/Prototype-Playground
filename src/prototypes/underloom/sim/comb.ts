import * as T from 'three';
import type { Game } from '../game/types';
import { pickup, prop } from './props';

const p = new T.Vector3(),
  q = new T.Vector3(),
  down = new T.Vector3(0, -1, 0);

/** The combed morning: the reed came down in the night, and new lint lies about wherever the sky could reach. */
export function comb(g: Game) {
  if (g.area.sheltered) return;
  const b = g.area.bounds,
    there = g.things.all.filter((e) => !e.gone && e.kind === 'lint').length;
  for (let i = 0, made = there; i < 60 && made < 18; i++) {
    p.set(b.min.x + Math.random() * (b.max.x - b.min.x), b.max.y + 2, b.min.z + Math.random() * (b.max.z - b.min.z));
    const h = g.solids.ray(p, down, b.max.y - b.min.y + 6);
    if (!h || h.normal.y < 0.8 || g.solids.zone('water', q.copy(h.point).setY(h.point.y + 0.1)) || h.point.y < g.area.floor) continue;
    const at = h.point.clone().setY(h.point.y + 0.4);
    if (made++ % 4 === 3) prop(g, 'lint', at);
    else pickup(g, 'lint', at, 1 + ((Math.random() * 3) | 0));
  }
}
