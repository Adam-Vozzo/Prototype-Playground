// STUB(foundation): replace this file
// Owner: interface (assignment 11). `Shell`: stage, canvas fit, boot status, failure, pause
// menu, settings. The stub has the stage, the W x H canvas scaled by whole device pixels
// (pixel-room's fit()), a hidden overlay canvas, the narrated status line and the failure
// state. No pad, no pause menu yet. `input` is passed in because it is built by player/input.ts
// (another owner) in index.ts.
import { MonitorX } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import { H, W, type InputSource, type Shell } from '../contracts';

export function createShell(root: HTMLElement, signal: AbortSignal, input: InputSource): Shell {
  const canvas = h('canvas', { class: 'eb-canvas', width: W, height: H, 'aria-label': 'Ebblight game view' });
  const overlay = h('canvas', { class: 'eb-overlay', width: W, height: H, hidden: true, 'aria-hidden': 'true' });
  const status = h('p', { class: 'eb-status', role: 'status', 'aria-live': 'polite' });
  const frame = h('div', { class: 'eb-frame' }, canvas, overlay);
  const stage = h('div', { class: 'eb-stage' }, frame, status);
  const wrap = h('div', { class: 'eb' }, stage);
  root.append(wrap);

  const fit = () => {
    const r = stage.getBoundingClientRect();
    const dpr = devicePixelRatio || 1;
    const k = Math.floor(Math.min((r.width * dpr) / W, (r.height * dpr) / H));
    const s = k >= 1 ? k / dpr : Math.min(r.width / W, r.height / H);
    frame.style.width = `${W * s}px`;
    frame.style.height = `${H * s}px`;
  };
  const ro = new ResizeObserver(fit);
  ro.observe(stage);
  signal.addEventListener('abort', () => { ro.disconnect(); wrap.remove(); }, { once: true });

  const shell: Shell = {
    canvas, overlay, input,
    status(text) {
      status.hidden = text === null;
      status.replaceChildren(text ?? '');
    },
    fail(message) {
      status.hidden = false;
      status.classList.add('is-error');
      status.replaceChildren(icon(MonitorX, 24), h('span', {}, message));
    },
    setPaused(on) { wrap.classList.toggle('is-paused', on); },
    setGlow(g) { void g; },
    onPause: null,
    onSetting: null,
  };
  return shell;
}
