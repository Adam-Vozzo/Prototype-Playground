import { h } from '../../lib/dom';
import { portrait } from './block';
import { celebrate } from './celebration';
import { revealTime, type CompletionCue } from './fanfare';
import { completionProgress, type Progress } from './progress';
import { signatures, stamp } from './signatures';
import { oval } from './sprites';
import { Camera, clamp, random, surface, TAU } from './stack';
import { completionModelStart, models } from './wardrobe';
import { zones } from './zones';

const names = ['Story', 'Bonus', 'All levels'];
export function completionName(id: number): string | undefined {
  return names[id - completionModelStart];
}

const cx = 176, cy = 89;
const unit = (x: number) => clamp(x, 0, 1);
const ease = (x: number) => 1 - (1 - unit(x)) ** 3;

// One lantern per zone. Bloom opens a flower, Jackpot lights the arcade
// and Solstice brings all twelve colours back for the last fireworks.
function scene(id: number, reveal: number) {
  const ctx = surface(cx * 2, 196), camera = new Camera(), drawModel = portrait();
  camera.angle = 0;
  camera.tilt = .27;
  camera.lift = Math.sqrt(1 - camera.tilt ** 2);
  const index = id - completionModelStart, model = models[id];
  const colour = '#' + model.accent.toString(16).padStart(6, '0');
  const shadow = ['#223806', '#430c4e', '#582200'][index];
  const middle = ['#568d0d', '#940d87', '#bf5504'][index];
  const highlight = ['#ff8aca', '#33f6ff', '#ff942e'][index];
  const rnd = random(442);
  const flecks = Array.from({ length: 100 }, () =>
    ({ x: Math.floor(rnd() * 344) + 4, y: Math.floor(rnd() * 174) + 8, phase: rnd() * TAU }));
  const dot = (x: number, y: number, w: number, h: number, ink: string) => {
    ctx.fillStyle = ink;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const star = (x: number, y: number, r: number, ink: string) => {
    const size = Math.round(r);
    for (let d = -size; d <= size; d++) {
      const w = Math.round(size * (1 - Math.abs(d) / size) ** 3);
      dot(x - w, y + d, w * 2 + 1, 1, ink);
    }
    if (size > 2) dot(x - 1, y - 1, 3, 3, '#fff');
  };

  function backdrop(t: number, open: number) {
    if (index === 0) {
      for (let i = 0; i < 10; i++) {
        const a = TAU * i / 10 + t * .14;
        const x = cx + Math.cos(a) * 59 * open, y = cy + Math.sin(a) * 59 * open;
        oval(ctx, x, y, 24 * open, 24 * open, middle);
        oval(ctx, x, y, 22 * open, 22 * open, shadow);
      }
    } else if (index === 1) {
      // Scrolling cabinet lights and a checkerboard vanishing into the dark.
      for (const side of [-1, 1]) {
        for (let i = 0; i < 17; i++) {
          const dx = side * (59 + i * 6), h = Math.round(open * (9 + 27 * (.5 + .5 * Math.sin(i * .61 - t * 7))));
          for (let j = -h; j <= h; j += 5) dot(cx + dx - 2, cy + j, 4, 3, j === -h ? highlight : shadow);
        }
      }
      for (let i = 0; i < 5; i++) {
        const w = 10 + i * 4;
        for (let x = -5; x < 5; x++) {
          if ((x + i) % 2) dot(cx + x * w, 144 + i * (i + 3), w, 4 + 2 * i, i < 2 ? shadow : '#230c29');
        }
      }
    } else {
      // Rays expand from the cutout in the eclipse.
      for (let i = 0; i < 24; i++) {
        const a = TAU * i / 24 + t * .095;
        const length = 61 + (i % 2 ? 24 : 83) * Math.cos(a) ** 2;
        for (let r = 48; r < length * open; r++) {
          const half = Math.ceil((1 - (r - 48) / (length - 48)) * 5);
          dot(cx + Math.cos(a) * r - half, cy + Math.sin(a) * r - half,
            2 * half + 1, 2 * half + 1, i % 2 ? shadow : middle);
        }
      }
    }
    const radius = 57 * open;
    for (const [i, ink] of [shadow, colour, '#fff', middle, shadow].entries()) {
      const r = radius + [6, 3, 1, 0, -5][i] * open;
      oval(ctx, cx, cy, r, r, ink);
    }
  }

  function draw(t: number) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const age = t - reveal, open = ease(age / .36);
    for (const { x, y, phase } of flecks) {
      const light = Math.sin(t * 2.6 + phase);
      if (light > .958) star(x, y, 2, colour);
      else dot(x, y, 1, 1, light < 0 ? '#454545' : '#999');
    }
    if (age < 0) {
      const scale = t / reveal;
      const r = 37 - 15 * scale + 4 * Math.cos(scale * 6 * TAU);
      oval(ctx, cx, cy, r, r, shadow);
      oval(ctx, cx, cy, r, r, colour, 2);
      star(cx, cy, 9 + scale * 10, '#fff');
    } else {
      backdrop(t, open);
      if (age < .55) {
        const r = 10 + ease(age / .55) * 77;
        oval(ctx, cx, cy, r, r, '#fff', Math.ceil(7 * (1 - age / .55)));
      }
    }

    for (const [i, zone] of zones.entries()) {
      const beat = (i % 6) * reveal / 6;
      const paired = i < 6 ? -1 : 1;
      const charge = ease((t - beat) / .22);
      const path = TAU * (i / 12 + (1 - charge) * .12 + open * .26 + t * .027);
      const r = 85 - 44 * charge + 39 * open;
      const x = cx + Math.cos(path) * r, y = cy + Math.sin(path) * r;
      if (age < 0) {
        const ink = t >= beat ? zone.tint : '#333';
        star(x, y, 3 + 4 * charge, ink);
      } else {
        star(x, y, 2 + Math.sin(3 * t + i), index === 2 ? zone.tint : '#fff');
        const phase = (age * .74 + i / 6) % 1;
        const px = cx + paired * (64 + 84 * phase);
        const py = cy + 63 * Math.sin(i * 7 + phase * 3) - 14 * phase;
        stamp(ctx, signatures[id], px, py, 1.6 * Math.sin(phase * Math.PI), paired < 0);
      }
    }
    if (age < 0) return;
    for (let i = 0; i < (index === 2 ? 8 : 4); i++) {
      const elapsed = age - Math.floor(i / 2) * (index === 2 ? .39 : .25);
      if (elapsed < 0 || elapsed > 1) continue;
      const side = i % 2 ? 1 : -1;
      const x = cx + side * (i % 4 < 2 ? 111 : 134), y = i % 4 < 2 ? 56 : 112;
      const count = index === 2 ? 20 : 12;
      for (let j = 0; j < count; j++) {
        const a = TAU * j / count;
        const radius = (j % 2 ? 38 : 26) * ease(elapsed);
        const size = Math.ceil((1 - elapsed) * 3);
        dot(x + Math.cos(a) * radius, y + Math.sin(a) * radius + 21 * elapsed ** 2, size, size + 1,
          j % 3 === 0 ? '#fff' : index === 2 ? zones[(i + j) % zones.length].tint : j % 2 ? highlight : colour);
      }
    }

    const pop = unit(age / .44);
    const size = (index === 2 ? 65 : 69) * ease(pop);
    const yaw = 3.6 * (1 - open) - .27 + .25 * Math.sin(age * 2.1);
    oval(ctx, cx, 166, 48 * open, 6 * open, middle);
    oval(ctx, cx, 164, 38 * open, 4 * open, colour);
    if (size > 0) drawModel(ctx, model, camera, cx, 143 - 12 * Math.sin(pop * Math.PI) + 3 * Math.sin(age * 3),
      size, Math.round(yaw * 32) / 32, 0, age % 3.8 > 3.64);
  }
  return { canvas: ctx.canvas, draw, colour };
}

export function completionPanel(state: Progress, cue: (sound: CompletionCue) => void,
  accept: (wear: boolean) => void, unlock?: () => void) {
  const id = state.completions[0], reveal = revealTime(id);
  const { canvas, draw, colour } = scene(id, reveal);
  const { clear, total } = completionProgress(state.book, id);
  const controls = h('div', { class: 'sk-gift-choice' });
  const prize = h('p', { 'aria-live': 'polite' }, 'New model');
  const panel = h('div', { class: 'sk-panel sk-reunion sk-completion' },
    h('div', { class: 'sk-world' }, clear + ' / ' + total + ' levels'),
    h('h2', { id: 'sk-title' }, completionName(id) + ' complete'), canvas, prize, controls);
  panel.style.setProperty('--tint', colour);
  canvas.setAttribute('aria-hidden', 'true');
  return celebrate({
    panel, controls, canvas, draw, reveal, accept, unlock,
    start: () => cue('gather'),
    present() {
      prize.replaceChildren('New model', h('strong', {}, models[id].name));
      cue('reveal');
    },
  });
}
