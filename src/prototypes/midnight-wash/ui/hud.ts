import { ArrowLeft, ArrowRight, Building2, CarFront, CircleParking, CloudFog, CloudRain, Crown, Flag, Moon, Mountain, Package, Pause, Ship, Siren, Waves, type IconNode } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Input, InputMode } from '../core/input';
import { clamp, damp } from '../core/rng';
import type { LegKind, LegSpec, PlaceId } from '../core/types';
import type { Game } from '../game';
import { inFog, legNo, LEGS, PLACES } from '../run/night';
import { type Moment, yen } from '../run/run';
import { rivalById } from '../run/rivals';
import { carById } from '../run/save';
import { CHARMS } from '../run/charms';
import { Sim } from '../sim/sim';
import { button, el, flag, press, rivalSeal, text, Words } from './bits';
import { Pedals } from './pedals';
import { carSticker } from './sketch';
import { changes, spoken, turns } from './swap';
import { partSketch } from './things';

/** What you'd call them to their face. */
export const shortName = (n: string): string => (/^(Madam|Mr|DJ) /.test(n) ? n : n.split(' ')[0]!);
export const KIND: Record<LegKind, { icon: IconNode; word: string }> = {
  cruise: { icon: Moon, word: 'Quiet road' }, duel: { icon: Flag, word: 'Race' }, courier: { icon: Package, word: 'Delivery' },
  patrol: { icon: Siren, word: 'Police' }, parking: { icon: CircleParking, word: 'Rest area' }, boss: { icon: Crown, word: 'Boss race' },
};
/** What sort of place it is, at a glance: the docks, the city, the mountain, the sea. */
export const PLACE: Record<PlaceId, IconNode> = { bayshore: Ship, inner: Building2, touge: Mountain, coast: Waves };
export const placeName = (s: LegSpec): string => PLACES[s.place].sign[1].toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
type Cue = 'go' | 'near' | 'look' | 'boost' | 'flash' | 'slide' | 'fork' | 'duel';
/** On touch these are painted on the controls themselves (ui/pedals.ts). */
const PAINTED: readonly Cue[] = ['go', 'boost', 'flash', 'look', 'slide'];

/** Metres before a fork that its roads are on show: about ten seconds, much as the signs on the road. In the middle of a race they're small until you have to choose. */
const ROADS = { from: 600, race: 320 };

/** What you see while driving: the run on the left (how far, how much money), your car on the right (how fast, what shape it's in), what's fitted in the middle. Everything else comes when it matters and goes again, and nothing needs reading to drive. */
export class Hud {
  readonly root = el('mw-hud');
  readonly pause: HTMLButtonElement;
  private digits = [0, 1, 2].map(() => h('i')); private was = [-1, -1, -1];
  private night: HTMLElement[] = []; private purse = new Words(h('b')); private cashWas = -1; private luck = h('b'); private luckBox = el('mw-luck off', partSketch('charm', 30), this.luck); private luckWas = -1; private notes = el('mw-notes');
  private car = h('canvas', { 'aria-hidden': 'true' }); private body = el('mw-body', this.car); private share = h('b', { 'aria-hidden': 'true' }); private shareWas = -1; private carKey = ''; private bodyWas = 0; private bodySaid = -1;
  private nerve = h('i', { class: 'mw-fill' }); private nerveBox = el('mw-nerve', text('span', '', 'Boost'), el('mw-track', this.nerve));
  private heat = el('mw-heat'); private dabs: HTMLElement[] = [];
  private here = el('mw-here'); private hereFor = '';
  private duel: HTMLElement; private you = h('i', { class: 'mw-fill' }); private them = h('i', { class: 'mw-fill' }); private theirName = text('span', 'mw-label', ''); private seal = el('mw-duel-seal'); private duelFor = '';
  private slot = el('mw-slot'); private fork: HTMLElement | null = null; private forkSides: HTMLElement[] = [];
  /** One word for what just happened, beside the number it changed: Boost, and what shape the car's in. */ private feat = el('mw-feat off'); private featFor = 0; private featNow = ''; private drift = 0; private care = el('mw-care off'); private careFor = 0; private careWhy = '';
  private near = el('mw-near'); private nearFor = 0; private nearCash = 0;
  private cue = el('mw-cue'); private cueNow: Cue | '' = ''; private cueFor = 0; private cueMode = ''; private read = 0;
  private job = el('mw-job'); private jobFill = h('i', { class: 'mw-fill' }); private jobName = text('span', 'mw-label', ''); private jobKind = ''; private cop = el('mw-cop', icon(Siren, 18)); private copAt = 0; private jobSaid = '';
  private shown = { nerve: 0, body: 1, you: 1, them: 1 };
  private slideHint = 0; private steered = 0; private missed = 0;
  /** In the middle of the picture, and hardly a word: the goal, a duel won or lost. */
  private banner = el('mw-banner'); private bannerFor = 0; private crashed = false;
  /** Whoever's behind you: their lamps at the foot of the picture. */
  private lamps = el('mw-lamps', h('i'), h('i')); private lampsGo = 0;
  /** Their seal over their roof, and how to start a race with them. */
  private tag = el('mw-mark'); private tagFor = ''; private tagOn = false;
  private pedals: Pedals | null; private gas: HTMLElement | null;
  /** Said once, for people who can't see the page. */
  readonly live = h('div', { class: 'mw-live', role: 'status' });

