/** The simulation. Nothing in here draws or plays a sound: it moves bodies and tells the bus what happened. */
import * as THREE from 'three';
import { Bus } from '../core/bus';
import { clamp, dist, ease, easeAngle, wrapAngle, yawOf } from '../core/math';
import { makeRng, type Rng } from '../core/rng';
import { overtimeFor, power, T } from '../core/tuning';
import type { Body, Encounter, Foe, FoeKind, Friend, Fx, Game, Hero, HitInfo, Input, Item, Land, Prop, Quirk, Shot, ShotSpec, Slot, Spot, Stat, Status, Swing } from '../core/types';
import { FOES } from '../foes/registry';
import { quirkBite, quirkInit, quirkStep } from '../foes/quirks';
import { implantDef, itemDef } from '../kit/registry';
import type { CamRig } from '../look/camera';
import type { Stage } from '../look/stage';
import { Director } from './director';
import { addFriend, stepFriends } from './friends';
import { rollItem, stocked, scrapValue, solderFor, solderIn, type RollOpts } from './loot';
import { Nav } from './nav';
import { saveProfile, type Profile, type WornSlot } from './profile';
import { Wear } from './wear';

export interface Pickup extends Spot {
  what: 'item' | 'coupons' | 'ammo' | 'soup';
  n: number;
  item: Item | null;
  y: number;
  vy: number;
  vx: number;
  vz: number;
  t: number;
  object: THREE.Object3D | null;
  off: (() => void) | null;
}

export const noInput = (): Input => ({ mx: 0, mz: 0, aim: null, tool: false, gun: false, dodge: false, soup: false, use: false, device: [false, false, false], wave: false, bag: false, map: false, pause: false });

const body = (r: number, h: number): Body => ({ x: 0, z: 0, y: 0, vx: 0, vz: 0, kx: 0, kz: 0, r, h, yaw: 0, hp: 1, hpMax: 1, dead: false, status: { damp: 0, dizzy: 0, live: 0, rusty: 0 } });
const GRADE_COLOR = { issue: 0xd8dcc8, offbook: 0xf2a23c, oneoff: 0xff6fae } as const;

export class Sim implements Game {
  readonly bus = new Bus();
  rng: Rng = makeRng(1);
  land!: Land;
  readonly hero: Hero;
  readonly foes: Foe[] = [];
  readonly shots: Shot[] = [];
  readonly friends: Friend[] = [];
  readonly pickups: Pickup[] = [];
  readonly wear: Wear;
  readonly director = new Director();
  readonly nav = new Nav();
  time = 0;
  level: number = 12;
  turn = 1;
  /** Seconds of hit-stop left. */
  stop = 0;
  /** Multiplies time, for the last blow on a boss. */
  slow = 1;
  kills = 0;
  floorTime = 0;
  /** The last thing you picked up, wearable with one press for a few seconds. */
  offer: { item: Item; t: number } | null = null;
  /** What `use` would do right now. */
  near: Prop | null = null;
  /** Nothing hurts and no foes come. */
  peaceful = false;
  /** Leaving: the lift's doors are shut, and whoever followed can't get at you. */
  over = false;
  private id = 1;
  private later: { at: number; fn: () => void }[] = [];
  private claims: { f: Foe; kind: 'melee' | 'ranged'; until: number }[] = [];
  private buf = { tool: 0, dodge: 0 };
  private gunCool = 0;
  private swingHit = false;
  private navT = 0;
  private stepT = 0;
  private stepLeft = false;
  private comboT = 0;
  private soupDone = false;
  private dropped = new Set<string>();
  private slotBag: Slot[] = [];
  private freePos = { x: 0, z: 0 };
  /** Seconds of pushing without getting anywhere, and of climbing out over the furniture. */
  private pinned = 0;
  private climb = 0;

  constructor(
    readonly stage: Stage,
    readonly cam: CamRig,
    readonly fx: Fx,
    readonly profile: Profile,
  ) {
    this.wear = new Wear(profile);
    this.hero = {
      ...body(T.hero.r, 1.9),
      act: 'free', st: 0, swing: null, combo: 0, dodgeDir: { x: 0, z: 1 }, ammo: T.hero.ammo, ammoMax: T.hero.ammo,
      soupCd: 0, soupMax: T.hero.soupCd, dodgeCd: 0, dodgeMax: 1, charges: 1, deviceCd: [0, 0, 0], deviceMax: [1, 1, 1],
      fuses: T.hero.fuses, safe: 0, aimYaw: 0, pulse: { swing: 0, hit: 0, shoot: 0, soup: 0, dodge: 0 },
    };
    this.rewear(true);
  }

  // ─────────────── run ───────────────

  enter(land: Land, turn: number): void {
    for (const f of this.foes.splice(0)) f.view.dispose();
    for (const s of this.shots.splice(0)) s.object?.removeFromParent();
    for (const p of this.pickups.splice(0)) this.unpick(p);
    this.friends.length = 0;
    this.later.length = 0;
    this.claims.length = 0;
    this.director.reset();
    this.fx.clear();
    this.land = land;
    this.turn = turn;
    this.rng = makeRng(land.seed ^ 0x51ed);
    this.level = T.level[turn - 1][land.floor];
    this.peaceful = land.floor === 0;
    this.over = false;
    this.kills = 0;
    this.floorTime = 0;
    this.offer = null;
    const h = this.hero;
    Object.assign(h, { x: land.start.x, z: land.start.z, yaw: land.start.yaw, aimYaw: land.start.yaw, vx: 0, vz: 0, kx: 0, kz: 0, dead: false, act: 'free', st: 0, fuses: T.hero.fuses, soupCd: 0, dodgeCd: 0, safe: 0, deviceCd: [0, 0, 0] });
    h.status = { damp: 0, dizzy: 0, live: 0, rusty: 0 };
    this.rewear(true);
    h.hp = h.hpMax;
    h.ammo = Math.round(h.ammoMax * 0.75);
    h.y = land.heightAt(h.x, h.z);
    this.cam.snap(h.x, h.y, h.z);
    this.lastGood = { x: h.x, z: h.z };
    this.nav.build(land, h.x, h.z);
    if (land.floor) land.encounters.forEach((e, i) => this.director.furnish(this, e, i / Math.max(1, land.encounters.length - 1)));
    for (const q of land.homes ?? []) addFriend(this, q.id, q.x, q.z, 'home').yaw = q.yaw;
    this.bus.emit('floor', { land });
  }

  /** Recount stats after changing kit. */
  rewear(fill = false): void {
    this.wear.refresh();
    const h = this.hero;
    const share = h.hp / h.hpMax;
    h.hpMax = T.hero.hp * power(this.wear.volts.body) * this.stat('hp');
    h.hp = fill ? h.hpMax : h.hpMax * share;
    h.ammoMax = Math.round(this.wear.gun.max * this.stat('ammo'));
    h.ammo = Math.min(h.ammo, h.ammoMax);
    h.soupMax = (this.wear.back.cd ?? T.hero.soupCd) / this.stat('soupCd');
    h.dodgeMax = this.wear.legs.cd / this.stat('dodgeCd');
    h.charges = Math.min(Math.max(1, h.charges), this.wear.legs.charges ?? 1);
    for (let i = 0; i < 3; i++) {
      const it = this.wear.device(i);
      h.deviceMax[i] = it ? itemDef(it.def).device!.cd / this.stat('deviceCd') : 1;
    }
  }

  // ─────────────── kit ───────────────

