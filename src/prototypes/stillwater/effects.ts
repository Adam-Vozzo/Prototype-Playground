import { shieldUp, salvos, arrivalTime, breachRadius, breachTime, lockTime, type Game } from './game';

type Pen = CanvasRenderingContext2D;
const tau = Math.PI * 2;
const rainbow = ['#ff3759', '#ff972e', '#ffe267', '#48ffaf', '#22eaff', '#688aff', '#c957ff'];
const sprites = new Map<string, HTMLCanvasElement>();
function glow(c: Pen, x: number, y: number, r: number, color: string) {
  let sprite = sprites.get(color);
  if (!sprite) {
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 96;
    const ctx = sprite.getContext('2d')!;
    const light = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    light.addColorStop(0, 'white');
    light.addColorStop(0.09, color);
    light.addColorStop(0.31, color + '77');
    light.addColorStop(1, color + '00');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 96, 96);
    sprites.set(color, sprite);
  }
  c.drawImage(sprite, x - r, y - r, r * 2, r * 2);
}

// A bright advancing crest and a dark trailing trough break apart into glints.
export function wave(c: Pen, x: number, y: number, r: number, hue: string, phase: number, alpha: number) {
  if (r < 1 || alpha <= 0) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha = alpha;
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.09);
  wash.addColorStop(0, '#10393c00');
  wash.addColorStop(0.58, '#10393c00');
  wash.addColorStop(0.82, '#0a364746');
  wash.addColorStop(0.915, hue + '72');
  wash.addColorStop(1, hue + '00');
  c.fillStyle = wash;
  c.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
  c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 7; j++) {
    const a = phase + (j * tau) / 7;
    c.strokeStyle = j % 2 ? hue : '#fff9dc';
    c.lineWidth = 0.7 + 0.58 * Math.cos(phase + j) ** 2;
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const b = a + i * 0.049;
      const d = r * (0.97 + 0.032 * Math.sin(5 * b + phase) + 0.018 * Math.cos(11 * b - phase));
      c.lineTo(Math.cos(b) * d, Math.sin(b) * d);
    }
    c.stroke();
    glow(c, Math.cos(a) * r, Math.sin(a) * r, Math.min(8, r * 0.14), hue);
  }
  c.restore();
}

export function breaches(c: Pen, g: Game) {
  function strike(x: number, y: number, u: number, age: number) {
    c.save();
    c.translate(x, y);
    const radius = breachRadius;
    if (age < 0) {
      wave(c, 0, 0, radius - 3, '#ff663a', u * 2, 0.67);
      c.lineWidth = 1.7;
      c.strokeStyle = '#ff532a';
      c.beginPath();
      c.arc(0, 0, radius - 2, 0, tau * u);
      c.stroke();
      c.globalCompositeOperation = 'lighter';
      glow(c, 0, 0, 10 + u * u * 18, '#ff3914');
      glow(c, 81 * Math.cos(u * tau), 81 * Math.sin(u * tau), 10, '#ff6521');
      c.restore();
      return;
    }
    c.rotate(Math.sin(x * 0.8 + y));
    {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = Math.max(0, 1 - age * 2.9);
      glow(c, 0, 0, 38, '#a5faff');
      for (let j = 0; j < 32; j++) {
        c.rotate(2.4);
        const d = (1 - Math.exp(-age * 11)) * (18 + 56 * Math.sin(j * 9) ** 2);
        c.fillStyle = rainbow[j % 7];
        c.beginPath();
        c.moveTo(d, -2);
        c.lineTo(d + 8, 1);
        c.lineTo(d - 1, 1);
        c.fill();
      }
    }
    c.restore();
  }
  for (const e of g.enemies)
    if (e.kind === 'manta') {
      if (e.age >= lockTime) strike(e.x, e.y, (e.age - lockTime) / (breachTime - lockTime), -1);
      else {
        c.save();
        c.translate(e.x, e.y);
        c.rotate(e.heading);
        c.globalCompositeOperation = 'lighter';
        for (const side of [-1, 1]) {
          c.strokeStyle = '#9cfff599';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(10, 0);
          c.quadraticCurveTo(-20, side * (30 + 4 * Math.sin(7 * e.age)), -86, side * 34);
          c.stroke();
        }
        glow(c, 12, 0, 15, '#ffac52');
        c.restore();
      }
    }
  for (let i = g.fractures.length - 1; i >= 0; i--) {
    const f = g.fractures[i],
      age = g.sceneTime - f.at;
    if (age > 0.35) break;
    strike(f.x, f.y, 1, age);
  }
}

