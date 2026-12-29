import {
  House,
  Sprout,
  Soup,
  Hammer,
  LeafyGreen,
  Route as Trail,
  BookOpen,
  Anchor,
  CableCar,
  SkipForward,
  Backpack,
  Bell,
  Check,
  ChevronRight,
  Compass,
  FastForward,
  LockKeyhole,
  Map as MapIcon,
  Minus,
  Mountain,
  Pause,
  Plus,
  RotateCcw,
  Snowflake,
  X,
  Volume2,
  VolumeX,
  Play,
  Cherry,
  Trees,
  Download,
  Upload,
  CloudFog,
  Pickaxe,
} from 'lucide';
import { h, useStyles } from '../../lib/dom';
import { icon, type IconNode } from '../../lib/icon';
import type { MountFn } from '../../types';
import { makeSundial } from './sundial';
import { climate, seasonName } from './seasons';
import { forecast, calendarCard, storeSummary, conditions } from './almanac';
import {
  berryYield,
  canCook,
  cropReady,
  canPlant,
  cropYield,
  cropRate,
  hardy,
  reserves,
  type Chore,
} from './winter';
import { actionArt } from './action-art';
import { cameraGestures } from './viewpoint';
import { makeSound } from './sound';
import { drawValley, rangerStep } from './valley-scene';
import {
  buildings,
  tools,
  recipes,
  possible,
  unlocked,
  isBuilding,
  mealRange,
  energyMax,
  type Project,
} from './livelihood';
import { canOfferCable, places, type Job, type Route } from './echo';
import { treeAt, stock, treeCount, gifts, species } from './groves';
import { letters, jobStatus, roadPanel, woodcut } from './road-panel';
import { has, convoySeconds, onRoad } from './roads';
import { elapsed } from './map-history';
import { biome, foothills, daySeconds } from './geography';
import {
  firstJourney,
  available,
  cooldown,
  dist,
  gear,
  isRealm,
  isSupply,
  label,
  loadValley,
  names,
  realms,
  roam,
  supplies,
  verbs,
  type Kind,
  type Realm,
  type Signal,
  type Site,
  type State,
} from './roam';
import css from './valley.css?inline';

const saveKey = 'wildstride/stead-v1';
const freshSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1;
const regions = { vale: Trees, fen: CloudFog, frost: Snowflake, crag: Mountain };
const art: Record<Kind, string> = {
  home: 'shelter',
  story: 'clue',
  berries: 'berry',
  flax: 'flax',
  wood: 'wood',
  wax: 'wax',
  wool: 'sheep',
  flint: 'stone',
  cairn: 'rune',
  frost: 'ruin',
  fen: 'rope',
  crag: 'stone',
  tower: 'altar',
};
function journey(last: string | null) {
  const saved = loadValley(last, freshSeed());
  return saved.opening ? saved : firstJourney(saved.seed);
}
type Page =
  | 'groves'
  | 'roads'
  | 'work'
  | 'seasons'
  | 'build'
  | 'craft'
  | 'journal'
  | 'map'
  | 'pack'
  | 'pause'
  | 'reset'
  | 'import'
  | 'won';
