/** Every item and implant in the game, by id. */
import type { ImplantDef, ItemDef, Slot } from '../core/types';
import { ARMS } from './arms';
import { BACKS } from './backs';
import { DEVICES } from './devices';
import { GUNS } from './guns';
import { HEADS } from './heads';
import { IMPLANTS } from './implants';
import { LEGS } from './legs';
import { TOOLS } from './tools';

export const ITEMS: readonly ItemDef[] = [...TOOLS, ...ARMS, ...GUNS, ...HEADS, ...BACKS, ...LEGS, ...DEVICES];
const byId = new Map(ITEMS.map((d) => [d.id, d]));
export const itemDef = (id: string): ItemDef => {
  const d = byId.get(id);
  if (!d) throw new Error(`No such item: ${id}`);
  return d;
};
export const hasItem = (id: string): boolean => byId.has(id);
export const itemsFor = (slot: Slot): ItemDef[] => ITEMS.filter((d) => d.slot === slot);
const implants = new Map(IMPLANTS.map((d) => [d.id, d]));
export const implantDef = (id: string): ImplantDef | undefined => implants.get(id);
export const implantsFor = (slot: Slot): ImplantDef[] => IMPLANTS.filter((d) => d.slots.includes(slot));
export { IMPLANTS };

/** What you have when a slot is empty: your own tired parts. */
export const BARE = { tool: 'wrench', arm: 'mitt', gun: 'rivetgun', legs: 'boots' } as const;
