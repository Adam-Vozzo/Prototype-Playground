/** Puts the interface together: who has the controls, what's on the glass, and every panel over the game. */
import * as T from 'three';
import { h } from '../../../lib/dom';
import type { Action } from '../game/input';
import type { Entity, Game, Ui } from '../game/types';
import type { Loom } from '../game/game';
import { begun } from '../game/save';
import { pages } from '../story/pages';
import { hookRide } from '../fate/back';
import { absent, corners, now, type Corner } from '../story/now';
import { unpack } from './basket';
import { makeBench } from './bench';
import { bell, makeBells } from './bells';
import { makeCards } from './cards';
import { makeOpenings } from './openings';
import { choose } from './choose';
import { fontCss } from './fonts';
import { makeFrost } from './frost';
import { makeGlass } from './glass';
import { makeHints } from './hints';
import { makeHud } from './hud';
import { atlasOf, hereOf, knownOf, makeKnown } from './known';
import { purpose } from './purpose';
import { makeLens } from './lens';
import { makeMap } from './map/map';
import { makeMenu, type Page } from './menu';
import { makePress } from './plate';
import { cap, nameOf, padHeld, padNav, steer, stops, tapDrops, type Desk, type Layer, type Nav } from './parts';
import { ink, surfaces } from './pix';
import { rehearse } from './rehearse';
import { makeRinging } from './ringing';
import { makeSeam } from './seam';
import { tidy } from './saves';
import { applyPrefs } from './settings';
import { makeStart, makeWait } from './start';
import { makeTalk } from './talk';
import { makeTouch } from './touch';

/** Test pages and direct links to a place skip the first screen. So does a game picked on it. */
function straightIn() {
  const q = new URLSearchParams(location.hash.split('?')[1] ?? location.search);
  return !q.has('title') && (q.has('debug') || q.has('area') || q.has('room') || q.has('play'));
}

