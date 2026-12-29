import type { Point } from './course';
import type { Prop } from './setting';
import { voxel } from './terrain';
import { hiddenAt, type Camera } from './stack';
import type { Zone } from './zones';

type Hidden = (x: number, y: number, height: number) => boolean;
const cycles = {
  smoke: { count: 4, duration: 3.5 },
  honey: { count: 1, duration: 4.2 },
  petal: { count: 2, duration: 5 },
  spark: { count: 5, duration: 1.9 },
};

// These outlets belong to particular voxels. Transform them with the same
// yaw as the model, once per placement, including the cottage in the Orchard.
export function outlets(props: Prop[]) {
  return props.flatMap(({ model, p, yaw }) => {
    if (!model.vents) return [];
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return model.vents.map(([x, y, z, kind]) => ({
      x: p.x + voxel * (x * c + z * s), y: p.y + y * voxel,
      z: p.z + voxel * (z * c - x * s), kind,
    }));
  });
}

// Bounded cycles instead of a particle pool. Draw behind play objects and
// clip against scenery without writing to the trajectory's depth buffer.
export function drift(ctx: CanvasRenderingContext2D, cam: Camera, sources: ReturnType<typeof outlets>,
  time: number, hidden: Hidden, depth: Float32Array) {
  const { width, height } = ctx.canvas, u = cam.scale;
  const alpha = ctx.globalAlpha;
  for (const p of sources) {
    const smoke = p.kind === 'smoke', honey = p.kind === 'honey', petal = p.kind === 'petal';
    const { count, duration } = cycles[p.kind];
    const start = time / duration + Math.abs(p.x * .37 + p.z * .13);
    for (let i = 0; i < count; i++) {
      const t = (start + i / count) % 1;
      if (honey && t < .68) continue;
      const phase = 6 * t + i * 4;
      const rise = smoke ? t * 1.94 : honey ? -.1 - 32 * Math.max(0, t - .78) ** 2 :
        petal ? -t * 2.6 : t * 2.03;
      const spread = smoke ? t * (.86 + Math.sin(phase) * .24) : honey ? 0 : Math.sin(phase) * .49;
      const point = cam.point({ x: p.x + spread, y: p.y + rise, z: p.z + (honey ? 0 : .16 * Math.cos(phase)) });
      const size = Math.max(1, Math.round(u * voxel * (smoke ? .5 + t * .88 : honey ? .88 : .59)));
      const x = Math.round(point.x - size / 2), y = Math.round(point.y - size / 2);
      if (x < -size * 2 || x > width + size || y < -size * 2 || y > height + size) continue;
      ctx.globalAlpha = alpha * Math.min(smoke ? .52 : 1, (1 - t) * (smoke ? .98 : 6), t * 8);
      if (!smoke) ctx.fillStyle = honey ? '#ffda22' : petal ? '#ff88c0' : i % 2 ? '#ff5525' : '#ffcd46';
      // Scan the short rows so a puff can emerge from behind the chimney rim.
      for (let j = smoke ? -size : 0; j < (smoke ? 2 * size : size); j++) {
        const row = y + j, h = p.y + rise + (.5 * size - j) / (u * cam.lift);
        if (row < 0 || row >= height) continue;
        let pad = petal && j === 0 ? size : 0;
        if (smoke) {
          pad = j < -.42 * size || j > 1.48 * size ? size >> 1 : size;
          ctx.fillStyle = j < 0 ? '#ccc' : j < size ? '#999' : '#777';
        }
        const end = Math.min(width, x + size + pad);
        let left = -1;
        for (let col = Math.max(0, x - pad); col <= end; col++) {
          if (col < end && !hidden(col, row, h) && !hiddenAt(depth, width, col, row, h)) {
            if (left < 0) left = col;
          } else if (left >= 0) {
            ctx.fillRect(left, row, col - left, 1);
            left = -1;
          }
        }
      }
    }
  }
  ctx.globalAlpha = alpha;
}

export function currents(ctx: CanvasRenderingContext2D, cam: Camera, water: Point[],
  hazard: Zone['hazard'], time: number, hidden: Hidden) {
  const { width, height } = ctx.canvas, u = cam.scale;
  const mist = hazard === 'mist', pool = hazard === 'lava' || hazard === 'tar';
  for (const p of water) {
    const { x, y } = cam.point(p);
    if (x < 0 || x > width || y < 0 || y > height || hidden(x, y, p.y + .14)) continue;
    const age = (time / (mist ? 7 : pool ? 4.2 : 5.3) + Math.abs(p.x * .27 + p.z * .34)) % 1;
    if (age > .55) continue;
    const f = age / .55;
    const w = Math.max(2, Math.round(u * (mist ? .52 : pool ? .12 + .23 * f : .21 + .46 * f)));
    const h = Math.max(1, Math.round(u * .06));
    const cx = Math.round(x + (mist ? u * (f - .5) * .73 : 0)), cy = Math.round(y);
    const span = mist ? h : Math.max(1, Math.round(w * cam.tilt * .34));
    if (hidden(cx - w / 2, cy, p.y + .14) || hidden(cx + w / 2, cy, p.y + .14) ||
        hidden(cx, cy + span, p.y + .14) || hidden(cx, cy - span, p.y + .14)) continue;
    ctx.fillStyle = f < .05 || f > .83 ? '#1e1e1e' : f < .25 ? '#606060' : f < .56 ? '#494949' : '#343434';
    if (!mist && span > h) {
      // Broken arcs expand away from the centre and fade back to black.
      ctx.fillRect(cx - (w >> 2), cy - span, w >> 1, h);
      ctx.fillRect(cx - (w >> 1), cy - span + h, w >> 2, h);
      ctx.fillRect(cx + (w >> 2), cy - span + h, w >> 2, h);
    } else ctx.fillRect(cx - (w >> 1), cy - span, w, h);
    ctx.fillRect(cx - (w >> 2) + (mist ? h * 2 : 0), cy + span, Math.ceil(w * .59), h);
  }
}
