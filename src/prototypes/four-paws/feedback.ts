import { colours, type Walk } from './game';
import { flat, groundPoint } from './view';

const tau = 2 * Math.PI;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Try the outward diagonal first. Route around other paws, the pause
// button and fingers if there isn't enough room.
function labelPosition(
  x: number,
  y: number,
  w: number,
  h: number,
  dx: number,
  dy: number,
  width: number,
  height: number,
  blocked: Bounds[],
) {
  let cost = Infinity,
    cx = x,
    cy = y;
  for (const [a, b] of [
    [1, 1],
    [0, 1],
    [1, 0],
    [-1, 1],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, -1],
    [0, 1.9],
    [1.7, 0],
  ]) {
    const px = clamp(x + dx * a, w / 2 + 5, width - w / 2 - 5),
      py = clamp(y + dy * b, h / 2 + 5, height - h / 2 - 5);
    let overlap = 0;
    for (const rect of blocked) {
      const ox = (rect.w + w) / 2 + 5 - Math.abs(px - rect.x);
      const oy = (rect.h + h) / 2 + 5 - Math.abs(py - rect.y);
      if (ox > 0 && oy > 0) overlap += ox * oy;
    }
    if (overlap < cost) {
      cost = overlap;
      cx = px;
      cy = py;
    }
    if (!cost) break;
  }
  blocked.push({ x: cx, y: cy, w, h });
  return { cx, cy };
}

export function markers(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!;
  let width = 0,
    height = 0,
    ppm = 1;
  const landings: number[] = [];
  const sticks = new Map<number, Bounds>();
  return {
    reset() {
      landings.length = 0;
      sticks.clear();
    },
    stick(i: number, bounds?: Bounds) {
      if (bounds) sticks.set(i, bounds);
      else sticks.delete(i);
    },
    land(i: number, t: number) {
      landings[i] = t;
    },
    resize(w: number, h: number, scale: number) {
      width = w;
      height = h;
      ppm = scale;
      const density = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      c.setTransform(density, 0, 0, density, 0, 0);
    },
    draw(game: Walk, flipTop: boolean, reduced: boolean, heading: number, hideGuides: boolean) {
      c.clearRect(0, 0, width, height);
      if (
        hideGuides ||
        game.falling ||
        game.legs.every((l, i) => l.state === 'planted' && !(game.time - landings[i] < 0.32))
      )
        return;
      const radius = Math.max(13, ppm * 0.24);
      const font = clamp(ppm * 0.135, 12, 17);
      const blocked = [
        ...sticks.values(),
        { x: width / 2, y: height / 2, w: ppm * 1.65, h: ppm * 0.85 },
        { x: width / 2, y: 30, w: 54, h: 66 },
      ];
      const points = game.legs.map((_, i) => {
        const p = groundPoint(game, i, ppm, heading);
        const rect = { x: width / 2 + p.x, y: height / 2 + p.y, w: 2 * radius, h: 2 * radius };
        blocked.push(rect);
        return rect;
      });
      game.legs.forEach((leg, i) => {
        const effect = (game.time - landings[i]) / 0.32;
        const down = leg.state === 'planted';
        if (down && (reduced || !(effect >= 0 && effect < 1))) return;
        const { x, y } = points[i];
        c.save();
        if (down) c.globalAlpha = 1 - effect;
        const r = radius * (down ? 1 + effect * 0.55 : 1);
        c.beginPath();
        c.ellipse(x, y, r, r * flat, 0, 0, tau);
        c.strokeStyle = '#24333385';
        c.lineWidth = clamp(ppm * 0.027, 2.75, 4.5) + 2.2;
        c.stroke();
        if (!down && !leg.safe) c.setLineDash([r * 0.52, r * 0.35]);
        c.strokeStyle = colours[i];
        c.lineWidth -= 2.2;
        c.stroke();
        c.setLineDash([]);
        if (!down) {
          const clearance = leg.pos.y - leg.floor;
          const label =
            leg.state === 'dangling'
              ? 'Slip!'
              : (leg.blocked ? '× ' : leg.muddy ? 'Mud ' : '') +
                (clearance >= 0 ? '+' : '') + clearance.toFixed(2) + ' m';
          const right = x > width / 2,
            bottom = y > height / 2;
          c.font = 'bold ' + font + 'px system-ui,sans-serif';
          const w = c.measureText(label).width + font * 1.75,
            h = font * 2.02;
          const { cx, cy } = labelPosition(
            x,
            y,
            w,
            h,
            (right ? 1 : -1) * (r + w * 0.65),
            (bottom ? 1 : -1) * (r + 1.6 * font + clamp(clearance, 0, 1) * font),
            width,
            height,
            blocked,
          );
          const a = Math.atan2(cy - y, cx - x);
          const bx = x + Math.cos(a) * r,
            by = y + Math.sin(a) * r * flat;
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(cx, cy);
          c.lineWidth = 3.8;
          c.strokeStyle = '#112830ab';
          c.stroke();
          c.strokeStyle = colours[i];
          c.lineWidth = 2;
          c.stroke();
          c.beginPath();
          c.arc(bx, by, 3.7, 0, tau);
          c.fillStyle = colours[i];
          c.fill();
          c.translate(cx, cy);
          if (flipTop && i < 2) c.rotate(Math.PI);
          c.beginPath();
          c.roundRect(-w / 2, -h / 2, w, h, h * 0.37);
          c.fillStyle = '#14262af5';
          c.fill();
          c.lineWidth = 2;
          c.stroke();
          c.textBaseline = 'middle';
          c.textAlign = 'center';
          c.fillStyle = '#ffffff';
          c.fillText(label, 0, 0.3);
        }
        c.restore();
      });
    },
  };
}
