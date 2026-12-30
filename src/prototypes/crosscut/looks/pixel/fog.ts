import { centre, court, trees } from '../../court';
import type { Fight } from '../../fight';
import { margin, sky } from './terrain';

// Draw one soft sight disk and the shadows of nearby crowns. The mask is
// in world space and stays valid through a camera pan, zoom or resize.
export function createFog(texels: number) {
  const extent = court.size + 2 * margin;
  const mask = document.createElement('canvas');
  mask.width = mask.height = texels / 2;
  const ctx = mask.getContext('2d')!;
  ctx.scale(mask.width / extent, mask.height / extent);
  ctx.translate(margin, margin);
  let x = NaN, y = NaN, radius = 0;

  function update(game: Fight) {
    if (game.player.x === x && game.player.y === y && game.visionRadius === radius) return;
    x = game.player.x;
    y = game.player.y;
    radius = game.visionRadius;
    ctx.fillStyle = sky;
    ctx.fillRect(-margin, -margin, extent, extent);
    ctx.save();
    if (!game.hasHighSight(game.player)) {
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, court.high, 0, 2 * Math.PI);
      ctx.clip();
    }
    const sight = ctx.createRadialGradient(x, y, radius * 0.74, x, y, radius);
    // Six short steps leave the edge of sight in the same pixel language.
    for (let i = 0; i < 6; i++) {
      const alpha = Math.round((1 - i / 6) * 255).toString(16).padStart(2, '0');
      sight.addColorStop(i / 6, '#000000' + alpha);
      sight.addColorStop((i + 1) / 6, '#000000' + alpha);
    }
    sight.addColorStop(1, '#00000000');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = sight;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    ctx.restore();

    // Project each crown's two tangents to a chord beyond the sight disk.
    // Overlaps stay opaque. A tree hidden behind another casts no extra shade.
    for (const tree of trees) {
      const dx = tree.x - x, dy = tree.y - y, r = tree.radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= (radius + r) ** 2 || d2 <= r * r) continue;
      const tangent = Math.sqrt(d2 - r * r);
      const ux = (dx * tangent - dy * r) / d2, uy = (dy * tangent + dx * r) / d2;
      const vx = (dx * tangent + dy * r) / d2, vy = (dy * tangent - dx * r) / d2;
      const far = radius * Math.sqrt(d2) / tangent;
      ctx.beginPath();
      ctx.moveTo(x + tangent * ux, y + tangent * uy);
      ctx.lineTo(x + far * ux, y + far * uy);
      ctx.lineTo(x + far * vx, y + far * vy);
      ctx.lineTo(x + tangent * vx, y + tangent * vy);
      ctx.fill();
    }
  }

  return { mask, update };
}