  constructor(private game: Game, private input: Input | null, onPause: () => void) {
    this.pause = button('Pause', onPause, { kind: 'bare', icon: Pause, class: 'mw-pause' }); this.pause.setAttribute('aria-label', 'Pause'); this.pause.querySelector('span')!.remove();
    const dots = el('mw-night'); dots.setAttribute('role', 'img'); for (let i = 0; i < LEGS; i++) { const d = h('i'); if (i % 4 === 3) d.className = 'boss'; this.night.push(d); dots.append(d); } dots.append(h('i', { class: 'sun' }));
    this.body.setAttribute('role', 'img'); this.heat.setAttribute('role', 'img'); this.heat.setAttribute('aria-label', 'Engine hot'); this.job.setAttribute('role', 'img');
    this.duel = el('mw-duel', el('mw-side', text('span', 'mw-label', 'You'), el('mw-track mw-you', this.you)), el('mw-side', this.theirName, el('mw-track mw-them', this.them)), this.seal); this.duel.setAttribute('role', 'img');
    this.slot.append(this.cue);
    this.root.append(this.lamps, this.tag, el('mw-tonight', text('span', 'mw-label', 'Progress'), dots, this.here, el('mw-cash', this.purse.node, this.notes), this.luckBox), this.duel,
      el('mw-mine', el('mw-speed', el('mw-digits', ...this.digits), h('span', { class: 'mw-unit' }, 'km/h')), this.pause, el('mw-kit', text('span', 'mw-label', 'Condition'), this.heat, this.body, this.share, this.care, this.nerveBox), this.job), this.slot, this.near, this.banner);
    this.pedals = input && new Pedals(game, input); if (this.pedals) this.root.insertBefore(this.pedals.root, this.slot);
    this.nerveBox.append(this.feat); this.gas = this.pedals?.root.querySelector<HTMLElement>('.mw-ped-gas') ?? null;
    for (const e of this.passing) flag(e, 'off', true);
  }
  /** What comes and goes. */
  private get passing(): HTMLElement[] { return [this.duel, this.heat, this.near, this.cue, this.job, this.banner, this.lamps, this.tag]; }

  /** A new road under the wheels: forget what was on screen. */
  reset(): void {
    this.pedals?.reset();
    this.fork?.remove(); this.fork = null; this.nearFor = this.cueFor = this.bannerFor = this.lampsGo = 0; this.cueNow = ''; this.notes.replaceChildren(); this.duelFor = ''; this.cashWas = this.luckWas = -1; this.crashed = false; this.missed = this.steered = 0; this.bodyWas = this.game.sim.car.body; flag(this.root, 'wrecked', false);
    for (const e of this.passing) flag(e, 'off', true); this.shown = { nerve: 0, body: this.bodyWas / this.game.sim.car.stats.bodyMax, you: 1, them: 1 };
  }

