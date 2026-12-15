// The interface shell (ENGINE.md section 7 assignment 11; contract 13 `Shell`; RULINGS R8;
// CREATURES.md 3.4; ART_BIBLE section 10; DESIGN.md). The DOM around the canvas: the stage, the
// W x H canvas scaled by whole device pixels (pixel-room's fit()), the debug overlay canvas, one
// narrated boot line, the failure state, the touch pad (ui/touchpad.ts), a labelled Pause and the
// pause menu (Resume, Restart, Controls, Quality, Reduced motion). Nothing is ever drawn inside
// the frame in play (ART_BIBLE 10): the boot line and the failure panel sit on the frame only
// while there is no game to see.
//
// Layout (R8, R13). Landscape is the tuned case: the move pad sits in the left gutter and the
// buttons in the right one, both outside the picture. The picture is as big as the screen allows
// in whole device pixels per game pixel: under 700 px wide (or wherever it buys a bigger picture)
// the gutters go compact, 88 px with one column of 40 px controls, else 132 px; a whole-pixel
// step is dropped only while a gutter (inside the safe area) cannot hold its controls, so the
// controls never cover the frame. Portrait: the picture full width at the top, one row with the
// line "Turn your phone sideways for a bigger picture." (only where turning really gives a bigger
// picture) and Pause, the pad below. The pad shows on coarse pointers (or after the first touch,
// or when switched on in Controls). Fine pointers: the picture comes first (R13); the key list
// sits in the left gutter only when it fits beside the picture's scale, else it lives in the
// pause menu's Controls, and Pause goes under the picture when the gutter is too narrow for it.
//
// Failure (RR1, interfaces 8): `fail()` is final; `interrupt(text)` is the recoverable "picture
// lost" state, the same panel with a busy line and Reload, controls disabled and the menu shut.
//
// Colours: K and S ramps only (style.css). Icons: Lucide through src/lib/icon.ts.
import { Check, ChevronDown, MonitorX, Pause, Play, RotateCcw, TriangleAlert, X, type IconNode } from 'lucide';
import { h } from '../../../lib/dom';
import { setBusy } from '../../../lib/feedback';
import { icon, setIcon } from '../../../lib/icon';
import { FAIL, H, W, type InputSource, type Shell } from '../contracts';
import { createTouchpad } from './touchpad';

/** Side gutter the pad needs in landscape (R8), CSS px inside the safe area. */
const GUTTER = 132;
/** The compact gutter (R13): one column of controls 76 px wide (targets 40 px or more), 8 px
 *  from the screen edge and 4 px from the picture. */
const GUTTER_COMPACT = 88;
/** Under this stage width, landscape is always compact (R13). */
const COMPACT_BELOW = 700;
/** Right-gutter height the compact column needs with Pause on top (Pause 48, the rocker 82, Eat
 *  40, Jump 52, three 8 px gaps, 12 px of padding); with less, Pause moves to the left gutter. */
const COMPACT_COL_H = 258;
/** Fine pointers: the gutter width the key list needs, and the width Pause needs (R13). */
const KEYS_W = 152;
const PAUSE_W = 112;
/** Fine pointers: the row under the picture that holds Pause when the gutters are too narrow. */
const PAUSE_ROW_H = 56;
/** Height the portrait dock needs below the picture: the hint row, the pad, the margins. */
const DOCK_H = 300;
const HINT_ROW_H = 56;
const STORE_KEY = 'ebblight:ui';

type PadMode = 'auto' | 'on' | 'off';
type Quality = 'auto' | 'A' | 'B' | 'C';
interface Saved { tier: Quality; reducedMotion: boolean | null; pad: PadMode; hintDismissed: boolean; controlsOpen: boolean }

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

/** Landscape with the pad (R8, R13): the largest whole scale `k` (device px per game px) whose
 *  gutters, inside the safe area, hold the controls. Compact gutters under 700 px, or wherever
 *  they buy a bigger picture; `k` 0 means not even 1 fits. */
