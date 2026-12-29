/**
 * The map: a model of the loom you can turn in your hands. This file is the screen round it: what is shown and how brightly, moving about,
 * the slip that says what a room is, and the marks over it. The picture itself is chart.ts; what you know is ../known.ts.
 */
import * as T from 'three';
import { ArrowLeft, Globe, House, KeySquare, LocateFixed, Pin, Spool, X } from 'lucide';
import { h } from '../../../../lib/dom';
import type { Game } from '../../game/types';
import { folk } from '../../story/folk';
import { hasNews } from '../../story/news';
import { bell, drawBell } from '../bells';
import type { DoorPlan, P3 } from '../../world/types';
import { atlasOf, been, doorSide, hereOf, knownOf, leftBehind, looks, PINS, stand, standing, tell, type DoorStand, type Known, type PinShape } from '../known';
import { button, type Desk, type Layer, type Nav } from '../parts';
import { ink, number, pen, type Pen } from '../pix';
import { purpose } from '../purpose';
import { FOV, makeChart, type Chart, type Strand, type View } from './chart';
import { doorArt, mark, pinArt, pinHue, pinWord, put, youAreHere, type Art } from './glyphs';
import { lay, type Laid } from './lay';
import { still } from '../still';
import { axis, thePad } from '../../game/pads';

const BONE = '#e6dcc0',
  DIM = '#a3967a',
  THREAD = '#e9b44c',
  CHALK = '#c9bd9c';
/** Three things you can always steer by: the middle, the top and the bottom. */
const LANDMARKS: { room: string; art: Art; name: string; up: number }[] = [
  { room: 'selvage.town', art: 'heddle', name: 'Still heddle', up: 1 },
  { room: 'crown.weathercock', art: 'cock', name: 'Weathercock', up: 1 },
  { room: 'treadles.lamproom', art: 'lamps', name: 'Drowned lamps', up: 0.5 },
];
const kinds: Record<string, string> = { stitch: 'a stitch', patch: 'a patch', spool: 'a spool', temper: 'a temper', pocket: 'a pocket', notion: 'a notion', pin: 'a pin', key: 'a key', head: 'a head for the Crook', page: 'a page', lint: 'lint' };
const sides: Record<string, string> = { n: 'North', s: 'South', e: 'East', w: 'West', up: 'Up', down: 'Down' };

interface Mark {
  at: P3;
  art: Art;
  color: string;
  room: string;
  /** Small ones give way when the picture is far off. */
  far?: boolean;
  shaft?: boolean;
  foot?: boolean;
  end?: boolean;
  stopped?: boolean;
  news?: boolean;
}