  update(dt: number): void {
    const { sim, run, save } = this.game, c = sim.car, mode = this.input?.mode ?? 'keys', S = this.shown;
    flag(this.root, 'is-touch', mode === 'touch'); flag(this.root, 'is-boost', c.boosting);
    // Speed: three fixed cells, so nothing shuffles.
    const k = save.set.units === 'mph' ? 2.23694 : 3.6, v = Math.round(c.speed * k), n = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
    n.forEach((d, i) => { const show = i === 2 || v >= 10 ** (2 - i) ? d : -2; if (show !== this.was[i]) { this.was[i] = show; this.digits[i]!.textContent = show < 0 ? '' : String(show); } });
    S.nerve = damp(S.nerve, c.nerve / c.stats.nerveMax, 0.06, dt); fill(this.nerve, S.nerve); flag(this.nerveBox, 'free', sim.rig.free > 0); flag(this.nerveBox, 'full', c.nerve > c.stats.nerveMax * 0.97);
    this.sticker(dt);
    const at = legNo(sim.leg.spec.id) - 1; this.night.forEach((d, i) => { flag(d, 'done', i < at); flag(d, 'now', i === at); });
    const S0 = sim.leg.spec; if (this.hereFor !== S0.place) { const was = this.hereFor; this.hereFor = S0.place; this.here.replaceChildren(icon(PLACE[S0.place], 16), text('span', '', placeName(S0))); if (was) restart(this.here); }
    if (run.ended?.how === 'wrecked' && !this.crashed) { this.crashed = true; flag(this.root, 'wrecked', true); this.bannerFor = 0; flag(this.banner, 'off', true); this.live.textContent = `${run.ended.blow?.what ?? 'Wrecked'}.`; }
    this.pedals?.update(dt); this.race(dt); this.behind(dt); this.jobs(dt); this.roads(); this.teach(dt, mode);
    if (this.bannerFor > 0) { this.bannerFor -= dt; flag(this.banner, 'off', this.bannerFor <= 0); }
    // Near misses pay beside the car, where you're already looking; the more in a row, the bigger it's written.
    for (const e of sim.events) if (e.t === 'police' && e.phase === 'lost') this.shout('is-plain', 1.8, 'You got away from the police.', icon(Siren, 22), text('span', '', 'You got away')); else if (e.t === 'round') restart(this.seal, 'mad'); else if (e.t === 'near') { this.near.replaceChildren(`+¥${yen(this.nearCash)}`, text('span', '', `${e.squeeze ? 'Squeezed through' : e.oncoming ? 'Near miss, oncoming' : 'Near miss'}${e.chain > 1 ? ` ×${e.chain}` : ''}`)); this.near.style.setProperty('--side', String(e.side)); this.near.style.setProperty('--chain', String(Math.min(6, e.chain - 1))); this.nearFor = 1.1; restart(this.near); restart(this.nerveBox, 'fed'); }
    this.feats(dt);
    if (this.nearFor > 0) { this.nearFor -= dt; flag(this.near, 'off', this.nearFor <= 0); }
    // What you have is always there: it's half of which road to take.
    const luck = run.charms - this.game.owed; if (this.luckWas !== luck) { const more = this.luckWas < 0 ? 0 : luck - this.luckWas; this.luckWas = luck; this.luck.textContent = String(luck); flag(this.luckBox, 'off', !luck); if (more > 0) { restart(this.luckBox, 'paid'); this.live.textContent = `${more} ${more === 1 ? 'charm' : 'charms'}. ${luck} tonight.`; } }
    if (this.cashWas !== run.cash) { if (this.cashWas >= 0 && run.cash > this.cashWas) restart(this.purse.node, 'paid'); this.cashWas = run.cash; this.purse.set(`¥${yen(run.cash)}`); }
  }

