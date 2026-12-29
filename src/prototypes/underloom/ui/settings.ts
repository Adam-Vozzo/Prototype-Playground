/** Settings: keys and buttons, sound, camera, screen, and help. What is changed holds at once, for every saved game. */
import { RotateCcw } from 'lucide';
import { h } from '../../../lib/dom';
import type { Loom } from '../game/game';
import { actions, keyName, keys, pad, padName, type Action, type Stay } from '../game/input';
import { thePad } from '../game/pads';
import type { Game } from '../game/types';
import { choice, slider, toggle } from './fields';
import { AUTO, FULL, LIGHT } from '../look/picture';
import { button } from './parts';
import { ringsShown } from './prefs';
import { makeTabs, type PageKeys } from './shelf';
import { keepStill } from './still';

type Shelf = 'controls' | 'sound' | 'camera' | 'screen' | 'help';
const note = (text: string) => h('p', { class: 'ul-note' }, text);
const per = (v: number) => Math.round(v * 100) + '%';

const does: [Action, string, string?][] = [
  ['jump', 'Jump', 'Hold to go higher, and to glide'],
  ['dash', 'Dash', 'Hold to run'],
  ['strike', 'Strike', 'In the air, looking down: plunge'],
  ['aim', 'Pin', 'Hold to aim, let go to throw'],
  ['line', 'Line', 'Tap to be pulled, hold to swing'],
  ['use', 'Use', 'Talk, take, eat, ring, sleep. Hold to call pins back'],
  ['lens', 'Lens', 'Hold it up and keep one thing in the middle'],
  ['mend', 'Mend', 'Stand still and keep it held'],
  ['crouch', 'Crouch', 'Quiet. Slides, out of a run'],
  ['lock', 'Lock', 'Face one thing and circle it'],
  ['toll', 'Your bell', 'Hold for the thin note'],
  ['wick', 'Lamp', 'Light it, or put it out'],
  ['map', 'Map'],
  ['menu', 'Menu'],
];
/** On a phone there is nothing to move, so what each button does is enough. */
const thumbs: [string, string][] = [
  ['Left half', 'Put a thumb down anywhere and push to walk'],
  ['Right half', 'Slide to look round. Buttons can be slid off, too'],
  ['Jump', 'Hold to go higher; hold as you fall to glide'],
  ['Dash', 'Hold while walking to run, and let go: it stays on'],
  ['Strike', 'In the air looking down, or crouching: plunge'],
  ['Pin', 'Hold, slide to aim, let go to throw'],
  ['Line', 'Tap to be pulled to a ring, hold to swing'],
  ['Lens', 'Tap to raise it, tap again to lower it'],
  ['Mend', 'Keep it held, standing still'],
  ['Crouch', 'Tap to get down, tap again to get up'],
  ['Use', 'There when there is something to talk to, take or ring. With pins out it calls them back'],
  ['Lock', 'There when there are animals about: face one and circle it'],
];
const stays: [Stay, string][] = [
  ['crouch', 'Crouch stays on after one press'],
  ['dash', 'Running stays on until you stop'],
  ['aim', 'Aiming stays on after one press'],
  ['lens', 'The Lens stays up after one press'],
];
/** These always walk. */
const WALK = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
let last: Shelf = 'controls';

