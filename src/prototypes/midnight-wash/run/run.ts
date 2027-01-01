import { clamp, hash, Rng } from '../core/rng';
import type { CarStats, LegSpec, Mods, SimEvent } from '../core/types';
import { neutral } from '../sim/mods';
import { BASE_STATS, Sim, type RivalSkill, type RoutePlan } from '../sim/sim';
import { actOf, CARGO, type Cargo, inFog, legNo, LEGS, Night, PLACES } from './night';
import { CHATS, type Chat, FRIENDS, GOODNIGHT, HOME, type Page, STILL, STRANGER, THANKS } from './pager';
import { HABITS, type Part, partById, PARTS, type Perks, PERKS, PRICE, type Slot, SLOTS, type Tag } from './parts';
import { type Rival, rivalById, RIVALS } from './rivals';
import { CAR_STATS, CARS, type Save } from './save';
import { type Blow, blow } from './wreck';

export { legSpec } from './night';

/** Something worth telling the driver. The UI empties `run.said` every frame. */
export type Moment =
  | { t: 'say'; who: Rival; line: string }
  | { t: 'page'; page: Page }
  | { t: 'cash'; n: number; why: string }
  | { t: 'note'; text: string; tone?: 'good' | 'bad' }
  | { t: 'stakes'; stakes: Stakes }
  /** A duel's over: who, how, and if you lost, what they're driving off with. */
  | { t: 'verdict'; who: Rival; won: boolean; part?: Part; cash?: number }
  /** Said once, on the first night. */
  | { t: 'goal' };

export interface Stakes { rival: Rival; /** How far down they start, in per cent, because you know them; and how much more you win for a streak. */ down: number; bonus: number; theirs: Part[]; /** What they want of yours, named up front so you can decide not to flash. */ yours: Part | null; cash: number }
export interface ShopItem { id: 'patch' | 'full' | 'coolant' | 'coffee' | 'rumour' | 'more'; name: string; does: string; price: number; sold: boolean }
export interface Shop { parts: { part: Part; price: number; sold: boolean }[]; items: ShopItem[]; chat: Chat; rumours: string[]; seed: number }
export interface Ending { how: 'dawn' | 'wrecked' | 'boss'; by?: Rival; at: string; /** What did it. */ blow?: Blow }
/** Where you went, for the map on the last page. */
export interface Trail { spec: LegSpec; pts: [number, number][]; mark?: 'win' | 'lose' | 'rest' | 'cargo' | 'caught' }

export interface Loadout { car: string; /** How well you know how each person drives, from other nights: 1 for every race, won or lost. */ known?: Record<string, number>; /** How often you've beaten each person. */ bested?: Record<string, number>; /** Welds on the car from other nights. */ welds?: number; glove?: string; seenSunrise?: boolean; first?: boolean; /** The road behind the title: nothing to tell, nothing to keep. */ calm?: boolean }

/** A night put down at a fork or a rest stop, to be picked up later. Plain data: it goes in storage. */
export interface Kept {
  v: 1; seed: number; with: Loadout; leg: string; /** That road's rival has been dealt with, one way or the other. */ raced: boolean; clock: number; body: number; nerve: number; heat: number; cash: number; parts: string[]; got: string[]; beaten: string[]; lostTo: string[]; metNow: string[]; weak: string[]; rumoured: string[];
  row: number; near: number; bestChain: number; hits: number; km: number; delivered: number; earned: number; legsDone: number; seconds: number; buffs: { stats?: Partial<CarStats>; mods?: Partial<Mods> }[]; trail: { id: string; pts: [number, number][]; mark?: Trail['mark'] }[];
}

/** What's gone wrong since the night was last written down. It sticks: putting the game away mustn't mend a car or win back a race. */
export interface Worn { leg: string; body: number; cash: number; cargo: number; /** Who you were racing, and the spirit you had left. */ id: string; you: number }

/** A whole night is a lot of knocks for one car. */
const TOUGH = 1;
/** What each boss gives away to somebody they keep sending home: m/s flat out, cornering, share of spirit. */
const EASE = [{ top: 5, corner: 0.12, spirit: 0.55 }, { top: 7, corner: 0.26, spirit: 0.6 }, { top: 7, corner: 0.2, spirit: 0.65 }];
/** How much of that a stranger gets, and how much more for every time you've lost to them and not won since. */
const STRANGERS = [0.5, 0.4, 0.15], LESSON = [0.42, 0.5, 0.7];
/** × a rival's cornering by place: nobody's that good up on the pass, and everybody knows the loop. */
const HOME_ROAD = { bayshore: 1, inner: 1.035, coast: 1, touge: 0.95 };
/** Each wreck, the tow truck driver welds something back on better than it was. */
export const WELDS = 4, WELD = 0.08;