  /** Boost filling up by itself and a hit that cost nothing are mysteries until somebody names them. Small, and gone again. */
  private feats(dt: number): void {
    const { sim } = this.game, c = sim.car, by = this.input?.mode === 'touch' && this.gas || this.nerveBox; if (this.feat.parentElement !== by) by.append(this.feat); this.drift = c.slide > 0.35 ? this.drift + dt : 0;
    for (const e of sim.events) {
      if (e.t === 'pass' && e.you) this.feature('Overtake'); else if (e.t === 'overheat') this.feature('Too hot', true); else if (e.t === 'cooled') this.feature('Cooled down');
      else if (e.t === 'guard') this.cared('Hit blocked'); else if (e.t === 'leg') this.careWhy = 'Repairs'; else if (e.t === 'wall' && e.power > 0.08) this.cared('Hit the barrier', true); else if (e.t === 'bump' && e.power > 0.08) this.cared('Crash', true);
    }
    if (!c.cooked) { if (this.drift > 0.45) this.feature('Drift'); else if (c.draft > 0.3 && !c.boosting) this.feature('Slipstream'); }
    if (this.featFor > 0) { this.featFor -= dt; if (this.featFor <= 0) { flag(this.feat, 'off', true); this.featNow = ''; } } if (this.careFor > 0) { this.careFor -= dt; flag(this.care, 'off', this.careFor <= 0); }
  }
  private feature(t: string, bad = false): void { this.featFor = 0.9; if (this.featNow === t) return; this.featNow = t; this.feat.textContent = t; flag(this.feat, 'is-bad', bad); restart(this.feat); }
  private cared(t: string, bad = false): void { this.careFor = 1.3; this.care.textContent = t; flag(this.care, 'is-bad', bad); restart(this.care); }

  private carIn = 0;
  /** The car on the corner of the page: its paint is what's left of it. */
  private sticker(dt: number): void {
    const { sim, run, save } = this.game, c = sim.car, S = this.shown, max = c.stats.bodyMax, limit = sim.mods.heatLimit, hot = clamp((c.heat / limit - 0.6) / 0.4, 0, 1);
    S.body = damp(S.body, c.body / max, 0.16, dt);
    const key = [run.car, save.paint[run.car] ?? 0, Math.round(S.body * 48), Math.round(hot * 5)].join();
    this.carIn -= dt; if (key !== this.carKey && this.carIn <= 0) { this.carIn = 0.1; // paint runs in steps, not sixty times a second
      this.carKey = key; carSticker(this.car, run.car, carById(run.car).paints[save.paint[run.car] ?? 0]!.rgb, 104, clamp(S.body, 0, 1), hot); }
    if (c.body < this.bodyWas - 1) restart(this.body, 'hit'); else if (c.body > this.bodyWas + 2) { restart(this.body, 'mend'); this.cared(`+${Math.round(((c.body - this.bodyWas) / max) * 100)}% ${this.careWhy || 'Repairs'}`); this.careWhy = ''; } this.bodyWas = c.body;
    const low = c.body < max * 0.28, pc = c.body > 0 ? Math.max(1, Math.round((c.body / max) * 100)) : 0; flag(this.body, 'low', low); flag(this.share, 'low', low);
    if (pc !== this.shareWas) { this.shareWas = pc; this.share.textContent = `${pc}%`; }
    const say = Math.ceil(c.body); if (say !== this.bodySaid) { this.bodySaid = say; this.body.setAttribute('aria-label', `Condition ${pc}%`); }
    // Heat: only once it's worth knowing.
    if (!this.dabs.length) { this.dabs = Array.from({ length: 8 }, (_, i) => { const d = h('i'); d.style.setProperty('--i', String(i / 7)); return d; }); this.heat.append(...this.dabs); }
    flag(this.heat, 'off', c.heat < limit * 0.6 && !c.cooked); flag(this.heat, 'cooked', c.cooked); this.dabs.forEach((d, i) => flag(d, 'on', c.cooked || c.heat / limit > (i + 0.35) / 8));
  }

  /** Two strokes, yours and theirs. */
  private race(dt: number): void {
    const { sim } = this.game, D = sim.duel, r = sim.rival, S = this.shown; flag(this.duel, 'off', !D.on); if (!D.on || !r) return;
    const max = Math.max(1, D.full);
    if (this.duelFor !== r.id) { this.duelFor = r.id; const w = rivalById(r.id); this.seal.replaceChildren(rivalSeal(w, 28)); this.theirName.textContent = w.boss ? `${shortName(w.name)}, boss` : shortName(w.name); S.you = S.them = 1; this.live.textContent = `Racing ${w.name}.`; }
    S.you = damp(S.you, D.you / 100, 0.08, dt); S.them = damp(S.them, D.them / max, 0.08, dt); fill(this.you, S.you); fill(this.them, S.them);
    flag(this.duel, 'you-low', D.you < 30); flag(this.duel, 'them-low', D.them < max * 0.3); flag(this.duel, 'losing', D.gap < 0);
    const say = `You ${Math.round(D.you / 10) * 10}%, them ${Math.round((D.them / max) * 10) * 10}%`; if (this.duel.ariaLabel !== say) this.duel.ariaLabel = say;
  }

