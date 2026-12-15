import {
  Bookmark,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CircleAlert,
  Copy,
  LibraryBig,
  Pencil,
  RotateCcw,
  Search,
  Shuffle,
  Sprout,
  Trash2,
  Undo2,
  WandSparkles,
  X,
} from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { setBusy } from '../../lib/feedback';
import { hapticTick } from '../../lib/haptics';
import { icon, setIcon, type IconNode } from '../../lib/icon';
import type { MountFn } from '../../types';
import type { Garden, GardenSave } from './garden';
import { parseLibrary } from './data';
import { compose, optionLabel, PART_LIST, randomParts, sanitizeParts, type PartKey, type Parts } from './parts';
import { createStore, newId, type SavedItem, type Tab } from './store';
import css from './style.css?inline';

const RECENT_MAX = 24;
const PART_ORDER: PartKey[] = ['eyes', 'mouth', 'face', 'arms', 'cheeks', 'extra'];
const SUGGESTIONS = ['happy', 'love', 'cat', 'table flip', 'hug', 'shrug'];
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const mount: MountFn = (root, { slug, signal }) => {
  useStyles(css, signal);
  const on = <K extends keyof HTMLElementEventMap>(
    el: EventTarget,
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
    opts: AddEventListenerOptions = {},
  ) => el.addEventListener(type, fn as EventListener, { ...opts, signal });

  const store = createStore(slug);
  const library = parseLibrary();
  const total = library.reduce((n, c) => n + c.items.length, 0);
  let saved: SavedItem[] = store.loadSaved();
  let recent: string[] = store.loadRecent();
  let builder = store.loadBuilder();
  let tab: Tab = store.loadTab();
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
    return t;
  };
  const isSaved = (text: string) => saved.some((s) => s.text === text);

  // ───────────────────────── Toast ─────────────────────────
  // One status line above the tab bar. It says what just happened and offers
  // the obvious next step (Save, Remix, Undo, View).
  const toastBox = h('div', { class: 'km-toast', role: 'status', 'aria-live': 'polite' });
  let toastTimer = 0;
  let toastHeld = false;
  type ToastAction = { label: string; icon: IconNode; run: () => void };
  function toast(msg: string, opts: { kao?: string; kind?: 'ok' | 'error'; actions?: ToastAction[] } = {}) {
    const { kao, kind = 'ok', actions = [] } = opts;
    const card = h(
      'div',
      { class: `km-toast-card${kind === 'error' ? ' is-error' : ''}` },
      icon(kind === 'error' ? CircleAlert : Check, 18, 'km-toast-icon'),
      h('span', { class: 'km-toast-msg' }, msg, kao ? h('span', { class: 'km-toast-kao' }, kao) : null),
    );
    for (const a of actions) {
      card.append(
        h(
          'button',
          {
            class: 'km-btn km-btn-ghost km-toast-btn',
            type: 'button',
            onclick: () => {
              hideToast();
              a.run();
            },
          },
          icon(a.icon, 16),
          a.label,
        ),
      );
    }
    toastBox.replaceChildren(card);
    toastBox.classList.add('is-shown');
    scheduleHide(kind === 'error' ? 8000 : actions.length ? 5000 : 2600);
  }
  function scheduleHide(ms: number) {
    clearTimeout(toastTimer);
    timers.delete(toastTimer);
    toastTimer = later(() => {
      if (toastHeld) scheduleHide(1500);
      else hideToast();
    }, ms);
  }
  function hideToast() {
    toastBox.classList.remove('is-shown');
  }
  const hold = (v: boolean) => () => (toastHeld = v);
  on(toastBox, 'pointerenter', hold(true));
  on(toastBox, 'pointerleave', hold(false));
  on(toastBox, 'focusin', hold(true));
  on(toastBox, 'focusout', hold(false));

  // ───────────────────────── Clipboard ─────────────────────────
  async function writeClipboard(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* fall through to the legacy path */
    }
    try {
      const ta = h('textarea', { readonly: true, 'aria-hidden': 'true' });
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  type Origin = 'library' | 'builder' | 'garden' | 'saved';
  async function copy(text: string, el: HTMLButtonElement, origin: Origin) {
    setBusy(el, true);
    const ok = await writeClipboard(text);
    setBusy(el, false);
    if (signal.aborted) return;
    if (!ok) {
      toast('Couldn’t reach the clipboard. Select it and copy by hand:', { kind: 'error', kao: text });
      return;
    }
    hapticTick();
    flash(el, text);
    pushRecent(text);
    const actions: ToastAction[] = [];
    if (origin !== 'saved' && !isSaved(text)) {
      actions.push({ label: 'Save', icon: BookmarkPlus, run: () => addSaved(text, origin === 'builder' && !builder.override ? builder.parts : undefined) });
    }
    if (origin !== 'builder') actions.push({ label: 'Remix', icon: WandSparkles, run: () => remix(text) });
    toast('Copied', { kao: text, actions });
  }

  /** A brief "Copied" overlay on the thing that was tapped. */
  function flash(el: HTMLElement, text: string) {
    let target: HTMLElement | null = el;
    // The recent list re-renders on copy, so the tapped tile may be gone.
    if (!el.isConnected) target = recentGrid.querySelector<HTMLElement>(`[data-k="${CSS.escape(text)}"]`);
    if (!target) return;
    const t = target;
    t.classList.remove('is-copied');
    void t.offsetWidth; // restart the transition if tapped twice quickly
    t.classList.add('is-copied');
    later(() => t.classList.remove('is-copied'), 900);
  }

  // ───────────────────────── Library ─────────────────────────
  const searchInput = h('input', {
    class: 'km-search-input',
    type: 'search',
    placeholder: 'Search: happy, cat, ω…',
    'aria-label': 'Search kaomoji',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    enterkeyhint: 'search',
  });
  const clearBtn = h(
    'button',
    { class: 'km-search-clear', type: 'button', 'aria-label': 'Clear search', hidden: true },
    icon(X, 18),
  );
  const catRow = h('nav', { class: 'km-cats', 'aria-label': 'Jump to category' });
  const libScroll = h('div', { class: 'km-scroll km-lib-scroll' });
  const libCount = h('p', { class: 'km-hint' });
  const libSections = h('div', { class: 'km-sections' });
  const libEmpty = h('div', { class: 'km-empty', hidden: true });
  libScroll.append(h('div', { class: 'km-wrap' }, libCount, libSections, libEmpty));

  const tilesByText = new Map<string, HTMLButtonElement[]>();
  const allTiles: HTMLButtonElement[] = [];

  function makeTile(text: string, track = true): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'km-tile';
    b.dataset.k = text;
    b.title = 'Copy';
    const span = document.createElement('span');
    span.className = 'km-tile-text';
    span.textContent = text;
    b.append(span);
    if (isSaved(text)) markTile(b, true);
    if (track) {
      allTiles.push(b);
      const list = tilesByText.get(text);
      if (list) list.push(b);
      else tilesByText.set(text, [b]);
    }
    return b;
  }
  function markTile(b: HTMLButtonElement, on: boolean) {
    b.classList.toggle('is-saved', on);
    const mark = b.querySelector('.km-tile-mark');
    if (on && !mark) b.append(icon(Bookmark, 14, 'km-tile-mark'));
    else if (!on && mark) mark.remove();
  }
  function refreshSavedMarks() {
    const set = new Set(saved.map((s) => s.text));
    for (const [text, tiles] of tilesByText) for (const t of tiles) markTile(t, set.has(text));
    for (const t of recentGrid.querySelectorAll<HTMLButtonElement>('.km-tile')) markTile(t, set.has(t.dataset.k!));
  }

  interface Section {
    id: string;
    name: string;
    keywords: string;
    el: HTMLElement;
    chip: HTMLButtonElement;
    grid: HTMLElement;
  }
  const sections: Section[] = [];
  function addSection(id: string, name: string, keywords: string, count: number): Section {
    const headId = `km-h-${id}`;
    const grid = h('div', { class: 'km-grid' });
    const el = h(
      'section',
      { class: 'km-sec', 'aria-labelledby': headId, 'data-sec': id },
      h('h3', { class: 'km-sec-title', id: headId }, name, h('span', { class: 'km-sec-count' }, String(count))),
      grid,
    );
    const chip = h('button', { class: 'km-chip', type: 'button', 'data-sec': id }, name);
    catRow.append(chip);
    libSections.append(el);
    const s = { id, name, keywords, el, chip, grid };
    sections.push(s);
    return s;
  }

  const recentSec = addSection('recent', 'Recently copied', 'recent recently copied history', 0);
  const recentGrid = recentSec.grid;
  for (const cat of library) {
    const s = addSection(cat.id, cat.name, cat.keywords, cat.items.length);
    const frag = document.createDocumentFragment();
    for (const k of cat.items) frag.append(makeTile(k));
    s.grid.append(frag);
  }

  function renderRecent() {
    const before = recentSec.el.offsetHeight;
    const above = libScroll.scrollTop > recentSec.el.offsetTop + before - 1;
    recentGrid.replaceChildren(...recent.map((k) => makeTile(k, false)));
    recentSec.el.querySelector('.km-sec-count')!.textContent = String(recent.length);
    applySearch();
    fitTiles();
    // Keep what's under the reader's finger still when the list above them grows.
    if (above) libScroll.scrollTop += recentSec.el.offsetHeight - before;
  }
  function pushRecent(text: string) {
    recent = [text, ...recent.filter((r) => r !== text)].slice(0, RECENT_MAX);
    store.saveRecent(recent);
    renderRecent();
  }


  // Long kaomoji span two columns or the whole row instead of wrapping. Each
  // tile's natural width is measured once (fonts differ wildly per platform),
  // then spans are recomputed from the current column width on resize.
  const natural = new WeakMap<HTMLElement, number>();
  const libRoot = libSections;
  function fitTiles() {
    if (libraryView.hidden) return;
    const unmeasured = [...libRoot.querySelectorAll<HTMLButtonElement>('.km-tile')].filter(
      (t) => !natural.has(t) && t.offsetParent !== null,
    );
    if (unmeasured.length) {
      libRoot.classList.add('km-measuring');
      const widths = unmeasured.map((t) => t.firstElementChild!.getBoundingClientRect().width);
      libRoot.classList.remove('km-measuring');
      unmeasured.forEach((t, i) => natural.set(t, widths[i]));
    }
    const grid = sections.find((s) => !s.el.hidden)?.grid;
    if (!grid) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean);
    const colW = parseFloat(cols[0]);
    if (!colW) return;
    const pad = 24; // tile padding + border + a little air
    for (const t of libRoot.querySelectorAll<HTMLButtonElement>('.km-tile')) {
      const w = natural.get(t);
      if (w == null) continue;
      const need = w + pad;
      const span = need <= colW ? 1 : need <= colW * 2 + 8 && cols.length > 2 ? 2 : 0;
      const value = span === 1 ? '' : span === 2 ? 'span 2' : '1 / -1';
      if (t.style.gridColumn !== value) t.style.gridColumn = value;
    }
  }
  let fitWidth = 0;
  const ro = new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width);
    if (w && w !== fitWidth) {
      fitWidth = w;
      fitTiles();
    }
  });
  ro.observe(libSections);

  let query = '';
  function applySearch() {
    const q = query.trim().toLowerCase();
    let shown = 0;
    let groups = 0;
    for (const s of sections) {
      const tiles = s.grid.children as HTMLCollectionOf<HTMLButtonElement>;
      const catMatch = !q || s.keywords.includes(q);
      let visible = 0;
      for (const t of tiles) {
        const hit = catMatch || t.dataset.k!.toLowerCase().includes(q);
        t.hidden = !hit;
        if (hit) visible++;
      }
      const isRecent = s === recentSec;
      const show = visible > 0;
      s.el.hidden = !show;
      s.chip.hidden = !show;
      if (show && !isRecent) {
        shown += visible;
        groups++;
      }
    }
    libCount.replaceChildren(
      q
        ? `${shown} match${shown === 1 ? '' : 'es'} in ${groups} ${groups === 1 ? 'category' : 'categories'}. Tap one to copy it.`
        : `${total} kaomoji in ${library.length} categories. Tap one to copy it.`,
    );
    libCount.hidden = shown === 0;
    libEmpty.hidden = shown > 0;
    if (shown === 0) renderEmptySearch();
    clearBtn.hidden = !query;
    fitTiles();
    updateSpy();
  }
  function renderEmptySearch() {
    libEmpty.replaceChildren(
      icon(Search, 24, 'km-empty-icon'),
      h('p', { class: 'km-empty-title' }, `Nothing for “${query.trim()}”`),
      h('p', { class: 'km-empty-text' }, 'Try a feeling, an animal or an action, or make your own.'),
      h(
        'div',
        { class: 'km-empty-actions' },
        ...SUGGESTIONS.map((s) =>
          h('button', { class: 'km-chip', type: 'button', onclick: () => setQuery(s, true) }, s),
        ),
      ),
      h(
        'button',
        { class: 'km-btn', type: 'button', onclick: () => switchTab('builder') },
        icon(WandSparkles),
        'Open the builder',
      ),
    );
  }
  function setQuery(q: string, focus = false) {
    query = q;
    searchInput.value = q;
    libScroll.scrollTop = 0;
    applySearch();
    if (focus) searchInput.focus();
  }
  on(searchInput, 'input', () => {
    query = searchInput.value;
    libScroll.scrollTop = 0;
    applySearch();
  });
  on(searchInput, 'keydown', (e) => {
    if (e.key === 'Escape' && searchInput.value) {
      e.preventDefault();
      setQuery('');
    }
  });
  on(clearBtn, 'click', () => setQuery('', true));

  // Category chips jump within the list; the chip for the section at the top
  // of the list lights up as you scroll (scroll-spy).
  let spyId = '';
  function updateSpy() {
    const top = libScroll.scrollTop + 12;
    let current: Section | undefined;
    for (const s of sections) {
      if (s.el.hidden) continue;
      if (!current || s.el.offsetTop <= top) current = s;
      else break;
    }
    if (!current || current.id === spyId) return;
    spyId = current.id;
    for (const s of sections) {
      if (s === current) s.chip.setAttribute('aria-current', 'true');
      else s.chip.removeAttribute('aria-current');
    }
    const c = current.chip;
    catRow.scrollTo({
      left: c.offsetLeft - catRow.clientWidth / 2 + c.offsetWidth / 2,
      behavior: reducedMotion() ? 'auto' : 'smooth',
    });
  }
  let spyRaf = 0;
  on(libScroll, 'scroll', () => {
    if (spyRaf) return;
    spyRaf = requestAnimationFrame(() => {
      spyRaf = 0;
      updateSpy();
    });
  }, { passive: true });
  on(catRow, 'click', (e) => {
    const chip = (e.target as Element).closest<HTMLButtonElement>('.km-chip');
    const s = chip && sections.find((x) => x.id === chip.dataset.sec);
    if (!s) return;
    const top = s.el.offsetTop - 4;
    // Native smooth scrolling over thousands of pixels takes well over a second
    // (DESIGN.md §7 caps UI motion near 400 ms), so only glide short hops.
    const near = Math.abs(top - libScroll.scrollTop) < libScroll.clientHeight * 1.5;
    libScroll.scrollTo({ top, behavior: near && !reducedMotion() ? 'smooth' : 'auto' });
  });
  on(libSections, 'click', (e) => {
    const tile = (e.target as Element).closest<HTMLButtonElement>('.km-tile');
    if (tile) void copy(tile.dataset.k!, tile, 'library');
  });

  const libraryView = h(
    'section',
    { class: 'km-view km-library', id: 'km-panel-library', role: 'tabpanel', 'aria-labelledby': 'km-tab-library' },
    h(
      'div',
      { class: 'km-libhead' },
      h('div', { class: 'km-wrap' }, h('div', { class: 'km-search' }, icon(Search, 18, 'km-search-icon'), searchInput, clearBtn)),
      h('div', { class: 'km-cats-wrap' }, catRow),
    ),
    libScroll,
  );

  // ───────────────────────── Builder ─────────────────────────
  const preview = h('input', {
    class: 'km-preview',
    type: 'text',
    'aria-label': 'Your kaomoji. Edit it by hand, or pick parts below.',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    enterkeyhint: 'done',
  });
  const copyBtn = h('button', { class: 'km-btn km-btn-primary', type: 'button' }, icon(Copy), 'Copy');
  const saveBtn = h('button', { class: 'km-btn', type: 'button' }, icon(BookmarkPlus), h('span', {}, 'Save'));
  const shuffleBtn = h('button', { class: 'km-btn', type: 'button' }, icon(Shuffle), 'Shuffle');
  const editedNote = h(
    'p',
    { class: 'km-edited', hidden: true },
    h('span', {}, 'Edited by hand. Picking a part starts again from the parts.'),
    h(
      'button',
      { class: 'km-btn km-btn-ghost km-btn-sm', type: 'button', onclick: () => rebuild() },
      icon(RotateCcw, 16),
      'Use parts',
    ),
  );

  const partInputs = new Map<PartKey, HTMLInputElement[]>();
  const partValues = new Map<PartKey, HTMLElement>();
  const partFieldsets = PART_ORDER.map((key) => {
    const { label, count } = PART_LIST[key];
    const value = h('span', { class: 'km-part-value' });
    partValues.set(key, value);
    const inputs: HTMLInputElement[] = [];
    const options = h('div', { class: 'km-options' });
    for (let i = 0; i < count; i++) {
      const text = optionLabel(key, i);
      const input = h('input', { type: 'radio', name: `km-${key}`, value: String(i), class: 'km-radio' });
      inputs.push(input);
      options.append(
        h(
          'label',
          { class: `km-opt${text === 'None' ? ' is-none' : ''}` },
          input,
          h('span', { class: 'km-opt-text' }, text),
        ),
      );
    }
    partInputs.set(key, inputs);
    on(options, 'change', (e) => {
      const input = e.target as HTMLInputElement;
      builder = { parts: { ...builder.parts, [key]: Number(input.value) }, override: null };
      renderBuilder();
    });
    return h(
      'fieldset',
      { class: 'km-part' },
      h('legend', { class: 'km-part-legend' }, label, value),
      options,
    );
  });

  const spacingInputs = (['Tight', 'Roomy'] as const).map((label) =>
    h('input', { type: 'radio', name: 'km-spacing', value: label, class: 'km-radio' }),
  );
  const spacing = h(
    'fieldset',
    { class: 'km-seg' },
    h('legend', { class: 'km-part-legend' }, 'Spacing'),
    h(
      'div',
      { class: 'km-seg-row' },
      ...spacingInputs.map((input) =>
        h(
          'label',
          { class: 'km-seg-opt' },
          input,
          h('span', { class: 'km-seg-name' }, input.value),
          h('span', { class: 'km-seg-demo', 'aria-hidden': 'true' }, input.value === 'Tight' ? '(^▽^)' : '( ^ ▽ ^ )'),
        ),
      ),
    ),
  );
  on(spacing, 'change', () => {
    builder = { parts: { ...builder.parts, roomy: spacingInputs[1].checked }, override: null };
    renderBuilder();
  });

  function currentText() {
    return builder.override ?? compose(builder.parts);
  }
  function renderBuilder(fromTyping = false) {
    const text = currentText();
    if (!fromTyping && preview.value !== text) {
      preview.value = text;
      preview.classList.remove('is-new');
      void preview.offsetWidth;
      preview.classList.add('is-new');
    }
    for (const key of PART_ORDER) {
      const idx = builder.parts[key];
      partInputs.get(key)!.forEach((inp, i) => (inp.checked = i === idx));
      partValues.get(key)!.textContent = optionLabel(key, idx);
    }
    spacingInputs[0].checked = !builder.parts.roomy;
    spacingInputs[1].checked = builder.parts.roomy;
    editedNote.hidden = builder.override == null;
    updateBuilderButtons();
    store.saveBuilder(builder);
  }
  function updateBuilderButtons() {
    const text = currentText().trim();
    copyBtn.disabled = !text;
    const already = !!text && isSaved(text);
    saveBtn.disabled = !text || already;
    saveBtn.classList.toggle('is-done', already);
    setIcon(saveBtn, already ? BookmarkCheck : BookmarkPlus);
    saveBtn.querySelector('span')!.textContent = already ? 'Saved' : 'Save';
  }
  function rebuild() {
    builder = { parts: builder.parts, override: null };
    renderBuilder();
  }
  on(preview, 'input', () => {
    const v = preview.value;
    builder = { parts: builder.parts, override: v === compose(builder.parts) ? null : v };
    renderBuilder(true);
  });
  on(preview, 'keydown', (e) => {
    if (e.key === 'Enter') preview.blur();
  });
  on(copyBtn, 'click', () => {
    const text = currentText().trim();
    if (text) void copy(text, copyBtn, 'builder');
  });
  on(saveBtn, 'click', () => {
    const text = currentText().trim();
    if (text) addSaved(text, builder.override == null ? builder.parts : undefined);
  });
  on(shuffleBtn, 'click', () => {
    builder = { parts: randomParts(Math.random, builder.parts.roomy), override: null };
    renderBuilder();
  });

  const builderView = h(
    'section',
    { class: 'km-view km-builder', id: 'km-panel-builder', role: 'tabpanel', 'aria-labelledby': 'km-tab-builder' },
    h(
      'div',
      { class: 'km-scroll' },
      h(
        'div',
        { class: 'km-wrap km-build' },
        h(
          'div',
          { class: 'km-stage' },
          preview,
          h('div', { class: 'km-actions' }, copyBtn, saveBtn, shuffleBtn),
          editedNote,
        ),
        h('div', { class: 'km-parts' }, ...partFieldsets.slice(0, 2), spacing, ...partFieldsets.slice(2)),
      ),
    ),
  );

  function remix(text: string) {
    builder = { parts: builder.parts, override: text };
    renderBuilder();
    switchTab('builder');
  }

  // ───────────────────────── Saved ─────────────────────────
  const savedList = h('ul', { class: 'km-saved-list' });
  const savedSummary = h('p', { class: 'km-hint' });
  const savedEmpty = h(
    'div',
    { class: 'km-empty' },
    icon(Bookmark, 24, 'km-empty-icon'),
    h('p', { class: 'km-empty-title' }, 'Nothing saved yet'),
    h('p', { class: 'km-empty-text' }, 'Make your own in the builder, or tap Save after copying one from the library.'),
    h(
      'div',
      { class: 'km-empty-actions' },
      h('button', { class: 'km-btn km-btn-primary', type: 'button', onclick: () => switchTab('builder') }, icon(WandSparkles), 'Open the builder'),
      h('button', { class: 'km-btn', type: 'button', onclick: () => switchTab('library') }, icon(LibraryBig), 'Browse the library'),
    ),
  );
  const savedBadge = h('span', { class: 'km-badge' });
  let freshId = '';

  function renderSaved() {
    savedList.replaceChildren(
      ...saved.map((item) =>
        h(
          'li',
          { class: `km-row${item.id === freshId ? ' is-new' : ''}`, 'data-id': item.id },
          h(
            'button',
            { class: 'km-row-copy', type: 'button', 'data-act': 'copy', 'aria-label': `Copy ${item.text}` },
            h('span', { class: 'km-row-text' }, item.text),
            icon(Copy, 16, 'km-row-hint'),
          ),
          h(
            'div',
            { class: 'km-row-actions' },
            h('button', { class: 'km-btn km-btn-ghost', type: 'button', 'data-act': 'edit' }, icon(Pencil, 16), 'Edit'),
            h('button', { class: 'km-btn km-btn-ghost km-btn-danger', type: 'button', 'data-act': 'delete' }, icon(Trash2, 16), 'Delete'),
          ),
        ),
      ),
    );
    freshId = '';
    const n = saved.length;
    savedSummary.textContent = n ? `${n} saved. Tap one to copy it.` : '';
    savedSummary.hidden = !n;
    savedList.hidden = !n;
    savedEmpty.hidden = !!n;
    savedBadge.textContent = n ? String(n) : '';
    savedBadge.hidden = !n;
  }
  function persistSaved(): boolean {
    if (store.saveSaved(saved)) return true;
    toast('Couldn’t save: this browser’s storage is full or blocked.', { kind: 'error' });
    return false;
  }
  function addSaved(text: string, parts?: Parts) {
    if (isSaved(text)) {
      toast('Already in your collection', { kao: text, actions: [{ label: 'View', icon: Bookmark, run: () => switchTab('saved') }] });
      return;
    }
    const item: SavedItem = { id: newId(), text, parts: parts ? sanitizeParts(parts) : undefined, at: Date.now() };
    saved = [item, ...saved];
    if (!persistSaved()) {
      saved = saved.slice(1);
      return;
    }
    freshId = item.id;
    afterSavedChange();
    toast('Saved', { kao: text, actions: tab === 'saved' ? [] : [{ label: 'View', icon: Bookmark, run: () => switchTab('saved') }] });
  }
  function afterSavedChange() {
    garden?.refreshResidents();
    renderSaved();
    refreshSavedMarks();
    updateBuilderButtons();
  }
  on(savedList, 'click', (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('button[data-act]');
    const row = btn?.closest<HTMLElement>('.km-row');
    const index = saved.findIndex((s) => s.id === row?.dataset.id);
    if (!btn || index < 0) return;
    const item = saved[index];
    switch (btn.dataset.act) {
      case 'copy':
        void copy(item.text, btn, 'saved');
        break;
      case 'edit': {
        const fromParts = item.parts && compose(item.parts) === item.text;
        builder = fromParts ? { parts: item.parts!, override: null } : { parts: builder.parts, override: item.text };
        renderBuilder();
        switchTab('builder');
        break;
      }
      case 'delete': {
        saved = saved.filter((s) => s.id !== item.id);
        persistSaved();
        afterSavedChange();
        // Keep focus in the list instead of dropping it on <body>.
        const next = savedList.children[Math.min(index, saved.length - 1)]?.querySelector<HTMLElement>('.km-row-copy');
        next?.focus({ preventScroll: true });
        toast('Deleted', {
          kao: item.text,
          actions: [
            {
              label: 'Undo',
              icon: Undo2,
              run: () => {
                if (isSaved(item.text)) return;
                saved = [...saved.slice(0, index), item, ...saved.slice(index)];
                freshId = item.id;
                if (persistSaved()) afterSavedChange();
              },
            },
          ],
        });
        break;
      }
    }
  });

  const savedView = h(
    'section',
    { class: 'km-view km-saved', id: 'km-panel-saved', role: 'tabpanel', 'aria-labelledby': 'km-tab-saved' },
    h(
      'div',
      { class: 'km-scroll' },
      h('div', { class: 'km-wrap' }, h('h2', { class: 'km-title' }, 'Your collection'), savedSummary, savedList, savedEmpty),
    ),
  );

  // ───────────────────────── Garden ─────────────────────────
  // Its code is a separate chunk, fetched the first time you open the tab.
  const gardenHost = h('div', { class: 'km-g-host' });
  const gardenStatus = h('div', { class: 'km-g-status', role: 'status' });
  const gardenView = h(
    'section',
    { class: 'km-view km-garden', id: 'km-panel-garden', role: 'tabpanel', 'aria-labelledby': 'km-tab-garden' },
    gardenHost,
    gardenStatus,
  );
  let garden: Garden | null = null;
  let gardenLoading: Promise<Garden | null> | null = null;
  function loadGarden(): Promise<Garden | null> {
    gardenLoading ??= (async () => {
      gardenStatus.hidden = false;
      gardenStatus.replaceChildren(h('span', { class: 'spinner' }), 'Planting the garden…');
      try {
        const { createGarden } = await import('./garden');
        if (signal.aborted) return null;
        garden = createGarden(gardenHost, {
          signal,
          load: () => store.loadGarden<GardenSave>(),
          save: (g) => store.saveGarden(g),
          getAvatar: () => currentText(),
          getSaved: () => saved.map((s) => s.text),
          copy: (text, el) => void copy(text, el, 'garden'),
        });
        gardenStatus.hidden = true;
        return garden;
      } catch (err) {
        console.error(err);
        gardenLoading = null;
        gardenStatus.replaceChildren(
          icon(CircleAlert, 24, 'km-empty-icon'),
          h('p', { class: 'km-empty-text' }, 'The garden didn’t load. Check your connection and try again.'),
          h('button', { class: 'km-btn', type: 'button', onclick: () => void loadGarden().then((g) => g?.setActive(tab === 'garden', true)) }, icon(RotateCcw), 'Retry'),
        );
        return null;
      }
    })();
    return gardenLoading;
  }

  // ───────────────────────── Tabs ─────────────────────────
  const views: Record<Tab, HTMLElement> = { library: libraryView, builder: builderView, garden: gardenView, saved: savedView };
  const scrollMemory: Partial<Record<Tab, number>> = {};
  const tabDefs: [Tab, string, IconNode][] = [
    ['library', 'Library', LibraryBig],
    ['builder', 'Builder', WandSparkles],
    ['garden', 'Garden', Sprout],
    ['saved', 'Saved', Bookmark],
  ];
  const tabButtons = tabDefs.map(([id, label, ic]) =>
    h(
      'button',
      {
        class: 'km-tab',
        type: 'button',
        role: 'tab',
        id: `km-tab-${id}`,
        'aria-controls': `km-panel-${id}`,
        'data-tab': id,
      },
      icon(ic, 20),
      h('span', { class: 'km-tab-label' }, label),
      id === 'saved' ? savedBadge : null,
    ),
  );
  const tabBar = h('nav', { class: 'km-tabs', role: 'tablist', 'aria-label': 'Kaomoji' }, ...tabButtons);
  const scrollerOf = (t: Tab) => views[t].querySelector<HTMLElement>('.km-scroll');

  /** focusTab: keyboard on the tab bar keeps focus there. focusContent: a tap moves focus into the garden so its keys work. */
  function switchTab(next: Tab, focusTab = false, focusContent = false) {
    if (next !== tab) scrollMemory[tab] = scrollerOf(tab)?.scrollTop ?? 0;
    tab = next;
    store.saveTab(tab);
    for (const [id, view] of Object.entries(views) as [Tab, HTMLElement][]) view.hidden = id !== tab;
    for (const b of tabButtons) {
      const sel = b.dataset.tab === tab;
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (sel && focusTab) b.focus();
    }
    const sc = scrollerOf(tab);
    if (sc) sc.scrollTop = scrollMemory[tab] ?? 0;
    if (tab === 'garden') void loadGarden().then((g) => tab === 'garden' && g?.setActive(true, focusContent));
    else garden?.setActive(false);
    if (tab === 'library') {
      fitTiles();
      updateSpy();
    }
  }
  on(tabBar, 'click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('.km-tab');
    if (b) switchTab(b.dataset.tab as Tab, false, true);
  });
  on(tabBar, 'keydown', (e) => {
    const i = tabDefs.findIndex(([id]) => id === tab);
    const move: Record<string, number> = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabDefs.length - 1 };
    if (!(e.key in move)) return;
    e.preventDefault();
    switchTab(tabDefs[(move[e.key] + tabDefs.length) % tabDefs.length][0], true);
  });

  // "/" jumps to search from anywhere that isn't a text field.
  on(document, 'keydown', (e) => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, select, [contenteditable="true"]')) return;
    e.preventDefault();
    if (tab !== 'library') switchTab('library');
    searchInput.focus();
  });

  root.append(
    h(
      'div',
      { class: 'km' },
      h('div', { class: 'km-views' }, libraryView, builderView, gardenView, savedView, toastBox),
      tabBar,
    ),
  );

  renderRecent();
  renderBuilder();
  renderSaved();
  switchTab(tab);

  return () => {
    for (const t of timers) clearTimeout(t);
    cancelAnimationFrame(spyRaf);
    ro.disconnect();
    garden?.setActive(false);
  };
};