/** One night: what you drive, what you carry, who you've met, and what's around the next corner. No drawing, no clock of its own. */
export class Run {
  plan: RoutePlan;
  readonly night: Night;
  readonly car: string;
  cash = 3000;
  /** Ids of fitted parts, oldest first. */
  parts: string[] = [];
  private buffs: { stats?: Partial<CarStats>; mods?: Partial<Mods> }[] = [];
  /** Everything the driver should hear about, oldest first. */
  said: Moment[] = [];
  stakes: Stakes | null = null;
  reward: Stakes | null = null;
  shop: Shop | null = null;
  cargo: Cargo | null = null;
  ended: Ending | null = null;
  legsDone = 0;
  trail: Trail[] = [];
  beaten: string[] = []; lostTo: string[] = []; metNow: string[] = [];
  got: string[] = [];
  near = 0; bestChain = 0; hits = 0; km = 0; delivered = 0; earned = 0; seconds = 0;
  rumoured = new Set<string>();
  private legHits = 0; private pageAt = 0; private quietFor = 0; private lastS = 0; private spoke = 0; private meet: { r: Rival; at: number } | null = null;
  private open_ = new Map<string, Stakes>();
  private racing = ''; private raced = '';
  /** Something was won or lost that has to be written down now. */
  news = false;
  /** The race you walked out of starts where you left it. */
  sore: { id: string; you: number } | null = null;
  /** Who you'll meet on the very first road isn't news until you can see them. */
  private ahead: Stakes | null = null;
  private struck: Blow | null = null; private speedWas = 0; private bodyWas = 0;
  /** A picked-up night starts its road from nothing, so the map turns what follows to fit what came before. */
  private fit_ = { cos: 1, sin: 0, x: 0, z: 0 };
  private weak = new Set<string>();
  private rng: Rng;

  constructor(readonly seed: number, readonly with_: Loadout = { car: 'hachi' }) {
    this.car = with_.car;
    this.rng = new Rng(hash('run', seed));
    this.night = new Night(seed, with_.first ? 'first' : with_.calm ? 'plain' : 'any'); this.plan = this.night;
    if (with_.glove && partById(with_.glove)) this.parts.push(with_.glove);
  }

  // ───────── what you're driving ─────────

  fitted(): Part[] { return this.parts.map((p) => partById(p)!).filter(Boolean); }
  /** How many fitted parts carry each tag. Three make a habit. */
  tags(): Map<Tag, number> { const m = new Map<Tag, number>(); for (const p of this.fitted()) for (const t of p.tags) m.set(t, (m.get(t) ?? 0) + 1); return m; }
  habits(): Tag[] { return [...this.tags()].filter(([, n]) => n >= 3).map(([t]) => t); }
  private sources(): { stats?: Partial<CarStats>; mods?: Partial<Mods>; perks?: Partial<Perks> }[] { return [(CAR_STATS[this.car] ?? {}) as object, ...this.fitted(), ...this.habits().map((t) => HABITS[t]), ...this.buffs]; }
  stats(): CarStats {
    const out = { ...BASE_STATS, fragile: BASE_STATS.fragile * TOUGH * (this.with_.first ? 0.85 : 1) * (1 - WELD * Math.min(WELDS, this.with_.welds ?? 0)) }, sum: Partial<Record<keyof CarStats, number>> = {};
    for (const s of this.sources()) for (const [k, v] of Object.entries(s.stats ?? {})) sum[k as keyof CarStats] = (sum[k as keyof CarStats] ?? 1) + v - 1;
    for (const [k, v] of Object.entries(sum)) out[k as keyof CarStats] *= Math.max(0.3, v);
    return out;
  }
  mods(): Mods {
    const base = neutral(), out = neutral();
    for (const s of this.sources()) for (const [k, v] of Object.entries(s.mods ?? {})) out[k as keyof Mods] += v - base[k as keyof Mods];
    for (const k of Object.keys(out) as (keyof Mods)[]) if (base[k] === 1) out[k] = Math.max(0.1, out[k]);
    if (inFog(this.leg)) out.nearNerve *= 1.5;
    return out;
  }
  perks(): Perks {
    const out = { ...PERKS };
    for (const s of this.sources()) for (const [k, v] of Object.entries(s.perks ?? {})) out[k as keyof Perks] += v - PERKS[k as keyof Perks];
    return out;
  }
  /** What has to come off for this to go on: nothing if there's room. In the cabin, the plainest thing goes. */
  comesOff(part: Part): Part | null {
    const there = this.fitted().filter((p) => p.slot === part.slot);
    if (there.length < SLOTS[part.slot].room) return null;
    return there.reduce((a, b) => (b.tier < a.tier ? b : a));
  }
  /** Scrap price of a part you take off. */
  scrap(part: Part): number { return Math.round(PRICE[part.tier] * 0.4 / 500) * 500; }
  fit(part: Part, off = this.comesOff(part)): void {
    const before = new Set(this.habits());
    if (off) { this.parts = this.parts.filter((p) => p !== off.id); this.cash += this.scrap(off); }
    this.parts.push(part.id); this.got.push(part.id);
    for (const t of this.habits()) if (!before.has(t)) this.said.push({ t: 'note', text: `New habit: ${HABITS[t].name}. ${HABITS[t].does}`, tone: 'good' });
  }