  /** Their seal over their roof while they're up the road, where x and y say (-1 to 1, as the camera sees it). */
  mark(x: number, y: number, seen: boolean): void {
    const { sim } = this.game, r = sim.rival, up = r ? Sim.along(r) - Sim.along(sim.car) : 0, on = seen && !!r && !this.crashed && (sim.duel.on ? up > 9 : r.waiting && up > 9 && up < 170);
    this.tagOn = on; flag(this.tag, 'off', !on); if (!on || !r) return;
    const mode = this.input?.mode ?? 'keys', key = r.id + mode;
    if (this.tagFor !== key) { this.tagFor = key; const w = rivalById(r.id); this.tag.replaceChildren(rivalSeal(w, 30), mode === 'touch' ? '' : el('mw-dare', press(mode, 'flash'), 'to race')); }
    flag(this.tag, 'dare', !!r.waiting && up < 74);
    this.tag.style.transform = `translate(${(((x + 1) / 2) * innerWidth).toFixed(1)}px, ${Math.max(112, ((1 - y) / 2) * innerHeight).toFixed(1)}px)`;
  }

  /** You can't see them, so you see their lamps: which side they're on, and how close. */
  private behind(dt: number): void {
    const { sim } = this.game, D = sim.duel, r = sim.rival, c = sim.car, on = D.on && !!r && D.gap > 6.5 && D.gap < 260 && !this.crashed; this.lampsGo = Math.max(0, this.lampsGo - dt);
    if (on && r) {
      // Same road: their real place on it. Past a fork, near enough behind.
      const side = clamp((r.leg === c.leg ? r.d - c.d : 0) / 7.5, -1, 1), size = clamp(15 / D.gap, 0.2, 1.05);
      this.lamps.style.transform = `translateX(${(side * innerWidth * 0.36).toFixed(1)}px)`; this.lamps.style.setProperty('--k', size.toFixed(2));
    }
    flag(this.lamps, 'off', !on && !this.lampsGo); flag(this.lamps, 'going', !on && this.lampsGo > 0);
  }

  private shout(tone: string, life: number, say: string, ...what: (Node | string)[]): void { this.banner.className = `mw-banner ${tone}`; this.banner.replaceChildren(...what); this.bannerFor = life; restart(this.banner); this.live.textContent = say; }
  /** Won: their seal comes down like a stamp. Lost: it goes off with what was yours. */
  private verdict(m: Extract<Moment, { t: 'verdict' }>): void {
    const n = shortName(m.who.name);
    if (m.won) { this.careWhy = 'Race won'; this.lampsGo = 1.6; this.shout('is-won', 1.9, `You beat ${n}.`, rivalSeal(m.who, 76), text('b', '', m.who.boss === 3 ? 'Last boss beaten' : m.who.boss ? 'Boss beaten' : 'You won'), ...(m.who.boss ? [el('mw-won-luck', partSketch('charm', 40), text('b', '', `+${CHARMS.boss}`))] : [])); return; }
    const c = m.lost, sum = m.cash ? `¥${yen(m.cash)}` : ''; if (c?.off) { this.shout('is-lost is-taken', 5.5, `You lost. ${n} takes a part. ${spoken(c).replace('Replaces', 'You lose')}`, text('b', 'mw-taken-say', 'You lost this part'), turns(c, 88, rivalSeal(m.who, 50)), changes(c)); return; }
    this.shout('is-lost', 2.8, sum ? `You lost. ${n} takes ${sum}.` : `You lost to ${n}.`, rivalSeal(m.who, 44), text('span', '', sum ? `You lost ${sum}` : 'You lost'));
  }

