import { ArrowRight, Check, ChevronLeft, ChevronRight, Flag, Map, Pause, Play } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { button, paths, type Actions } from './atlas';
import { journey, type Point } from './course';
import type { grove } from './grove';
import type { bonusIsland } from './island';
import { friendIcon, modelIcon } from './models';
import { storyFriends, tally, zoneSize, type Book, type Progress } from './progress';
import { animated } from './scenery';
import { diamond, goldenFruit } from './sprites';
import type { Stage, Scene } from './stage';
import { Volume } from './volume';
import { models, zoneModelStart } from './wardrobe';
import { zones } from './zones';

type Garden = ReturnType<typeof grove>;
type Island = ReturnType<typeof bonusIsland>;
export type HubWorld = Garden | Island;

const numerals = [
  [4, 12, 4, 4, 4, 4, 14], [14, 17, 1, 2, 4, 8, 31],
  [30, 1, 1, 14, 1, 1, 30], [2, 6, 10, 18, 31, 2, 2],
  [31, 16, 16, 30, 1, 1, 30], [14, 16, 16, 30, 17, 17, 14],
  [31, 1, 2, 4, 8, 8, 8], [14, 17, 17, 14, 17, 17, 14], [14, 17, 17, 15, 1, 1, 14],
  // A narrow 1 leaves room for a second digit in the seven-voxel opening.
  ...[[7, 5, 5, 5, 5, 5, 7], [2, 6, 2, 2, 2, 2, 7], [7, 1, 1, 7, 4, 4, 7]]
    .map(rows => rows.map((r, i) => [32, 96, 32, 32, 32, 32, 112][i] | r)),
];

function restingGate(tint: number) {
  // Leave a low, unlit doorway visible when looking across to another district.
  // Moving closer brings its number and trim into the light.
  const stone = new Volume();
  stone.box(-7, -2, -4, 7, 0, 4, 0x282828);
  stone.box(-6, 1, -3, 6, 1, 3, 0x5a5a5a);
  stone.box(-5, 2, -2, 5, 9, 2, 0x474747);
  stone.box(-3, 2, -2, 3, 8, 2, 0x141414);
  stone.box(-6, 9, -3, 6, 10, 3, 0x535353);
  stone.box(-4, 11, -2, 4, 11, 2, 0x686868);
  stone.box(-1, 10, -3, 1, 10, 3, tint);
  return stone;
}

const gold = 0xffcf23;

function arch(v: Volume, tint: number, keystone: number) {
  v.box(-7, -2, -4, 7, 0, 4, 0x313131);
  v.box(-6, 1, -3, 6, 1, 3, 0x979797);
  v.box(-4, 2, -1, 4, 11, 1, 0);
  for (const side of [-1, 1]) {
    const x = side * 5;
    v.box(x - 1, 2, -2, x + 1, 10, 2, 0x888888);
    v.box(x - 2, 2, -3, x + 2, 3, 3, 0x414141);
    v.box(x - 1, 4, -2, x + 1, 4, 2, 0xe9e9e9);
    v.box(x - 1, 10, -3, x + 1, 11, 3, 0xe9e9e9);
    v.box(side * 4, 5, -2, side * 4, 9, 2, tint);
  }
  v.box(-5, 12, -2, 5, 12, 2, 0x515151);
  v.box(-4, 13, -2, 4, 13, 2, 0xcfcfcf);
  v.box(-3, 14, -2, 3, 14, 2, 0xffffff);
  v.box(-3, 11, -1, 3, 11, 1, 0);
  v.box(-1, 13, -3, 1, 15, 3, 0x181818);
  v.box(-1, 14, -3, 1, 14, 3, keystone);
  v.box(0, 13, -3, 0, 15, 3, keystone);
}

// Inscribe the reverse side as well, so the digits still read correctly
// when the player turns the camera around.
function gate(index: number, tint: number, cleared: boolean) {
  const v = new Volume();
  arch(v, tint, cleared ? gold : tint);
  const radius = index < 9 ? 2 : 3;
  for (const [r, bits] of numerals[index].entries()) {
    for (let i = -radius; i <= radius; i++) if (bits & (1 << (radius - i))) {
      for (const side of [-1, 1]) v.dot(i * side, 10 - r, side, 0xffffff);
    }
  }
  return v;
}