export function makeMap(root: HTMLElement, game: Game, desk: Desk, known: Known, texel: () => number) {
  let chart: Chart | null = null,
    laid: Laid,
    built: unknown = null;
  const view: View = { target: new T.Vector3(), dist: 220, yaw: 0.6, pitch: 0.62 },
    goal: View = { target: new T.Vector3(), dist: 220, yaw: 0.6, pitch: 0.62 };
  const shift = { x: 0, y: 0, gx: 0, gy: 0 };
  let open = false,
    now = 0,
    world = false,
    region = '',
    chosen: string | null = null,
    hover: string | null = null,
    ends = false,
    legend = false,
    /** Where on the chosen room's floor the pointer last came down. */
    touched: P3 | null = null,
    /** Rooms just told of, still being drawn. */
    telling = 0,
    ticks = 0,
    drawn = 0,
    dirty = true;
  const held = new Set<string>();
  /** Room brightness now, eased. */
  const lit = new Map<string, number>(),
    want = new Map<string, { kind: number; lit: number }>();
  let marks: Mark[] = [];

  /* ---------- the sheet ---------- */
  const glyphs = h('canvas', { class: 'ul-map-marks', 'aria-hidden': 'true' });
  let sheet: Pen = pen(8, 8, glyphs);
  const surface = h('div', { class: 'ul-map-surface', tabindex: '0', role: 'application', 'aria-label': 'Map. Arrow keys go from room to room.' });
  const tag = h('p', { class: 'ul-map-tag', 'aria-hidden': 'true' }),
    names = h('div', { class: 'ul-map-names', 'aria-hidden': 'true' });
  const title = h('h2', { class: 'ul-map-title' }),
    sub = h('p', { class: 'ul-map-sub' });
  const card = h('section', { class: 'ul-map-card', 'aria-live': 'polite', 'aria-label': 'Room' });
  const keyCard = h('section', { class: 'ul-map-key', 'aria-label': 'What the marks mean', hidden: true });
  const tool = (label: string, i: typeof Pin, keyName: string, padName: string, f: () => void, toggles = false) => {
    const b = button(label, f, { icon: i, class: 'is-small ul-map-tool', pressed: toggles ? false : undefined });
    b.append(h('kbd', { class: 'ul-cap ul-map-cap', 'data-key': keyName, 'data-pad': padName }));
    return b;
  };
  const bPlace = tool('This place', House, 'V', 'Y', () => look(false), true),
    bWorld = tool('Whole loom', Globe, 'V', 'Y', () => look(true), true),
    bEnds = tool('Loose ends', Spool, 'L', 'R3', () => setEnds(!ends), true),
    bPin = tool('Stick a pin', Pin, 'X', 'X', () => pinUp()),
    bFind = tool('Find me', LocateFixed, 'C', 'L3', () => findMe()),
    bKey = tool('Marks', KeySquare, 'K', 'Start', () => setKey(!legend), true),
    bClose = tool('Close', X, 'M', 'B', () => close());
  bClose.classList.add('ul-map-close');
  const bar = h('div', { class: 'ul-map-bar', role: 'toolbar', 'aria-label': 'Map tools' }, h('div', { class: 'ul-map-pair' }, bPlace, bWorld), bEnds, bPin, bFind, bKey);
  const aim = h('p', { class: 'ul-purpose' });
  const head = h('header', { class: 'ul-map-head' }, title, aim, sub);
  const el = h('div', { class: 'ul-map', role: 'dialog', 'aria-label': 'Map' }, surface, glyphs, names, tag, head, card, keyCard, bar, bClose);

  /* ---------- what is known, turned into what is drawn ---------- */
  const atlas = () => atlasOf(game);
  const nameOf = (id: string) => atlas().rooms.get(id)!.plan.name;
  const regionOf = (id: string) => atlas().rooms.get(id)!.region;
  const shown = (id: string) => !!knownOf(game).rooms[id] && laid.spots.has(id);
  const here = () => hereOf(game);
  /** Your own ground, or the middle of the room you're in. */
  function me(): P3 | null {
    const id = here(),
      s = id && laid.spots.get(id);
    if (!s) return null;
    const p = standing(game);
    return p ?? [s.at[0], s.at[1], s.at[2]];
  }
  const sill = (d: DoorPlan, room: string): P3 => laid.ends.get(d.id)![room === d.a ? 0 : 1];
  /** Which way out of a room a door is. */
  function side(d: DoorPlan, room: string) {
    const s = atlas().sill(d, room);
    return s ? sides[s.face] : 'Somewhere';
  }
  /** The pumps announce the Steam Lift in its own room. Don't pin both sides of that door. */
  function announced(d: DoorPlan) {
    const changes = knownOf(game).changes, c = changes?.[d.id === 'dy-9' ? 'pumps' : d.id];
    return c && !c.visited;
  }
  /** A single list behind the count, the lit rooms and the slip. Fresh news goes first. */
  function openEnds(only?: string) {
    const m = knownOf(game),
      out: ({ room: string; line: string } | { room: string; d: DoorPlan; how: DoorStand })[] = [],
      inPlace = (room: string) => laid.spots.has(room) && (!only || regionOf(room).id === only);
    for (const c of Object.values(m.changes ?? {})) {
      if (!c.visited && inPlace(c.room)) out.push({ room: c.room, line: c.line });
    }
    for (const room of Object.keys(m.rooms)) {
      if (!inPlace(room)) continue;
      for (const { kind, withWhat } of leftBehind(game, room)) {
        if (withWhat) out.push({ room, line: 'Use ' + withWhat + ' to reach ' + kinds[kind] + '.' });
      }
    }
    for (const d of atlas().doors.values()) {
      const how = laid.ends.has(d.id) ? stand(game, d) : null;
      if (!how || how === 'been') continue;
      const room = doorSide(m, d);
      if (!inPlace(room) || announced(d)) continue;
      out.push({ d, room, how });
    }
    const later = (e: (typeof out)[number]) => Number('how' in e && e.how !== 'ready');
    return out.sort((a, b) => later(a) - later(b));
  }

  function build() {
    const a = atlas();
    if (chart && built === a) return;
    const old = chart;
    built = a;
    laid = lay(a);
    chart = makeChart(a, laid);
    chart.warm(game.renderer);
    // Only now: while the new one holds the same shaders they stay built.
    old?.dispose();
    lit.clear();
  }

  /** Work out every room's look and every mark afresh: something was learned, chosen or switched. */
  function refresh() {
    const m = knownOf(game),
      a = atlas(),
      me = here();
    const near = new Set<string>();
    if (!world)
      for (const r of a.rooms.values()) if (r.region.id === region && shown(r.id)) for (const d of r.doors) near.add(a.across(d, r.id));
    const loose = new Set(ends ? openEnds().map((e) => e.room) : []);
    for (const r of a.rooms.values()) {
      const k = m.rooms[r.id] ?? 0;
      const own = r.region.id === region;
      let l = !k ? 0 : world ? (chosen && !own ? 0.62 : 1) : own ? 1 : near.has(r.id) ? 0.4 : 0;
      if (k && ends && !loose.has(r.id)) l *= 0.36;
      if (r.id === chosen && k) l = 1;
      want.set(r.id, { kind: l > 0 ? k : 0, lit: l });
      if (!lit.has(r.id)) lit.set(r.id, l);
    }
    chart!.choose(chosen);

    /* thread: the way you came since the last bed, and the lifts and ladders between boxes that don't touch */
    const threads: Strand[] = [];
    for (const d of a.doors.values()) {
      const e = laid.ends.get(d.id);
      if (!e || (e[0][0] === e[1][0] && e[0][1] === e[1][1] && e[0][2] === e[1][2])) continue;
      if (!m.doors[d.id] && !(m.rooms[d.a] && m.rooms[d.b])) continue;
      const both = !!m.rooms[d.a] && !!m.rooms[d.b],
        own = world || regionOf(d.a).id === region || regionOf(d.b).id === region;
      if (both && own && want.get(d.a)!.kind && want.get(d.b)!.kind) threads.push({ a: up(e[0]), b: up(e[1]), color: 0x9a8c6c, wide: d.kind === 'lift' ? 2 : 1, lit: 0.8 });
    }
    const trail = m.trail.map((id) => a.doors.get(id)).filter((d) => !!d);
    if (trail.length && me) {
      let room: string | null = me;
      const pts: P3[] = [up(meAt()!)];
      for (const d of trail.reverse()) {
        if (!room || (d.a !== room && d.b !== room)) break;
        const from: string = room;
        pts.push(up(sill(d, from)));
        room = a.across(d, from);
        const far = sill(d, room);
        pts.push(up(far));
      }
      if (room) {
        const s = laid.spots.get(room)!;
        pts.push(up([s.at[0], s.at[1], s.at[2]]));
      }
      for (let i = 1; i < pts.length; i++) if (dist(pts[i], pts[i - 1]) > 0.4) threads.push({ a: pts[i], b: pts[i - 1], color: 0xe9b44c, wide: 2, over: true, lit: world ? 0.9 : 1 });
    }
    chart!.strands(threads);

    /* marks */
    marks = [];
    for (const d of a.doors.values()) {
      const how = laid.ends.has(d.id) ? stand(game, d) : null;
      if (!how) continue;
      const room = doorSide(m, d), at = up(sill(d, room), 1.4);
      if (how === 'been') marks.push({ at, art: 'dot', color: DIM, room, far: true });
      else if (announced(d)) continue;
      else if (how === 'ready') marks.push({ at, art: 'opening', color: THREAD, room, shaft: true, foot: true });
      else marks.push({ at, art: doorArt[d.kind], color: how === 'loose' ? BONE : CHALK, room, end: how === 'loose', stopped: how === 'stopped' });
    }
    for (const r of a.rooms.values()) {
      if (m.rooms[r.id] !== 2) continue;
      const seenAt = (id: string) => m.items[id] ?? spread(r.id, id);
      if (r.plan.bed) marks.push({ at: seenAt(r.plan.bed), art: 'bed', color: '#a9c98f', room: r.id });
      for (const { at, withWhat } of leftBehind(game, r.id)) {
        marks.push({ at, art: withWhat ? 'opening' : 'item', color: withWhat ? THREAD : '#ddb060', room: r.id, shaft: !!withWhat, foot: !!withWhat });
      }
    }
    for (const [who, p] of Object.entries(m.people)) {
      if (laid.spots.has(p.room)) marks.push({ at: p.at, art: 'person', color: BONE, room: p.room, foot: true, news: hasNews(game, who, p.room) });
    }
    for (const p of m.pins) marks.push({ at: p.at, art: pinArt[p.shape], color: pinHue[p.shape], room: p.room, shaft: true, foot: true });
    for (const c of Object.values(m.changes ?? {})) {
      const spot = laid.spots.get(c.room);
      if (spot && !c.visited) marks.push({ at: c.at ?? spot.at, art: 'opening', color: THREAD, room: c.room, shaft: true, foot: true });
    }
    dirty = true;

    /* words */
    const t = regions().find((r) => r.id === region);
    const walked = Object.entries(m.rooms).filter(([id, v]) => v === 2 && (world || regionOf(id).id === region)).length,
      left = openEnds(world ? undefined : region).length;
    title.textContent = world ? 'The whole loom' : (t?.title ?? 'Nowhere yet');
    sub.textContent = walked <= 3
      ? 'Loose ends show new ways through and things within reach. Gold shows your path. Chalk shows places you’ve heard of.'
      : `${walked} ${walked === 1 ? 'room' : 'rooms'} walked, ${left} loose ${left === 1 ? 'end' : 'ends'}`;
    bPlace.setAttribute('aria-pressed', String(!world));
    bWorld.setAttribute('aria-pressed', String(world));
    bEnds.setAttribute('aria-pressed', String(ends));
    bKey.setAttribute('aria-pressed', String(legend));
    el.classList.toggle('is-world', world);
    labels();
  }
  const regions = () => atlas().regions.filter((r) => Object.keys(r.rooms).some((s) => shown(`${r.id}.${s}`)));
  const up = (p: P3, by = 0.6): P3 => [p[0], p[1] + by, p[2]];
  const dist = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const meAt = me;
  /** Somewhere on a room's floor for a thing whose real place isn't known. */
  function spread(room: string, id: string): P3 {
    const s = laid.spots.get(room)!;
    let n = 7;
    for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 997;
    return [s.at[0] + ((n % 13) / 13 - 0.5) * s.size[0] * 0.6, s.at[1], s.at[2] + ((n % 7) / 7 - 0.5) * s.size[2] * 0.6];
  }

  /* ---------- the names of places, down both sides of the whole loom, each on a thread ---------- */
  let tagged: { el: HTMLElement; id: string; at: P3; hex: string; left: boolean; x: number; y: number; w: number }[] = [];
  let sorted = false;
  const ROW = 38;
  function labels() {
    const all = world ? regions() : [];
    if (all.length === tagged.length && all.every((r, i) => tagged[i].id === r.id)) {
      for (const t of tagged) t.el.setAttribute('aria-current', String(t.id === region));
      return;
    }
    names.dataset.n = '';
    names.replaceChildren();
    tagged = all.map((r) => {
      const at: P3 = [0, 0, 0],
        rooms = Object.keys(r.rooms).map((s) => `${r.id}.${s}`).filter(shown);
      for (const id of rooms) {
        const s = laid.spots.get(id)!;
        at[0] += s.at[0] / rooms.length;
        at[1] += (s.at[1] + s.size[1] / 2) / rooms.length;
        at[2] += s.at[2] / rooms.length;
      }
      const hex = '#' + r.tint.toString(16).padStart(6, '0'),
        b = h('button', { type: 'button', class: 'ul-map-region', 'aria-current': String(r.id === region) }, r.title);
      b.style.setProperty('--tint', hex);
      b.addEventListener('click', () => {
        region = r.id;
        look(false);
        surface.focus({ preventScroll: true });
      });
      names.append(b);
      return { el: b, id: r.id, at, hex, left: true, x: 0, y: 0, w: b.offsetWidth };
    });
    sorted = false;
  }
  /** Left or right by where each place hangs, top to bottom in the same order, so that no two threads cross for long. */
  function sortNames() {
    sorted = true;
    names.classList.toggle('is-set', names.dataset.n === String(tagged.length));
    names.dataset.n = String(tagged.length);
    const px = texel(),
      top = head.offsetTop + head.offsetHeight + 4,
      foot = bar.offsetTop - 4,
      mid = root.clientWidth / 2;
    const q = tagged.map((t) => ({ t, p: { ...chart!.project(t.at) } })).sort((a, b) => a.p.x - b.p.x);
    if (narrow) {
      // a tall screen has room above and below, not beside: two to a row
      q.sort((a, b) => a.p.y - b.p.y);
      const half = Math.ceil(q.length / 2);
      for (const upper of [true, false]) {
        const some = upper ? q.slice(0, half) : q.slice(half),
          rows = Math.ceil(some.length / 2);
        for (let r = 0; r < rows; r++) {
          const pair = some.slice(r * 2, r * 2 + 2).sort((a, b) => a.p.x - b.p.x);
          pair.forEach((e, i) => {
            e.t.left = i === 0;
            e.t.x = i === 0 && pair.length > 1 ? 16 : pair.length > 1 ? mid * 2 - 14 - e.t.w : mid - e.t.w / 2;
            e.t.y = upper ? top + r * ROW : foot - (rows - r) * ROW;
            e.t.el.style.transform = `translate(${Math.round(e.t.x)}px, ${Math.round(e.t.y)}px)`;
          });
        }
      }
      return;
    }
    q.forEach((e, i) => (e.t.left = i < q.length / 2));
    for (const left of [true, false]) {
      const col = q.filter((e) => e.t.left === left).sort((a, b) => a.p.y - b.p.y),
        gap = Math.min(52, (foot - top) / Math.max(1, col.length));
      let y = top;
      col.forEach((e, i) => {
        y = Math.max(y, Math.min(e.p.y * px - 20, foot - gap * (col.length - i)));
        e.t.y = y;
        y += gap;
      });
      for (const e of col) {
        const x = (e.t.x = left ? 40 * px : mid * 2 - 14 - e.t.w);
        e.t.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(e.t.y)}px)`;
      }
    }
  }

  /* ---------- the slip about a room ---------- */
  function openingRow(room: string, line: string) {
    const b = h('button', { type: 'button', class: 'ul-map-door is-loose' }, mark('opening', THREAD),
      h('span', { class: 'ul-map-door-to' }, nameOf(room)), h('span', { class: 'ul-map-door-how' }, line));
    b.addEventListener('click', () => {
      choose(room, true);
      game.sound.play('ui-ok', null, { gain: 0.5 });
    });
    return b;
  }
  function doorRow(d: DoorPlan, room: string, how: DoorStand, withRoom = false) {
    const to = atlas().across(d, room),
      there = shown(to) && how === 'been';
    const ready = how === 'ready', change = knownOf(game).changes?.[d.id];
    const news = change?.door && !change.visited && change.room === room ? change.line : '';
    const what = withRoom ? nameOf(room) : there ? nameOf(to) : news ? side(d, room) : ready ? 'Open to you now' : how === 'stopped' ? 'It stopped you' : 'Not tried yet';
    const clue = !there ? looks(game, d, room, how) : d.kind === 'latch' ? 'Short way open.' : d.kind === 'lift' ? 'Lift.' : '';
    const b = h(
      'button',
      { type: 'button', class: 'ul-map-door is-' + how, 'data-door': d.id },
      mark(ready ? 'opening' : doorArt[d.kind], how === 'been' ? DIM : how === 'stopped' ? CHALK : THREAD),
      h('span', { class: 'ul-map-door-to' }, what),
      h('span', { class: 'ul-map-door-how' }, news || `${side(d, room)}. ${clue}`),
    );
    b.addEventListener('click', () => {
      choose(withRoom ? room : there ? to : room, true);
      game.sound.play('ui-ok', null, { gain: 0.5 });
    });
    return b;
  }
  function describe() {
    const m = knownOf(game);
    if (ends && !chosen) {
      const all = openEnds(world ? undefined : region);
      card.replaceChildren(
        h('h3', { class: 'ul-map-name' }, 'Loose ends'),
        h('p', { class: 'ul-map-line' }, all.length ? 'New ways and finds in reach come first.' : 'Nothing left here that you’ve seen.'),
        h('div', { class: 'ul-map-doors' }, ...all.map((e) => 'line' in e ? openingRow(e.room, e.line) : doorRow(e.d, e.room, e.how, true))),
      );
      card.hidden = false;
      return;
    }
    card.hidden = !chosen;
    if (!chosen) return;
    const id = chosen,
      r = atlas().rooms.get(id)!,
      walked = been(m, id);
    const line = [
      id === here() ? 'You are here.' : walked ? '' : 'On the board, not walked yet.',
      ...Object.values(m.changes ?? {}).filter((c) => c.room === id && !c.visited && !(c.door && m.doors[c.door])).map((c) => c.line),
      walked && r.plan.bed ? 'There is a bed.' : '',
      ...Object.entries(m.people).filter(([, p]) => p.room === id).map(([who, p]) => {
        const name = folk[who]?.name ?? p.name;
        return hasNews(game, who, id) ? `${name} ${who === 'threes' ? 'have' : 'has'} something new to say.` : `Last seen here: ${name}.`;
      }),
    ].filter(Boolean);
    const items = leftBehind(game, id), left = items.filter((i) => !i.withWhat && !i.wants);
    for (const { kind, withWhat, wants } of items) {
      if (withWhat) line.push('Use ' + withWhat + ' to reach ' + kinds[kind] + '.');
      else if (wants) line.push('You need ' + wants + ' to reach ' + kinds[kind] + '.');
    }
    if (left.length) line.push(`Seen and left: ${left.map((i) => kinds[i.kind]).join(', ')}.`);
    const doors = r.doors.map((d) => [d, stand(game, d, id)] as const).filter((x): x is readonly [DoorPlan, DoorStand] => !!x[1]);
    const pinned = m.pins.find((p) => p.room === id);
    card.replaceChildren(
      ...([
        h('h3', { class: 'ul-map-name' }, r.plan.name),
        (world || r.region.id !== region) && h('p', { class: 'ul-map-in' }, r.region.title),
        line.length ? h('p', { class: 'ul-map-line' }, line.join(' ')) : null,
        pinned ? pinRow(pinned.shape) : null,
        doors.length ? h('div', { class: 'ul-map-doors' }, ...doors.map(([d, how]) => doorRow(d, id, how))) : null,
      ].filter(Boolean) as Node[]),
    );
    card.scrollTop = 0;
  }
  function pinRow(on: PinShape) {
    const row = h('div', { class: 'ul-map-pins', role: 'group', 'aria-label': 'Your pin' });
    for (const s of Object.keys(pinWord) as PinShape[]) {
      const b = h('button', { type: 'button', class: 'ul-map-pin', 'aria-pressed': String(s === on) }, mark(pinArt[s], pinHue[s]), h('span', {}, pinWord[s]));
      b.addEventListener('click', () => {
        knownOf(game).pins.find((p) => p.room === chosen)!.shape = s;
        game.sound.play('ui-map-pin', null, { gain: 0.6 });
        const i = [...row.children].indexOf(b);
        refresh();
        describe();
        (card.querySelectorAll<HTMLElement>('.ul-map-pin')[i])?.focus();
      });
      row.append(b);
    }
    return row;
  }

  /* ---------- doing things ---------- */
  function choose(id: string | null, go = false) {
    if (id !== chosen) touched = null;
    chosen = id;
    const other = id && regionOf(id).id !== region;
    if (other) region = regionOf(id).id;
    refresh();
    describe();
    fitPin();
    if (id && go) {
      const s = laid.spots.get(id)!;
      goal.target.set(s.at[0], s.at[1] + s.size[1] * 0.35, s.at[2]);
      if (!world) goal.dist = Math.min(goal.dist, Math.max(130, Math.hypot(...s.size) * 3.2));
    } else if (id) nudge(id);
    margins();
  }
  /** Bring a room into the clear part of the picture, moving no more than it takes. */
  function nudge(id: string) {
    const s = laid.spots.get(id)!,
      p = chart!.project([s.at[0], s.at[1] + s.size[1] / 2, s.at[2]]),
      cx = chart!.w / 2 + shift.gx,
      cy = chart!.h / 2 + shift.gy;
    if (Math.abs(p.x - cx) > free.w * 0.36 || Math.abs(p.y - cy) > free.h * 0.36) goal.target.lerp(new T.Vector3(s.at[0], s.at[1] + s.size[1] / 2, s.at[2]), 0.6);
  }
  const free = { w: 300, h: 200 };
  let narrow = false;
  /** The part of the screen no panel covers, so that the picture can sit in the middle of it. */
  function margins() {
    if (!open || !chart) return;
    const px = texel(),
      R = el.getBoundingClientRect(),
      c = card.hidden ? null : card.getBoundingClientRect(),
      b = bar.getBoundingClientRect(),
      t = head.getBoundingClientRect();
    let l = 0,
      r = 0,
      top = t.bottom - R.top,
      foot = R.bottom - b.top;
    if (c) {
      if (c.width > R.width * 0.7) foot = Math.max(foot, R.bottom - c.top);
      else if (c.left > R.left + R.width / 2) r = Math.max(r, R.right - c.left);
      else l = c.right - R.left;
    }
    narrow = b.width > R.width * 0.9;
    // on a wide screen the title only takes the corner
    if (!narrow) top *= 0.4;
    else if (world) {
      const rows = Math.ceil(tagged.length / 4) * ROW;
      top += rows;
      foot += rows;
    }
    free.w = (R.width - l - r) / px;
    free.h = (R.height - top - foot) / px;
    shift.gx = (l - r) / 2 / px;
    shift.gy = (top - foot) / 2 / px;
  }
  function fitPin() {
    const pinned = !!chosen && knownOf(game).pins.some((p) => p.room === chosen);
    bPin.querySelector('.ul-btn-text')!.textContent = pinned ? 'Take pin out' : 'Stick a pin';
  }
  function pinUp() {
    if (!chosen) choose(nearest());
    if (!chosen) return;
    const m = knownOf(game),
      i = m.pins.findIndex((p) => p.room === chosen);
    if (i >= 0) m.pins.splice(i, 1);
    else {
      if (m.pins.length >= PINS) {
        game.sound.play('ui-no');
        say(`All ${PINS} pins are in. Take one out first.`);
        return;
      }
      const s = laid.spots.get(chosen)!,
        used = m.pins.at(-1)?.shape ?? 'ball';
      m.pins.push({ room: chosen, at: touched ?? (chosen === here() ? me()! : [s.at[0], s.at[1], s.at[2]]), shape: used });
    }
    game.sound.play('ui-map-pin');
    refresh();
    describe();
    fitPin();
  }
  let saying = 0;
  function say(text: string) {
    sub.textContent = text;
    sub.classList.add('is-loud');
    clearTimeout(saying);
    saying = window.setTimeout(() => {
      sub.classList.remove('is-loud');
      if (open) refresh();
    }, 2600);
  }
  function setEnds(on: boolean) {
    ends = on;
    if (on) {
      chosen = null;
      setKey(false);
    }
    refresh();
    describe();
    fitPin();
    margins();
    fit();
    game.sound.play('ui-tab', null, { gain: 0.6 });
  }
  function setKey(on: boolean) {
    if (legend === on) return;
    legend = on;
    keyCard.hidden = !on;
    bKey.setAttribute('aria-pressed', String(on));
    if (on) {
      fillKey();
      keyCard.scrollTop = 0;
    }
    game.sound.play('ui-tab', null, { gain: 0.6 });
  }
  function fillKey() {
    const row = (art: Art, color: string, text: string, shaft = false) => h('li', {}, h('span', { class: 'ul-map-key-mark' }, mark(art, color, 2, shaft)), text);
    const keys =
      game.input.device === 'touch'
        ? ['One finger turns it. Two move it and bring it closer.', 'Tap a room to read about it.']
        : game.input.device === 'pad'
          ? ['Right stick turns it, left stick moves it, triggers bring it closer.', 'D-pad goes from room to room. LB and RB change place.']
          : ['Drag turns it. Right-drag moves it. The wheel brings it closer.', 'Arrows go from room to room. Q E turn, R F tilt, + - closer.'];
    keyCard.replaceChildren(
      h('h3', { class: 'ul-map-name' }, 'Marks'),
      h(
        'ul',
        {},
        row('arch', BONE, 'Archway'),
        row('shutter', BONE, 'Shutter'),
        row('lift', BONE, 'Lift'),
        row('drop', BONE, 'Drop, one way'),
        row('latch', BONE, 'Latch, opens from one side'),
        row('seal', BONE, 'Shut fast'),
        row('end', THREAD, 'Loose end: seen, not tried'),
        row('cross', CHALK, 'It stopped you'),
        row('bed', '#a9c98f', 'Bed'),
        row('person', BONE, 'Somebody'),
        h('li', {}, h('span', { class: 'ul-map-key-mark' }, bell()), 'Something new to say'),
        row('opening', THREAD, 'A new way or a find in reach', true),
        row('item', '#ddb060', 'Seen and left'),
        row('ball', pinHue.ball, 'Your pin', true),
      ),
      h('p', { class: 'ul-map-line' }, 'Saffron thread is the way you came since you last slept. Chalk rooms are ones you have only been told about.'),
      ...keys.map((k) => h('p', { class: 'ul-map-line' }, k)),
      button('Close', () => (setKey(false), bKey.focus()), { icon: ArrowLeft, class: 'is-small is-quiet ul-map-key-close' }),
    );
  }
  function findMe() {
    const id = here();
    if (!id || !laid.spots.has(id)) return say('This place is not on the map.');
    world = false;
    ends = false;
    choose(id, true);
    game.sound.play('ui-ok', null, { gain: 0.5 });
  }
  /** One place, or all of them. */
  function look(whole: boolean) {
    if (world === whole) return;
    world = whole;
    if (whole) chosen = null;
    refresh();
    describe();
    fitPin();
    margins();
    fit();
    game.sound.play('ui-tab', null, { gain: 0.6 });
  }
  function toRegion(by: number) {
    const all = regions();
    if (all.length < 2) return;
    const i = all.findIndex((r) => r.id === region);
    region = all[(i + by + all.length) % all.length].id;
    chosen = null;
    refresh();
    describe();
    fitPin();
    margins();
    if (!world) fit();
    game.sound.play('ui-tab', null, { gain: 0.6 });
  }

  /** Stand back far enough to see all of this place, or all of everything. */
  function fit() {
    const c = Math.cos(goal.pitch),
      s = Math.sin(goal.pitch);
    const right = new T.Vector3(Math.cos(goal.yaw), 0, -Math.sin(goal.yaw)),
      upw = new T.Vector3(-Math.sin(goal.yaw) * s, c, -Math.cos(goal.yaw) * s);
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9,
      n = 0;
    const p = new T.Vector3(),
      mid = new T.Vector3();
    const add = (id: string) => {
      const r = laid.spots.get(id)!;
      for (let i = 0; i < 8; i++) {
        p.set(r.at[0] + ((i & 1) - 0.5) * r.size[0], r.at[1] + (i & 2 ? r.size[1] : 0), r.at[2] + ((i >> 2) - 0.5) * r.size[2]);
        const x = p.dot(right),
          y = p.dot(upw);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      mid.add(p.set(r.at[0], r.at[1] + r.size[1] / 2, r.at[2]));
      n++;
    };
    for (const id of laid.spots.keys()) if (world ? shown(id) : shown(id) && regionOf(id).id === region) add(id);
    if (world) for (const l of LANDMARKS) if (laid.spots.has(l.room)) add(l.room);
    sorted = false;
    if (!n) return;
    mid.divideScalar(n);
    // slide the middle so that the picture, not the average room, is centred
    mid.addScaledVector(right, (x0 + x1) / 2 - mid.dot(right)).addScaledVector(upw, (y0 + y1) / 2 - mid.dot(upw));
    goal.target.copy(mid);
    const t = 2 * Math.tan((FOV * Math.PI) / 360);
    goal.dist = T.MathUtils.clamp(Math.max(((y1 - y0) * 1.12 * chart!.h) / free.h, ((x1 - x0) * (world ? 1.22 : 1.12) * chart!.h) / free.w) / t + 24, 120, 2300);
  }

  /** The next room in a direction, as it looks from here; one you can walk straight into comes first. */
  function step(dir: 'up' | 'down' | 'left' | 'right') {
    const from = chosen ?? nearest();
    if (!from) return;
    if (!chosen) return choose(from);
    const q = laid.spots.get(from)!,
      mid = (id: string): P3 => {
        const s = laid.spots.get(id)!;
        return [s.at[0], s.at[1] + s.size[1] * 0.3, s.at[2]];
      };
    const o = { ...chart!.project([q.at[0], q.at[1] + q.size[1] * 0.3, q.at[2]]) };
    const [ux, uy] = dir === 'up' ? [0, -1] : dir === 'down' ? [0, 1] : dir === 'left' ? [-1, 0] : [1, 0];
    const doors = new Set(atlas().rooms.get(from)!.doors.map((d) => atlas().across(d, from)));
    let best: string | null = null,
      least = Infinity;
    for (const id of laid.spots.keys()) {
      if (id === from || !shown(id)) continue;
      if (!world && regionOf(id).id !== region && !doors.has(id)) continue;
      const p = chart!.project(mid(id)),
        dx = p.x - o.x,
        dy = p.y - o.y,
        along = dx * ux + dy * uy,
        across = Math.abs(dx * uy) + Math.abs(dy * ux);
      if (along <= 2 || across > along * 2.4) continue;
      const score = (along + across * 2.2) * (doors.has(id) ? 0.45 : 1);
      if (score < least) {
        least = score;
        best = id;
      }
    }
    if (!best) return game.sound.play('ui-no', null, { gain: 0.3 });
    choose(best);
    game.sound.play('ui-move', null, { gain: 0.6 });
  }
  function nearest() {
    const id = here();
    if (id && shown(id) && (world || regionOf(id).id === region)) return id;
    let best: string | null = null,
      least = Infinity;
    for (const r of laid.spots.keys()) {
      if (!shown(r) || (!world && regionOf(r).id !== region)) continue;
      const s = laid.spots.get(r)!,
        p = chart!.project([s.at[0], s.at[1], s.at[2]]),
        d = Math.hypot(p.x - chart!.w / 2, p.y - chart!.h / 2);
      if (d < least) {
        least = d;
        best = r;
      }
    }
    return best;
  }

  /* ---------- hands ---------- */
  const turn = (dx: number, dy: number) => {
    goal.yaw -= dx;
    sorted = false;
    goal.pitch = T.MathUtils.clamp(goal.pitch + dy, 0.02, 1.5);
  };
  const right = new T.Vector3(),
    upward = new T.Vector3();
  const perTexel = () => (2 * goal.dist * Math.tan((FOV * Math.PI) / 360)) / chart!.h;
  /** Move the picture by texels. */
  function slide(dx: number, dy: number) {
    chart!.axes(right, upward);
    const k = perTexel();
    goal.target.addScaledVector(right, -dx * k).addScaledVector(upward, dy * k);
    goal.target.clamp(new T.Vector3(-330, -290, -320), new T.Vector3(330, 340, 290));
  }
  /** Closer or further, keeping what is under the pointer where it is. */
  function zoom(by: number, x = chart!.w / 2 + shift.gx, y = chart!.h / 2 + shift.gy) {
    const was = goal.dist;
    goal.dist = T.MathUtils.clamp(goal.dist * by, 60, 2300);
    const k = 1 - goal.dist / was;
    chart!.axes(right, upward);
    const m = (2 * was * Math.tan((FOV * Math.PI) / 360)) / chart!.h;
    goal.target.addScaledVector(right, (x - chart!.w / 2 - shift.gx) * m * k).addScaledVector(upward, -(y - chart!.h / 2 - shift.gy) * m * k);
  }
  const fingers = new Map<number, { x: number; y: number }>();
  let moved = 0,
    pressed = 0,
    pan = false;
  const spot = (e: PointerEvent | WheelEvent) => {
    const r = el.getBoundingClientRect(),
      px = texel();
    return { x: (e.clientX - r.left) / px, y: (e.clientY - r.top) / px };
  };
  const canPick = (id: string) => shown(id) && (world || regionOf(id).id === region || (lit.get(id) ?? 0) > 0.3);
  surface.addEventListener('pointerdown', (e) => {
    surface.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, spot(e));
    if (fingers.size === 1) {
      moved = 0;
      pressed = performance.now();
    } else moved = 99;
    pan = e.button === 2 || e.button === 1 || e.shiftKey;
    surface.classList.add('is-held');
  });
  surface.addEventListener('pointermove', (e) => {
    const q = spot(e),
      was = fingers.get(e.pointerId);
    if (!was) {
      if (e.pointerType !== 'mouse') return;
      const id = chart!.pick(q.x, q.y, canPick);
      if (id !== hover) {
        hover = id;
        dirty = true;
        surface.classList.toggle('is-over', !!id);
      }
      return;
    }
    const dx = q.x - was.x,
      dy = q.y - was.y;
    if (fingers.size === 1) {
      moved += Math.hypot(dx, dy) * texel();
      if (moved > 5) pan ? slide(dx, dy) : turn((dx * texel()) / 220, (dy * texel()) / 260);
    } else {
      const other = [...fingers].find(([k]) => k !== e.pointerId)![1];
      const a = Math.hypot(was.x - other.x, was.y - other.y),
        b = Math.hypot(q.x - other.x, q.y - other.y);
      slide(dx / 2, dy / 2);
      if (a > 4 && b > 4) zoom(a / b, (q.x + other.x) / 2, (q.y + other.y) / 2);
      const twist = Math.atan2(q.y - other.y, q.x - other.x) - Math.atan2(was.y - other.y, was.x - other.x);
      if (Math.abs(twist) < 1) goal.yaw += twist;
    }
    fingers.set(e.pointerId, q);
    dirty = true;
    sorted = false;
  });
  const lift = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    if (!fingers.size) surface.classList.remove('is-held');
    if (e.type !== 'pointerup' || moved > 5 || performance.now() - pressed > 600 || e.button > 0) return;
    const q = spot(e),
      id = chart!.pick(q.x, q.y, canPick);
    if (id && id === chosen) touched = chart!.floor(q.x, q.y, id);
    if (id !== chosen) {
      choose(id);
      if (id) touched = chart!.floor(q.x, q.y, id);
    }
    game.sound.play(id ? 'ui-ok' : 'ui-move', null, { gain: 0.5 });
  };
  surface.addEventListener('pointerup', lift);
  surface.addEventListener('pointercancel', lift);
  surface.addEventListener('pointerleave', () => {
    if (!fingers.size) hover = null;
  });
  surface.addEventListener('dblclick', () => chosen && choose(chosen, true));
  surface.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener(
    'wheel',
    (e) => {
      if (card.contains(e.target as Node) || keyCard.contains(e.target as Node)) return;
      e.preventDefault();
      const q = spot(e);
      zoom(Math.exp(T.MathUtils.clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0016), q.x, q.y);
    },
    { passive: false },
  );
  addEventListener('keyup', (e) => held.delete(e.code), { signal: game.signal });
  addEventListener('blur', () => held.clear(), { signal: game.signal });

  const onSurface = () => document.activeElement === surface || !el.contains(document.activeElement);
  const padWas = new Set<number>();
  /** The sticks, the triggers and the buttons that are not for moving focus. */
  function padHands(dt: number) {
    const gp = thePad();
    if (!gp) return;
    const [lx, ly, rx, ry] = [0, 1, 2, 3].map((i) => axis(gp, i));
    if (legend) {
      if (ry) keyCard.scrollTop += ry * dt * 520;
    } else if (rx || ry) turn(rx * dt * 2.4, ry * dt * 1.6);
    if (lx || ly) slide(-lx * dt * 260, -ly * dt * 260);
    const near = (gp.buttons[7]?.value ?? 0) - (gp.buttons[6]?.value ?? 0);
    if (Math.abs(near) > 0.08) zoom(Math.exp(-near * dt * 1.6));
    const hit = (b: number) => {
      const down = !!gp.buttons[b]?.pressed,
        fresh = down && !padWas.has(b);
      if (down) padWas.add(b);
      else padWas.delete(b);
      return fresh;
    };
    if (hit(2)) bPin.click();
    if (hit(3)) look(!world);
    if (hit(9)) setKey(!legend);
    if (hit(10)) findMe();
    if (hit(11)) setEnds(!ends);
    if (hit(8)) close();
  }

  const layer: Layer = {
    el,
    pause: true,
    menu: () => {}, // Start shows the marks here: see padHands
    first: () => surface,
    back() {
      if (legend) setKey(false);
      else if (ends) setEnds(false);
      else close();
    },
    nav(n: Nav) {
      if (legend && (n === 'up' || n === 'down')) {
        keyCard.scrollTop += n === 'up' ? -80 : 80;
        return true;
      }
      // B does what the Close label says even after a mouse click on a tool.
      if (n === 'back' && (legend || ends || bar.contains(document.activeElement) || document.activeElement === bClose)) return false;
      if (n === 'prev' || n === 'next') {
        toRegion(n === 'prev' ? -1 : 1);
        return true;
      }
      if (!onSurface()) {
        // up off the toolbar, or left out of the slip, is back to the map
        const on = document.activeElement!;
        if (n === 'back' || (n === 'up' && bar.contains(on)) || (n === 'left' && card.contains(on) && !on.classList.contains('ul-map-pin'))) {
          surface.focus();
          return true;
        }
        return false;
      }
      if (n === 'back') return false;
      if (n === 'ok') {
        if (!chosen) choose(nearest());
        else if (goal.dist > 140) choose(chosen, true);
        else (card.querySelector<HTMLElement>('button') ?? surface).focus();
        return true;
      }
      // the left stick moves the picture; only the D-pad and the keys go from room to room
      const gp = thePad();
      if (gp && ![12, 13, 14, 15].some((b) => gp.buttons[b]?.pressed) && Math.hypot(axis(gp, 0), axis(gp, 1)) > 0.4) return true;
      step(n);
      return true;
    },
    key(e) {
      if (['KeyQ', 'KeyE', 'KeyR', 'KeyF', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'].includes(e.code)) {
        held.add(e.code);
        return true;
      }
      if (e.repeat) return false;
      if (e.code === 'KeyM') close();
      else if (e.code === 'KeyV') look(!world);
      else if (e.code === 'KeyL') setEnds(!ends);
      else if (e.code === 'KeyX') bPin.click();
      else if (e.code === 'KeyC') findMe();
      else if (e.code === 'KeyK') setKey(!legend);
      else if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement === surface) return layer.nav!('ok');
      else return false;
      return true;
    },
  };

  /* ---------- opening, closing ---------- */
  /** Rooms are sewn in from where you stand outward, all of it inside a third of a second. */
  function sewIn(ids: Iterable<string>, seconds: number, from: P3 | null) {
    if (still.matches) {
      for (const id of ids) born.set(id, -9);
      chart!.pace(0.001);
      return;
    }
    const list = [...ids].map((id) => ({ id, d: from ? dist(laid.spots.get(id)!.at, from) : 0 })).sort((a, b) => a.d - b.d),
      far = list.at(-1)?.d || 1;
    for (const { id, d } of list) born.set(id, now + (d / far) * seconds * 0.55);
    chart!.pace(seconds * 0.4);
  }
  const born = new Map<string, number>();
  let device = game.input.device;
  function labelKeys() {
    device = game.input.device;
    for (const k of el.querySelectorAll<HTMLElement>('.ul-map-cap')) {
      const word = device === 'touch' ? '' : k.dataset[device === 'pad' ? 'pad' : 'key']!;
      k.textContent = word;
      k.hidden = !word;
    }
    if (legend) fillKey();
  }
  function show(opts: { board?: string; region?: string } = {}) {
    if (open) return;
    build();
    const id = here();
    if (game.area?.id === 'sampler' || game.area?.id === 'dream' || !id || !laid.spots.has(id)) {
      game.ui.toast('This place is not on any map.');
      return;
    }
    let fresh: string[] = [];
    if (opts.board) fresh = tell(game, opts.board);
    open = true;
    world = false;
    ends = false;
    legend = false;
    keyCard.hidden = true;
    region = opts.board ?? opts.region ?? regionOf(id).id;
    chosen = region === regionOf(id).id && !opts.board ? id : null;
    hover = null;
    touched = null;
    held.clear();
    fingers.clear();
    root.append(el);
    aim.textContent = purpose(game);
    size();
    labelKeys();
    refresh();
    describe();
    fitPin();
    margins();
    fit();
    if (chosen) {
      // where you are, with as much round it as the place needs, but never so far off that you can't find yourself
      const s = laid.spots.get(chosen)!;
      goal.dist = Math.min(goal.dist, 420);
      goal.target.lerp(new T.Vector3(s.at[0], s.at[1] + s.size[1] / 2, s.at[2]), 0.45);
    }
    snap();
    if (!still.matches) view.dist = goal.dist * 1.07;
    for (const r of laid.spots.keys()) lit.set(r, want.get(r)!.lit);
    sewIn([...laid.spots.keys()].filter(shown), 0.3, me());
    if (fresh.length) {
      telling = 1.4;
      sewIn(fresh, 1.4, me());
      say(`${fresh.length} ${fresh.length === 1 ? 'room' : 'rooms'} copied off the board.`);
    }
    known.news();
    el.classList.add('is-in');
    game.sound.play('ui-map-open');
    desk.open(layer);
  }
  function snap() {
    view.target.copy(goal.target);
    view.dist = goal.dist;
    view.yaw = goal.yaw;
    view.pitch = goal.pitch;
    shift.x = shift.gx;
    shift.y = shift.gy;
  }
  function close() {
    if (!open) return;
    open = false;
    held.clear();
    el.classList.remove('is-in');
    // keep the angle you like; whole turns are nothing to unwind next time
    goal.yaw = view.yaw = ((((goal.yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    game.sound.play('ui-map-close');
    cornerFor = '';
    desk.close(layer);
  }
  function size() {
    if (!chart) return;
    const px = texel(),
      w = Math.ceil((root.clientWidth || 2) / px),
      t = Math.ceil((root.clientHeight || 2) / px);
    chart.size(w, t);
    if (sheet.w !== w || sheet.h !== t) sheet = pen(w, t, glyphs);
    glyphs.style.width = w * px + 'px';
    glyphs.style.height = t * px + 'px';
    dirty = true;
  }
  const watch = new ResizeObserver(() => {
    if (!open) return;
    size();
    margins();
  });
  watch.observe(root);
  // A long purpose wraps. Keep Marks below the last line at every text size.
  const fitKey = new ResizeObserver(() => el.style.setProperty('--key-top', head.offsetTop + head.offsetHeight + 8 + 'px'));
  fitKey.observe(head);

  /* ---------- every step, every picture ---------- */
  function update(dt: number) {
    now += dt;
    if (!open) return;
    if (device !== game.input.device) labelKeys();
    padHands(dt);
    const on = (a: string, b = '') => (held.has(a) || held.has(b) ? 1 : 0);
    const q = on('KeyE') - on('KeyQ'),
      f = on('KeyR') - on('KeyF'),
      z = on('Equal', 'NumpadAdd') - on('Minus', 'NumpadSubtract');
    if (q || f) turn(-q * dt * 2, f * dt * 1.3);
    if (z) zoom(Math.exp(-z * dt * 1.8));
    const k = still.matches ? 1 : 1 - Math.exp(-dt * 13);
    const ease = (a: number, b: number, eps: number) => {
      if (Math.abs(a - b) < eps) return b;
      dirty = true;
      return a + (b - a) * k;
    };
    view.yaw = ease(view.yaw, goal.yaw, 1e-4);
    view.pitch = ease(view.pitch, goal.pitch, 1e-4);
    view.dist = ease(view.dist, goal.dist, 0.02);
    for (const a of ['x', 'y', 'z'] as const) view.target[a] = ease(view.target[a], goal.target[a], 0.01);
    shift.x = ease(shift.x, shift.gx, 0.05);
    shift.y = ease(shift.y, shift.gy, 0.05);
    for (const [id, w] of want) lit.set(id, ease(lit.get(id) ?? 0, w.lit, 0.004));
    if (telling > 0) {
      telling -= dt;
      dirty = true;
      if ((ticks += dt) > 0.11) {
        ticks = 0;
        game.sound.play('ui-sew', null, { gain: 0.35 });
      }
    }
  }

  /** Draws the map over the whole canvas. False when it isn't up, and then the world is drawn as usual. */
  function draw(renderer: T.WebGLRenderer) {
    if (!open || !chart) return false;
    const t = performance.now();
    // nothing but the breathing of the room you're in: twelve pictures a second will do
    if (!dirty && t - drawn < 80) return true;
    drawn = t;
    dirty = false;
    const px = texel();
    for (const [id, w] of want) chart.room(id, { kind: w.kind, lit: lit.get(id)!, mark: id === chosen ? 2 : id === hover ? 1 : 0, here: id === here() }, born.get(id) ?? -9);
    chart.mood(view.target.y);
    chart.aim(view, Math.round(shift.x), Math.round(shift.y));
    const c = renderer.domElement,
      s = c.height / (root.clientHeight || 1);
    const w = chart.w * px * s,
      hh = chart.h * px * s;
    chart.render(renderer, now, { x: 0, y: c.height - hh, w, h: hh });
    over();
    return true;
  }
  /** Marks, the tape, the needle and the names, over the picture. */
  function over() {
    const p = sheet,
      C = chart!;
    p.clear();
    const mpt = perTexelNow(),
      near = mpt < 0.62;
    const at = (m: Mark) => C.project(m.at);
    const order = marks.map((m) => ({ m, s: { ...at(m) }, l: lit.get(m.room) ?? 0 })).filter((e) => e.l > 0.2 && e.s.depth > 0);
    order.sort((a, b) => b.s.depth - a.s.depth);
    // From far off keep just the ways on, new conversations and your own pins.
    const few = world && mpt > 0.7;
    for (const { m, s, l } of order) {
      if (few && !m.end && !m.stopped && !m.shaft && !m.news) continue;
      if (m.far && (mpt > 0.9 || l < 0.6)) continue;
      const age = now - (born.get(m.room) ?? -9);
      if (age < 0.12) continue;
      p.c.globalAlpha = l < 0.7 ? 0.55 : 1;
      if (few && (m.end || m.stopped)) {
        put(p, m.end ? 'end' : 'cross', m.end ? THREAD : CHALK, s.x, s.y);
        continue;
      }
      if (m.end || m.stopped) {
        put(p, m.art, m.color, s.x, s.y);
        // seen and never tried: a thread hangs out of it. Tried and shut: crossed off.
        put(p, m.end ? 'end' : 'cross', m.end ? THREAD : '#d8c9a4', s.x + 5, s.y + (ends && !still.matches ? Math.round(Math.sin(now * 5) * 1) : 0) + 5);
      } else put(p, m.art, m.color, s.x, s.y, m.foot ? 'foot' : 'mid', m.shaft);
      if (m.news) drawBell(p.c, s.x, s.y - 11, 12);
    }
    p.c.globalAlpha = 1;
    if (world) {
      if (!sorted && Math.abs(view.yaw - goal.yaw) < 0.01 && Math.abs(view.dist / goal.dist - 1) < 0.02 && !fingers.size) sortNames();
      for (const t of tagged) {
        const q = C.project(t.at),
          px = texel(),
          above = t.y / px < q.y;
        if (narrow) thread(p, (t.x + t.w / 2) / px, (t.y + (above ? 32 : 8)) / px, q.x, q.y, t.hex);
        else thread(p, t.left ? (t.x + t.w) / px + 3 : t.x / px - 3, (t.y + 21) / px, q.x, q.y, t.hex);
      }
      for (const l of LANDMARKS) {
        const r = laid.spots.get(l.room);
        if (!r) continue;
        const s = C.project([r.at[0], r.at[1] + r.size[1] * l.up, r.at[2]]);
        put(p, l.art, shown(l.room) ? '#fff0c8' : '#b8a980', s.x, s.y - 4, 'foot');
      }
    }
    const m = me();
    if (m) {
      const a = { ...C.project(up(m, 0.8)) },
        p0 = game.player.yaw,
        far = 6;
      const b = C.project([m[0] + Math.sin(p0) * far, m[1] + 0.8, m[2] + Math.cos(p0) * far]);
      const real = !!standing(game);
      youAreHere(p, a.x, a.y, real ? Math.atan2(b.x - a.x, -(b.y - a.y)) : 0, near ? 7 : 6);
    }
    tape(p, mpt);
    needle(p);

    /* names */
    const show = hover && hover !== chosen ? hover : chosen;
    if (show && telling <= 0) {
      const r = laid.spots.get(show)!,
        q = C.project([r.at[0], r.at[1] + r.size[1], r.at[2]]);
      if (tag.dataset.for !== show) {
        tag.dataset.for = show;
        tag.textContent = nameOf(show);
      }
      const half = tag.offsetWidth / 2 + 8,
        W = root.clientWidth;
      const x = Math.max(half, Math.min(W - half, q.x * texel())),
        top = head.offsetTop + head.offsetHeight + 26;
      let y = Math.max(top, q.y * texel() - 6);
      for (const { m, s } of order) {
        if (!m.news || Math.abs(s.x * texel() - x) > half) continue;
        const above = (s.y - 25) * texel();
        if (above < y && (s.y - 10) * texel() > y - tag.offsetHeight) y = Math.max(top, above);
      }
      tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      tag.classList.toggle('is-in', C.project(r.at).depth > 0);
    } else tag.classList.remove('is-in');
  }
  /** A basting thread from a name to its place: long stitches, with a knot at the far end. */
  function thread(p: Pen, x0: number, y0: number, x1: number, y1: number, color: string) {
    const L = Math.hypot(x1 - x0, y1 - y0),
      n = Math.max(1, Math.round(L / 8));
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 0.62) / n,
        at = (k: number) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * Math.min(14, L * 0.07)];
      const [ax, ay] = at(a),
        [bx, by] = at(b);
      p.line(ax, ay + 1, bx, by + 1, ink.void);
      p.line(ax, ay, bx, by, color);
    }
    p.box(Math.round(x1) - 2, Math.round(y1) - 2, 4, 4, ink.void);
    p.box(Math.round(x1) - 1, Math.round(y1) - 1, 2, 2, '#fff6da');
  }
  const perTexelNow = () => (2 * view.dist * Math.tan((FOV * Math.PI) / 360)) / chart!.h;

  /** A dressmaker's tape down the left edge: how high each thing is, in metres from the floor of Selvage. */
  function tape(p: Pen, mpt: number) {
    const slim = narrow || p.h < 250,
      W = slim ? 5 : 9,
      top = 0,
      bottom = p.h;
    const c = Math.cos(view.pitch);
    p.box(0, top, W, bottom - top, '#5d4b2a');
    p.box(1, top, W - 2, bottom - top, '#a88a4c');
    p.box(W, top, 1, bottom - top, ink.void);
    const y0 = chart!.h / 2 + shift.y;
    if (c > 0.25) {
      const per = mpt / c, // metres of height to a texel
        stepBy = [5, 10, 20, 50, 100, 200].find((s) => s / per > 22) ?? 200;
      const base = -14,
        of = (y: number) => y0 - (y - view.target.y) / per;
      const hi = view.target.y + y0 * per,
        lo = view.target.y - (p.h - y0) * per;
      for (let n = Math.ceil((lo - base) / stepBy); n * stepBy + base < hi; n++) {
        const y = Math.round(of(n * stepBy + base));
        p.box(1, y, W - 2, 1, ink.ink);
        const word = String(Math.abs(n * stepBy));
        for (let i = 1; i < 5; i++) p.box(1, Math.round(of((n + i / 5) * stepBy + base)), W >> 1, 1, '#5d4b2a');
        if (slim) continue;
        if (n < 0) p.box(W + 4, y, 3, 1, ink.bone2);
        number(p, word, W + 9, y - 3, n ? ink.bone2 : ink.thread, ink.void);
      }
      const m = me();
      if (m) {
        const y = Math.round(Math.max(3, Math.min(p.h - 4, of(m[1]))));
        for (let i = 0; i < 4; i++) p.box(W - 1 + i, y - (3 - i), 1, (3 - i) * 2 + 1, i ? '#fff6da' : ink.void);
      }
    }
  }
  /** A needle on a thread that keeps pointing north. */
  function needle(p: Pen) {
    // bottom left, or under Close where the tools take the whole foot of the screen
    const px = texel(),
      x = narrow ? p.w - 18 : p.h < 250 ? 24 : 58,
      y = narrow ? (world ? Math.round((bar.offsetTop - Math.ceil(tagged.length / 4) * ROW) / px) - 18 : Math.round((head.offsetTop + head.offsetHeight) / px) + 20) : p.h - 22,
      sx = -Math.sin(view.yaw),
      sy = -Math.cos(view.yaw) * Math.max(0.3, Math.sin(view.pitch));
    p.disc(x, y, 12, 'rgba(15,12,9,.55)');
    const dx = -sx * 10,
      dy = sy * 10;
    p.line(x - dx, y - dy, x + dx, y + dy, ink.void, 3);
    p.line(x - dx, y - dy, x, y, ink.bone3, 1);
    p.line(x, y, x + dx, y + dy, ink.bone, 2);
    p.art(Math.round(x + dx * 1.7) - 2, Math.round(y + dy * 1.7) - 3, ['#...#', '##..#', '#.#.#', '#..##', '#...#'], { '#': ink.bone });
  }

  /* ---------- the corner ---------- */
  let cornerFor = '';
  /** The room you're in and its ways out, small, over the game. Texels; `x`, `y` from the bottom left of the canvas, in its own pixels. */
  function corner(renderer: T.WebGLRenderer, box: { x: number; y: number; w: number; h: number }, p: Pen, px: number, ox: number, oy: number) {
    const id = here();
    if (!chart || open || !id || !laid.spots.has(id)) return;
    const w = Math.round(box.w),
      t = Math.round(box.h);
    chart.size(w, t);
    const m = knownOf(game);
    if (id !== cornerFor) {
      cornerFor = id;
      for (const r of laid.spots.keys()) chart.room(r, { kind: r === id ? 2 : 0, lit: 1, mark: 0, here: r === id }, -9);
      chart.choose(null);
      chart.strands([]);
    }
    const s = laid.spots.get(id)!,
      at = me()!;
    const small: View = {
      target: new T.Vector3(at[0], at[1] + 2, at[2]),
      // close enough to see which way the doors are, whatever the room's size
      dist: T.MathUtils.clamp(Math.hypot(s.size[0], s.size[2]) * 2.3, 70, 190),
      yaw: Math.atan2(game.camera.position.x - game.player.pos.x, game.camera.position.z - game.player.pos.z),
      pitch: 0.95,
    };
    chart.aim(small);
    const k = (renderer.domElement.height / (root.clientHeight || 1)) * px;
    chart.render(renderer, now, { x: box.x * k, y: box.y * k, w: w * k, h: t * k }, true);
    for (const d of atlas().rooms.get(id)!.doors) {
      const how = stand(game, d, id);
      if (!how) continue;
      const q = chart.project(up(sill(d, id), 1));
      if (q.x < 3 || q.y < 3 || q.x > w - 3 || q.y > t - 3) continue;
      put(p, how === 'ready' ? 'opening' : how === 'been' ? 'dot' : how === 'loose' ? 'end' : 'cross', how === 'loose' || how === 'ready' ? THREAD : BONE, ox + q.x, oy + q.y);
    }
    for (const n of m.pins) {
      if (n.room !== id) continue;
      const q = chart.project(n.at);
      if (q.x > 3 && q.y > 9 && q.x < w - 3 && q.y < t - 3) put(p, pinArt[n.shape], pinHue[n.shape], ox + q.x, oy + q.y, 'foot', true);
    }
    const a = { ...chart.project(up(at, 0.8)) },
      b = chart.project([at[0] + Math.sin(game.player.yaw) * 5, at[1] + 0.8, at[2] + Math.cos(game.player.yaw) * 5]);
    youAreHere(p, ox + a.x, oy + a.y, Math.atan2(b.x - a.x, -(b.y - a.y)), 5);
  }

  return {
    get open() {
      return open;
    },
    show,
    close,
    toggle: () => (open ? close() : show()),
    /** Lay the rooms out and compile, so that the first look is as quick as the rest. */
    prepare: build,
    update,
    draw,
    corner,
    /** For tests: how long the last open took is measured from outside; this is what is on the glass. */
    state: () => ({ world, region, chosen, ends, legend, dist: goal.dist, yaw: goal.yaw, marks: marks.length }),
    dispose() {
      watch.disconnect();
      fitKey.disconnect();
      clearTimeout(saying);
      chart?.dispose();
      el.remove();
    },
  };
}
export type GameMap = ReturnType<typeof makeMap>;