  // ───────── who's out there ─────────

  /** What you've learnt about a boss, 0 to 1: every loss teaches you something for good. */
  private mercy(r: Rival): number {
    if (!r.boss) return 0;
    const won = this.with_.bested?.[r.id] ?? 0, lost = (this.with_.known?.[r.id] ?? 0) - won;
    return clamp(STRANGERS[r.boss - 1]! * Math.max(0, 1 - won / 4) + LESSON[r.boss - 1]! * lost, 0, 1);
  }
  /** Races won in a row tonight. From the third on, people have heard about you, and from act two they come prepared. */
  row = 0;
  get heard(): number { return this.act === 1 ? 0 : clamp(this.row - 2, 0, 5); }
  /** Share of spirit somebody starts without, because you've raced them before: what the card and the book say. */
  static down(id: string, known: number, bested: number): number {
    const r = rivalById(id), run = new Run(1, { car: 'hachi', calm: true, known: { [id]: known }, bested: { [id]: bested } }), new_ = new Run(1, { car: 'hachi', calm: true });
    return r ? Math.max(0, Math.round(100 * (1 - run.rival(id).spirit / new_.rival(id).spirit))) : 0;
  }
  rival(id: string): RivalSkill {
    const r = rivalById(id), act = r.boss ?? this.act, d = r.drive, has = (t: Tag): number => (r.tags.includes(t) ? 1 : 0), ease = this.mercy(r), E = EASE[act - 1]!;
    const heard = this.heard, mist = inFog(this.leg) ? 1 : 0 /* they can't see either */, top = 56 + d.pace * 6 + (act - 1) * 1.6 - ease * E.top + heard * 0.6 - mist * 2.6, rough = d.rough * (1 - ease * 0.4);
    return {
      id, top, corner: (0.84 + d.corner * 0.2 + (act - 1) * 0.02 - ease * E.corner + heard * 0.014) * HOME_ROAD[this.leg.place] * (1 - mist * 0.04), nerve: 0.25 + has('boost') * 0.35 + has('nerve') * 0.2 + act * 0.05,
      spirit: Math.round((r.boss ? [78, 80, 102][act - 1]! : 74 + act * 8) * (this.with_.first ? 0.89 : 1) * (this.weak.has(id) ? 0.8 : 1) * (1 - ease * E.spirit) * (1 + heard * 0.11) * (1 - (r.boss ? 0.06 : 0.08) * Math.min(3, this.with_.known?.[id] ?? 0))),
      aggression: rough, blocks: rough * 0.8, line: d.corner, slides: has('slide') * 0.8 + 0.05, drafts: has('draft') * 0.8 + 0.1, cool: d.nerve, tunnels: has('tunnel'),
      rain: has('rain') ? 1.08 : 0.94, tight: r.places[0] === 'touge' ? 1.06 : 1,
      ...(r.boss && { rounds: r.boss === 3 ? 3 : 2, next: [{ aggression: Math.min(1, rough + 0.25), nerve: 0.7 - ease * 0.25, top: top + 1.2 }, { aggression: Math.min(1, d.rough + 0.35), nerve: 0.95, top: top + 2, slides: 0.4 }].slice(0, r.boss === 3 ? 2 : 1) }),
    };
  }
  get leg(): LegSpec { return this.trail[this.trail.length - 1]?.spec ?? this.night.first; }
  get legNo(): number { return legNo(this.leg.id); }
  get act(): 1 | 2 | 3 { return actOf(Math.min(LEGS, this.legNo)); }