export function settings(game: Game, refit: () => void): [string, Node[], PageKeys] {
  const s = game.save.settings,
    { input } = game,
    loom = game as Loom;
  const keep = () => loom.persist();
  const leaf = h('div', { class: 'ul-set', role: 'tabpanel', id: 'ul-set-leaf' });
  const tabs = makeTabs<Shelf>(
    'Settings',
    [
      ['controls', 'Controls'],
      ['sound', 'Sound'],
      ['camera', 'Camera'],
      ['screen', 'Screen'],
      ['help', 'Help'],
    ],
    'ul-set-leaf',
    (id) => {
      if (id !== last) game.sound.play('ui-tab');
      open(id);
    },
  );

  /* ---------- waiting for a key ---------- */
  let ask: { a: Action; pad: boolean; b: HTMLButtonElement; was: Node[]; left: number; clear: boolean } | null = null,
    raf = 0,
    /** Until everything has been let go, nothing pressed means anything but the answer. */
    deaf = 0,
    eaten = false;
  const news = h('p', { class: 'ul-set-news', role: 'status' });
  function listen(a: Action, isPad: boolean, b: HTMLButtonElement) {
    forget();
    ask = { a, pad: isPad, b, was: [...b.childNodes], left: 6, clear: false };
    b.classList.add('is-asking');
    b.replaceChildren(isPad ? 'Press a button' : 'Press a key');
    news.textContent = isPad ? 'Press the button for it. Wait, and it stays as it was.' : 'Press the key for it, or click here with the mouse button. Esc leaves it as it was.';
    let t = performance.now();
    const tick = (now: number) => {
      if (!ask) return;
      const gp = thePad(),
        down = gp ? gp.buttons.findIndex((q) => q.pressed) : -1;
      if (down < 0) ask.clear = true;
      else if (ask.pad && ask.clear) return void give(down);
      ask.left -= (now - t) / 1000;
      t = now;
      if (ask.left <= 0) return forget('It stays as it was.');
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function forget(why = '') {
    if (!ask) return;
    cancelAnimationFrame(raf);
    ask.b.classList.remove('is-asking');
    ask.b.replaceChildren(...ask.was);
    ask = null;
    deaf = performance.now() + 250;
    news.textContent = why;
  }
  const nameOfAction = (a: Action) => does.find(([id]) => id === a)?.[1] ?? 'the workbench';
  /** Whoever had it takes the old one in exchange, so nothing is ever left without. */
  function give(code: string | number) {
    if (!ask) return;
    const { a, pad: isPad } = ask;
    if (!isPad && WALK.includes(code as string)) return void (news.textContent = `${keyName(code as string)} is for walking. Try another.`);
    if (a === 'menu' && !isPad && code !== 'KeyP') return forget('Esc always opens the menu, so it is left alone.');
    if (!isPad && code === 'Escape') return forget('It stays as it was.');
    const all = (isPad ? pad : keys) as Record<Action, (string | number)[]>,
      old = all[a][0];
    if (old === code) return forget('It was that already.');
    const other = actions.find((q) => q !== a && q !== 'bench' && all[q].includes(code));
    const next = structuredClone((isPad ? s.binds?.pad : s.binds?.keys) ?? {}) as Partial<Record<Action, (string | number)[]>>;
    next[a] = [code, ...all[a].slice(1).filter((c) => c !== code)];
    if (other) next[other] = all[other].map((c) => (c === code ? old : c)).filter((c) => c !== undefined);
    s.binds = { ...s.binds, [isPad ? 'pad' : 'keys']: next };
    input.bind(s.binds);
    keep();
    const say = (c: string | number) => (isPad ? padName(c as number) : keyName(c as string));
    forget(`${nameOfAction(a)} is ${say(code)}.` + (other ? ` ${nameOfAction(other)} had it, and has ${old === undefined ? 'none' : say(old)} now.` : ''));
    game.sound.play('ui-ok');
    const words = news.textContent;
    open('controls');
    news.textContent = words;
    leaf.querySelector<HTMLElement>(`[data-ask="${a}-${isPad ? 'pad' : 'key'}"]`)?.focus();
  }

  /* ---------- the shelves ---------- */
  const shelves: Record<Shelf, () => Node[]> = {
    controls() {
      const stay = h(
        'section',
        { class: 'ul-set-group' },
        h('h3', { class: 'ul-set-h' }, 'Instead of holding'),
        ...stays.map(([id, label]) =>
          toggle(label, !!s.binds?.stay?.[id], (on) => {
            s.binds = { ...s.binds, stay: { ...s.binds?.stay, [id]: on } };
            input.bind(s.binds);
            keep();
          }),
        ),
      );
      if (input.device === 'touch') return [h('dl', { class: 'ul-keys is-touch' }, ...thumbs.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])), note('With a keyboard or a pad plugged in, this page is where its buttons are moved.')];
      const one = (a: Action, isPad: boolean) => {
        const word = isPad ? pad[a].map(padName)[0] : keyName(keys[a][0]);
        const b = h(
          'button',
          {
            type: 'button',
            class: 'ul-bind',
            'data-ask': `${a}-${isPad ? 'pad' : 'key'}`,
            'aria-label': `${nameOfAction(a)}, ${isPad ? 'pad' : 'keyboard'}: ${word ?? 'none'}. Change it`,
            onclick: (e: Event) => {
              // the end of the very press that was the answer
              if (eaten || (!(e as MouseEvent).detail && performance.now() < deaf)) return;
              if (ask?.b !== b) listen(a, isPad, b);
            },
          },
          h('kbd', { class: 'ul-cap' }, word ?? 'None'),
        );
        return b;
      };
      const changed = !!(s.binds?.keys && Object.keys(s.binds.keys).length) || !!(s.binds?.pad && Object.keys(s.binds.pad).length);
      return [
        note('Walk with W A S D or the left stick. Look with the mouse or the right stick. Press any of these to change it.'),
        h(
          'div',
          { class: 'ul-binds', role: 'group', 'aria-label': 'Keys and buttons' },
          h('span', {}),
          h('span', { class: 'ul-binds-h' }, 'Key'),
          h('span', { class: 'ul-binds-h' }, 'Pad'),
          ...does.flatMap(([a, label, how]) => [h('p', { class: 'ul-binds-what' }, label, how && h('small', {}, how)), one(a, false), one(a, true)]),
        ),
        news,
        changed &&
          button(
            'Put them all back',
            () => {
              s.binds = { stay: s.binds?.stay };
              input.bind(s.binds);
              keep();
              game.sound.play('ui-ok');
              open('controls');
              news.textContent = 'All as they were to begin with.';
            },
            { icon: RotateCcw },
          ),
        stay,
      ].filter((n): n is HTMLElement => !!n);
    },
    sound() {
      const shown = toggle('Show bells as well', ringsShown(s), (on) => {
        s.shown = on;
        keep();
        reckon();
      });
      const why = note('');
      const level = (label: string, value: number, set: (v: number) => void) =>
        slider(label, value, 0, 1, 0.05, per, (v) => {
          set(v);
          keep();
          reckon();
        });
      /** Turned down past hearing, bells are drawn whether it was asked for or not. */
      function reckon() {
        const on = ringsShown(s),
          must = on && !s.shown;
        shown.setAttribute('aria-checked', String(on));
        shown.toggleAttribute('disabled', must);
        why.textContent = must ? 'On for as long as bells are this quiet, so that no warning goes missing.' : 'A mark at the side of the screen it is ringing from.';
      }
      reckon();
      return [
        level('Sound', s.sound, (v) => (s.sound = v)),
        level('Music', s.music, (v) => (s.music = v)),
        level('Bells', s.bells ?? 1, (v) => (s.bells = v)),
        note('Bells are how you are warned here: a Beadle who has heard you, or the Harness.'),
        shown,
        why,
        level('Buttons and menus', s.taps ?? 1, (v) => (s.taps = v)),
        toggle('Even out loud sounds', !!s.soft, (on) => {
          s.soft = on;
          keep();
        }),
        note('For small speakers, and for other people asleep.'),
      ];
    },
    camera: () => [
      slider('Looking speed', s.sensitivity, 0.2, 3, 0.05, (v) => v.toFixed(2) + '×', (v) => {
        s.sensitivity = input.sensitivity = v;
        keep();
      }),
      toggle('Look up by pulling down', s.invertY, (on) => {
        s.invertY = input.invertY = on;
        keep();
      }),
      choice(
        'Camera shake',
        [
          { value: 0, label: 'None' },
          { value: 0.5, label: 'Half' },
          { value: 1, label: 'Full' },
        ],
        s.shake ? (s.shakeBy ?? 1) : 0,
        (v) => {
          s.shake = v > 0;
          if (v) s.shakeBy = v;
          keep();
        },
      ),
      note('What shook it still happens. Only the picture keeps still.'),
    ],
    screen: () => [
      choice(
        'Size of the words',
        [
          { value: 1, label: 'Usual' },
          { value: 1.2, label: 'Large' },
          { value: 1.4, label: 'Largest' },
        ],
        s.text ?? 1,
        (v) => {
          s.text = v;
          refit();
          keep();
        },
      ),
      choice('Picture detail', [
        { value: AUTO, label: 'Automatic' },
        { value: FULL, label: 'Full' },
        { value: LIGHT, label: 'Light' },
      ], s.picture ?? AUTO, (v) => {
        s.picture = v;
        loom.fitPicture();
        keep();
      }),
      note('Automatic switches to Light if the picture stutters. Light draws fewer distant details at up to 480 lines.'),
      choice('Picture sharpness', [480, 720, 1080].map((n) => ({ value: n, label: n + ' lines' })), s.pixels, (v) => {
        s.pixels = v;
        loom.fitPicture();
        keep();
      }),
      note('Fewer lines run faster, and look more like something painted by hand.'),
      toggle('Small map in the corner', s.corner ?? input.device !== 'touch', (on) => {
        s.corner = on;
        keep();
      }),
      toggle('Less flashing', !!s.dim, (on) => {
        s.dim = on;
        keep();
      }),
      note('Hits are dimmed, and nothing blinks.'),
      toggle('Less movement', !!s.still, (on) => {
        s.still = on;
        keepStill(on);
        keep();
      }),
      note(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Your device asks for this already, so it is on whatever is set here.' : 'Menus, cards and the map stop sliding about.'),
    ],
    help() {
      const help = (label: string, k: 'hurt' | 'breath' | 'slow' | 'hearts', from: number, options: [number, string][]) =>
        choice(label, options.map(([value, l]) => ({ value, label: l })), s.assist?.[k] ?? from, (v) => {
          s.assist = { ...s.assist, [k]: v };
          keep();
        });
      const again = button(
        'Show the hints again',
        () => {
          for (const f of Object.keys(game.save.flags)) if (f.startsWith('hint:')) delete game.save.flags[f];
          keep();
          game.sound.play('ui-ok');
          again.querySelector('.ul-btn-text')!.textContent = 'They will come round again';
        },
        { icon: RotateCcw },
      );
      return [
        note('Use any of these, whenever you like. It is the same game, and it keeps no note of it.'),
        help('Damage taken', 'hurt', 1, [[1, 'All of it'], [0.5, 'Half'], [0.25, 'A quarter']]),
        help('Extra stitches in a big fight', 'hearts', 0, [[0, 'None'], [2, 'Two'], [4, 'Four']]),
        help('Warnings before a blow', 'slow', 1, [[1, 'Usual'], [1.3, 'Longer'], [1.6, 'Longest']]),
        help('Air under water', 'breath', 1, [[1, 'Usual'], [1.5, 'Half more'], [2, 'Twice']]),
        h('div', { class: 'ul-set-group' }, again),
      ];
    },
  };
  function open(id: Shelf) {
    forget();
    last = id;
    tabs.set(id);
    news.textContent = '';
    leaf.dataset.shelf = id;
    leaf.replaceChildren(...shelves[id]());
    leaf.scrollTop = 0;
  }
  // The mouse's own buttons can be given too; a press anywhere else is a change of mind.
  leaf.addEventListener(
    'pointerdown',
    (e) => {
      eaten = false;
      if (!ask || ask.pad) return;
      if (!ask.b.contains(e.target as Node) || e.pointerType !== 'mouse') return forget('It stays as it was.');
      e.preventDefault();
      e.stopPropagation();
      eaten = !e.button;
      give('Mouse' + e.button);
    },
    true,
  );
  leaf.addEventListener('pointerup', () => eaten && setTimeout(() => (eaten = false), 0));
  leaf.addEventListener('contextmenu', (e) => (ask || performance.now() < deaf) && e.preventDefault());
  open(last);
  return [
    'Settings',
    [h('div', { class: 'ul-setbox' }, tabs.el, leaf)],
    {
      nav(n) {
        if (ask || performance.now() < deaf || tabs.nav(n)) return true;
        if (n === 'down' && last === 'controls' && tabs.el.contains(document.activeElement)) {
          const bind = leaf.querySelector<HTMLElement>(input.device === 'pad' ? '[data-ask$="-pad"]' : '[data-ask$="-key"]');
          if (bind) {
            bind.focus();
            return true;
          }
        }
        return false;
      },
      key(e) {
        if (!ask) return tabs.key(e);
        if (e.repeat) return true;
        if (e.code === 'Escape' || ask.pad) forget('It stays as it was.');
        else give(e.code);
        return true;
      },
      back() {
        if (!ask && performance.now() > deaf) return false;
        // Start and B are buttons like any other, while one is asked for
        if (ask && !ask.pad) forget('It stays as it was.');
        return true;
      },
      close: () => forget(),
    },
  ];
}
/** What the settings say, put into force: at the start, and never needed again. */
export function applyPrefs(game: Game) {
  game.input.bind(game.save.settings.binds);
  keepStill(!!game.save.settings.still);
}
