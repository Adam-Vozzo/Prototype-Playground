// 2D marks over the canvas (ENGINE.md 6.1): nav, senses, ids, abstract world, light, water.
// Owner: debug and capture (assignment 12). Browser only. Drawn on the shell's second canvas
// (W x H, stacked on the game canvas), never in the game's shaders. Hidden when every mark is off.
import { COLS, H, LINE_ABOVE, LINE_NONE, MAP_COLS, MAP_ROWS, ROWS, TILE, W, type Game, type SpeciesName } from '../contracts';
import { roomAt } from './capture';

export interface OverlayOpts { nav: boolean; senses: boolean; ids: boolean; abstract: boolean; light: boolean; water: boolean }
export const NO_OVERLAY: OverlayOpts = { nav: false, senses: false, ids: false, abstract: false, light: false, water: false };

const SPECIES_COLOUR: Record<SpeciesName, string> = {
  player: '#ffb44a', float: '#66dc78', stud: '#b9f79a', turnkey: '#ff3f6c', lintel: '#ff3f6c', shutter: '#ff3f6c', caisson: '#8cdbe4',
};
const NODE_COLOUR: Record<string, string> = { exit: '#e0fbff', den: '#dc8a45', site: '#66dc78', home: '#ccd3b8', water: '#30808c' };

// 3 x 5 digits, one row per 3 bits (top row first)
const DIGITS = [
  0o75557, 0o22222, 0o71747, 0o71717, 0o55711, 0o74717, 0o74757, 0o71111, 0o75757, 0o75717,
];

function digits(g: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string): void {
  g.fillStyle = '#04060a';
  g.fillRect(x - 1, y - 1, text.length * 4 + 1, 7);
  g.fillStyle = colour;
  for (let i = 0; i < text.length; i++) {
    const d = text.charCodeAt(i) - 48;
    if (d < 0 || d > 9) continue;
    const bits = DIGITS[d];
    for (let r = 0; r < 5; r++) {
      const row = (bits >> ((4 - r) * 3)) & 7;
      for (let c = 0; c < 3; c++) if (row & (4 >> c)) g.fillRect(x + i * 4 + c, y + r, 1, 1);
    }
  }
}

export interface Overlay {
  readonly opts: OverlayOpts;
  set(o: Partial<OverlayOpts>): void;
  draw(): void;
}

