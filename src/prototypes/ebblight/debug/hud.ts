// Debug HUD (ENGINE.md 6.1): frame-time graph and counters, and the phone bench of 6.2
// (`#/ebblight?debug=1&bench=600`: it runs the bench in the busiest room and shows the table with
// a labelled Copy button). Owner: debug and capture (assignment 12); round 2 RR5 is lane U's.
// Browser only. A DOM panel beside the picture, never drawn on the canvas (art bible section 10).
// On a phone (RR5) the panel is sized to the screen and scrolls inside itself; Run bench and Copy
// come first, then the result; it never reaches Pause (it ends left of it or above it).
import { Activity, Check, Copy, Gauge } from 'lucide';
import { h, useStyles } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon, setIcon } from '../../../lib/icon';
import type { Game } from '../contracts';
import type { BenchFull } from './capture';
import css from './hud.css?inline';

const PHASES = ['low slack', 'flood', 'high slack', 'ebb'];
const GRAPH_W = 120, GRAPH_H = 24;

export function benchTable(b: BenchFull): string {
  const f = (n: number) => n.toFixed(2).padStart(7);
  const lines = [
    `Ebblight bench: ${b.frames} frames in ${b.room}, tier ${b.tier}`,
    `renderer   ${b.renderer}`,
    `frame ms   median ${f(b.frameMs.median)}  p95 ${f(b.frameMs.p95)}  max ${f(b.frameMs.max)}`,
    `cpu ms     tick ${f(b.cpuMs.tick)}  animate ${f(b.cpuMs.animate)}  draw ${f(b.cpuMs.draw)}`,
    `           upload ${f(b.cpuMs.upload)}  render ${f(b.cpuMs.render)}`,
    `gpu ms     ${b.gpuMs ? Object.entries(b.gpuMs).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('  ') : 'no timer'}`,
    `gpu sync   median ${f(b.syncMs.median)}  p95 ${f(b.syncMs.p95)}`,
    `counts     real ${b.counts.real}  drawn ${b.counts.drawn}  abstract ${b.counts.abstract}  lamps ${b.counts.smallLamps}  dyn ${b.counts.dynPixels}  passes ${b.counts.passes}`,
    `ua         ${navigator.userAgent}`,
  ];
  return lines.join('\n');
}

export interface Hud { dispose(): void }

