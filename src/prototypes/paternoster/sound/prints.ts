/** One name, one recording. `make` can draw any of them from the name alone, on the page or in a worker. */
import { anvil, KITS, printTake, snare, type KitId } from './drums';
import { FOLEY, FOLEY_SR, printBed, printFoley, type BedName, type FoleyName } from './foley';
import { norm, reversed, Tape, type Wave } from './dsp';
import { COMMON, PIECES } from './score';
import { PAD_SR, printBell, printBoom, printChoir, printCrackle, printLead, printNoise, printPad, printPipe, printStab, printStairwell, printSwell } from './tones';

export interface Print {
  key: string;
  sr: number;
  chs: Wave[];
}
const SR = 44100;
const LO = 32000;

export function make(key: string): Print {
  const [kind, a, b, c] = key.split(':');
  const one = (sr: number, x: Wave): Print => ({ key, sr, chs: [x] });
  switch (kind) {
    case 'take':
      return one(SR, printTake(SR, a as KitId, Number(b), c === 'f'));
    case 'suck': {
      // a snare in a room, backwards
      const t = new Tape(SR, 0.42, 9);
      t.mix(snare(SR, KITS[a as KitId].snare, 31)).room(0.7, 0.13).drive(1.8);
      const x = norm(reversed(t.x), 0.9);
      for (let i = 0; i < 200; i++) x[i] *= i / 200;
      return one(SR, x);
    }
    case 'crash': {
      const t = new Tape(LO, 2.3, 12);
      t.noise(0, { f: 5200, q: 0.6, kind: 'hp', tau: 0.32, attack: 0.003, a: 0.8 }).noise(0, { f: 3000, q: 0.6, tau: 0.55, attack: 0.003, a: 1.5 }).noise(0, { f: 700, q: 0.6, tau: 0.5, attack: 0.003, a: 1.2 });
      t.drive(1.4).crush(10, 26000);
      return one(LO, t.done(0.95, 0.2));
    }
    case 'anvil':
      return one(LO, norm(anvil(LO, Number(a), 5).room(0.4, 0.14).x, 0.95));
    case 'pad':
      return { key, sr: PAD_SR, chs: printPad(notes(a), Number(a.replace(/\./g, '')) % 9973) };
    case 'choir0':
    case 'choir1':
      return { key, sr: PAD_SR, chs: printChoir(notes(a), kind === 'choir1' ? 1 : 0, Number(a.replace(/\./g, '')) % 9967) };
    case 'stab':
      return one(24000, printStab(notes(a), 24000, 3));
    case 'bell':
      return one(LO, printBell(LO, Number(a)));
    case 'pipe':
      return one(LO, printPipe(LO));
    case 'lead':
      return one(LO, printLead(LO));
    case 'boom':
      return one(LO, printBoom(LO));
    case 'swell':
      return one(LO, printSwell(LO));
    case 'crackle':
      return one(22050, printCrackle(22050));
    case 'noise':
      return one(LO, printNoise(LO));
    case 'stairwell':
      return { key, sr: LO, chs: printStairwell(LO) };
    case 'bed': {
      const r = printBed(a as BedName);
      return one(r.sr, r.x);
    }
    case 'sfx':
      return one(FOLEY_SR, printFoley(a as FoleyName, Number(b)));
  }
  throw new Error(`no such recording: ${key}`);
}
const notes = (s: string): number[] => s.split('.').map(Number);
export const chordKey = (kind: 'pad' | 'choir0' | 'choir1' | 'stab', pad: readonly number[]): string => `${kind}:${pad.join('.')}`;

const foley = (names: readonly FoleyName[]): string[] => names.flatMap((n) => Array.from({ length: FOLEY[n].n }, (_, i) => `sfx:${n}:${i}`));
const FIRST: readonly FoleyName[] = [
  'click', 'step-walk', 'swish', 'thump', 'hit-wood', 'hit-metal', 'floor-1', 'swoosh', 'crunch', 'tell-sweeper', 'kill-sweeper', 'bits', 'hurt', 'dodge-roll', 'land', 'smash-wood', 'shot-rivet', 'coupon', 'drop-item',
  'equip', 'soup', 'act-melee', 'whiff', 'wake', 'spawn', 'crit', 'clang', 'denied', 'dry', 'chest', 'gate-shut', 'gate-open', 'tock', 'use',
];
/** Which beds play where. */
export const BEDS: readonly (readonly [BedName, number, number])[][] = [
  // name, dB, playback speed
  [['shaft', -33, 1]],
  [['rain', -29, 1], ['shaft', -42, 0.9]],
  [['furnace', -27, 1], ['shaft', -40, 1.1]],
  [['gale', -29, 1], ['shaft', -44, 0.8]],
];

/** Everything a floor needs, most urgent first. */
export function needs(floor: number): string[] {
  const p = PIECES[floor];
  const pads = [...p.verse, ...p.climb].map((c) => chordKey('pad', c.pad));
  const out = ['bell:81', 'crackle', 'stairwell', ...foley(FIRST.slice(0, 12)), pads[0], ...BEDS[floor].map(([n]) => `bed:${n}`), `take:${p.kit}:0`, ...pads.slice(1), 'bell:69', 'pipe'];
  out.push(...foley(FIRST.slice(12)), 'crash', 'swell', 'boom', `suck:${p.kit}`, `take:${p.kit}:1`, `take:${p.kit}:2`, 'bed:chain');
  if (floor) {
    out.push('noise', ...p.verse.map((c) => chordKey('stab', c.pad)), ...p.climb.map((c) => chordKey('stab', c.pad)));
    if (p.metal) out.push('anvil:430', 'anvil:322');
  }
  out.push(...[COMMON.six, COMMON.seven, COMMON.home, COMMON.four, COMMON.one].map((c) => chordKey('pad', c.pad)));
  out.push(...foley((Object.keys(FOLEY) as FoleyName[]).filter((n) => !FIRST.includes(n))));
  if (floor) {
    out.push('lead', ...p.boss.flatMap((c) => [chordKey('pad', c.pad), chordKey('choir1', c.pad), chordKey('stab', c.pad)]), ...[0, 1, 2].map((i) => `take:${p.kit}:${i}:f`));
    out.push(...[...(p.choir === 'choir0' ? p.verse : []), ...p.climb].map((c) => chordKey('choir0', c.pad)));
  } else out.push(...p.climb.map((c) => chordKey('choir0', c.pad)));
  return [...new Set(out)];
}
