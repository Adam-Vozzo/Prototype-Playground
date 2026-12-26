/** Pieces every panel is made from: buttons, key glyphs, and moving focus by arrow keys or pad. */
import { h } from '../../../lib/dom';
import { icon, type IconNode } from '../../../lib/icon';
import { glyphs, type Action, type Input } from '../game/input';
import type { Player } from '../game/types';

export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'prev' | 'next';

/** Something that takes the controls. The one opened last gets every key until it closes. */
export interface Layer {
  el: HTMLElement;
  /** Stop time while it's open. */
  pause?: boolean;
  /** Return true if the move was dealt with; otherwise focus moves. */
  nav?(n: Nav): boolean;
  /** Raw keys, before anything else. Return true if used. */
  key?(e: KeyboardEvent): boolean;
  /** Esc, pad B. */
  back(): void;
  /** Pad Start, when it isn't to close the layer. */
  menu?(): void;
  /** What to focus when it opens. */
  first?(): HTMLElement | null;
}
export interface Desk {
  open(layer: Layer): void;
  close(layer: Layer): void;
}

export function button(
  label: string,
  onpress: (e: Event) => void,
  opts: { icon?: IconNode; class?: string; note?: string; pressed?: boolean; disabled?: boolean; name?: string } = {},
) {
  const b = h(
    'button',
    { type: 'button', class: 'ul-btn ' + (opts.class ?? ''), disabled: opts.disabled, 'aria-label': opts.name },
    opts.icon && (icon(opts.icon) as unknown as Node),
    h('span', { class: 'ul-btn-text' }, label),
    opts.note && h('span', { class: 'ul-btn-note' }, opts.note),
  );
  if (opts.pressed !== undefined) b.setAttribute('aria-pressed', String(opts.pressed));
  b.addEventListener('click', onpress);
  return b;
}

/** With full hands, would a tap of `use` put the thing down? If it would do something else, putting down takes a hold. As player/hands.ts. */
export function tapDrops(p: Player) {
  const c = p.carrying;
  return !!c && (!p.using || p.using === c) && !(c.interact && c.interact.ready?.() !== false);
}

const touchWords: Record<Action, string> = {
  jump: 'Jump',
  dash: 'Dash',
  strike: 'Strike',
  aim: 'Pin',
  line: 'Line',
  lens: 'Lens',
  use: 'Use',
  lock: 'Lock',
  crouch: 'Crouch',
  mend: 'Mend',
  toll: 'Toll',
  wick: 'Wick',
  map: 'Map',
  menu: 'Menu',
  bench: 'Bench',
};
const wordFor = (a: Action, input: Input) => (input.device === 'touch' ? touchWords[a] : glyphs[a][input.device === 'pad' ? 'pad' : 'key']);
/** The key, pad button or touch button for an action, drawn as a cap. */
export function cap(a: Action, input: Input) {
  const word = wordFor(a, input);
  return h('kbd', { class: 'ul-cap' + (input.device === 'pad' && word.length === 1 ? ' is-round' : ''), 'data-cap': input.device }, word);
}

/** Words with the right keys set into them, for whatever is in the player's hands: `{jump} again in the air`. */
export const say = (text: string, input: Input) => text.split(/\{(\w+)\}/).map((s, i) => (i % 2 ? cap(s as Action, input) : s));

const focusable = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex="0"]';
export const stops = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLElement>(focusable)].filter((e) => !e.closest('[inert],[hidden]') && e.getClientRects().length > 0);

/** Move focus to the nearest control in a direction, by where things really are on screen. */
export function steer(el: HTMLElement, n: Nav) {
  const all = stops(el);
  const from = document.activeElement as HTMLElement | null;
  if (!from || !el.contains(from) || !all.includes(from)) {
    all[0]?.focus();
    return;
  }
  const a = from.getBoundingClientRect();
  const [ax, ay] = [a.left + a.width / 2, a.top + a.height / 2];
  let best: HTMLElement | null = null,
    least = Infinity;
  for (const e of all) {
    if (e === from) continue;
    const b = e.getBoundingClientRect();
    // distance between edges along the way we're going, centres across it
    const along = n === 'up' ? a.top - b.bottom : n === 'down' ? b.top - a.bottom : n === 'left' ? a.left - b.right : b.left - a.right;
    if (along < -4) continue;
    const across =
      n === 'up' || n === 'down'
        ? Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)) + Math.abs(b.left + b.width / 2 - ax) * 0.05
        : Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom)) + Math.abs(b.top + b.height / 2 - ay) * 0.05;
    const d = along + across * 3;
    if (d < least) {
      least = d;
      best = e;
    }
  }
  if (best) {
    best.focus();
    best.scrollIntoView({ block: 'nearest' });
  }
}

/** Reads the pad while a menu has the controls, with key repeat on the stick. */
export function padNav() {
  let last: Nav | null = null,
    wait = 0;
  const was = new Set<number>();
  return (dt: number): Nav | null => {
    const gp = navigator.getGamepads?.().find((g) => g && g.mapping === 'standard');
    if (!gp) return null;
    const hit = (b: number) => {
      const down = !!gp.buttons[b]?.pressed,
        fresh = down && !was.has(b);
      if (down) was.add(b);
      else was.delete(b);
      return fresh;
    };
    const ok = hit(0),
      back = hit(1),
      prev = hit(4),
      next = hit(5);
    if (ok) return 'ok';
    if (back) return 'back';
    if (prev) return 'prev';
    if (next) return 'next';
    const x = gp.axes[0] ?? 0,
      y = gp.axes[1] ?? 0;
    const dir: Nav | null =
      gp.buttons[12]?.pressed || y < -0.55 ? 'up' : gp.buttons[13]?.pressed || y > 0.55 ? 'down' : gp.buttons[14]?.pressed || x < -0.55 ? 'left' : gp.buttons[15]?.pressed || x > 0.55 ? 'right' : null;
    if (dir !== last) {
      last = dir;
      wait = 0.38;
      return dir;
    }
    if (dir && (wait -= dt) < 0) {
      wait = 0.12;
      return dir;
    }
    return null;
  };
}
export const padHeld = () => !!navigator.getGamepads?.().some((g) => g && g.mapping === 'standard' && g.buttons.some((b) => b.pressed));

/** Proper quotation marks: the type draws the straight ones as if they all closed. */
export const curl = (text: string) => text.replace(/(^|[\s(])"/g, '$1\u201c').replace(/"/g, '\u201d').replace(/(^|[\s(\u201c])'(?=\w)/g, '$1\u2018').replace(/'/g, '\u2019');

/** A readable name for a thing that has no card. */
export const nameOf = (kind: string) => kind.replace(/[-_]/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** Sentence-case number formatting that never jumps width. */
export const clean = (v: number, step = 0.01) => {
  const d = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3;
  return v.toFixed(d);
};