  /** Three things off their car, leaning towards what they're about. The same three every time you look. */
  private offer(r: Rival, act: number): Part[] {
    const rng = new Rng(hash(r.id, this.seed)), tiers = r.boss ? [2, r.boss === 1 ? 2 : 3, 3] : act === 1 ? [1, 1, 2] : act === 2 ? [rng.chance(0.5) ? 1 : 2, 2, rng.chance(0.4) ? 3 : 2] : [2, 2, 3];
    const out: Part[] = [];
    tiers.forEach((tier, i) => {
      const free = PARTS.filter((p) => p.tier === tier && !this.parts.includes(p.id) && !out.includes(p) && !out.some((o) => o.slot === p.slot && p.slot !== 'cabin')), like = free.filter((p) => p.tags.some((t) => r.tags.includes(t)));
      const from = i < 2 && like.length ? like : free.length ? free : PARTS.filter((p) => !out.includes(p) && !this.parts.includes(p.id));
      out.push(rng.pick(from));
    });
    return out;
  }
  /** What a road is worth, for the map and the regulars' talk; `tag` is only what the gantry over the road can't say. Works for any leg, driven or not. */
  worth(spec: LegSpec): { what: string; get: string; tag: string } {
    const w = this.what(spec); return inFog(spec) ? { ...w, get: `${w.get}. Fog, near misses pay double` } : w;
  }
  private what(spec: LegSpec): { what: string; get: string; tag: string } {
    const act = actOf(legNo(spec.id)), who = spec.rival ? rivalById(spec.rival) : null;
    switch (spec.kind) {
      case 'boss': return { what: who!.name, get: 'Win, or go home', tag: `Boss: ${who!.name}` };
      case 'duel': return { what: who!.name, get: `Win a part and ¥${yen(this.prize(act))}`, tag: `Duel: ${who!.name}` };
      case 'courier': { const c = cargoFor(spec); return { what: 'Delivery', get: `${cap(c.name)}. ¥${yen(this.pay(c, spec))}`, tag: `Delivery: ¥${yen(this.pay(c, spec))}` }; }
      case 'patrol': return { what: 'Police about', get: 'Near misses pay triple', tag: 'Police: pays x3' };
      case 'parking': return { what: 'Rest area', get: 'Repairs, parts, a sit down', tag: 'Rest: repairs, parts' };
      default: return { what: 'Quiet road', get: 'Arrive unmarked, mend 15 body', tag: 'Quiet: mends 15' };
    }
  }
  private prize(act: number): number { return 5000 + act * 2000; }
  private pay(c: Cargo, spec: LegSpec): number { const n = legNo(spec.id); return Math.round((c.pay * (0.8 + actOf(n) * 0.2) * (n === 1 ? 0.7 : 1)) / 500) * 500; } // tonight's first road is a short hop

  private stake(id: string): Stakes {
    const r = rivalById(id), want = this.fitted().map((p) => ({ p, k: p.tier + (p.tags.some((t) => r.tags.includes(t)) ? 1.5 : 0) })).sort((a, b) => b.k - a.k)[0]?.p ?? null;
    return { rival: r, down: Run.down(id, this.with_.known?.[id] ?? 0, this.with_.bested?.[id] ?? 0), bonus: this.heard * 1500, theirs: this.offer(r, this.act), yours: r.boss ? null : want, cash: want || r.boss ? 0 : Math.min(this.cash, 5000) };
  }

  // ───────── what happens ─────────

  private earn(n: number, why: string): void { const v = Math.round((n * this.perks().cash) / 10) * 10; if (v <= 0) return; this.cash += v; this.earned += v; this.said.push({ t: 'cash', n: v, why }); }
  private speak(r: Rival, lines: string[]): void { if (lines.length) this.said.push({ t: 'say', who: r, line: this.rng.pick(lines) }); }

  /** Everything the sim just told us. Call after each `advance`, before reading `reward`, `shop` or `ended`. */
  handle(sim: Sim, e: SimEvent): void {
    const perks = this.perks(), leg = sim.leg.spec;
    switch (e.t) {
      case 'leg': this.arrive(sim, e.leg); break;
      case 'near': {
        this.near++; this.bestChain = Math.max(this.bestChain, e.chain);
        this.earn((110 + Math.min(e.chain, 8) * 45) * perks.nearCash * (leg.kind === 'patrol' ? 3 : 1) * (inFog(leg) ? 2 : 1), 'near');
        break;
      }
      case 'wall': case 'bump': this.struck = blow(sim, e, this.speedWas, this.bodyWas); if (e.power > 0.08) { this.hits++; this.legHits++; if (perks.hitCash) this.earn(perks.hitCash, 'invoice'); } break;
      case 'duel': {
        const r = rivalById(e.rival);
        if (e.phase === 'start') { if (this.sore?.id === r.id) sim.duel.you = Math.min(sim.duel.you, this.sore.you); this.sore = null; this.racing = r.id; this.meet = null; this.speak(r, r.say.start); }
        else this.settle(r, e.phase === 'win', sim);
        break;
      }
      case 'pass': { const r = this.racing ? rivalById(this.racing) : null; if (r && sim.duel.on && this.seconds - this.spoke > 9) { this.spoke = this.seconds; this.speak(r, e.you ? r.say.behind : r.say.ahead); } break; }
      case 'police': if (e.phase === 'caught') {
        const fine = Math.min(this.cash, Math.max(3000, Math.round((this.cash * 0.4) / 100) * 100)); this.cash -= fine;
        this.said.push({ t: 'note', text: `Pulled over. ¥${yen(fine)} fine, and a talking-to.`, tone: 'bad' }); this.mark('caught');
      } break;
      case 'wrecked': this.end({ how: 'wrecked', at: leg.id, ...(this.struck && { blow: this.struck }) }); break;
      default:
    }
  }
  private mark(m: NonNullable<Trail['mark']>): void { const t = this.trail[this.trail.length - 1]; if (t) t.mark = m; }