  equip(uid: number, index?: number): void {
    const item = this.profile.bag.find((i) => i.uid === uid);
    if (!item) return;
    const slot = itemDef(item.def).slot;
    item.isNew = false;
    let at = 0;
    if (slot === 'device') {
      const d = this.profile.devices;
      const was = d.indexOf(uid);
      at = index ?? (was >= 0 ? was : d.indexOf(null) >= 0 ? d.indexOf(null) : 0);
      if (was >= 0) {
        d[was] = d[at];
        // the wait goes with the gadget, not the pocket
        const cd = this.hero.deviceCd;
        [cd[was], cd[at]] = [cd[at], cd[was]];
      }
      d[at] = uid;
    } else this.profile.worn[slot] = uid;
    if (this.offer?.item === item) this.offer = null;
    this.rewear();
    this.bus.emit('equip', { slot, index: at, item });
    this.save();
  }
  unequip(slot: Slot, index = 0): void {
    if (slot === 'device') this.profile.devices[index] = null;
    else this.profile.worn[slot as WornSlot] = null;
    this.rewear();
    this.bus.emit('equip', { slot, index, item: null });
    this.save();
  }
  /** Turn an item into coupons and get every bit of solder back. */
  scrap(uid: number): void {
    const p = this.profile;
    const i = p.bag.findIndex((x) => x.uid === uid);
    if (i < 0 || this.wear.isWorn(uid)) return;
    const [item] = p.bag.splice(i, 1);
    const solder = solderIn(item, (id) => !!implantDef(id)?.heavy);
    const coupons = scrapValue(item);
    p.solder += solder;
    p.coupons += coupons;
    if (this.offer?.item === item) this.offer = null;
    this.bus.emit('scrap', { coupons, solder });
    this.save();
  }
  /** Pick an implant for a socket, or raise the one that's there. Returns false if there isn't enough solder. */
  implant(item: Item, socket: number, id: string): boolean {
    const s = item.sockets[socket];
    if (!s || (s.pick && s.pick !== id) || s.tier >= 3) return false;
    const cost = solderFor(s.tier, !!implantDef(id)?.heavy);
    if (this.profile.solder < cost) return false;
    this.profile.solder -= cost;
    s.pick = id;
    s.tier++;
    this.rewear();
    this.bus.emit('implant', { item });
    this.save();
    return true;
  }
  /** Take an implant back out; the solder comes back too. */
  unsolder(item: Item, socket: number): void {
    const s = item.sockets[socket];
    if (!s?.pick) return;
    const heavy = !!implantDef(s.pick)?.heavy;
    for (let t = 0; t < s.tier; t++) this.profile.solder += solderFor(t, heavy);
    s.pick = null;
    s.tier = 0;
    this.rewear();
    this.bus.emit('implant', { item });
    this.save();
  }
  gain(item: Item): void {
    const p = this.profile;
    p.bag.push(item);
    const d = itemDef(item.def);
    if (!p.seen.includes(d.id)) p.seen.push(d.id);
    const worn = d.slot === 'device' ? (p.devices.includes(null) ? null : this.wear.device(0)) : this.wear.item(d.slot);
    const better = !worn || item.volts > worn.volts;
    this.bus.emit('gotItem', { item, better });
    // an empty place on your body fills itself
    if (!worn) this.equip(item.uid);
    else this.offer = { item, t: 7 };
    this.save();
  }
  roll(o: Partial<RollOpts> = {}): Item {
    const floor = Math.max(1, this.land.floor) + (this.turn > 1 ? 3 : 0);
    // deal slots from a shuffled deck, so ten drops never give you four hats
    if (!o.slot) {
      if (!this.slotBag.length) this.slotBag = this.rng.shuffle<Slot>(['tool', 'arm', 'gun', 'head', 'back', 'legs', 'device', 'head', 'back', 'arm']);
      const can = (s: Slot) => stocked(s, o.floor ?? floor, o.min);
      const bare = this.slotBag.findIndex((s) => can(s) && (s === 'device' ? this.profile.devices.every((d) => d === null) : this.profile.worn[s] === null));
      const next = bare >= 0 ? bare : this.slotBag.findIndex(can);
      // nothing left in the deck will do: let the roll choose
      if (next >= 0) o.slot = this.slotBag.splice(next, 1)[0];
    }
    const item = rollItem(this.rng, this.profile, { level: this.level, floor, luck: this.wear.bonus('luck'), avoid: this.dropped, ...o });
    this.dropped.add(item.def);
    if (this.dropped.size > 24) this.dropped.clear();
    return item;
  }
  save(): void {
    saveProfile(this.profile);
  }

  // ─────────────── Game interface ───────────────

  stat(s: Stat): number {
    return this.wear.stat(s);
  }
  base(slot: 'tool' | 'gun' | 'device' = 'tool'): number {
    if (slot === 'gun') return T.hero.gun * power(this.wear.volts.gun) * this.stat('gunDmg');
    if (slot === 'device') return T.hero.device * power(this.wear.volts.device) * this.stat('deviceDmg');
    return T.hero.tool * power(this.wear.volts.tool) * this.stat('toolDmg');
  }

  spawn(kind: FoeKind, x: number, z: number, o: { promoted?: boolean; quirks?: Quirk[]; enc?: Encounter | null; awake?: boolean } = {}): Foe {
    const def = FOES[kind];
    const hp = def.toughness * T.hero.tool * power(this.level) * (o.promoted ? 4 : 1);
    const p = { x, z };
    this.land.collide(p, def.r);
    const f = {
      ...body(def.r, def.h), x: p.x, z: p.z, id: this.id++, kind, def, hp, hpMax: hp, bite: def.bite * (o.promoted ? 1.35 : 1), wx: 0, wz: 0, state: 'idle', st: 0, age: 0, tell: 0,
      awake: o.awake ?? false, quirks: o.quirks ?? [], promoted: !!o.promoted, hyped: 0, enc: o.enc ?? null, mem: {}, ouch: 0, away: false, yaw: this.rng.range(-3, 3),
    } as unknown as Foe;
    if (f.promoted && !f.quirks.length) {
      const all: Quirk[] = ['brisk', 'padded', 'charged', 'twinned', 'magnetic', 'leaky', 'loud', 'sprung'];
      f.quirks = this.rng.shuffle(all).slice(0, Math.min(3, this.turn));
    }
    f.y = this.land.heightAt(f.x, f.z);
    f.view = def.view(this.stage, f);
    if (f.promoted) {
      f.r *= 1.2;
      f.h *= 1.3;
      f.view.object.scale.setScalar(1.3);
      quirkInit(f, this);
    }
    this.stage.scene.add(f.view.object);
    this.foes.push(f);
    def.init?.(f, this);
    this.bus.emit('foeSpawn', { foe: f });
    return f;
  }

  shoot(o: ShotSpec): Shot {
    const s: Shot = { y: this.land.heightAt(o.x, o.z) + 1.1, vy: 0, r: 0.18, life: 1.4, gravity: 0, pierce: 0, bounce: 0, splash: 0, push: 2, homing: 0, via: 'gun', object: null, spin: 0, hits: new Set(), owner: null, dead: false, ...o };
    if (s.object) {
      s.object.position.set(s.x, s.y, s.z);
      s.object.rotation.y = yawOf(s.vx, s.vz);
      this.stage.scene.add(s.object);
    }
    this.shots.push(s);
    return s;
  }