  /** A parcel at its door gets the same fuss as a race won: what it was, what it paid, and whether it's still in one piece. */
  private delivered(m: Extract<Moment, { t: 'delivered' }>): void {
    const art = partSketch('parcel', 92); if (!m.n) { this.shout('is-lost', 2.6, 'The parcel was destroyed. No pay.', art, text('span', '', 'Parcel destroyed, no pay')); return; }
    const whole = m.health >= 95; this.shout('is-won is-delivered', 2.6, `Delivered${whole ? ' in perfect shape' : ''}. You earned ¥${yen(m.n)}.`, art, el('', text('b', '', 'Delivered'), text('b', 'mw-pay', `+¥${yen(m.n)}`), whole && text('span', 'mw-bonus', 'Perfect: 25% bonus')));
  }

  /**
   * The seat beside you: how much of the parcel's left. Or the lights behind you: where they are between far off (left) and on your bumper (right). There's no
   * bar to wonder about: a siren that comes at your car, and words that say which way it's going.
   */
  private jobs(dt: number): void {
    const { sim } = this.game, L = sim.law, law = L.on && L.chasing > 0, on = sim.cargo.on || law, kind = law ? 'law' : 'cargo'; flag(this.job, 'off', !on); if (!on) { this.jobKind = ''; return; } // it comes up as the parcel lands
    if (this.jobKind !== kind) { this.jobKind = kind; this.jobName.textContent = 'Parcel'; this.jobSaid = ''; this.copAt = 0; this.job.replaceChildren(this.jobName, ...(kind === 'cargo' ? [icon(Package, 20), el('mw-track', this.jobFill)] : [el('mw-chase', this.cop), icon(CarFront, 20)])); flag(this.job, 'law', kind === 'law'); restart(this.job); }
    let say: string;
    if (law) {
      // Caught at 1, away at 0: near it's how long they've had you, far it's how nearly they've given up.
      const at = (L.caught / 100) * (1 - L.lost), was = this.copAt; this.copAt = damp(was, at, 0.12, dt); this.cop.style.transform = `translateX(${(this.copAt * 100).toFixed(1)}%)`;
      const away = L.lost > 0.02 || (this.jobSaid === 'away' ? at <= was + 0.004 : at < was - 0.02), words = at > 0.72 ? 'hot' : away ? 'away' : 'near';
      if (words !== this.jobSaid) { this.jobSaid = words; this.jobName.textContent = words === 'hot' ? 'Nearly caught!' : words === 'away' ? 'Getting away' : 'Police chasing you'; flag(this.job, 'away', words === 'away'); flag(this.job, 'hot', words === 'hot'); }
      say = `${this.jobName.textContent} ${Math.round(at * 10) * 10}% of the way to being caught`;
    } else { const v = sim.cargo.health / 100; say = `Parcel ${Math.round(v * 10) * 10}%`; fill(this.jobFill, v); }
    if (this.job.ariaLabel !== say) this.job.ariaLabel = say;
  }

  /** Which place each side goes to, and what for: for the last stretch only. Small while you're racing, until it's time to choose, and on a short screen while there's a banner under them. */
  private told = false;
  private beat = 0; private turn = 0;
  private roads(): void {
    const { sim, run } = this.game, L = sim.leg, left = L.length - sim.car.s, fork = L.next.length > 1, near = fork && left < ROADS.from, up = near && left > 78;
    if (near && !this.told) { this.told = true; this.live.textContent = L.next.map((n, i) => { const w = run.worth(n.spec); return `${i ? 'Right' : 'Left'}: ${placeName(n.spec)}, ${w.what}, ${w.get}.`; }).join(' '); } else if (!near) this.told = false;
    // Their seals take a while to paint: one now and then, long before the signs are up.
    if (fork && !near && (this.beat = (this.beat + 1) % 40) === 0) { const who = L.next[(this.turn ^= 1)]!.spec.rival; if (who) rivalSeal(rivalById(who), 20); }
    if (up && !this.fork) { this.forkSides = L.next.map((n, i) => this.road(n.spec, i)); this.fork = el('mw-fork', ...this.forkSides); this.slot.append(this.fork); }
    else if (!up && this.fork) { const f = this.fork; this.fork = null; f.classList.add('off'); setTimeout(() => f.remove(), 250); }
    if (this.fork) { flag(this.fork, 'small', (left > ROADS.race && sim.duel.on) || (this.bannerFor > 0 && innerHeight <= 480)); const at = sim.heading(); this.forkSides.forEach((s, i) => { flag(s, 'on', i === at); }); }
  }
  private road(s: LegSpec, i: number): HTMLElement {
    const who = s.rival && rivalById(s.rival), pay = s.kind === 'courier' ? this.game.run.worth(s).pay : '';
    const sky = s.weather.rain > 0.2 ? icon(CloudRain, 16) : inFog(s) && icon(CloudFog, 16);
    return el(`mw-road mw-road-${i ? 'r' : 'l'} is-${s.kind}`, icon(i ? ArrowRight : ArrowLeft, 22), el('mw-road-in', el('mw-road-at', icon(PLACE[s.place], 18), text('b', '', placeName(s)), sky), el('mw-road-for', who ? rivalSeal(who, 20) : icon(KIND[s.kind].icon, 16), text('span', '', KIND[s.kind].word), pay && text('b', 'mw-wide-only', pay))));
  }

