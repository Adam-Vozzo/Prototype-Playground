import * as T from 'three';
import type { V3 } from '../game/types';
import { sheet } from './paint';

let map: T.Texture | null = null;
/** STAND-IN soft halo round a light. Add it to mason.group. `level` 0..1 can change at run time. */
export function glow(at: V3, color: number, size: number, level = 1): T.Sprite {
  map ??= sheet(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const s = new T.Sprite(new T.SpriteMaterial({ map, color, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.6 * level, transparent: true }));
  s.scale.setScalar(size);
  s.position.copy(at);
  return s;
}