function padLandscape(sw: number, availH: number, side: number, dpr: number): { k: number; compact: boolean } {
  const kFor = (gutter: number) => {
    let k = Math.floor(Math.min((sw * dpr) / W, (availH * dpr) / H));
    while (k >= 1 && (sw - (W * k) / dpr) / 2 - side < gutter) k--;
    return k;
  };
  const kN = kFor(GUTTER), kC = kFor(GUTTER_COMPACT);
  const compact = sw < COMPACT_BELOW || kC > kN;
  return { k: compact ? kC : kN, compact };
}

function load(): Saved {
  const d: Saved = { tier: 'auto', reducedMotion: null, pad: 'auto', hintDismissed: false, controlsOpen: false };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return d;
    const o = JSON.parse(raw) as Partial<Saved>;
    if (o.tier === 'auto' || o.tier === 'A' || o.tier === 'B' || o.tier === 'C') d.tier = o.tier;
    if (typeof o.reducedMotion === 'boolean') d.reducedMotion = o.reducedMotion;
    if (o.pad === 'auto' || o.pad === 'on' || o.pad === 'off') d.pad = o.pad;
    d.hintDismissed = o.hintDismissed === true;
    d.controlsOpen = o.controlsOpen === true;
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
  let interrupted = false, pausedBeforeInterrupt = false;   // RR1: the picture is gone for now

  /* ---------- the frame ---------- */
  const canvas = h('canvas', { class: 'eb-canvas', width: W, height: H, 'aria-label': 'Ebblight game view' });
  const overlay = h('canvas', { class: 'eb-overlay', width: W, height: H, hidden: true, 'aria-hidden': 'true' });
  const statusText = h('span', {});
  const status = h('p', { class: 'eb-status', role: 'status', 'aria-live': 'polite' }, h('span', { class: 'eb-status-dot', 'aria-hidden': 'true' }), statusText);
  status.hidden = true;
  // The failure panel (RR1). One panel for every failure: a plain title, the line from the game
  // (contracts `FAIL`, or the pipeline's own cause for no WebGL2), what to do next, and Reload.
  const failIcon = h('span', { class: 'eb-fail-icon' }, icon(MonitorX, 24));
  const failTitle = h('p', { class: 'eb-fail-title' });
  const failMsgText = h('span', {});
  const failDot = h('span', { class: 'eb-status-dot', 'aria-hidden': 'true', hidden: true });
  const failMsg = h('p', { class: 'eb-fail-msg' }, failDot, failMsgText);
  const failHint = h('p', { class: 'eb-fail-hint' });
  const reloadBtn = h('button', { type: 'button', class: 'eb-btn eb-btn-primary' }, icon(RotateCcw), h('span', {}, 'Reload'));
  // The panel covers the whole stage, not just the frame, so it fits on the smallest picture; the
  // frame is empty and the controls are hidden while it shows.
  const failPanel = h('div', { class: 'eb-fail', role: 'alert', hidden: true },
    h('div', { class: 'eb-fail-card' }, failIcon, failTitle, failMsg, failHint, reloadBtn));
  const showPanel = (ic: IconNode, title: string, message: string, hintText: string, busy: boolean) => {
    setIcon(failIcon, ic, 24);
    failTitle.textContent = title;
    failMsgText.textContent = message;
    failDot.hidden = !busy;
    failHint.textContent = hintText;
    status.hidden = true;
    failPanel.hidden = false;
  };
  const frame = h('div', { class: 'eb-frame' }, canvas, overlay, status);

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
  // DOM order is reading order (RR8): in portrait the hint row (Dismiss, Pause) sits between the
  // picture and the dock, so Tab goes down the screen; in landscape the row is empty and hidden.
  const stage = h('div', { class: 'eb-stage' }, frame, hintRow, left, right, failPanel);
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
  // RR5 (R16): the menu scrolls on short screens (568x320 puts 5 of its 8 targets below the
  // fold), so while anything is cut off a fade and a "More below" line sit on its bottom edge. The
  // cue is a picture of the edge, not a control: taps go through it to what it covers.
  const menuBody = h('div', { class: 'eb-menu-body' },
    menuTitle,
    h('p', { class: 'eb-menu-text' }, 'The tide waits while you’re here.'),
    resumeBtn, restartBtn, restartNote,
    help,
    quality,
    motionRow,
  );
  const menuMore = h('div', { class: 'eb-menu-more', 'aria-hidden': 'true' },
    h('span', { class: 'eb-menu-more-cue' }, icon(ChevronDown, 16), h('span', {}, 'More below')));
  const menuPanel = h('div', { class: 'eb-menu-panel' }, menuBody, menuMore);
  const menu = h('dialog', { class: 'eb-menu', 'aria-labelledby': 'eb-menu-title' }, menuPanel);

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
  let arrangement = '';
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
  /** Whole scale of the portrait picture (device px per game px; 0: under 1). */
  const portraitK = (availW: number, availH: number, dpr: number) => Math.floor(Math.min((availW * dpr) / W, (availH * dpr) / H));

  function fit() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    if (sw <= 0 || sh <= 0) return;
    const dpr = devicePixelRatio || 1;
    const ins = insets();
    const showPad = padShown();
    mode = sw >= sh ? 'landscape' : 'portrait';
    const side = Math.max(ins.l, ins.r);

    let s: number, fx: number, fy: number, fw: number, fh: number;
    let compact = false, pauseLeft = false, pauseBelow = false, showKeys = false, showHint = false;
    if (mode === 'landscape') {
      const availH = sh - ins.b;
      let gutter: number;
      if (showPad) {
        const f = padLandscape(sw, availH, side, dpr);
        compact = f.compact;
        gutter = compact ? GUTTER_COMPACT : GUTTER;
        s = f.k >= 1 ? f.k / dpr : Math.max(0.25, Math.min((sw - 2 * (gutter + side)) / W, availH / H));
        pauseLeft = compact && availH < COMPACT_COL_H;
      } else {
        // R13, the picture first: the largest whole scale at which Pause has a home, beside the
        // picture or in a row under it; the key list only where it fits beside that scale.
        let k = Math.floor(Math.min((sw * dpr) / W, (availH * dpr) / H));
        for (; k >= 1; k--) {
          const g = (sw - (W * k) / dpr) / 2 - side;
          if (g >= PAUSE_W) break;
          if (availH - (H * k) / dpr >= PAUSE_ROW_H) { pauseBelow = true; break; }
        }
        gutter = PAUSE_W;
        s = k >= 1 ? k / dpr : Math.max(0.25, Math.min((sw - 2 * (gutter + side)) / W, availH / H));
        showKeys = !pauseBelow && (sw - W * s) / 2 - side >= KEYS_W;
      }
      fw = W * s; fh = H * s;
      fx = Math.round((sw - fw) / 2);
      fy = Math.max(0, Math.round((availH - fh - (pauseBelow ? PAUSE_ROW_H : 0)) / 2));
      place(frame, fx, fy, fw, fh);
      place(left, ins.l, 0, fx - ins.l, availH);
      if (pauseBelow) place(right, fx, fy + fh, fw, PAUSE_ROW_H);
      else place(right, fx + fw, 0, sw - ins.r - (fx + fw), availH);
      place(hintRow, 0, 0, 0, 0);
    } else {
      const availW = sw - ins.l - ins.r;
      const availH = Math.max(H, sh - (showPad ? DOCK_H : 120) - ins.b);
      const k = portraitK(availW, availH, dpr);
      s = k >= 1 ? k / dpr : Math.min(availW / W, availH / H);
      fw = W * s; fh = H * s;
      fx = Math.round(ins.l + (availW - fw) / 2);
      fy = 0;
      place(frame, fx, fy, fw, fh);
      place(hintRow, ins.l, fh, availW, HINT_ROW_H);
      const dockTop = fh + HINT_ROW_H, dockH = sh - dockTop - ins.b;
      const half = Math.floor(availW / 2);
      place(left, ins.l, dockTop, half, dockH);
      place(right, ins.l + half, dockTop, availW - half, dockH);
      showKeys = !showPad;
      // RR6: the line shows only where turning the phone gives a bigger picture. Turned, the stage
      // is the screen's height wide and its width, less the host bar, tall; the notch moves to a side.
      if (showPad && !saved.hintDismissed) {
        const bar = Math.max(0, innerHeight - sh - ins.t);
        const turned = padLandscape(innerHeight, innerWidth - bar - ins.b, Math.max(ins.t, ins.l, ins.r), dpr);
        showHint = turned.k > Math.max(k, 0);
      }
    }
    hint.hidden = !showHint;

    const next = [mode, showPad, compact, pauseLeft, pauseBelow, showKeys].join();
    if (next !== arrangement) {
      arrangement = next;
      wrap.classList.toggle('is-landscape', mode === 'landscape');
      wrap.classList.toggle('is-portrait', mode === 'portrait');
      wrap.classList.toggle('has-pad', showPad);
      wrap.classList.toggle('is-compact', compact);
      wrap.classList.toggle('is-pause-below', pauseBelow);
      // Reading order: Pause first where it sits at the top (RR8).
      const leftKids: HTMLElement[] = [];
      if (pauseLeft) leftKids.push(pauseBtn);
      if (showPad) leftKids.push(pad.move); else if (showKeys) leftKids.push(keysPanel);
      left.replaceChildren(...leftKids);
      if (mode === 'portrait') {
        right.replaceChildren(...(showPad ? [pad.buttons] : []));
        hintRow.append(pauseBtn);
      } else {
        right.replaceChildren(...(pauseLeft ? [] : [pauseBtn]), ...(showPad ? [pad.buttons] : []));
      }
      padSwitch.checked = showPad;
    }
    wrap.style.setProperty('--eb-scale', String(s));
  }

  const ro = new ResizeObserver(fit);
  ro.observe(stage);
  addEventListener('resize', fit, { signal });
  coarse.addEventListener('change', fit, { signal });
  // RR8: the OS setting is followed live; a choice made in the menu wins over it.
  osReduced.addEventListener('change', () => {
    applySettingsUi();
    if (saved.reducedMotion === null) shell.onSetting?.('reducedMotion', osReduced.matches ? 'true' : 'false');
  }, { signal });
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
    const live = booted && !failed && !interrupted && !paused;
    pad.setEnabled(live);
    pauseBtn.disabled = !booted || failed || interrupted;
  };
  const requestPause = (on: boolean) => {
    if (on && (!booted || failed || interrupted)) return;
    if (shell.onPause) shell.onPause(on);
    else shell.setPaused(on);
  };
  const controlsOpen = () => helpBtn.getAttribute('aria-expanded') === 'true';
  const setControls = (open: boolean) => {
    helpBtn.setAttribute('aria-expanded', String(open));
    help.classList.toggle('is-open', open);
    helpBody.inert = !open;
    if (saved.controlsOpen !== open) { saved.controlsOpen = open; save(); }
  };
  // Escape closes the innermost thing first (R13, DESIGN.md section 4): the open Controls, then
  // the menu. P toggles the pause either way.
  const escape = () => {
    if (failed || interrupted) return;
    if (paused && controlsOpen()) { setControls(false); helpBtn.focus(); return; }
    requestPause(!paused);
  };
  let escAt = -1;
  pauseBtn.addEventListener('click', () => requestPause(true), { signal });
  resumeBtn.addEventListener('click', () => requestPause(false), { signal });
  menu.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (performance.now() - escAt < 50) return;    // the keydown below already handled this Escape
    escape();
  }, { signal });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const t = e.target;
    if (t instanceof HTMLElement && t.closest('input[type="text"], select, textarea, [contenteditable="true"]')) return;
    if (e.code === 'Escape' || e.key === 'Escape') {
      // player/input.ts cancels Escape's default, so the dialog never sees its own cancel: the
      // shell handles Escape both ways (the 'cancel' listener stays for engines that do fire it).
      e.preventDefault();
      escAt = performance.now();
      escape();
    } else if (e.code === 'KeyP') {
      e.preventDefault();
      requestPause(!paused);
    }
  }, { signal });

  helpBtn.addEventListener('click', () => setControls(!controlsOpen()), { signal });

  // RR5: the scroll cue shows while the panel has more below its bottom edge (2 px of slack).
  const syncMore = () => {
    const rest = menuPanel.scrollHeight - menuPanel.scrollTop - menuPanel.clientHeight;
    menuPanel.classList.toggle('has-more', menu.open && rest > 2);
  };
  menuPanel.addEventListener('scroll', syncMore, { passive: true, signal });
  const moreRo = new ResizeObserver(syncMore);   // the panel (the screen) and its body (Controls)
  moreRo.observe(menuPanel);
  moreRo.observe(menuBody);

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
    moreRo.disconnect();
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
      if (failed) return;
      failed = true;
      interrupted = false;
      wrap.classList.remove('is-interrupted');
      const [ic, title, hintText] = failCopy(message);
      showPanel(ic, title, message, hintText, false);
      wrap.classList.add('is-failed');
      if (menu.open) { menu.classList.remove('is-open'); menu.close(); }
      paused = false;
      wrap.classList.remove('is-paused');
      syncEnabled();
    },
    // RR1: the recoverable state. The game stops ticking and drawing and calls this with
    // FAIL.LOST; null gives play back (and the menu, if the game was paused when it hit).
    interrupt(message) {
      if (failed) return;
      if (message !== null) {
        if (!interrupted) pausedBeforeInterrupt = paused;
        interrupted = true;
        showPanel(MonitorX, 'The picture is gone for a moment', message,
          'Phones drop the picture when memory runs short or the tab is switched. The tide waits until it is back. If it doesn’t come back, reload.', true);
        wrap.classList.add('is-interrupted');
        if (menu.open) { menu.classList.remove('is-open'); menu.close(); }
        syncEnabled();
        return;
      }
      if (!interrupted) return;
      interrupted = false;
      failPanel.hidden = true;
      wrap.classList.remove('is-interrupted');
      if (pausedBeforeInterrupt && paused) { paused = false; shell.setPaused(true); }
      else syncEnabled();
    },
    setPaused(on) {
      if (failed) on = false;
      paused = on;
      wrap.classList.toggle('is-paused', on);
      syncEnabled();
      if (interrupted) return;                    // the menu stays shut while the picture is gone
      if (on && !menu.open) {
        menu.showModal();
        menuPanel.scrollTop = 0;
        syncMore();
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
  if (saved.controlsOpen) setControls(true);
  fit();
  return shell;
}

/** The panel's icon, title and next-step line for a final failure (RR1; RR2 gives the failed
 *  restore and the missing WebGL2 their own next steps, R16). */
function failCopy(message: string): [IconNode, string, string] {
  if (message === FAIL.BAKE) {
    return [TriangleAlert, 'The world could not be built', 'Reloading starts the world again from its first tide. If this keeps happening, try another browser.'];
  }
  if (message === FAIL.CRASH) {
    return [TriangleAlert, 'Something went wrong', 'The game stopped to keep the world from going wrong. Reloading starts it again; if this keeps happening, try another browser.'];
  }
  if (message === FAIL.BOOT) {
    return [TriangleAlert, 'Something went wrong while starting', 'Reloading usually gets past this. If it doesn’t, try another browser.'];
  }
  if (message === FAIL.RESTORE) {
    // A lost context that did not come back (RR1): a reload makes a new one, which usually works.
    return [MonitorX, 'The picture couldn’t be brought back', 'Reloading usually brings it back, and the world starts again from its first tide. If it doesn’t, close other tabs or apps and reload again.'];
  }
  // No WebGL2 (the pipeline's own words, RR2, R16): reloading cannot add it, so the next step is
  // another browser or the hardware acceleration this one has turned off.
  return [MonitorX, 'The picture can’t be drawn', 'Reloading won’t change this. Try another browser, or turn on hardware acceleration in this browser’s settings and restart the browser.'];
}