// A gold threshold and a turning ring of lights distinguish this doorway
// from the numbered gates even when the camera is too far out for labels.
function bonusPortal() {
  return animated((v, phase) => {
    arch(v, gold, gold);
    v.box(-4, 1, -4, 4, 1, 4, gold);
    v.box(-3, 12, -2, 3, 12, 2, gold);
    for (const side of [-1, 1]) {
      v.box(side * 6, 5, -2, side * 6, 9, 2, 0xff9422);
      v.box(side * 5 - 1, 3, -3, side * 5 + 1, 3, 3, gold);
    }
    const trail = [0xffffff, gold, 0xff9b13, 0xb66308, 0x623109, 0x381800];
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      const x = Math.round(3.3 * Math.cos(a)), y = 7 + Math.round(4.25 * Math.sin(a));
      const colour = trail[(i + 12 - phase) % 12] ?? 0x281200;
      v.box(x, y, -1, x, y, 1, colour);
    }
    for (let y = -3; y <= 3; y++) {
      const w = !y ? 2 : Math.abs(y) === 1 ? 1 : 0;
      v.box(-w, y + 7, -2, w, y + 7, 2, gold);
    }
    v.box(0, 6, -2, 0, 8, 2, 0xffffff);
    v.box(-1, 7, -2, 1, 7, 2, 0xffffff);
  }, t => Math.floor(t * 10) % 12);
}

export function placeGates(garden: Garden, book: Book) {
  const portal = bonusPortal(), restingPortal = restingGate(gold);
  const groups = garden.plots.map(({ gates, angle, bonus }, z) => {
    const ids = paths.chapter(z), tint = zones[z].rgb;
    const resting = restingGate(tint);
    const marker = { p: bonus, yaw: angle, shadow: 1.08, solid: false, model: restingPortal };
    garden.props.push(marker);
    const doors = gates.map((p, i) => {
      const lit = gate(i, tint, !!book[ids[i]]);
      const prop = { p, yaw: angle, shadow: 1.08, solid: false, model: resting };
      garden.props.push(prop);
      return (active: boolean) => { prop.model = active ? lit : resting; };
    });
    return (active: boolean) => {
      marker.model = active ? portal : restingPortal;
      for (const light of doors) light(active);
    };
  });
  return (zone: number) => groups.forEach((light, i) => light(zone === i));
}

// The tree emblem is visible on both sides of the central return arch.
const leaf = 0xbaff29;
function homePortal() {
  return animated((v, step) => {
    arch(v, leaf, leaf);
    v.box(-5, 1, -4, 5, 1, 4, leaf);
    v.box(0, 4, -2, 0, 8, 2, 0xffffff);
    v.box(-2, 4, -2, 2, 4, 2, 0xffffff);
    for (const side of [-1, 1]) {
      const h = side < 0 ? 7 : 8;
      v.box(side, h, -2, side, h + 1, 2, leaf);
      v.box(2 * side, h, -2, 2 * side, h + 2, 2, leaf);
      v.box(3 * side, h + 1, -2, 3 * side, h + 2, 2, leaf);
      v.box(5 * side, step + 5, -3, 5 * side, step + 5, 3, leaf);
    }
  }, t => Math.floor(t * 4) % 5);
}

