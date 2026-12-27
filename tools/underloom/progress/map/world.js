/**
 * The 3-D map on the progress page: the whole world of the game as a model to turn in the hand. The picture is the game's own (chart.js);
 * this is the screen round it. Everything is known here, so unlike the game's map nothing is hidden.
 *
 * `open(box)` fills an empty element. Nothing is drawn while nothing moves.
 */
import * as T from 'three';
import { FOV, makeChart } from './chart.js';
import { lay } from './lay.js';

/* Lucide's drawings. */
const ICONS = {
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  swords:
    '<path d="m13 19 6-6"/><path d="M14.5 17.5 3.586 6.586A2 2 0 013 5.172V3h2.172a2 2 0 011.414.586L17.5 14.5"/><path d="m14.828 6.172 2.586-2.586A2 2 0 0118.828 3H21v2.172a2 2 0 01-.586 1.414l-2.586 2.586"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="m5 14 4 4"/><path d="m5 21-2-2"/><path d="M7.5 16.5 4 20"/>',
  wand: '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
  bed: '<path d="M3 20v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8"/><path d="M5 10V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4"/><path d="M3 18h18"/>',
  flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  large: '<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/>',
  small: '<path d="m14 10 7-7"/><path d="M20 10h-6V4"/><path d="m3 21 7-7"/><path d="M4 14h6v6"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  left: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  right: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  scroll: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
};
function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ic');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONS[name];
  return s;
}
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((k) => k != null && k !== false && k !== ''));
  return e;
}
const low = (s) => s.replace(/^The /, 'the ');
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
/** Page pixels to one texel of the picture. */
const PX = 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export async function open(box) {
  const rows = await (await fetch('map/data.json')).json(),
    of = (t) => rows.filter((r) => r.t === t);
  const places = new Map(of('place').map((p) => [p.id, p])),
    rooms = new Map(of('room').map((r) => [r.id, r])),
    doors = new Map(of('door').map((d) => [d.id, d])),
    steps = of('step');
  const placeOf = (id) => places.get(id.split('.')[0]),
    ways = new Map([...rooms.keys()].map((id) => [id, []]));
  for (const d of doors.values()) for (const r of [d.a, d.b]) ways.get(r)?.push(d);
  const across = (d, room) => (room === d.a ? d.b : d.a);

  /* what the game's drawing wants to be told of the plan */
  const atlas = { rooms: new Map([...rooms].map(([id, r]) => [id, { id, plan: { at: r.at, size: r.size, open: !!r.open }, region: placeOf(id), doors: ways.get(id) }])), doors };
  const laid = lay(atlas),
    chart = makeChart(atlas, laid),
    ids = [...laid.spots.keys()];

  /* ---------- the sheet ---------- */
  const canvas = h('canvas', { class: 'wm-pic', 'aria-hidden': 'true' }),
    surface = h('div', { class: 'wm-surface', tabindex: '0', role: 'application', 'aria-label': 'Map of the world. Arrow keys go from room to room, plus and minus move closer and further, Q and E turn it.' }),
    labels = h('div', { class: 'wm-labels' }),
    title = h('h3', { class: 'wm-title' }),
    sub = h('p', { class: 'wm-sub' }),
    card = h('section', { class: 'wm-card', 'aria-live': 'polite', 'aria-label': 'About this room', hidden: true }),
    way = h('div', { class: 'wm-way', role: 'group', 'aria-label': 'The way through', hidden: true });
  const tool = (name, text, f, toggle) => h('button', { type: 'button', class: 'wm-tool', 'aria-pressed': toggle ? 'false' : null, onclick: f }, icon(name), h('span', {}, text));
  const bWay = tool('route', 'The way through', () => setWay(step < 0 ? 0 : -1), true),
    bMarks = tool('swords', 'Fights and gifts', () => ((marks = !marks), refresh()), true),
    bNear = tool('plus', 'Closer', () => (zoom(0.7), wake())),
    bFar = tool('minus', 'Further', () => (zoom(1.43), wake())),
    bLarge = tool('large', 'Fill the window', () => setLarge(!large), true);
  const bar = h('div', { class: 'wm-bar', role: 'toolbar', 'aria-label': 'Map tools' }, bWay, bMarks, h('div', { class: 'wm-pair' }, bNear, bFar), bLarge),
    head = h('div', { class: 'wm-head' }, title, sub, way),
    stage = h('div', { class: 'wm-stage' }, canvas, surface, labels, head, bar, card);
  const chip = (id, text, tint) =>
    h('button', { type: 'button', class: 'wm-chip', 'aria-pressed': 'false', 'data-id': id, onclick: () => look(id) }, id ? h('i', { style: '--k:' + tint }) : icon('globe'), text);
  const chips = h('div', { class: 'wm-chips', role: 'group', 'aria-label': 'What to show' }, chip('', 'Everything'), ...[...places.values()].map((p) => chip(p.id, p.name, hex(p.tint))));
  const find = h(
    'select',
    { class: 'wm-find', id: 'wm-find', onchange: () => find.value && choose(find.value, true) },
    h('option', { value: '' }, 'Choose a room'),
    ...[...places.values()].map((p) => h('optgroup', { label: p.name }, ...ids.filter((id) => placeOf(id) === p).map((id) => h('option', { value: id }, rooms.get(id).name)))),
  );
  const touch = matchMedia('(pointer: coarse)').matches;
  box.replaceChildren(
    chips,
    stage,
    h(
      'div',
      { class: 'wm-foot' },
      h('label', { class: 'wm-seek', for: 'wm-find' }, icon('search'), 'Go to a room', find),
      h('p', {}, touch ? 'Drag to turn it, tap a room to read about it. Fill the window to use two fingers.' : 'Drag to turn it, right-drag to move it, click a room to read about it. After a click the wheel moves closer.'),
      h('p', {}, 'Every box is a room at its true place and size. The boxes show how big rooms are, not the shape inside them.'),
    ),
  );

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false });
  } catch {
    stage.replaceChildren(h('p', { class: 'wm-sorry' }, 'The map needs 3-D drawing, and this browser has it turned off. The rooms are all listed under The plan.'));
    return null;
  }
  renderer.setPixelRatio(1);

  /* ---------- where one looks from ---------- */
  const view = { target: new T.Vector3(), dist: 900, yaw: 0.6, pitch: 0.42 },
    goal = { target: new T.Vector3(), dist: 900, yaw: 0.6, pitch: 0.42 },
    shift = { x: 0, y: 0, gx: 0, gy: 0 },
    free = { w: 300, h: 200 };
  let place = '',
    chosen = null,
    hover = null,
    step = -1,
    marks = true,
    large = false,
    narrow = false,
    active = false,
    seen = true,
    sized = false,
    awake = 0,
    last = 0,
    begun = 0;
  const lit = new Map(),
    want = new Map();

  function size() {
    const w = Math.max(80, Math.ceil(stage.clientWidth / PX)),
      t = Math.max(80, Math.ceil(stage.clientHeight / PX)),
      changed = !sized || w !== chart.w || t !== chart.h;
    if (changed) {
      sized = true;
      chart.size(w, t);
      renderer.setSize(w, t, false);
      canvas.style.width = w * PX + 'px';
      canvas.style.height = t * PX + 'px';
    }
    narrow = stage.clientWidth < 720;
    stage.classList.toggle('is-narrow', narrow);
    margins();
    return changed;
  }
  /** The part no panel covers, so that the picture sits in the middle of it. */
  function margins() {
    const R = stage.getBoundingClientRect(),
      c = card.hidden ? null : card.getBoundingClientRect();
    const r = c && !narrow ? R.right - c.left : 0,
      foot = c && narrow ? R.bottom - c.top : bar.offsetHeight + 16,
      top = narrow ? head.offsetHeight + 20 : 20;
    free.w = (R.width - r) / PX;
    free.h = Math.max(60, (R.height - top - foot) / PX);
    shift.gx = -r / 2 / PX;
    shift.gy = (top - foot) / 2 / PX;
  }
  /** Stand back far enough to see all of these rooms. */
  function fit(list) {
    if (!list.length) return;
    const c = Math.cos(goal.pitch),
      s = Math.sin(goal.pitch),
      right = new T.Vector3(Math.cos(goal.yaw), 0, -Math.sin(goal.yaw)),
      up = new T.Vector3(-Math.sin(goal.yaw) * s, c, -Math.cos(goal.yaw) * s),
      p = new T.Vector3(),
      mid = new T.Vector3();
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (const id of list) {
      const r = laid.spots.get(id);
      for (let i = 0; i < 8; i++) {
        p.set(r.at[0] + ((i & 1) - 0.5) * r.size[0], r.at[1] + (i & 2 ? r.size[1] : 0), r.at[2] + ((i >> 2) - 0.5) * r.size[2]);
        const x = p.dot(right),
          y = p.dot(up);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      mid.add(p.set(r.at[0], r.at[1] + r.size[1] / 2, r.at[2]));
    }
    mid.divideScalar(list.length);
    mid.addScaledVector(right, (x0 + x1) / 2 - mid.dot(right)).addScaledVector(up, (y0 + y1) / 2 - mid.dot(up));
    goal.target.copy(mid);
    const t = 2 * Math.tan((FOV * Math.PI) / 360);
    goal.dist = T.MathUtils.clamp(Math.max(((y1 - y0) * 1.1 * chart.h) / free.h, ((x1 - x0) * 1.14 * chart.h) / free.w) / t + 24, 120, 2300);
  }

  /* ---------- what is shown ---------- */
  const inPlace = () => ids.filter((id) => !place || placeOf(id).id === place);
  /** The rooms of one step of the way, in order, and the thread through them. */
  function leg(n) {
    const s = steps[n],
      list = [s.from],
      lift = (p) => [p[0], p[1] + 1, p[2]],
      pts = [lift(laid.spots.get(s.from).at)];
    let room = s.from;
    for (const id of s.doors) {
      const d = doors.get(id),
        e = laid.ends.get(id);
      if (!d || !e) continue;
      pts.push(lift(e[room === d.a ? 0 : 1]));
      room = across(d, room);
      pts.push(lift(e[room === d.a ? 0 : 1]));
      list.push(room);
    }
    pts.push(lift(laid.spots.get(s.room).at));
    return { list, pts };
  }
  const shownNow = () => (step >= 0 ? [...new Set(leg(step).list)] : inPlace());
  function refresh() {
    const near = new Set(),
      on = step >= 0 ? new Set(leg(step).list) : null;
    if (place) for (const id of inPlace()) for (const d of ways.get(id)) near.add(across(d, id));
    for (const id of ids) {
      const own = !place || placeOf(id).id === place;
      let l = own ? 1 : near.has(id) ? 0.4 : 0;
      if (on) l = on.has(id) ? 1 : 0.3;
      if (id === chosen) l = 1;
      want.set(id, { kind: own || id === chosen ? 2 : 1, lit: l });
      if (!lit.has(id)) lit.set(id, l);
    }
    chart.choose(chosen);
    /* lifts and ladders between boxes that don't touch, and the way through */
    const threads = [],
      sew = (pts, more) => {
        for (let i = 1; i < pts.length; i++) if (Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k])) > 0.4) threads.push({ a: pts[i - 1], b: pts[i], ...more });
      };
    for (const d of doors.values()) {
      const e = laid.ends.get(d.id);
      if (e && want.get(d.a).lit && want.get(d.b).lit) sew(e, { color: 0x9a8c6c, wide: 2, lit: on ? 0.3 : 0.8 });
    }
    if (on) {
      for (let i = 0; i < step; i++) sew(leg(i).pts, { color: 0xa8894c, wide: 1, lit: 0.5 });
      sew(leg(step).pts, { color: 0xe9b44c, wide: 3, over: true, lit: 1 });
    }
    chart.strands(threads);

    /* words */
    const p = places.get(place);
    title.textContent = p ? p.name : 'The whole loom';
    sub.textContent = p ? p.sub : `${rooms.size} rooms in ${places.size} places`;
    for (const c of chips.children) c.setAttribute('aria-pressed', String(c.dataset.id === place));
    bMarks.setAttribute('aria-pressed', String(marks));
    bWay.setAttribute('aria-pressed', String(step >= 0));
    way.hidden = step < 0;
    if (step >= 0) {
      const s = steps[step];
      way.querySelector('.wm-way-n').textContent = `Step ${step + 1} of ${steps.length}`;
      way.querySelector('.wm-way-what').textContent = s.name;
      way.querySelector('.wm-way-where').textContent = rooms.get(s.room).name === placeOf(s.room).name ? '' : `${rooms.get(s.room).name}, in ${low(placeOf(s.room).name)}`;
      const use = way.querySelector('.wm-way-use');
      use.textContent = s.use ? `You need ${s.use.length > 1 ? s.use.slice(0, -1).join(', ') + ' and ' : ''}${s.use.at(-1)}` : '';
      use.hidden = !s.use;
      bBefore.disabled = step === 0;
      bAfter.disabled = step === steps.length - 1;
    }
    find.value = chosen ?? '';
    tags(on);
    wake();
  }

  /* ---------- names in the picture ---------- */
  let named = [];
  function tags(on) {
    const list = [],
      add = (kind, key, at, text, rank, f, more = {}) => list.push({ kind, key: kind + key, at, text, rank, f, ...more });
    const top = (id, k = 0.5) => {
      const s = laid.spots.get(id);
      return [s.at[0], s.at[1] + s.size[1] * k, s.at[2]];
    };
    const signs = (r) => (marks ? [r.boss && 'swords', r.gives && 'wand', r.bed && 'bed', r.id === 'thrums.heap' && 'flag'].filter(Boolean) : []);
    if (on) {
      const last = steps[step].room;
      for (const id of on) add('room', id, top(id), rooms.get(id).name, id === last ? 0 : id === steps[step].from ? 1 : 3, () => choose(id), { id });
    } else if (place) {
      for (const id of inPlace()) add('room', id, top(id), rooms.get(id).name, signs(rooms.get(id)).length ? 2 : 3, () => choose(id), { id, ic: signs(rooms.get(id)) });
    } else {
      for (const p of places.values()) {
        const mine = ids.filter((id) => placeOf(id) === p),
          at = [0, 0, 0];
        for (const id of mine) top(id).forEach((v, i) => (at[i] += v / mine.length));
        add('place', p.id, at, p.name, 0, () => look(p.id), { tint: hex(p.tint) });
      }
      if (marks)
        for (const [id, r] of rooms) {
          for (const b of r.boss ?? []) add('mark', id + b, top(id, 0.3), b, 2, () => choose(id), { id, ic: ['swords'], about: 'Boss: ' });
          for (const g of r.gives ?? []) add('mark', id + g, top(id, 0.3), g, 2, () => choose(id), { id, ic: ['wand'], about: 'Ability: ' });
          if (id === 'thrums.heap') add('mark', id, top(id, 0.3), 'You wake here', 1, () => choose(id), { id, ic: ['flag'] });
        }
    }
    if (chosen && !list.some((t) => t.kind === 'room' && t.id === chosen)) add('room', chosen, top(chosen), rooms.get(chosen).name, 0, () => choose(chosen, true), { id: chosen });
    const old = new Map(named.map((t) => [t.key, t]));
    for (const t of list) {
      const was = old.get(t.key);
      t.sig = t.text + (t.ic ?? []).join();
      if (was?.sig === t.sig) {
        t.el = was.el;
        old.delete(t.key);
      } else {
        t.el = h('button', { type: 'button', class: 'wm-tag is-' + t.kind, tabindex: '-1', style: t.tint ? '--k:' + t.tint : null }, ...(t.ic ?? []).map(icon), t.about && h('span', { class: 'wm-off' }, t.about), t.text);
        labels.append(t.el);
      }
      t.el.onclick = t.f;
      const mine = !!chosen && t.id === chosen;
      t.el.classList.toggle('is-on', mine);
      if (mine) t.rank = -1;
    }
    for (const t of old.values()) t.el.remove();
    // measured together, after all of them are in: one layout, not eighty
    for (const t of list) {
      t.w = t.el.offsetWidth;
      t.h = t.el.offsetHeight;
    }
    named = list.sort((a, b) => a.rank - b.rank);
  }
  /** Every name at its room. Where two would lie on each other the less important one steps aside, or waits till there is space. */
  function placeTags() {
    const W = stage.clientWidth,
      H = stage.clientHeight,
      S = stage.getBoundingClientRect(),
      taken = [];
    for (const e of [card, head, bar]) {
      if (e.hidden) continue;
      const r = e.getBoundingClientRect();
      taken.push([r.left - S.left, r.top - S.top, r.right - S.left, r.bottom - S.top]);
    }
    const clear = (x, y, w, t) => taken.every(([a, b, c, d]) => x + w < a || x > c || y + t < b || y > d);
    for (const t of named) {
      const p = chart.project(t.at),
        x = Math.max(4, Math.min(W - t.w - 4, p.x * PX - t.w / 2)),
        y0 = p.y * PX - t.h / 2;
      let y = y0,
        ok = p.depth > 0 && Math.abs(p.x * PX - W / 2) < W / 2 && y0 > 0 && y0 + t.h < H;
      if (ok && t.rank >= 0) {
        const by = (t.kind === 'place' ? [0, 26, -26, 52, -52, 78, -78, 104, -104] : [0, 22, -22]).find((dy) => clear(x, y0 + dy, t.w, t.h));
        ok = by !== undefined;
        y = y0 + (by ?? 0);
      }
      t.el.classList.toggle('is-in', ok);
      if (!ok) continue;
      taken.push([x - 3, y - 1, x + t.w + 3, y + t.h + 1]);
      t.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
  }

  /* ---------- the slip about a room ---------- */
  function describe() {
    card.hidden = !chosen;
    stage.classList.toggle('has-card', !!chosen);
    if (!chosen) return margins();
    const r = rooms.get(chosen),
      p = placeOf(chosen),
      fact = (ic, c, text) => h('li', { class: c }, icon(ic), h('span', {}, text));
    card.replaceChildren(
      ...[
        h('button', { type: 'button', class: 'wm-shut', onclick: () => (choose(null), surface.focus({ preventScroll: true })) }, icon('x'), 'Close'),
        h('h3', {}, r.name),
        h('p', { class: 'wm-in' }, h('i', { style: '--k:' + hex(p.tint) }), p.name + (r.role ? '. ' + r.role : '')),
        h('p', { class: 'wm-idea' }, r.idea),
        h(
          'ul',
          { class: 'wm-facts' },
          ...(r.boss ?? []).map((b) => fact('swords', 'boss', 'Boss: ' + b)),
          ...(r.gives ?? []).map((g) => fact('wand', 'gift', 'You learn ' + low(g))),
          ...(r.what ?? []).map((w) => fact('scroll', '', w)),
          r.life && fact('paw', '', r.life),
          r.finds && fact('search', '', r.finds),
          r.bed && fact('bed', '', 'A bed'),
        ),
        h('p', { class: 'wm-in num' }, `${r.size[0]} by ${r.size[2]} metres, ${r.size[1]} high`),
        h('h4', {}, 'Ways out'),
        h(
          'div',
          { class: 'wm-doors' },
          ...ways.get(chosen).map((d) => {
            const to = across(d, chosen),
              landed = d.kind === 'drop' && chosen === d.b,
              how = landed ? 'You land here. No way back up' : d.kind === 'latch' ? (d.from === chosen ? 'A shortcut. It opens from this side' : 'A shortcut. It opens from the other side') : d.how,
              need = landed ? '' : chosen === d.b ? d.back : d.go;
            return h('button', { type: 'button', onclick: () => choose(to, true) }, h('i', { style: '--k:' + hex(placeOf(to).tint) }), h('b', {}, rooms.get(to).name), h('span', {}, [placeOf(to) !== p && 'In ' + low(placeOf(to).name), how, need].filter(Boolean).join('. ')));
          }),
        ),
        place !== p.id && h('button', { type: 'button', class: 'wm-tool', onclick: () => look(p.id, true) }, icon('globe'), h('span', {}, 'Show only ' + low(p.name))),
        h('a', { class: 'wm-more', href: '#plan-' + p.id, onclick: () => setLarge(false) }, 'Everything about ' + low(p.name)),
      ].filter(Boolean),
    );
    card.scrollTop = 0;
    margins();
  }

  /* ---------- doing things ---------- */
  function choose(id, go = false) {
    chosen = id;
    if (id && place && placeOf(id).id !== place) place = placeOf(id).id;
    describe();
    refresh();
    if (!id) return;
    const s = laid.spots.get(id),
      p = chart.project([s.at[0], s.at[1] + s.size[1] / 2, s.at[2]]);
    if (go) {
      goal.target.set(s.at[0], s.at[1] + s.size[1] * 0.35, s.at[2]);
      goal.dist = Math.min(goal.dist, Math.max(place ? 200 : 330, Math.hypot(...s.size) * 3.4));
    } else if (Math.abs(p.x - chart.w / 2 - shift.gx) > free.w * 0.4 || Math.abs(p.y - chart.h / 2 - shift.gy) > free.h * 0.4) goal.target.lerp(new T.Vector3(s.at[0], s.at[1] + s.size[1] / 2, s.at[2]), 0.6);
  }
  function look(id, keep = false) {
    place = id;
    step = -1;
    if (!keep) chosen = null;
    describe();
    refresh();
    fit(inPlace());
  }
  function setWay(n) {
    step = n;
    place = '';
    chosen = null;
    describe();
    refresh();
    margins();
    fit(shownNow());
    if (n >= 0) goal.dist = Math.max(goal.dist * 1.15, 240);
  }
  const bBefore = h('button', { type: 'button', class: 'wm-tool', onclick: () => setWay(step - 1) }, icon('left'), h('span', {}, 'Before')),
    bAfter = h('button', { type: 'button', class: 'wm-tool', onclick: () => setWay(step + 1) }, h('span', {}, 'After'), icon('right'));
  way.append(h('p', { class: 'wm-way-n num' }), h('p', { class: 'wm-way-what', 'aria-live': 'polite' }), h('p', { class: 'wm-way-where' }), h('p', { class: 'wm-way-use' }), h('div', { class: 'wm-pair' }, bBefore, bAfter));

  let scrolled = 0;
  function setLarge(on) {
    if (on === large) return;
    if (on) scrolled = scrollY;
    large = on;
    box.classList.toggle('is-large', on);
    document.documentElement.classList.toggle('wm-hold', on);
    bLarge.setAttribute('aria-pressed', String(on));
    bLarge.replaceChildren(icon(on ? 'small' : 'large'), h('span', {}, on ? 'Back to the page' : 'Fill the window'));
    if (!on) scrollTo(0, scrolled);
    size();
    fit(shownNow());
    wake();
  }

  /* ---------- hands ---------- */
  const right = new T.Vector3(),
    up = new T.Vector3(),
    metres = (dist) => (2 * dist * Math.tan((FOV * Math.PI) / 360)) / chart.h;
  function turn(dx, dy) {
    goal.yaw -= dx;
    goal.pitch = T.MathUtils.clamp(goal.pitch + dy, 0.02, 1.5);
  }
  function slide(dx, dy) {
    chart.axes(right, up);
    const k = metres(goal.dist);
    goal.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    goal.target.clamp(new T.Vector3(-330, -290, -320), new T.Vector3(330, 340, 290));
  }
  /** Closer or further, keeping what is under the pointer where it is. */
  function zoom(by, x = chart.w / 2 + shift.gx, y = chart.h / 2 + shift.gy) {
    const was = goal.dist;
    goal.dist = T.MathUtils.clamp(goal.dist * by, 60, 2300);
    const k = (1 - goal.dist / was) * metres(was);
    chart.axes(right, up);
    goal.target.addScaledVector(right, (x - chart.w / 2 - shift.gx) * k).addScaledVector(up, -(y - chart.h / 2 - shift.gy) * k);
  }
  const fingers = new Map();
  let moved = 0,
    pressed = 0,
    pan = false;
  const spot = (e) => {
    const r = stage.getBoundingClientRect();
    return { x: (e.clientX - r.left) / PX, y: (e.clientY - r.top) / PX };
  };
  const canPick = (id) => want.get(id).lit > 0.25;
  surface.addEventListener('pointerdown', (e) => {
    surface.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, spot(e));
    if (fingers.size === 1) {
      moved = 0;
      pressed = performance.now();
    } else moved = 99;
    pan = e.button === 2 || e.button === 1 || e.shiftKey;
    active = true;
    surface.classList.add('is-held');
  });
  surface.addEventListener('pointermove', (e) => {
    const q = spot(e),
      was = fingers.get(e.pointerId);
    if (!was) {
      if (e.pointerType !== 'mouse') return;
      const id = chart.pick(q.x, q.y, canPick);
      if (id === hover) return;
      hover = id;
      surface.title = id ? rooms.get(id).name : '';
      surface.classList.toggle('is-over', !!id);
      return wake();
    }
    const dx = q.x - was.x,
      dy = q.y - was.y;
    if (fingers.size === 1) {
      moved += Math.hypot(dx, dy) * PX;
      if (moved > 5) pan ? slide(dx, dy) : turn((dx * PX) / 220, (dy * PX) / 260);
    } else {
      const other = [...fingers].find(([k]) => k !== e.pointerId)[1],
        a = Math.hypot(was.x - other.x, was.y - other.y),
        b = Math.hypot(q.x - other.x, q.y - other.y);
      slide(dx / 2, dy / 2);
      if (a > 4 && b > 4) zoom(a / b, (q.x + other.x) / 2, (q.y + other.y) / 2);
      const twist = Math.atan2(q.y - other.y, q.x - other.x) - Math.atan2(was.y - other.y, was.x - other.x);
      if (Math.abs(twist) < 1) goal.yaw += twist;
    }
    fingers.set(e.pointerId, q);
    wake();
  });
  const letGo = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    if (!fingers.size) surface.classList.remove('is-held');
    if (e.type !== 'pointerup' || moved > 5 || performance.now() - pressed > 600 || e.button > 0) return;
    const q = spot(e),
      id = chart.pick(q.x, q.y, canPick);
    if (id !== chosen) choose(id);
  };
  surface.addEventListener('pointerup', letGo);
  surface.addEventListener('pointercancel', letGo);
  surface.addEventListener('dblclick', () => chosen && choose(chosen, true));
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
  stage.addEventListener('pointerleave', () => {
    active = false;
    hover = null;
    wake();
  });
  // On the page the wheel belongs to the page, until somebody has taken hold of the map.
  stage.addEventListener(
    'wheel',
    (e) => {
      if (card.contains(e.target) || !(large || active) || e.ctrlKey) return;
      e.preventDefault();
      const q = spot(e);
      zoom(Math.exp(T.MathUtils.clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0016), q.x, q.y);
      wake();
    },
    { passive: false },
  );
  /** The next room in a direction, as it looks from here; one you can walk straight into comes first. */
  function next(ux, uy) {
    const mid = (id) => {
      const s = laid.spots.get(id);
      return [s.at[0], s.at[1] + s.size[1] * 0.3, s.at[2]];
    };
    const o = chosen ? { ...chart.project(mid(chosen)) } : { x: chart.w / 2 + shift.gx, y: chart.h / 2 + shift.gy },
      by = new Set(chosen ? ways.get(chosen).map((d) => across(d, chosen)) : []);
    let best = null,
      least = Infinity;
    for (const id of ids) {
      if (id === chosen || (!canPick(id) && !by.has(id))) continue;
      const p = chart.project(mid(id)),
        dx = p.x - o.x,
        dy = p.y - o.y,
        along = dx * ux + dy * uy,
        off = Math.abs(dx * uy) + Math.abs(dy * ux);
      if (chosen && (along <= 2 || off > along * 2.4)) continue;
      const score = chosen ? (along + off * 2.2) * (by.has(id) ? 0.45 : 1) : Math.hypot(dx, dy);
      if (score < least) {
        least = score;
        best = id;
      }
    }
    if (best) choose(best);
  }
  surface.addEventListener('keydown', (e) => {
    const go = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (go) next(...go);
    else if (e.key === '+' || e.key === '=') zoom(0.8);
    else if (e.key === '-') zoom(1.25);
    else if (e.key === 'q' || e.key === 'e') turn(e.key === 'q' ? 0.2 : -0.2, 0);
    else if (e.key === 'Enter' && chosen) choose(chosen, true);
    else return;
    e.preventDefault();
    wake();
  });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (chosen) choose(null);
    else if (large) setLarge(false);
    else return;
    surface.focus({ preventScroll: true });
  });

  /* ---------- drawing, only when something changes ---------- */
  function wake() {
    if (!awake && seen) awake = requestAnimationFrame(frame);
  }
  function frame(ms) {
    awake = 0;
    begun ||= ms;
    const now = (ms - begun) / 1000,
      dt = Math.min(0.05, Math.max(0.001, (ms - last) / 1000)),
      ease = (a, b, k) => (calm.matches ? b : b + (a - b) * Math.pow(k, dt));
    last = ms;
    view.yaw = ease(view.yaw, goal.yaw, 1e-4);
    view.pitch = ease(view.pitch, goal.pitch, 1e-4);
    view.dist = ease(view.dist, goal.dist, 1e-3);
    for (const k of ['x', 'y', 'z']) view.target[k] = ease(view.target[k], goal.target[k], 1e-3);
    shift.x = ease(shift.x, shift.gx, 1e-3);
    shift.y = ease(shift.y, shift.gy, 1e-3);
    let busy =
      now < SEWN ||
      Math.abs(view.yaw - goal.yaw) + Math.abs(view.pitch - goal.pitch) > 1e-3 ||
      Math.abs(view.dist / goal.dist - 1) > 1e-3 ||
      view.target.distanceTo(goal.target) > 0.1 ||
      Math.abs(shift.x - shift.gx) + Math.abs(shift.y - shift.gy) > 0.3;
    for (const id of ids) {
      const w = want.get(id),
        was = lit.get(id),
        l = Math.abs(was - w.lit) < 0.01 ? w.lit : ease(was, w.lit, 1e-4);
      if (l !== w.lit) busy = true;
      lit.set(id, l);
      chart.room(id, { kind: l > 0.02 ? w.kind : 0, lit: l, mark: id === chosen ? 2 : id === hover ? 1 : 0, here: false });
    }
    chart.aim(view, shift.x, shift.y);
    chart.mood(view.target.y);
    chart.render(renderer, now, { x: 0, y: 0, w: chart.w, h: chart.h });
    placeTags();
    if (busy) wake();
  }
  /** On opening, the rooms are sewn in from where the game begins outward. */
  const SEWN = calm.matches ? 0 : 1.8;
  {
    const a = laid.spots.get('thrums.heap').at,
      away = (id) => Math.hypot(...laid.spots.get(id).at.map((v, i) => v - a[i])),
      far = Math.max(...ids.map(away));
    for (const id of ids) chart.room(id, { kind: 2, lit: 1, mark: 0, here: false }, SEWN ? (away(id) / far) * 1.1 : -9);
    chart.pace(SEWN ? 0.35 : 0.001);
  }
  size();
  look('');
  Object.assign(view, { dist: goal.dist * 1.07, yaw: goal.yaw, pitch: goal.pitch });
  view.target.copy(goal.target);
  shift.x = shift.gx;
  shift.y = shift.gy;
  new ResizeObserver(() => {
    if (!stage.clientWidth || !size()) return;
    fit(shownNow());
    // the picture was cleared with its size: draw at once, or it blinks
    cancelAnimationFrame(awake);
    frame(performance.now());
  }).observe(stage);
  new IntersectionObserver((e) => {
    seen = e.at(-1).isIntersecting;
    wake();
  }).observe(stage);
  return { choose, look, setWay, setLarge, state: () => ({ place, chosen, step, large, dist: goal.dist, yaw: goal.yaw, busy: !!awake }) };
}