  private note(t: string, bad = false): void { const n = el(`mw-note${bad ? ' is-bad' : ''}`, t); this.notes.replaceChildren(n); setTimeout(() => { n.classList.add('off'); setTimeout(() => n.remove(), 260); }, 2400); }
  /** What the run has to say. */
  hear(m: Moment): void {
    if (m.t === 'stakes') this.live.textContent = `Rival on this road: ${m.stakes.rival.name}.`;
    else if (m.t === 'verdict') this.verdict(m);
    else if (m.t === 'goal') this.shout('is-goal', 2.6, 'Be driving when the sun comes up.', h('i', { 'aria-hidden': 'true' }), 'Drive till sunrise');
    else if (m.t === 'news') { this.live.textContent = m.text; if (m.text.startsWith('You hit nothing')) this.careWhy = 'No hits'; }
    else if (m.t === 'delivered') this.delivered(m);
    else if (m.t === 'saved') this.shout('is-saved', 2.6, 'Second chance. You would have been wrecked.', partSketch('tape', 66), text('span', '', 'Second chance used'));
    else if (m.t === 'cash' && m.why === 'fine') this.shout('is-lost', 2.6, `The police caught you. Fined ¥${yen(-m.n)}.`, icon(Siren, 24), text('span', '', m.n ? `Caught. Fined ¥${yen(-m.n)}` : 'Caught by the police'));
    else if (m.why === 'near') this.nearCash = this.nearFor > 0 ? this.nearCash + m.n : m.n;
    else { this.note(`${m.n < 0 ? '–' : '+'}¥${yen(Math.abs(m.n))}${PAID[m.why] ? ` ${PAID[m.why]}` : ''}`, m.n < 0); this.live.textContent = `${m.n < 0 ? 'Lost' : 'Earned'} ¥${yen(Math.abs(m.n))}.`; }
  }

  // ───────── learning by doing ─────────

