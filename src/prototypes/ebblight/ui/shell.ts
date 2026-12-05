// The interface shell (ENGINE.md section 7 assignment 11; contract 13 `Shell`; RULINGS R8;
// CREATURES.md 3.4; ART_BIBLE section 10; DESIGN.md). The DOM around the canvas: the stage, the
// W x H canvas scaled by whole device pixels (pixel-room's fit()), the debug overlay canvas, one
// narrated boot line, the failure state, the touch pad (ui/touchpad.ts), a labelled Pause and the
// pause menu (Resume, Restart, Controls, Quality, Reduced motion). Nothing is ever drawn inside
// the frame in play (ART_BIBLE 10): the boot line and the failure panel sit on the frame only
// while there is no game to see.
//
// Layout (R8). Landscape is the tuned case: the move pad sits in the left gutter and the buttons
// in the right one, both outside the picture; when a gutter (inside the safe area) is narrower
// than 132 px the picture drops a whole-pixel scale step, so in landscape the controls never
// cover the frame. Portrait: the picture full width at the top, the pad below it and one
// dismissible line, "Turn your phone sideways for a bigger picture." The pad shows on coarse
// pointers (or after the first touch, or when switched on in Controls); fine pointers get the
// key list in the left gutter instead. The same gutters hold Pause either way.
//
// Colours: K and S ramps only (style.css). Icons: Lucide through src/lib/icon.ts.
import { Check, ChevronDown, MonitorX, Pause, Play, RotateCcw, X } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon } from '../../../lib/icon';
import { H, W, type InputSource, type Shell } from '../contracts';
import { createTouchpad } from './touchpad';

/** Side gutter the pad needs in landscape (R8), CSS px inside the safe area. */
const GUTTER = 132;
/** Height the portrait dock needs below the picture: the hint row, the pad, the margins. */
const DOCK_H = 300;
const STORE_KEY = 'ebblight:ui';

type PadMode = 'auto' | 'on' | 'off';
type Quality = 'auto' | 'A' | 'B' | 'C';
interface Saved { tier: Quality; reducedMotion: boolean | null; pad: PadMode; hintDismissed: boolean }

// Restart calls `Shell.onRestart`, which core/game.ts sets (a reset with the same seed); when it
// is null (no game yet) Restart reloads the page. Pause is the shell's alone: the game's
// `onPause` stops the loop, and the sim never reads `Input.pause`.
export type UiShell = Shell;

const KEYS: readonly (readonly [string, string])[] = [
  ['Move, climb, swim', 'Arrows or WASD'],
  ['Sneak', 'hold Shift'],
  ['Jump, swim burst', 'Space or Z'],
  ['Eat', 'X or J'],
  ['Brighten (twice: flash)', 'C or K'],
  ['Dim (twice: ember)', 'V or L'],
  ['Rest in a den', 'hold Down 1 s'],
  ['Pause', 'Esc or P'],
];

function load(): Saved {
  const d: Saved = { tier: 'auto', reducedMotion: null, pad: 'auto', hintDismissed: false };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return d;
    const o = JSON.parse(raw) as Partial<Saved>;
    if (o.tier === 'auto' || o.tier === 'A' || o.tier === 'B' || o.tier === 'C') d.tier = o.tier;
    if (typeof o.reducedMotion === 'boolean') d.reducedMotion = o.reducedMotion;
    if (o.pad === 'auto' || o.pad === 'on' || o.pad === 'off') d.pad = o.pad;
    d.hintDismissed = o.hintDismissed === true;
  } catch { /* private mode or bad JSON: defaults */ }
  return d;
}

