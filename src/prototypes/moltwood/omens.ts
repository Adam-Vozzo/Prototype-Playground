import { Brush, ink, paint } from './ink.ts';
import type { Atlas } from './ink.ts';
import { COUNTER_TIME, strikeRadius, volley } from './guardians.ts';
import type { Beast } from './game.ts';
import type { GroundStrike } from './guardians.ts';
import { TAU } from './world.ts';

const { round } = Math;
const glow = '#fff5bf';

const rail = '#341632';
const ripe = '#ffe56b';
const danger = '#ff584f';
function outline(c: CanvasRenderingContext2D, tone: string, w: number, alpha = 1) {
  c.globalAlpha = alpha; c.lineWidth = w; c.strokeStyle = tone; c.stroke();
}

/** The outside edge is dark enough for Ember orchard. The inner rail reads in shadow. */
export function warning(c: CanvasRenderingContext2D, b: Beast, time: number) {
  const progress = Math.min(1, 1 - b.timer / b.windup);
  const golden = b.timer <= COUNTER_TIME;
  const tint = golden ? ripe : '#ffad8a';
  const pulse = .42 + .12 * Math.sin(time * 18);
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (b.attack === 'leap'||b.attack==='jab') {
    c.beginPath(); c.arc(b.target.x, b.target.y, strikeRadius(b), 0, TAU);
    c.fillStyle = rail; c.globalAlpha = pulse; c.fill();
    outline(c, rail, 4); outline(c, '#fff6ce', 2);
    c.beginPath(); c.arc(b.target.x, b.target.y, (strikeRadius(b)) * progress, 0, TAU);
    outline(c, golden ? ripe : danger, 2.5);
    if(b.attack==='jab'){
      const x=b.target.x,y=b.target.y;
      const reach=4+7*(1-progress);
      for(const side of [-1,1]) {
        c.beginPath();
        c.moveTo(x+side*(reach+5),y-4);
        c.lineTo(x+side*reach,y);
        c.lineTo(x+side*(reach+5),y+4);
        outline(c,rail,4);outline(c,golden?ripe:'#ffbaa4',2);
      }
    }
  } else if (b.attack === 'rush') {
    const radius = strikeRadius(b);
    const xx = -b.dy * radius, yy = b.dx * radius, q = b.target;
    const bearing = Math.atan2(q.y - b.y, q.x - b.x);
    c.beginPath();
    c.arc(q.x, q.y, radius, bearing - Math.PI / 2, bearing + Math.PI / 2);
    c.arc(b.x, b.y, radius, bearing + Math.PI / 2, bearing + Math.PI * 1.5);
    c.closePath();
    c.fillStyle = '#431b3c'; c.globalAlpha = .58; c.fill();
    c.fillStyle = '#f72a54'; c.globalAlpha = pulse * .72; c.fill();
    outline(c, rail, 4.25); outline(c, golden ? '#fff6ab' : '#fff9dc', 2);
    outline(c, golden ? '#ffba2e' : '#ff614c', .72);
    for (let i = 0; i < 4; i++) {
      const t = (.45 + progress * .7 + i) / 4.28;
      const x = b.x + (q.x - b.x) * t, y = b.y + (q.y - b.y) * t;
      c.beginPath();
      c.moveTo(x + xx * .48, y + yy * .48); c.lineTo(x + b.dx * 6, y + b.dy * 6);
      c.lineTo(x - xx * .48, y - yy * .48);
      outline(c, rail, 4, .88);
      outline(c, tint, 2.15);
    }
  } else {
    const { count, spread } = volley(b);
    const a = Math.atan2(b.target.y - b.y, b.target.x - b.x);
    for (let i = 0; i < count; i++) {
      const angle = a + (i - (count - 1) / 2) * spread;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + dx * 79, b.y + dy * 79);
      outline(c, rail, 3.6, .88); outline(c, golden ? ripe : '#ff8a71', 1.45);
      const dist = 34 + progress * 39, x = b.x + dx * dist, y = b.y + dy * dist;
      c.beginPath(); c.moveTo(x - dy * 3, y + dx * 3); c.lineTo(x + dx * 4, y + dy * 4);
      c.lineTo(x + dy * 3, y - dx * 3);
      outline(c, rail, 3); outline(c, golden ? '#fffba7' : '#ffebca', 1.4);
    }
  }
  c.restore();
}