export function createHud(game: Game, signal: AbortSignal, runBench: (frames: number) => Promise<BenchFull>, autoBench: number): Hud {
  useStyles(css, signal);
  const graph = h('canvas', { class: 'eb-hud-graph', width: GRAPH_W, height: GRAPH_H, 'aria-hidden': 'true' });
  const stats = h('dl', { class: 'eb-hud-stats' });
  const status = h('p', { class: 'eb-hud-status', role: 'status', 'aria-live': 'polite' });
  const table = h('pre', { class: 'eb-hud-table', hidden: true, tabindex: 0, 'aria-label': 'Bench results' });
  const benchBtn = h('button', { class: 'eb-hud-btn', type: 'button' }, icon(Gauge), 'Run bench');
  const copyBtn = h('button', { class: 'eb-hud-btn', type: 'button', disabled: true }, icon(Copy), 'Copy');
  const panel = h('div', { class: 'eb-hud-panel', id: 'eb-hud-panel', hidden: true, role: 'region', 'aria-label': 'Debug HUD' },
    h('div', { class: 'eb-hud-row' }, benchBtn, copyBtn), status, table, graph, stats);
  const toggle = h('button', { class: 'eb-hud-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'eb-hud-panel' },
    icon(Activity), 'Debug HUD');
  const root = h('div', { class: 'eb-hud' }, toggle, panel);
  const host = game.shell.canvas.closest<HTMLElement>('.eb') ?? document.body;
  host.append(root);

  // RR5: keep the panel inside the game's box and off Pause. Pause to the right (landscape): the
  // panel ends left of it. Pause below (portrait): the panel ends above it. The panel scrolls.
  const fitPanel = () => {
    const box = host.getBoundingClientRect();
    const pause = host.querySelector<HTMLElement>('.eb-pause');
    const p0 = pause?.checkVisibility() ? pause.getBoundingClientRect() : null;
    // Pause at the top of the left gutter (compact landscape on a short screen): start under it.
    root.style.top = p0 && p0.left - box.left < 120 && p0.top - box.top < 120 ? `${Math.round(p0.bottom - box.top + 8)}px` : '';
    const r = root.getBoundingClientRect();
    const pr = panel.getBoundingClientRect();
    const pb = p0;
    let maxW = box.right - r.left - 8, maxH = box.bottom - pr.top - 8;
    if (pb && pb.top < r.top + 120 && pb.left - r.left - 8 >= 240) maxW = Math.min(maxW, pb.left - r.left - 8);
    else if (pb && pb.top > pr.top) maxH = Math.min(maxH, pb.top - pr.top - 8);
    root.style.maxWidth = `${Math.max(160, Math.min(360, maxW))}px`;
    panel.style.maxHeight = `${Math.max(120, maxH)}px`;
  };
  const ro = new ResizeObserver(fitPanel);
  ro.observe(host);
  addEventListener('resize', fitPanel, { signal });

  const open = (on: boolean) => {
    panel.hidden = !on;
    toggle.setAttribute('aria-expanded', String(on));
    fitPanel();
  };
  toggle.addEventListener('click', () => open(panel.hidden !== false), { signal });
  // Escape closes the HUD first and goes no further (RR8: the innermost thing first).
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); e.preventDefault(); open(false); toggle.focus(); }
  }, { signal });

  let result = '';
  status.textContent = 'Run the bench to fill the table; Copy works once it has run.';
  const doBench = async (frames: number) => {
    setBusy(benchBtn, true);
    status.textContent = `Running the bench: ${frames} frames…`;
    try {
      const b = await runBench(frames);
      result = benchTable(b);
      table.textContent = result;
      table.hidden = false;
      copyBtn.disabled = false;
      fitPanel();
      status.textContent = `Bench done in ${b.room}: median frame ${b.frameMs.median.toFixed(1)} ms.`;
    } catch (err) {
      status.textContent = `The bench failed: ${err instanceof Error ? err.message : String(err)}. Try Run bench again.`;
    } finally {
      setBusy(benchBtn, false);
    }
  };
  benchBtn.addEventListener('click', () => { void doBench(autoBench > 0 ? autoBench : 600); }, { signal });
  copyBtn.addEventListener('click', () => {
    const done = () => { setIcon(copyBtn, Check); status.textContent = 'Bench table copied.'; setTimeout(() => setIcon(copyBtn, Copy), 1500); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(result).then(done, () => { selectTable(); });
    else selectTable();
  }, { signal });
  const selectTable = () => {
    const r = document.createRange();
    r.selectNodeContents(table);
    const s = getSelection();
    s?.removeAllRanges(); s?.addRange(r);
    status.textContent = 'Copying is blocked here: the table is selected, copy it by hand.';
  };

  // counters and the frame-time graph
  const g = graph.getContext('2d')!;
  const times = new Float32Array(GRAPH_W);
  let head = 0, last = -1, raf = 0, nextText = 0;
  const setStats = () => {
    const s = game.stats();
    const rows: [string, string][] = [
      ['fps', s.fps.toFixed(0)], ['tick', String(s.tick)], ['room', s.room], ['tier', s.tier],
      ['tide', `${s.tide.t.toFixed(1)} s, ${PHASES[s.tide.phase] ?? s.tide.phase}`],
      ['ms tick / draw / render', `${s.ms.tick.toFixed(2)} / ${s.ms.draw.toFixed(2)} / ${s.ms.render.toFixed(2)}`],
      ['creatures real / abstract', `${s.counts.real} / ${s.counts.abstract}`],
      ['dyn px, lamps', `${s.counts.dynPixels}, ${s.counts.smallLamps}`],
    ];
    stats.replaceChildren(...rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
  };
  const onFrame = (now: number) => {
    raf = requestAnimationFrame(onFrame);
    if (last >= 0) { times[head] = now - last; head = (head + 1) % GRAPH_W; }
    last = now;
    if (panel.hidden) return;
    g.fillStyle = '#0a1016';
    g.fillRect(0, 0, GRAPH_W, GRAPH_H);
    g.fillStyle = '#3d5254';
    g.fillRect(0, GRAPH_H - Math.round((16.7 / 50) * GRAPH_H), GRAPH_W, 1);   // the 60 Hz line
    for (let i = 0; i < GRAPH_W; i++) {
      const t = times[(head + i) % GRAPH_W];
      const hgt = Math.min(GRAPH_H, Math.round((t / 50) * GRAPH_H));
      g.fillStyle = t > 33.4 ? '#ff3f6c' : t > 17.5 ? '#ffb44a' : '#66dc78';
      g.fillRect(i, GRAPH_H - hgt, 1, hgt);
    }
    if (now >= nextText) { setStats(); nextText = now + 250; }
  };
  raf = requestAnimationFrame(onFrame);

  if (autoBench > 0) {
    open(true);
    void game.ready.then(() => { if (!signal.aborted) void doBench(autoBench); });
  }

  const dispose = () => { cancelAnimationFrame(raf); ro.disconnect(); root.remove(); };
  signal.addEventListener('abort', dispose, { once: true });
  return { dispose };
}
