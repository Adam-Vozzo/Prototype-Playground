// 2D marks over the canvas (ENGINE.md 6.1): nav, senses, ids, abstract world, light, water.
// Owner: debug and capture (assignment 12). Browser only. Drawn on the shell's second canvas
// (W x H, stacked on the game canvas), never in the game's shaders. Hidden when every mark is off.
import { COLS, H, LINE_ABOVE, LINE_NONE, MAP_COLS, MAP_ROWS, ROWS, SPECIES, SPECIES_COUNT, TILE, W, type Game, type SpeciesName } from '../contracts';
import { awarenessOf, roomAt } from './capture';

export interface OverlayOpts { nav: boolean; senses: boolean; ids: boolean; abstract: boolean; light: boolean; water: boolean }
export const NO_OVERLAY: OverlayOpts = { nav: false, senses: false, ids: false, abstract: false, light: false, water: false };

const SPECIES_COLOUR: Record<SpeciesName, string> = {
  player: '#ffb44a', float: '#66dc78', stud: '#b9f79a', turnkey: '#ff3f6c', lintel: '#ff3f6c', shutter: '#ff3f6c', caisson: '#8cdbe4',
};
const NODE_COLOUR: Record<string, string> = { exit: '#e0fbff', den: '#dc8a45', site: '#66dc78', home: '#ccd3b8', water: '#30808c', roost: '#ff3f6c', perch: '#a8b0c8' };
/** Sense marks: a fresh sense() (within this many ticks) is drawn bright, an older one dim. */
const FRESH = 30;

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

  /** Round 2 (EB6): what creature i's last sense() found (SimEnv.trace), and what it is doing.
   *  The Lintel: its sight cone (two edges and the far arc, range px), a line to the creature it is
   *  most aware of with that awareness as a bar (0..1.4; the 0.3, 0.7 and 1.0 thresholds ticked).
   *  Every species: a cross where the loudest sound it heard was (arm = loudness), a line to the
   *  creature whose pressure or shade it felt. Under the animal: its behaviour number (b, the
   *  species' own list) and need bars (hunger, fear, rest). The player: its lamp radius.
   *  Marks from a sense older than FRESH ticks are dim. Nothing here is read by the sim. */
  const senses = (i: number, x: number, y: number, col: string) => {
    const env = game.sim.env, st = env.store, tr = env.trace, ox = env.view.ox, oy = env.view.oy;
    g.lineWidth = 1;
    if (i === 0) {
      g.strokeStyle = col; g.globalAlpha = 0.5;
      g.beginPath(); g.arc(x + 0.5, y + 0.5, 16 + 40 * env.player.glow, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1;
      return;
    }
    const age = tr.tick[i] < 0 ? Infinity : env.tick - tr.tick[i];
    const k = age <= FRESH ? 1 : age < Infinity ? 0.45 : 0;
    if (k > 0) {
      g.globalAlpha = 0.75 * k;
      if (tr.range[i] > 0) {                          // the sight cone
        const r = tr.range[i], ax = tr.axisX[i], ay = tr.axisY[i];
        const a0 = Math.atan2(ay, ax), half = tr.coneCos[i] <= -1 ? Math.PI : Math.acos(Math.max(-1, Math.min(1, tr.coneCos[i])));
        g.strokeStyle = '#8cdbe4';
        g.beginPath();
        if (half >= Math.PI - 1e-3) g.arc(x + 0.5, y + 0.5, r, 0, Math.PI * 2);
        else {
          g.moveTo(x + 0.5, y + 0.5); g.lineTo(x + 0.5 + Math.cos(a0 - half) * r, y + 0.5 + Math.sin(a0 - half) * r);
          g.arc(x + 0.5, y + 0.5, r, a0 - half, a0 + half);
          g.lineTo(x + 0.5, y + 0.5);
        }
        g.stroke();
      }
      const seen = tr.seen[i];
      if (seen >= 0 && (seen === 0 || st.alive[seen])) {   // what it is most aware of
        const sx = (seen === 0 ? env.player.wx : st.x[seen]) - ox, sy = (seen === 0 ? env.player.wy : st.y[seen]) - oy;
        const a = tr.seenA[i];
        g.strokeStyle = a >= 1 ? '#ff3f6c' : a >= 0.7 ? '#ffb44a' : a >= 0.3 ? '#e0fbff' : '#3d5254';
        g.beginPath(); g.moveTo(x + 0.5, y + 0.5); g.lineTo(sx + 0.5, sy + 0.5); g.stroke();
        g.globalAlpha = k;
        g.fillStyle = '#04060a'; g.fillRect(x - 8, y - 14, 15, 3);
        g.fillStyle = g.strokeStyle; g.fillRect(x - 7, y - 13, Math.round(Math.min(1.4, a) * 10), 1);
        g.fillStyle = '#e0fbff'; for (const t of [0.3, 0.7, 1.0]) g.fillRect(x - 7 + Math.round(t * 10), y - 14, 1, 1);
      }
      // round 3 (EB6): its awareness of the player from its own memory (the ghost for id 0), drawn
      // whatever it is most aware of: an amber dotted line to the player and an amber bar over the
      // strongest-target bar (0..1.4, the same ticks), so a Float in view no longer hides the player
      const pa = awarenessOf(game, i, 0);
      if (pa > 0 && env.player.alive) {
        const px = env.player.wx - ox, py = env.player.wy - oy;
        g.globalAlpha = 0.8 * k; g.strokeStyle = '#ffb44a';
        g.setLineDash([2, 2]);
        g.beginPath(); g.moveTo(x + 0.5, y + 0.5); g.lineTo(px + 0.5, py + 0.5); g.stroke();
        g.setLineDash([]);
        g.globalAlpha = k;
        g.fillStyle = '#04060a'; g.fillRect(x - 8, y - 18, 15, 3);
        g.fillStyle = '#ffb44a'; g.fillRect(x - 7, y - 17, Math.max(1, Math.round(Math.min(1.4, pa) * 10)), 1);
        g.fillStyle = '#e0fbff'; for (const t of [0.3, 0.7, 1.0]) g.fillRect(x - 7 + Math.round(t * 10), y - 18, 1, 1);
      }
      if (tr.heard[i] > 0) {                          // the loudest sound since its last sense
        const hx = Math.round(tr.heardX[i] - ox), hy = Math.round(tr.heardY[i] - oy);
        const arm = Math.max(1, Math.min(6, Math.round(tr.heard[i] * 6)));
        g.globalAlpha = 0.9 * k; g.fillStyle = '#ffe08a';
        g.fillRect(hx - arm, hy, arm * 2 + 1, 1); g.fillRect(hx, hy - arm, 1, arm * 2 + 1);
        g.globalAlpha = 0.35 * k; g.strokeStyle = '#ffe08a';
        g.beginPath(); g.moveTo(x + 0.5, y + 0.5); g.lineTo(hx + 0.5, hy + 0.5); g.stroke();
      }
      const felt = tr.felt[i];
      if (felt >= 0 && (felt === 0 || st.alive[felt])) {   // pressure or shade, and who set it off
        const fx = (felt === 0 ? env.player.wx : st.x[felt]) - ox, fy = (felt === 0 ? env.player.wy : st.y[felt]) - oy;
        g.globalAlpha = 0.8 * k; g.strokeStyle = '#ff7ab0';
        g.setLineDash([1, 1]);
        g.beginPath(); g.moveTo(x + 0.5, y + 0.5); g.lineTo(fx + 0.5, fy + 0.5); g.stroke();
        g.setLineDash([]);
      }
    }
    g.globalAlpha = 1;
    digits(g, String(st.behaviour[i]), x - 1, y + 10, col);            // what it is doing
    g.fillStyle = '#dc8a45'; g.fillRect(x - 4, y + 6, Math.round(8 * st.hunger[i]), 1);
    g.fillStyle = '#ff3f6c'; g.fillRect(x - 4, y + 7, Math.round(8 * st.fear[i]), 1);
    g.fillStyle = '#8cdbe4'; g.fillRect(x - 4, y + 8, Math.round(8 * st.rest[i]), 1);
  };

  /** Round 2 (EB6): the unwatched world. In the visible room, every nav node with its census
   *  (counted Floats green, Studs lime, records of other species red, `eco.counts`, rounded) at the
   *  node; real bodies are drawn by the game itself. In the top-left corner the whole map, 12 rooms
   *  of 36 x 14 px, each with its totals: real bodies (top) and unwatched counts and records
   *  (bottom), per species colour; the visible room outlined amber. */
  const abstractWorld = () => {
    const env = game.sim.env, st = env.store, nav = env.nav, eco = env.eco, v = env.view;
    const tot = new Float32Array(MAP_COLS * MAP_ROWS * SPECIES_COUNT * 2);   // [room][species][0 real, 1 unwatched]
    for (const n of nav.nodes) for (let sp = 1; sp < SPECIES_COUNT; sp++) tot[(n.room * SPECIES_COUNT + sp) * 2 + 1] += eco.counts[n.id * SPECIES_COUNT + sp] || 0;
    for (let i = 1; i < st.high; i++) {
      if (!st.alive[i]) continue;
      const r = roomAt(st.x[i], st.y[i]);
      tot[(r * SPECIES_COUNT + st.species[i]) * 2 + (st.real[i] ? 0 : 1)]++;
    }
    // the visible room's nodes
    const recAt = new Map<number, number>();
    for (let i = 1; i < st.high; i++) if (st.alive[i] && !st.real[i]) recAt.set(st.node[i], (recAt.get(st.node[i]) ?? 0) + 1);
    for (const id of nav.table.byRoom[v.room] ?? []) {
      const n = nav.nodes[id];
      const x = n.tx * TILE - v.ox + 2, y = n.ty * TILE - v.oy + 2;
      g.fillStyle = NODE_COLOUR[n.kind] ?? '#ffffff';
      g.fillRect(x - 1, y - 1, 3, 3);
      let dy = -8;
      const cf = Math.round(eco.counts[id * SPECIES_COUNT + SPECIES.FLOAT] || 0), cs = Math.round(eco.counts[id * SPECIES_COUNT + SPECIES.STUD] || 0);
      const rec = recAt.get(id) ?? 0;
      if (cf > 0) { digits(g, String(cf), x + 3, y + dy, SPECIES_COLOUR.float); dy += 7; }
      if (cs > 0) { digits(g, String(cs), x + 3, y + dy, SPECIES_COLOUR.stud); dy += 7; }
      if (rec > 0) digits(g, String(rec), x + 3, y + dy, SPECIES_COLOUR.lintel);
    }
    // the map
    const cw = 36, chh = 14, mx = 2, my = 2;
    g.fillStyle = 'rgba(4,6,10,0.88)';
    g.fillRect(mx - 1, my - 1, MAP_COLS * cw + 2, MAP_ROWS * chh + 2);
    const order: SpeciesName[] = ['float', 'stud', 'lintel'];
    for (let r = 0; r < MAP_COLS * MAP_ROWS; r++) {
      const cx = mx + (r % MAP_COLS) * cw, cy = my + Math.floor(r / MAP_COLS) * chh;
      g.strokeStyle = r === v.room ? '#ffb44a' : '#3d5254';
      g.strokeRect(cx + 0.5, cy + 0.5, cw - 1, chh - 1);
      for (let k = 0; k < 2; k++) {
        let px = cx + 2;
        for (const name of order) {
          const sp = SPECIES[name.toUpperCase() as 'FLOAT' | 'STUD' | 'LINTEL'];
          const n = Math.round(tot[(r * SPECIES_COUNT + sp) * 2 + k]);
          if (n <= 0) continue;
          const t = String(Math.min(99, n));
          digits(g, t, px, cy + 2 + k * 6, SPECIES_COLOUR[name]);
          px += t.length * 4 + 3;
        }
      }
    }
  };

  const draw = () => {
    game.sim.env.trace.on = opts.senses;          // the sim's env is new after a reset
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
      if (opts.senses) senses(i, x, y, col);
      if (opts.ids) digits(g, String(i), x + 4, y - 9, col);
    }

    if (opts.abstract) abstractWorld();
  };

  return {
    opts,
    set(o) { Object.assign(opts, o); game.sim.env.trace.on = opts.senses; draw(); },
    draw,
  };
}
