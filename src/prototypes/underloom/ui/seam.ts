/**
 * How a big fight is going: a seam along the bottom of the screen that comes undone from the right. A knot is tied in it wherever the fight
 * will change. Stitches just lost stay a moment, pale, and then drop. Parted friends, it is tied off in a bow; won, the thread is pulled out.
 */
import { h } from '../../../lib/dom';
import type { Events, Game } from '../game/types';
import { ink, pen } from './pix';
import { still } from './still';

const N = 40,
  STEP = 5,
  W = N * STEP + 14,
  H = 24,
  MID = 12,
  X0 = 7;
const LINGER = 0.5,
  SHADE = 'rgb(15 12 9 / 0.45)';

export function makeSeam(host: HTMLElement, game: Game) {
  const p = pen(W, H),
    name = h('p', { class: 'ul-seam-name' }),
    el = h('div', { class: 'ul-seam', role: 'img' }, name, p.canvas);
  host.append(el);
  let on: Events['boss'] | null = null,
    /** 0..1 sewn in, as it is first shown; and how much of it is still there. */
    sewn = 0,
    left = 1,
    /** Trails behind `left`: what has just gone. */
    pale = 1,
    paleT = 0,
    loose = 0,
    tug = 0,
    /** The whole seam jumps, by as much as was pulled out of it. */
    jolt = 0,
    dy = 0,
    clock = 0,
    /** Seconds since the end of it, and what kind. */
    over = -1,
    drawn = '';
  const falling: { x: number; y: number; v: number; s: number }[] = [];

  const off = game.bus.on('boss', (e) => {
    if (e.state === 'wakes') return;
    if (!on || on.id !== e.id) {
      if (e.state !== 'fight' && e.state !== 'turns' && e.state !== 'open') return;
      sewn = still.matches ? 1 : 0;
      left = pale = 1;
      over = -1;
      falling.length = 0;
      name.textContent = e.name;
      drawn = '';
    }
    on = e;
    if (e.hp < left) {
      if (paleT <= 0) pale = left;
      paleT = LINGER;
      // By the size of it, on the frame of the blow: a scratch twitches the end, a good one shakes the seam.
      const n = (left - e.hp) * N;
      tug = Math.max(tug, Math.min(1, 0.2 + n * 1.2));
      jolt = Math.max(jolt, Math.min(1, n));
    }
    left = e.hp;
    if (e.state === 'beaten' || e.state === 'settled' || e.state === 'lost') over = 0;
    el.setAttribute('aria-label', `${e.name}. ${e.state === 'beaten' ? 'Undone' : e.state === 'settled' ? 'Settled' : `${Math.ceil(left * 100)} percent of the seam left`}.`);
  });

  // Everything has been put up afresh, and whoever it was is not there.
  const gone = game.bus.on('area', () => (on = null));

  function draw() {
    p.clear();
    const e = on!,
      done = e.state === 'beaten' ? over / 0.9 : 0,
      upto = Math.min(sewn, left) * N * (1 - Math.min(1, done)),
      ghost = Math.min(sewn, pale) * N;
    // two edges of cloth. They part where nothing holds them.
    const part = (x: number) => {
      const free = Math.max(0, (x - X0) / STEP - upto);
      return Math.min(5, free * free * 0.05 + free * 0.18) + loose;
    };
    const shown = Math.round(W * Math.min(1, sewn * 1.15 + 0.05));
    for (let x = 0; x < shown; x++) {
      const g = Math.round(part(x)),
        fray = (x * 7) % 5 === 0 ? 1 : 0;
      for (const s of [-1, 1]) {
        const edge = MID + (s < 0 ? -1 - g : g);
        p.dot(x, edge - s, ink.void);
        p.dot(x, edge, x % 3 ? '#5d5140' : '#74664f');
        for (let k = 1; k < 5; k++) p.dot(x, edge + s * k, (x + k) % 2 ? ink.cloth3 : ink.cloth2);
        p.dot(x, edge + s * 5, fray ? ink.cloth3 : ink.void);
        // Its shadow is painted, not a CSS filter: Chromium builds the shader for one of those the first time it is shown, which stopped every great fight for a tenth of a second.
        p.dot(x, edge + s * (fray ? 7 : 6), SHADE);
        if (!fray) continue;
        p.dot(x, edge + s * 6, ink.void);
      }
    }
    const stitch = (i: number, color: string, dark: string, y = 0, out = 0) => {
      const x = X0 + i * STEP,
        g = Math.round(out + loose * 1.4 + (loose > 0.4 && !still.matches ? Math.sin(clock * 9 + i) * 0.5 : 0));
      for (let k = 0; k < 5; k++) {
        const w = k - 2;
        p.box(x + k, MID - 1 + w + (w < 0 ? -g : g) + y, 1, 2, ink.void);
      }
      for (let k = 0; k < 5; k++) {
        const w = k - 2;
        p.dot(x + k, MID - 1 - w + (w > 0 ? -g : g) + y, dark);
        p.dot(x + k, MID - 1 + w + (w < 0 ? -g : g) + y, color);
      }
    };
    for (let i = Math.ceil(upto); i < ghost; i++) stitch(i, '#8d8166', '#5f5644');
    for (let i = 0; i < upto; i++) {
      // The last one still in is half out by as much as is gone of it, and pales as it is pulled.
      const out = i + 1 > upto && upto < N ? 1 - (upto - i) : 0,
        hot = tug > 0.35 && i > upto - 1 - tug * 3;
      stitch(i, hot ? '#fffbea' : ink.bone, hot ? '#f0d79a' : '#b3a686', 0, out * 2.4);
    }
    // the end that has come loose, and jumps when it is pulled
    if (upto > 0 && upto < N && sewn >= 1) {
      let x = X0 + upto * STEP,
        y = MID;
      for (let i = 0; i < 16; i++) {
        p.box(Math.round(x), Math.round(y), 2, 2, ink.void);
        p.dot(Math.round(x), Math.round(y), i % 4 === 3 ? '#b3a686' : ink.bone);
        x += 1;
        y += Math.sin(i * 0.55 + (still.matches ? 0 : clock * 3) + tug * 5) * (0.5 + tug * 0.6);
      }
    }
    for (const n of e.notches) {
      const i = n * N;
      if (i > upto) continue;
      const x = X0 + i * STEP;
      p.disc(x, MID, 4, ink.void);
      p.disc(x, MID, 3, ink.bone);
      p.box(x - 1, MID - 1, 2, 2, '#a89b7b');
    }
    for (const f of falling) p.art(Math.round(f.x), Math.round(f.y), ['#...#', '.#.#.', '..#..'], { '#': f.s > 0.5 ? '#8d8166' : '#b3a686' });
    if (e.state === 'settled') {
      const x = X0 + upto * STEP + 4,
        k = Math.min(1, over / 0.4);
      for (const s of [-1, 1]) {
        p.disc(x + s * 5 * k, MID - 1, 3.6 * k, ink.void);
        p.disc(x + s * 5 * k, MID - 1, 2.8 * k, ink.bone, 1.2);
        p.line(x, MID + 1, x + s * 4 * k, MID + 7 * k, ink.bone);
      }
      p.box(x - 1, MID - 2, 3, 3, ink.bone);
    }
  }
  return {
    el,
    get on() {
      return !!on;
    },
    scale(px: number) {
      p.canvas.style.width = W * px + 'px';
      p.canvas.style.height = H * px + 'px';
      el.style.width = W * px + 'px';
    },
    update(dt: number, hidden: boolean) {
      // walked away from, or gone: nothing says so, but the room has changed
      el.classList.toggle('is-in', !!on && !hidden && over < 1.6);
      if (!on) return;
      clock += dt;
      sewn = Math.min(1, sewn + dt / 0.8);
      tug = Math.max(0, tug - dt * 4);
      jolt = Math.max(0, jolt - dt * 5);
      const y = still.matches ? 0 : Math.round(3 * jolt * Math.cos(jolt * 9));
      if (y !== dy) p.canvas.style.translate = `0 ${(dy = y)}px`;
      loose += ((on.state === 'open' ? 1 : 0) - loose) * (1 - Math.exp(-dt * 9));
      if (paleT > 0 && (paleT -= dt) <= 0) {
        for (let i = Math.floor(pale * N) - 1; i >= Math.ceil(left * N); i--) falling.push({ x: X0 + i * STEP, y: MID - 1, v: -14 - (i % 4) * 6, s: (i % 3) / 2 });
        pale = left;
      }
      for (let i = falling.length; i--; ) {
        const f = falling[i];
        f.v += dt * 150;
        f.y += f.v * dt;
        if (f.y > H + 4) falling.splice(i, 1);
      }
      if (over >= 0 && (over += dt) > 2.2) {
        on = null;
        over = -1;
        return;
      }
      // only paint what has changed
      const key = `${left} ${pale} ${sewn} ${on.state} ${loose.toFixed(1)} ${falling.length}`;
      if (key === drawn && !falling.length && !tug && over < 0 && still.matches) return;
      drawn = key;
      draw();
    },
    dispose() {
      off();
      gone();
      el.remove();
    },
  };
}