  hurtFoe(f: Foe, amount: number, dx: number, dz: number, o: { via?: HitInfo['via']; push?: number; status?: Status; crit?: boolean; daze?: number; splash?: boolean; quiet?: boolean } = {}): void {
    if (f.dead || f.away) return;
    const via = o.via ?? 'implant';
    let crit = o.crit ?? false;
    if (o.crit === undefined && (via === 'tool' || via === 'finisher' || via === 'gun')) crit = this.rng() < T.hero.crit + this.wear.bonus('crit');
    if (crit) amount *= T.hero.critDmg + this.wear.bonus('critDmg');
    if (f.status.rusty > 0) amount *= 1.3;
    if (f.hyped > 0) amount *= 0.6;
    if (f.quirks.includes('padded')) amount *= 0.65;
    const raw = amount;
    if (f.def.guard) amount = f.def.guard(f, this, amount, dx, dz, { via, crit, splash: !!o.splash });
    f.awake = true;
    if (f.enc && f.enc.state === 'idle') for (const q of this.foes) if (q.enc === f.enc) q.awake = true;
    if (amount <= 0) {
      this.bus.emit('clang', { foe: f, x: f.x - dx * f.r, z: f.z - dz * f.r });
      return;
    }
    f.hp -= amount;
    f.ouch = 1;
    f.view.flash(1);
    const push = ((o.push ?? 2) * this.stat('push') * (f.hyped > 0 ? 0.5 : 1)) / f.def.mass;
    if (push > 0) {
      f.kx = dx * push;
      f.kz = dz * push;
    }
    if (o.status) this.afflict(f, o.status, 3.5);
    if (o.daze && f.def.role !== 'boss') this.afflict(f, 'dizzy', o.daze / Math.sqrt(Math.max(1, f.def.mass)));
    const killed = f.hp <= 0;
    // strength of the blow relative to what a foe this size can take, 0–1
    const pw = clamp(0.18 + (amount / (T.hero.tool * power(this.level))) * 0.16 + (crit ? 0.2 : 0) + (killed ? 0.15 : 0), 0, 1);
    const info: HitInfo = { foe: f, amount, crit, via, dx, dz, killed };
    const hy = f.y + f.h * 0.6;
    if (!o.quiet) this.fx.number(f.x, f.y + f.h + 0.2, f.z, String(Math.max(1, Math.round(amount))), crit ? 'crit' : 'hit');
    this.bus.emit('hit', { ...info, x: f.x - dx * f.r * 0.8, y: hy, z: f.z - dz * f.r * 0.8, power: pw, stuff: f.def.stuff });
    const leech = this.wear.bonus('leech');
    if (leech > 0 && via !== 'implant') this.hero.hp = Math.min(this.hero.hpMax, this.hero.hp + Math.min(raw, f.hpMax) * leech * 0.05 * (this.hero.hpMax / (T.hero.hp * power(this.level))));
    if (via !== 'implant') for (const h of this.wear.hooks) h.hit?.(this, info);
    if (killed && !f.dead) this.killFoe(f, info, pw);
  }
  private killFoe(f: Foe, info: HitInfo, pw: number): void {
    f.dead = true;
    f.st = 0;
    f.state = 'dead';
    f.tell = 0;
    f.kx = info.dx * (5 + pw * 5) / Math.max(0.7, Math.min(4, f.def.mass));
    f.kz = info.dz * (5 + pw * 5) / Math.max(0.7, Math.min(4, f.def.mass));
    this.claims = this.claims.filter((c) => c.f !== f);
    this.kills++;
    f.def.onDeath?.(f, this);
    this.bus.emit('kill', { foe: f, dx: info.dx, dz: info.dz, power: f.def.role === 'boss' ? 1 : f.promoted ? 0.8 : pw });
    for (const h of this.wear.hooks) h.kill?.(this, f, info);
    this.addOvertime(f.def.overtime * (f.promoted ? 4 : 1) * (1 + (this.turn - 1) * 0.6));
    const r = this.rng;
    const luck = this.stat('luck');
    if (f.def.role === 'boss') {
      this.dropLoot(f.x, f.z, { coupons: 40 });
      this.bus.emit('boss', { foe: f, state: 'dead', phase: 0 });
    } else if (f.promoted) this.dropLoot(f.x, f.z, { item: this.roll({ min: 'offbook' }), coupons: 12 });
    else {
      if (r() < T.loot.foeItem * luck) this.dropLoot(f.x, f.z, { item: this.roll() });
      if (r() < T.loot.foeCoupons * luck) this.dropLoot(f.x, f.z, { coupons: r.int(1, 4) });
      // the emptier your gun, the likelier they carry rounds
      if (r() < T.loot.foeAmmo * (this.hero.ammo < this.hero.ammoMax * 0.3 ? 2.5 : 1)) this.dropLoot(f.x, f.z, { ammo: true });
    }
  }
  private addOvertime(n: number): void {
    const p = this.profile;
    p.overtime += n * this.stat('overtime');
    while (p.overtime >= overtimeFor(p.grade)) {
      p.overtime -= overtimeFor(p.grade);
      p.grade++;
      p.solder++;
      this.hero.hp = Math.min(this.hero.hpMax, this.hero.hp + this.hero.hpMax * 0.25);
      this.bus.emit('grade', { grade: p.grade });
      this.save();
    }
  }

  hurtHero(share: number, from: Foe | null, dx: number, dz: number, o: { push?: number; status?: Status } = {}): boolean {
    const h = this.hero;
    if (h.dead || h.act === 'down' || this.peaceful || this.over) return false;
    if (h.safe > 0) return false;
    const amount = share * T.hero.hp * power(this.level) * (h.status.rusty > 0 ? 1.25 : 1) * Math.max(0.35, 1 - this.wear.bonus('guard'));
    h.hp -= amount;
    h.pulse.hit = 1;
    h.kx = dx * (o.push ?? 4);
    h.kz = dz * (o.push ?? 4);
    // a short mercy, so three hits on one frame are one hit
    h.safe = Math.max(h.safe, 0.22);
    if (o.status) this.afflict(h, o.status, 2.5);
    this.stage.hurt = Math.max(this.stage.hurt, Math.min(1, 0.35 + share * 2));
    this.impact(0.3 + share * 1.6, dx, dz);
    this.fx.number(h.x, h.y + 2.2, h.z, String(Math.max(1, Math.round(amount))), 'hurt');
    this.bus.emit('heroHurt', { amount, share, from });
    for (const k of this.wear.hooks) k.hurt?.(this, amount, from);
    if (h.hp <= 0) this.goDown();
    return true;
  }
  /** Interrupted before a drop was drunk: it's still in the flask. */
  private corkSoup(): void {
    if (this.hero.act === 'soup' && !this.soupDone) this.hero.soupCd = 0;
  }
  private goDown(): void {
    const h = this.hero;
    h.hp = 0;
    this.corkSoup();
    h.fuses--;
    h.act = 'down';
    h.st = 0;
    h.swing = null;
    this.stop = Math.max(this.stop, 0.12);
    if (h.fuses <= 0) h.dead = true;
    this.bus.emit('heroDown', { fuses: h.fuses });
  }
  private getUp(): void {
    const h = this.hero;
    h.act = 'free';
    h.st = 0;
    h.hp = h.hpMax * 0.6;
    h.safe = 1.6;
    for (const f of this.foesIn(h.x, h.z, 4)) {
      const d = dist(f.x, f.z, h.x, h.z) || 1;
      this.hurtFoe(f, this.base() * 0.5, (f.x - h.x) / d, (f.z - h.z) / d, { via: 'device', push: 12, daze: 1 });
    }
    this.fx.ring(h.x, h.z, 4, 0xffe0a0, 0.4);
    this.bus.emit('heroUp', {});
  }

