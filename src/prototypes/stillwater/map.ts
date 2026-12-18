import type { Game } from './game';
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
  c.fillStyle = '#21212172';
  c.strokeStyle = s.black && g.mutations.size < 3 ? '#ffce80' : '#fffffff0';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 17, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#fffffff0';
  c.beginPath();
  c.moveTo(10, 0);
  c.lineTo(-6, -9);
  c.lineTo(-2, 0);
  c.lineTo(-6, 9);
  c.fill();
  c.restore();
}