type Choice = {
  name: string;
  note: string;
  art: string;
  active?: boolean;
  disabled?: boolean;
  act: () => void;
};
function button(name: string, action: () => void, symbol?: IconNode, cls = '') {
  const b = h('button', { class: cls, type: 'button', onclick: action, 'aria-label': name, title: name });
  if (symbol) b.append(icon(symbol, 20));
  if (!cls.includes('square')) b.append(h('span', {}, name));
  return b;
}
export const mount: MountFn = (root, { signal }) => {
  let last: string | null = null,
    local = true;
  try {
    last = localStorage.getItem(saveKey) ?? localStorage.getItem('wildstride/echo-v1');
  } catch {
    local = false;
  }
  const abort = new AbortController(),
    events = { signal: abort.signal };
  useStyles(css, abort.signal);
  // Restoring an idle ranger may immediately select a seasonal delivery.
  // Its notification needs a mounted HUD, sound context and scene.
  const pending: Signal[] = [];
  let mounted = false;
  const announce = (event: Signal) => (mounted ? emit(event) : pending.push(event));
  let running = true,
    s = journey(last),
    v = roam(s, announce);
  const host = h('section', { class: 'ws vale' }),
    canvas = h('canvas', {
      'data-bare': true,
      'aria-label': 'Wildstride. Tap a resource to gather it. Drag to look around.',
    });
  host.append(canvas);
  root.append(host);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let scene: ReturnType<typeof drawValley>;
  try {
    scene = drawValley(canvas, v, motion.matches);
  } catch (error) {
    host.replaceChildren(
      h('p', { class: 'startup-error', role: 'alert' }, 'Wildstride needs WebGL 2. Check your browser’s hardware acceleration.'),
    );
    console.error(error);
    return () => {
      abort.abort();
      host.remove();
    };
  }
  let gestures = cameraGestures(scene.lens);
  const sound = makeSound();
  sound.setEnabled(s.sound);
  sound.setRunning(!document.hidden);
  let page: Page | null = null,
    freeze = false,
    awaitingWelcome = false,
    frame = 0,
    then = performance.now(),
    saved = s.time,
    toastTo = 0,
    old = '',
    oldPanel = '',
    chart: ReturnType<typeof scene.atlas> | undefined;
  let incoming: State | undefined;
  function save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(s));
      saved = s.time;
    } catch {
      local = false;
    }
  }
  function replace(next: State) {
    scene.dispose();
    mounted = false;
    v = roam((s = next), announce);
    old = oldPanel = '';
    chart = undefined;
    scene = drawValley(canvas, v, motion.matches);
    gestures = cameraGestures(scene.lens);
    toastTo = 0;
    awaitingWelcome = false;
    sound.setEnabled(s.sound);
    open(null);
    mounted = true;
    pending.splice(0).forEach(emit);
  }
  function emit(e: Signal) {
    if (e.hit) scene.hit(e.hit);
    if (e.cue) sound.play(e.cue);
    // A quiet find can survive the resource pickup that led to it.
    if (e.reward && e.text) {
      const [title, ...more] = e.text.split(' · ');
      const detail = more.join(' · ');
      toast.dataset.discovery = 'no';
      toast.dataset.reward = e.reward;
      toast.replaceChildren(
        h('span', { class: 'prize-art' }, actionArt(e.reward)),
        h('span', {}, h('strong', {}, title), h('small', {}, detail)),
      );
      toastTo = s.time + 4.1 * s.speed;
    } else if (
      e.text &&
      !(
        (toast.dataset.discovery === 'yes' || toast.dataset.reward) &&
        s.time < toastTo &&
        e.text.startsWith('+')
      )
    ) {
      delete toast.dataset.reward;
      toast.dataset.discovery = e.discovery ? 'yes' : 'no';
      toast.textContent = e.text;
      toastTo = s.time + (e.discovery ? 4.4 : e.text.length > 20 ? 3.9 : 1.75) * s.speed;
    }
    if (e.finished) {
      if (page) awaitingWelcome = true;
      else open('won');
    }
  }
  const clock = makeSundial(),
    place = h('strong'),
    weather = h('span', { class: 'forecast' }),
    day = h('span');
  const mapButton = button('Map', () => open('map'), MapIcon),
    bagButton = button('Pack', () => open('pack'), Backpack);
  const pause = button('Pause', () => open('pause'), Pause, 'square');
  const speed = button(
    '1×',
    () => {
      s.speed = s.speed === 4 ? 1 : s.speed * 2;
      old = '';
    },
    FastForward,
    'speed',
  );
  const food = button('Food', () => open('pack'), Cherry, 'food'),
    gearButton = button(
      'Current activity',
      () =>
        open(
          s.groves.target >= 0
            ? 'groves'
            : s.opening?.focus?.startsWith('run-')
              ? 'work'
              : s.opening?.focus
                ? 'roads'
                : s.home?.intent === 'farm'
                  ? 'seasons'
                  : s.home?.intent === 'project' && s.home.project
                    ? isBuilding(s.home.project)
                      ? 'build'
                      : 'craft'
                    : 'pack',
        ),
      Compass,
      'goal',
    );
  const seasonButton = button('Winter stores', () => open('seasons'), undefined, 'season-tab');
  const seasonText = h('span'),
    countdown = h('span');
  seasonButton.replaceChildren(seasonText, countdown, icon(ChevronRight, 13));
  const notes = button('Field notes', () => open('journal'), BookOpen, 'square notebook');
  const controls = h('div', { class: 'orders' }),
    action = h('strong'),
    task = h('div', { class: 'job' }, action);
  const toast = h('div', { class: 'message', role: 'status', hidden: true }),
    help = h('small', { class: 'tip' });
  const dialog = h('dialog', { class: 'chart', 'aria-labelledby': 'valley-title' });
  const reset = button(
    'Reset camera',
    () => {
      scene.lens.reset();
      if (v.busy()) s.opening!.follow = true;
    },
    RotateCcw,
    'square',
  );
  const hud = h(
    'div',
    { class: 'field' },
    h(
      'div',
      { class: 'north' },
      h(
        'div',
        { class: 'place' },
        clock.element,
        h('div', {}, place, h('div', { class: 'weather' }, day, weather)),
      ),
      seasonButton,
      gearButton,
    ),
    h('nav', { class: 'tools' }, h('div', {}, mapButton, bagButton, pause), h('div', {}, notes, food, speed)),
    h(
      'div',
      { class: 'camera' },
      button(
        'Zoom in',
        () => {
          scene.lens.zoom(1.23);
          manualLens();
        },
        Plus,
        'square',
      ),
      reset,
      button(
        'Zoom out',
        () => {
          scene.lens.zoom(1 / 1.23);
          manualLens();
        },
        Minus,
        'square',
      ),
    ),
    toast,
    h('div', { class: 'south' }, task, controls, help),
  );
  const reveal = h(
    'div',
    { class: 'reveal', hidden: true },
    h(
      'div',
      { class: 'reward' },
      h('small', {}, 'New equipment'),
      h('strong', {}, 'Climbing line'),
      h('span', {}, 'You can cross gaps between rope posts.'),
    ),
    button(
      'Skip',
      () => {
        s.opening!.reveal = 0;
        update();
      },
      SkipForward,
      'skip',
    ),
  );
  const progress = h('div', { class: 'work-bar', hidden: true }, h('i'));
  task.append(progress);
  host.append(hud, reveal, dialog);

  function open(p: Page | null) {
    // The caravan can arrive while the player watches the map or reads a note.
    // Let them finish first, then show the homecoming once.
    if (!p && awaitingWelcome) {
      awaitingWelcome = false;
      p = 'won';
    }
    gestures.cancel();
    chart?.cancel();
    chart?.replay.stop();
    if (p && s.opening?.reveal) s.opening.reveal = 0;
    dialog.classList.remove('replaying');
    dialog.classList.toggle('overview', p === 'map');
    page = p;
    if (p === 'journal') s.home!.unread = false;
    freeze = p === 'pause' || p === 'reset' || p === 'import';
    host.classList.toggle('reading', !!p);
    sound.setRunning(!freeze && !document.hidden);
    oldPanel = '';
    chart = undefined;
    save();
    if (p) panel();
    else {
      dialog.close();
      then = performance.now();
    }
  }
  function pick(g: Realm) {
    if (v.busy()) return;
    if (s.parts.includes(g)) {
      v.visit(v.sites.find((p) => p.kind === g)!);
      open(null);
      return;
    }
    v.choose(g);
    open(null);
  }
  function send(j: Job) {
    if (v.order(j.id)) open(null);
    else emit({ text: 'That trail is out of reach.' });
  }
  function build(route: Route) {
    if (v.commit(route)) open(null);
  }
  function direct(p: Site) {
    if (v.busy()) return;
    if (p.kind === 'cairn' && has(s, 'festival')) {
      if (treeAt(s, p)) {
        if (v.visit(p)) open(null);
      } else if (v.plant(p)) open(null);
      else open('groves');
      return;
    }
    if (p.kind === 'home') {
      open('build');
      return;
    }
    if (p.place && isRealm(p.area) && !s.worn.includes(p.area)) {
      pick(p.area);
      return;
    }
    if (p.place) {
      if (v.visit(p)) {
        open(null);
        emit({ text: places[p.place][2], cue: 'click' });
      } else
        emit({
          text: s.opening!.line ? 'Rig the line at the south post.' : 'Craft a climbing line to cross.',
        });
      return;
    }
    if (isRealm(p.area) && !s.worn.includes(p.area)) {
      pick(p.area);
      return;
    }
    if (
      (p.kind === 'tower' && (s.parts.length < 3 || s.done)) ||
      (isRealm(p.kind) && s.parts.includes(p.kind))
    ) {
      if (v.visit(p)) open(null);
      return;
    }
    if (!available(s, p)) {
      emit({
        text: cooldown(s, p)
          ? 'Already gathered here'
          : isSupply(p.kind)
            ? label[p.kind] + ' full'
            : 'Already recovered',
      });
      return;
    }
    if (!v.directSupply(p)) {
      emit({ text: 'No clear way through' });
      return;
    }
    open(null);
    emit({ cue: 'click', text: verbs[p.kind] });
  }
  function guide(k: Kind) {
    const p = v.nearest(k);
    if (p) direct(p);
    else emit({ text: 'None within reach' });
  }
  function instructions(g: Realm) {
    if (s.parts.includes(g)) return 'Return to ' + gear[g].place.toLowerCase();
    const finds = { frost: 'Snowroot for winter', fen: 'Salt for pickling', crag: 'Split twice the logs' };
    return (s.worn.includes(g) ? gear[g].place : gear[g].name) + ' · ' + finds[g];
  }

  const berryDistance = () => Math.round(mealRange(s.home!) * (has(s, 'crew-fen') ? 1.25 : 1));
  const restPercent = () => Math.ceil((100 * s.home!.energy) / energyMax(s.home!));
  const progressText = (project: Project) =>
    recipes[project].cost
      .map(([k, n]) => Math.min(n, s.bag[k]) + '/' + n + ' ' + label[k].toLowerCase())
      .join(' · ');
  const choreName = {
    sow: 'Sowing seeds',
    harvest: 'Lifting roots',
    stock: 'Filling stores',
    warm: 'Cooking stew',
  };
  function targetName() {
    const h = s.home!;
    if (s.groves.target >= 0 && s.groves.stock) return 'Plant ' + species[s.groves.stock].toLowerCase();
    if (v.busy()) return v.traffic()?.stage === 'travel' ? 'Guiding the caravan' : 'Flock crossing';
    if (!v.target && s.wait > 0 && h.intent === 'project' && !h.project) return 'At home';
    if (has(s, 'festival') && s.wait > 0 && s.time - s.roads!.celebrated < 24) return 'Lantern Night';
    if (h.intent === 'outing' && !v.target) return 'Expedition complete';
    if (h.intent === 'farm')
      return s.farm!.job
        ? v.moves.length
          ? { sow: 'Plant seeds', harvest: 'Harvest roots', stock: 'Store supplies', warm: 'Cook stew' }[
              s.farm!.job
            ]
          : choreName[s.farm!.job]
        : 'Winter stores';
    if (h.intent === 'stock') return 'Gathering food';
    if (h.intent === 'rest') return v.target?.place ? 'Rest at shelter' : 'Rest at home';
    if (v.current()) return v.current()!.name;
    if (h.project && h.intent === 'project') return recipes[h.project].name;
    if (h.trip) return names[h.trip];
    if (h.intent === 'roam') return 'Scouting with Moss';
    return h.intent === 'investigate' ? 'Looking around' : 'Gathering supplies';
  }
  function objective() {
    const h = s.home!;
    if (s.groves.target >= 0) return treeCount(s) + '/' + v.total + ' trail gardens';
    const work = v.current();
    if (work && h.intent === 'investigate') return jobStatus(work, s);
    if (h.project && h.intent === 'project') return progressText(h.project);
    if (h.intent === 'outing' && !v.target) return s.parts.length + ' of 3 bell pieces';
    if (h.intent === 'farm') return storeSummary(s, climate(s));
    if (h.intent === 'stock') return s.bag.berries + '/6 berries · ' + berryDistance() + ' m each';
    if (h.intent === 'roam') return h.seen.length + ' places found';
    return restPercent() + '% energy · ' + s.bag.berries + '/6 food';
  }
  function drive(mode: 'prepare' | 'rest' | 'forage' | 'roam' | 'free') {
    if (v.focus(mode)) {
      open(null);
      sound.play('click');
    }
  }
  function choices(): Choice[] {
    const home = s.home!,
      o = s.opening!,
      p = home.project;
    if (v.busy())
      return [
        {
          name: o.follow ? 'Ranger' : v.traffic()?.stage === 'travel' ? 'Caravan' : 'Flock',
          note: 'Change view',
          art: o.follow ? 'wolf' : v.traffic()?.stage === 'travel' ? 'travel' : 'sheep',
          act: () => {
            o.follow = !o.follow;
            if (o.follow) scene.lens.reset();
            save();
          },
        },
        { name: 'Map', art: 'travel', note: 'View route', act: () => open('map') },
        {
          name: 'Replay',
          art: 'rope',
          note: 'Your trail',
          act: () => {
            open('map');
            beginReplay();
          },
        },
        { name: 'Notes', art: 'journal', note: 'Read clues', act: () => open('journal') },
      ];
    const active = home.intent === 'project';
    const forage = home.drive === 'forage',
      roam = home.drive === 'roam';
    return [
      {
        name: 'Forage',
        note: forage ? 'Stop' : s.bag.berries === 6 ? 'Stores' : s.bag.berries + '/6 food',
        art: 'berry',
        active: home.intent === 'stock' || home.intent === 'farm',
        act: () => (!forage && s.bag.berries === 6 ? open('seasons') : drive(forage ? 'free' : 'forage')),
      },
      {
        name: 'Build',
        note:
          p && isBuilding(p)
            ? p === 'garden'
              ? 'Garden'
              : recipes[p].name
            : buildings.filter((k) => unlocked(s, k)).length + '/' + buildings.length + ' built',
        art: 'shelter',
        active: !!p && active && isBuilding(p),
        act: () => open('build'),
      },
      {
        name: 'Craft',
        note:
          p && !isBuilding(p) ? (p === 'axe' ? 'Axe' : p === 'line' ? 'Line' : recipes[p].name) : 'Equipment',
        art: 'bench',
        active: !!p && active && !isBuilding(p),
        act: () => open('craft'),
      },
      {
        name: 'Roam',
        note: roam ? 'Free choice' : 'New ground',
        art: 'wolf',
        active: home.intent === 'roam',
        act: () => drive(roam ? 'free' : 'roam'),
      },
    ];
  }
  let picked: Choice[] = [];
  const orderButtons = Array.from({ length: 4 }, (_, i) => {
    const el = h('button', {
      type: 'button',
      onclick: () => {
        picked[i]?.act();
        old = '';
        update();
      },
    });
    controls.append(el);
    return el;
  });
  const mapRow = (g: Realm) => {
    const has = s.parts.includes(g),
      unlocked = s.worn.includes(g),
      active = s.goal === g && !s.roaming && !s.done;
    const b = button(names[g], () => pick(g), regions[g], 'destination ' + (active ? 'selected' : ''));
    b.disabled = v.busy();
    b.querySelector('span')!.append(h('small', {}, instructions(g)));
    b.append(icon(has ? Check : unlocked ? ChevronRight : LockKeyhole, 17));
    return b;
  };
  function storeLink() {
    const c = climate(s);
    const b = button('Winter stores', () => open('seasons'), undefined, 'destination');
    b.prepend(actionArt('stew'));
    b.querySelector('span')!.append(h('small', {}, storeSummary(s, c)));
    b.append(icon(ChevronRight, 17));
    return b;
  }
  function showSeasons(body: HTMLElement) {
    const c = climate(s),
      f = s.farm!,
      home = s.home!,
      req = reserves(s, c);
    const tending = (name: string, job: Chore) => {
      const b = button(
        name,
        () => {
          if (v.tend(job)) open(null);
        },
        job === 'warm' ? Soup : Sprout,
        'primary',
      );
      b.disabled = v.busy();
      return b;
    };
    body.append(...calendarCard(s, c));
    body.append(h('h3', {}, icon(f.fire > 0 ? Soup : Snowflake, 18), storeSummary(s, c)));
    if (f.fire > 0) body.append(info('Hot stew saves energy and food on the trail.'));
    else if (req.count)
      body.append(
        info('Before a storm, he heads home to cook. Two meals and a log keep him warm on the trail.'),
      );
    else body.append(info('The weather has cleared. Food and firewood carry over to next year.'));
    if (canCook(s, c) && f.job !== 'warm') body.append(tending('Cook hot stew', 'warm'));
    if (!req.full || home.drive === 'prepare') {
      const active = home.drive === 'prepare';
      const b = button(
        active ? 'Stop stocking up' : 'Stock up for winter',
        () => drive(active ? 'free' : 'prepare'),
        House,
        canCook(s, c) ? '' : 'primary',
      );
      b.disabled = v.busy();
      body.append(b);
      body.append(
        info(
          '1 timber makes ' +
            (s.parts.includes('crag') ? 4 : 2) +
            ' logs. 2 spare berries make ' +
            (home.built.includes('smoker') ? '3 meals.' : '1 meal.'),
        ),
      );
    }
    if (!home.built.includes('garden')) {
      body.append(projectRow('garden'));
    } else {
      const name = hardy(s) ? 'Snowroot' : 'Turnips';
      const atRest = !cropRate(s, c);
      body.append(
        h(
          'h3',
          {},
          icon(Sprout, 18),
          name +
            ' · ' +
            (cropReady(s) ? 'Ready' : atRest ? 'Frozen soil' : f.planted ? 'Growing' : 'Empty bed'),
        ),
      );
      if (cropReady(s)) {
        if (f.food < 12)
          body.append(tending('Harvest · +' + Math.min(cropYield(s), 12 - f.food) + ' meals', 'harvest'));
        else body.append(info('The pantry is full. The roots can stay in the ground.'));
      } else if (canPlant(s, c)) body.append(tending('Plant ' + name.toLowerCase(), 'sow'));
      else if (atRest)
        body.append(info('Growth resumes in spring. Find snowroot in Frostfell to grow food all winter.'));
      else
        body.append(
          h(
            'div',
            { class: 'plants' },
            h('progress', { max: 1, value: f.growth }),
            h('span', { class: 'ripeness' }, Math.floor(f.growth * 100) + '%'),
          ),
          info(
            (c.rain > 0.08 ? 'Rain speeds growth. ' : '') + 'One harvest yields ' + cropYield(s) + ' meals.',
          ),
        );
    }
    if (c.season === 'winter' && !hardy(s) && !home.built.includes('garden'))
      body.append(info('Plant in spring or bring back snowroot from Frostfell.'));
    if (f.winters > 0 && c.season !== 'winter')
      body.append(h('small', {}, 'Last winter · Warm through ' + f.lastWinter + ' of 4 storms'));
    body.append(button('View expeditions', () => open('map'), MapIcon));
  }
  const info = (text: string) => h('p', {}, text);
  function beginReplay() {
    const a = chart;
    if (!a || !s.opening || s.opening.trail.length < 2) return;
    a.replay.begin(s.opening, () => {
      a.replay.stop();
      dialog.classList.remove('replaying');
      oldPanel = '';
      panel();
    });
    dialog.classList.add('replaying');
    const wrap = dialog.querySelector('.inner')!;
    wrap.replaceChildren(a.replay.panel);
    wrap.scrollTop = 0;
  }

  function projectRow(key: Project) {
    const spec = recipes[key],
      owned = unlocked(s, key);
    const waiting = spec.requires?.filter((k) => !unlocked(s, k)) ?? [];
    const selected = s.home!.project === key;
    const row = button(
      spec.name,
      () => {
        if (v.pursue(key)) {
          open(null);
          emit({ text: spec.name + ' · ' + spec.effect, cue: 'click' });
        }
      },
      undefined,
      'recipe ' + (selected ? 'selected' : ''),
    );
    row.prepend(actionArt(spec.art));
    const cost = owned
      ? ''
      : waiting.length
        ? 'Needs ' + waiting.map((k) => recipes[k].name).join(' + ')
        : progressText(key);
    const name = row.querySelector('span')!;
    name.append(h('small', { class: 'benefit' }, spec.effect));
    if (cost) name.append(h('small', {}, cost));
    row.disabled = owned || !possible(s, key) || v.busy();
    row.classList.toggle('owned', owned);
    row.append(icon(owned ? Check : row.disabled ? LockKeyhole : selected ? Compass : ChevronRight, 18));
    return row;
  }
  function gardenLink() {
    const b = button('Trail gardens', () => open('groves'), Sprout, 'destination road-link');
    const waiting = stock(s, v.total);
    b.querySelector('span')!.append(
      h(
        'small',
        {},
        treeCount(s) + '/' + v.total + ' planted · ' + waiting + (waiting === 1 ? ' seedling' : ' seedlings'),
      ),
    );
    b.append(icon(ChevronRight, 17));
    return b;
  }
  function showGroves(body: HTMLElement) {
    const n = treeCount(s),
      season = climate(s).season;
    const left = stock(s, v.total);
    body.append(
      woodcut(s),
      h('h3', {}, n === v.total ? 'A living trail' : n + ' of ' + v.total + ' cairns planted'),
    );
    if (n < v.total) {
      body.append(info('The lodge grows one seedling each season. Plant near a cairn or save it for later.'));
      const auto = button(
        s.groves.watch ? 'Stop automatic planting' : 'Let the ranger plant',
        () => {
          s.groves.watch = !s.groves.watch;
          if (s.groves.watch && s.home!.drive === 'roam') v.focus('free');
          open('groves');
        },
        s.groves.watch ? Check : Sprout,
        s.groves.watch ? 'selected' : '',
      );
      body.append(
        auto,
        h('h3', {}, species[season] + ' · ' + left + ' ready'),
        info(gifts[season] + ' when ripe.'),
      );
      if (!left)
        body.append(
          info(
            'The next seedling will be ready in ' +
              Math.max(1, Math.ceil(((1 - climate(s).progress) * daySeconds) / 60)) +
              ' min.',
          ),
        );
    } else
      body.append(
        info('You planted the last bare cairn. The oldest trees will keep bearing fruit every year.'),
      );
    body.append(info('A sapling takes a year to mature. Pass a ripe tree to collect its gift.'));
    for (const g of ['vale', ...realms] as const) {
      const region = v.stones.filter((p) => p.area === g).sort((a, b) => dist(s, a) - dist(s, b));
      if (!region.length) continue;
      const bare = region.find((p) => !treeAt(s, p));
      const count = region.filter((p) => treeAt(s, p)).length;
      body.append(h('h3', {}, icon(regions[g], 18), names[g] + ' · ' + count + '/' + region.length));
      if (bare && left) {
        const b = button(
          'Plant in ' + names[g],
          () => {
            if (v.plant(bare)) open(null);
          },
          Sprout,
          'destination',
        );
        b.querySelector('span')!.append(
          h('small', {}, species[season] + ' · ' + Math.ceil(dist(s, bare)) + ' m'),
        );
        body.append(b);
      }
      for (const p of region) {
        const tree = treeAt(s, p);
        if (!tree) continue;
        const b = button(
          species[tree.season] + ' · ' + Math.ceil(dist(s, p)) + ' m',
          () => direct(p),
          tree.ripe ? Cherry : Trees,
          'destination',
        );
        b.querySelector('span')!.append(
          h(
            'small',
            {},
            tree.ripe
              ? gifts[tree.season]
              : tree.growth < 1
                ? Math.floor(tree.growth * 100) + '% grown'
                : 'Bears fruit in ' + tree.season,
          ),
        );
        body.append(b);
      }
    }
    body.append(button('Map', () => open('map'), MapIcon));
  }
  function roadLink() {
    const b = button('Lantern roads', () => open('roads'), Trail, 'destination road-link');
    b.querySelector('span')!.append(h('small', {}, letters(s)));
    b.append(icon(ChevronRight, 17));
    return b;
  }
  function cable(body: HTMLElement) {
    if (canOfferCable(s)) {
      body.append(
        h('h3', {}, 'Iva has one cable'),
        info('Choose a crossing for the shepherd, or leave it for later.'),
      );
      const pair = h('div', { class: 'routes' });
      for (const route of ['lift', 'ferry'] as const) {
        const high = route === 'lift';
        const b = button(high ? 'High lift' : 'Tow ferry', () => build(route), high ? CableCar : Anchor);
        b.querySelector('span')!.append(h('small', {}, high ? 'Two loads' : 'One trip'));
        pair.append(b);
      }
      body.append(pair);
    }
  }
  function journalOffers(body: HTMLElement) {
    if (has(s, 'festival')) body.append(gardenLink());
    body.append(roadLink());
    cable(body);
    const jobs = v.options().filter((j) => !j.leg);
    if (jobs.length) body.append(h('h3', {}, 'Things you can do'));
    for (const j of jobs) {
      const b = button(
        j.name,
        () => send(j),
        undefined,
        'destination ' + (s.opening!.focus === j.id ? 'selected' : ''),
      );
      b.prepend(actionArt(j.art));
      b.querySelector('span')!.append(
        h(
          'small',
          {},
          j.detail +
            (j.need.length
              ? ' · ' + j.need.map(([k, n]) => n + ' ' + label[k].toLowerCase()).join(' · ')
              : ''),
        ),
      );
      b.append(icon(ChevronRight, 18));
      body.append(b);
    }
  }
  function staminaText() {
    return page === 'build'
      ? restPercent() + '% energy · ' + Math.round(dist(s, v.sites.at(-1)!)) + ' m away'
      : 'Energy · ' + restPercent() + '%';
  }
  function panel() {
    if (!page || chart?.replay.active) return;
    const c = climate(s),
      farm = s.farm!;
    const sig = [
      page,
      c.season,
      c.storm,
      c.rain > 0.08,
      canCook(s, c),
      farm.food,
      farm.wood,
      farm.planted,
      cropReady(s),
      farm.fire > 0,
      s.groves.watch,
      s.groves.target,
      treeCount(s),
      page === 'groves' ? Math.floor(s.time / 15) : 0,
      s.roads?.watch,
      s.roads?.route,
      JSON.stringify(s.roads?.steps),
      s.opening?.tasks.length,
      s.home!.project,
      s.home!.drive,
      s.home!.intent,
      s.home!.built,
      s.home!.trip,
      s.home!.unread,
      s.opening?.focus,
      s.opening?.log.length,
      v.busy(),
      !!s.opening?.trail[1],
      s.goal,
      s.roaming,
      s.worn,
      s.parts,
      Object.values(s.bag),
      s.done,
      s.sound,
      v.found(),
      v.target?.kind,
    ].join('|');
    // A live refresh can wait for a held tap. Navigation must replace the
    // previous panel immediately, even on browsers that keep :active on click.
    if (oldPanel === sig || (oldPanel && dialog.querySelector('button:active'))) {
      if (page === 'seasons') {
        const grow = dialog.querySelector('progress'),
          pct = dialog.querySelector('.ripeness');
        if (grow && pct) {
          grow.value = farm.growth;
          pct.textContent = Math.floor(farm.growth * 100) + '%';
        }
        const time = dialog.querySelector('.outlook');
        if (time) time.textContent = forecast(c);
        const progress = dialog.querySelector<HTMLElement>('.seasons .now i');
        if (progress) progress.style.width = Math.round(c.progress * 100) + '%';
      }
      const meter = dialog.querySelector('.stamina');
      if (meter) meter.textContent = staminaText();
      return;
    }
    const scroll = oldPanel ? dialog.scrollTop : 0;
    oldPanel = sig;
    const body = h('div', { class: 'inner' });
    const title = {
      groves: 'Trail gardens',
      roads: 'Lantern roads',
      work: 'Seasonal work',
      seasons: 'Winter stores',
      map: 'Valley map',
      build: 'Homestead',
      craft: 'Equipment',
      journal: 'Field notes',
      pack: 'Pack',
      pause: 'Paused',
      reset: 'New valley',
      import: 'Restore journey',
      won: 'Home at last',
    }[page];
    const heading = h(
      'header',
      {},
      h('h2', { id: 'valley-title' }, title),
      button('Close', () => open(null), X, 'square'),
    );
    if (page === 'groves') showGroves(body);
    else if (page === 'seasons') showSeasons(body);
    else if (page === 'roads' || page === 'work')
      roadPanel(v, body, page === 'work', {
        open,
        pick,
        direct,
        send,
        project: projectRow,
        cable,
        provision: () => drive('prepare'),
      });
    else if (page === 'map') {
      chart ??= scene.atlas();
      const sheet = chart.sheet;

      const base = button('Homestead', () => open('build'), House, 'pin tower square');
      base.dataset.site = String(v.sites.length - 1);
      if (!sheet.querySelector('[data-site="' + base.dataset.site + '"]')) sheet.append(base);
      for (const p of v.sites.slice(0, 4)) {
        const k = p.kind;
        const name = isRealm(k) ? names[k] : 'Bell tower';
        const b = button(
          name,
          () => (isRealm(k) ? pick(k) : direct(p)),
          isRealm(k) ? (s.worn.includes(k) ? regions[k] : LockKeyhole) : Bell,
          k === 'tower' ? 'pin tower square' : 'pin',
        );
        b.dataset.site = String(p.id);
        if (k === s.goal && !s.roaming && !s.done) b.classList.add('tracked');
        if (isRealm(k) && s.parts.includes(k)) {
          b.classList.add('found');
        }
        if (k === 'tower') b.title = 'Return to the bell tower';
        const existing = sheet.querySelector<HTMLButtonElement>('[data-site="' + p.id + '"]');
        if (existing) {
          existing.className = b.className;
          existing.replaceChildren(...b.childNodes);
        } else sheet.append(b);
      }
      if (!sheet.querySelector('.map-tools'))
        sheet.append(
          h(
            'div',
            { class: 'map-tools' },
            button('Zoom map out', () => chart?.scale(1 / 1.24), Minus, 'square'),
            button('Reset map', () => chart?.reset(), RotateCcw, 'square'),
            button('Zoom map in', () => chart?.scale(1.24), Plus, 'square'),
          ),
        );
      heading
        .querySelector('h2')!
        .after(h('span', { class: 'map-help' }, 'Drag to rotate · Pinch or scroll to zoom'));
      const replay = button('Replay trail', beginReplay, Trail, 'replay-button');
      replay.disabled = !s.opening?.trail[1];
      body.append(replay);

      body.append(
        h('h3', {}, icon(Compass, 18), 'Expeditions'),
        info(
          s.opening!.tasks.includes('post')
            ? 'Choose a destination. The ranger makes any gear he needs.'
            : 'Choose a destination to make the gear and rig a crossing.',
        ),
      );
      if (s.parts.length === 3 && !s.done)
        body.append(button('Mend the bell', () => guide('tower'), Bell, 'primary'));
      const homeBtn = button('Homestead', () => drive('rest'), House, 'destination');
      homeBtn.querySelector('span')!.append(h('small', {}, 'Return and rest'));
      homeBtn.disabled = v.busy();
      body.append(...realms.map(mapRow), homeBtn);
      if (has(s, 'festival')) body.append(gardenLink());
      body.append(
        roadLink(),
        button('Field notes', () => open('journal'), BookOpen),
      );
    } else if (page === 'build' || page === 'craft') {
      const build = page === 'build',
        keys = build ? buildings : tools;
      const home = s.home!;
      if (build) {
        const stop = button('Rest at home', () => drive('rest'), House, 'destination');
        stop.querySelector('span')!.append(h('small', { class: 'stamina' }, staminaText()));
        stop.disabled = v.busy();
        body.append(storeLink(), stop);
        if (has(s, 'festival')) body.append(gardenLink());
        if (s.parts.length || home.built.length >= 4) body.append(roadLink());
      }
      if (home.project && isBuilding(home.project) === build) {
        const selected = recipes[home.project].name;
        body.append(
          h(
            'h3',
            {},
            icon(Hammer, 17),
            home.drive === 'roam' ? 'Paused · ' + selected : 'Working on ' + selected,
          ),
        );
      }
      if (!keys.every((p) => unlocked(s, p)))
        body.append(info('Pick a project. The ranger gathers what’s missing and makes it at home.'));
      const unfinished = keys.filter((p) => !unlocked(s, p));
      body.append(...unfinished.map(projectRow));
      if (!build && s.opening!.line && !s.opening!.tasks.includes('post')) {
        const job = v.options().find((j) => j.id === 'post');
        if (job) body.append(button('Rig the crossing', () => send(job), Trail, 'primary'));
      }
      const done = keys.filter((p) => unlocked(s, p));
      if (done.length)
        body.append(h('h3', {}, icon(Check, 17), build ? 'Built' : 'Equipped'), ...done.map(projectRow));
      body.append(
        button(
          build ? 'Equipment' : 'Homestead',
          () => open(build ? 'craft' : 'build'),
          build ? Pickaxe : House,
        ),
      );
    } else if (page === 'journal') {
      const o = s.opening!;
      journalOffers(body);
      body.append(h('h3', {}, icon(BookOpen, 18), 'On the trail'));
      if (!s.home!.seen.length) body.append(info('Moss will point out tracks and landmarks as you travel.'));
      for (const entry of [...o.log].reverse()) {
        const visit = s.home!.seen.find((k) => places[k][2] === entry.name);
        const item = h(
          'article',
          {},
          h('strong', {}, entry.name, h('small', {}, elapsed(entry.at))),
          info(entry.line),
        );
        if (visit && !v.busy()) {
          const p = v.destinations.get(visit)!;
          item.append(button('Visit ' + entry.name, () => direct(p), Compass, 'link-place'));
        }
        body.append(item);
      }
    } else if (page === 'pack') {
      const home = s.home!;
      body.append(
        h('h3', {}, icon(Cherry, 17), 'Food · ' + s.bag.berries + '/6'),
        info(
          'One berry lasts ' +
            berryDistance() +
            ' m. Pick ' +
            berryYield[c.season] +
            ' per bush in ' +
            c.season +
            '.',
        ),
      );
      const row = h('div', { class: 'resources' });
      for (const k of supplies) {
        const b = button(verbs[k], () => guide(k), undefined, 'resource');
        b.prepend(actionArt(art[k]));
        b.append(h('b', {}, String(s.bag[k])));
        b.disabled = v.busy() || !v.nearest(k);
        row.append(b);
      }
      body.append(
        row,
        storeLink(),
        h('h3', {}, icon(LeafyGreen, 17), h('span', { class: 'stamina' }, staminaText())),
        info('The ranger heads home when tired. A better shelter extends each outing.'),
      );
      const rest = button('Rest at home', () => drive('rest'), House);
      rest.disabled = v.busy();
      body.append(rest);
      if (home.project && home.drive === 'roam') {
        const p = home.project;
        body.append(
          button(
            'Resume ' + recipes[p].name,
            () => {
              if (v.pursue(p)) open(null);
            },
            Hammer,
            'primary',
          ),
        );
      }
      if (!v.busy() && (home.drive !== 'free' || home.pinned || home.trip || s.opening!.focus)) {
        body.append(
          button(
            'Let ranger choose',
            () => {
              home.pinned = false;
              drive('free');
            },
            Compass,
          ),
        );
      }
      const pair = h(
        'div',
        { class: 'routes' },
        button('Build', () => open('build'), Hammer),
        button('Craft', () => open('craft'), Pickaxe),
      );
      body.append(
        pair,
        roadLink(),
        button('Field notes', () => open('journal'), BookOpen),
      );
      if (s.parts.length)
        body.append(h('h3', {}, 'Bell pieces'), info(s.parts.map((k) => gear[k].part).join(' · ')));
    } else if (page === 'won') {
      body.append(
        woodcut(s),
        info(
          'The last pony steps off the ' +
            (s.roads?.route === 'lift' ? 'lift' : 'ferry') +
            '. The shepherd rings his handbell. Four lights turn toward the houses.',
        ),
        info(
          'The road stays open. Traders will cross while you tend the garden or take work from the crews.',
        ),
        h('h3', {}, Math.round(s.metres) + ' m walked · ' + v.found() + '/' + v.total + ' cairns'),
        button('Keep exploring', () => open(null), Compass, 'primary'),
        button('Seasonal work', () => open('work'), Compass),
        button(
          'Replay trail',
          () => {
            open('map');
            beginReplay();
          },
          Trail,
        ),
      );
    } else if (page === 'pause') {
      body.append(
        button('Resume', () => open(null), Play, 'primary'),
        info(
          'The ranger can work on his own. Tap a season to prepare for winter or open Field notes to help a crew.',
        ),
        button(
          s.sound ? 'Sound on' : 'Sound off',
          () => {
            s.sound = !s.sound;
            sound.setEnabled(s.sound);
            panel();
          },
          s.sound ? Volume2 : VolumeX,
        ),
        button(
          'Export save',
          () => {
            const a = h('a', {
              download: 'Wildstride-' + s.seed + '.json',
              href: URL.createObjectURL(
                new Blob([JSON.stringify({ valley: s })], { type: 'application/json' }),
              ),
            });
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          },
          Download,
        ),
        button('Import save', () => file.click(), Upload),
        button('New valley', () => open('reset'), Trees),
        info(
          'Valley ' +
            s.seed +
            ' · ' +
            Math.round(s.metres) +
            ' m walked' +
            (local ? '' : ' · Storage unavailable'),
        ),
      );
      if (!root.hasAttribute('data-standalone'))
        body.append(button('Back to library', () => (location.hash = '#/')));
    } else {
      body.append(
        info(
          page === 'reset'
            ? 'Start over in a new landscape? This replaces the current valley.'
            : 'Replace your current valley with the imported save?',
        ),
        button(
          page === 'reset' ? 'Start over' : 'Replace save',
          () => replace(page === 'reset' ? firstJourney(freshSeed()) : incoming!),
          Check,
          'primary',
        ),
        button('Cancel', () => open('pause'), X),
      );
    }
    if (page === 'map' && chart) {
      const previous = dialog.querySelector('.inner');
      if (previous && dialog.contains(chart.sheet)) {
        const y = previous.scrollTop;
        previous.replaceWith(body);
        body.scrollTop = y;
      } else dialog.replaceChildren(heading, chart.sheet, body);
    } else dialog.replaceChildren(heading, body);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = scroll;
  }
  const file = h('input', { type: 'file', accept: '.json', hidden: true });
  host.append(file);
  file.onchange = async () => {
    try {
      const raw = JSON.parse(await file.files![0].text()).valley;
      if (!raw?.seed || !raw.bag || !Array.isArray(raw.parts)) throw Error();
      if (!Array.isArray(raw.opening?.tasks)) {
        dialog
          .querySelector('.inner')
          ?.append(info('This save belongs to an earlier valley. Open it in Valley Bell.'));
        file.value = '';
        return;
      }
      incoming = loadValley(JSON.stringify(raw), 0);
      if (!incoming.seed || !incoming.opening) throw Error();
      open('import');
    } catch {
      dialog.querySelector('.inner')?.append(info('Invalid valley save. Progress unchanged.'));
    }
    file.value = '';
  };
  dialog.oncancel = (e) => {
    e.preventDefault();
    open(null);
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) open(null);
  };
  function update() {
    const o = s.opening!,
      home = s.home!;
    const t = (((s.time + 84) % daySeconds) * 150) / daySeconds,
      area = biome(s.x, s.z),
      fringe = foothills(s.x, s.z),
      p = v.target,
      d = p ? Math.ceil(dist(p, s)) : 0;
    clock.update(t);
    const time = t % 150,
      light = time < 20 ? 'Dawn' : time < 57 ? 'Day' : time < 76 ? 'Dusk' : time < 129 ? 'Night' : 'Dawn';
    const traffic = v.traffic(),
      caravan = traffic?.stage === 'travel';
    const doing =
      s.groves.target >= 0 && s.groves.stock
        ? 'Plant ' + species[s.groves.stock].toLowerCase() + (d > 1 ? ' · ' + d + ' m' : '')
        : has(s, 'festival') && s.wait > 0 && s.time - s.roads!.celebrated < 24
          ? 'Lantern Night'
          : caravan
            ? (traffic.route === 'lift' ? (traffic.elapsed < 35 ? 'First lift' : 'Last lift') : 'Tow ferry') +
              ' · ' +
              Math.floor((100 * traffic.elapsed) / convoySeconds) +
              '%'
            : o.convoy > 0 && o.convoy < 1
              ? (o.choice === 'lift' ? (o.convoy < 0.5 ? 'First load' : 'Last load') : 'Ferry crossing') +
                ' · ' +
                Math.floor(o.convoy * 100) +
                '%'
              : p
                ? (p.kind === 'home'
                    ? v.moves.length
                      ? home.intent === 'farm' && (s.farm?.job === 'sow' || s.farm?.job === 'harvest')
                        ? 'To the garden'
                        : 'Heading home'
                      : home.intent === 'farm' && s.farm?.job
                        ? choreName[s.farm.job]
                        : home.intent === 'rest'
                          ? 'Resting'
                          : home.project
                            ? 'Making ' + recipes[home.project].name.toLowerCase()
                            : 'At home'
                    : s.visiting
                      ? p.place && home.seen.includes(p.place)
                        ? places[p.place][2]
                        : 'Scout nearby'
                      : p.kind === 'story'
                        ? (v.current()?.leg?.work ?? v.current()?.name ?? 'Exploring')
                        : verbs[p.kind]) + (v.moves.length ? ' · ' + d + ' m' : '')
                : s.wait && o.log.at(-1) && s.time - o.log.at(-1)!.at / 10 <= 4
                  ? o.log.at(-1)!.name
                  : home.intent === 'rest'
                    ? 'Resting'
                    : 'Taking a moment';
    if (action.textContent !== doing) action.textContent = doing;
    toast.hidden = s.time >= toastTo;
    reveal.hidden = !o.reveal;
    hud.hidden = !!o.reveal;
    progress.hidden = !caravan && !(o.convoy > 0 && o.convoy < 1);
    if (!progress.hidden)
      progress.firstElementChild!.setAttribute(
        'style',
        'transform:scaleX(' + (caravan ? traffic.elapsed / convoySeconds : o.convoy) + ')',
      );
    if (page) panel();
    if (chart && chart.task.textContent !== doing) chart.task.textContent = doing;
    const c = climate(s);
    const outlook = s.farm!.fire > 0 ? 'Warm · ' + Math.ceil(s.farm!.fire) + 's' : forecast(c, true);
    const sig = [
      c.season,
      outlook,
      c.storm,
      s.farm!.food,
      s.farm!.wood,
      s.farm!.job,
      area,
      fringe,
      o.log.length,
      home.drive,
      home.intent,
      home.project,
      home.trip,
      home.unread,
      restPercent(),
      o.focus,
      o.follow,
      v.busy(),
      light,
      s.goal,
      s.roaming,
      s.parts,
      s.done,
      s.crafting,
      s.worn,
      s.speed,
      Object.values(s.bag),
      p?.id,
      d,
      v.found(),
      Math.floor(s.time / 2),
    ].join(',');
    if (old === sig) return;
    old = sig;
    seasonButton.dataset.season = c.season;
    seasonText.textContent = seasonName[c.season];
    countdown.textContent = outlook;
    day.textContent = light;
    place.textContent =
      area !== 'vale'
        ? names[area]
        : fringe !== 'vale'
          ? { fen: 'Reed beds', frost: 'Snowline', crag: 'Copper slopes' }[fringe]
          : Math.hypot(s.x + 21, s.z - 32) < 16
            ? 'Iva’s mill'
            : s.z > 1 && s.z < 26
              ? 'The Cut'
              : s.z <= 1
                ? 'Bell Ridge'
                : names[area];
    const sky = area === 'vale' ? fringe : area;
    const [weatherIcon, description, key] = conditions(c, sky, light === 'Night');
    weather.dataset.sky = key;
    weather.replaceChildren(icon(weatherIcon, 16), description);
    speed.lastChild!.textContent = s.speed + '×';
    speed.title = 'Speed ' + s.speed + '×';
    speed.setAttribute('aria-label', speed.title);
    food.lastChild!.textContent = s.bag.berries + '/6';
    food.setAttribute('aria-label', 'Food ' + s.bag.berries + ' of 6');
    notes.classList.toggle('unread', home.unread);
    gearButton.replaceChildren(
      icon(
        home.intent === 'farm'
          ? s.farm?.job === 'warm'
            ? Soup
            : Sprout
          : home.intent === 'project'
            ? Hammer
            : home.intent === 'stock'
              ? Cherry
              : home.intent === 'rest'
                ? House
                : Compass,
        17,
      ),
      h('span', {}, targetName(), h('small', {}, objective())),
    );
    gearButton.setAttribute('aria-label', targetName() + ' · ' + objective());
    picked = choices();
    orderButtons.forEach((b, i) => {
      const o = picked[i];
      b.disabled = !!o.disabled;
      b.classList.toggle('selected', !!o.active);

      b.setAttribute('aria-label', o.name + ' · ' + o.note);
      b.replaceChildren(actionArt(o.art), h('strong', {}, o.name), h('small', {}, o.note));
    });
    help.textContent =
      area === 'vale' && isRealm(fringe) && !s.worn.includes(fringe)
        ? names[fringe] + ' · ' + gear[fringe].lock
        : v.busy()
          ? caravan
            ? 'Switch views to follow the caravan or the ranger'
            : 'Switch views to follow the flock or the ranger'
          : s.time < 10
            ? 'The ranger chooses his work · Tap to guide him'
            : s.time < 20
              ? 'Tap the season to prepare for winter'
              : s.time < 29
                ? 'Drag to orbit · Pinch or scroll to zoom'
                : home.drive === 'roam'
                  ? 'Tap Roam again to let him choose'
                  : s.parts.length && !o.focus && !has(s, 'welcome') && s.time % 55 < 9
                    ? 'Book → Lantern roads · ' + letters(s)
                    : home.unread && s.time - o.log.at(-1)!.at / 10 < 9
                      ? 'New field notes · Tap the book'
                      : home.energy < 55
                        ? 'Low energy · Rest from Pack'
                        : '';
  }
  const span = () => Math.max(270, Math.min(canvas.clientWidth, canvas.clientHeight));
  canvas.onpointerdown = (e) => {
    if (e.button === 0 && gestures.begin(e.pointerId, e.clientX, e.clientY))
      canvas.setPointerCapture(e.pointerId);
  };
  function manualLens() {
    if (v.busy() && !s.opening!.reveal && (scene.lens.manual || scene.lens.zoomLevel !== 1))
      s.opening!.follow = false;
  }
  canvas.onpointermove = (e) => {
    gestures.move(e.pointerId, e.clientX, e.clientY, span());
    manualLens();
  };
  canvas.onpointercancel = (e) => gestures.cancel(e.pointerId);
  canvas.onlostpointercapture = (e) => gestures.cancel(e.pointerId);
  canvas.onpointerup = (e) => {
    if (gestures.end(e.pointerId, e.clientX, e.clientY, span())) {
      const p = scene.pick(e.clientX, e.clientY);
      if (p) direct(p);
    }
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      scene.lens.zoom(Math.exp(-0.0014 * e.deltaY));
      manualLens();
    },
    { passive: false, ...events },
  );
  host.addEventListener('pointerdown', () => sound.unlock(), events);
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || page) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        open('pause');
      }
      if (e.key.toLowerCase() === 'm') open('map');
      if (e.key.toLowerCase() === 'p') open('pack');
      if (['1', '2', '3', '4'].includes(e.key)) orderButtons[+e.key - 1].click();
    },
    events,
  );
  window.addEventListener('pagehide', save, events);
  document.addEventListener(
    'visibilitychange',
    () => {
      then = performance.now();
      save();
      sound.setRunning(!freeze && !document.hidden);
    },
    events,
  );
  function animate(now: number) {
    if (!running) return;
    const dt = Math.min(0.12, Math.max(0, (now - then) / 1000));
    then = now;
    const step = Math.floor(s.metres / rangerStep),
      delta = freeze || document.hidden ? 0 : dt * s.speed;
    if (delta > 0) {
      const wasBusy = v.busy();
      const wasFestival = has(s, 'festival');
      const entries = s.opening!.log.length;

      v.tick(delta);
      if (!wasFestival && has(s, 'festival')) scene.lens.reset();
      if (!wasBusy && v.busy() && !s.opening?.reveal) {
        gestures.cancel();
        scene.lens.reset();
        s.opening!.follow = true;
      }
      if (s.opening?.reveal && (page || motion.matches)) {
        s.opening.reveal = 0;
        sound.play('forge');
      }
      if (s.opening!.log.length !== entries) {
        if (page === 'journal') s.home!.unread = false;
        save();
      }
      const riding =
        onRoad(s, s.x < 0 ? 'ferry' : 'lift') &&
        Math.abs(Math.abs(s.x) - 32) < 1.3 &&
        Math.abs(s.z - 12) < (s.x < 0 ? 5.5 : 7.5);
      if (!riding && s.speed === 1 && Math.floor(s.metres / rangerStep) !== step) sound.play('step');
      const weather = climate(s);
      sound.environment(
        { vale: 0, fen: 2, frost: 6, crag: 3 }[biome(s.x, s.z)],
        weather.storm >= 0 || weather.rain > 0.35,
      );
      if (s.time - saved >= 3) save();
    }
    const draw = !document.hidden && (!freeze || old === '' || canvas.clientWidth !== host.clientWidth);
    update();
    if (draw) scene.draw(delta, dt, !!page, page === 'map');
    frame = requestAnimationFrame(animate);
  }
  mounted = true;
  pending.splice(0).forEach(emit);
  animate(then);
  function dispose() {
    if (!running) return;
    running = false;
    save();
    abort.abort();
    cancelAnimationFrame(frame);
    dialog.close();
    scene.dispose();
    sound.dispose();
    host.remove();
  }
  signal.addEventListener('abort', dispose, { once: true });
  return dispose;
};