  private settle(r: Rival, won: boolean, sim: Sim): void {
    if (this.racing !== r.id) return;
    this.racing = ''; this.raced = r.id; this.news = true;
    const at = this.open_.get(r.id) ?? this.stake(r.id); this.open_.delete(r.id); if (this.stakes?.rival === r) this.stakes = null;
    this.mark(won ? 'win' : 'lose');
    if (won) {
      this.beaten.push(r.id); this.row++; sim.grant({ body: r.boss ? 40 : 12 }); this.earn(this.prize(this.act) * (r.boss ? 2 : 1) + at.bonus, 'win');
      if (r.boss !== 3) this.reward = at;
      this.said.push({ t: 'verdict', who: r, won });
    } else {
      this.lostTo.push(r.id); this.row = 0;
      if (r.boss) { this.said.push({ t: 'verdict', who: r, won }); this.end({ how: 'boss', by: r, at: this.leg.id }); return; }
      if (at.yours && this.parts.includes(at.yours.id)) { this.parts = this.parts.filter((p) => p !== at.yours!.id); this.said.push({ t: 'verdict', who: r, won, part: at.yours }); }
      else { const c = Math.min(this.cash, at.cash); this.cash -= c; this.said.push({ t: 'verdict', who: r, won, cash: c }); }
    }
    this.speak(r, won ? r.say.beaten : r.say.won);
  }

  private arrive(sim: Sim, spec: LegSpec): void {
    const mist = this.trail.length > 0 && inFog(this.leg);
    // Finish off the road just driven.
    const was = this.trail[this.trail.length - 1], again = was?.spec.id === spec.id;
    if (was && was.spec.id !== spec.id) {
      this.legsDone++;
      const late = this.racing;
      if (late && (spec.kind === 'parking' || legNo(spec.id) > LEGS)) {
        // The road ran out: whoever has more spirit left.
        const D = sim.duel, won = D.round >= D.rounds && D.you >= (D.them / Math.max(1, sim.foe?.skill.spirit ?? 100)) * 100;
        D.on = false; if (sim.foe) { sim.foe.mood = won ? 'done' : 'gone'; sim.foe.since = 0; }
        sim.events.push({ t: 'duel', phase: won ? 'win' : 'lose', rival: late });
        this.said.push({ t: 'note', text: won ? 'Out of road. You had more left.' : 'Out of road. They had more left.' });
      }
      // Bosses don't chase. If you never turned up, that's an answer.
      if (was.spec.kind === 'boss' && !this.beaten.includes(was.spec.rival!) && !late) { this.end({ how: 'boss', by: rivalById(was.spec.rival!), at: was.spec.id }); return; }
      if (was.spec.kind === 'courier' && this.cargo) {
        const h = sim.cargo.health > 0 ? sim.cargo.health / 100 : 0, full = this.pay(this.cargo, was.spec);
        if (h > 0.05) { if (h >= 0.8) this.delivered++; this.said.push({ t: 'note', text: h >= 0.95 ? `Delivered ${this.cargo.name}. Not a mark on it.` : h >= 0.6 ? `Delivered ${this.cargo.name}. Slightly rearranged.` : `Delivered most of ${this.cargo.name}.`, tone: 'good' }); this.earn(full * h * (h >= 0.95 ? 1.25 : 1), 'delivery'); was.mark = 'cargo'; }
        else this.said.push({ t: 'note', text: 'Nothing left to deliver. You say sorry to a doorbell.', tone: 'bad' });
      }
      if (was.spec.kind === 'cruise' && !this.legHits && legNo(was.spec.id) > 1) { sim.grant({ body: 15 }); this.said.push({ t: 'note', text: 'Not a scratch. Mended 15 body.', tone: 'good' }); }
    }
    this.cargo = null; this.legHits = 0; this.quietFor = 0; this.pageAt = 0; this.lastS = 0;
    const pts: [number, number][] = [], D = sim.leg.data;
    for (let i = 0; i < sim.leg.count; i += 12) pts.push([D[i * 8]!, D[i * 8 + 2]!]);
    if (again) {
      const [a, b] = was.pts, [c, d] = pts; // the same road, drawn from a different start
      if (a && b && c && d) { const g = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(d[1] - c[1], d[0] - c[0]), cos = Math.cos(g), sin = Math.sin(g); this.fit_ = { cos, sin, x: a[0] - (c[0] * cos - c[1] * sin), z: a[1] - (c[0] * sin + c[1] * cos) }; }
    } else { const f = this.fit_; this.trail.push({ spec, pts: pts.map(([x, z]) => [x * f.cos - z * f.sin + f.x, x * f.sin + z * f.cos + f.z]) }); }
    if (spec.id === '0' && this.with_.first && !again) this.said.push({ t: 'goal' });
    if (spec.id === '0' && spec.kind === 'patrol' && !again) this.beat(sim, spec);
    if (inFog(spec) !== mist || inFog(spec)) sim.fit(this.stats(), this.mods());
    if (inFog(spec)) this.said.push({ t: 'note', text: 'Fog. Near misses pay double, and nobody else can see either.' });
    if (spec.kind === 'courier') { this.cargo = cargoFor(spec); this.said.push({ t: 'note', text: `On the passenger seat: ${this.cargo.name}.` }); }
    if (spec.rival) {
      this.stakes = this.stake(spec.rival); this.open_.set(spec.rival, this.stakes); if (!this.metNow.includes(spec.rival)) this.metNow.push(spec.rival);
      if (spec.id === '0') this.ahead = this.stakes; else this.introduce(this.stakes, 3.2);
    } else { this.stakes = null; this.meet = null; }
    if (spec.kind === 'parking') { this.shop = this.open(spec); this.mark('rest'); }
      }

