/** Everything the interface says about numbers. No DOM in here. */
import { Backpack, Crosshair, Footprints, Hammer, Hand, HardHat, Plug } from 'lucide';
import type { IconNode } from '../../../lib/icon';
import type { FloorId, Grade, Item, ItemDef, Mods, Slot, Stat, SwingShape } from '../core/types';
import { T } from '../core/tuning';

export const SLOT: Record<Slot, { name: string; plural: string; verb: string; icon: IconNode }> = {
  tool: { name: 'Tool', plural: 'Tools', verb: 'What you hit with', icon: Hammer },
  arm: { name: 'Left arm', plural: 'Arms', verb: 'The last blow of a combo', icon: Hand },
  gun: { name: 'Shoulder', plural: 'Shoulder guns', verb: 'What you shoot', icon: Crosshair },
  head: { name: 'Head', plural: 'Headgear', verb: 'Always on', icon: HardHat },
  back: { name: 'Back', plural: 'Backs', verb: 'What soup does', icon: Backpack },
  legs: { name: 'Legs', plural: 'Legs', verb: 'How you dodge', icon: Footprints },
  device: { name: 'Gadget', plural: 'Gadgets', verb: 'A trick on a timer', icon: Plug },
};
export const GRADE: Record<Grade, string> = { issue: 'Standard issue', offbook: 'Off the books', oneoff: 'One of one' };
export const ROMAN = ['', 'I', 'II', 'III', 'IV'];
export const FLOOR: Record<FloorId, { name: string; sub: string }> = {
  0: { name: 'The landing', sub: 'Mezzanine' },
  1: { name: 'Residential', sub: 'Stairwells, courtyards, rain' },
  2: { name: 'Heating', sub: 'Pipes, coal, steam' },
  3: { name: 'The roofs', sub: 'Wind, snow, aerials' },
};

/** What a stat is called, and whether it reads as a percentage of something or as points of a chance. */
const STAT: Record<Stat, string> = {
  hp: 'health',
  speed: 'walking speed',
  guard: 'less damage taken',
  toolDmg: 'hit damage',
  toolSpeed: 'swing speed',
  reach: 'reach',
  finisherDmg: 'finisher damage',
  push: 'knockback',
  gunDmg: 'shot damage',
  gunSpeed: 'rate of fire',
  ammo: 'ammo carried',
  crit: 'chance of a critical hit',
  critDmg: 'critical damage',
  dodgeCd: 'faster dodge recharge',
  soupHeal: 'health from soup',
  soupCd: 'faster soup',
  deviceCd: 'faster gadgets',
  deviceDmg: 'gadget damage',
  luck: 'luck with drops',
  overtime: 'overtime earned',
  leech: 'healing from hits',
  lamp: 'lamp reach',
};
const MINUS: Partial<Record<Stat, string>> = { guard: 'more damage taken', dodgeCd: 'slower dodge recharge', soupCd: 'slower soup', deviceCd: 'slower gadgets' };
export interface ModLine {
  text: string;
  good: boolean;
}
export function modLines(...all: (Mods | undefined)[]): ModLine[] {
  const sum: Mods = {};
  for (const m of all) if (m) for (const k of Object.keys(m) as Stat[]) sum[k] = (sum[k] ?? 0) + (m[k] ?? 0);
  return (Object.keys(sum) as Stat[])
    .filter((k) => Math.abs(sum[k]!) >= 0.005)
    .map((k) => {
      const v = sum[k]!;
      const flip = v < 0 && MINUS[k];
      return { text: `${v < 0 && !flip ? '−' : '+'}${Math.round(Math.abs(v) * 100)}% ${flip || STAT[k]}`, good: v > 0 };
    });
}

const SHAPE: Record<SwingShape, string> = { sweep: 'Sweeps wide', jab: 'Punches straight', slam: 'Slams the ground', spin: 'Spins right round', grab: 'Grabs hold' };
const DODGE = { roll: 'Rolls', dash: 'Dashes', hop: 'Hops', skate: 'Skates', ram: 'Rams through' } as const;
const num = (n: number): string => String(Math.round(n * 10) / 10);
/** One line on how a thing works, made from its numbers, so two of a kind can be compared. */
export function how(d: ItemDef): string {
  if (d.tool) {
    const s = d.tool.swings;
    const pace = s.reduce((n, q) => n + q.end, 0) / s.length;
    return `${pace < 0.31 ? 'Quick' : pace < 0.44 ? 'Steady' : 'Slow and heavy'}. Reaches ${num(Math.max(...s.map((q) => q.reach)))} m.`;
  }
  if (d.arm) return `${SHAPE[d.arm.finisher.shape]} for ×${num(d.arm.finisher.dmg)} damage.`;
  if (d.gun) return `${num(d.gun.rate)} ${d.gun.lob ? 'lobs' : 'shots'} a second${(d.gun.count ?? 1) > 1 ? `, ${d.gun.count} at a time` : ''}. Holds ${d.gun.max}.`;
  if (d.back) return `Soup every ${num(d.back.cd ?? T.hero.soupCd)} s, for ${Math.round((d.back.heal ?? T.hero.soupHeal) * 100)}% of your health.`;
  if (d.legs) return `${DODGE[d.legs.dodge]} ${num(d.legs.dist)} m, back in ${num(d.legs.cd)} s${(d.legs.charges ?? 1) > 1 ? `. Stores ${d.legs.charges}` : ''}.`;
  if (d.device) return `Ready every ${num(d.device.cd)} s.`;
  return '';
}

export interface Versus {
  dir: 'up' | 'down' | 'same';
  /** "8 V stronger" */
  text: string;
  by: number;
}
export function versus(item: Item, worn: Item | null, bare = 12): Versus {
  const by = item.volts - (worn?.volts ?? bare);
  return { by, dir: by > 0 ? 'up' : by < 0 ? 'down' : 'same', text: by ? `${Math.abs(by)} V ${by > 0 ? 'stronger' : 'weaker'}` : 'Same volts' };
}
export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
/** A name short enough for a thumb button: the last words that fit. */
export function short(name: string, max = 9): string {
  const w = name.split(' ');
  let out = w.pop()!;
  while (w.length && `${w[w.length - 1]} ${out}`.length <= max) out = `${w.pop()} ${out}`;
  return out.length > max + 2 ? `${out.slice(0, max)}…` : out[0].toUpperCase() + out.slice(1);
}
