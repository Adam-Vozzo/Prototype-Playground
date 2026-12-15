// Kao Garden: a little side-scrolling garden drawn in ASCII, where kaomoji live.
// Walk, jump and climb around, visit residents, pet them, feed them berries and
// copy their faces. Your saved kaomoji move in too.
//
// Rendering: one canvas. The static world (ground, platforms, ladders, stamps) is
// baked once per size into an offscreen canvas; sky, hills, clouds, water,
// berries, characters, bubbles and particles are drawn each frame.
// Units: the world is in cells; a body's (x, y) is its centre-bottom (feet).
import {
  ArrowDown,
  ArrowUp,
  Cherry,
  ChevronLeft,
  ChevronRight,
  CircleQuestionMark,
  Copy,
  HandHeart,
  Heart,
} from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';
import {
  BERRY_SPOTS,
  COLS,
  grid,
  GROUND,
  ladders,
  PALETTE,
  PLACEMENTS,
  PLAYER_START,
  RESIDENTS,
  ROWS,
  savedResident,
  SKY_STAMPS,
  SPRINKLES,
  STAMPS,
  type Ladder,
  type ResidentDef,
  type Stamp,
} from './garden-world';

export interface GardenSave {
  /** Friendship points per resident id (2 points = 1 heart, max 10). */
  hearts: Record<string, number>;
  berries: number;
  seenHelp: boolean;
  player?: { x: number; y: number };
}

export interface GardenHost {
  signal: AbortSignal;
  load(): GardenSave | null;
  save(s: GardenSave): void;
  /** The builder's current kaomoji: that's you. */
  getAvatar(): string;
  getSaved(): string[];
  copy(text: string, el: HTMLButtonElement): void;
}

export interface Garden {
  setActive(on: boolean, focus?: boolean): void;
  refreshResidents(): void;
}

// ── Tuning (cells, seconds) ──
const G = 52;
const JUMP = 17.5;
const WALK = 6.2;
const CLIMB = 5;
const HW = 0.45; // collision half-width: kaomoji can overhang ledges like a cartoon
const MAX_HEARTS_PTS = 10;
const BERRY_REGROW = 25;
const MAX_BERRIES = 9;
const NEAR_X = 2.2;
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Noto Sans Mono", monospace';
const KAO = '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", Meiryo, "Noto Sans JP", "Noto Sans CJK JP", "Noto Sans", system-ui, sans-serif';
const INK = PALETTE.k;

interface Input {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
}
const noInput = (): Input => ({ left: false, right: false, up: false, down: false, jump: false, jumpPressed: false });

interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  inWater: boolean;
  dropUntil: number;
}
interface Player extends Body {
  climbing: Ladder | null;
  facing: number;
}
interface Resident extends Body {
  def: ResidentDef;
  state: 'idle' | 'walk' | 'sleep';
  stateT: number;
  dir: number;
  face: { text: string; until: number } | null;
  emote: { text: string; until: number } | null;
  bubble: { text: string; until: number } | null;
  lastPet: number;
  chatterAt: number;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  text: string;
  color: string;
  size: number;
}

// ── Map queries ──
const cell = (x: number, y: number) => (x < 0 || x >= COLS ? '#' : y < 0 ? '.' : y >= ROWS ? '#' : grid[y][x]);
const solid = (x: number, y: number) => cell(x, y) === '#';
const plat = (x: number, y: number) => cell(x, y) === '=';
const water = (x: number, y: number) => cell(x, y) === '~';
/** Top row of the ground in a column (ignores platforms). */
const groundTop = (x: number) => {
  let y = ROWS - 1;
  while (y > 0 && solid(x, y - 1)) y--;
  return y;
};
const hash = (x: number, y: number) => {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const approach = (v: number, t: number, d: number) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));