export function jets(c: Pen, g: Game) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  // Build both ribbons from the same recorded path as the damage zone.
  // Separate strokes keep consecutive dashes from connecting.
  for (let start = 0; start < g.trail.length;) {
    let end = start;
    while (end + 1 < g.trail.length && g.trail[end + 1].stroke === g.trail[start].stroke) end++;
    const first = start;
    const from = g.trail[start],
      to = g.trail[end],
      life = to.life / 2.4;
    start = end + 1;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 2) continue;
    c.save();
    c.translate(from.x, from.y);
    c.rotate(Math.atan2(to.y - from.y, to.x - from.x));
    const age = 2.4 - to.life;
    const extent = Math.max(1, length - (age < 0.12 ? 20 * (1 - age / 0.12) : 0));
    const fade = Math.min(1, life * 2.1);
    for (const side of [-1, 1]) {
      const path = new Path2D();
      const phase = g.time * 7 + side;
      const line = (u: number) => {
        const index = first + ((end - first) * u * extent) / length;
        const a = g.trail[Math.floor(index)],
          b = g.trail[Math.min(end, Math.floor(index) + 1)];
        const t = index - Math.floor(index);
        const ax = (a.x - from.x) * (1 - t) + (b.x - from.x) * t,
          ay = (a.y - from.y) * (1 - t) + (b.y - from.y) * t;
        const bend = (ay * (to.x - from.x) - ax * (to.y - from.y)) / length;
        return bend + side * (13 + 6 * Math.sin(u * 3.14) + Math.sin(phase + u * 9) * 2 + age * 3);
      };
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        path.lineTo(extent * u, line(u));
      }
      c.lineCap = 'round';
      for (const [width, color, opacity] of [
        [30, '#0aa5cd', 0.18],
        [13, '#1de2ec', 0.34],
        [4, '#72faff', 0.82],
        [1.4, '#fffbee', 1],
      ] as const) {
        const ramp = c.createLinearGradient(0, 0, extent, 0);
        ramp.addColorStop(0, color + '00');
        ramp.addColorStop(0.23, color + 'a0');
        ramp.addColorStop(0.8, color);
        ramp.addColorStop(1, color + (age > 0.15 ? '00' : 'ff'));
        c.strokeStyle = ramp;
        c.lineWidth = width * (0.55 + 0.45 * life);
        c.globalAlpha = fade * opacity;
        c.stroke(path);
      }
      for (let i = 0; i < 15; i++) {
        const u = (i * 0.618 + g.time * 0.48) % 1;
        const y = line(u) + Math.sin(phase + i * 3.4) * 12;
        c.globalAlpha = fade * Math.sin(u * Math.PI);
        glow(c, u * extent, y, 4 + 3 * Math.sin(i), i % 3 ? '#57f6ff' : '#ffc36b');
      }
      if (age < 0.22) {
        c.globalAlpha = 1 - age / 0.22;
        glow(c, extent, line(1), 24, '#6cfaff');
      }
    }
    c.restore();
  }
  c.restore();
}
function laserLight(c: Pen, g: Game) {
  for (const b of g.beams) {
    const start = 31;
    if (b.length <= start) continue;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.a);
    const length = b.length - start;
    const width = g.beams.length > 4 ? 0.72 : 1;
    const ribbon = c.createLinearGradient(0, -13, 0, 13);
    ribbon.addColorStop(0, b.color + '00');
    ribbon.addColorStop(0.5, b.color + '88');
    ribbon.addColorStop(1, b.color + '00');
    c.globalAlpha = 0.5 * width;
    c.fillStyle = ribbon;
    c.fillRect(start, -13, length, 26);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = b.color;
    c.globalAlpha = 0.85;
    c.fillRect(start, -2 * width, length, 4 * width);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.95;
    c.fillStyle = '#fff';
    c.fillRect(start, -0.77 * width, length, 1.54 * width);
    for (let k = 0; k < 4; k++) {
      const u = (g.time * 1.7 + k * 0.25) % 1;
      c.globalAlpha = 0.55 * Math.sin(Math.PI * u);
      glow(c, start + length * u, 0, 7, b.color);
    }
    c.globalAlpha = 0.85;
    glow(c, start, 0, 13, b.color);
    if (b.impact) {
      glow(c, b.length, 0, 22, b.color);
      c.fillStyle = '#fff';
      c.fillRect(b.length - 0.55, -7, 1.1, 14);
    }
    c.restore();
  }
}
export function arrival(c: Pen, x: number, y: number, progress: number, hue: string) {
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  const sweep = 1 - progress;
  const strength = Math.sin(Math.PI * progress);
  c.globalAlpha = strength;
  const radius = 36 + 110 * sweep;
  for (let j = 0; j < 3; j++) {
    const a = progress * 4 + (j * tau) / 3;
    c.strokeStyle = j === 0 ? '#ffefb1' : hue;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(0, 0, radius, a, a + 1.64);
    c.stroke();
    glow(c, radius * Math.cos(a), radius * Math.sin(a), 22, hue);
  }
  for (let k = 0; k < 38; k++) {
    const a = k * 2.4 + progress * 2.5;
    const r = (1 - ((progress * 1.7 + k * 0.319) % 1)) * 136 + 22;
    c.globalAlpha = strength * (1 - r / 168);
    c.save();
    c.rotate(a);
    c.translate(r, 0);
    c.rotate(0.6);
    c.fillStyle = k % 4 ? hue : '#fff8e7';
    c.fillRect(0, 0, 6 + 8 * progress, 1.2);
    c.restore();
  }
  c.globalAlpha = strength * 0.7;
  glow(c, 0, 0, 90, hue);
  c.globalAlpha = Math.pow(progress, 5);
  glow(c, 0, 0, 135, '#ffe6b3');
  c.restore();
}
export function lightShow(c: Pen, g: Game) {
  const p = g.bot;
  c.save();
  c.globalCompositeOperation = 'lighter';
  if (g.hp) combatLight(c, g);
  for (const s of g.sparks) {
    if (Math.abs(s.x - p.x) > 320 || Math.abs(s.y - p.y) > g.h * 0.5 + 20) continue;
    const strength = Math.min(1, s.life * 6);
    c.globalAlpha = strength * 0.82;
    glow(c, s.x, s.y, 5 + s.life * 19, s.color);
    c.beginPath();
    c.moveTo(s.x, s.y);
    c.lineTo(s.x - s.dx * 0.034, s.y - s.dy * 0.034);
    c.strokeStyle = s.color;
    c.lineWidth = 0.5 + strength * 0.75;
    c.stroke();
    c.fillStyle = 'white';
    c.fillRect(s.x - 0.65, s.y - 0.65, 1.3, 1.3);
  }
  c.restore();
}
function combatLight(c: Pen, g: Game) {
  const p = g.bot;
  laserLight(c, g);
  if (g.rank('aegis') && g.shield <= 0) wave(c, p.x, p.y, 52, '#76ffdd', g.time, 0.47);
  if (g.rank('blades'))
    for (let i = 0; i < 3; i++) {
      const a = g.time * 4 + (i * tau) / 3;
      glow(c, p.x + 68 * Math.cos(a), p.y + 68 * Math.sin(a), 19, '#76fff5');
      c.strokeStyle = '#90fffca1';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(p.x, p.y, 68, a - 0.55, a);
      c.stroke();
    }
  if (g.slow > 0) wave(c, p.x, p.y, 275, '#a4d9ff', g.time, 0.21);
  for (const b of g.hostile) {
    c.save();
    c.globalCompositeOperation = 'source-over';
    c.translate(b.x, b.y);
    c.rotate(Math.atan2(b.dy, b.dx));
    c.fillStyle = '#9d280d';
    c.beginPath();
    c.ellipse(0, 0, 10, 6, 0, 0, tau);
    c.fill();
    c.globalCompositeOperation = 'lighter';
    glow(c, 0, 0, 20, g.theme.light);
    c.fillStyle = '#fff3bb';
    c.fillRect(-5, -1.5, 10, 3);
    c.restore();
  }
  const core = g.coreFlight;
  if (core) {
    const { x, y, u } = core;
    wave(c, x, y, 51 - 24 * u, '#ffce66', u * 5, 0.8);
    c.globalAlpha = 0.52;
    for (let i = 0; i < 7; i++) {
      const angle = (i * tau) / 7 + g.time + u * 4;
      glow(c, x + Math.cos(angle) * 31, y + Math.sin(angle) * 31, 26, rainbow[i]);
    }
    c.globalAlpha = 1;
  }
  for (const e of g.enemies) {
    if (e.kind === 'boss' && e.age < arrivalTime) continue;
    if (shieldUp(e)) {
      c.save();
      c.translate(e.x, e.y);
      c.rotate(e.heading);
      c.globalAlpha = Math.min(1, (3.1 - (e.age % 4.8)) * 3);
      c.strokeStyle = g.theme.light;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 32, -1.2, 1.2);
      c.stroke();
      c.lineWidth = 1;
      c.strokeStyle = '#ffeede';
      c.stroke();
      for (const s of [-1, 1]) glow(c, 12, s * 30, 13, g.theme.light);
      c.restore();
    }
    if (e.wind > 0) {
      c.save();
      c.translate(e.x, e.y);
      c.rotate(e.heading);
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = g.theme.light;
      c.lineWidth = 2;
      c.setLineDash([9, 6]);
      const lanes =
        e.kind === 'boss' ? salvos(e.pattern, g.bossType) : e.kind === 'sniper' ? [[3, 0, 0.17, 172]] : [];
      if (e.pattern === 0 && e.kind !== 'sniper') lanes.push([1, 0, 0, 0]);
      for (const [n, offset, spacing, speed] of lanes) {
        const length = speed ? speed * 0.72 : e.kind === 'boss' ? 323 : 231;
        for (let i = 0; i < n; i++) {
          const a = offset + (i - (n - 1) * 0.5) * spacing;
          c.beginPath();
          c.moveTo(30 * Math.cos(a), 30 * Math.sin(a));
          c.lineTo(length * Math.cos(a), length * Math.sin(a));
          c.stroke();
        }
      }
      c.restore();
      wave(c, e.x, e.y, 28 + 40 * e.wind, g.theme.light, g.time * 2, 0.8);
    }
    if (
      e.kind === 'roller' ||
      e.kind === 'manta' ||
      Math.abs(e.x - p.x) > 320 ||
      Math.abs(e.y - p.y) > g.h * 0.5 + 20
    )
      continue;
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    const k = e.kind === 'boss' ? 2.45 : e.heavy ? 1.42 : 1;
    c.globalAlpha = 0.61;
    glow(c, e.x + Math.cos(a) * 6 * k, e.y + Math.sin(a) * 6 * k, 12 * k, g.theme.light);
  }
  c.globalAlpha = 1;
  for (const b of g.bolts) {
    if (Math.abs(b.x - p.x) > 345 || Math.abs(b.y - p.y) > g.h * 0.5 + 45) continue;
    const tail = Math.min(29, Math.hypot(b.x - p.x, b.y - p.y) - 33);
    if (tail <= 0) continue;
    const color = b.splitAt !== undefined ? '#73eaff' : b.color;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(Math.atan2(b.dy, b.dx));
    c.scale(1, 0.52);
    c.globalAlpha = b.splitAt !== undefined ? 0.15 : 0.52;
    glow(c, -tail * 0.4, 0, tail * 0.94, color);
    c.scale(1, 1 / 0.52);
    const beam = c.createLinearGradient(-tail, 0, 0, 0);
    beam.addColorStop(0, color + '00');
    beam.addColorStop(0.68, color);
    beam.addColorStop(1, 'white');
    c.fillStyle = beam;
    c.globalAlpha = b.splitAt !== undefined ? 0.36 : 0.85;
    c.fillRect(-tail, -1.45, tail, 2.9);
    c.fillStyle = 'white';
    c.fillRect(-tail * 0.79, -0.57, tail * 0.79, 1.14);
    glow(c, 0, 0, 5, color);
    c.restore();
  }
  if (g.splitting) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(g.angle);
    c.translate(62, 0);
    const t = g.time;
    const pulse = 0.52 + 0.25 * g.kick + 0.13 * Math.sin(t * 19);
    for (let j = 0; j < 7; j++) {
      c.save();
      c.rotate((j - 3) * 0.098);
      const length = 88 + 26 * Math.sin(j * 4 + t * 6);
      const hue = rainbow[j];
      const ray = c.createLinearGradient(0, 0, length, 0);
      ray.addColorStop(0, hue + '00');
      ray.addColorStop(0.19, hue);
      ray.addColorStop(1, hue + '00');
      c.fillStyle = ray;
      c.globalAlpha = pulse * 0.48;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(length, -length * 0.074);
      c.lineTo(length, length * 0.074);
      c.fill();
      c.globalAlpha = pulse * 0.77;
      c.fillRect(0, -0.46, length, 0.92);
      for (let k = 0; k < 4; k++) {
        const f = (t * 1.35 + k * 0.25 + j * 0.373) % 1;
        c.globalAlpha = Math.sin(f * Math.PI) * 0.92;
        const y = Math.sin(k * 7 + j * 21) * f * 16;
        glow(c, length * f, y, 3 + 4 * Math.sin(k * 8 + j) ** 2, hue);
        c.fillStyle = 'white';
        c.fillRect(length * f, y, 2, 0.78);
      }
      c.restore();
    }
    c.rotate(t * 0.87);
    for (let j = 0; j < 3; j++) {
      c.rotate(tau / 3);
      const face = c.createLinearGradient(-10, 0, 19, 0);
      face.addColorStop(0, '#172e4e');
      face.addColorStop(0.7, rainbow[j * 3] + '85');
      face.addColorStop(1, 'white');
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = face;
      c.strokeStyle = 'white';
      c.lineWidth = 1.15;
      c.beginPath();
      c.moveTo(19, 0);
      c.lineTo(-9.5, 16.45);
      c.lineTo(0, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.globalCompositeOperation = 'lighter';
      glow(c, 19, 0, 9, rainbow[j * 3]);
    }
    glow(c, 0, 0, 8, '#a1eaff');
    c.restore();
  }
  c.globalAlpha = 1;
  if (g.kick > 0.2)
    glow(c, p.x + Math.cos(g.angle) * 36, p.y + Math.sin(g.angle) * 36, g.kick * 17, '#57faff');
}
// Highlights on the wake linger after the body slips below the surface.
function bubbles(c: Pen, x: number, y: number, age: number, size: number) {
  c.save();
  c.translate(x, y);
  c.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 28; j++) {
    const u = (age - (j % 7) * 0.048) / 0.84;
    if (u <= 0 || u >= 1) continue;
    const a = j * 2.4 + 0.5 * u,
      r = size * (0.16 + 0.75 * (1 - (1 - u) ** 3)) * (0.65 + 0.32 * Math.sin(j * 8));
    const px = Math.cos(a) * r,
      py = Math.sin(a) * r - u * 6;
    const b = (1.4 + 1.3 * Math.sin(j * 5)) * (1 - u * u);
    c.globalAlpha = 0.72 * Math.sin(Math.PI * u);
    c.beginPath();
    c.strokeStyle = '#c6fffb';
    c.lineWidth = 0.8;
    c.arc(px, py, b, 2.5, 6);
    c.stroke();
    glow(c, px, py - b, b * 2.8, '#8dfff4');
  }
  c.restore();
}
export function magnet(c: Pen, g: Game) {
  for (const drone of g.enemies) {
    const f = drone.field;
    if (!f) continue;
    const live = f.age >= 1.3;
    c.save();
    c.translate(f.x, f.y);
    c.strokeStyle = live ? '#fff4d4' : '#ff6321';
    c.fillStyle = live ? '#ff4a273f' : '#ff802520';
    c.fillRect(-65, -59, 130, 118);
    c.lineWidth = 2;
    c.setLineDash([6, 4]);
    c.lineDashOffset = -g.time * 36;
    c.strokeRect(-65, -59, 130, 118);
    c.setLineDash([]);
    c.beginPath();
    c.moveTo(drone.x - f.x, drone.y - f.y);
    c.lineTo(0, 0);
    c.lineWidth = 1;
    c.stroke();
    c.globalCompositeOperation = 'lighter';
    if (live) {
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        for (let j = 0; j < 14; j++)
          c.lineTo(-65 + 10 * j, (i - 1.5) * 28 + 10 * Math.sin(j * 4 + g.time * 29 + i));
        c.strokeStyle = i % 2 ? g.theme.light : '#ffae61';
        c.stroke();
      }
    } else {
      const k = 1 - f.age / 1.3;
      c.strokeRect(-65 * k, -59 * k, 130 * k, 118 * k);
    }
    glow(c, 0, 0, live ? 42 : 19, '#ff6a34');
    c.restore();
  }
  if (g.handoff) {
    const h = g.handoff,
      age = g.time - h.at;
    bubbles(c, h.x, h.y, age - 0.22, 54);
    if (age > 0.24 && age < 1.32)
      wave(
        c,
        h.x,
        h.y,
        9 + (age - 0.24) * 40,
        '#adfff3',
        age * 3,
        0.48 * Math.sin((Math.PI * (age - 0.24)) / 1.08),
      );
  }
  if (g.wake) bubbles(c, g.wake.enemy.x, g.wake.enemy.y, g.time - g.wake.at, 88);
  const p = g.bot;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const mote of g.experience.motes) {
    if (Math.abs(mote.x - p.x) > 330 || Math.abs(mote.y - p.y) > g.h / 2 + 32) continue;
    const tier = mote.value >= 25 ? 2 : mote.value >= 5 ? 1 : 0;
    const color = ['#09dcff', '#43ffbd', '#ffca56'][tier];
    const u = mote.flight,
      t = g.time * 3 + mote.phase;
    if (g.time < mote.born) continue;
    const appear = Math.min(1, (g.time - mote.born) * 9);
    const x = mote.x + Math.sin(t * 0.7) * 2 * (1 - u),
      y = mote.y + (Math.cos(t) * 3 - 4) * (1 - u);
    const radius = (2.65 + tier * 1.15 + 0.42 * Math.sin(t) + u) * appear;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.76;
    glow(c, x, y, radius * 5, color);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.9;
    glow(c, x, y, radius * 6, color);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(x, y, radius, 0, tau);
    c.fill();
    for (let j = 0; j < tier + 1; j++) {
      const a = t + j * 2.4,
        r = radius * (1.8 + 0.5 * Math.sin(t + j));
      glow(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 5 * appear, color);
    }
    if (!u) continue;
    const dx = x - mote.previous.x,
      dy = y - mote.previous.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const trail = Math.min(38, 105 * u) / length;
    const tx = x - dx * trail,
      ty = y - dy * trail;
    const ramp = c.createLinearGradient(tx, ty, x, y);
    ramp.addColorStop(0, color + '00');
    ramp.addColorStop(1, color);
    c.strokeStyle = ramp;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(mote.previous.x, mote.previous.y, x, y);
    c.stroke();
    glow(c, x, y, 10, color);
  }
  const pulse = g.experience.pulse / 0.22;
  if (pulse > 0) {
    c.globalAlpha = pulse;
    glow(c, p.x, p.y, 46, '#35ffff');
    c.globalAlpha = pulse * 0.65;
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + 2 * pulse,
        r = 19 + 20 * pulse;
      glow(c, p.x + r * Math.cos(a), p.y + r * Math.sin(a), 11, '#81faff');
    }
  }
  c.restore();
}