export function createShell(root: HTMLElement, signal: AbortSignal, input: InputSource): UiShell {
  const saved = load();
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch { /* ignore */ } };
  const osReduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(any-pointer: coarse)');
  let touched = false;                             // a touch was seen: the pad shows in 'auto'
  let booted = false, failed = false, paused = false;

  /* ---------- the frame ---------- */
  const canvas = h('canvas', { class: 'eb-canvas', width: W, height: H, 'aria-label': 'Ebblight game view' });
  const overlay = h('canvas', { class: 'eb-overlay', width: W, height: H, hidden: true, 'aria-hidden': 'true' });
  const statusText = h('span', {});
  const status = h('p', { class: 'eb-status', role: 'status', 'aria-live': 'polite' }, h('span', { class: 'eb-status-dot', 'aria-hidden': 'true' }), statusText);
  status.hidden = true;
  const failMsg = h('p', { class: 'eb-fail-msg' });
  const reloadBtn = h('button', { type: 'button', class: 'eb-btn eb-btn-primary' }, icon(RotateCcw), h('span', {}, 'Reload'));
  const failPanel = h('div', { class: 'eb-fail', role: 'alert', hidden: true },
    icon(MonitorX, 24),
    h('p', { class: 'eb-fail-title' }, 'The picture can’t be drawn'),
    failMsg,
    h('p', { class: 'eb-fail-hint' }, 'Reloading often brings a lost picture back. If it doesn’t, try another browser.'),
    reloadBtn,
  );
  const frame = h('div', { class: 'eb-frame' }, canvas, overlay, status, failPanel);

  /* ---------- controls ---------- */
  const pad = createTouchpad(input, signal);
  const pauseBtn = h('button', { type: 'button', class: 'eb-btn eb-pause', 'aria-keyshortcuts': 'Escape P', disabled: true },
    icon(Pause, 18), h('span', {}, 'Pause'));
  const keyList = h('dl', { class: 'eb-keys-list' });
  for (const [what, keys] of KEYS) keyList.append(h('div', {}, h('dt', {}, what), h('dd', {}, keys)));
  const keysPanel = h('section', { class: 'eb-keys', 'aria-label': 'Keys' }, h('h2', { class: 'eb-keys-title' }, 'Keys'), keyList);

  const hintClose = h('button', { type: 'button', class: 'eb-btn eb-icon-btn', 'aria-label': 'Dismiss' }, icon(X, 20));
  const hint = h('p', { class: 'eb-hint' }, h('span', {}, 'Turn your phone sideways for a bigger picture.'), hintClose);
  const hintRow = h('div', { class: 'eb-hint-row' }, hint);

  const left = h('div', { class: 'eb-side eb-side-l' });
  const right = h('div', { class: 'eb-side eb-side-r' });
  const stage = h('div', { class: 'eb-stage' }, frame, left, right, hintRow);
  const probe = h('div', { class: 'eb-inset-probe', 'aria-hidden': 'true' });

  /* ---------- the pause menu ---------- */
  const resumeBtn = h('button', { type: 'button', class: 'eb-btn eb-btn-primary eb-menu-wide' }, icon(Play, 18), h('span', {}, 'Resume'));
  const restartBtn = h('button', { type: 'button', class: 'eb-btn eb-menu-wide' }, icon(RotateCcw, 18), h('span', {}, 'Restart'));
  const restartNote = h('p', { class: 'eb-menu-note', role: 'status', 'aria-live': 'polite' });

  const helpId = 'eb-controls-help';
  const helpBtn = h('button', { type: 'button', class: 'eb-btn eb-menu-wide eb-disclose', 'aria-expanded': 'false', 'aria-controls': helpId },
    h('span', {}, 'Controls'), icon(ChevronDown, 18, 'eb-chev'));
  const helpKeys = h('dl', { class: 'eb-keys-list' });
  for (const [what, keys] of KEYS) helpKeys.append(h('div', {}, h('dt', {}, what), h('dd', {}, keys)));
  const padSwitch = h('input', { type: 'checkbox', role: 'switch', class: 'eb-switch-input' });
  const padSwitchRow = h('label', { class: 'eb-switch' }, padSwitch, h('span', { class: 'eb-switch-track', 'aria-hidden': 'true' }), h('span', {}, 'Touch pad'));
  const helpBody = h('div', { class: 'eb-disclosure-body', id: helpId, inert: true },
    h('div', { class: 'eb-disclosure-inner' },
      h('p', { class: 'eb-menu-text' }, 'Touch: drag the move pad; inside its ring you sneak. Hold it down for 1 s in a den to rest. Tap Brighten twice to flash, Dim twice for an ember.'),
      helpKeys,
      padSwitchRow,
    ),
  );
  const help = h('div', { class: 'eb-disclosure' }, helpBtn, helpBody);

  const quality = h('fieldset', { class: 'eb-seg' }, h('legend', {}, 'Quality'));
  const qualityRow = h('div', { class: 'eb-seg-row' });
  const tierRadios: Record<Quality, HTMLInputElement> = {} as Record<Quality, HTMLInputElement>;
  for (const [v, label] of [['auto', 'Auto'], ['A', 'High'], ['B', 'Medium'], ['C', 'Low']] as const) {
    const r = h('input', { type: 'radio', name: 'eb-quality', value: v, class: 'eb-seg-input' });
    tierRadios[v] = r;
    qualityRow.append(h('label', { class: 'eb-seg-opt' }, r, icon(Check, 16, 'eb-seg-check'), h('span', {}, label)));
  }
  quality.append(qualityRow);

  const motionSwitch = h('input', { type: 'checkbox', role: 'switch', class: 'eb-switch-input' });
  const motionRow = h('label', { class: 'eb-switch' }, motionSwitch, h('span', { class: 'eb-switch-track', 'aria-hidden': 'true' }), h('span', {}, 'Reduced motion'));

  const menuTitle = h('h2', { class: 'eb-menu-title', id: 'eb-menu-title' }, 'Paused');
  const menu = h('dialog', { class: 'eb-menu', 'aria-labelledby': 'eb-menu-title' },
    h('div', { class: 'eb-menu-panel' },
      menuTitle,
      h('p', { class: 'eb-menu-text' }, 'The tide waits while you’re here.'),
      resumeBtn, restartBtn, restartNote,
      help,
      quality,
      motionRow,
    ),
  );

  const wrap = h('div', { class: 'eb' }, stage, probe, menu);
  root.append(wrap);

  /* ---------- settings ---------- */
  const reducedNow = () => saved.reducedMotion ?? osReduced.matches;
  const applySettingsUi = () => {
    tierRadios[saved.tier].checked = true;
    motionSwitch.checked = reducedNow();
    wrap.classList.toggle('is-reduced', reducedNow());
    padSwitch.checked = padShown();
  };
  for (const [v, r] of Object.entries(tierRadios) as [Quality, HTMLInputElement][]) {
    r.addEventListener('change', () => {
      if (!r.checked) return;
      saved.tier = v;
      save();
      shell.onSetting?.('tier', v);
    }, { signal });
  }
  motionSwitch.addEventListener('change', () => {
    saved.reducedMotion = motionSwitch.checked;
    save();
    wrap.classList.toggle('is-reduced', motionSwitch.checked);
    shell.onSetting?.('reducedMotion', motionSwitch.checked ? 'true' : 'false');
  }, { signal });
  padSwitch.addEventListener('change', () => {
    saved.pad = padSwitch.checked ? 'on' : 'off';
    save();
    fit();
  }, { signal });
  // The game sets onSetting right after createShell returns: hand the saved choices over then.
  queueMicrotask(() => {
    if (signal.aborted) return;
    if (saved.tier !== 'auto') shell.onSetting?.('tier', saved.tier);
    if (saved.reducedMotion !== null && saved.reducedMotion !== osReduced.matches) {
      shell.onSetting?.('reducedMotion', saved.reducedMotion ? 'true' : 'false');
    }
  });

  /* ---------- layout ---------- */
  const padShown = () => saved.pad === 'on' || (saved.pad === 'auto' && (coarse.matches || touched));
  let mode: 'landscape' | 'portrait' | '' = '';
  let withPad: boolean | null = null;
  const place = (el: HTMLElement, x: number, y: number, w: number, hh: number) => {
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.width = `${Math.max(0, w)}px`;
    el.style.height = `${Math.max(0, hh)}px`;
  };
  const insets = () => {
    const cs = getComputedStyle(probe);
    const px = (v: string) => parseFloat(v) || 0;
    return { t: px(cs.paddingTop), r: px(cs.paddingRight), b: px(cs.paddingBottom), l: px(cs.paddingLeft) };
  };

  function fit() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    if (sw <= 0 || sh <= 0) return;
    const dpr = devicePixelRatio || 1;
    const ins = insets();
    const showPad = padShown();
    const nextMode = sw >= sh ? 'landscape' : 'portrait';
    if (nextMode !== mode || showPad !== withPad) {
      mode = nextMode;
      withPad = showPad;
      wrap.classList.toggle('is-landscape', mode === 'landscape');
      wrap.classList.toggle('is-portrait', mode === 'portrait');
      wrap.classList.toggle('has-pad', showPad);
      left.replaceChildren(showPad ? pad.move : keysPanel);
      right.replaceChildren(...(mode === 'landscape' ? [pauseBtn] : []), ...(showPad ? [pad.buttons] : []));
      if (mode === 'portrait') hintRow.append(pauseBtn);
      padSwitch.checked = showPad;
    }
    const showHint = mode === 'portrait' && showPad && !saved.hintDismissed;
    hint.hidden = !showHint;

    let s: number, fx: number, fy: number;
    if (mode === 'landscape') {
      const side = Math.max(ins.l, ins.r);
      const availH = sh - ins.b;
      let k = Math.floor(Math.min((sw * dpr) / W, (availH * dpr) / H));
      // R8: drop whole-pixel steps until both gutters (inside the safe area) hold the pad.
      while (k >= 1 && (sw - (W * k) / dpr) / 2 - side < GUTTER) k--;
      s = k >= 1 ? k / dpr : Math.max(0.25, Math.min((sw - 2 * (GUTTER + side)) / W, availH / H));
      const fw = W * s, fh = H * s;
      fx = Math.round((sw - fw) / 2);
      fy = Math.max(0, Math.round((availH - fh) / 2));
      place(frame, fx, fy, fw, fh);
      const gw = fx;
      place(left, ins.l, 0, gw - ins.l, availH);
      place(right, fx + fw, 0, sw - ins.r - (fx + fw), availH);
      place(hintRow, 0, 0, 0, 0);
    } else {
      const availW = sw - ins.l - ins.r;
      const availH = Math.max(H, sh - (showPad ? DOCK_H : 120) - ins.b);
      const k = Math.floor(Math.min((availW * dpr) / W, (availH * dpr) / H));
      s = k >= 1 ? k / dpr : Math.min(availW / W, availH / H);
      const fw = W * s, fh = H * s;
      fx = Math.round(ins.l + (availW - fw) / 2);
      fy = 0;
      place(frame, fx, fy, fw, fh);
      const rowH = 56;
      place(hintRow, ins.l, fh, availW, rowH);
      const dockTop = fh + rowH, dockH = sh - dockTop - ins.b;
      const half = Math.floor(availW / 2);
      place(left, ins.l, dockTop, half, dockH);
      place(right, ins.l + half, dockTop, availW - half, dockH);
    }
    wrap.style.setProperty('--eb-scale', String(s));
  }

  const ro = new ResizeObserver(fit);
  ro.observe(stage);
  addEventListener('resize', fit, { signal });
  coarse.addEventListener('change', fit, { signal });
  osReduced.addEventListener('change', applySettingsUi, { signal });
  wrap.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && !touched) { touched = true; if (saved.pad === 'auto') fit(); }
  }, { capture: true, signal });
  hintClose.addEventListener('click', () => {
    saved.hintDismissed = true;
    save();
    fit();
  }, { signal });

  /* ---------- pause ---------- */
  const syncEnabled = () => {
    const live = booted && !failed && !paused;
    pad.setEnabled(live);
    pauseBtn.disabled = !booted || failed;
  };
  const requestPause = (on: boolean) => {
    if (on && (!booted || failed)) return;
    if (shell.onPause) shell.onPause(on);
    else shell.setPaused(on);
  };
  pauseBtn.addEventListener('click', () => requestPause(true), { signal });
  resumeBtn.addEventListener('click', () => requestPause(false), { signal });
  menu.addEventListener('cancel', (e) => { e.preventDefault(); requestPause(false); }, { signal });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const t = e.target;
    if (t instanceof HTMLElement && t.closest('input[type="text"], select, textarea, [contenteditable="true"]')) return;
    if (e.code === 'Escape' || e.code === 'KeyP' || e.key === 'Escape') {
      // player/input.ts cancels Escape's default, so the dialog never sees its own cancel: the
      // shell handles Escape both ways (the 'cancel' listener stays for engines that do fire it).
      e.preventDefault();
      requestPause(!paused);
    }
  }, { signal });

  helpBtn.addEventListener('click', () => {
    const open = helpBtn.getAttribute('aria-expanded') !== 'true';
    helpBtn.setAttribute('aria-expanded', String(open));
    help.classList.toggle('is-open', open);
    helpBody.inert = !open;
  }, { signal });

  /* ---------- restart ---------- */
  restartBtn.addEventListener('click', async () => {
    setBusy(restartBtn, true);
    restartNote.textContent = 'Restarting: flooding the world back to its first tide…';
    await new Promise<void>((res) => requestAnimationFrame(() => setTimeout(res, 0)));
    if (signal.aborted) return;
    if (!shell.onRestart) { location.reload(); return; }
    try {
      await shell.onRestart();
      restartNote.textContent = '';
      setBusy(restartBtn, false);
      requestPause(false);
    } catch (err) {
      setBusy(restartBtn, false);
      restartNote.textContent = `Restart failed: ${err instanceof Error ? err.message : String(err)}. Try again, or reload the page.`;
    }
  }, { signal });

  reloadBtn.addEventListener('click', () => {
    setBusy(reloadBtn, true);
    requestAnimationFrame(() => location.reload());
  }, { signal });

  signal.addEventListener('abort', () => {
    ro.disconnect();
    if (menu.open) menu.close();
    wrap.remove();
  }, { once: true });

  const shell: UiShell = {
    canvas, overlay, input,
    status(text) {
      if (text === null) {
        status.hidden = true;
        statusText.textContent = '';
        if (!failed && !booted) { booted = true; syncEnabled(); }
        return;
      }
      if (failed) return;
      status.hidden = false;
      statusText.textContent = text;
    },
    fail(message) {
      failed = true;
      status.hidden = true;
      failMsg.textContent = message;
      failPanel.hidden = false;
      wrap.classList.add('is-failed');
      if (menu.open) menu.close();
      paused = false;
      wrap.classList.remove('is-paused');
      syncEnabled();
    },
    // Round 2 (RR1) stub: the recoverable "picture lost" state is lane U's. Until it lands a lost
    // context shows nothing, as in round 1 (contracts `Shell.interrupt`, `FAIL.LOST`).
    interrupt(message) { void message; },
    setPaused(on) {
      if (failed) on = false;
      paused = on;
      wrap.classList.toggle('is-paused', on);
      syncEnabled();
      if (on && !menu.open) {
        menu.showModal();
        requestAnimationFrame(() => menu.classList.add('is-open'));
        resumeBtn.focus();
      } else if (!on && menu.open) {
        menu.classList.remove('is-open');
        menu.close();
        // The dialog hands focus back to Pause; drop it, or Space (Jump) would press Pause again.
        const a = document.activeElement;
        if (a instanceof HTMLElement && wrap.contains(a)) a.blur();
      }
    },
    setGlow(g) { pad.setGlow(g); },
    onPause: null,
    onSetting: null,
    onRestart: null,
  };

  applySettingsUi();
  fit();
  return shell;
}