export function createOverlay(game: Game): Overlay {
  const canvas = game.shell.overlay;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d')!;
  const opts: OverlayOpts = { ...NO_OVERLAY };
  const any = () => opts.nav || opts.senses || opts.ids || opts.abstract || opts.light || opts.water;

  const draw = () => {
    canvas.hidden = !any();
    g.clearRect(0, 0, W, H);
    if (!any()) return;
    const env = game.sim.env, v = env.view, st = env.store;
    const ox = v.ox, oy = v.oy;
    g.imageSmoothingEnabled = false;

    if (opts.light) {
      // all light on each 4 px cell, as a grey dot whose size follows the light
      for (let y = 2; y < H; y += 4) for (let x = 2; x < W; x += 4) {
        const l = env.light.at(ox + x, oy + y);
        if (!(l > 0.02)) continue;
        const k = Math.min(1, l);
        g.fillStyle = `rgba(255,236,176,${(0.25 + 0.6 * k).toFixed(2)})`;
        const s = k > 0.5 ? 2 : 1;
        g.fillRect(x - (s >> 1), y - (s >> 1), s, s);
      }
    }

    if (opts.water) {
      const rw = env.water.room(v.room);
      g.fillStyle = 'rgba(48,128,140,0.35)';
      for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
        if (rw.body[ty * COLS + tx]) g.fillRect(tx * TILE, ty * TILE, TILE, 1);
      }
      g.fillStyle = '#e0fbff';
      for (let x = 0; x < W; x++) {
        const ly = rw.lineY[x];
        if (ly === LINE_NONE) continue;
        if (ly === LINE_ABOVE) { g.fillRect(x, 0, 1, 1); continue; }
        if (ly >= 0 && ly < H) g.fillRect(x, ly, 1, 1);
        if (rw.wet[x]) { g.fillStyle = 'rgba(140,219,228,0.5)'; g.fillRect(x, Math.max(0, ly - rw.wet[x]), 1, 1); g.fillStyle = '#e0fbff'; }
      }
    }

    if (opts.nav) {
      const nodes = env.nav.nodes;
      g.strokeStyle = 'rgba(224,251,255,0.5)';
      g.lineWidth = 1;
      for (const n of nodes) {
        const x = n.tx * TILE - ox + 2.5, y = n.ty * TILE - oy + 2.5;
        if (n.link >= 0 && nodes[n.link]) {
          const m = nodes[n.link];
          g.beginPath(); g.moveTo(x, y); g.lineTo(m.tx * TILE - ox + 2.5, m.ty * TILE - oy + 2.5); g.stroke();
        }
        if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
        g.fillStyle = NODE_COLOUR[n.kind] ?? '#ffffff';
        g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
      }
    }

    // creatures in the visible room
    const defs = env.species.defs;
    for (let i = 0; i < st.high; i++) {
      if (!st.alive[i]) continue;
      const wx = i === 0 ? env.player.wx : st.x[i], wy = i === 0 ? env.player.wy : st.y[i];
      if (roomAt(wx, wy) !== v.room) continue;
      const x = Math.round(wx - ox), y = Math.round(wy - oy);
      const name: SpeciesName = i === 0 ? 'player' : (defs[st.species[i]]?.name ?? 'float');
      const col = SPECIES_COLOUR[name];
      if (opts.senses) {
        const r = i === 0 ? 16 + 40 * env.player.glow : Math.max(6, defs[st.species[i]]?.radius ?? 8) * 3;
        g.strokeStyle = col;
        g.globalAlpha = 0.6;
        g.beginPath(); g.arc(x + 0.5, y + 0.5, r, 0, Math.PI * 2); g.stroke();
        const t = st.target[i];
        if (i > 0 && t >= 0 && st.alive[t]) {
          g.beginPath(); g.moveTo(x + 0.5, y + 0.5); g.lineTo(st.x[t] - ox + 0.5, st.y[t] - oy + 0.5); g.stroke();
        }
        if (i > 0) {   // need bars: hunger, fear, rest
          g.globalAlpha = 1;
          g.fillStyle = '#dc8a45'; g.fillRect(x - 4, y + 6, Math.round(8 * st.hunger[i]), 1);
          g.fillStyle = '#ff3f6c'; g.fillRect(x - 4, y + 7, Math.round(8 * st.fear[i]), 1);
          g.fillStyle = '#8cdbe4'; g.fillRect(x - 4, y + 8, Math.round(8 * st.rest[i]), 1);
        }
        g.globalAlpha = 1;
      }
      if (opts.ids) digits(g, String(i), x + 4, y - 9, col);
    }

    if (opts.abstract) {
      // the whole map in the top-left corner: 12 rooms, 16 x 9 px each, a dot per record
      const cw = 16, chh = 9, mx = 2, my = 2;
      g.fillStyle = 'rgba(4,6,10,0.85)';
      g.fillRect(mx - 1, my - 1, MAP_COLS * cw + 2, MAP_ROWS * chh + 2);
      for (let r = 0; r < MAP_COLS * MAP_ROWS; r++) {
        const cx = mx + (r % MAP_COLS) * cw, cy = my + Math.floor(r / MAP_COLS) * chh;
        g.strokeStyle = r === v.room ? '#ffb44a' : '#3d5254';
        g.strokeRect(cx + 0.5, cy + 0.5, cw - 1, chh - 1);
      }
      for (let i = 0; i < st.high; i++) {
        if (!st.alive[i]) continue;
        const wx = i === 0 ? env.player.wx : st.x[i], wy = i === 0 ? env.player.wy : st.y[i];
        const name: SpeciesName = i === 0 ? 'player' : (defs[st.species[i]]?.name ?? 'float');
        g.fillStyle = SPECIES_COLOUR[name];
        g.globalAlpha = i === 0 || st.real[i] ? 1 : 0.6;
        g.fillRect(mx + Math.floor((wx / (W * MAP_COLS)) * cw * MAP_COLS), my + Math.floor((wy / (H * MAP_ROWS)) * chh * MAP_ROWS), 1, 1);
      }
      g.globalAlpha = 1;
    }
  };

  return {
    opts,
    set(o) { Object.assign(opts, o); draw(); },
    draw,
  };
}
