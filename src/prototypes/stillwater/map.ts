import { wave } from './effects';
import type { Game } from './game';
export function landmarks(c: CanvasRenderingContext2D, g: Game, t: number) {
  for (const s of g.sites) {
    if (Math.abs(s.x - g.bot.x) > 430 || Math.abs(s.y - g.bot.y) > g.h / 2 + 130) continue;
    if (s.kind === 'garden' || g.claimed.has(s.id)) continue;
    const r = s.r,
      relay = s.kind === 'relay';
    wave(c, s.x, s.y, r + 9 + 2 * Math.sin(t * 3), relay ? '#ffdb79' : '#99ffec', t * 0.52, 0.84);
  }
}
export function beacon(c: CanvasRenderingContext2D, g: Game) {
  const s = g.destination;
  if (!s || g.wave === 3) return;
  const x = s.x - g.bot.x,
    y = s.y - g.bot.y;
  const scale = Math.max(Math.abs(x) / 212, Math.abs(y) / (g.h * 0.27));
  if (scale <= 1 || Math.hypot(x, y) * (1 - 1 / scale) < 84) return;
  c.save();
  c.translate(g.bot.x + x / scale, g.bot.y + y / scale);
  c.rotate(Math.atan2(y, x));
  c.fillStyle = '#123838da';
  c.strokeStyle = '#ffe29a';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 17, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffe29a';
  c.beginPath();
  c.moveTo(10, 0);
  c.lineTo(-6, -9);
  c.lineTo(-2, 0);
  c.lineTo(-6, 9);
  c.fill();
  c.restore();
}
