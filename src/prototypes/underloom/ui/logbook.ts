/**
 * The logbook: animals and who eats whom, things read through the Lens, places, people, pages found and what it all comes to.
 * An index to one side and one page to the other; on a phone, one at a time.
 */
import { ArrowLeft, ArrowRight, Map as MapIcon } from 'lucide';
import { h } from '../../../lib/dom';
import type { Game, ScanCard, Species } from '../game/types';
import { breeds } from '../fauna/breeds';
import { cardOf } from '../fauna/cards';
import { web, type Bond, type Kind } from '../fauna/web';
import { growth } from '../sim/items';
import { findings } from '../story/findings';
import { account, arenas, folk, met } from '../story/folk';
import { heard } from '../story/heard';
import { hands, now, type Hand } from '../story/now';
import { hasNews } from '../story/news';
import { pages, stories } from '../story/pages';
import { drawing } from './drawing';
import { regions } from '../world/plan';
import { atlasOf, been, knownOf } from './known';
import { button, curl } from './parts';
import { print } from './plate';
import { makeTabs, type PageKeys } from './shelf';
import { hung } from './smock';
import { makeWeb } from './web';
import { bell } from './bells';

type Shelf = 'animals' | 'things' | 'places' | 'people' | 'pages' | 'findings';
interface Entry {
  id: string;
  name: string;
  /** Under the name in the index. */
  note?: string;
  tone?: string;
  /** In the index, but there is nothing to read yet. */
  dim?: boolean;
  missing?: boolean;
  page(): (Node | false | null)[];
}
type Group = [string, Entry[]];

const isPerson = (id: string) => id.startsWith('person:');
const isAnimal = (id: string): id is Species => id in web;
const title = (s: Species) => breeds[s].one.replace(/^an? /, '').replace(/^./, (c) => c.toUpperCase());
const found = (game: Game) => Object.keys(findings).filter((id) => ((w) => (typeof w === 'string' ? now(game).is(w) : w(now(game))))(findings[id].when));

/** Pages and findings nobody has opened yet. */
export function unread(game: Game) {
  const read = knownOf(game).read ?? {};
  return growth(game).pages.filter((id) => pages[id] && !read['page:' + id]).length + found(game).filter((id) => !read['finding:' + id]).length;
}
/** A page has been read somewhere else than here. */
export const markRead = (game: Game, id: string) => void ((knownOf(game).read ??= {})[id] = 1);

/** Keep lists, letters and verse intact. A long paragraph turns after three sentences. */
export function turns(text: string) {
  const out: string[] = [];
  const sentences = new Intl.Segmenter('en-GB', { granularity: 'sentence' });
  const lines: string[] = [];
  for (const { segment } of sentences.segment(text)) {
    if (segment.trim()) lines.push(segment);
    else if (lines.length) lines[lines.length - 1] += segment;
  }
  for (let i = 0; i < lines.length;) {
    let n = Math.min(3, lines.length - i);
    // Leave the number of a list item with the words that follow it.
    if (n > 1 && (/^\d+\.$/.test(lines[i + n - 1].trim()) || lines.length - i === 4)) n--;
    out.push(lines.slice(i, i + n).join('').trim());
    i += n;
  }
  return out;
}

/** The fact and the drawing come first. Turn the sheet to read the original. */
function writing(id: string, place: string, game: Game) {
  const p = pages[id], text = [p.lead, ...turns(p.text)];
  const words = h('p', { class: 'ul-slip-text', 'aria-live': 'polite' }, curl(p.lead));
  const count = h('span', { class: 'ul-ink-count' });
  const prev = button('Back', () => turn(-1), { icon: ArrowLeft, disabled: true });
  const next = button('Read original', () => turn(1), { icon: ArrowRight });
  const sheet = h('article', { class: 'ul-slip is-in is-page is-writing' },
    h('p', { class: 'ul-slip-sort' }, place),
    h('h3', { class: 'ul-slip-title' }, p.title),
    drawing(id), words,
    p.by && h('p', { class: 'ul-slip-by' }, p.by),
    h('div', { class: 'ul-ink-turn' }, prev, count, next),
  );
  let at = 0;
  function turn(step: number) {
    if (!text[at + step]) return;
    game.sound.play('ui-page');
    at += step;
    words.textContent = curl(text[at]);
    sheet.classList.toggle('is-original', at > 0);
    count.textContent = at ? at + ' / ' + (text.length - 1) : '';
    prev.disabled = !at;
    next.disabled = at === text.length - 1;
    next.querySelector('.ul-btn-text')!.textContent = at ? 'Next' : 'Read original';
    if (next.disabled) prev.focus({ preventScroll: true });
    if (prev.disabled) next.focus({ preventScroll: true });
    sheet.parentElement!.scrollTop = 0;
  }
  return sheet;
}

