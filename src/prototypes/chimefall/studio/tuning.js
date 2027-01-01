// The studio's tuning values, for browser games. No packages needed.
// This file stays in the finished game. The panel (tuning-panel.js) doesn't.
//
//   const tuning = createTuning({ game: 'My Game', build: '2026-12-30-a', test: true, settings });
//   speed = tuning.values['run.speed'];          read it wherever it's used, every time it's used
//   tuning.on((id, value) => { ... });           for things that must be rebuilt when they change
//
// With test: false nothing saved is read, so players always get the defaults.

const same = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : a === b);
const places = (step) => { const [n, e] = String(step).split('e-'); return (n.split('.')[1] || '').length + Number(e || 0); };

/** "30 %" for 0.3 and so on. A setting in % is kept as a fraction: 0.3, not 30. */
export function show(s, value, unit = true) {
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (typeof value !== 'number') return String(value);
  const percent = s.unit === '%', n = percent ? value * 100 : value;
  // Enough decimals for every value the slider can reach, so copied text always reads back exactly.
  const text = n.toFixed(Math.max(0, Math.max(places(s.step), places(s.default), places(s.min), places(s.max)) - (percent ? 2 : 0)));
  return !unit || !s.unit ? text : '%°×'.includes(s.unit) ? text + s.unit : `${text} ${s.unit}`;
}

/** What someone typed or pasted, as a value this setting can hold. Null if it isn't one. */
export function read(s, text) {
  text = String(text).trim();
  if (typeof s.default === 'boolean') return /^(on|true|yes)$/i.test(text) ? true : /^(off|false|no)$/i.test(text) ? false : null;
  if (s.options) return s.options.find((o) => o.toLowerCase() === text.toLowerCase()) ?? null;
  if (typeof s.default === 'string') return /^#[0-9a-f]{6}$/i.test(text) ? text.toLowerCase() : null;
  const n = parseFloat(text.replace(/\u2212/g, '-').replace(/,(?=\d{3}\b)/g, ''));
  return Number.isFinite(n) ? fit(s, s.unit === '%' ? n / 100 : n) : null;
}

const fit = (s, n) => Number(Math.min(s.max, Math.max(s.min, n)).toFixed(10));

function valid(s, value) {
  if (typeof value !== typeof s.default) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? fit(s, value) : null;
  if (s.options) return s.options.includes(value) ? value : null;
  return typeof value === 'boolean' || /^#[0-9a-f]{6}$/i.test(value) ? value : null;
}

export function createTuning({ game, build = '', test = false, settings }) {
  const byId = new Map(), values = {}, hear = new Set(), key = `tuning:${game}`;
  let since = build; // the build these changes were first made in
  let undo = null;

  for (const s of settings) {
    const wrong = !s.id || !s.tab || !s.label ? 'needs an id, a tab and a label'
      : byId.has(s.id) ? 'is listed twice'
      : typeof s.default === 'number' && !(s.min < s.max && s.step > 0) ? 'needs min, max and step'
      : typeof s.default === 'number' && (s.default < s.min || s.default > s.max) ? 'has a default outside its limits'
      : valid(s, s.default) === null ? 'has a default that isn’t a number, on or off, a #rrggbb colour or one of its options' : '';
    if (wrong) throw new Error(`Tuning: '${s.id || s.label}' ${wrong}`);
    byId.set(s.id, s);
    values[s.id] = s.default;
  }

  const changed = () => settings.filter((s) => !same(values[s.id], s.default));
  function save() {
    if (!test) return;
    const list = changed();
    try {
      if (list.length) localStorage.setItem(key, JSON.stringify({ since, values: Object.fromEntries(list.map((s) => [s.id, values[s.id]])) }));
      else { localStorage.removeItem(key); since = build; }
    } catch { /* storage is off. The changes last until the page closes */ }
  }
  function put(id, value) {
    const s = byId.get(id), v = s ? valid(s, value) : null;
    if (v === null || same(values[id], v)) return false;
    values[id] = same(v, s.default) ? s.default : v;
    hear.forEach((fn) => fn(id, values[id]));
    return true;
  }

  if (test) {
    try {
      const old = JSON.parse(localStorage.getItem(key));
      if (old?.values) { since = old.since || build; for (const [id, v] of Object.entries(old.values)) put(id, v); }
    } catch { /* nothing usable saved */ }
  }

  return {
    game, build, test, settings, values,
    get: (id) => { if (!byId.has(id)) throw new Error(`Tuning: there is no setting '${id}'`); return values[id]; },
    set(id, value) { if (!byId.has(id)) throw new Error(`Tuning: there is no setting '${id}'`); undo = null; if (put(id, value)) save(); },
    reset(id) { this.set(id, byId.get(id).default); },
    /** Undone once with undoReset, until something else is changed. */
    resetAll() {
      const before = Object.fromEntries(changed().map((s) => [s.id, values[s.id]])), from = since;
      for (const id of Object.keys(before)) put(id, byId.get(id).default);
      save();
      undo = Object.keys(before).length ? { before, from } : null;
    },
    get canUndo() { return !!undo; },
    undoReset() { if (!undo) return; const u = undo; undo = null; since = u.from; for (const [id, v] of Object.entries(u.before)) put(id, v); save(); },
    changed,
    /** Hear about every change. Gives back a function that stops it. */
    on(fn) { hear.add(fn); return () => hear.delete(fn); },
    /** The changes as text, for a person to read and `load` to understand. */
    text(place = '') {
      const from = since && since !== build ? ` (changes began in build ${since})` : '';
      return [`${game}${build ? `, build ${build}` : ''}${place ? `, ${place}` : ''}${from}`,
        ...changed().map((s) => `${s.label}: ${show(s, s.default, typeof s.default === 'number' ? false : true)} → ${show(s, values[s.id])}  [${s.id}]`)].join('\n');
    },
    /** Read that text back. Everything it doesn't mention returns to its default. */
    load(text) {
      const found = new Map(), missing = [];
      for (const [, value, id] of String(text).matchAll(/(?:→|->)\s*(.+?)\s*\[([^\]\s]+)\]/g)) {
        const s = byId.get(id), v = s ? read(s, value) : null;
        if (v === null) missing.push(id); else found.set(id, v);
      }
      if (found.size) { undo = null; for (const s of settings) put(s.id, found.has(s.id) ? found.get(s.id) : s.default); save(); }
      return { loaded: found.size, missing };
    },
  };
}