  foesIn(x: number, z: number, r: number): Foe[] {
    return this.foes.filter((f) => !f.dead && !f.away && dist(f.x, f.z, x, z) < r + f.r);
  }
  heroIn(x: number, z: number, r: number): boolean {
    const h = this.hero;
    return !h.dead && dist(h.x, h.z, x, z) < r + h.r;
  }
  heroInFan(x: number, z: number, yaw: number, r: number, arcDeg: number): boolean {
    const h = this.hero;
    const d = dist(h.x, h.z, x, z);
    if (h.dead || d > r + h.r) return false;
    return d < 0.6 || Math.abs(wrapAngle(yawOf(h.x - x, h.z - z) - yaw)) < (arcDeg * Math.PI) / 360 + Math.asin(Math.min(1, h.r / d));
  }
  heroInLane(x: number, z: number, yaw: number, length: number, width: number): boolean {
    const h = this.hero;
    const dx = h.x - x;
    const dz = h.z - z;
    const f = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const s = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    return !h.dead && f > -h.r && f < length + h.r && Math.abs(s) < width / 2 + h.r;
  }
  blast(x: number, z: number, r: number, from: 'hero' | 'foe', dmg: number, o: { push?: number; status?: Status; via?: HitInfo['via'] } = {}): void {
    if (from === 'hero') {
      for (const f of this.foesIn(x, z, r)) {
        const d = dist(f.x, f.z, x, z) || 1;
        this.hurtFoe(f, dmg * (d < r * 0.6 ? 1 : 0.7), (f.x - x) / d, (f.z - z) / d, { via: o.via ?? 'device', push: o.push ?? 7, status: o.status, splash: true });
      }
    } else if (this.heroIn(x, z, r)) {
      const h = this.hero;
      const d = dist(h.x, h.z, x, z) || 1;
      this.hurtHero(dmg, null, (h.x - x) / d, (h.z - z) / d, { push: o.push ?? 8, status: o.status });
    }
    for (const p of this.land.props) if (p.hp > 0 && !p.used && dist(p.x, p.z, x, z) < r + p.r) this.hitProp(p, p.x - x, p.z - z, 3);
  }
  nearest(x: number, z: number, r: number, ok?: (f: Foe) => boolean): Foe | null {
    let best: Foe | null = null;
    let bd = r;
    for (const f of this.foes) {
      if (f.dead || f.away || (ok && !ok(f))) continue;
      const d = dist(f.x, f.z, x, z) - f.r;
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    return best;
  }
  heal(share: number): void {
    const h = this.hero;
    if (h.dead) return;
    const n = Math.min(h.hpMax - h.hp, h.hpMax * share);
    h.hp += n;
    if (n >= 1) this.fx.number(h.x, h.y + 2.2, h.z, `+${Math.round(n)}`, 'heal');
  }
  afflict(b: Body, s: Status, seconds: number): void {
    if (b === this.hero && this.hero.safe > 0.3) return;
    b.status[s] = Math.max(b.status[s], seconds);
  }
  claim(f: Foe, kind: 'melee' | 'ranged', seconds = 1.2): boolean {
    this.claims = this.claims.filter((c) => c.until > this.time && !c.f.dead);
    const mine = this.claims.find((c) => c.f === f);
    if (mine) return true;
    const cap = (kind === 'melee' ? 3 : 1) + (this.turn - 1);
    if (this.claims.filter((c) => c.kind === kind).length >= cap) return false;
    this.claims.push({ f, kind, until: this.time + seconds });
    return true;
  }
  route(x: number, z: number): Spot {
    return this.nav.dir(this.land, x, z, this.hero.x, this.hero.z);
  }
  dropLoot(x: number, z: number, o: { item?: Item; coupons?: number; ammo?: boolean; soup?: boolean }): void {
    const put = (what: Pickup['what'], n: number, item: Item | null) => {
      // out of the box and toward whoever opened it, never down behind it
      const h = this.hero;
      const a = dist(h.x, h.z, x, z) < 4 ? yawOf(h.x - x, h.z - z) + this.rng.range(-1.1, 1.1) : this.rng.range(0, 6.28);
      const v = this.rng.range(1, 2.4);
      const p: Pickup = { what, n, item, x, z, y: this.land.heightAt(x, z) + 0.6, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: this.rng.range(4, 6), t: 0, object: null, off: null };
      if (item) {
        const d = itemDef(item.def);
        const m = d.model(this.stage);
        const holder = new THREE.Group();
        // stand it up at a size you can read from the camera
        const box = new THREE.Box3().setFromObject(m.object);
        const size = box.getSize(new THREE.Vector3());
        const k = clamp(1.05 / Math.max(0.2, size.x, size.y, size.z), 0.7, 2.6);
        const mid = box.getCenter(new THREE.Vector3());
        m.object.position.set(-mid.x * k, -box.min.y * k, -mid.z * k);
        m.object.scale.setScalar(k);
        holder.add(m.object);
        p.object = holder;
      }
      if (p.object) this.stage.scene.add(p.object);
      this.pickups.push(p);
      this.bus.emit('drop', { item, x, z });
    };
    if (o.item) put('item', 1, o.item);
    if (o.ammo) put('ammo', Math.round(this.wear.gun.max * 0.4), null);
    if (o.soup) put('soup', 1, null);
    for (let c = o.coupons ?? 0; c > 0; ) {
      const n = Math.min(c, c > 10 ? 5 : c > 4 ? 2 : 1);
      put('coupons', n, null);
      c -= n;
    }
  }
  private unpick(p: Pickup): void {
    p.off?.();
    p.object?.removeFromParent();
    p.object?.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
  impact(pw: number, dx = 0, dz = 0): void {
    pw *= T.juice;
    if (pw >= 0.3) this.stop = Math.max(this.stop, 0.02 + 0.075 * pw * pw);
    this.cam.impact(pw, dx, dz);
  }
  after(seconds: number, fn: () => void): void {
    this.later.push({ at: this.time + seconds, fn });
  }
  say(text: string, who?: string): void {
    this.bus.emit('say', { text, who });
  }

  // ─────────────── stepping ───────────────

  /** One frame. Input is read even while time is stopped, so no press is lost. */
  frame(dt: number, input: Input): void {
    if (input.tool) this.buf.tool = T.hero.buffer;
    if (input.dodge) this.buf.dodge = T.hero.buffer;
    const latched = { ...input };
    if (this.stop > 0) {
      this.stop -= dt;
      this.held = merge(this.held, latched);
      return;
    }
    const inp = this.held ? merge(this.held, latched)! : latched;
    this.held = null;
    dt *= this.slow;
    const n = Math.max(1, Math.ceil(dt / 0.0167));
    for (let i = 0; i < n; i++) {
      this.step(dt / n, inp);
      inp.dodge = inp.soup = inp.use = inp.wave = false;
      inp.device = [false, false, false];
    }
  }
  private held: Input | null = null;

  private step(dt: number, input: Input): void {
    this.time += dt;
    this.floorTime += dt;
    for (let i = 0; i < this.later.length; i++)
      if (this.later[i].at <= this.time) {
        const [l] = this.later.splice(i--, 1);
        l.fn();
      }
    if ((this.navT -= dt) <= 0) {
      this.navT = 0.22;
      this.nav.build(this.land, this.hero.x, this.hero.z);
    }
    this.stepHero(dt, input);
    if (!this.peaceful) this.director.step(this, dt);
    this.stepFoes(dt);
    this.keepIn();
    stepFriends(this, dt);
    this.stepShots(dt);
    this.stepPickups(dt);
    for (const h of this.wear.hooks) h.tick?.(this, dt);
    if (this.offer && (this.offer.t -= dt) <= 0) this.offer = null;
  }

  private stepHero(dt: number, input: Input): void {
    const h = this.hero;
    const legs = this.wear.legs;
    h.st += dt;
    h.safe = Math.max(0, h.safe - dt);
    h.soupCd = Math.max(0, h.soupCd - dt);
    for (let i = 0; i < 3; i++) h.deviceCd[i] = Math.max(0, h.deviceCd[i] - dt);
    h.charges = Math.min(h.charges, legs.charges ?? 1);
    if (h.charges < (legs.charges ?? 1) && (h.dodgeCd -= dt) <= 0) {
      h.charges++;
      h.dodgeCd = h.charges < (legs.charges ?? 1) ? h.dodgeMax : 0;
    }
    this.buf.tool -= dt;
    this.buf.dodge -= dt;
    this.gunCool -= dt;
    this.comboT -= dt;
    for (const k of Object.keys(h.pulse) as (keyof Hero['pulse'])[]) h.pulse[k] = Math.max(0, h.pulse[k] - dt / 0.28);
    if (h.status.live > 0 && !h.dead && h.act !== 'down') h.hp = Math.max(1, h.hp - h.hpMax * 0.025 * dt);
    for (const s of Object.keys(h.status) as Status[]) h.status[s] = Math.max(0, h.status[s] - dt);

    if (h.act === 'down') {
      h.vx = ease(h.vx, 0, 0.1, dt);
      h.vz = ease(h.vz, 0, 0.1, dt);
      if (!h.dead && h.st > 1.5) this.getUp();
      this.moveBody(h, dt);
      return;
    }

    const mag = Math.min(1, Math.hypot(input.mx, input.mz));
    const dirX = mag > 0.12 ? input.mx / Math.hypot(input.mx, input.mz) : 0;
    const dirZ = mag > 0.12 ? input.mz / Math.hypot(input.mx, input.mz) : 0;
    const dizzy = h.status.dizzy > 0;
    let factor = dizzy ? 0.35 : 1;
    if (h.status.damp > 0) factor *= 0.68;

    // dodge cancels anything
    if (this.buf.dodge > 0 && h.act !== 'dodge') {
      if (h.charges > 0) {
        this.buf.dodge = 0;
        h.charges--;
        if (h.dodgeCd <= 0) h.dodgeCd = h.dodgeMax;
        this.corkSoup();
        h.act = 'dodge';
        h.st = 0;
        h.swing = null;
        h.safe = Math.max(h.safe, legs.safe);
        h.dodgeDir = mag > 0.12 ? { x: dirX, z: dirZ } : { x: Math.sin(h.yaw), z: Math.cos(h.yaw) };
        h.yaw = yawOf(h.dodgeDir.x, h.dodgeDir.z);
        h.pulse.dodge = 1;
        this.bus.emit('dodge', { kind: legs.dodge, x: h.x, z: h.z });
        for (const k of this.wear.hooks) k.dodge?.(this);
      } else if (input.dodge) this.bus.emit('denied', { what: 'dodge' });
    }

    if (h.act === 'dodge') {
      const k = h.st / legs.time;
      if (k >= 1) {
        h.act = 'free';
        h.st = 0;
        legs.land?.(this, h.x, h.z);
        this.bus.emit('land', { x: h.x, z: h.z });
      } else {
        // fast out, easing to a stop
        const v = (legs.dist / legs.time) * (legs.dodge === 'skate' ? 1 : 1.5 - k);
        h.vx = h.dodgeDir.x * v;
        h.vz = h.dodgeDir.z * v;
        if (legs.dodge === 'ram') for (const f of this.foesIn(h.x, h.z, 0.7)) if (!f.mem.rammed || f.mem.rammed < this.time) {
          f.mem.rammed = this.time + 0.5;
          this.hurtFoe(f, this.base() * 1.2, h.dodgeDir.x, h.dodgeDir.z, { via: 'dodge', push: 9, daze: 0.5 });
          this.impact(0.35, h.dodgeDir.x, h.dodgeDir.z);
        }
      }
    }

    // soup
    if (input.soup && h.act !== 'dodge' && h.act !== 'soup') {
      if (h.soupCd > 0) this.bus.emit('denied', { what: 'soup' });
      else {
        h.act = 'soup';
        h.st = 0;
        h.swing = null;
        h.soupCd = h.soupMax;
        this.soupDone = false;
        h.pulse.soup = 1;
        this.bus.emit('soup', { x: h.x, z: h.z });
      }
    }
    if (h.act === 'soup') {
      factor *= 0.55;
      if (!this.soupDone && h.st > 0.28) {
        this.soupDone = true;
        this.heal((this.wear.back.heal ?? T.hero.soupHeal) * this.stat('soupHeal'));
        this.wear.back.soup?.(this);
        for (const k of this.wear.hooks) k.soup?.(this);
      }
      if (h.st > 0.5) h.act = 'free';
    }

    // gadgets
    input.device.forEach((on, i) => {
      if (!on) return;
      const it = this.wear.device(i);
      if (!it) return;
      if (h.deviceCd[i] > 0) return this.bus.emit('denied', { what: 'device' });
      if (itemDef(it.def).device!.use(this) === false) return;
      h.deviceCd[i] = h.deviceMax[i];
      this.bus.emit('device', { id: it.def, index: i });
      for (const k of this.wear.hooks) k.device?.(this);
    });

    // tool
    if (h.act === 'swing' && h.swing) this.stepSwing(dt, input);
    if ((this.buf.tool > 0 || input.tool) && !dizzy && (h.act === 'free' || h.act === 'wave' || (h.act === 'swing' && !h.swing))) this.startSwing(input, dirX, dirZ);
    if (h.act === 'swing') factor *= 0.32;

    // gun: walk and shoot
    if (input.gun && this.gunCool <= 0 && !dizzy && (h.act === 'free' || h.act === 'swing')) this.fire(input);
    if (input.gun && h.act === 'free') factor *= 0.8;

    this.stepUse(input);
    if (input.wave && h.act === 'free') {
      h.act = 'wave';
      h.st = 0;
      this.bus.emit('wave', {});
    }
    if (h.act === 'wave' && (h.st > 1.6 || mag > 0.3)) h.act = 'free';

    if (h.act !== 'dodge') {
      const sp = T.hero.speed * this.stat('speed') * factor * mag;
      const tc = mag > 0.12 ? T.hero.accel : T.hero.stop;
      h.vx = ease(h.vx, dirX * sp, tc, dt);
      h.vz = ease(h.vz, dirZ * sp, tc, dt);
      if (h.act !== 'swing' && mag > 0.12) h.yaw = easeAngle(h.yaw, yawOf(dirX, dirZ), 0.05, dt);
    }
    // the shoulder gun looks at whatever it would shoot
    const tgt = this.aimAt(input);
    h.aimYaw = easeAngle(h.aimYaw, tgt ? yawOf(tgt.x - h.x, tgt.z - h.z) : h.yaw, 0.06, dt);

    this.moveBody(h, dt);
    this.unwedge(input, dt);
    const v = Math.hypot(h.vx, h.vz);
    if (h.act === 'free' && v > 0.6) {
      this.stepT += dt * v;
      const stride = legs.gait === 'stilt' ? 1.5 : legs.gait === 'stomp' ? 1.35 : 1.05;
      if (this.stepT > stride) {
        this.stepT = 0;
        this.stepLeft = !this.stepLeft;
        this.bus.emit('step', { x: h.x, z: h.z, left: this.stepLeft, gait: legs.gait });
      }
    }
  }

  private aimAt(input: Input): Spot | null {
    if (input.aim) return input.aim;
    const h = this.hero;
    return this.nearest(h.x, h.z, T.hero.lockR, (f) => (f.awake || dist(f.x, f.z, h.x, h.z) < 7) && this.land.sight(h.x, h.z, f.x, f.z));
  }

  private startSwing(input: Input, dirX: number, dirZ: number): void {
    const h = this.hero;
    this.buf.tool = 0;
    const list = this.wear.tool.swings;
    if (h.combo !== -1 && this.comboT <= 0) h.combo = 0;
    const finisher = h.combo === -1 || h.combo >= list.length;
    if (h.combo === -1 && this.comboT <= 0) h.combo = 0;
    const last = finisher && this.comboT > 0;
    const swing: Swing = last ? this.wear.arm.finisher : list[Math.max(0, h.combo) % list.length];
    h.combo = last ? -1 : Math.max(0, h.combo);
    // face the mouse, or the best foe roughly the way you're pushing
    let yaw = dirX || dirZ ? yawOf(dirX, dirZ) : h.yaw;
    if (input.aim) yaw = yawOf(input.aim.x - h.x, input.aim.z - h.z);
    let best: Foe | null = null;
    let score = Infinity;
    for (const f of this.foes) {
      if (f.dead || f.away) continue;
      const d = dist(f.x, f.z, h.x, h.z) - f.r;
      if (d > T.hero.assistR * Math.max(1, swing.reach / 2.2)) continue;
      const off = Math.abs(wrapAngle(yawOf(f.x - h.x, f.z - h.z) - yaw));
      if (off > (T.hero.assistDeg * Math.PI) / 180 && d > 0.9) continue;
      const s = d + off * 1.4;
      if (s < score) {
        score = s;
        best = f;
      }
    }
    if (best) yaw = yawOf(best.x - h.x, best.z - h.z);
    h.yaw = yaw;
    h.act = 'swing';
    h.st = 0;
    h.swing = swing;
    h.pulse.swing = 1;
    this.swingHit = false;
    this.freePos = { x: h.x, z: h.z };
    this.bus.emit('swing', { swing, finisher: last, stuff: last ? this.wear.arm.stuff : this.wear.tool.stuff });
  }

  private stepSwing(dt: number, input: Input): void {
    const h = this.hero;
    const s = h.swing!;
    const sp = this.stat('toolSpeed');
    const hitAt = s.hitAt / sp;
    const end = s.end / sp;
    const finisher = h.combo === -1;
    if (h.st < hitAt + 0.05 && s.step) {
      // step in, but don't walk through what you're hitting
      const near = this.nearest(h.x, h.z, 0.75);
      const front = near && Math.abs(wrapAngle(yawOf(near.x - h.x, near.z - h.z) - h.yaw)) < 1;
      const v = front ? 0 : (s.step / (hitAt + 0.05)) * 1;
      h.vx += Math.sin(h.yaw) * v * Math.min(1, dt / 0.03);
      h.vz += Math.cos(h.yaw) * v * Math.min(1, dt / 0.03);
    }
    if (!this.swingHit && h.st >= hitAt) {
      this.swingHit = true;
      this.connect(s, finisher);
    }
    if (h.st >= end) {
      h.swing = null;
      this.comboT = T.hero.comboGrace;
      h.combo = finisher ? 0 : h.combo + 1;
      if (finisher) this.comboT = 0;
      h.act = 'free';
      if (input.tool) this.buf.tool = Math.max(this.buf.tool, 0.02);
    }
  }

  private connect(s: Swing, finisher: boolean): void {
    const h = this.hero;
    const reach = s.reach * this.stat('reach');
    const fx = Math.sin(h.yaw);
    const fz = Math.cos(h.yaw);
    const slam = s.shape === 'slam' || s.shape === 'grab';
    const cx = slam ? h.x + fx * reach * 0.75 : h.x;
    const cz = slam ? h.z + fz * reach * 0.75 : h.z;
    const rad = slam ? (s.radius ?? 1.2) * this.stat('reach') : reach;
    const arc = s.shape === 'spin' ? 360 : (s.arc ?? 110);
    const inside = (x: number, z: number, r: number) => {
      const d = dist(x, z, cx, cz);
      if (d > rad + r) return false;
      if (slam || arc >= 360 || d < 0.7 + r) return true;
      return Math.abs(wrapAngle(yawOf(x - cx, z - cz) - h.yaw)) < (arc * Math.PI) / 360 + Math.asin(Math.min(1, r / d));
    };
    const hits = this.foes.filter((f) => !f.dead && !f.away && inside(f.x, f.z, f.r) && this.land.sight(h.x, h.z, f.x, f.z));
    const dmg = this.base('tool') * s.dmg * (finisher ? this.stat('finisherDmg') : 1);
    const ammoBack = hits.length;
    for (const f of hits) {
      const d = dist(f.x, f.z, h.x, h.z) || 1;
      const ox = (f.x - h.x) / d;
      const oz = (f.z - h.z) / d;
      const mx = ox * 0.5 + fx * 0.5;
      const mz = oz * 0.5 + fz * 0.5;
      const m = Math.hypot(mx, mz) || 1;
      this.hurtFoe(f, dmg, mx / m, mz / m, { via: finisher ? 'finisher' : 'tool', push: s.push ?? 3, status: s.status, daze: s.daze });
    }
    if (finisher) {
      this.wear.arm.effect?.(this, cx, cz, hits);
      for (const k of this.wear.hooks) k.finisher?.(this, cx, cz);
    }
    let broke = 0;
    for (const p of this.land.props)
      if (p.hp > 0 && !p.used && inside(p.x, p.z, p.r)) {
        this.hitProp(p, fx, fz, finisher ? 2 : 1);
        broke++;
      }
    if (hits.length) {
      const pw = clamp((finisher ? 0.42 : 0.16) + hits.length * 0.05 + s.dmg * 0.05, 0, 0.85);
      this.impact(pw, fx, fz);
      if (ammoBack && this.rng() < 0.25) this.hero.ammo = Math.min(this.hero.ammoMax, this.hero.ammo + 1);
    } else if (!broke) this.bus.emit('whiff', { x: cx, z: cz });
  }

  /** Knock a crate about. */
  hitProp(p: Prop, dx: number, dz: number, n: number): void {
    const d = Math.hypot(dx, dz) || 1;
    p.hp -= n;
    if (p.hp > 0) {
      p.onHit?.(this, dx / d, dz / d);
      this.bus.emit('knock', { prop: p, x: p.x, z: p.z, stuff: p.stuff });
      return;
    }
    p.used = true;
    p.solid = false;
    p.hp = 0;
    p.onBreak?.(this, dx / d, dz / d);
    this.bus.emit('smash', { prop: p, x: p.x, z: p.z, stuff: p.stuff });
    if (p.kind === 'crate' && !this.peaceful) {
      const r = this.rng;
      if (r() < T.loot.crateItem * this.stat('luck')) this.dropLoot(p.x, p.z, { item: this.roll() });
      else if (r() < T.loot.crateSoup) this.dropLoot(p.x, p.z, { soup: true });
      else if (r() < T.loot.crateAmmo) this.dropLoot(p.x, p.z, { ammo: true });
      else if (r() < 0.6) this.dropLoot(p.x, p.z, { coupons: r.int(1, 3) });
    }
  }

  private fire(input: Input): void {
    const h = this.hero;
    const g = this.wear.gun;
    const cost = g.cost ?? 1;
    if (h.ammo < cost) {
      this.gunCool = 0.35;
      this.bus.emit('dry', {});
      return;
    }
    h.ammo -= cost;
    this.gunCool = 1 / (g.rate * this.stat('gunSpeed'));
    h.pulse.shoot = 1;
    const tgt = this.aimAt(input);
    const yaw = tgt ? yawOf(tgt.x - h.x, tgt.z - h.z) : h.yaw;
    h.aimYaw = yaw;
    if (h.act === 'free' && Math.hypot(h.vx, h.vz) < 1) h.yaw = yaw;
    const n = g.count ?? 1;
    const range = g.range ?? 13;
    for (let i = 0; i < n; i++) {
      const sp = ((g.spread ?? 3) * Math.PI) / 180;
      const a = yaw + (n > 1 ? (i / (n - 1) - 0.5) * sp : (this.rng() - 0.5) * sp);
      const d = tgt ? dist(tgt.x, tgt.z, h.x, h.z) : range * 0.7;
      const lobT = clamp(d / g.speed, 0.25, 1.2);
      this.shoot({
        from: 'hero', via: 'gun', x: h.x + Math.sin(a) * 0.5, z: h.z + Math.cos(a) * 0.5, y: h.y + 1.35,
        vx: Math.sin(a) * (g.lob ? d / lobT : g.speed), vz: Math.cos(a) * (g.lob ? d / lobT : g.speed), vy: g.lob ? 9 * lobT - 1.35 / lobT : 0, gravity: g.lob ? 18 : 0,
        dmg: this.base('gun') * g.dmg, life: g.lob ? 3 : range / g.speed, pierce: g.pierce ?? 0, bounce: g.bounce ?? 0, splash: g.splash ?? 0, push: g.push ?? 2, status: g.status, homing: g.homing ?? 0,
        object: g.shot?.() ?? defaultShot(this.stage), r: 0.22,
      });
    }
    h.kx -= Math.sin(yaw) * 0.8;
    h.kz -= Math.cos(yaw) * 0.8;
    this.bus.emit('shoot', { sound: g.sound ?? 'rivet', x: h.x, z: h.z });
    for (const k of this.wear.hooks) k.shoot?.(this);
  }

  private stepUse(input: Input): void {
    const h = this.hero;
    this.near = null;
    let bd = 1.5;
    for (const p of this.land.props) {
      if (!p.label || p.used) continue;
      // a cage is bigger than the person in it
      const d = dist(p.x, p.z, h.x, h.z) - p.r - (p.kind === 'tenant' ? 0.6 : 0);
      if (d < bd) {
        bd = d;
        this.near = p;
      }
    }
    if (!input.use) return;
    if (this.near) this.useProp(this.near);
    else if (this.offer) this.equip(this.offer.item.uid);
  }
  useProp(p: Prop): void {
    if (p.used) return;
    const once = p.kind === 'chest' || p.kind === 'bigchest' || p.kind === 'switch' || p.kind === 'tenant' || p.kind === 'soup';
    if (once) p.used = true;
    p.onUse?.(this);
    this.bus.emit('use', { prop: p });
    if (p.kind === 'chest' || p.kind === 'bigchest') {
      this.bus.emit('open', { prop: p });
      const big = p.kind === 'bigchest';
      this.after(0.35, () => {
        this.dropLoot(p.x, p.z + 0.4, { item: this.roll({ min: big ? 'offbook' : 'issue' }), coupons: big ? 14 : 5, ammo: true });
        if (big) this.dropLoot(p.x, p.z + 0.4, { item: this.roll() });
      });
    } else if (p.kind === 'soup') {
      this.heal(1);
      this.hero.soupCd = 0;
      this.hero.ammo = this.hero.ammoMax;
    } else if (p.kind === 'tenant') {
      const id = p.tag ?? 'tenant';
      if (!this.profile.tenants.includes(id)) this.profile.tenants.push(id);
      this.save();
      const f = addFriend(this, id, p.x, p.z, 'follow');
      this.bus.emit('tenant', { id, name: f.name });
    }
  }

  /**
   * A knock or a dodge can wedge the Fitter behind a chest with no gap wide enough to leave by. If pushing gets nowhere
   * and no direction leads out, he climbs over: walls still count, furniture doesn't until he's clear of it.
   */
  private unwedge(input: Input, dt: number): void {
    const h = this.hero;
    if (this.climb > 0) {
      this.climb -= dt;
      const p = { x: h.x, z: h.z };
      this.land.collide(p, h.r);
      if (this.climb <= 0 && Math.hypot(p.x - h.x, p.z - h.z) > 0.01) this.climb = dt;
      return;
    }
    const push = Math.hypot(input.mx, input.mz) > 0.3 && Math.hypot(h.vx, h.vz) > 1;
    // net progress, as being shoved from chest to wall and back also counts as stuck
    if (!push || Math.hypot(h.x - this.lastX, h.z - this.lastZ) > 0.3) {
      this.pinned = 0;
      this.lastX = h.x;
      this.lastZ = h.z;
    } else this.pinned += dt;
    if (this.pinned < 0.35) return;
    this.pinned = 0;
    for (let i = 0; i < 12; i++) {
      const p = { x: h.x, z: h.z };
      for (let s = 0; s < 12; s++) {
        p.x += Math.sin((i * Math.PI) / 6) * 0.12;
        p.z += Math.cos((i * Math.PI) / 6) * 0.12;
        this.land.collide(p, h.r);
      }
      if (Math.hypot(p.x - h.x, p.z - h.z) > 0.9) return;
    }
    this.climb = 0.25;
  }
  private lastX = 0;
  private lastZ = 0;

  /** Is this floor, rather than wall or drop? */
  private floorAt(x: number, z: number): boolean {
    const g = this.land.grid;
    const i = Math.floor(x) - g.ox;
    const j = Math.floor(z) - g.oz;
    return i >= 0 && j >= 0 && i < g.w && j < g.h && g.walk[j * g.w + i] === 1;
  }
  private through(ax: number, az: number, bx: number, bz: number): boolean {
    const n = Math.ceil(dist(ax, az, bx, bz) / 0.25);
    for (let i = 1; i <= n; i++) if (!this.floorAt(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n)) return true;
    return false;
  }
  private lastGood = { x: 0, z: 0 };
  /** Whatever leant on you this step, you're still in the room. Big things can press harder than a wall can push back. */
  private keepIn(): void {
    const h = this.hero;
    const was = this.lastGood;
    const p = { x: h.x, z: h.z };
    this.land.collide(p, h.r, this.climb > 0);
    // more than a step away is somebody putting you there on purpose
    if (this.floorAt(p.x, p.z) && (dist(p.x, p.z, was.x, was.z) > 3 || !this.through(was.x, was.z, p.x, p.z))) {
      h.x = was.x = p.x;
      h.z = was.z = p.z;
    } else {
      h.x = was.x;
      h.z = was.z;
    }
  }
  private moveBody(b: Body, dt: number): void {
    this.freePos.x = b.x + (b.vx + b.kx) * dt;
    this.freePos.z = b.z + (b.vz + b.kz) * dt;
    this.land.collide(this.freePos, b.r, b === this.hero && this.climb > 0);
    b.x = this.freePos.x;
    b.z = this.freePos.z;
    const k = Math.exp(-dt / 0.11);
    b.kx *= k;
    b.kz *= k;
    b.y = ease(b.y, this.land.heightAt(b.x, b.z), 0.05, dt);
  }

  private stepFoes(dt: number): void {
    const h = this.hero;
    for (let i = this.foes.length - 1; i >= 0; i--) {
      const f = this.foes[i];
      const x0 = f.x;
      const z0 = f.z;
      f.st += dt;
      f.age += dt;
      f.ouch = Math.max(0, f.ouch - dt / 0.2);
      f.hyped = Math.max(0, f.hyped - dt);
      if (f.dead) {
        f.vx = f.vz = 0;
        this.moveBody(f, dt);
        const gone = f.def.role === 'boss' ? 4 : 1.1;
        f.view.gone(clamp((f.st - gone * 0.55) / (gone * 0.45), 0, 1));
        if (f.st > gone) {
          f.view.dispose();
          this.foes.splice(i, 1);
        }
        continue;
      }
      if (f.status.live > 0) {
        f.hp = Math.max(1, f.hp - T.hero.tool * power(this.level) * 0.35 * dt);
      }
      for (const s of Object.keys(f.status) as Status[]) f.status[s] = Math.max(0, f.status[s] - dt);
      const d = dist(f.x, f.z, h.x, h.z);
      if (!f.awake) {
        if (d < T.foe.wake && this.land.sight(f.x, f.z, h.x, h.z) && !h.dead) {
          for (const q of this.foes) if (!q.awake && (q === f || (f.enc && q.enc === f.enc))) {
            q.awake = true;
            q.state = 'idle';
            q.st = 0;
            this.bus.emit('foeWake', { foe: q });
          }
        }
        f.wx = f.wz = 0;
      } else if (f.status.dizzy > 0) {
        f.wx = f.wz = 0;
        if (f.def.role !== 'boss' && f.tell > 0) {
          // a dazed foe drops what it was about to do
          f.tell = 0;
          f.state = 'idle';
          f.st = 0;
        }
      } else if (h.dead) f.wx = f.wz = 0;
      else {
        f.def.think(f, this, dt);
        if (f.promoted) quirkStep(f, this, dt);
      }
      let sp = f.status.damp > 0 ? 0.6 : 1;
      if (f.hyped > 0) sp *= 1.35;
      if (f.quirks.includes('brisk')) sp *= 1.35;
      f.vx = ease(f.vx, f.wx * sp, 0.09, dt);
      f.vz = ease(f.vz, f.wz * sp, 0.09, dt);
      if (!f.away && f.def.mass !== Infinity)
        for (const q of this.foes) {
          if (q === f || q.dead || q.away) continue;
          const dx = f.x - q.x;
          const dz = f.z - q.z;
          const min = (f.r + q.r) * T.foe.sepR;
          const d2 = dx * dx + dz * dz;
          if (d2 > min * min || d2 < 1e-6) continue;
          const dd = Math.sqrt(d2);
          const push = ((min - dd) / dd) * Math.min(1, dt * 14) * (q.def.mass / (q.def.mass === Infinity ? q.def.mass : f.def.mass + q.def.mass) || 1);
          f.x += dx * push;
          f.z += dz * push;
        }
      if (!f.away && h.act !== 'dodge' && d < f.r + h.r && d > 0.001) {
        const over = f.r + h.r - d;
        const hx = (h.x - f.x) / d;
        const hz = (h.z - f.z) / d;
        const share = f.def.mass > 3 ? 1 : 0.35;
        h.x += hx * over * share;
        h.z += hz * over * share;
        if (f.def.mass !== Infinity) {
          f.x -= hx * over * (1 - share);
          f.z -= hz * over * (1 - share);
        }
      }
      this.moveBody(f, dt);
      // one shoved through a wall would hold a locked room shut for good
      if (f.def.role !== 'boss' && !this.floorAt(f.x, f.z) && this.floorAt(x0, z0)) {
        f.x = x0;
        f.z = z0;
      }
      f.view.tint(f.hyped > 0 ? 1 : 0.6, f.status.live > 0 ? 0.95 : f.hyped > 0 ? 0.45 : 0.8, f.hyped > 0 ? 0.3 : 1, Math.max(f.hyped > 0 ? 0.35 : 0, f.status.live > 0 ? 0.4 : 0, f.status.damp > 0 ? 0.25 : 0));
    }
  }

  private stepShots(dt: number): void {
    const h = this.hero;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      s.vy -= s.gravity * dt;
      if (s.homing && s.from === 'hero') {
        const t = this.nearest(s.x, s.z, 7, (f) => !s.hits.has(f.id));
        if (t) {
          const v = Math.hypot(s.vx, s.vz);
          const a = easeAngle(yawOf(s.vx, s.vz), yawOf(t.x - s.x, t.z - s.z), 0.25 / s.homing, dt);
          s.vx = Math.sin(a) * v;
          s.vz = Math.cos(a) * v;
        }
      }
      const nx = s.x + s.vx * dt;
      const nz = s.z + s.vz * dt;
      s.y += s.vy * dt;
      const floor = this.land.heightAt(nx, nz);
      // flat shots keep their height over ramps, so aiming up or down stairs just works
      if (!s.gravity) s.y += floor - this.land.heightAt(s.x, s.z);
      if (!this.land.sight(s.x, s.z, nx, nz)) {
        if (s.bounce > 0) {
          s.bounce--;
          if (!this.land.sight(s.x, s.z, nx, s.z)) s.vx *= -1;
          else s.vz *= -1;
          s.hits.clear();
        } else {
          this.land_(s);
        }
      } else {
        s.x = nx;
        s.z = nz;
      }
      if (!s.dead && s.gravity && s.y <= floor + 0.05) {
        s.y = floor + 0.05;
        this.land_(s);
      }
      if (!s.dead && s.from !== 'foe' && s.y < floor + 2.4) {
        for (const f of this.foes) {
          if (f.dead || f.away || s.hits.has(f.id) || dist(f.x, f.z, s.x, s.z) > f.r + s.r) continue;
          s.hits.add(f.id);
          const v = Math.hypot(s.vx, s.vz) || 1;
          if (s.splash) {
            this.land_(s, f);
          } else {
            this.hurtFoe(f, s.dmg, s.vx / v, s.vz / v, { via: s.via, push: s.push, status: s.status });
            s.onHit?.(this, s, f);
            if (s.pierce-- <= 0) s.dead = true;
          }
          if (s.dead) break;
        }
        if (!s.dead && !s.gravity)
          for (const p of this.land.props)
            if (p.hp > 0 && !p.used && dist(p.x, p.z, s.x, s.z) < p.r + s.r) {
              this.hitProp(p, s.vx, s.vz, 1);
              s.dead = true;
              break;
            }
      } else if (!s.dead && s.from === 'foe' && s.y < h.y + 2 && dist(h.x, h.z, s.x, s.z) < h.r + s.r) {
        const v = Math.hypot(s.vx, s.vz) || 1;
        if (h.safe <= 0 || h.act !== 'dodge') {
          if (this.hurtHero(s.dmg, s.owner, s.vx / v, s.vz / v, { push: s.push, status: s.status })) {
            s.onHit?.(this, s, null);
            s.dead = true;
          }
        }
      }
      if (s.life <= 0 && !s.dead) {
        if (s.splash) this.land_(s);
        s.dead = true;
      }
      if (s.object) {
        s.object.position.set(s.x, s.y, s.z);
        if (s.spin) s.object.rotation.x += s.spin * dt;
        s.object.rotation.y = yawOf(s.vx, s.vz);
      }
      if (s.dead) {
        s.object?.removeFromParent();
        this.shots.splice(i, 1);
      }
    }
  }
  private land_(s: Shot, on?: Foe): void {
    s.dead = true;
    if (s.splash) this.blast(s.x, s.z, s.splash, s.from === 'foe' ? 'foe' : 'hero', s.dmg, { push: s.push, status: s.status, via: s.via });
    else if (!on) this.fx.burst('chip', s.x, s.y, s.z, { power: 0.2, dx: -Math.sign(s.vx) * 0.4, dz: -Math.sign(s.vz) * 0.4 });
    s.onLand?.(this, s);
  }

  private stepPickups(dt: number): void {
    const h = this.hero;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.t += dt;
      p.vy -= 18 * dt;
      p.y += p.vy * dt;
      const q = { x: p.x + p.vx * dt, z: p.z + p.vz * dt };
      this.land.collide(q, 0.3);
      p.x = q.x;
      p.z = q.z;
      const floor = this.land.heightAt(p.x, p.z) + 0.05;
      if (p.y < floor) {
        p.y = floor;
        p.vy = Math.abs(p.vy) > 2 ? Math.abs(p.vy) * 0.35 : 0;
        p.vx *= 0.5;
        p.vz *= 0.5;
      }
      // the light comes on where it settles, not where it was thrown from
      if (p.item && !p.off && p.t > 0.4 && p.vy <= 0 && p.y <= floor + 0.01) p.off = this.fx.pillar(p.x, p.z, GRADE_COLOR[itemDef(p.item.def).grade]);
      const d = dist(p.x, p.z, h.x, h.z);
      const need = p.what === 'ammo' ? h.ammo < h.ammoMax : p.what === 'soup' ? h.hp < h.hpMax * 0.98 : true;
      if (p.t > 0.45 && need && !h.dead) {
        const pull = p.what === 'item' ? 1.6 : p.what === 'coupons' ? 4.5 : 2.6;
        if (d < pull) {
          const v = (p.what === 'item' ? 3 : 9) * dt;
          p.x += ((h.x - p.x) / (d || 1)) * Math.min(d, v);
          p.z += ((h.z - p.z) / (d || 1)) * Math.min(d, v);
        }
        if (d < 0.65) {
          if (p.item) this.gain(p.item);
          else {
            if (p.what === 'coupons') this.profile.coupons += p.n;
            else if (p.what === 'ammo') h.ammo = Math.min(h.ammoMax, h.ammo + p.n);
            else this.heal(0.25);
            this.bus.emit('got', { what: p.what as 'coupons' | 'ammo' | 'soup', n: p.n, x: p.x, z: p.z });
          }
          this.unpick(p);
          this.pickups.splice(i, 1);
          continue;
        }
      }
      if (p.object) {
        p.object.position.set(p.x, p.y + (p.item ? 0.12 + Math.sin(p.t * 3) * 0.06 : 0), p.z);
        p.object.rotation.y = p.t * 1.6;
      }
    }
  }

  dispose(): void {
    this.save();
    for (const f of this.foes) f.view.dispose();
    this.bus.clear();
  }
}

/** Keep one-shot presses from two inputs. */
function merge(a: Input | null, b: Input): Input {
  if (!a) return b;
  return { ...b, dodge: a.dodge || b.dodge, soup: a.soup || b.soup, use: a.use || b.use, wave: a.wave || b.wave, device: [a.device[0] || b.device[0], a.device[1] || b.device[1], a.device[2] || b.device[2]] };
}

let rivet: THREE.BufferGeometry | null = null;
function defaultShot(stage: Stage): THREE.Object3D {
  rivet ??= new THREE.BoxGeometry(0.09, 0.09, 0.4);
  void stage;
  return new THREE.Mesh(rivet, (shotMat ??= new THREE.MeshBasicMaterial({ color: 0xffe2a0 })));
}
let shotMat: THREE.MeshBasicMaterial | null = null;

export { quirkBite };
