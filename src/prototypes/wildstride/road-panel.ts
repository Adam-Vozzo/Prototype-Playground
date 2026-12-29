import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import { BookOpen, Check, ChevronRight, Compass, Map as MapIcon, Route, Sparkles } from 'lucide';
import { actionArt } from './action-art';
import { canOfferCable, places, type Job } from './echo';
import { districts, gates, inns, has, needsHome, needsFreight, stocked, pages, finishCount } from './roads';
import { names, label, type Valley, type Realm, type Site } from './roam';
import { rng } from './geography';
import { climate, seasonName } from './seasons';
import type { Project } from './livelihood';

export function letters(s: Valley['s']) {
  const n = (key: string) => districts.filter((g) => has(s, key + '-' + g)).length;
  if (has(s, 'welcome'))
    return (
      'Road open · ' + districts.reduce((sum, g) => sum + (s.roads?.delivered[g] || 0), 0) + ' deliveries'
    );
  if (has(s, 'safe')) return 'Choose a crossing';
  if (has(s, 'relay')) return 'Bring the caravan home';
  if (has(s, 'lantern')) return n('light') + '/3 beacons lit';
  if (s.done) return 'A second bell';
  if (s.parts.length) return n('hut') + '/3 shelters · ' + s.parts.length + '/3 bell pieces';
  if (s.opening?.finished) return 'Choose a region';
  if (s.opening?.choice) return 'Help the flock cross';
  if (s.home?.seen.includes('shear')) return s.opening?.mill ? 'Open a crossing' : 'Restart the mill';
  return 'Meet the shepherd';
}