const last: { on?: Shelf; at: Partial<Record<Shelf, string>> } = { at: {} };

export function logbook(game: Game, onmap: (region: string) => void, showUnread: (n: number) => void): [string, Node[], PageKeys] {
  const known = knownOf(game),
    read = (known.read ??= {}),
    plates = known.plates ?? {},
    log = game.save.log;
  const index = h('div', { class: 'ul-log-index' }),
    leaf = h('div', { class: 'ul-log-slip', role: 'tabpanel', id: 'ul-log-leaf' });
  const labels: [Shelf, string][] = [
    ['animals', 'Animals'],
    ['things', 'Things'],
    ['places', 'Places'],
    ['people', 'People'],
    ['pages', 'Pages'],
    ['findings', 'Findings'],
  ];
  const tabs = makeTabs('Logbook', labels, 'ul-log-leaf', (id) => open(id));
  const state = now(game);
  const people = Object.keys(folk).filter((k) => {
    if (k in hands) return met(state, k);
    return known.people[k] || log['person:' + k] || met(state, k);
  });
  const lastRoom = (k: string) => known.people[k]?.room ?? arenas[k as Hand];
  const waiting = new Set(people.filter((k) => lastRoom(k) && (!(k in hands) || state.is(hands[k as Hand])) && hasNews(game, k, lastRoom(k))));
  if (waiting.size) {
    const people = tabs.el.querySelector('.is-people')!;
    people.append(bell());
    people.setAttribute('aria-label', 'People, new conversations available');
  }
  const back = button('Index', () => close(), { icon: ArrowLeft, class: 'is-quiet ul-log-back' });
  const book = h('div', { class: 'ul-log' }, tabs.el, index, h('div', { class: 'ul-log-side' }, back, leaf));
  const hoop = makeWeb(game, (s) => pick(s, true));
  let on: Shelf = last.on ?? (people.length ? 'people' : 'animals'),
    entries: Entry[] = [];

  /* ---------- pieces of a page ---------- */
  const plate = (key: string, tint?: number) => (plates[key] ? h('figure', { class: 'ul-plate' }, hung(print(plates[key], tint), 2)) : null);
  function slip(c: Pick<ScanCard, 'title' | 'sort' | 'text' | 'tone' | 'facts'>, picture: Node | null, facts = c.facts ?? []) {
    return h(
      'article',
      { class: 'ul-slip is-in is-page', 'data-tone': c.tone },
      h('span', { class: 'ul-slip-pin', 'aria-hidden': 'true' }),
      picture,
      h('p', { class: 'ul-slip-sort' }, c.sort.toLowerCase()),
      h('h3', { class: 'ul-slip-title' }, c.title),
      h('p', { class: 'ul-slip-text' }, curl(c.text)),
      h(
        'ul',
        { class: 'ul-slip-facts' },
        ...facts.map((f) => {
          const i = f.indexOf(':');
          return i > 0 && i < 24 ? h('li', {}, h('b', {}, f.slice(0, i)), ' ' + curl(f.slice(i + 1).trim())) : h('li', {}, curl(f));
        }),
      ),
    );
  }
  const note = (text: string) => h('p', { class: 'ul-note' }, text);
  const chips = (label: string, kinds: Kind[]) =>
    kinds.length > 0 &&
    h(
      'div',
      { class: 'ul-bond' },
      h('dt', {}, label),
      h(
        'dd',
        {},
        ...kinds.map((k) => {
          if (k === 'hero' || k === 'people') return h('span', { class: 'ul-chip is-you' }, k === 'hero' ? 'You' : 'Townsfolk');
          return log[k] || known.animals?.[k] ? h('button', { type: 'button', class: 'ul-chip', onclick: () => pick(k, true) }, title(k)) : h('span', { class: 'ul-chip is-unmet' }, title(k));
        }),
      ),
    );
  /** Everybody's side of it that has been read, strongest first. */
  function bonds(s: Species) {
    const toward = (b: Bond, least = 0.25) =>
      (Object.entries(web[s][b] ?? {}) as [Kind, number][]).filter(([k, v]) => v >= least && k !== s).sort((x, y) => y[1] - x[1]).map(([k]) => k);
    const from = (b: Bond, least = 0.25) =>
      (Object.keys(web) as Species[]).filter((k) => k !== s && log[k] && (web[k][b]?.[s] ?? 0) >= least).sort((x, y) => web[y][b]![s]! - web[x][b]![s]!);
    return h(
      'dl',
      { class: 'ul-bonds' },
      chips('Eats', toward('eats')),
      chips('Eaten by', from('eats')),
      chips('Afraid of', toward('fears')),
      chips('Feared by', from('fears')),
      chips('Gangs up on', toward('mobs')),
      chips('Set upon by', from('mobs')),
      chips('Quarrels with', toward('rivals')),
      chips('Comes to look at', toward('curious')),
      chips('Easy with', toward('tolerates', 0.6)),
    );
  }

  /* ---------- the shelves ---------- */
  const shelves: Record<Shelf, () => { groups: Group[]; none: string }> = {
    animals() {
      const all = Object.keys(web) as Species[],
        have = all.filter((s) => log[s]),
        seen = all.filter((s) => !log[s] && known.animals?.[s]);
      const byName = (a: Entry, b: Entry) => a.name.localeCompare(b.name);
      const homes = (s: Species) => {
        const rooms = [...atlasOf(game).rooms.values()].filter((r) => been(known, r.id) && r.plan.life?.[s]);
        return [...new Set(rooms.map((r) => r.region.title))].slice(0, 4).join(', ');
      };
      return {
        none: 'No animals yet. Go and stand near one. Most of them would rather not be bothered, and will say so first.',
        groups: [
          ['', have.length ? [{ id: 'web', name: 'Who eats whom', tone: 'web', page: () => [hoop.el] }] : []],
          [
            'Read',
            have
              .map((s): Entry => {
                const c = cardOf(s);
                return {
                  id: s,
                  name: c.title,
                  tone: c.tone,
                  page: () => {
                    const where = homes(s);
                    return [slip(c, plate('animal:' + s), [...(where ? ['Met in: ' + where] : []), ...(c.facts ?? []).filter((f) => !/^(eats|fears|gangs up on|won't share)/i.test(f))]), bonds(s)];
                  },
                };
              })
              .sort(byName),
          ],
          [
            'Only seen',
            seen.map((s): Entry => ({ id: s, name: title(s), dim: true, page: () => [note(`You have seen ${breeds[s].one} and no more than that. Hold up the Lens and keep it in the middle until the buttonhole is sewn.`)] })).sort(byName),
          ],
        ],
      };
    },
    things() {
      const sorts = new Map<string, Entry[]>();
      for (const [id, c] of Object.entries(log)) {
        if (isAnimal(id) || isPerson(id)) continue;
        const sort = c.sort.split('·')[0].trim().toLowerCase();
        sorts.set(sort, [...(sorts.get(sort) ?? []), { id, name: c.title, tone: c.tone, page: () => [slip(c as ScanCard, null, (c.facts ?? []).filter((f) => !/^(mood|now|hunger|target)/i.test(f)))] }]);
      }
      return {
        none: 'Nothing here yet. The Lens reads things as well as animals: hold it up and keep one in the middle.',
        groups: [...sorts].sort((a, b) => a[0].localeCompare(b[0])).map(([s, list]): Group => [s, list.sort((a, b) => a.name.localeCompare(b.name))]),
      };
    },
    places() {
      const atlas = atlasOf(game);
      const list = regions.flatMap((r): Entry[] => {
        const rooms = [...atlas.rooms.values()].filter((q) => q.region.id === r.id),
          walked = rooms.filter((q) => been(known, q.id));
        if (!walked.length) return [];
        const open = rooms.flatMap((q) => (been(known, q.id) ? q.doors : [])).filter((d) => known.doors[d.id] && known.doors[d.id] < 3 && !(been(known, d.a) && been(known, d.b))),
          beds = walked.filter((q) => q.plan.bed && known.items[q.plan.bed]).map((q) => q.plan.name),
          left = walked.flatMap((q) => q.plan.items ?? []).filter((i) => known.items[i.id] && !game.save.taken[i.id]).length;
        return [
          {
            id: r.id,
            name: r.title,
            note: `${walked.length} ${walked.length === 1 ? 'room' : 'rooms'}`,
            tone: 'place',
            page: () => [
              slip(
                // What it was before comes once there has been time to look about.
                { title: r.title, sort: r.subtitle, tone: 'lore', text: r.rule },
                plate('place:' + r.id, r.tint),
                [
                  `Walked: ${walked.length} ${walked.length === 1 ? 'room' : 'rooms'}`,
                  ...(beds.length ? [`${beds.length === 1 ? 'Bed' : 'Beds'}: ${beds.join(', ')}`] : []),
                  ...(open.length ? [`Loose ends: ${new Set(open.map((d) => d.id)).size}`] : []),
                  ...(left ? [`Seen and left: ${left}`] : []),
                ],
              ),
              walked.length >= rooms.length * 0.4 && h('section', { class: 'ul-before' }, h('h4', {}, 'Before'), h('p', {}, curl(r.was))),
              game.area.id !== 'sampler' && game.area.id !== 'dream' && h('div', {}, button('Show it on the map', () => onmap(r.id), { icon: MapIcon })),
            ],
          },
        ];
      });
      return { none: 'Nowhere yet. It fills in as you walk.', groups: [['', list]] };
    },
    people() {
      const list = people.map((k): Entry => {
        const room = atlasOf(game).rooms.get(lastRoom(k));
        const { line, want, last } = account(state, k);
        const title = k === 'snell' && !state.met(k) && !state.flag('told.snell') && !state.flag('scene.snell.office') && !state.flag('scene.snell.fell') && !state.is('#finisher') ? 'The man in grey' : folk[k].name;
        const scan = log['person:' + k];
        return {
          id: k,
          name: title,
          tone: 'person',
          note: waiting.has(k) ? 'Something new to say' : undefined,
          page: () => [
            h('article', { class: 'ul-slip is-in is-page is-writing' },
              room && h('p', { class: 'ul-slip-sort' }, 'Last seen · ' + room.plan.name),
              h('h3', { class: 'ul-slip-title' }, title),
              plate('person:' + k) ?? drawing(k, true),
              h('p', { class: 'ul-slip-text' }, line),
              h('h4', { class: 'ul-slip-sort ul-person-heading' }, 'What they want now'),
              h('p', { class: 'ul-slip-text' }, want),
              h('h4', { class: 'ul-slip-sort ul-person-heading' }, 'Last time'),
              h('p', { class: 'ul-slip-text' }, last),
            ),
            !!scan && h('details', { class: 'ul-before' }, h('summary', {}, 'Through the Lens'), h('p', {}, curl(scan.text))),
          ],
        };
      });
      const told = Object.keys(game.save.flags).filter((f) => f.startsWith('heard:') && heard[f.slice(6)]).map((f) => f.slice(6));
      const talk: Entry[] = told.length
        ? [
            {
              id: 'heard',
              name: 'Things people have said',
              note: `${told.length} so far`,
              tone: 'web',
              page: () => [
                h('article', { class: 'ul-slip is-in is-page is-writing' }, h('h3', { class: 'ul-slip-title' }, 'Things people have said'), ...told.reverse().map((id) => h('p', { class: 'ul-slip-text' }, curl(heard[id])))),
              ],
            },
          ]
        : [];
      return { none: 'Nobody yet. Somebody will be along.', groups: [['', [...list.sort((a, b) => a.name.localeCompare(b.name)), ...talk]]] };
    },
    pages() {
      const have = growth(game).pages;
      const groups = stories.filter((s) => s.ids.some((id) => have.includes(id)))
        .sort((a, b) => Math.max(...b.ids.map((id) => have.indexOf(id))) - Math.max(...a.ids.map((id) => have.indexOf(id))))
        .map(({ title, ids }): Group => [title, ids.map((id, i): Entry => {
          if (!have.includes(id)) return { id, name: (i + 1) + '. Missing', missing: true, page: () => [] };
          return {
            id, name: (i + 1) + '. ' + pages[id].title, tone: 'page',
            page: () => [writing(id, `${title} · ${i + 1} of ${ids.length}`, game)],
          };
        })]);
      return {
        none: 'No pages yet. Look for papers people left behind.',
        groups,
      };
    },
    findings() {
      return {
        none: 'Nothing worked out yet. When two things turn out to be about each other, it will say so here.',
        groups: [['', found(game).reverse().map((id) => ({ id, name: findings[id].title, tone: 'finding', page: () => [slip({ title: findings[id].title, sort: 'finding', tone: 'lore', text: findings[id].text }, null)] }))]],
      };
    },
  };
  const keyOf: Partial<Record<Shelf, string>> = { pages: 'page:', findings: 'finding:' };
  const fresh = (id: string) => !!keyOf[on] && !read[keyOf[on]! + id];

  /* ---------- turning them ---------- */
  function mark() {
    const n = growth(game).pages.filter((id) => pages[id] && !read['page:' + id]).length;
    const total = unread(game);
    tabs.mark('pages', n);
    tabs.mark('findings', total - n);
    showUnread(total);
  }
  function open(id: Shelf) {
    if (id !== on) game.sound.play('ui-tab');
    on = last.on = id;
    book.dataset.shelf = id;
    book.classList.remove('is-open');
    tabs.set(id);
    const { groups, none } = shelves[id]();
    entries = groups.flatMap(([, list]) => list.filter((e) => !e.missing));
    book.classList.toggle('is-bare', !entries.length);
    index.replaceChildren(
      ...(entries.length ? [] : [note(none)]),
      ...groups.flatMap(([name, list]) =>
        list.length
          ? [
              ...(name ? [h('h3', { class: 'ul-log-sort' }, h('span', {}, name), h('span', { class: 'ul-log-count' },
                id === 'pages' ? list.filter((e) => !e.missing).length + ' / ' + list.length : String(list.length)))] : []),
              ...list.map((e) => e.missing ? h('p', { class: 'ul-log-missing' }, e.name) :
                h(
                  'button',
                  {
                    type: 'button',
                    class: 'ul-log-line' + (e.dim ? ' is-dim' : '') + (!e.dim && fresh(e.id) ? ' is-new' : ''),
                    'data-id': e.id,
                    'data-tone': e.tone,
                    onclick: () => pick(e.id, true),
                    onpointerenter: () => id === 'animals' && hoop.show(e.id),
                    onfocus: () => id === 'animals' && hoop.show(e.id),
                  },
                  h('span', { class: 'ul-log-name' }, e.name, e.note && h('small', {}, e.note)),
                  id === 'people' && waiting.has(e.id) && bell(),
                  !e.dim && fresh(e.id) && h('span', { class: 'ul-log-new' }, 'new'),
                ),
              ),
            ]
          : [],
      ),
    );
    index.scrollTop = 0;
    leaf.replaceChildren();
    const at = entries.find((e) => e.id === last.at[id]) ?? entries.find((e) => fresh(e.id)) ?? entries[0];
    if (at) turn(at.id);
    mark();
  }
  function turn(id: string) {
    const e = entries.find((q) => q.id === id)!;
    last.at[on] = id;
    leaf.replaceChildren(...e.page().filter((n): n is Node => !!n));
    leaf.scrollTop = 0;
    if (id === 'web') hoop.fit();
    for (const l of index.querySelectorAll<HTMLElement>('.ul-log-line')) l.setAttribute('aria-current', String(l.dataset.id === id));
  }
  function pick(id: string, go = false) {
    if (!entries.some((e) => e.id === id)) return;
    game.sound.play(on === 'pages' ? 'ui-page' : 'ui-move');
    turn(id);
    if (keyOf[on]) read[keyOf[on]! + id] = 1;
    const line = index.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
    line.classList.remove('is-new');
    line.querySelector('.ul-log-new')?.remove();
    mark();
    if (go) book.classList.add('is-open');
    // On a phone the page takes the index's place, and the focus goes with it.
    if (back.offsetParent) back.focus();
    else {
      line.focus({ preventScroll: true });
      line.scrollIntoView({ block: 'nearest' });
    }
  }
  function close() {
    book.classList.remove('is-open');
    index.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
  }

  if (!last.on && unread(game)) {
    on = growth(game).pages.some((id) => pages[id] && !read['page:' + id]) ? 'pages' : 'findings';
  }
  open(on);
  const watch = new ResizeObserver(() => hoop.fit());
  watch.observe(leaf);
  return [
    'Logbook',
    [book],
    {
      nav(n) {
        if (tabs.nav(n)) return true;
        // A long page puts its controls much further away than the neighbouring tabs.
        if (n === 'right' && index.contains(document.activeElement)) {
          const control = leaf.querySelector<HTMLElement>('summary, button:not(:disabled)');
          if (control?.offsetParent) {
            control.focus();
            return true;
          }
        }
        if (n === 'left' && on === 'people' && leaf.contains(document.activeElement)) {
          index.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
          return true;
        }
        if (on !== 'pages' || !leaf.contains(document.activeElement) || (n !== 'left' && n !== 'right')) return false;
        const control = leaf.querySelector<HTMLButtonElement>(`.ul-ink-turn button:${n === 'left' ? 'first' : 'last'}-child`);
        if (!control || control.disabled) return false;
        control.click();
        return true;
      },
      key: tabs.key,
      back() {
        if (!back.offsetParent) return false;
        close();
        return true;
      },
      close: () => watch.disconnect(),
    },
  ];
}