export function makeUi(root: HTMLElement, game: Game): Ui {
  const { input } = game,
    loom = game as Loom,
    straight = straightIn();
  // A different save remounts with ?play. Remember the choice before tidy removes it.
  let returning = begun(game.save) && (!straight || /[?&]play=/.test(location.hash));
  tidy();
  root.append(h('style', {}, fontCss));
  for (const [k, v] of Object.entries(surfaces())) root.style.setProperty(k, v);

  /* ---------- the sheets, back to front ---------- */
  const glass = makeGlass(),
    bells = makeBells(loom),
    hud = makeHud();
  const lensBox = h('div', { class: 'ul-lens-box' }),
    prompt = h('button', { type: 'button', class: 'ul-prompt', tabindex: '-1' }),
    lockName = h('p', { class: 'ul-lockname', 'aria-hidden': 'true' }),
    carry = h('p', { class: 'ul-carry', role: 'status' }),
    notes = h('div', { class: 'ul-notes' }),
    toasts = h('div', { class: 'ul-toasts', role: 'status' }),
    grab = h('p', { class: 'ul-grab' }, 'Click to look round with the mouse. Esc gives it back.'),
    card = h('div', { class: 'ul-title', role: 'status' }),
    panels = h('div', { class: 'ul-panels' }),
    curtain = h('div', { class: 'ul-fade' });
  root.append(glass.canvas, lensBox, hud.el, prompt, lockName, carry, card);
  const touch = makeTouch(
    root,
    game,
    () => !layers.length && menu.show(),
    () => bench.show(),
    () => !layers.length && map.show(),
  );
  const bench = makeBench(root, game, (open) => {
    root.classList.toggle('has-bench', open);
    if (open) letMouseGo();
    else if (input.device === 'keys' && !layers.length) input.grab();
  });
  root.append(notes, panels, curtain);
  notes.append(toasts);
  const hints = makeHints(notes, game);
  const cards = makeCards(notes, game),
    openings = makeOpenings(notes, game),
    seam = makeSeam(root, game),
    frost = makeFrost(lensBox),
    whisper = h('p', { class: 'ul-place', role: 'status' });
  root.append(whisper);
  // A page goes straight into the book, and says so.
  const giveTo: Record<string, string> = {
    tide: 'Take Annie’s note to Murrey.',
    stopped: 'Read Mrs Ott’s letter to the Provost.',
    lowroad: 'Tell the Treadler a flower survived.',
    misfile: 'Ask the Reader about the boy on the ice.',
  };
  const offPage = game.bus.on('item', ({ kind, what }) => {
    const page = kind === 'page' && pages[what];
    if (page) cards.got({
      kind: 'page', name: page.title,
      line: giveTo[what] || page.by || 'Somebody wrote this down.',
      how: giveTo[what] ? 'Logbook · Pages' : 'Read it in the logbook, under Pages.',
    });
  });
  const ringing = makeRinging(root, game);
  notes.append(grab);
  const wait = makeWait(root);

  /* ---------- who has the controls ---------- */
  const layers: Layer[] = [];
  const back: (Element | null)[] = [];
  /** Those that are fading, and the clock that takes each away. */
  const leaving = new Map<Layer, number>();
  /** Keys pressed while a panel was open. The game hears nothing until they're let go, so the press that closes a menu doesn't also jump. */
  const stale = new Set<string>();
  let freeing = false,
    ateMenu = false,
    fading = 0;
  function letMouseGo() {
    freeing = true;
    input.release();
  }
  const desk: Desk = {
    open(layer) {
      layers.at(-1)?.el.setAttribute('inert', '');
      if (!layers.length) letMouseGo();
      // Closed a moment ago and wanted again before it had faded: it is let back in, or it would stay unseen and deaf with the hero held still.
      layer.el.removeAttribute('inert');
      (layer.el.closest('.ul-veil') ?? layer.el).classList.remove('is-out');
      const going = leaving.get(layer);
      if (going) clearTimeout(going);
      leaving.delete(layer);
      layers.push(layer);
      if (layer.pause) game.hitstop(0.05);
      back.push(document.activeElement);
      input.blocked = true;
      root.classList.add('is-busy');
      touch.letGo();
      layer.first?.()?.focus({ preventScroll: true });
    },
    close(layer) {
      const i = layers.indexOf(layer);
      if (i < 0) return;
      layers.splice(i, 1);
      const to = back.splice(i, 1)[0];
      // choose() wraps its panel; the wrapper goes too, once it has faded
      const el = layer.el.closest('.ul-veil') ?? layer.el;
      el.classList.add('is-out');
      layer.el.setAttribute('inert', '');
      leaving.set(layer, window.setTimeout(() => {
        leaving.delete(layer);
        el.remove();
        el.classList.remove('is-out');
        layer.el.removeAttribute('inert');
      }, 200));
      const under = layers.at(-1);
      if (under) {
        under.el.removeAttribute('inert');
        if (to instanceof HTMLElement && under.el.contains(to)) to.focus({ preventScroll: true });
        else under.first?.()?.focus({ preventScroll: true });
        return;
      }
      root.classList.remove('is-busy');
      ateMenu = true;
      loom.renderer.domElement.focus({ preventScroll: true });
      input.wanted = !bench.open;
      // One page of a menu closes as the next one opens: wait and see, or the mouse is snatched and given back at every step.
      setTimeout(() => !game.signal.aborted && !layers.length && !bench.open && input.device === 'keys' && input.grab(), 90);
    },
  };

  const move = (n: Nav) => {
    const top = layers.at(-1);
    if (!top) return;
    if (top.nav?.(n)) return;
    const on = document.activeElement as HTMLElement | null;
    if (n === 'back') top.back();
    else if (n === 'ok') {
      if (on && top.el.contains(on)) on.click();
      else steer(top.el, 'down');
    } else if (n === 'prev' || n === 'next') return;
    else {
      // a slider keeps left and right for itself
      if (on instanceof HTMLInputElement && on.type === 'range' && (n === 'left' || n === 'right')) {
        on.value = String(+on.value + (n === 'left' ? -1 : 1) * Math.max(+on.step, (+on.max - +on.min) / 20));
        on.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      steer(top.el, n);
      game.sound.play('ui-move', null, { gain: 0.6 });
    }
  };
  addEventListener(
    'keydown',
    (e) => {
      const top = layers.at(-1);
      if (!top) return;
      stale.add(e.code);
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (top.key?.(e)) {
        e.preventDefault();
        return;
      }
      if (e.code === 'Escape' || (e.code === 'KeyP' && !!top.pause)) {
        e.preventDefault();
        if (!e.repeat) top.back();
        return;
      }
      const n = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' } as Record<string, Nav>)[e.code];
      const on = e.target as HTMLElement;
      const native = on instanceof HTMLInputElement && (on.type === 'range' ? n === 'left' || n === 'right' : on.type === 'radio');
      if (n && !native) {
        e.preventDefault();
        move(n);
      } else if (e.code === 'Tab') {
        // keep Tab inside the panel that's open
        const all = stops(top.el).filter((q) => q.tabIndex >= 0 && !(q instanceof HTMLInputElement && q.type === 'radio' && !q.checked));
        if (!all.length) return;
        const first = all[0],
          last = all[all.length - 1];
        if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
    },
    { signal: game.signal, capture: true },
  );
  addEventListener('keyup', (e) => stale.delete(e.code), { signal: game.signal });
  addEventListener('blur', () => stale.clear(), { signal: game.signal });
  // The browser's own Esc takes the mouse back without telling us which key it was: treat it as opening the menu.
  document.addEventListener(
    'pointerlockchange',
    () => {
      if (document.pointerLockElement) return void (freeing = false);
      const ours = freeing;
      freeing = false;
      if (!ours && !layers.length && !bench.open && !fading && game.area) menu.show();
    },
    { signal: game.signal },
  );
  addEventListener('pointerdown', (e) => e.pointerType === 'touch' && (input.device = 'touch'), { signal: game.signal, capture: true });
  if (matchMedia('(pointer: coarse) and (hover: none)').matches) input.device = 'touch';

  let mapPx = 2;
  const known = makeKnown(game),
    press = makePress(game),
    map = makeMap(panels, game, desk, known, () => mapPx);
  const menu = makeMenu(panels, game, desk, (region) => map.show({ region }), fit),
    talk = makeTalk(panels, game, desk),
    lens = makeLens(glass, lensBox),
    pad = padNav();
  const start = makeStart(panels, game, desk, () => ui.title(game.area.title, game.area.subtitle), () => menu.show('settings', true));

  /* ---------- size ---------- */
  function fit() {
    const w = root.clientWidth || 2,
      t = root.clientHeight || 2,
      dpr = devicePixelRatio || 1;
    // Beyond a wide desktop, grow the page, its lettering and the instruments together.
    // A short ultrawide still has to fit the page vertically.
    const wide = Math.max(1, Math.min(w, t * 16 / 9) / 2200);
    root.style.setProperty('--wide', String(wide));
    // Whole screen pixels per texel, so nothing painted by hand ever smears.
    const want = Math.max(1, Math.min(3 * wide, w / 600, t / 340));
    const px = Math.max(1, Math.round(want * dpr)) / dpr;
    root.style.setProperty('--px', px + 'px');
    // type grows with a big screen, more slowly than the screen does, and with what was asked for
    const type = Math.max(1, Math.min(w / 1600, t / 900) / wide) ** 0.7;
    root.style.setProperty('--t', (type * wide * (game.save?.settings.text ?? 1)).toFixed(3));
    // a phone's map is drawn a little coarser than its instruments, or the thread is too fine to see
    mapPx = Math.max(px, Math.round(1.5 * dpr) / dpr);
    glass.size(w, t, px);
    hud.scale(px);
    seam.scale(px);
    talk.size(Math.min(px, w < 560 || t < 480 ? Math.max(1, Math.round(1.2 * dpr) / dpr) : px));
  }
  const watch = new ResizeObserver(fit);
  watch.observe(root);
  fit();

  /* ---------- the map ---------- */
  const CORNER = { w: 66, h: 50 };
  /** The small view is for a screen with room to spare; on a phone it has to be asked for. */
  const cornerOn = () => (game.save.settings.corner ?? input.device !== 'touch') && !bench.open && !loom.director?.on && game.area?.id !== 'sampler' && game.area?.id !== 'dream';
  let calm = 1.5;
  /** The map is laid out while nothing much is happening, so that opening it is instant. */
  function idle(dt: number) {
    if (calm > 0 && (calm -= dt) <= 0) map.prepare(), lens.prepare();
  }

  /* ---------- words that come and go ---------- */
  /** Places named since the page was opened: coming back to one, its card is small. */
  const titled = new Set<string>();
  /** The room whose name is still to be said, and seconds until nobody wants to know. */
  let named = '',
    nameFor = 0,
    /** Seconds the prompt on a thing, the line about full hands, and the one about the mouse have been up. */
    hangs = 0,
    holds = 0,
    asks = 0;
  let placeLeft = 0,
    cardLeft = 0,
    /** Where the title card ends, px from the top: prompts stay below it while it's up. */
    cardFoot = 0,
    first = true;
  /** Small news, one line at a time. The rest wait their turn. */
  interface News {
    text: string;
    kind: string;
    /** Seconds waiting, then seconds up. */
    age: number;
    el?: HTMLElement;
    friends?: number;
    wray?: boolean;
  }
  let news: News | null = null;
  const waiting: News[] = [];
  // A stitch for each friend. Read the same seven outcomes as the hook,
  // so loading a save never replays old thanks or needs new save flags.
  const friends: Record<Corner, string> = {
    farthing: 'Farthing', sixth: 'Teasel Wray', pim: 'Pim', murrey: 'Master Murrey',
    reader: 'The Reader', provost: 'The Provost', treadler: 'The Treadler',
  };
  let away = absent(now(game)), clearFor = 0;
  function checkFriends() {
    if (!away.length) return;
    const left = absent(now(game));
    if (left.length === away.length) return;
    for (const who of away) if (!left.includes(who)) {
      const text = who === 'sixth'
        ? 'Wray: All six home! I counted them twice, and then I counted them by feet.'
        : friends[who] + ' will help.';
      waiting.push({ kind: 'friend', text, wray: who === 'sixth', friends: corners.length - left.length, age: 0 });
    }
    if (!left.length && hookRide(now(game))) {
      game.sound.play('bell-high', game.player.pos);
      waiting.push({ kind: 'friend', text: 'The Thread: Ring any shuttle bell. All seven will pull you up to the last hook.', friends: corners.length, age: 0 });
    }
    away = left;
  }
  function tellNews(dt: number, clear: boolean) {
    // A rescue can cut straight from talk to a scene. Keep the stitch for the first clear view.
    clearFor = clear ? clearFor + dt : 0;
    if (news?.friends && news.el) {
      news.el.hidden = !clear;
      if (!clear) return;
    }
    // a passing remark is only worth hearing about now
    for (let i = waiting.length; i--; ) if ((waiting[i].age += dt) > 4 && waiting[i].kind === 'plain') waiting.splice(i, 1);
    if (news) {
      news.age += dt;
      const read = Math.min(6, news.text.length * 0.045);
      // up as long as it's comfortable to read, or just long enough if something else is waiting
      if (news.age < (waiting.length ? 0.9 + read * 0.7 : 2.2 + read)) return;
      drop(news.el!);
      news = null;
    }
    if (waiting[0]?.friends && clearFor < 0.6) return;
    const next = waiting.shift();
    if (!next) return;
    news = next;
    news.age = 0;
    if (next.wray) game.sound.play('talk-wray', game.player.pos);
    news.el = h('p', { class: `ul-toast is-${next.kind}` }, next.text);
    if (next.friends) {
      const count = next.friends;
      news.el.append(h('span', { class: 'ul-friends', role: 'img', 'aria-label': `${count} of ${corners.length} friends` },
        ...corners.map((_, i) => h('i', { class: i < count ? 'is-sewn' : '' }))));
    }
    toasts.replaceChildren(news.el);
    void news.el.offsetWidth;
    news.el.classList.add('is-in');
  }
  wait.show(true);
  const rehearsed = rehearse(root);
  loom.onProgress = (text, done) => wait.say(text, done);
  /** When something was last pressed, for `calm`. */
  let pressed = 0;
  for (const press of ['pointerdown', 'keydown'] as const) addEventListener(press, () => (pressed = performance.now()), { capture: true, signal: game.signal });

  /* ---------- the prompt that hangs on things ---------- */
  let asked = '',
    using: Entity | null = null,
    carried = '',
    clock = 0,
    drawn = 0,
    unheld = 0,
    lockT = 0,
    lockWas: Entity | null = null,
    near = false,
    look = 0;
  prompt.addEventListener('click', () => touch.tap('use'));
  const at = new T.Vector3();

  function hang(show: boolean) {
    const e = show ? using : null,
      // What pressing would do now, and not what it would do if one had what it takes.
      does = e?.interact?.ready?.() !== false ? e?.interact?.label : undefined,
      label = does ?? (e ? (e.carry ? 'Pick up' : 'Use') : '');
    const news = e && bells.waiting.has(e);
    const key = e ? `${e.id}|${label}|${input.device}|${news}` : '';
    if (key !== asked) {
      asked = key;
      prompt.classList.toggle('is-in', !!key);
      if (news) prompt.setAttribute('aria-label', `${label}, something new to say`);
      else prompt.removeAttribute('aria-label');
      if (key) prompt.replaceChildren(cap('use', input), h('span', {}, label), ...(news ? [bell()] : []));
    }
    if (!e) return;
    const s = glass.project(at.copy(e.pos).setY(e.pos.y + e.height + 0.12), game.camera);
    const w = root.clientWidth,
      t = root.clientHeight,
      half = prompt.offsetWidth / 2 + 10;
    const x = Math.max(half, Math.min(w - half, s.depth > 0 ? s.x * glass.px : w / 2)),
      top = cardLeft > -0.5 ? Math.max(t * 0.16, cardFoot + prompt.offsetHeight + 6) : t * 0.16,
      y = Math.max(top, Math.min(t * 0.72, s.depth > 0 ? s.y * glass.px : t * 0.6));
    prompt.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
  }

  const ui: Ui & { map(): ReturnType<typeof map.state>; open(page?: Page): void } = {
    get busy() {
      return layers.length > 0 || fading > 0;
    },
    standing: !straight,
    get calm() {
      return !!root.querySelector('.ul-fade.is-in') || (start.open && performance.now() - pressed > 600);
    },
    get talking() {
      return talk.talking;
    },
    get act() {
      return talk.act;
    },
    toast(text, kind = 'plain') {
      // the same thing twice just stays up longer
      if (news?.text === text) news.age = 0;
      else if (!waiting.some((n) => n.text === text)) waiting.push({ text, kind, age: 0 });
    },
    /** The name of a room, for a moment. Nothing at all while something bigger is being said. */
    place(name) {
      placeLeft = nameFor = 0;
      whisper.classList.remove('is-in');
      if (first || cardLeft > 0 || seam.on || game.area?.title === name) return;
      // It waits its turn, and by then one may be elsewhere.
      named = name;
      nameFor = 5;
    },
    got: (item) => cards.got(item),
    stitch: (id) => cards.stitch(id),
    title(title, subtitle) {
      if (first) {
        // the first place is ready
        first = false;
        wait.show(false);
        rehearsed();
        if (!straight) return start.show();
      }
      const room = returning && hereOf(game);
      returning = false;
      const reminder = room && purpose(game);
      if (room && reminder) {
        title = atlasOf(game).rooms.get(room)?.plan.name ?? title;
        subtitle = reminder;
      }
      card.replaceChildren(h('span', { class: 'ul-title-thread', 'aria-hidden': 'true' }), h('span', { class: 'ul-title-name' }, title), h('span', { class: 'ul-title-sub' }, subtitle));
      // the first sight of somewhere is worth more room than the tenth; a sentence, on waking, is read rather than looked at
      card.classList.toggle('is-said', title.length > 28);
      card.classList.toggle('is-returning', !!reminder);
      card.classList.toggle('is-known', titled.has(title) || !!knownOf(game).titled?.[title]);
      titled.add(title);
      if (title.length <= 28) (knownOf(game).titled ??= {})[title] = 1;
      whisper.classList.remove('is-in');
      card.classList.remove('is-in');
      void card.offsetWidth;
      card.classList.add('is-in');
      cardLeft = reminder ? 6 : title.length > 28 ? 5 : 3.6;
      cardFoot = (card.lastElementChild as HTMLElement).getBoundingClientRect().bottom - root.getBoundingClientRect().top;
    },
    talk: (e, lines) => talk.talk(e, lines),
    choose: (title, options, note) => choose(panels, game, desk, title, options, note),
    async fade(mid, seconds = 0.4) {
      const ms = seconds * 1000;
      fading++;
      input.blocked = true;
      curtain.style.transitionDuration = ms + 'ms';
      curtain.classList.add('is-in');
      await new Promise((r) => setTimeout(r, ms));
      const slow = setTimeout(() => wait.show(true), 180);
      try {
        await mid();
      } finally {
        clearTimeout(slow);
        wait.show(false);
        curtain.classList.remove('is-in');
        fading--;
      }
      await new Promise((r) => setTimeout(r, ms * 0.6));
    },
    hint: (id, text, action) => hints.show(id, text, action),
    bench: () => bench.show(),
    view(camera, dt) {
      start.view(camera);
      openings.view(camera);
      bells.view(dt, using, ui.busy || !!loom.director?.on || game.player.lens || !!game.player.seizedBy);
    },

    update(dt) {
      if (!clock) applyPrefs(game);
      clock += dt;
      const p = game.player,
        top = layers.at(-1),
        busy = ui.busy;
      const n = top ? pad(dt) : null;
      if (n) {
        input.device = 'pad';
        move(n);
      }
      // give the controls back only when whatever closed the panel has been let go
      if (!busy && input.blocked && !stale.size && !padHeld()) input.blocked = false;
      if (busy) input.blocked = true;
      if (!input.held('menu')) ateMenu = false;
      if (input.pressed('menu') && !ateMenu) {
        if (!layers.length) {
          if (bench.open) bench.close(true);
          else if (!fading) menu.show();
        } else if (top?.pause && input.device === 'pad') top.menu ? top.menu() : top.back();
      }
      if (input.pressed('bench') && !busy) bench.show();
      if (input.pressed('map') && !busy) {
        // the testing floor is on no map, and what it has instead is a workbench. Nor is a dream.
        const { id } = game.area;
        if (id === 'sampler') bench.open ? bench.close(true) : bench.show();
        else if (id !== 'dream') map.show();
      }
      known.look(dt);
      bells.update(dt, busy || !!loom.director?.on);
      map.update(dt);
      if (menu.open && input.device === 'pad') menu.scroll(dt);
      idle(dt);
      if (top?.pause) game.hitstop(0.03);
      if (root.dataset.device !== input.device) {
        root.dataset.device = input.device;
        for (const key of root.querySelectorAll<HTMLElement>('.ul-cap[data-action]')) {
          key.replaceWith(cap(key.dataset.action as Action, input));
        }
      }

      start.update(dt);
      talk.update(dt, top?.el !== undefined && !!talk.talking && !top.el.classList.contains('ul-talk'));
      if ((look -= dt) < 0) {
        look = 0.3;
        if (!busy && !loom.director?.on) checkFriends();
        near = game.things.all.some((e) => e.lockable && !e.gone && e !== p && e.pos.distanceToSquared(p.pos) < 196);
      }
      touch.update(busy, near);
      bench.update(dt);
      const quiet = busy || p.move === 'dead';
      root.classList.toggle('is-quiet', quiet);
      hud.update(dt, game);
      lens.update(dt, game, !busy);
      // One thing at a time. What is under one's hand goes before what might be learnt, for as long as it takes to read; then the lesson has its turn.
      hangs = asked ? hangs + dt : 0;
      holds = carried ? holds + dt : 0;
      const spoken = !!news || (hangs > 0 && hangs < 5) || (holds > 0 && holds < 7);
      hints.update(dt, quiet, cardLeft > 0.6 || lens.up || cards.up || openings.up || spoken || placeLeft > 0 || (asks > 0 && asks < 5) || (nameFor > 0 && hints.read));
      if (placeLeft > 0 && spoken) {
        // Hardly begun, it is said again afterwards.
        if (placeLeft > 1.4) nameFor = 5;
        placeLeft = 0;
        whisper.classList.remove('is-in');
      }
      if (nameFor > 0 && !quiet && (nameFor -= dt) > 0 && !spoken && !hints.up && cardLeft <= 0) {
        nameFor = 0;
        whisper.textContent = named;
        whisper.classList.add('is-in');
        placeLeft = 2.6;
      }
      ringing.update(dt);
      seam.update(dt, busy);
      frost.update(p.cold ?? 0);
      cards.update(dt, busy || !!loom.director?.on);
      openings.update(dt, quiet || !!loom.director?.on || cards.up || cardLeft > 0 || seam.on || hints.fighting);
      root.classList.toggle('has-seam', seam.on);
      if (placeLeft > 0 && (placeLeft -= dt) <= 0) whisper.classList.remove('is-in');

      using = p.using && p.using !== p.carrying ? p.using : null;
      const what = p.carrying ? (p.carrying.scan?.().title ?? nameOf(p.carrying.kind)) : '';
      // What a tap of Use does with full hands: whatever is near, else the held thing's own use if it's ready, else put it down.
      const drops = tapDrops(p),
        own = p.carrying && !using && !drops ? p.carrying.interact!.label : '';
      const key = what && `${what}|${input.device}|${drops}|${own}`;
      if (key !== carried) {
        carried = key;
        carry.classList.toggle('is-in', !!what);
        if (what) {
          const how = (a: Action, text: string, hold = false) =>
            h('span', { class: 'ul-carry-how' + (hold ? ' is-hold' : '') }, hold && 'hold', cap(a, input), text);
          carry.replaceChildren(
            h('span', {}, what),
            how('strike', 'throw'),
            ...(own ? [how('use', own.replace(/^./, (c) => c.toLowerCase()))] : []),
            drops ? how('use', 'put down') : how('use', 'to put down', true),
          );
        }
      }
      if (p.lock !== lockWas) {
        lockWas = p.lock;
        lockT = 0;
        const c = p.lock?.scan?.();
        lockName.textContent = c && game.save.log[c.id] ? c.title : '';
      }
      lockT = Math.min(1, lockT + dt * 6);

      tellNews(dt, !quiet && !loom.director?.on && !cards.up && !openings.up);
      cardLeft -= dt;
      if (cardLeft <= 0) card.classList.remove('is-in');
      unheld = input.device === 'keys' && !input.locked && !input.loose && !busy && !bench.open ? unheld + dt : 0;
      // It stays until they have it: without the mouse there is no looking round.
      const ask = unheld > (input.refused ? 0.2 : 1.5) && !hints.up && !asked && !carried && !news && placeLeft <= 0;
      asks = unheld ? asks + (ask ? dt : 0) : 0;
      grab.classList.toggle('is-in', ask);
    },

    draw: (renderer) => map.draw(renderer),
    warm(renderer) {
      map.prepare();
      lens.prepare();
      press.warm(renderer.domElement);
      unpack();
      talk.warm(renderer);
    },
    /** A map board has been read: its whole region, in outline, shown as it is copied down. */
    board: (region: string) => map.show({ board: region }),
    /** For tools/underloom/ui-check.mjs. */
    map: () => map.state(),
    open: (page) => menu.show(page),

    overlay(renderer) {
      const p = game.player,
        cam = game.camera;
      glass.begin();
      const clear = !ui.busy;
      if (clear && game.area) press.take(loom.renderer.domElement, Math.min(0.1, clock - drawn));
      drawn = clock;
      if (clear) {
        lens.draw(game);
        if (!p.lens) {
          if (p.lock && !p.lock.gone) {
            const s = glass.focus(p.lock, cam);
            if (s.seen) {
              const rw = Math.max(7, p.lock.radius * 1.25 * s.size),
                rh = Math.max(8, p.lock.height * 0.56 * s.size);
              glass.corners(s.x, s.y, rw, rh, ink.bone, lockT * (2 - lockT));
              lockName.style.transform = `translate(${Math.round(s.x * glass.px)}px, ${Math.round((s.y + rh + 5) * glass.px)}px) translate(-50%, 0)`;
            }
            lockName.classList.toggle('is-in', s.seen && !!lockName.textContent);
          }
          if (p.reach && !p.line) {
            const s = glass.project(p.reach.at, cam);
            if (s.seen) glass.eyelet(s.x, s.y, 4 + Math.sin(clock * 5) * 0.5, clock * 1.4);
          }
          if (p.aiming) {
            const s = glass.project(p.aim, cam);
            glass.reticle(s.seen ? s.x : glass.w / 2, s.seen ? s.y : glass.h / 2, { aiming: true, sticks: !!p.sticks, pins: p.pins > 0 });
          }
        }
      }
      if (clear && !p.lens && cornerOn()) {
        const e = Math.round(14 / glass.px),
          x = glass.w - CORNER.w - e;
        map.corner(renderer, { x, y: root.clientHeight / glass.px - e - CORNER.h, ...CORNER }, glass.pen(), glass.px, x, e);
      }
      if (!clear || p.lens || !p.lock) lockName.classList.remove('is-in');
      glass.end();
      hang(clear && !p.lens && !p.seizedBy);
      talk.portrait(renderer);
      bench.frame(renderer);
    },

    dispose() {
      watch.disconnect();
      input.release();
      known.dispose();
      bells.dispose();
      press.dispose();
      map.dispose();
      hints.dispose();
      offPage();
      rehearsed();
      ringing.dispose();
      seam.dispose();
      frost.dispose();
      whisper.remove();
      talk.dispose();
      bench.dispose();
      touch.dispose();
      loom.onProgress = null;
      for (const el of [glass.canvas, lensBox, hud.el, prompt, lockName, carry, card, notes, panels, curtain, wait.el]) el.remove();
    },
  };
  function drop(el: HTMLElement) {
    el.classList.remove('is-in');
    setTimeout(() => el.remove(), 260);
  }
  return ui;
}
