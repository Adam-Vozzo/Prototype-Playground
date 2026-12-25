/** Adds up everything you're wearing. */
import type { ArmSpec, BackSpec, GunSpec, Hooks, Item, ItemDef, LegsSpec, Mods, Stat, ToolSpec } from '../core/types';
import { BARE, implantDef, itemDef } from '../kit/registry';
import type { Profile, WornSlot } from './profile';

export class Wear {
  private sum: Mods = {};
  hooks: Hooks[] = [];
  tool!: ToolSpec;
  arm!: ArmSpec;
  gun!: GunSpec;
  legs!: LegsSpec;
  back: BackSpec = {};
  volts = { tool: 12, gun: 12, body: 12, device: 12 };
  /** Average, shown as your level. */
  total = 12;

  constructor(private p: Profile) {
    this.refresh();
  }
  item(slot: WornSlot): Item | null {
    const u = this.p.worn[slot];
    return u === null ? null : (this.p.bag.find((i) => i.uid === u) ?? null);
  }
  device(i: number): Item | null {
    const u = this.p.devices[i];
    return u === null || u === undefined ? null : (this.p.bag.find((x) => x.uid === u) ?? null);
  }
  /** The definition in use, falling back to your own parts. Null for a bare head or back. */
  def(slot: WornSlot): ItemDef | null {
    const it = this.item(slot);
    if (it) return itemDef(it.def);
    return slot === 'head' || slot === 'back' ? null : itemDef(BARE[slot]);
  }
  defOf(it: Item): ItemDef {
    return itemDef(it.def);
  }
  isWorn(uid: number): boolean {
    return Object.values(this.p.worn).includes(uid) || this.p.devices.includes(uid);
  }
  stat(s: Stat): number {
    return Math.max(0.1, 1 + (this.sum[s] ?? 0));
  }
  bonus(s: Stat): number {
    return this.sum[s] ?? 0;
  }

  refresh(): void {
    this.sum = {};
    this.hooks = [];
    const add = (m?: Mods) => {
      if (m) for (const k of Object.keys(m) as Stat[]) this.sum[k] = (this.sum[k] ?? 0) + (m[k] ?? 0);
    };
    const wear = (it: Item | null, d: ItemDef | null) => {
      if (!d) return;
      add(d.mods);
      add(d.trait?.mods);
      if (d.trait?.hooks) this.hooks.push(d.trait.hooks);
      for (const s of it?.sockets ?? []) {
        if (!s.pick || !s.tier) continue;
        const im = implantDef(s.pick);
        if (!im) continue;
        add(im.mods?.(s.tier));
        const h = im.hooks?.(s.tier);
        if (h) this.hooks.push(h);
      }
    };
    const slots: WornSlot[] = ['tool', 'arm', 'gun', 'head', 'back', 'legs'];
    for (const s of slots) wear(this.item(s), this.def(s));
    for (let i = 0; i < 3; i++) {
      const it = this.device(i);
      if (it) wear(it, itemDef(it.def));
    }
    this.tool = this.def('tool')!.tool!;
    this.arm = this.def('arm')!.arm!;
    this.gun = this.def('gun')!.gun!;
    this.legs = this.def('legs')!.legs!;
    this.back = this.def('back')?.back ?? {};
    const v = (s: WornSlot) => this.item(s)?.volts ?? 12;
    this.volts.tool = (v('tool') * 2 + v('arm')) / 3;
    this.volts.gun = v('gun');
    this.volts.body = (v('head') + v('back') + v('legs') + v('arm')) / 4;
    const dv = [0, 1, 2].map((i) => this.device(i)?.volts).filter((n): n is number => n !== undefined);
    this.volts.device = dv.length ? Math.max(...dv) : 12;
    this.total = Math.round((v('tool') + v('arm') + v('gun') + v('head') + v('back') + v('legs')) / 6);
  }
}
