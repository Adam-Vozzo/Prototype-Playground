import { teaHouse } from '../spur.ts';
import { ArrowLeft, ArrowUp, ArrowUpLeft, ArrowUpRight, CarFront, Check, ChevronLeft, ChevronRight,
  Coffee, Flag, Fuel, List, Locate, MapPinOff, Minus, MountainSnow, Navigation2, Plus, Route, Scan,
  Ticket, Timer, Warehouse, X, Zap } from 'lucide';
import { h, useStyles } from '../../../../lib/dom.ts';
import { icon } from '../../../../lib/icon.ts';
import type { Navigation, Place } from '../navigation.ts';
import { links as outward } from '../layout/index.ts';
import { chart } from './chart.ts';
import { controls } from './controls.ts';
import { connectDial, encoder, keyLights, nameplate } from './fascia.ts';
import { marquee } from './marquee.ts';
import { approach, destination, distance, firstTurn, type Trip } from './survey.ts';
import css from './style.css?inline';

type Options = { x: number; yaw?: number; units: number; touch: boolean; pad: boolean };
const kinds = {
  garage: ['Garage', Warehouse], meet: ['Car meet', CarFront], sprint: ['Sprint', Flag],
  toll: ['Toll gate', Ticket], vista: ['Vista', MountainSnow], rest: ['Rest stop', Coffee],
  fuel: ['Gas station', Fuel],
} as const;

function sign(place: Place, visited: boolean) {
  const tile = h('span', { class: 'lb-map-symbol', 'data-kind': place.kind, 'aria-hidden': 'true' });
  if (place.kind === 'toll') tile.textContent = 'TOLL';
  else tile.append(icon(kinds[place.kind][1], place.kind === 'fuel' ? 21 : 19));
  if (visited) tile.append(icon(Check, 15, 'lb-map-stamp'));
  return tile;
}
function shortcut(key: string, pad: string) {
  return h('kbd', {}, h('span', {}, key), h('span', {}, pad));
}
function button(name: string, label: string, click: () => void, ...items: (Node | string)[]) {
  return h('button', { class: 'lb-map-' + name, type: 'button', 'aria-label': label, title: label, onclick: click }, ...items);
}

function activity(place: Place, best: number) {
  switch (place.kind) {
    case 'sprint': return [
      icon(Timer), h('div', {},
        h('strong', {}, 'Clean 1 km', best > 0 ? ' · Best ' + best.toFixed(2) + ' s' : ''),
        h('span', {}, best > 0 ? 'New best ¥250 · Repeat ¥110' : 'First clean run pays ¥250')),
    ];
    case 'toll': return [icon(Ticket), 'Pass without contact for ¥60'];
    case 'garage': return [icon(Warehouse), directions('Drive into the left opening', 'Get out to choose and tune a car')];
    case 'meet': return [icon(CarFront), directions('Drive into the left opening', 'Park inside · Get out on foot')];
    case 'vista': return [icon(MountainSnow), place.id===teaHouse.id
      ? directions('Turn left at Tern Point PA', 'Climb 6 km to the summit')
      : 'Park on the left to take a photo'];
    case 'rest': return [icon(Zap), directions('Pull in or take a space', place.id % 34 === 10 ? 'Walk over the expressway' : 'Full boost · Walk to the counter')];
    case 'fuel': return [icon(Fuel), directions('Drive onto the left apron', 'Stop at 02 for free service')];
  }
}
function directions(entry: string, result: string) {
  return h('div', {}, h('strong', {}, entry), h('span', {}, result));
}

