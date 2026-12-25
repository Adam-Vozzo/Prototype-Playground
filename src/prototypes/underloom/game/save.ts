import type { Player, Save } from './types';
import { stitches } from '../world/plan/stitches';

const KEY = 'underloom:v2';
/** From before there was a world. Only its settings still mean anything. */
const OLD = 'underloom:v1';
export const fresh = (): Save => ({
  area: 'world',
  spawn: 'start',
  // To become `start` of world/plan once somebody has built it.
  room: 'selvage.town',
  bedRoom: '',
  knotRoom: '',
  // Everything, until the way through the world is there to be walked.
  stitches: Object.keys(stitches),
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
  settings: { sound: 0.8, music: 0.6, sensitivity: 1, invertY: false, shake: true, pixels: 720 },
});
export function load(): Save {
  const base = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (s) return { ...base, ...s, settings: { ...base.settings, ...s.settings } };
    const old = JSON.parse(localStorage.getItem(OLD) ?? 'null') as Partial<Save> | null;
    if (old?.settings) base.settings = { ...base.settings, ...old.settings };
  } catch {
    /* a broken save starts again */
  }
  return base;
}
export function store(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: play on without saving */
  }
}
/** The state they are in. The dead are written down as they will wake, so closing the page over a body changes nothing. */
export const bodyOf = (p: Player): Save['body'] => ({ hp: p.hp > 0 ? p.hp : p.hpMax, food: p.food, thread: p.hp > 0 ? p.thread : Math.max(3, p.thread) });