export function createGarden(root: HTMLElement, host: GardenHost): Garden {
  const { signal } = host;
  const on = <K extends keyof HTMLElementEventMap>(
    el: EventTarget,
    type: K,
    fn: (e: HTMLElementEventMap[K]) => void,
    opts: AddEventListenerOptions = {},
  ) => el.addEventListener(type, fn as EventListener, { ...opts, signal });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');

  // ───────────── State ─────────────
  const saved0 = host.load();
  const save: GardenSave = {
    hearts: saved0?.hearts && typeof saved0.hearts === 'object' ? { ...saved0.hearts } : {},
    berries: Math.max(0, Math.min(MAX_BERRIES, Number(saved0?.berries) || 0)),
    seenHelp: !!saved0?.seenHelp,
    player: saved0?.player,
  };
  const persist = () => host.save(save);
  let now = 0;

  const start = save.player && Number.isFinite(save.player.x) && Number.isFinite(save.player.y) ? save.player : PLAYER_START;
  const player: Player = {
    x: Math.max(1, Math.min(COLS - 1, start.x)),
    y: Math.max(1, Math.min(ROWS - 1, start.y)),
    vx: 0,
    vy: 0,
    onGround: false,
    inWater: false,
    dropUntil: 0,
    climbing: null,
    facing: 1,
  };
  // Never start inside the ground.
  if (solid(Math.floor(player.x), Math.floor(player.y - 0.5))) Object.assign(player, PLAYER_START);

  const berries = BERRY_SPOTS.map(([x, y]) => ({ x: x + 0.5, y, readyAt: 0 }));
  const particles: Particle[] = [];
  let residents: Resident[] = [];

  function spawn(def: ResidentDef, keep?: Resident): Resident {
    const [a, b] = def.roam;
    const x = keep?.x ?? a + 0.5 + Math.random() * (b - a);
    let y = keep?.y ?? groundTop(Math.floor(x));
    if (!keep) {
      // Residents whose range is a platform live on it; everyone else on the ground.
      for (let r = 1; r < ROWS; r++) {
        if (plat(a + 1, r) && plat(b - 1, r)) {
          y = r;
          break;
        }
      }
    }
    return {
      def,
      x,
      y,
      vx: 0,
      vy: 0,
      onGround: true,
      inWater: false,
      dropUntil: 0,
      state: def.nap > 0.4 ? 'sleep' : 'idle',
      stateT: 1 + Math.random() * 3,
      dir: Math.random() < 0.5 ? -1 : 1,
      face: null,
      emote: null,
      bubble: null,
      lastPet: -99,
      chatterAt: 4 + Math.random() * 12,
    };
  }
  function refreshResidents() {
    const savedTexts = host.getSaved().slice(0, 6);
    const defs = [...RESIDENTS, ...savedTexts.map((t, i) => savedResident(t, i))];
    const old = new Map(residents.map((r) => [r.def.id, r]));
    residents = defs.map((d) => {
      const prev = old.get(d.id);
      return prev ? Object.assign(prev, { def: d }) : spawn(d);
    });
    if (focus && !residents.includes(focus)) setFocus(null);
  }

  const heartsOf = (r: Resident) => Math.min(MAX_HEARTS_PTS, save.hearts[r.def.id] ?? 0);
  /** Their usual face (a resident who warms up to you looks happier as hearts grow). */
  const restingFace = (r: Resident) => (r.def.moods ? r.def.moods[Math.floor(heartsOf(r) / 2)] : r.def.idle);
  function faceOf(r: Resident): string {
    if (r.face && now < r.face.until) return r.face.text;
    if (r.state === 'sleep') return r.def.sleep;
    if (r.state === 'walk' && r.def.walk.length > 1) return r.def.walk[Math.floor(now * 4) % r.def.walk.length];
    return restingFace(r);
  }

  // ───────────── DOM ─────────────
  const canvas = h('canvas', {
    class: 'km-g-canvas',
    'aria-label': 'Kao Garden: an ASCII garden where kaomoji live. Arrow keys or A and D walk, Space jumps, up and down climb ladders.',
    role: 'img',
  });
  const ctx = canvas.getContext('2d')!;
  const stage = h('div', { class: 'km-g-stage', tabindex: '0' }, canvas);

  const berryChip = h('div', { class: 'km-g-chip', role: 'status', 'aria-live': 'polite' });
  const helpBtn = h('button', { class: 'km-btn km-g-help-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'km-g-help' }, icon(CircleQuestionMark), 'How to play');
  const top = h('div', { class: 'km-g-top' }, berryChip, helpBtn);

  const helpCard = h(
    'div',
    { class: 'km-g-help', id: 'km-g-help', role: 'dialog', 'aria-label': 'How to play', hidden: true },
    h('p', { class: 'km-g-help-title' }, 'Welcome to Kao Garden ', h('span', { class: 'km-g-kao' }, '(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧')),
    h(
      'ul',
      { class: 'km-g-help-list' },
      h('li', {}, h('span', { class: 'km-g-only-fine' }, h('kbd', {}, '←'), ' ', h('kbd', {}, '→'), ' or ', h('kbd', {}, 'A'), ' ', h('kbd', {}, 'D'), ' walk, ', h('kbd', {}, 'Space'), ' jumps, ', h('kbd', {}, '↑'), ' ', h('kbd', {}, '↓'), ' climb ladders. ', h('kbd', {}, '↓'), ' + ', h('kbd', {}, 'Space'), ' drops through a platform.'), h('span', { class: 'km-g-only-coarse' }, 'Use the pad to walk, jump and climb ladders. Down + Jump drops through a platform.')),
      h('li', {}, 'Walk up to a resident to visit. Pet them, give them berries and they’ll grow fond of you', h('span', { class: 'km-g-only-fine' }, ' (', h('kbd', {}, 'E'), ' pet, ', h('kbd', {}, 'B'), ' berry, ', h('kbd', {}, 'C'), ' copy)'), '.'),
      h('li', {}, 'Berries grow all over the garden, even up in the trees. Walk into one to pick it.'),
      h('li', {}, 'You are whatever you made in the Builder, and your saved kaomoji live here too.'),
    ),
    h('button', { class: 'km-btn km-btn-primary', type: 'button', onclick: () => showHelp(false) }, 'Let’s go'),
  );

  // The visit card: who you're next to and what you can do with them.
  const visitFace = h('span', { class: 'km-g-visit-face' });
  const visitName = h('span', { class: 'km-g-visit-name' });
  const visitHearts = h('span', { class: 'km-g-hearts', role: 'img' });
  const petBtn = h('button', { class: 'km-btn', type: 'button', title: 'Pet (E)' }, icon(HandHeart), 'Pet');
  const feedBtn = h('button', { class: 'km-btn', type: 'button', title: 'Give a berry (B)' }, icon(Cherry), 'Give berry');
  const copyBtn = h('button', { class: 'km-btn', type: 'button', title: 'Copy their face (C)' }, icon(Copy), 'Copy face');
  const visitCard = h(
    'section',
    { class: 'km-g-visit', 'aria-label': 'Visiting', hidden: true },
    h('div', { class: 'km-g-visit-head' }, visitFace, h('div', { class: 'km-g-visit-who' }, visitName, visitHearts)),
    h('div', { class: 'km-g-visit-actions' }, petBtn, feedBtn, copyBtn),
  );
  const announcer = h('p', { class: 'km-sr', 'aria-live': 'polite' });

  const input = noInput();
  const padBtn = (label: string, ico: Parameters<typeof icon>[0], key: 'left' | 'right' | 'up' | 'down' | 'jump', text?: string) => {
    const b = h('button', { class: `km-g-pad-btn km-g-pad-${key}`, type: 'button', 'aria-label': label }, icon(ico, 22));
    if (text) b.append(h('span', {}, text));
    const set = (down: boolean) => {
      if (key === 'jump' && down && !input.jump) input.jumpPressed = true;
      input[key] = down;
      b.classList.toggle('is-down', down);
    };
    on(b, 'pointerdown', (e) => {
      e.preventDefault();
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        /* capture is a nicety: keep the press even if it's refused */
      }
      set(true);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) on(b, ev, () => set(false));
    on(b, 'contextmenu', (e) => e.preventDefault());
    return b;
  };
  // Directional arrows on a game pad are the one place icon-only buttons read universally.
  const pad = h(
    'div',
    { class: 'km-g-pad', role: 'group', 'aria-label': 'Touch controls' },
    h('div', { class: 'km-g-pad-move' }, padBtn('Walk left', ChevronLeft, 'left'), padBtn('Walk right', ChevronRight, 'right')),
    h('div', { class: 'km-g-pad-act' }, h('div', { class: 'km-g-pad-climb' }, padBtn('Climb up', ArrowUp, 'up'), padBtn('Climb down', ArrowDown, 'down')), padBtn('Jump', ArrowUp, 'jump', 'Jump')),
  );

  root.append(h('div', { class: 'km-g' }, stage, top, visitCard, helpCard, pad, announcer));

  function showHelp(show: boolean) {
    helpCard.hidden = !show;
    helpBtn.setAttribute('aria-expanded', String(show));
    if (!show) {
      if (!save.seenHelp) {
        save.seenHelp = true;
        persist();
      }
      stage.focus({ preventScroll: true });
    } else {
      helpCard.querySelector<HTMLButtonElement>('.km-btn-primary')?.focus({ preventScroll: true });
    }
  }
  on(helpBtn, 'click', () => showHelp(helpCard.hidden === true));
  on(helpCard, 'keydown', (e) => {
    if (e.key === 'Escape') showHelp(false);
  });

  let shownBerries = -1;
  function renderBerries() {
    if (shownBerries === save.berries) return;
    const gained = save.berries > shownBerries && shownBerries >= 0;
    shownBerries = save.berries;
    berryChip.replaceChildren(icon(Cherry, 16), `${save.berries} ${save.berries === 1 ? 'berry' : 'berries'}`);
    if (gained) {
      berryChip.classList.remove('is-pop');
      void berryChip.offsetWidth;
      berryChip.classList.add('is-pop');
    }
    updateVisitButtons();
  }

  // ───────────── Visiting ─────────────
  let focus: Resident | null = null;
  function setFocus(r: Resident | null) {
    if (r === focus) return;
    focus = r;
    visitCard.hidden = !r;
    if (!r) return;
    renderVisit();
    announcer.textContent = `${r.def.name} is here.`;
    if (r.state === 'sleep' && r.def.nap < 0.4) r.state = 'idle';
    if (r.state !== 'sleep') {
      r.state = 'idle';
      say(r, pick(r.def.hello), 3);
      r.emote = { text: '!', until: now + 0.8 };
    } else {
      r.emote = { text: 'zzZ', until: now + 2 };
    }
  }
  function renderVisit() {
    if (!focus) return;
    visitFace.textContent = focus.def.idle;
    visitName.textContent = focus.def.yours ? `${focus.def.name} (yours)` : focus.def.name;
    const pts = heartsOf(focus);
    const full = Math.floor(pts / 2);
    visitHearts.setAttribute('aria-label', `Friendship ${full} of 5`);
    visitHearts.replaceChildren(...Array.from({ length: 5 }, (_, i) => icon(Heart, 16, i < full ? 'is-full' : '')));
    updateVisitButtons();
  }
  function updateVisitButtons() {
    feedBtn.disabled = save.berries === 0;
    feedBtn.title = save.berries === 0 ? 'No berries yet: walk into one to pick it' : 'Give a berry (B)';
  }
  function say(r: Resident, text: string, secs: number) {
    r.bubble = { text, until: now + secs };
  }
  function addPoints(r: Resident, n: number) {
    const before = Math.floor(heartsOf(r) / 2);
    save.hearts[r.def.id] = Math.min(MAX_HEARTS_PTS, heartsOf(r) + n);
    persist();
    const after = Math.floor(heartsOf(r) / 2);
    if (after > before) {
      burst(r.x, r.y - 1.6, '♡', PALETTE.p, 7);
      announcer.textContent = `${r.def.name}’s friendship grew to ${after} of 5.`;
      visitHearts.classList.remove('is-pop');
      void visitHearts.offsetWidth;
      visitHearts.classList.add('is-pop');
    }
    renderVisit();
  }
  function pet(r: Resident) {
    if (r.state === 'sleep') {
      r.state = 'idle';
      r.stateT = 3;
    }
    r.face = { text: r.def.happy, until: now + 2.2 };
    r.emote = { text: '♡', until: now + 1.6 };
    say(r, pick(r.def.pet), 2.6);
    burst(r.x, r.y - 1.4, '♡', PALETTE.p, 3);
    // Petting builds friendship, but not by hammering the button.
    if (now - r.lastPet > 3) addPoints(r, 1);
    r.lastPet = now;
  }
  function feed(r: Resident) {
    if (save.berries <= 0) return;
    save.berries--;
    persist();
    renderBerries();
    if (r.state === 'sleep') r.state = 'idle';
    r.face = { text: r.def.eat, until: now + 1.3 };
    r.emote = { text: 'nom', until: now + 1.3 };
    say(r, pick(r.def.eatLines), 2.8);
    burst(r.x, r.y - 1.2, '*', PALETTE.r, 4);
    window.setTimeout(() => {
      if (signal.aborted) return;
      r.face = { text: r.def.happy, until: now + 1.8 };
      r.emote = { text: '♡', until: now + 1.8 };
    }, 1300);
    addPoints(r, 2);
  }
  on(petBtn, 'click', () => focus && pet(focus));
  on(feedBtn, 'click', () => focus && feed(focus));
  on(copyBtn, 'click', () => focus && host.copy(restingFace(focus), copyBtn));

  function burst(x: number, y: number, text: string, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 1.2,
        y,
        vx: (Math.random() - 0.5) * 2,
        vy: -1.5 - Math.random() * 1.5,
        life: 0,
        max: 0.9 + Math.random() * 0.5,
        text,
        color,
        size: 0.7 + Math.random() * 0.3,
      });
    }
  }

  // ───────────── Keyboard ─────────────
  const KEYS: Record<string, keyof Input> = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
  };
  let active = false;
  const ignoreKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest('input, textarea, select, [contenteditable="true"], [role="tablist"], .km-g-help')) return true;
    // Let Space/Enter press a focused button.
    if ((e.code === 'Space' || e.key === 'Enter') && t.closest('button')) return true;
    return e.metaKey || e.ctrlKey || e.altKey;
  };
  on(document, 'keydown', (e) => {
    if (!active || ignoreKey(e)) return;
    const k = KEYS[e.code];
    if (k) {
      e.preventDefault();
      if (k === 'jump' && !input.jump) input.jumpPressed = true;
      input[k] = true;
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyE' && focus) pet(focus);
    else if (e.code === 'KeyB' && focus) feed(focus);
    else if (e.code === 'KeyC' && focus) host.copy(restingFace(focus), copyBtn);
    else if (e.key === '?') showHelp(helpCard.hidden === true);
  });
  on(document, 'keyup', (e) => {
    const k = KEYS[e.code];
    if (k) input[k] = false;
  });
  const releaseAll = () => {
    Object.assign(input, noInput());
    for (const b of pad.querySelectorAll('.is-down')) b.classList.remove('is-down');
  };
  on(window, 'blur', releaseAll);

  // ───────────── Physics ─────────────
  function moveX(b: Body, dx: number): boolean {
    if (!dx) return false;
    const nx = b.x + dx;
    const edge = Math.floor(dx > 0 ? nx + HW : nx - HW);
    const r0 = Math.floor(b.y - 1 + 0.001);
    const r1 = Math.floor(b.y - 0.001);
    let blocked = false;
    for (let r = r0; r <= r1; r++) if (solid(edge, r)) blocked = true;
    if (!blocked) {
      b.x = nx;
      return false;
    }
    // Step up one-cell ledges without jumping.
    const footRow = r1;
    if (b.onGround && r0 === r1 && !solid(edge, footRow - 1) && !solid(Math.floor(b.x), footRow - 1)) {
      b.y = footRow;
      b.x = nx;
      return false;
    }
    b.x = dx > 0 ? edge - HW - 0.001 : edge + 1 + HW + 0.001;
    b.vx = 0;
    return true;
  }
  function moveY(b: Body, dy: number) {
    const c0 = Math.floor(b.x - HW);
    const c1 = Math.floor(b.x + HW);
    if (dy >= 0) {
      const ny = b.y + dy;
      for (let r = Math.ceil(b.y - 1e-6); r <= Math.floor(ny); r++) {
        for (let c = c0; c <= c1; c++) {
          if (solid(c, r) || (plat(c, r) && now >= b.dropUntil)) {
            b.y = r;
            b.vy = 0;
            b.onGround = true;
            return;
          }
        }
      }
      b.y = ny;
      b.onGround = false;
    } else {
      const ny = b.y + dy;
      const head = Math.floor(ny - 1);
      for (let c = c0; c <= c1; c++) {
        if (solid(c, head)) {
          b.y = head + 2;
          b.vy = 0;
          return;
        }
      }
      b.y = ny;
      b.onGround = false;
    }
  }
  function stepBody(b: Body, inp: Input, dt: number, speed: number) {
    b.inWater = water(Math.floor(b.x), Math.floor(b.y - 0.5));
    const target = ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * speed * (b.inWater ? 0.55 : 1);
    b.vx = approach(b.vx, target, (b.onGround ? 46 : 22) * dt);
    if (inp.jumpPressed) {
      const onPlatOnly = b.onGround && !solid(Math.floor(b.x), Math.round(b.y)) && plat(Math.floor(b.x), Math.round(b.y));
      if (inp.down && onPlatOnly) {
        b.dropUntil = now + 0.28;
        b.onGround = false;
      } else if (b.onGround || b.inWater) {
        b.vy = -(b.inWater ? JUMP * 0.72 : JUMP);
        b.onGround = false;
      }
    }
    moveX(b, b.vx * dt);
    const g = b.inWater ? G * 0.32 : G;
    b.vy = Math.min(b.vy + g * dt, b.inWater ? 4 : 24);
    moveY(b, b.vy * dt);
    b.x = Math.max(0.6, Math.min(COLS - 0.6, b.x));
  }

  const ladderAround = (x: number, y: number) =>
    ladders.find((l) => Math.abs(x - (l.x + 0.5)) < 0.7 && y > l.top + 0.02 && y <= l.bottom + 1.02);
  const ladderBelow = (x: number, y: number) =>
    ladders.find((l) => Math.abs(x - (l.x + 0.5)) < 0.7 && Math.abs(y - l.top) < 0.05);

  function stepPlayer(dt: number) {
    const p = player;
    if (input.left !== input.right) p.facing = input.right ? 1 : -1;
    if (!p.climbing) {
      const l = (input.up && ladderAround(p.x, p.y)) || (input.down && p.onGround && ladderBelow(p.x, p.y));
      if (l && !(input.jumpPressed && input.down)) {
        p.climbing = l;
        p.x = l.x + 0.5;
        p.vx = p.vy = 0;
        p.onGround = false;
        if (input.down) p.y += 0.06;
      }
    }
    if (p.climbing) {
      const l = p.climbing;
      if (input.jumpPressed && input.left !== input.right) {
        p.climbing = null;
        p.vy = -JUMP * 0.55;
        p.vx = p.facing * WALK;
      } else {
        p.y += ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * CLIMB * dt;
        if (p.y <= l.top) {
          p.y = l.top;
          p.climbing = null;
          p.onGround = true;
        } else if (p.y >= l.bottom + 1) {
          p.y = l.bottom + 1;
          p.climbing = null;
          p.onGround = true;
        }
      }
    } else {
      stepBody(p, input, dt, WALK);
    }
    input.jumpPressed = false;
    // Pick berries by walking into them.
    for (const b of berries) {
      if (now < b.readyAt) continue;
      if (Math.abs(b.x - p.x) < 0.9 && Math.abs(b.y - p.y) < 1.1) {
        if (save.berries >= MAX_BERRIES) continue;
        b.readyAt = now + BERRY_REGROW;
        save.berries++;
        persist();
        renderBerries();
        burst(b.x, b.y - 0.8, '+1', PALETTE.r, 1);
        burst(b.x, b.y - 0.6, '*', PALETTE.y, 3);
      }
    }
  }

  function stepResident(r: Resident, dt: number) {
    const inp = noInput();
    const near = r === focus;
    r.stateT -= dt;
    if (near && r.state === 'walk') r.state = 'idle';
    if (r.stateT <= 0 && !near) {
      const roll = Math.random();
      if (roll < r.def.nap) {
        r.state = 'sleep';
        r.stateT = 5 + Math.random() * 6;
      } else if (roll < r.def.nap + 0.45) {
        r.state = 'walk';
        r.dir = Math.random() < 0.5 ? -1 : 1;
        r.stateT = 1 + Math.random() * 2.5;
      } else {
        r.state = 'idle';
        r.stateT = 1 + Math.random() * 3;
        if (Math.random() < r.def.hops * 3 && r.onGround) inp.jumpPressed = true;
      }
    }
    if (r.state === 'walk') {
      const [a, b] = r.def.roam;
      if (r.x < a + 0.5) r.dir = 1;
      else if (r.x > b + 0.5) r.dir = -1;
      // Don't walk off a ledge (a one-cell drop is fine) or into the pond.
      const ahead = Math.floor(r.x + r.dir * (HW + 0.35));
      const fy = Math.round(r.y);
      const support = (row: number) => solid(ahead, row) || plat(ahead, row);
      if (r.onGround && !support(fy) && !support(fy + 1)) r.dir = -r.dir;
      if (r.onGround && water(ahead, fy) ) r.dir = -r.dir;
      if (r.dir > 0) inp.right = true;
      else inp.left = true;
      if (r.onGround && Math.random() < r.def.hops * dt) inp.jumpPressed = true;
    }
    stepBody(r, inp, dt, r.state === 'walk' ? 2.4 : 0);
    // Ambient chatter, now and then.
    if (now > r.chatterAt) {
      r.chatterAt = now + 8 + Math.random() * 14;
      if (!r.emote || now > r.emote.until) r.emote = { text: r.state === 'sleep' ? 'zzZ' : pick(r.def.chatter), until: now + 1.8 };
    }
  }

  // ───────────── Layout & baking ─────────────
  let dpr = 1;
  let vw = 0;
  let vh = 0;
  let cw = 14; // cell width (css px)
  let chh = 24; // cell height (css px)
  let worldCanvas: HTMLCanvasElement | null = null;
  let hillsCanvas: HTMLCanvasElement | null = null;
  const cloudSprites = new Map<string, HTMLCanvasElement>();
  let skyGrad: CanvasGradient | null = null;
  const widthCache = new Map<string, number>();

  function resize() {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = rect.width;
    vh = rect.height;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    // Fit the map's height to the view, within readable limits.
    // …and keep about 36 columns in view on narrow (portrait) screens.
    chh = Math.max(16, Math.min(34, Math.floor(Math.min(vh / ROWS, vw / (36 * 0.6)))));
    cw = Math.round(chh * 0.6 * 10) / 10;
    widthCache.clear();
    bake();
    return true;
  }

  function drawStamp(c: CanvasRenderingContext2D, s: Stamp, col: number, bottomRow: number, fallback = INK, w = cw, hh = chh) {
    const top = bottomRow - s.art.length + 1;
    s.art.forEach((line, i) => {
      for (let j = 0; j < line.length; j++) {
        const ch = line[j];
        if (ch === ' ') continue;
        const m = s.mask[i]?.[j];
        c.fillStyle = (m && m !== ' ' && PALETTE[m]) || fallback;
        c.fillText(ch, (col + j) * w + w / 2, (top + i) * hh + hh * 0.8);
      }
    });
  }

  function bake() {
    const W = Math.ceil(COLS * cw);
    const H = Math.ceil(ROWS * chh);
    worldCanvas ??= document.createElement('canvas');
    worldCanvas.width = Math.ceil(W * dpr);
    worldCanvas.height = Math.ceil(H * dpr);
    const c = worldCanvas.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    c.font = `600 ${Math.round(chh * 0.86)}px ${MONO}`;
    c.textAlign = 'center';
    const put = (ch: string, x: number, y: number, color: string) => {
      c.fillStyle = color;
      c.fillText(ch, x * cw + cw / 2, y * chh + chh * 0.8);
    };
    // Soft band behind the ground so it reads as a mass, not loose letters.
    for (let x = 0; x < COLS; x++) {
      const t = groundTop(x);
      c.fillStyle = '#f6e3cf';
      c.fillRect(x * cw, (t + 0.45) * chh, cw + 0.5, (ROWS - t) * chh);
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const v = grid[y][x];
        if (v === '#') {
          if (cell(x, y - 1) !== '#') {
            put('wWvw"'[Math.floor(hash(x, y) * 5)], x, y, hash(x, y + 9) < 0.5 ? PALETTE.g : PALETTE.G);
          } else {
            const n = hash(x, y);
            const depth = y - groundTop(x);
            const ch = depth === 1 ? (n < 0.5 ? "'" : ',') : n < 0.35 ? '.' : n < 0.55 ? ':' : n < 0.62 ? 'o' : n < 0.66 ? '*' : ' ';
            if (ch !== ' ') put(ch, x, y, ch === '*' ? PALETTE.P : depth === 1 ? PALETTE.G : n < 0.62 ? '#c79a73' : PALETTE.s);
          }
        } else if (v === '=') {
          const l = cell(x - 1, y) === '=';
          const r = cell(x + 1, y) === '=';
          put(!l && !r ? '@' : !l ? '(' : !r ? ')' : '=', x, y, !l && !r ? PALETTE.g : PALETTE.b);
          // Hanging leaves under tree platforms (not over the pond).
          if (!water(x, y + 1) && cell(x, y + 1) === '.' && hash(x, y) < 0.3) put(hash(x, y + 1) < 0.5 ? "'" : ';', x, y + 1, PALETTE.g);
        } else if (v === '.' && solid(x, y + 1) && !solid(x, y) && hash(x, y + 3) < 0.18) {
          put(hash(x, y + 5) < 0.5 ? ',' : "'", x, y, PALETTE.g); // grass tufts
        }
      }
    }
    for (const [name, col, row] of PLACEMENTS) drawStamp(c, STAMPS[name], col, row);
    for (const [name, col] of SPRINKLES) drawStamp(c, STAMPS[name], col, groundTop(col) - 1);
    for (const l of ladders) {
      for (let y = l.top; y <= l.bottom; y++) {
        c.clearRect(l.x * cw, y * chh + 1, cw, chh - 1);
        put('H', l.x, y, PALETTE.B);
      }
    }

    // Far hills, for parallax: ASCII ridges with dotted slopes.
    const hillW = Math.ceil(vw + W * 0.35) + 40;
    hillsCanvas ??= document.createElement('canvas');
    hillsCanvas.width = Math.ceil(hillW * dpr);
    hillsCanvas.height = Math.ceil(H * dpr);
    const hc = hillsCanvas.getContext('2d')!;
    hc.setTransform(dpr, 0, 0, dpr, 0, 0);
    hc.clearRect(0, 0, hillW, H);
    hc.font = `${Math.round(chh * 0.8)}px ${MONO}`;
    hc.textAlign = 'center';
    const cols = Math.ceil(hillW / cw);
    const height = (i: number) => Math.round(9.5 + Math.sin(i * 0.09) * 2.6 + Math.sin(i * 0.23 + 1.3) * 1.4);
    for (let i = 0; i < cols; i++) {
      const y = height(i);
      const prev = height(i - 1);
      const next = height(i + 1);
      const ch = y < prev && y <= next ? '^' : next < y ? '/' : prev < y ? '\\' : '_';
      hc.fillStyle = '#b6a6e4';
      hc.fillText(ch, i * cw + cw / 2, y * chh + chh * 0.8);
      for (let r = y + 1; r < GROUND; r++) {
        if (hash(i, r) < 0.12) {
          hc.fillStyle = '#cdbff0';
          hc.fillText('.', i * cw + cw / 2, r * chh + chh * 0.8);
        }
      }
    }

    // Clouds as small sprites.
    cloudSprites.clear();
    for (const key of ['cloudA', 'cloudB', 'cloudC'] as const) {
      const s = SKY_STAMPS[key];
      const cv = document.createElement('canvas');
      const wCells = Math.max(...s.art.map((l) => l.length));
      cv.width = Math.ceil((wCells + 1) * cw * dpr);
      cv.height = Math.ceil((s.art.length + 0.3) * chh * dpr);
      const cc = cv.getContext('2d')!;
      cc.setTransform(dpr, 0, 0, dpr, 0, 0);
      cc.font = `700 ${Math.round(chh * 0.86)}px ${MONO}`;
      cc.textAlign = 'center';
      cc.translate(1, 1);
      drawStamp(cc, s, 0, s.art.length - 1, '#9fb8dc');
      cc.translate(-1, -1);
      drawStamp(cc, s, 0, s.art.length - 1, '#ffffff');
      cloudSprites.set(key, cv);
    }

    skyGrad = ctx.createLinearGradient(0, 0, 0, vh);
    skyGrad.addColorStop(0, '#9fd3ff');
    skyGrad.addColorStop(0.55, '#d6ecff');
    skyGrad.addColorStop(1, '#ffe4f1');
  }

  // ───────────── Ambient things ─────────────
  const clouds = [
    { key: 'cloudA', x: 6, y: 1.2, s: 0.25 },
    { key: 'cloudB', x: 34, y: 3.2, s: 0.18 },
    { key: 'cloudC', x: 62, y: 0.6, s: 0.22 },
    { key: 'cloudA', x: 88, y: 2.6, s: 0.2 },
    { key: 'cloudB', x: 118, y: 1, s: 0.24 },
  ];
  const butterflies = [
    { x: 20, y: 13, ph: 0, color: PALETTE.p },
    { x: 84, y: 11, ph: 2, color: PALETTE.y },
    { x: 140, y: 12, ph: 4, color: PALETTE.l },
  ];

  function textW(text: string, font: string) {
    const key = font + '|' + text;
    let w = widthCache.get(key);
    if (w == null) {
      ctx.font = font;
      w = ctx.measureText(text).width;
      widthCache.set(key, w);
    }
    return w;
  }

  // ───────────── Rendering ─────────────
  let camX = 0;
  let camY = 0;
  function roundRect(x: number, y: number, w: number, hh: number, r: number) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, hh, r);
  }

  function draw() {
    if (!worldCanvas || !hillsCanvas) return;
    const W = COLS * cw;
    const H = ROWS * chh;
    // Camera: follow the player, a little ahead of where they're facing.
    const tx = player.x * cw - vw / 2 + player.facing * cw * 2;
    const tyRaw = player.y * chh - vh * 0.62;
    const maxX = Math.max(0, W - vw);
    const maxY = Math.max(0, H - vh);
    const k = reduced.matches ? 1 : 0.12;
    camX += (Math.max(0, Math.min(maxX, tx)) - camX) * k;
    camY += (Math.max(0, Math.min(maxY, tyRaw)) - camY) * k;
    if (W < vw) camX = -(vw - W) / 2;
    if (H < vh) {
      // Spare height goes to the sky. On touch, lift the world just enough that
      // the pad covers soil rather than the path everyone walks on.
      const lift = coarse.matches ? Math.max(0, 104 - (ROWS - GROUND - 0.6) * chh) : 0;
      camY = -(vh - H) + Math.min(vh - H, lift);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = skyGrad!;
    ctx.fillRect(0, 0, vw, vh);

    // Sun: nearly fixed in the sky.
    ctx.font = `700 ${Math.round(chh * 0.86)}px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(Math.max(vw - 15 * cw, vw * 0.55) - camX * 0.03, -camY + chh * 0.2);
    drawStamp(ctx, SKY_STAMPS.sun, 0, 2);
    ctx.restore();

    // Clouds drift (they stay put under reduced motion).
    for (const cl of clouds) {
      if (!reduced.matches) cl.x += cl.s * frameDt;
      const span = W * 0.3 + vw / cw + 20;
      if (cl.x > span) cl.x -= span + 14;
      const spr = cloudSprites.get(cl.key);
      if (spr) ctx.drawImage(spr, cl.x * cw - camX * 0.15, cl.y * chh - camY, spr.width / dpr, spr.height / dpr);
    }
    ctx.drawImage(hillsCanvas, -camX * 0.35, -camY + chh * 0.3, hillsCanvas.width / dpr, hillsCanvas.height / dpr);
    ctx.drawImage(worldCanvas, -camX, -camY, W, H);

    const c0 = Math.max(0, Math.floor(camX / cw) - 1);
    const c1 = Math.min(COLS - 1, Math.ceil((camX + vw) / cw) + 1);
    const sx = (x: number) => x * cw - camX;
    const sy = (y: number) => y * chh - camY;

    // Water, gently moving.
    ctx.font = `600 ${Math.round(chh * 0.86)}px ${MONO}`;
    for (let y = 0; y < ROWS; y++) {
      for (let x = c0; x <= c1; x++) {
        if (!water(x, y)) continue;
        const surface = !water(x, y - 1);
        ctx.fillStyle = surface ? 'rgba(122, 196, 245, 0.45)' : 'rgba(93, 168, 230, 0.5)';
        ctx.fillRect(sx(x), sy(y) + (surface ? chh * 0.35 : 0), cw + 0.5, surface ? chh * 0.65 : chh);
        if (plat(x, y)) continue;
        const ph = Math.floor(now * 2 + x * 0.7) % 2;
        ctx.fillStyle = surface ? PALETTE.u : '#2f78b6';
        ctx.fillText(surface ? (ph ? '~' : '-') : (x + y + Math.floor(now)) % 5 === 0 ? 'o' : '~', sx(x) + cw / 2, sy(y) + chh * 0.8);
      }
    }

    // Berries.
    ctx.font = `700 ${Math.round(chh * 0.9)}px ${MONO}`;
    for (const b of berries) {
      if (now < b.readyAt || b.x < c0 - 1 || b.x > c1 + 1) continue;
      const bob = reduced.matches ? 0 : Math.sin(now * 3 + b.x) * chh * 0.06;
      ctx.fillStyle = PALETTE.g;
      ctx.fillText("'", sx(b.x) + cw * 0.2, sy(b.y - 1) + chh * 0.45 + bob);
      ctx.fillStyle = PALETTE.r;
      ctx.fillText('o', sx(b.x), sy(b.y - 1) + chh * 0.8 + bob);
    }

    // Butterflies.
    for (const bf of butterflies) {
      if (!reduced.matches) {
        bf.ph += frameDt;
        bf.x += Math.sin(bf.ph * 0.5) * frameDt * 1.2;
        bf.y = 11 + Math.sin(bf.ph * 0.9) * 2.5;
      }
      ctx.fillStyle = bf.color;
      ctx.fillText(Math.floor(bf.ph * 6) % 2 ? '}{' : ')(', sx(bf.x), sy(bf.y));
    }

    // Characters.
    const kaoFont = `${Math.round(chh * 1.0)}px ${KAO}`;
    const tagFont = `600 ${Math.max(11, Math.round(chh * 0.5))}px system-ui, sans-serif`;
    const drawChar = (text: string, x: number, y: number, name: string, mine: boolean, bounce: number) => {
      const px = sx(x);
      const py = sy(y);
      if (px < -200 || px > vw + 200) return;
      // Shadow.
      ctx.fillStyle = 'rgba(74, 53, 80, 0.16)';
      ctx.beginPath();
      ctx.ellipse(px, py - chh * 0.02, Math.min(textW(text, kaoFont) / 2, cw * 2.5), chh * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = kaoFont;
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, chh * 0.16);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.strokeText(text, px, py - chh * 0.2 - bounce);
      ctx.fillStyle = INK;
      ctx.fillText(text, px, py - chh * 0.2 - bounce);
      // Name tag under the feet.
      ctx.font = tagFont;
      const tw = textW(name, tagFont) + 12;
      const th = Math.max(16, chh * 0.68);
      ctx.fillStyle = mine ? 'rgba(255, 95, 162, 0.92)' : 'rgba(58, 42, 64, 0.78)';
      roundRect(px - tw / 2, py + chh * 0.12, tw, th, th / 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(name, px, py + chh * 0.12 + th * 0.72);
    };
    const bob = (b: Body, moving: boolean) => (moving && b.onGround && !reduced.matches ? Math.abs(Math.sin(now * 11 + b.x)) * chh * 0.1 : 0);
    for (const r of residents) {
      drawChar(faceOf(r), r.x, r.y, r.def.yours ? `${r.def.name} ♡` : r.def.name, false, bob(r, r.state === 'walk'));
    }
    const me = host.getAvatar().trim() || '(・ω・)';
    drawChar(me, player.x, player.y, 'You', true, player.climbing ? 0 : bob(player, Math.abs(player.vx) > 0.5));

    // Emotes and speech bubbles.
    const emoteFont = `700 ${Math.round(chh * 0.72)}px ${KAO}`;
    const bubbleFont = `${Math.max(13, Math.round(chh * 0.58))}px ${KAO}`;
    for (const r of residents) {
      const px = sx(r.x);
      const headY = sy(r.y) - chh * 1.25;
      let topY = headY;
      if (r.emote && now < r.emote.until) {
        ctx.font = emoteFont;
        ctx.fillStyle = r.emote.text === '♡' ? PALETTE.p : r.emote.text === 'zzZ' ? PALETTE.l : INK;
        const t = 1 - (r.emote.until - now) / 2;
        ctx.fillText(r.emote.text, px + textW(faceOf(r), kaoFont) / 2, headY - (reduced.matches ? 0 : Math.min(t, 1) * chh * 0.3));
        topY -= chh * 0.5;
      }
      if (r.bubble && now < r.bubble.until) {
        ctx.font = bubbleFont;
        const tw = textW(r.bubble.text, bubbleFont);
        const bw = tw + 18;
        const bh = chh * 0.95 + 6;
        let bx = px - bw / 2;
        bx = Math.max(6, Math.min(vw - bw - 6, bx));
        const by = topY - bh - 6;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        roundRect(bx, by, bw, bh, 10);
        ctx.fill();
        ctx.stroke();
        // Tail.
        const tx2 = Math.max(bx + 12, Math.min(bx + bw - 12, px));
        ctx.beginPath();
        ctx.moveTo(tx2 - 6, by + bh - 0.5);
        ctx.lineTo(tx2, by + bh + 7);
        ctx.lineTo(tx2 + 6, by + bh - 0.5);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(tx2 - 6, by + bh);
        ctx.lineTo(tx2, by + bh + 7);
        ctx.lineTo(tx2 + 6, by + bh);
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.fillText(r.bubble.text, bx + bw / 2, by + bh * 0.68);
      }
    }

    // Particles.
    for (const p of particles) {
      const a = 1 - p.life / p.max;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = p.color;
      ctx.font = `700 ${Math.round(chh * p.size)}px ${KAO}`;
      ctx.fillText(p.text, sx(p.x), sy(p.y));
    }
    ctx.globalAlpha = 1;
  }

  // ───────────── Loop ─────────────
  let raf = 0;
  let last = 0;
  let frameDt = 0;
  let sized = false;
  function frame(t: number) {
    raf = 0;
    if (!active || document.hidden) return;
    if (!sized) sized = resize();
    const dt = Math.min(0.05, last ? (t - last) / 1000 : 1 / 60);
    last = t;
    frameDt = dt;
    let left = dt;
    while (left > 1e-6) {
      const step = Math.min(left, 1 / 90);
      now += step;
      stepPlayer(step);
      for (const r of residents) stepResident(r, step);
      left -= step;
    }
    for (const p of particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 1.2 * dt;
    }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life > particles[i].max) particles.splice(i, 1);

    // Who's close enough to visit?
    let best: Resident | null = null;
    let bestD = Infinity;
    for (const r of residents) {
      const dx = Math.abs(r.x - player.x);
      const reach = NEAR_X + Math.min(3, textW(r.def.idle, `${Math.round(chh)}px ${KAO}`) / cw / 2);
      if (dx < reach && Math.abs(r.y - player.y) < 1.2 && dx < bestD) {
        best = r;
        bestD = dx;
      }
    }
    setFocus(best);
    if (focus) visitFace.textContent = faceOf(focus);

    if (sized) draw();
    raf = requestAnimationFrame(frame);
  }
  const startLoop = () => {
    if (!raf && active && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) releaseAll();
      else startLoop();
    },
    { signal },
  );
  const ro = new ResizeObserver(() => {
    sized = false;
    if (active) startLoop();
  });
  ro.observe(stage);
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  });

  const syncCoarse = () => root.querySelector('.km-g')!.classList.toggle('is-coarse', coarse.matches);
  on(coarse, 'change', syncCoarse);
  syncCoarse();

  refreshResidents();
  renderBerries();

  return {
    setActive(onNow: boolean, focusStage = false) {
      if (onNow === active) {
        if (onNow && focusStage) stage.focus({ preventScroll: true });
        return;
      }
      active = onNow;
      if (active) {
        if (!save.seenHelp) showHelp(true);
        else if (focusStage) stage.focus({ preventScroll: true });
        startLoop();
      } else {
        releaseAll();
        save.player = { x: player.x, y: player.climbing ? player.climbing.bottom + 1 : player.y };
        persist();
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    refreshResidents() {
      refreshResidents();
    },
  };
}