// The three buildings in the woodcut are a compact record of the player's valley.
export function woodcut(s: Valley['s']) {
  const out = h('canvas', { width: 198, height: 52, class: 'road-print', 'aria-hidden': 'true' });
  const ctx = out.getContext('2d')!,
    r = rng(74211);
  function dot(x: number, y: number, w: number, d: number, c: string) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(d));
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 34);
  sky.addColorStop(0, '#2b355f');
  sky.addColorStop(0.52, '#966584');
  sky.addColorStop(0.83, '#f69a6b');
  sky.addColorStop(1, '#ffc97a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 198, 52);
  for (let i = 0; i < 38; i++) dot(r() * 198, r() * 15, 1, 1, '#ffe4c9af');
  for (let i = -7; i <= 7; i++) {
    const b = Math.round(Math.sqrt(49 - i * i));
    dot(140 - b, i + 16, 2 * b + 1, 1, '#fff1af');
  }
  for (let i = 0; i < 18; i++) dot(r() * 198, 9 + r() * 16, 6 + r() * 20, 1, '#ffcfaa32');
  for (let x = 0; x < 198; x++) {
    const peak =
      Math.min(
        21 + Math.sin(x * 0.17) * 2,
        4 + Math.abs(x - 55) * 0.59,
        12 + Math.abs(x - 73) * 0.68,
        10 + Math.abs(x - 116) * 0.57,
        9 + Math.abs(x - 177) * 0.82,
      ) +
      r() * 1.9;
    dot(x, peak, 1, 32, '#63506e');
    if (peak < 16) dot(x, peak, 1, 1 + r() * (16 - peak) * 0.63, '#f7b59d');
    const near = 28 + Math.sin(x * 0.08) * 4 + Math.sin(x * 0.21) * 1.8;
    dot(x, near - r() * 2, 1, 26, '#3f3c59');
    const land = 39 - Math.sin((x + 1) * 0.05) ** 2 * 3 - 10 * Math.exp(-((x - 95) ** 2) / 409) + r();
    dot(x, land, 1, 30, '#26253b');
    if (x > 63 && x < 138) dot(x, Math.max(41, land), 1, 17, '#654d67');
  }
  for (let i = 0; i < 90; i++) dot(68 + r() * 64, 42 + r() * 10, r() * 9, 1, '#ffa56d65');
  for (const [a, y, g] of [
    [34, 37, 'fen'],
    [94, 28, 'frost'],
    [164, 37, 'crag'],
  ] as const) {
    const ready = has(s, 'hut-' + g),
      lit = has(s, 'light-' + g);
    for (let i = -13; i < 13; i++) dot(a + i, y - 1 + Math.abs(i) * 0.15, 1, 7, '#24243a');
    if (!ready) {
      dot(a - 6, y - 5, 3, 6, '#24243a');
      dot(a - 5, y - 7, 2, 3, '#24243a');
      dot(a + 4, y - 3, 2, 4, '#24243a');
      continue;
    }
    dot(a - 7, y - 7, 15, 8, '#392634');
    dot(a - 5, y - 12, 2, 8, '#322539');
    for (let x = -9; x <= 9; x++) {
      const roof = y - 13 + Math.floor(Math.abs(x) * 0.69);
      dot(a + x, roof, 1, y - roof - 5, x > 0 ? '#644050' : '#36283c');
      dot(a + x, roof, 1, 1, '#cd7954');
    }
    for (let i = -4; i <= 4; i += 4)
      dot(a + i, y - 5, 2, i === 0 ? 5 : 3, has(s, 'crew-' + g) ? '#ffc46f' : '#231e2a');
    dot(a, y - 19, 1, 10, '#2d2330');
    dot(a - 1, y - 19, 3, 3, '#4b3543');
    if (lit) {
      for (let b = 7; b > 0; b--) dot(a - b, y - 18 - b, 2 * b + 1, 2 * b + 1, '#ff9b3620');
      dot(a - 1, y - 20, 3, 4, '#ffcf61');
      dot(a, y - 21, 1, 6, '#fffaad');
      dot(a - 2, y - 19, 5, 1, '#fff9bd');
    }
  }
  for (const d of [-1, 1])
    for (let j = 0; j < 14; j++) {
      const x = (d === 1 ? 1 : 197) + d * r() * 62,
        y = 48 + Math.sin(x * 0.039) * 3;
      const size = (Math.abs(x - 99) - 28) * 0.27 + r() * 11;
      if (Math.abs(x - 34) < 11 || Math.abs(x - 164) < 12) continue;
      for (let i = 0; i < size; i++) {
        const b = Math.floor((i + 3) * 0.24 * (1 + (i % 5) * 0.19));
        dot(x - b, y - size + i, b * 2 + 1, 1, '#1c2032');
      }
    }
  for (let x = 0; x < 198; x++) {
    const y = 48 + Math.sin(x * 0.08) * 3 + r() * 2;
    dot(x, y, 1, 9, '#1c2032');
    if (has(s, 'welcome') && x > 55 && x < 138 && x % 9 === 0) {
      dot(x - 1, y - 3, 3, 4, '#d27144');
      dot(x, y - 3, 1, 3, '#fff6a4');
    }
  }
  return out;
}

