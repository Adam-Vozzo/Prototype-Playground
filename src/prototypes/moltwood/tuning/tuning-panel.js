// The studio's tuning panel, for browser games. Test builds only. It looks the same in every game, so don't restyle it.
//
//   if (import.meta.env.MODE !== 'production') {     with Vite, this leaves the panel out of the public build
//     const { showTuningPanel } = await import('./tuning-panel.js');
//     const panel = showTuningPanel(tuning, { place: () => currentRoom });
//   }
//
// Options, all of them optional:
//   key     which key opens and closes it. 'Backquote' (the one above Tab) unless you say otherwise
//   place   a function giving where the player is, for the copied text
//   open    start open
//   parent  the element to sit in. The page's body unless the game uses full screen on something else
//   arrows  'game' if the player moves with the arrow keys. A slider then lets go of them after the mouse does
//   large   for playing on a television
//   onOpen, onClose
import { read, show } from './tuning.js';

const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.p,.o{position:fixed;z-index:2147483000;top:12px;right:12px;color:#E9EEF2;font:400 12px/1.35 'Instrument Sans','Segoe UI',system-ui,sans-serif;-webkit-user-select:none;user-select:none}
.p{width:404px;max-width:calc(100vw - 24px);height:500px;max-height:calc(100vh - 24px);border-radius:8px;background:rgba(19,28,36,.96);display:flex;flex-direction:column;overflow:hidden}
.large{zoom:1.5}
[hidden]{display:none!important}
button,input,select{font:inherit;color:inherit;margin:0}
button,select{cursor:pointer}
button{border:0;border-radius:6px;background:none;padding:0}
button:hover:not(:disabled){filter:brightness(1.2)}
button:active:not(:disabled){filter:brightness(.9)}
button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:2px solid #7DB7FF;outline-offset:-1px}
.o{min-height:28px;padding:0 12px;background:#131C24;font-weight:600}
header{display:flex;align-items:center;gap:8px;padding:6px 6px 6px 12px;border-bottom:1px solid #2D3A46}
h1,h2,p{margin:0}
h1{font-size:13px}
.find{flex:1;min-width:0;height:26px;padding:0 8px;border:1px solid #566572;border-radius:6px;background:#0F161D}
::placeholder{color:#A3B0BB;opacity:1}
.hide{min-height:26px;padding:0 8px;color:#C5CFD7}
.mid{flex:1;min-height:0;display:flex}
.tabs{width:102px;flex:none;padding:6px;border-right:1px solid #2D3A46;overflow-y:auto;display:flex;flex-direction:column;gap:1px}
.tabs button{min-height:28px;flex:none;padding:0 7px;display:flex;align-items:center;justify-content:space-between;gap:4px;text-align:left}
.tabs button:hover{background:#1E2934}
.tabs button[aria-selected=true]{background:#33424F;font-weight:700}
.tabs span{color:#F4B63F;font-weight:700}
.rows{flex:1;min-width:0;overflow-y:auto;padding:2px 4px 10px 6px}
h2{margin:8px 6px 2px;font-size:12px;font-weight:700;color:#FFF}
.none{margin:14px 8px}
.r{display:grid;grid-template-columns:88px minmax(0,1fr) 60px 22px;align-items:center;gap:6px;min-height:26px;padding:0 2px 0 6px;border-radius:4px}
.r:hover,.r:focus-within{background:#1E2934}
.r label,.r .l{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#D3DBE2}
.r .w{grid-column:2/4;display:flex;justify-content:flex-end;gap:2px;min-width:0}
.s{position:relative;height:24px}
.t{position:absolute;left:6px;right:6px;top:10px;height:4px;border-radius:2px;background:#3F4E5B}
.t i{position:absolute;top:0;bottom:0;background:#F4B63F}
.t b{position:absolute;top:-4px;width:2px;height:12px;margin-left:-1px;background:#AEBAC4}
input[type=range]{-webkit-appearance:none;appearance:none;position:relative;display:block;width:100%;height:24px;background:transparent;cursor:ew-resize;touch-action:none}
input[type=range]::-webkit-slider-runnable-track{height:4px;background:transparent}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-4px;border-radius:50%;background:#FFF;border:0}
input[type=range]::-moz-range-track{height:4px;background:transparent}
input[type=range]::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#FFF;border:0}
.n{width:100%;height:22px;padding:0 3px;border:1px solid transparent;border-radius:4px;background:none;text-align:right;font-weight:600;font-variant-numeric:tabular-nums;cursor:text;-webkit-user-select:text;user-select:text}
.n:hover{border-color:#566572}
.n:focus{border-color:#7DB7FF;background:#0F161D;outline:0}
.ch .n{color:#F4B63F}
.w button{min-height:22px;padding:0 8px;border-radius:4px;background:#2A3742;font-weight:600}
.w button[aria-pressed=true]{background:#E9EEF2;color:#17212B}
.ch .w button[aria-pressed=true]{background:#F4B63F}
.w select{max-width:100%;height:22px;padding:0 4px;border:1px solid #566572;border-radius:4px;background:#0F161D}
.ch .w select{border-color:#F4B63F}
.w input{width:52px;height:22px;padding:1px;border:1px solid #566572;border-radius:4px;background:#0F161D;cursor:pointer}
.x{width:22px;height:24px;color:#F4B63F;display:grid;place-items:center;visibility:hidden}
.ch .x{visibility:visible}
footer{display:flex;align-items:center;gap:6px;padding:7px 8px 7px 12px;border-top:1px solid #2D3A46}
footer p{flex:1;color:#C5CFD7}
footer button{min-height:28px;padding:0 10px;font-weight:600}
.all{border:1px solid #566572}
.copy{padding:0 12px;background:#F4B63F;color:#17212B;font-weight:700}
.out{padding:8px 8px 0;border-top:1px solid #2D3A46}
.out textarea{display:block;width:100%;height:92px;padding:6px 8px;border:1px solid #566572;border-radius:6px;background:#0F161D;color:inherit;font:inherit;resize:none;-webkit-user-select:text;user-select:text}
@media (pointer:coarse){
.r{min-height:40px;grid-template-columns:88px minmax(0,1fr) 60px 30px}
.x{width:30px;height:40px}
.s,input[type=range]{height:40px}.t{top:18px}
input[type=range]::-webkit-slider-thumb{width:20px;height:20px;margin-top:-8px}
.tabs button,.hide,.o,footer button,.find{min-height:40px}
.w button,.w select,.w input,.n{min-height:34px}
}
@media (max-width:560px){.p{top:auto;bottom:8px;right:8px;left:8px;width:auto;max-width:none;height:46vh}}
`;
const RESET = '<svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';

function el(tag, attrs = {}, ...inside) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false) e.setAttribute(k, v === true ? '' : v);
  e.append(...inside);
  return e;
}

export function showTuningPanel(tuning, { key = 'Backquote', place, open = false, parent = document.body, arrows = 'panel', large = false, onOpen, onClose } = {}) {
  const host = el('div', { 'data-tuning-panel': true }), root = host.attachShadow({ mode: 'open' });
  const tabs = [...new Set(tuning.settings.map((s) => s.tab))];
  const rows = new Map(), dirty = new Map();
  let tab = tabs[0], isOpen = false, note = '';

  // Buttons used with the mouse let go of the keyboard at once, so Space goes to the game and not to the last button.
  const click = (fn) => (e) => { fn(e); if (e.detail) e.currentTarget?.blur(); };

  const status = el('p', { role: 'status' });
  const all = el('button', { class: 'all', type: 'button', onclick: click(() => { if (tuning.canUndo) { tuning.undoReset(); note = ''; } else { tuning.resetAll(); note = 'Reset'; } draw(); }) });
  const copy = el('button', { class: 'copy', type: 'button', onclick: click(doCopy) }, 'Copy changes');
  const find = el('input', { class: 'find', type: 'search', 'aria-label': 'Find a setting', placeholder: 'Find a setting', oninput: () => list() });
  const tabBox = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Sections', 'aria-orientation': 'vertical' });
  const rowBox = el('div', { class: 'rows', role: 'tabpanel' });
  const outText = el('textarea', { readonly: true, 'aria-label': 'Your changes' }), out = el('div', { class: 'out', hidden: true }, outText);
  const panel = el('aside', { class: `p${large ? ' large' : ''}`, 'aria-label': 'Tuning', hidden: true },
    el('header', {}, el('h1', {}, 'Tuning'), find, el('button', { class: 'hide', type: 'button', onclick: () => toggle(false) }, 'Hide')),
    el('div', { class: 'mid' }, tabBox, rowBox), out, el('footer', {}, status, all, copy));
  const opener = el('button', { class: `o${large ? ' large' : ''}`, type: 'button', onclick: () => toggle(true) }, 'Tuning');
  root.append(el('style', {}, CSS), opener, panel);

  for (const name of tabs) {
    const mark = el('span'), b = el('button', { role: 'tab', type: 'button', onclick: click(() => { tab = name; find.value = ''; list(); rowBox.scrollTop = 0; }) }, name, mark);
    dirty.set(name, { b, mark });
    tabBox.append(b);
  }
  tabBox.addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], at = [...tabBox.children].indexOf(root.activeElement);
    if (step && at >= 0) { e.preventDefault(); const to = tabBox.children[(at + step + tabs.length) % tabs.length]; to.focus(); to.click(); }
  });

  // ---- one row for each setting. Made once and kept, so dragging never loses hold of a slider.
  for (const s of tuning.settings) {
    const id = 't-' + s.id, set = (v) => { note = ''; if (v !== null) tuning.set(s.id, v); draw(); };
    const row = el('div', { class: 'r', title: `${s.label}. ${s.says ? s.says + ' ' : ''}Originally ${show(s, s.default)}.` });
    let update;
    if (typeof s.default === 'number') {
      const at = (v) => ((v - s.min) / (s.max - s.min)) * 100, home = at(s.default);
      const fill = el('i'), mark = el('b');
      mark.style.left = home + '%';
      const slider = el('input', { id, type: 'range', min: s.min, max: s.max, step: 'any',
        oninput: () => {
          const v = slider.valueAsNumber; // near the original, land on it exactly
          set(Math.abs(v - s.default) < s.step / 2 ? s.default : Number((s.min + Math.round((v - s.min) / s.step) * s.step).toFixed(10)));
        },
        onkeydown: (e) => {
          const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
          if (n) { e.preventDefault(); set(tuning.values[s.id] + n * s.step); }
        },
        onpointerup: () => { if (arrows === 'game') slider.blur(); } });
      const number = el('input', { class: 'n', type: 'text', inputmode: 'decimal', 'aria-label': `${s.label}, type a value`,
        onfocus: () => { number.value = show(s, tuning.values[s.id], false); number.select(); },
        onkeydown: (e) => { if (e.key === 'Enter') number.blur(); if (e.key === 'Escape') { number.value = ''; number.blur(); } },
        onblur: () => { set(number.value.trim() ? read(s, number.value) : null); number.value = show(s, tuning.values[s.id]); } });
      row.append(el('label', { for: id }, s.label), el('div', { class: 's' }, el('div', { class: 't', 'aria-hidden': 'true' }, fill, mark), slider), number);
      update = (v) => {
        const now = at(v);
        if (slider.valueAsNumber !== v) slider.value = v;
        slider.setAttribute('aria-valuetext', show(s, v));
        fill.style.left = Math.min(home, now) + '%';
        fill.style.width = Math.abs(home - now) + '%';
        if (root.activeElement !== number) number.value = show(s, v);
      };
    } else if (typeof s.default === 'string' && !s.options) {
      const colour = el('input', { id, type: 'color', oninput: () => set(colour.value) });
      row.append(el('label', { for: id }, s.label), el('div', { class: 'w' }, colour));
      update = (v) => { colour.value = v; };
    } else {
      const names = s.options || ['Off', 'On'], value = (n) => (s.options ? n : n === 'On');
      if (names.join('').length <= 16) {
        const bs = names.map((n) => el('button', { type: 'button', onclick: click(() => set(value(n))) }, n));
        row.append(el('span', { class: 'l', id }, s.label), el('div', { class: 'w', role: 'group', 'aria-labelledby': id }, ...bs));
        update = (v) => bs.forEach((b, n) => b.setAttribute('aria-pressed', value(names[n]) === v));
      } else {
        const pick = el('select', { id, onchange: () => { set(pick.value); pick.blur(); } }, ...names.map((n) => el('option', {}, n)));
        row.append(el('label', { for: id }, s.label), el('div', { class: 'w' }, pick));
        update = (v) => { pick.value = v; };
      }
    }
    row.append(el('button', { class: 'x', type: 'button', title: 'Reset', 'aria-label': `Reset ${s.label}`, onclick: click(() => { note = ''; tuning.reset(s.id); draw(); }) }));
    row.lastChild.innerHTML = RESET;
    rows.set(s.id, { row, update });
  }

  /** Which rows show: one tab, or everything that matches. */
  function list() {
    const words = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean), boxes = new Map();
    for (const s of tuning.settings) {
      const text = [s.tab, s.heading, s.label, ...(s.find || [])].join(' ').toLowerCase();
      if (words.length ? !words.every((w) => text.includes(w)) : s.tab !== tab) continue;
      const name = words.length ? [s.tab, s.heading].filter(Boolean).join(', ') : s.heading || '';
      if (!boxes.has(name)) boxes.set(name, []);
      boxes.get(name).push(rows.get(s.id).row);
    }
    rowBox.replaceChildren(...[...boxes].map(([name, rs]) => el('div', {}, ...(name ? [el('h2', {}, name)] : []), ...rs)));
    if (!boxes.size) rowBox.append(el('p', { class: 'none' }, 'No match.'));
    for (const [name, { b }] of dirty) { const on = !words.length && name === tab; b.setAttribute('aria-selected', on); b.tabIndex = name === tab ? 0 : -1; }
  }

  function draw() {
    const changed = tuning.changed(), n = changed.length, is = new Set(changed.map((s) => s.id));
    for (const s of tuning.settings) { const r = rows.get(s.id); r.update(tuning.values[s.id]); r.row.classList.toggle('ch', is.has(s.id)); }
    for (const [name, { mark }] of dirty) mark.textContent = changed.filter((s) => s.tab === name).length || '';
    status.textContent = note || (n ? `${n} changed` : 'No changes');
    all.textContent = tuning.canUndo ? 'Undo' : 'Reset all';
    all.disabled = !n && !tuning.canUndo;
    copy.disabled = !n;
    if (!n) out.hidden = true;
  }

  async function doCopy() {
    const text = tuning.text(place?.() || '');
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { /* blocked, or not a secure page */ }
    if (!ok) {
      out.hidden = false; outText.value = text; outText.focus(); outText.select();
      try { ok = document.execCommand('copy'); } catch { /* old way blocked too */ }
    }
    if (ok) out.hidden = true;
    note = ok ? 'Copied' : 'Copy this text';
    draw();
  }

  function toggle(to = !isOpen) {
    if (to === isOpen) return;
    isOpen = to; panel.hidden = !to; opener.hidden = to;
    if (to) { document.exitPointerLock?.(); list(); draw(); onOpen?.(); } else { root.activeElement?.blur(); onClose?.(); }
  }

  // ---- keeping out of the game's way
  const typing = (e) => { const t = e.composedPath()[0]; return t?.isContentEditable || t?.tagName === 'TEXTAREA' || (t?.tagName === 'INPUT' && !['range', 'color', 'checkbox', 'button'].includes(t.type)); };
  const onKey = (e) => { if (e.code === key && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e)) { e.preventDefault(); toggle(); } };
  addEventListener('keydown', onKey);
  // Letters and Space reach the game while a slider is held. Arrows, Tab and typing don't.
  host.addEventListener('keydown', (e) => { if (typing(e) || /^(Arrow|Page|Tab|Enter|Escape)/.test(e.key)) e.stopPropagation(); });
  for (const type of ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'click', 'dblclick', 'contextmenu', 'wheel']) host.addEventListener(type, (e) => e.stopPropagation(), { passive: true });

  const stop = tuning.on(() => { if (isOpen) draw(); });
  parent.append(host);
  list(); draw();
  if (open) toggle(true);
  globalThis.tuning = tuning; // so an agent can call tuning.load(text) from outside

  return {
    toggle, get isOpen() { return isOpen; },
    remove() { stop(); removeEventListener('keydown', onKey); host.remove(); if (globalThis.tuning === tuning) delete globalThis.tuning; },
  };
}