  /** The night opens with the police about: the first of them is already in sight. */
  private beat(sim: Sim, spec: LegSpec): void {
    for (let g = 400; g < 490; g += 15) { if (sim.traffic.some((t) => t.dir > 0 && Math.abs(t.s - sim.car.s - g) < 20)) continue; const v = spec.twoWay ? 15 : 22; Object.assign(sim.put(g, 0, 'police') ?? {}, { like: v, vs: v, speed: v }); return; }
  }
  private introduce(s: Stakes, wait: number): void { this.said.push({ t: 'stakes', stakes: s }); this.meet = { r: s.rival, at: this.seconds + wait }; }

  // ───────── putting the night down ─────────

  /** Between races there's nothing to lose by stopping. In one, you'd be walking out on it. */
  get settled(): boolean { return !this.racing && !this.reward && !this.ended && !this.with_.calm; }
  pack(sim: Sim): Kept {
    const c = sim.car;
    return {
      v: 1, seed: this.seed, with: this.with_, leg: this.leg.id, raced: !!this.leg.rival && this.raced === this.leg.rival, clock: this.leg.clock, body: c.body, nerve: c.nerve, heat: c.heat, cash: this.cash, parts: this.parts, got: this.got, beaten: this.beaten, lostTo: this.lostTo, metNow: this.metNow, weak: [...this.weak], rumoured: [...this.rumoured],
      row: this.row, near: this.near, bestChain: this.bestChain, hits: this.hits, km: this.km, delivered: this.delivered, earned: this.earned, legsDone: this.legsDone, seconds: this.seconds, buffs: this.buffs, trail: this.trail.map((t) => ({ id: t.spec.id, pts: t.pts.map(([x, z]) => [Math.round(x), Math.round(z)]), ...(t.mark && { mark: t.mark }) })),
    };
  }
  worn(sim: Sim): Worn { const D = sim.duel; return { leg: this.leg.id, body: Math.max(1, Math.floor(sim.car.body)), cash: this.cash, cargo: sim.cargo.on ? Math.floor(sim.cargo.health) : 100, id: D.on ? this.racing : '', you: D.on ? Math.ceil(D.you / 5) * 5 : 100 }; }
  /** The night as it was at the start of that road, or null if what's in storage no longer makes sense. */
  static unpack(k: Kept): Run | null {
    try {
      if (k.v !== 1 || !CARS.some((c) => c.id === k.with.car) || k.parts.some((p) => !partById(p)) || ![k.body, k.nerve, k.heat, k.cash, k.km, k.earned, k.row].every(Number.isFinite) || k.body <= 0) return null;
      const run = new Run(k.seed, k.with), trail: Trail[] = [];
      for (const t of k.trail) { const spec = run.night.spec(t.id); if (!spec || !t.pts.every((p) => p.length === 2 && p.every(Number.isFinite))) return null; trail.push({ spec, pts: t.pts, ...(t.mark && { mark: t.mark }) }); }
      const here = trail[trail.length - 1]?.spec; if (!here || here.id !== k.leg) return null;
      for (const id of [...k.beaten, ...k.lostTo, ...k.metNow, ...k.weak]) if (!RIVALS.some((r) => r.id === id)) return null;
      run.parts = [...k.parts]; run.got = [...k.got]; run.beaten = [...k.beaten]; run.lostTo = [...k.lostTo]; run.metNow = [...k.metNow]; run.weak = new Set(k.weak); run.rumoured = new Set(k.rumoured); run.buffs = [...k.buffs];
      run.cash = k.cash; run.row = k.row; run.near = k.near; run.bestChain = k.bestChain; run.hits = k.hits; run.km = k.km; run.delivered = k.delivered; run.earned = k.earned; run.legsDone = k.legsDone; run.seconds = k.seconds; run.trail = trail;
      if (k.raced) run.raced = here.rival ?? '';
      run.plan = { first: k.raced ? { ...here, rival: undefined } : here, after: (id) => run.night.after(id) };
      return run;
    } catch { return null; }
  }