export function placeIslandGates(island: Island, book: Book) {
  const { zone, gates, home, props } = island;
  const ids = paths.chapter(zone, true);
  const install = (p: Point, model: Volume) => props.push({ p, model, yaw: Math.PI / 4, shadow: 1.1, solid: false });
  gates.forEach((p, i) => install(p, gate(i, zones[zone].rgb, !!book[ids[i]])));
  install(home, homePortal());
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

export function nearestGrove(garden: Garden, feet: Point) {
  let best = 8.5, zone = -1;
  garden.plots.forEach(({ arrival, gates }, i) => {
    const d = Math.min(distance(feet, arrival), ...gates.map(p => distance(feet, p)));
    if (d < best) { best = d; zone = i; }
  });
  return zone;
}

export function destination(garden: HubWorld, zone: number, feet: Point) {
  if ('home' in garden) {
    const p = garden.home;
    if (distance(p, feet) <= 1.22) return { kind: 'travel' as const, p, name: 'Orchard', tint: '#baff29', zone };
    const i = garden.gates.findIndex(gate => distance(feet, gate) <= 1.18);
    if (i === -1) return;
    const id = paths.chapter(zone, true)[i];
    return { kind: 'course' as const, p: garden.gates[i], name: journey[id].name, tint: zones[zone].tint, id };
  }
  const here = garden.plots[zone];
  if (here && distance(feet, here.bonus) <= 1.32) {
    return { kind: 'bonus' as const, p: here.bonus, name: 'Bonus island', tint: '#ffcf23' };
  }
  for (const [z, { gates }] of garden.plots.entries()) {
    if (z !== zone && distance(feet, garden.plots[z].bonus) <= 1.32) {
      return { kind: 'travel' as const, p: garden.plots[z].bonus, name: zones[z].name, tint: zones[z].tint, zone: z };
    }
    const index = gates.findIndex(p => distance(feet, p) <= 1.18);
    if (index < 0) continue;
    const p = gates[index], { name, tint } = zones[z];
    if (z !== zone) return { kind: 'travel' as const, p, name, tint, zone: z };
    const id = paths.chapter(z)[index];
    return { kind: 'course' as const, p, name: journey[id].name, tint, id };
  }
}

export function hubInterface(actions: Actions) {
  const map = button('Orchard map', Map, () => actions.open('travel'));
  const wardrobe = h('button', { type: 'button', class: 'sk-btn', 'aria-label': 'Models', title: 'Models',
    onclick: () => actions.open('models') });
  const heading = h('div', { class: 'sk-grove-name', 'aria-live': 'polite' });
  const move = (step: number) => {
    const zone = actions.zone();
    actions.travel(zone < 0 ? (step > 0 ? 0 : zones.length - 1) : (zone + step + zones.length) % zones.length, actions.onIsland());
  };
  const nav = h('div', { class: 'sk-grove-nav' },
    button('Previous grove', ChevronLeft, () => move(-1), true), heading,
    button('Next grove', ChevronRight, () => move(1), true));
  const header = h('div', { class: 'sk-hub-head' }, map, nav,
    h('div', { class: 'sk-actions' }, wardrobe, button('Pause', Pause, () => actions.open('pause'), true)));
  const gates = h('div', { class: 'sk-portals' });
  const landing = h('div', { class: 'sk-gate-aim', hidden: true });
  const progress = h('div', { class: 'sk-hub-tally' });
  const openBonus = () => actions.travel(actions.zone(), true);
  const portal = h('button', { type: 'button', class: 'sk-portal sk-bonus-portal', 'aria-label': 'Bonus portal',
    onclick: openBonus }, h('span', {}, 'Bonus'));
  const back = h('button', { type: 'button', class: 'sk-portal sk-home-portal',
    'aria-label': 'Return to Orchard', onclick: () => actions.travel(actions.zone()) },
    h('span', {}, 'Orchard'));
  let selected = 0;
  const play = () => actions.load(selected);
  const start = h('button', { type: 'button', class: 'sk-btn sk-hub-play', onclick: play });
  const footer = h('div', { class: 'sk-hub-foot' }, progress, start);
  const el = h('div', { class: 'sk-hub', hidden: true }, header, gates, landing, footer);
  let targets: { button: HTMLButtonElement; point: Point }[] = [];
  let portrait = -1;

  function outfit(id: number) {
    if (portrait === id) return;
    portrait = id;
    wardrobe.replaceChildren(modelIcon(id, 34), h('span', {}, 'Models'));
  }

  function show(zone: number, state: Progress, preferred: number, room: HubWorld) {
    const island = 'home' in room;
    const { book, runs } = state;
    const region = zones[zone];
    const ids = paths.chapter(zone, island);
    const friends = storyFriends(book, zone);
    const prize = zoneModelStart + zone;
    const stats = island ? tally(ids.map(id => book[id])) : region ? tally(book, zone * zoneSize, zoneSize) : tally(book);
    const count = region ? friends + '/' + ids.length : String(stats.friends);
    const reward = region ? models[prize].name : '';
    el.style.setProperty('--tint', region?.tint ?? '#baff29');
    el.dataset.zone = String(zone);
    el.dataset.island = String(island);
    heading.replaceChildren(h('small', {}, region ? (island ? 'Bonus island  ·  ' : 'Orchard  ·  ') + (zone + 1) + ' / ' + zones.length : 'Orchard'),
      h('strong', {}, region?.name ?? 'Mother Tree'));
    outfit(state.model);
    progress.replaceChildren(h('span', { class: 'sk-gold' }, goldenFruit(), String(stats.fruit)),
      h('span', { class: 'sk-pink' }, friendIcon(23), count));
    if (island) {
      progress.replaceChildren(h('span', {}, icon(Flag, 17), stats.clear + '/' + ids.length),
        h('span', { class: 'sk-pink' }, friendIcon(23), stats.friends + '/' + ids.length),
        h('span', { class: 'sk-gold' }, goldenFruit(), String(stats.fruit)));
      progress.title = 'Bonus levels cleared, friends and golden fruit';
    } else if (region) {
      const won = friends === ids.length;
      progress.append(icon(won ? Check : ArrowRight, 16), modelIcon(prize, 32), h('span', {}, reward));
      progress.title = won ? reward + ' unlocked' : 'Rescue all four Story friends to unlock ' + reward;
    } else progress.title = 'Golden fruit and friends';

    function select(id: number) {
      selected = id;
      const run = runs[id], score = book[id];
      start.replaceChildren(icon(Play, 19),
        h('span', {}, run ? 'Resume' : score ? 'Replay' : 'Play'),
        h('strong', {}, (island ? 'B' + (ids.indexOf(id) + 1) + ' · ' : '') + journey[id].name));
      targets.forEach(({ button: target }) => {
        if (target.dataset.course === String(id)) target.setAttribute('aria-current', 'step');
        else target.removeAttribute('aria-current');
      });
    }
    const points = island ? room.gates : room.plots[zone]?.gates;
    targets = ids.map((id, index) => {
      const score = book[id], { name, par } = journey[id];
      // Island arches turn gold on a clear, and rescued friends stand
      // beside them in the world. Extra badges would duplicate both.
      const badge = score && !island ? h('i', {}, score.rescued ? friendIcon(16) : icon(Check, 13)) : null;
      const record = score && !island ? h('small', {}, score.fruit ? goldenFruit() : icon(Check, 14),
        diamond(), String(score.gems), score.rescued ? friendIcon(15) : null) : null;
      const button = h('button', {
        class: 'sk-portal', 'data-course': id, type: 'button',
        'aria-label': paths.number(id) + ' ' + name + '. Par ' + par +
          (score ? '. Best ' + score.shots + '. ' + score.gems + ' gems' +
            (score.rescued ? '. Friend rescued' : '') + (score.fruit ? '. Golden fruit' : '') : ''),
        onclick: () => actions.load(id), onfocus: () => select(id),
        onpointerenter: e => { if ((e as PointerEvent).pointerType === 'mouse') select(id); },
      }, badge, h('span', {}, name, record));
      return { button, point: points[index] };
    });
    if (island) targets.push({ button: back, point: room.home });
    else if (region) {
      portal.setAttribute('aria-description', region.name + ' bonus island');
      targets.splice(2, 0, { button: portal, point: room.plots[zone].bonus });
    }
    gates.replaceChildren(...targets.map(t => t.button));
    select(ids.includes(preferred) ? preferred : ids.find(id => runs[id]) ?? ids.find(id => !book[id]) ?? ids[0] ?? preferred);
  }

  function frame(stage: Stage, game: Scene, garden: HubWorld, zone: number) {
    const busy = game.held || !!game.flight;
    footer.hidden = busy;
    gates.hidden = busy || zone < 0;
    const { camera: cam, ratio } = stage;
    // Show only the doorway under the first-contact ring while drawing back.
    // The caption is inert, so the player can still brake on any pixel.
    const preview = game.aim?.preview;
    const mark = preview && !preview.miss ? destination(garden, zone, preview.frames.at(-1)!) : undefined;
    landing.hidden = !mark;
    if (mark) {
      const point = cam.point(mark.p);
      if (landing.textContent !== mark.name) landing.textContent = mark.name;
      landing.style.backgroundColor = mark.tint;
      landing.style.left = Math.max(74, Math.min((stage.canvas.width * ratio) - 74, point.x * ratio)) + 'px';
      landing.style.top = Math.max(100, (point.y - 2.85 * cam.scale * cam.lift) * ratio) + 'px';
    }
    if (gates.hidden) return;
    const u = cam.scale * ratio, hero = cam.point(game.feet);
    const island = 'home' in garden;
    const angle = island ? Math.PI / 4 : garden.plots[zone].angle;
    const crowded = Math.abs(Math.cos(cam.angle - angle)) < (island ? .98 : .78) || u < (island ? 11 : 15);
    gates.classList.toggle('sk-angled', crowded);
    gates.classList.toggle('sk-compact-gates', u < 34 || island);
    const numbersOnly = island && u < 24;
    gates.classList.toggle('sk-numbers-only', numbersOnly);
    const span = crowded ? 1.94 : numbersOnly ? 3.3 : island ? 4.35 : 3.04;
    const width = Math.max(42, Math.floor(u * span));
    const nameSize = island ? Math.min(20, u * .53) : Math.min(22, width * .225);
    gates.style.setProperty('--name-size', Math.max(13, Math.floor(nameSize)) + 'px');
    const height = island ? Math.max(34, Math.round(2.32 * u)) : Math.max(44, Math.round((2.4 * cam.lift + .75) * u));
    for (const { button: target, point } of targets) {
      const p = cam.point(point);
      const x = Math.round(p.x * ratio), y = Math.round(p.y * ratio + .4 * u);
      const nearHero = Math.abs(x - hero.x * ratio) < width * .5 + Math.max(u * .83, 29) &&
        y > (hero.y - cam.scale * (island ? 1.24 : 1.57)) * ratio && y - height < (hero.y + cam.scale * .65) * ratio;
      target.hidden = nearHero;
      const style = target.style;
      style.left = (x - width / 2) + 'px';
      style.top = (y - height) + 'px';
      style.width = width + 'px';
      style.height = height + 'px';
    }
  }
  return { el, show, frame, outfit, play, move };
}