/** Cache discrete bearings on the same integer grid as the animal art. */
export function dart(index: number) {
  const b = new Brush(34, 34, 17, 17);
  const a = index * TAU / 24;
  const dx = Math.cos(a), dy = Math.sin(a);
  const xy = (x: number, y: number) => [round(x * dx - y * dy), round(x * dy + y * dx)];
  b.poly('#34152e', ...xy(-14,-4), ...xy(-2,-2), ...xy(-1,-5), ...xy(7,0), ...xy(-1,5),
    ...xy(-1,2), ...xy(-14,4), ...xy(-8,0));
  b.poly('#981f4e', ...xy(-12,-3), ...xy(0,-1), ...xy(2,0), ...xy(-10,2), ...xy(-6,0));
  b.poly('#ff5142', ...xy(-5,-4), ...xy(0,-4), ...xy(6,0), ...xy(0,4), ...xy(-5,4), ...xy(-2,0));
  b.poly('#fff9b8', ...xy(-2,-2), ...xy(5,0), ...xy(-2,2), ...xy(0,0));
  b.outline('#381434');
  return b.finish();
}

function sign(kind: GroundStrike['kind'], ripe: boolean) {
  const b = new Brush(30, 26, 15, 23);
  const tint = ripe ? '#ffd147' : '#ff6f48';
  if (kind === 'cap') {
    b.oval('#973d57', 0, -1, 4, 2);
    b.oval('#ffc86e', 0, -3, 3, 4);
    b.line(glow, -1, -4, -1, -1);
    b.oval('#8c2c52', 0, -8, 7, 4);
    b.oval(tint, 0, -9, 7, 3);
    b.oval(tint, 0, -11, 4, 2);
    b.oval(glow, -2, -11, 2, 1);
    b.dot('#ffdd8d', 4, -9);
  } else if (kind === 'quill') {
    b.poly('#773160', 0, 0, -5, -10, -5, -17, 0, -12, 3, -17, 4, -10);
    b.poly(tint, 0, -1, -3, -10, -4, -14, -1, -10, 2, -13, 2, -8);
    b.line(glow, 0, -1, -1, -10);
    b.line('#ff9762', 4, -8, 6, -11);
  } else if (kind === 'ice') {
    b.poly('#664477', -6, -4, -2, -14, 1, -19, 5, -6, 0, 0);
    b.poly(tint, -5, -4, 1, -17, 4, -6, 0, -1);
    b.poly(ripe ? glow : '#a6fbff', -5, -4, 1, -17, -1, -5, 0, -1);
    b.poly(glow, 2, -3, 8, -9, 6, -3, 3, -1);
    b.line('#fff7c9', -5, -12, -6, -15);
  } else {
    b.oval('#93255c', 0, -5, 6, 5);
    b.oval(tint, 0, -6, 6, 4);
    b.oval('#ffc066', -1, -7, 4, 2);
    b.oval(glow, -2, -8, 2, 1);
    b.oval(tint, 5, -12, 2);
    b.dot(glow, 5, -13);
  }
  b.outline(ink);
  return b.finish();
}

/** A closing ring, then gold for exactly the counter window. No invisible damage after impact. */
export function omen(c: CanvasRenderingContext2D, atlas: Atlas, strike: GroundStrike, reduced: boolean) {
  const p = strike;
  const ready = p.timer < COUNTER_TIME;
  const life = p.timer / p.delay;
  const tint = ready ? '#fff2a0' : '#ff7358';
  c.save();
  c.translate(p.x, p.y);
  c.beginPath();
  c.arc(0, 0, p.radius, 0, TAU);
  c.fillStyle = ready ? '#ffd35b64' : '#f9584454';
  c.fill();
  c.lineWidth = 2.5; c.strokeStyle = '#541941be'; c.stroke();
  c.lineWidth = 1.25; c.strokeStyle = tint; c.stroke();
  c.beginPath();
  c.arc(0, 0, p.radius * life, 0, TAU);
  c.stroke();
  c.fillStyle = '#fff8c9';
  for (let i = 0; i < 4; i++) {
    const angle = i * TAU / 4 + (reduced ? 0 : life * 1.57);
    c.fillRect(round(Math.cos(angle) * p.radius) - 1, round(Math.sin(angle) * p.radius) - 1, 3, 3);
  }
  const glyph = atlas.get('omen' + p.kind + Number(ready), () => sign(p.kind, ready));
  const y = reduced ? 0 : p.kind === 'quill' ? -round(life ** 2 * 38) : p.kind === 'cap' ? 0 : -round(4 * Math.sin(life * TAU));
  if (p.kind === 'quill' && y < -7) {
    c.fillStyle = glow;
    for (let z = y; z < -2; z += 4) c.fillRect(0, z, 1, 2);
  }
  paint(c, glyph, 0, y, 1, 3);
  c.restore();
}