  /** Every frame while driving, after the events. */
  update(sim: Sim, dt: number): void {
    this.seconds += dt; this.speedWas = sim.car.speed; this.bodyWas = sim.car.body;
    if (this.ahead && sim.rival && Sim.along(sim.rival) - Sim.along(sim.car) < 190) { this.introduce(this.ahead, 2.4); this.ahead = null; }
    if (this.legNo > LEGS && !this.ended) this.end({ how: 'dawn', at: this.leg.id });
    const s = sim.car.s, moved = Math.max(0, s - this.lastS); this.lastS = s; this.km += moved / 1000;
    const perKm = this.perks().kmCash; if (perKm && Math.floor(this.km) !== Math.floor(this.km - moved / 1000)) this.earn(perKm, 'meter');
    if (this.meet && this.seconds > this.meet.at) { this.speak(this.meet.r, this.meet.r.say.meet); this.meet = null; }
    // The pager goes when things are calm.
    this.quietFor = sim.duel.on ? 0 : this.quietFor + dt;
    const n = this.legNo;
    if (this.pageAt !== n && this.quietFor > (n === 1 ? this.with_.first ? 30 : 11 : 7) && s > 300) {
      this.pageAt = n;
      const page = this.with_.seenSunrise ? this.pick(FRIENDS[n], n) : n === 1 && !this.with_.first ? this.pick(STILL, n) : STRANGER[n];
      if (page) this.said.push({ t: 'page', page });
    }
  }
  private pick(list: Page[] | undefined, n: number): Page | undefined { return list?.[hash(`page${n}`, this.seed) % list.length]; }

  private end(e: Ending): void {
    if (this.ended) return;
    this.ended = e; this.reward = null; this.shop = null;
    if (e.how === 'dawn') this.said.push({ t: 'page', page: this.with_.seenSunrise ? HOME : THANKS });
    else this.said.push({ t: 'page', page: GOODNIGHT });
  }

  // ───────── at the parking area ─────────

