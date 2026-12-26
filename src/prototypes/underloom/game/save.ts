import type { Player, Save } from './types';

/** How many games side by side. */
export const SLOTS = 3;
const slot = (n: number) => `underloom:v2:${n}`,
  /** Which one is being played, and the settings, which all of them share. */
  NOW = 'underloom:slot',
  PREFS = 'underloom:settings',
  /** From when there was one game only: it becomes the first. */
  ONE = 'underloom:v2',
  /** From before there was a world. Only its settings still mean anything. */
  OLD = 'underloom:v1';
const read = <X>(key: string): X | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as X | null;
  } catch {
    /* a broken save starts again */
    return null;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: play on without saving */
  }
};
/** Bring over what an older version wrote. Does nothing the second time. */
function moveIn() {
  const one = read<Save>(ONE),
    old = read<Save>(OLD);
  if (one && !read(slot(1))) write(slot(1), one);
  if (!read(PREFS) && (one ?? old)?.settings) write(PREFS, (one ?? old)!.settings);
  if (one) localStorage.removeItem(ONE);
}
/** The slot being played, 1 to SLOTS. */
export const current = () => Math.min(SLOTS, Math.max(1, Math.round(read<number>(NOW) ?? 1)));
/** The one this page has open. Choosing another doesn't change where this game is written. */
let open = 1;
/** From the next load on. */
export const choose = (n: number) => write(NOW, n);
export const erase = (n: number) => {
  try {
    localStorage.removeItem(slot(n));
  } catch {
    /* nothing there, then */
  }
};
/** Write a whole game into a slot: a copy of another, or one that was erased by mistake. */
export const put = (n: number, s: Save) => write(slot(n), s);
/** Has anything happened in it? If not, it begins at the beginning. */
export const begun = (s: Pick<Save, 'events' | 'rooms' | 'flags' | 'log'>) => !!s.events['#opened'] || [s.rooms, s.flags, s.log].some((o) => Object.keys(o).length > 0);
/** What is in a slot, for a list of them. null: nothing yet. */
export function peek(n: number): Save | null {
  moveIn();
  const s = read<Save>(slot(n));
  return s && { ...fresh(), ...s };
}
export const fresh = (): Save => ({
  area: 'world',
  spawn: 'start',
  room: 'thrums.heap',
  bedRoom: '',
  knotRoom: '',
  stitches: [],
  keys: [],
  taken: {},
  events: {},
  doors: {},
  rooms: {},
  seen: {},
  heads: {},
  lint: 0,
  notions: {},
  log: {},
  flags: {},
  commissions: {},
  played: 0,
  when: 0,
  settings: { sound: 0.8, music: 0.6, sensitivity: 1, invertY: false, shake: true, pixels: 720 },
});
export function load(): Save {
  moveIn();
  const base = fresh(),
    s = read<Partial<Save>>(slot((open = current())));
  return { ...base, ...s, settings: { ...base.settings, ...s?.settings, ...read<Partial<Save['settings']>>(PREFS) } };
}
export function store(s: Save) {
  s.when = Date.now();
  write(slot(open), s);
  write(PREFS, s.settings);
}
/** The state they are in. The dead are written down as they will wake, so closing the page over a body changes nothing. */
export const bodyOf = (p: Player): Save['body'] => ({ hp: p.hp > 0 ? p.hp : p.hpMax, food: p.food, thread: p.hp > 0 ? p.thread : Math.max(3, p.thread) });
