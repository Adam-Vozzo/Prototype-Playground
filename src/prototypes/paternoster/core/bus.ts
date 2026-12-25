/** Everything that happens, for whoever wants to draw it, sound it or count it. */
import type { Encounter, Foe, HitInfo, Item, Land, Prop, Slot, Stuff, Swing, Telegraph } from './types';

export interface Events {
  /** The hero's tool or arm starts moving / connects. */
  swing: { swing: Swing; finisher: boolean; stuff: Stuff };
  hit: HitInfo & { x: number; y: number; z: number; power: number; stuff: Stuff };
  /** A hit a shield or plating ate. */
  clang: { foe: Foe; x: number; z: number };
  kill: { foe: Foe; dx: number; dz: number; power: number };
  whiff: { x: number; z: number };
  shoot: { sound: string; x: number; z: number };
  dry: Record<string, never>; // out of ammo
  dodge: { kind: string; x: number; z: number };
  land: { x: number; z: number };
  step: { x: number; z: number; left: boolean; gait: string };
  soup: { x: number; z: number };
  device: { id: string; index: number };
  /** Something a gadget does after it's set off, or a tenant's throw: the lift lands, the tube fires. */
  gadget: { id: string; beat: string; x: number; z: number };
  denied: { what: 'soup' | 'device' | 'dodge' | 'coupons' };
  heroHurt: { amount: number; share: number; from: Foe | null };
  heroDown: { fuses: number };
  heroUp: Record<string, never>;
  wave: Record<string, never>;
  grade: { grade: number };
  foeSpawn: { foe: Foe };
  foeWake: { foe: Foe };
  /** A foe starts winding up: the audible half of a telegraph. */
  tell: { foe: Foe; kind: string };
  foeAct: { foe: Foe; kind: string };
  hype: { foe: Foe };
  drop: { item: Item | null; x: number; z: number };
  gotItem: { item: Item; better: boolean };
  got: { what: 'coupons' | 'ammo' | 'soup'; n: number; x: number; z: number };
  equip: { slot: Slot; index: number; item: Item | null };
  implant: { item: Item };
  scrap: { coupons: number; solder: number };
  smash: { prop: Prop; x: number; z: number; stuff: Stuff };
  knock: { prop: Prop; x: number; z: number; stuff: Stuff };
  open: { prop: Prop };
  use: { prop: Prop };
  gate: { shut: boolean; x: number; z: number };
  encounter: { enc: Encounter; state: 'live' | 'wave' | 'done' };
  boss: { foe: Foe; state: 'in' | 'phase' | 'dead'; phase: number };
  floor: { land: Land };
  floorDone: { land: Land; seconds: number };
  tenant: { id: string; name: string };
  say: { text: string; who?: string };
  toast: { text: string };
  mode: { mode: string };
  music: { cue: string };
  telegraph: { t: Telegraph };
}
type Fn<K extends keyof Events> = (e: Events[K]) => void;

export class Bus {
  private map = new Map<string, Set<(e: never) => void>>();
  on<K extends keyof Events>(k: K, fn: Fn<K>): () => void {
    let s = this.map.get(k);
    if (!s) this.map.set(k, (s = new Set()));
    s.add(fn as (e: never) => void);
    return () => s.delete(fn as (e: never) => void);
  }
  emit<K extends keyof Events>(k: K, e: Events[K]): void {
    this.map.get(k)?.forEach((fn) => (fn as Fn<K>)(e));
  }
  clear(): void {
    this.map.clear();
  }
}