export function openMap(host: HTMLElement, nav: Navigation, options: Options, close: (set?: Place | null) => void) {
  const controller = new AbortController(), { signal } = controller;
  useStyles(css, signal);
  const priorFocus = document.activeElement;
  const direction = nav.link.id >= outward.length ? 'Southbound' : 'North Quay out';
  const root = h('section', { class: 'lb-map', tabindex: -1, role: 'dialog', 'aria-modal': 'true',
    'aria-label': 'Freeway map', 'aria-description': direction,
    'data-input': options.pad ? 'pad' : options.touch ? 'touch' : 'keys' });
  // The host keeps the player's motion setting on the paused menu.
  root.toggleAttribute('data-quiet', !!host.querySelector('.lb-ui[data-quiet]'));
  const fmt = (m: number) => distance(m, options.units);
  const total = nav.links.reduce((sum, road) => sum + road.length, 0);
  const coverage = nav.links.length === outward.length * 2 ? distance(total / 2, options.units, 0) + ' × 2' : fmt(total);
  // Compare pumps by their shortest drive from here, even with another
  // route active. A station just behind the car can be a full loop away.
  const trips: Trip[] = nav.places.map(place => place.kind !== 'fuel' && place.id === nav.target?.id && nav.path.length
    ? { place, path: nav.path, steps: nav.steps, distance: nav.remaining }
    : { place, ...nav.preview(place) }).sort((a, b) => a.distance - b.distance);
  const nearest = trips.find(t => t.place.kind === 'fuel' && t.path.length && Number.isFinite(t.distance));
  // Keep the order stable as the car moves. From All, one step left
  // always compares the stations, one step right finds the garage.
  const types = (Object.keys(kinds) as Place['kind'][]).filter(kind => trips.some(t => t.place.kind === kind));
  const active = trips.find(t => t.place.id === nav.target?.id);
  let selection = active ?? trips.find(t => t.place.kind === 'meet') ?? trips[0];
  let visible = trips, filter = 0, closed = false;
  const focus = () => root.focus({ preventScroll: true });

  const header = h('header', { class: 'lb-map-head' },
    h('h2', {}, 'Freeway ', h('em', {}, 'map')),
    h('div', {}, h('span', {}, coverage), h('i'),
      h('span', {}, nav.visited.filter(Boolean).length + '/' + nav.links.length, h('span', {}, ' links'), ' driven')));
  const backButton = button('back', 'Back to drive', back, icon(ArrowLeft), 'Back', shortcut('M', 'B'));
  const gps = h('div', { class: 'lb-map-gps', hidden: !nav.target },
    h('span', {}, 'GPS · ' + (nav.target?.name ?? '')),
    button('clear', 'Clear GPS', clear, icon(MapPinOff), 'Clear GPS', shortcut('X', 'X')));
  const forward = nav.link.tangent(nav.s), heading = icon(Navigation2, 19);
  const angle = Math.atan2(forward.x, -forward.z) - (options.yaw || 0);
  heading.style.transform = 'rotate(' + angle + 'rad)';
  const status = h('div', { class: 'lb-map-position' },
    h('div', {}, heading, h('b', {}, nav.link.code), h('strong', {}, nav.link.name),
      h('span', {}, nav.link.district)), gps);

  const canvas = h('canvas', { 'aria-label': 'North-up road map. Choose a destination to preview its driving route.' });
  const stage = h('div', { class: 'lb-map-stage' }, canvas);
  const ruler = h('span', { class: 'lb-map-scale' });
  const markers = trips.map(trip => {
    const { place } = trip;
    const visited = nav.stamps?.[place.id] ?? false;
    const pin = button('pin', place.name + ' · ' + kinds[place.kind][0] + (visited ? ' · Visited' : ''),
      () => pick(trip), sign(place, visited));
    pin.tabIndex = -1; // The same places have keyboard-accessible rows in the directory.
    pin.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') map.highlight(place); });
    pin.addEventListener('pointerleave', () => map.highlight());
    pin.toggleAttribute('data-gps', place.id === nav.target?.id);
    stage.append(pin);
    const end = approach(trip);
    const anchor = destination(nav.links[end.link], end);
    return { place, anchor, button: pin };
  });
  const label = h('strong'), counter = h('span');
  const filterRow = h('div', { class: 'lb-map-filter' },
    button('cycle', 'Previous category', () => changeFilter(-1), icon(ChevronLeft)),
    h('div', { 'aria-live': 'polite' }, label, counter),
    button('cycle', 'Next category', () => changeFilter(1), icon(ChevronRight)),
    button('hide', 'Close destinations', () => directory(false), icon(X)));
  const rows = trips.map(trip => {
    const { place } = trip, road = nav.links[place.link], [kind] = kinds[place.kind];
    const range = Number.isFinite(trip.distance) ? fmt(trip.distance) : 'No route';
    const visited = nav.stamps?.[place.id] ?? false;
    const row = button('row', 'Preview ' + place.name + ', ' + kind + ', ' + range + (visited ? ', visited' : ''), () => pick(trip),
      sign(place, visited), h('span', {}, h('strong', {}, place.name), h('small', {}, kind + ' · ' + road.code)),
      h('b', {}, range));
    if (place.id === nav.target?.id) row.querySelector('small')!.prepend('GPS · ');
    return row;
  });
  const list = h('div', { class: 'lb-map-list', role: 'group', 'aria-label': 'Destinations' }, ...rows);
  const directoryPanel = h('div', { class: 'lb-map-index', id: 'lb-map-index' }, filterRow, list);
  const show = button('show', 'Destinations', () => directory(!root.hasAttribute('data-open')), icon(List), 'Places');
  show.setAttribute('aria-expanded', 'false');
  show.setAttribute('aria-controls', directoryPanel.id);

  const image = h('canvas', { width: 720, height: 224, 'aria-hidden': 'true' });
  const title = h('strong'), tag = h('small'), location = h('span'), amount = h('b');
  const advice = h('div', { class: 'lb-map-activity' });
  const turn = h('div', { class: 'lb-map-turn' });
  const action = h('strong'), dial = encoder();
  const set = button('set', 'Set GPS', confirm, dial,
    h('span', { class: 'lb-map-readout' }, icon(Route, 20), action, shortcut('Enter', 'A')));
  set.setAttribute('aria-keyshortcuts', 'Enter');
  set.setAttribute('aria-description', 'Turn or scroll to browse destinations. Press to confirm the displayed choice.');
  const lights = keyLights();
  const turnDial = connectDial(set, dial, browse, signal);
  const ticket = h('section', { class: 'lb-map-ticket', 'aria-live': 'polite', 'aria-atomic': 'true' },
    h('div', { class: 'lb-map-preview' }, image,
      button('step', 'Previous destination', () => browse(-1), icon(ChevronLeft, 22)),
      h('div', {}, tag, title, h('div', {}, amount, location)),
      button('step', 'Next destination', () => browse(1), icon(ChevronRight, 22))),
    advice, turn);

  const legend = h('div', { class: 'lb-map-key' }, h('span', {}, 'Driven'), h('span', {}, 'Unexplored'), h('span', {}, 'Tunnel'));
  const car = button('tool', 'Centre on car', () => locate(), icon(Locate), 'Car', shortcut('F', 'Y'));
  const frameRoute = button('tool', 'Show whole route', () => followRoute(), icon(Route), 'Route', shortcut('R', 'R3'));
  const fit = button('tool', 'Show full map', () => home(), icon(Scan), 'Fit', shortcut('0', 'L3'));
  const out = button('cycle', 'Zoom out', () => zoom(1 / 1.45), icon(Minus, 22));
  const zoomIn = button('cycle', 'Zoom in', () => zoom(1.45), icon(Plus, 22));
  const fuel = nearest && button('fuel', 'Nearest fuel · ' + nearest.place.name + ' · ' + fmt(nearest.distance),
    nearestFuel, icon(Fuel, 20), h('span', {}, h('i', {}, 'Nearest '), 'Fuel', h('b', {}, fmt(nearest.distance))), shortcut('G', 'Menu'));
  const tools = h('div', { class: 'lb-map-tools', role: 'group', 'aria-label': 'Navigation controls' },
    set, backButton, show, h('span', { class: 'lb-map-grille', 'aria-hidden': 'true' }), fuel,
    h('div', { class: 'lb-map-keys' }, car, frameRoute, fit),
    h('div', { class: 'lb-map-zoom', role: 'group', 'aria-label': 'Map zoom' }, out, h('span', {}, 'Zoom'), zoomIn));
  backButton.setAttribute('aria-keyshortcuts', 'Escape M');
  gps.querySelector('button')!.setAttribute('aria-keyshortcuts', 'X');
  fuel?.setAttribute('aria-keyshortcuts', 'G');
  car.setAttribute('aria-keyshortcuts', 'F');
  frameRoute.setAttribute('aria-keyshortcuts', 'R');
  fit.setAttribute('aria-keyshortcuts', 'Home 0');
  const help = h('div', { class: 'lb-map-help' },
    h('span', {}, shortcut('Up / Down', 'D-pad'), 'Browse'),
    h('span', {}, shortcut('Left / Right', 'LB / RB'), 'Filter'),
    h('span', {}, shortcut('WASD', 'LS'), 'Pan'),
    h('span', {}, shortcut('- / +', 'LT / RT'), 'Zoom'));

  const meter = h('div', { class: 'lb-map-meter' },
    h('div', { class: 'lb-map-ruler' }, h('b', {}, 'N', icon(ArrowUp, 16)), ruler), legend, help);
  const rail = h('div', { class: 'lb-map-rail' }, header, directoryPanel, ticket);
  const lcd = h('div', { class: 'lb-map-lcd' }, rail, status, stage, meter);
  const chassis = h('div', { class: 'lb-map-chassis' }, nameplate(direction), h('div', { class: 'lb-map-recess' }, lcd), tools);
  root.append(chassis);
  host.append(root);
  const views = { car, route: frameRoute, fit };
  const viewChanged = (mode: keyof typeof views | null) => {
    for (const [name, key] of Object.entries(views)) key.setAttribute('aria-pressed', String(name === mode));
  };
  viewChanged('fit');
  const map = chart(canvas, ruler, nav, markers, { x: options.x, angle, units: options.units },
    signal, [status.firstElementChild!, gps], viewChanged);

  function activate(key: HTMLElement) {
    if (root.hasAttribute('data-open')) directory(false);
    lights.press(key);
  }
  function locate() { activate(car); map.locate(); }
  function followRoute() { if (!frameRoute.disabled) { activate(frameRoute); map.followRoute(); } }
  function home() { activate(fit); map.home(); }
  function zoom(scale: number) { activate(scale > 1 ? zoomIn : out); map.zoom(scale); }

  function finish(value?: Place | null) {
    if (closed) return;
    closed = true;
    close(value);
  }
  function back() {
    if (root.hasAttribute('data-open')) directory(false);
    else finish();
  }
  function clear() { if (nav.target && !root.hasAttribute('data-open')) finish(null); }
  function confirm() {
    if (root.hasAttribute('data-open')) directory(false);
    else if (!set.disabled) finish(selection.place);
  }
  function reveal() {
    const row = rows[trips.indexOf(selection)], height = list.clientHeight;
    if (!row || !height) return;
    // Fit whole directory entries to the LCD. Keep a stable page when
    // turning the dial within it, then advance a whole row at a time.
    const min = root.clientWidth > 1550 ? 56 : root.clientWidth > 900 ? 51 : 48;
    const count = Math.max(1, Math.floor(height / min));
    const size = Math.min(72, height / count) + 'px';
    const resized = list.style.getPropertyValue('--entry') !== size;
    if (resized) list.style.setProperty('--entry', size);
    const y = row.offsetTop - list.scrollTop;
    if (resized || y < -1 || y + row.offsetHeight > height + 1) {
      const first = Math.max(0, visible.indexOf(selection) - Math.floor(count / 2));
      list.scrollTop = rows[trips.indexOf(visible[first])].offsetTop;
      if (row.offsetTop + row.offsetHeight > list.scrollTop + height)
        list.scrollTop = row.offsetTop + row.offsetHeight - height;
    }
  }
  function directory(open: boolean) {
    root.toggleAttribute('data-open', open);
    show.setAttribute('aria-expanded', String(open));
    for (const el of [ticket, status, stage]) el.inert = open;
    backButton.setAttribute('aria-label', open ? 'Close places' : 'Back to drive');
    showAction();
    if (open) {
      reveal();
      (rows[trips.indexOf(selection)] ?? filterRow.querySelector('button'))?.focus({ preventScroll: true });
    } else focus();
  }
  function pick(trip: Trip) {
    selection = trip;
    directory(false);
    update();
  }
  function nearestFuel() {
    if (!nearest) return;
    lights.press(fuel);
    filter = 0;
    visible = trips;
    pick(nearest);
    map.followRoute();
  }
  function browse(step: number) {
    if (!visible.length) return;
    turnDial(step);
    selection = visible[(visible.indexOf(selection) + step % visible.length + visible.length) % visible.length];
    focus();
    update();
  }
  function changeFilter(step: number) {
    filter = (filter + step + types.length + 1) % (types.length + 1);
    visible = filter ? trips.filter(t => t.place.kind === types[filter - 1]) : trips;
    if (!visible.includes(selection)) selection = visible[0];
    focus();
    update();
  }
  function showAction() {
    const purpose = selection?.place.id === nav.target?.id ? 'Resume route' : nav.target ? 'Change GPS' : 'Set GPS';
    action.textContent = set.disabled ? 'GPS unavailable' : root.hasAttribute('data-open') ? 'Preview' : purpose;
    set.setAttribute('aria-label', action.textContent + (selection ? ' · ' + selection.place.name : ''));
    set.title = set.disabled ? 'Choose a reachable destination' : 'Turn or scroll to browse · Press to ' + action.textContent.toLowerCase();
  }
  function update() {
    const kind = types[filter - 1];
    if (kind === 'fuel') label.replaceChildren(icon(Fuel, 17), 'Gas stations');
    else label.textContent = kind ? kinds[kind][0] : 'All destinations';
    counter.textContent = visible.length ? (visible.indexOf(selection) + 1) + '/' + visible.length : '0';
    rows.forEach((row, i) => {
      row.hidden = !visible.includes(trips[i]);
      row.setAttribute('aria-pressed', String(selection === trips[i]));
      markers[i].button.toggleAttribute('data-filtered', row.hidden);
      markers[i].button.toggleAttribute('data-picked', selection === trips[i]);
    });
    set.disabled = frameRoute.disabled = !selection?.path.length || !Number.isFinite(selection.distance);
    showAction();
    if (!selection) {
      title.textContent = 'No destinations';
      turn.textContent = 'Use Back to keep driving.';
      return;
    }
    const { place } = selection, road = nav.links[place.link];
    const current = place.id === nav.target?.id;
    marquee(image, place);
    advice.replaceChildren(...activity(place, nav.times?.[place.id] ?? 0));
    title.textContent = place.name;
    const category = place.kind === 'fuel' ? 'Night Owl' : kinds[place.kind][0];
    tag.textContent = (current ? 'GPS active' : nearest === selection ? 'Nearest' : 'Preview') + ' / ' + category;
    amount.textContent = set.disabled ? 'No route' : fmt(selection.distance);
    location.textContent = road.code + ' · ' + road.district;
    if (fuel) fuel.toggleAttribute('data-active', nearest === selection);
    const fork = firstTurn(nav, selection);
    if (fork?.turn) turn.replaceChildren(h('strong', {}, '↷  U-turn'), 'at the median', h('span', {}, fmt(fork.ahead)));
    else if (fork) turn.replaceChildren(icon(fork.left ? ArrowUpLeft : ArrowUpRight, 22),
      h('strong', {}, fork.left ? 'Left' : 'Right'), h('b', {}, fork.road.code), fork.road.name, h('span', {}, fmt(fork.ahead)));
    else turn.replaceChildren(icon(ArrowUp, 19), set.disabled ? 'Choose another destination' : 'Stay on ' + nav.link.name);
    reveal();
    map.select(selection);
  }
  const reflow = new ResizeObserver(() => {
    if (root.hasAttribute('data-open') && !show.getClientRects().length) directory(false);
    reveal();
  });
  reflow.observe(list);
  reflow.observe(root);
  signal.addEventListener('abort', () => reflow.disconnect(), { once: true });
  const readInput = controls(root, { browse, filter: changeFilter, confirm, back, dismiss: finish, clear,
    nearestFuel, locate, followRoute, home, zoom, pan: map.pan }, signal);
  update();
  focus();
  map.draw(0);
  return {
    tick(elapsed: number) {
      if (closed || document.hidden) return;
      const dt = Math.min(.05, Math.max(0, elapsed));
      lights.tick(dt);
      readInput(dt);
      if (!closed) map.draw(dt);
    },
    dispose() {
      if (signal.aborted) return;
      closed = true;
      controller.abort();
      root.remove();
      if (priorFocus instanceof HTMLElement && priorFocus.isConnected) priorFocus.focus({ preventScroll: true });
    },
  };
}