  /** At most one hint, a few words long, until you've done the thing. Somebody to race or a road to pick takes over at once; the rest waits its turn. */
  private teach(dt: number, mode: InputMode): void {
    const { sim, save } = this.game, c = sim.car, D = sim.duel, new_ = (q: Cue): boolean => !save.taught.includes(q), learnt = (q: Cue): void => { if (new_(q)) save.taught.push(q); if (this.cueNow === q) this.cueFor = Math.min(this.cueFor, 0.5); };
    if (Math.abs(c.steer) > 0.2 && c.speed > 12) this.steered += dt; if (this.steered > 0.7 && c.throttle > 0.3) learnt('go');
    for (const e of sim.events) { if (e.t === 'near') { this.missed++; learnt('near'); } if (e.t === 'duel' && e.phase !== 'start') learnt('duel'); if (e.t === 'leg' && this.cueNow === 'fork') learnt('fork'); }
    // Nobody's paid for the one they hit.
    if (sim.events.some((e) => (e.t === 'bump' || e.t === 'wall') && e.power > 0.08)) { this.nearFor = 0; flag(this.near, 'off', true); }
    if (c.boosting) learnt('boost'); if (c.slide > 0.5) { this.slideHint += dt; if (this.slideHint > 0.6) learnt('slide'); } if (this.input?.state.lookBack) learnt('look');
    const wait = !!sim.rival?.waiting && Math.abs(Sim.along(c) - Sim.along(sim.rival)) < 70, close = !!this.fork && !this.fork.classList.contains('small') && sim.leg.length - c.s < ROADS.from, calm = !close && !D.on && this.bannerFor <= 0, can = (q: Cue): boolean => new_(q) && !(mode === 'touch' && PAINTED.includes(q));
    let q: Cue | '' = '';
    if (wait && mode !== 'touch') q = 'flash'; else if (close && !D.on && can('fork')) q = 'fork'; else if (can('look') && D.on && D.gap > 12 && !close && (D.time > 6.5 || !new_('duel'))) q = 'look'; else if (D.on && D.time < 12 && D.time > 1.5 && can('duel')) q = 'duel';
    else if (can('go') && sim.time > 0.25) q = 'go'; else if (calm && !this.missed && can('near') && sim.time > 11 && sim.traffic.some((t) => { const g = Sim.along(t) - Sim.along(c); return g > 20 && g < 130; })) q = 'near';
    else if (can('boost') && !new_('near') && c.nerve > 40 && !c.cooked && !close) q = 'boost'; else if (can('slide') && sim.leg.spec.place === 'touge' && Math.abs(c.leg.at(c.s + c.speed * 1.2).curv) > 0.013 && !D.on) q = 'slide';
    if (this.cueFor > 0) { this.cueFor -= dt; this.read += dt; }
    const now = q === 'flash' || q === 'fork' || (q === 'look' && (this.cueNow !== 'duel' || this.read > 3)) || (q === 'duel' && this.cueNow === 'go');
    if (q && q !== this.cueNow && (this.cueFor <= 0 || now)) { if (this.read > 2.5) this.known(this.cueNow); this.cueNow = q; this.cueFor = q === 'go' ? 14 : 6; this.read = 0; this.cueMode = ''; }
    if ((this.cueNow === 'flash' && !wait) || (this.cueNow === 'look' && (!D.on || D.gap < 6)) || (this.cueNow && !can(this.cueNow) && this.cueNow !== 'flash' && new_(this.cueNow))) this.cueFor = 0;
    if (this.cueFor <= 0 && this.cueNow) { if (this.read > 2.5) this.known(this.cueNow); this.cueNow = q === 'flash' ? q : ''; if (this.cueNow) this.cueFor = 1; }
    if (this.cueNow && this.cueMode !== this.cueNow + mode) { this.cueMode = this.cueNow + mode; this.cue.replaceChildren(...this.cueText(this.cueNow, mode)); this.live.textContent = this.cue.textContent; restart(this.cue); }
    flag(this.cue, 'off', !this.cueNow || (this.cueNow === 'flash' && this.tagOn) || (this.bannerFor > 0 && this.cueNow !== 'go')); // the goal and the steering wheel come together
  }
  /** Read once is enough, except how to start a race. */
  private known(q: Cue | ''): void { const T = this.game.save.taught; if (q && q !== 'flash' && !T.includes(q)) T.push(q); }
  private cueText(q: Cue, m: InputMode): (Node | string)[] {
    const P = (a: Parameters<typeof press>[1]): HTMLElement => press(m, a);
    switch (q) {
      case 'go': return [P('go'), 'drive', P('steer'), 'steer'];
      case 'near': return ['Pass cars closely to fill Boost'];
      case 'look': return [P('look'), 'look back'];
      case 'boost': return [P('boost'), 'boost'];
      case 'flash': return [P('flash'), 'to race them'];
      case 'slide': return [P('slide'), 'slide'];
      case 'fork': return ['Steer to pick a road'];
      case 'duel': return ['Stay ahead to win'];
    }
  }
}

/** What the money was for (run/run.ts). A near miss says so beside the car, a delivery and a fine in the middle of the picture. */
const PAID: Record<string, string> = { win: 'Race won', invoice: 'Damage', meter: 'Distance', deal: 'No part' };
const fill = (e: HTMLElement, v: number): void => { e.style.clipPath = `inset(-10% ${((1 - clamp(v, 0, 1)) * 100).toFixed(1)}% -10% 0)`; };
/** Plays an element's entrance again. */
function restart(e: HTMLElement, name = 'pop'): void { e.classList.remove('off', name); void e.offsetWidth; e.classList.add(name); }