  /** What's in the van: something that suits you, something else, something you can't quite afford. */
  private stock(seed: number, act: number, not: string[]): Shop['parts'] {
    const rng = new Rng(hash('shop', seed)), perks = this.perks(), price = (n: number): number => Math.round((n * perks.price) / 100) * 100;
    const tiers = act === 1 ? [1, 1, 2] : act === 2 ? [1, 2, 3] : [2, 2, 3], parts: Shop['parts'] = [];
    for (const tier of tiers) {
      const free = PARTS.filter((p) => p.tier === tier && !not.includes(p.id) && !this.parts.includes(p.id) && !parts.some((x) => x.part === p || x.part.slot === p.slot)); if (!free.length) continue;
      const mine = this.tags(), warm = free.filter((p) => p.tags.some((t) => (mine.get(t) ?? 0) > 0));
      const part = rng.pick(parts.length === 0 && warm.length ? warm : free); parts.push({ part, price: price(PRICE[tier as 1 | 2 | 3] * rng.range(0.85, 1.1)), sold: false });
    }
    return parts;
  }
  private open(spec: LegSpec): Shop {
    const act = actOf(legNo(spec.id)), perks = this.perks(), price = (n: number): number => Math.round((n * perks.price) / 100) * 100;
    const chats = CHATS.filter((c) => c.act === act && !(c.first && this.with_.seenSunrise));
    return {
      parts: this.stock(spec.seed, act, []), chat: new Rng(hash('chat', spec.seed)).pick(chats), rumours: [], seed: spec.seed,
      items: [
        { id: 'patch', name: 'Hammer and tape', does: 'Mends 35 body', price: price(4000), sold: false },
        { id: 'full', name: 'Proper bodywork', does: 'All the way back', price: price(11000), sold: false },
        { id: 'coolant', name: 'Blue coolant', does: 'Cools 25% faster until sunrise', price: price(4500), sold: false },
        { id: 'coffee', name: 'Hot coffee, too sweet', does: 'Leave with nerve full, hold 20% more', price: price(1800), sold: false },
        { id: 'rumour', name: 'A word with the regulars', does: 'What’s on the next roads, and how to get at the next boss', price: price(2500), sold: false },
        { id: 'more', name: 'Look behind the spare wheel', does: 'Swaps what’s in the van for three other parts', price: price(3500), sold: false },
      ],
    };
  }
  /** Buys an item or a part at the open shop. Returns what it did, or '' if it couldn't. */
  buy(id: string, sim: Sim): string {
    const shop = this.shop; if (!shop) return '';
    const p = shop.parts.find((x) => x.part.id === id);
    if (p) { if (p.sold || p.price > this.cash) return ''; this.cash -= p.price; p.sold = true; this.fit(p.part); sim.fit(this.stats(), this.mods()); return `${p.part.name}, fitted.`; }
    const it = shop.items.find((x) => x.id === id); if (!it || it.sold || it.price > this.cash) return '';
    this.cash -= it.price; it.sold = true;
    if (id === 'patch') { sim.grant({ body: 35 }); return 'Mended 35 body.'; }
    if (id === 'full') { sim.grant({ body: 999 }); return 'Good as new. Better, in places.'; }
    if (id === 'coolant') { this.buffs.push({ stats: { cooling: 1.25 } }); sim.fit(this.stats(), this.mods()); return 'Cools 25% faster until sunrise.'; }
    if (id === 'more') { shop.parts = this.stock(shop.seed + 1, this.act, shop.parts.map((x) => x.part.id)); return 'He moves a blanket. There’s more.'; }
    if (id === 'coffee') { this.buffs.push({ stats: { nerveMax: 1.2 } }); sim.fit(this.stats(), this.mods()); sim.grant({ nerve: 999 }); return 'Nerve full. Hands slightly shaking.'; }
    const boss = RIVALS.find((r) => r.boss === this.act)!; this.weak.add(boss.id);
    const here = this.leg.id;
    for (const a of this.night.after(here)) { this.rumoured.add(a.id); for (const b of this.night.after(a.id)) this.rumoured.add(b.id); }
    shop.rumours = [`${boss.name} starts with 20% less spirit. ${WEAK[boss.id]}`, ...this.night.after(here).map((a, i) => `${i ? 'Right' : 'Left'}: ${PLACES[a.place].sign[1].toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}. ${this.worth(a).what}${a.weather.rain > 0.2 ? ', in the rain' : ''}.`)];
    return 'You buy a round. People talk.';
  }
  /** Back on the road: rested, cooled down, a bit straighter. */
  leaveShop(sim: Sim): void { sim.grant({ heat: -999, body: 8 }); this.shop = null; }

  /** Take one of theirs, or the money. */
  choose(part: Part | null, sim: Sim): void {
    if (!this.reward) return;
    this.reward = null;
    if (part) { this.fit(part); sim.fit(this.stats(), this.mods()); } else this.earn(6000 + this.act * 2000, 'deal');
  }

  /** Write tonight into the book. */
  log(s: Save): void {
    const e = this.ended; if (!e) return;
    s.nights++; s.km += this.km; s.nearBest = Math.max(s.nearBest, this.bestChain); s.delivered += this.delivered; if (e.how === 'dawn') s.dawns++; if (e.how === 'wrecked') s.welds = Math.min(WELDS, s.welds + 1);
    const m = (id: string): { met: number; beaten: number; lost: number } => (s.met[id] ??= { met: 0, beaten: 0, lost: 0 });
    for (const id of this.metNow) m(id).met++; for (const id of this.beaten) m(id).beaten++; for (const id of this.lostTo) m(id).lost++;
    s.found = [...new Set([...s.found, ...this.got])];
    s.best.push({ seed: this.seed, km: Math.round(this.km * 10) / 10, legs: this.legsDone, minutes: Math.floor(this.clock), dawn: e.how === 'dawn', car: this.car, beaten: [...this.beaten], near: this.bestChain, how: e.how, ...(e.by && { by: e.by.id }) });
    s.best.sort((a, b) => Number(b.dawn) - Number(a.dawn) || b.km - a.km); s.best.length = Math.min(8, s.best.length);
  }
  /** Minutes after 21:00 when it ended. */
  clock = 0;
}
/** The one thing worth knowing about each boss. */
export const WEAK: Record<string, string> = {
  kuroda: 'She won’t leave the lane she’s chosen. Go round on the other side.',
  yagi: 'You won’t out-corner him, but he hates a straight.',
  shirakawa: 'He’s driven all night, every night. Stay close and let him get tired.',
};
export const yen = (n: number): string => Math.round(n).toLocaleString('en-GB');
export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const cargoFor = (spec: LegSpec): Cargo => CARGO[hash('cargo', spec.seed) % CARGO.length]!;
export const clockText = (min: number): string => { const m = Math.floor(clamp(min, 0, 720)) + 21 * 60; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export type { Slot };