type Events = {
  open: (page: 'journal' | 'roads' | 'work' | 'map' | 'build' | 'seasons' | null) => void;
  pick: (region: Realm) => void;
  direct: (p: Site) => void;
  send: (job: Job) => void;
  project: (id: Project) => HTMLElement;
  cable: (body: HTMLElement) => void;
  provision: () => void;
};
export function roadPanel(v: Valley, body: HTMLElement, requests: boolean, events: Events) {
  const { s } = v,
    r = s.roads!,
    o = s.opening!,
    home = s.home!,
    jobs = v.options(),
    c = climate(s);
  const post = (name: string, sub: string, art: string, action: () => void, active = false) => {
    const b = h(
      'button',
      {
        type: 'button',
        class: 'destination road-job' + (active ? ' selected' : ''),
        'aria-label': name,
        disabled: v.busy(),
        onclick: action,
      },
      actionArt(art),
      h('span', {}, name, h('small', {}, sub)),
      icon(active ? Compass : ChevronRight, 17),
    );
    body.append(b);
    return b;
  };
  const heading = (text: string) => body.append(h('h3', {}, text));
  const hint = (text: string) => body.append(h('p', {}, text));
  function offer(j: Job) {
    const stage = j.leg && j.leg.index > 0 ? 'Resume ' + (j.leg.index + 1) + '/' + j.leg.total + ' · ' : '';
    const b = post(j.name, stage + j.detail, j.art, () => events.send(j), o.focus === j.id);
    if (j.id.startsWith('guide-')) b.classList.add('primary');
  }
  const go = (id: string) => {
    const j = jobs.find((j) => j.id === id);
    if (j) offer(j);
    return !!j;
  };
  body.append(woodcut(s));
  const tabs = h('div', { class: 'routes road-tabs' });
  for (const [name, page, symbol, active] of [
    ['Lantern roads', 'roads', Route, !requests],
    ['Seasonal work', 'work', Sparkles, requests],
  ] as const) {
    tabs.append(
      h(
        'button',
        {
          type: 'button',
          class: active ? 'selected' : '',
          'aria-pressed': String(active),
          onclick: () => events.open(page),
        },
        icon(symbol, 16),
        name,
      ),
    );
  }
  body.append(tabs);
  if (v.busy()) {
    hint(v.traffic()?.stage === 'travel' ? 'The caravan is crossing.' : 'The shepherd is moving the flock.');
    return;
  }
  if (requests) {
    const staffed = districts.filter((g) => has(s, 'crew-' + g));
    heading(seasonName[c.season] + ' · Year ' + c.year);
    if (!go('festival') && staffed.length) {
      if (has(s, 'festival')) hint('The keepers release lanterns every dusk.');
      else if (!has(s, 'welcome')) hint('Bring the caravan home to celebrate Lantern Night.');
      else
        hint(
          'Lantern Night · ' + pages(s) + '/36 different jobs. Each season brings new work for three years.',
        );
    }
    if (!staffed.length) {
      hint('Rebuild a shelter and bring in its crew. They’ll send work each season.');
      post('Find a shelter', 'Visit a region to get started', 'shelter', () => events.open('roads'));
      return;
    }
    const b = h(
      'button',
      {
        type: 'button',
        class: r.watch ? 'selected' : '',
        onclick: () => {
          r.watch = r.watch ? null : 'all';
          if ((r.watch && home.drive === 'roam') || (!r.watch && o.focus.startsWith('run-'))) v.focus('free');
          events.open('work');
        },
      },
      icon(r.watch ? Check : Compass, 18),
      r.watch ? 'Automatic deliveries on' : 'Let the ranger deliver',
    );
    body.append(b);
    if (r.watch && staffed.length > 1) {
      const filter = h('div', { class: 'shift-choices', 'aria-label': 'Automatic delivery area' });
      for (const g of ['all', ...staffed] as const) {
        const chosen = r.watch === g;
        filter.append(
          h(
            'button',
            {
              type: 'button',
              'aria-pressed': String(chosen),
              class: chosen ? 'selected' : '',
              onclick: () => {
                r.watch = g;
                events.open('work');
              },
            },
            g === 'all' ? 'All crews' : inns[g],
          ),
        );
      }
      body.append(filter);
    }
    hint(
      r.watch
        ? 'He delivers between projects and turns back for stew before a storm.'
        : 'Each crew offers one job per season. Accepted jobs stay until delivered.',
    );
    for (const g of staffed) {
      const n = r.delivered[g] ?? 0;
      heading(inns[g] + ' · ' + finishCount(s, g) + '/12');
      if (!go('run-' + g)) body.append(h('small', {}, 'Done for ' + c.season + ' · More work next season'));
      const perks = { frost: '3 berries', fen: '3 meals', crag: '2 logs' };
      body.append(
        h(
          'small',
          { class: 'work-reward' },
          n +
            ' delivered · ' +
            (n < 1 ? 'Banner at 1' : n < 4 ? 'Crest at 4' : n < 8 ? 'Lantern at 8' : 'Lantern earned') +
            ' · +' +
            perks[g],
        ),
      );
    }
    hint('Rewards decorate the lodge. Leave space in the pack and pantry for the crews’ supplies.');
    return;
  }
  const crossing = () => {
    if (o.finished) return;
    heading('A road for the flock');
    if (!home.seen.includes('shear')) {
      post('Visit the shepherd', 'Find out why the sheep stopped', 'sheep', () =>
        events.direct(v.destinations.get('shear')!),
      );
      return;
    }
    if (canOfferCable(s)) {
      events.cable(body);
      return;
    }
    if (!o.mill) {
      if (!go('rescue')) {
        go('plank');
        go('sluice');
      }
    } else if (!o.line) go('braid');
    else if (!has(s, 'post')) go('post');
    else for (const id of ['cradle', 'keel', 'herd', 'landing', 'overlook']) go(id);
  };
  const end = has(s, 'welcome');
  if (end) {
    if (!go('festival')) heading('The road stays open');
    hint(
      'The caravan came home by ' +
        (r.route === 'lift' ? 'lift' : 'ferry') +
        '. Traders now use the crossing. Your crews have work each season.',
    );
  } else if (!s.done && !s.parts.length) crossing();
  if (!s.done && s.parts.length === 3)
    post('Mend the bell', 'Fit all three pieces at the tower', 'altar', () => events.direct(v.sites[0]));
  if (s.done && !end) {
    heading(letters(s));
    if (!has(s, 'lens')) go('lens');
    else if (!has(s, 'lantern')) go('lantern');
    else if (!has(s, 'relay')) go('relay');
    else if (o.finished && !has(s, 'freight')) {
      const missing = needsFreight(s);
      if (missing) {
        hint('Prepare the lodge and garden for the families coming home.');
        body.append(events.project(missing));
      } else if (!stocked(s))
        post('Prepare supplies', 'The caravan needs 2 meals and 1 log', 'stew', events.provision);
      else go('freight');
    }
    if (has(s, 'lens') && !has(s, 'vane')) {
      if (!go('vane')) go('wind');
    }
    go('safe');
    if (has(s, 'safe')) {
      hint('Choose how to bring everyone home. The crew will start when you reach the controls.');
      go('guide-lift');
      go('guide-ferry');
    }
  }
  if (s.parts.length || s.done) crossing();
  go('spare');
  if (!end) heading('Regional shelters');
  for (const g of districts) {
    if (!s.parts.includes(g)) {
      post(
        names[g],
        {
          frost: 'Snowroot · Grow food in winter',
          fen: 'Salt · Preserve more meals',
          crag: 'Iron wedge · Split twice the logs',
        }[g],
        { frost: 'coat', fen: 'boots', crag: 'picks' }[g],
        () => events.pick(g),
      );
      continue;
    }
    if (go('hut-' + g)) continue;
    const missing = needsHome(s, g);
    if (!has(s, 'crew-' + g) && missing) {
      const reason = {
        frost: 'The wardens need beds in the vale.',
        fen: 'The fishers need a place to smoke fish.',
        crag: 'The smiths need tools to cut charcoal.',
      };
      hint(reason[g]);
      body.append(events.project(missing));
      continue;
    }
    if (go('crew-' + g) || go('light-' + g)) continue;
    post(inns[g], (has(s, 'light-' + g) ? 'Beacon lit' : 'Crew on duty') + ' · Rest here', 'shelter', () =>
      events.direct(v.destinations.get(gates[g])!),
    );
  }
  const nav = h('div', { class: 'routes' });
  for (const [name, id, symbol] of [
    ['Field notes', 'journal', BookOpen],
    ['Map', 'map', MapIcon],
  ] as const)
    nav.append(h('button', { type: 'button', onclick: () => events.open(id) }, icon(symbol, 16), name));
  body.append(nav);
}
export function jobStatus(j: Job, s: Valley['s']) {
  const cost = j.need.find(([k, n]) => s.bag[k] < n);
  if (cost) return label[cost[0]] + ' · ' + s.bag[cost[0]] + '/' + cost[1];
  return j.leg ? j.leg.index + 1 + '/' + j.leg.total + ' · ' + places[j.place][2] : j.detail;
}
