import { CloudFog, CloudRain, CircleParking, Crown, Flag, Moon, Package, Pause, Siren, type IconNode } from 'lucide';
import { h } from '../../../lib/dom';
import { icon } from '../../../lib/icon';
import type { Input } from '../core/input';
import { clamp, damp } from '../core/rng';
import type { LegKind, LegSpec } from '../core/types';
import type { Game } from '../game';
import { inFog, legNo, LEGS, PLACES } from '../run/night';
import type { Page } from '../run/pager';
import { clockText, type Moment, type Stakes, yen } from '../run/run';
import { type Rival, rivalById } from '../run/rivals';
import { after } from '../run/wreck';
import { carById } from '../run/save';
import { Sim } from '../sim/sim';
import { button, el, flag, press, stamp, text, Words } from './bits';
import { carSketch } from './sketch';

/** What you'd call them to their face. */
const shortName = (n: string): string => (/^(Madam|Mr|DJ) /.test(n) ? n : n.split(' ')[0]!);
export const KIND: Record<LegKind, { icon: IconNode; word: string }> = {
  cruise: { icon: Moon, word: 'Quiet road' }, duel: { icon: Flag, word: 'Duel' }, courier: { icon: Package, word: 'Delivery' },
  patrol: { icon: Siren, word: 'Patrol' }, parking: { icon: CircleParking, word: 'Rest' }, boss: { icon: Crown, word: 'Boss' },
};
export const placeName = (s: LegSpec): string => PLACES[s.place].sign[1].toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
type Cue = 'go' | 'near' | 'close' | 'look' | 'boost' | 'flash' | 'slide' | 'heat' | 'fork' | 'duel' | 'cargo' | 'law';

/** Everything you see while driving. Edges only: the road ahead is never covered. */
export class Hud {
  readonly root = el('mw-hud');
  readonly pause: HTMLButtonElement;
  private digits = [0, 1, 2].map(() => h('i')); private was = [-1, -1, -1];
  private clock = new Words(h('b')); private place = new Words(h('span')); private purse = new Words(h('b')); private night: HTMLElement[] = [];
  private nerve = h('i', { class: 'mw-fill' }); private nerveBox: HTMLElement; private heat = el('mw-dabs'); private heatBox: HTMLElement; private heatWord = new Words(h('span')); private dabs: HTMLElement[] = [];
  private bodyArt = el('mw-body-art'); private bodyFill = el('mw-body-fill'); private bodyNum = new Words(h('b')); private bodyBox: HTMLElement; private carKey = '';
  private duel: HTMLElement; private you = h('i', { class: 'mw-fill' }); private them = h('i', { class: 'mw-fill' }); private who = new Words(h('b')); private gap = new Words(h('span')); private gapWho = new Words(h('span', { class: 'mw-gap-who' })); private rounds = el('mw-rounds'); private seal = el('mw-duel-seal'); private duelFor = '';
  private slot = el('mw-slot'); private fork: HTMLElement | null = null; private forkSides: HTMLElement[] = []; private card: HTMLElement | null = null; private cardFor = 0;
  private say = el('mw-say'); private sayFor = 0; private pager = el('mw-pager'); private pagerFor = 0;
  private notes = el('mw-notes'); private near = el('mw-near'); private nearFor = 0; private nearCash = 0; private tow = el('mw-tow', 'Slipstream'); private cue = el('mw-cue'); private cueNow: Cue | '' = ''; private cueFor = 0; private cueMode = '';
  private job: HTMLElement; private jobWord = new Words(h('span')); private jobFill = h('i', { class: 'mw-fill' });
  private touch: { box: HTMLElement; ring: HTMLElement; knob: HTMLElement; b: HTMLElement[] };
  private shown = { nerve: 0, body: 1, you: 1, them: 1, speed: 0 }; private cashWas = 0;
  private slideHint = 0; private steered = 0; private missed = 0; private read = 0;
  /** The big words: the goal, a duel won or lost, what you hit. */
  private banner = el('mw-banner'); private bannerFor = 0; private sayNext: [Rival, string] | null = null; private crashed = 0;
  /** Whoever's behind you: their lamps at the foot of the picture. Held down, the button turns your head. */
  private lamps = el('mw-lamps', h('i'), h('i')); private lampsFar = new Words(h('span')); private lampsGo = 0; private look: HTMLButtonElement;
  /** Looking over your shoulder, by thumb. */
  looking = false;
  /** Said once, for people who can't see the page. */
  readonly live = h('div', { class: 'mw-live', role: 'status' });

  constructor(private game: Game, private input: Input | null, onPause: () => void) {
    this.pause = button('Pause', onPause, { kind: 'bare', icon: Pause, class: 'mw-pause' }); this.pause.setAttribute('aria-label', 'Pause'); this.pause.querySelector('span')!.remove();
    const dots = el('mw-night'); for (let i = 0; i < LEGS; i++) { const d = h('i'); if (i % 4 === 3) d.className = 'boss'; this.night.push(d); dots.append(d); }
    const gauge = (cls: string, name: string, ...kids: (Node | string)[]): HTMLElement => el(`mw-g ${cls}`, text('span', 'mw-g-name', name), ...kids);
    this.nerveBox = gauge('mw-nerve', 'Nerve', el('mw-track', this.nerve)); this.heatBox = gauge('mw-heat', 'Heat', this.heat, this.heatWord.node); this.bodyBox = gauge('mw-body', 'Body', this.bodyArt, this.bodyNum.node);
    this.duel = el('mw-duel', el('mw-side mw-you', text('span', 'mw-duel-name', 'You'), el('mw-track', this.you)), el('mw-duel-mid', this.rounds), el('mw-side mw-them', el('mw-duel-name', this.who.node, this.seal), el('mw-track', this.them)), el('mw-duel-gap', this.gapWho.node, this.gap.node));
    this.job = el('mw-job', this.jobWord.node, el('mw-track', this.jobFill));
    const ring = el('mw-ring'), knob = el('mw-knob'), b = ['Boost', 'Brake', 'Flash'].map((n) => el(`mw-touch-b mw-touch-${n.toLowerCase()}`, text('span', '', n))); this.touch = { box: el('mw-touch', ring, knob, ...b), ring, knob, b };
    this.slot.append(this.cue, this.say);
    this.look = button('Look back', () => {}, { kind: 'bare', class: 'mw-look' }); this.look.addEventListener('pointerdown', (e) => { this.looking = true; try { this.look.setPointerCapture(e.pointerId); } catch { /* already gone */ } });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) this.look.addEventListener(end, () => { this.looking = false; }); this.look.addEventListener('contextmenu', (e) => e.preventDefault());
    this.root.append(
      el('mw-top', el('mw-clock', this.clock.node, el('mw-where', this.place.node, this.purse.node), dots), this.duel, this.pause),
      el('mw-gauges', this.bodyBox, el('mw-bars', this.nerveBox, this.heatBox)), el('mw-speed', el('mw-digits', ...this.digits), h('span', { class: 'mw-unit' }, 'km/h')),
      this.slot, this.job, this.near, this.tow, this.notes, this.pager, this.touch.box, this.look, this.banner); this.root.prepend(this.lamps, this.tag); flag(this.tag, 'off', true); this.lamps.append(this.lampsFar.node);
    for (const e of [this.duel, this.say, this.pager, this.near, this.tow, this.cue, this.job, this.banner, this.lamps, this.look]) flag(e, 'off', true);
  }

  /** A new road under the wheels: forget what was on screen. */
  reset(): void {
    this.fork?.remove(); this.fork = null; this.card?.remove(); this.card = null; this.cardFor = 0; this.sayFor = this.pagerFor = this.nearFor = this.cueFor = 0; this.cueNow = ''; this.notes.replaceChildren(); this.duelFor = ''; this.cashWas = -1; this.bannerFor = this.lampsGo = this.crashed = 0; this.sayNext = null; this.pageHeld = null; this.looking = false; this.missed = this.steered = 0; flag(this.root, 'wrecked', false);
    for (const e of [this.duel, this.say, this.pager, this.near, this.tow, this.cue, this.job, this.banner, this.lamps, this.look]) flag(e, 'off', true); this.shown = { nerve: 0, body: 1, you: 1, them: 1, speed: 0 };
  }

  update(dt: number): void {
    const { sim, run, save } = this.game, c = sim.car, D = sim.duel, mode = this.input?.mode ?? 'keys';
    flag(this.root, 'is-touch', mode === 'touch');
    // Speed: three fixed cells, so nothing shuffles.
    const k = save.set.units === 'mph' ? 2.23694 : 3.6, v = Math.round(c.speed * k), n = [Math.floor(v / 100), Math.floor(v / 10) % 10, v % 10];
    n.forEach((d, i) => { const show = i === 2 || v >= 10 ** (2 - i) ? d : -2; if (show !== this.was[i]) { this.was[i] = show; this.digits[i]!.textContent = show < 0 ? '' : String(show); } });
    flag(this.root, 'is-boost', c.boosting);
    // Nerve, heat, body.
    const S = this.shown, ease = (a: number, b: number, t = 0.09): number => damp(a, b, t, dt);
    S.nerve = ease(S.nerve, c.nerve / c.stats.nerveMax, 0.06); fill(this.nerve, S.nerve); flag(this.nerveBox, 'full', c.nerve > c.stats.nerveMax * 0.97); flag(this.nerveBox, 'empty', c.nerve < 4);
    const want = Math.round(sim.mods.heatLimit / 12.5); if (want !== this.dabs.length) { this.dabs = Array.from({ length: want }, (_, i) => { const d = h('i'); d.style.setProperty('--i', String(i / Math.max(1, want - 1))); return d; }); this.heat.replaceChildren(...this.dabs); }
    const lit = (c.heat / sim.mods.heatLimit) * want; this.dabs.forEach((d, i) => flag(d, 'on', lit > i + 0.35)); flag(this.heatBox, 'hot', c.heat > sim.mods.heatLimit * 0.78); flag(this.heatBox, 'cooked', c.cooked); this.heatWord.set(c.cooked ? 'Boiled over' : '');
    const g = carById(run.car), key = run.car + (save.paint[run.car] ?? 0);
    if (key !== this.carKey) { this.carKey = key; const p = g.paints[save.paint[run.car] ?? 0]!.rgb; this.bodyFill.replaceChildren(carSketch(run.car, p, 104, 'wash')); this.bodyArt.replaceChildren(this.bodyFill, carSketch(run.car, p, 104, 'pencil', '#f6ecd4')); }
    const b = c.body / c.stats.bodyMax; S.body = ease(S.body, b, 0.2); this.bodyFill.style.clipPath = `inset(0 0 0 ${((1 - S.body) * 84 + 8).toFixed(1)}%)`; this.bodyNum.set(String(Math.ceil(c.body))); flag(this.bodyBox, 'low', b < 0.35);
    // Clock and how much night is left.
    this.clock.set(clockText(this.game.clock)); this.place.set(placeName(sim.leg.spec)); const at = legNo(sim.leg.spec.id) - 1; this.night.forEach((d, i) => { flag(d, 'done', i < at); flag(d, 'now', i === at); });
    this.race(dt);
    this.behind(dt, mode);
    this.over(dt);
    this.jobs();
    this.roads(dt);
    this.words(dt);
    this.teach(dt, mode);
    if (mode === 'touch') this.thumbs();
    this.input?.offerFlash(!!sim.rival && (sim.rival.waiting ? Math.abs(Sim.along(c) - Sim.along(sim.rival)) < 74 : D.on && sim.mods.flashSpirit > 0));
    // Callouts by the car.
    for (const e of sim.events) if (e.t === 'near') {
      const word = e.squeeze ? 'Squeezed through' : e.oncoming ? 'Oncoming' : e.power > 0.7 ? 'So close' : 'Near miss';
      this.near.replaceChildren(text('b', '', word), text('span', '', `${e.chain > 1 ? `${e.chain} in a row  ` : ''}+¥${yen(this.nearCash)}`)); this.near.style.setProperty('--side', String(e.side)); this.nearFor = 1.25; restart(this.near);
    }
    if (this.nearFor > 0) { this.nearFor -= dt; flag(this.near, 'off', this.nearFor <= 0); }
    flag(this.tow, 'off', c.draft < 0.3); this.tow.style.setProperty('--k', c.draft.toFixed(2));
    if (this.cashWas !== run.cash) { this.cashWas = run.cash; this.purse.set(`¥${yen(run.cash)}`); }
  }

  private race(dt: number): void {
    const { sim } = this.game, D = sim.duel, r = sim.rival, S = this.shown; flag(this.duel, 'off', !D.on); if (!D.on || !r) return;
    const max = Math.max(1, sim.foe?.skill.spirit ?? 100);
    if (this.duelFor !== r.id) { this.duelFor = r.id; const w = rivalById(r.id); this.who.set((innerHeight <= 480 && innerWidth < 900) || (innerHeight <= 700 && innerWidth < 600) ? shortName(w.name) : w.name); this.seal.replaceChildren(stamp([...w.jp.replace(/\s/g, '')].slice(0, 2).join(''), 30)); S.you = S.them = 1; }
    S.you = damp(S.you, D.you / 100, 0.08, dt); S.them = damp(S.them, D.them / max, 0.08, dt); fill(this.you, S.you, true); fill(this.them, S.them);
    flag(this.duel, 'losing', D.gap < 0); flag(this.duel, 'you-low', D.you < 30); flag(this.duel, 'them-low', D.them < max * 0.3);
    const m = Math.round(Math.abs(D.gap)); this.gapWho.set(m < 5 ? '' : `${shortName(rivalById(r.id).name)} is `); this.gap.set(m < 5 ? 'Side by side' : D.gap > 0 ? `${m} m behind you` : `${m} m ahead of you`);
    if (this.rounds.childElementCount !== (D.rounds > 1 ? D.rounds : 0)) this.rounds.replaceChildren(...(D.rounds > 1 ? Array.from({ length: D.rounds }, () => h('i')) : []));
    [...this.rounds.children].forEach((e, i) => flag(e, 'done', i < D.round - 1));
  }

  /** Their seal and name over their roof while they're up the road, where x and y say (-1 to 1, as the camera sees it). */
  mark(x: number, y: number, seen: boolean): void {
    const { sim } = this.game, r = sim.rival, up = r ? Sim.along(r) - Sim.along(sim.car) : 0, on = seen && !!r && !this.crashed && (sim.duel.on ? up > 9 : r.waiting && up > 9 && up < 170);
    flag(this.tag, 'off', !on); if (!on || !r) return;
    if (this.tagFor !== r.id) { this.tagFor = r.id; const w = rivalById(r.id); this.tag.replaceChildren(stamp([...w.jp.replace(/\s/g, '')].slice(0, 2).join(''), 26), text('span', '', shortName(w.name))); }
    this.tag.style.transform = `translate(${(((x + 1) / 2) * innerWidth).toFixed(1)}px, ${(((1 - y) / 2) * innerHeight).toFixed(1)}px)`;
  }
  private tag = el('mw-mark'); private tagFor = '';
  /** You can't see them, so you see their lamps: which side they're on, and how close. */
  private behind(dt: number, mode: string): void {
    const { sim } = this.game, D = sim.duel, r = sim.rival, c = sim.car, on = D.on && !!r && D.gap > 6.5 && D.gap < 260 && !this.crashed; this.lampsGo = Math.max(0, this.lampsGo - dt);
    if (on && r) {
      // Same road: their real place on it. Past a fork, near enough behind.
      const side = clamp((r.leg === c.leg ? r.d - c.d : 0) / 7.5, -1, 1), size = clamp(15 / D.gap, 0.2, 1.05);
      this.lamps.style.transform = `translateX(${(side * innerWidth * 0.36).toFixed(1)}px)`; this.lamps.style.setProperty('--k', size.toFixed(2)); this.lampsFar.set(`${Math.round(D.gap)} m`);
    }
    flag(this.lamps, 'off', !on && !this.lampsGo); flag(this.lamps, 'going', !on && this.lampsGo > 0);
    const touch = mode === 'touch' && on && D.gap > 10; flag(this.look, 'off', !touch); if (!touch) this.looking = false;
  }
  /** After the last knock: nothing on screen but the road, and then what it was. */
  private over(dt: number): void {
    const e = this.game.run.ended; if (e?.how !== 'wrecked') return;
    const was = this.crashed; this.crashed += dt; if (!was) { flag(this.root, 'wrecked', true); this.bannerFor = 0; flag(this.banner, 'off', true); this.cueNow = ''; }
    if (was < 0.9 && this.crashed >= 0.9 && e.blow) this.shout(e.blow.what, after(e.blow, this.game.save.set.units === 'mph'), 'is-wreck', 9);
  }
  private shout(big: string, small: string, tone: string, life: number): void {
    this.banner.className = `mw-banner ${tone}`; this.banner.replaceChildren(text('b', '', big), ...(small ? [text('span', '', small)] : [])); this.bannerFor = life; restart(this.banner); this.live.textContent = small ? `${big}. ${small}.` : big;
  }
  private verdict(m: Extract<Moment, { t: 'verdict' }>): void {
    const n = shortName(m.who.name); if (this.card) { this.card.remove(); this.card = null; }
    if (m.won) { this.lampsGo = 1.6; this.shout(m.who.boss ? `${n} lets you by` : `${n} gives up`, '', 'is-won', 2.2); }
    else if (m.who.boss) this.shout(`${n} takes the night`, '', 'is-lost', 4);
    else this.shout(`${n} gets away`, m.part ? `with your ${m.part.name.charAt(0).toLowerCase()}${m.part.name.slice(1)}` : m.cash ? `with ¥${yen(m.cash)} of yours` : 'and wants nothing you’ve got', 'is-lost', 3);
  }

  /** The seat beside you, or the lights behind you. */
  private jobs(): void {
    const { sim, run } = this.game, L = sim.law, on = sim.cargo.on || (L.on && L.chasing > 0); flag(this.job, 'off', !on); flag(this.job, 'law', L.on && L.chasing > 0);
    if (sim.cargo.on && run.cargo) { this.jobWord.set(`Cargo ${Math.round(sim.cargo.health)}%`); fill(this.jobFill, sim.cargo.health / 100); }
    else if (on) { this.jobWord.set(`Police ${Number.isFinite(L.gap) ? `${Math.max(0, Math.round(Math.abs(L.gap)))} m` : 'about'}`); fill(this.jobFill, L.caught / 100); }
  }

  /** The gantries say where each road goes and what it's for. Once one has gone by overhead, a slip on each side adds who, how much and the weather. */
  private roads(dt: number): void {
    const { sim } = this.game, L = sim.leg, left = L.length - sim.car.s, fork = L.next.length > 1, near = fork && left < 640, up = fork && ((left < 494 && left > 312) || (left < 244 && left > 78));
    if (near && !this.told) { this.told = true; this.live.textContent = L.next.map((n, i) => { const w = this.game.run.worth(n.spec); return `${i ? 'Right' : 'Left'}: ${placeName(n.spec)}, ${w.what}, ${w.get}.`; }).join(' '); } else if (!near) this.told = false;
    if (up && !this.fork) { this.forkSides = L.next.map((n, i) => this.road(n.spec, i)); this.fork = el('mw-fork', ...this.forkSides); this.slot.append(this.fork); }
    else if (!up && this.fork) { const f = this.fork; this.fork = null; f.classList.add('off'); setTimeout(() => f.remove(), 250); }
    if (this.fork) { const at = sim.heading(); this.forkSides.forEach((s, i) => { flag(s, 'on', i === at); }); }
    if (this.card) { this.cardFor -= dt; if (this.cardFor <= 0 || sim.duel.on || near) { const c = this.card; this.card = null; c.classList.add('off'); setTimeout(() => c.remove(), 250); } }
    // One thing at a time: the pager waits until you've chosen and the card has gone, and on a phone, where it would sit on top of them, for everything else that's said up there too.
    const tall = innerWidth < 700 && innerHeight > 480, small = tall || innerHeight <= 480;
    this.choosing = near || !!this.card || (small && (!!this.cueNow || this.sayFor > 0 || this.bannerFor > 0 || (tall && sim.duel.on)));
    if (!this.choosing && this.pageHeld) { const p = this.pageHeld; this.pageHeld = null; this.page(p); }
    else if (this.choosing && small && this.pagerFor > 0) { if (this.pagerFor > 4.5) this.pageHeld ??= this.paged; this.pagerFor = 0; flag(this.pager, 'off', true); }
    flag(this.slot, 'quiet', !!this.card || !!this.fork); flag(this.root, 'forking', near);
  }
  private told = false; private choosing = false; private pageHeld: Page | null = null; private paged: Page | null = null;
  /** It's just gone off in your pocket. */
  rang: () => void = () => {};
  private road(s: LegSpec, i: number): HTMLElement {
    const rain = s.weather.rain > 0.2, fog = inFog(s), sky = (n: IconNode, t: string): HTMLElement => h('span', { class: 'mw-road-sky' }, icon(n, 16), text('span', '', t));
    const { tag } = this.game.run.worth(s); return el(`mw-road mw-road-${i ? 'r' : 'l'} is-${s.kind}`, icon(KIND[s.kind].icon, 17), text('span', 'mw-road-tag', tag), rain && sky(CloudRain, 'Rain'), fog && !rain && sky(CloudFog, 'Fog pays x2'));
  }

  private stakes(s: Stakes): void {
    const r = s.rival; this.card?.remove();
    const lose = r.boss ? 'The night' : s.yours ? s.yours.name : s.cash ? `¥${yen(s.cash)}` : 'Nothing. You’ve got nothing.';
    this.card = el('mw-stakes', el('mw-stakes-head', stamp([...r.jp.replace(/\s/g, '')].slice(0, 2).join(''), 46), el('', text('b', 'mw-name', r.name), text('span', '', r.job))), text('p', 'mw-habit', r.habit), s.down > 0 && text('p', 'mw-knows', `You know them: ${s.down}% down`),
      el('mw-bet', text('span', 'mw-bet-k', r.boss === 3 ? 'Win' : 'Win one'), h('ul', {}, ...(r.boss === 3 ? [h('li', {}, 'The morning')] : [...s.theirs.map((p) => h('li', {}, p.name)), ...(s.bonus ? [h('li', { class: 'mw-streak' }, `¥${yen(s.bonus)} more. Word’s got round`)] : [])]))), el('mw-bet mw-bet-lose', text('span', 'mw-bet-k', 'Lose'), h('ul', {}, h('li', {}, lose))));
    this.cardFor = 9; this.slot.append(this.card); this.live.textContent = `${r.name} is on this road.`;
  }
  private speak(r: Rival, line: string): void { if (this.bannerFor > 0) { this.sayNext = [r, line]; return; } this.say.replaceChildren(text('b', '', shortName(r.name)), text('span', '', line)); this.sayFor = 1.9 + line.length * 0.045; restart(this.say); this.live.textContent = `${r.name}: ${line}`; }
  page(p: Page): void {
    if (this.choosing) { this.pageHeld = p; return; }
    this.paged = p; this.rang(); this.pager.replaceChildren(pagerFace(p)); this.pagerFor = 7.5; restart(this.pager); this.live.textContent = `Pager: ${p.code}, ${p.says}. ${p.means}.`;
  }
  note(t: string, tone?: 'good' | 'bad', life = 4.2): void { const n = el(`mw-note${tone ? ` is-${tone}` : ''}`, t); this.notes.append(n); while (this.notes.childElementCount > 3) this.notes.firstElementChild!.remove(); setTimeout(() => { n.classList.add('off'); setTimeout(() => n.remove(), 260); }, life * 1000); }
  /** Says what the run has to say. Money that arrives together is one line. */
  hear(m: Moment): void {
    if (m.t === 'say') this.speak(m.who, m.line);
    else if (m.t === 'page') this.page(m.page);
    else if (m.t === 'stakes') this.stakes(m.stakes);
    else if (m.t === 'note') { this.note(m.text, m.tone); this.live.textContent = m.text; }
    else if (m.t === 'verdict') this.verdict(m);
    else if (m.t === 'goal') this.shout('Be driving when the sun comes up', 'Twelve roads from here', 'is-goal', 2.6);
    else if (m.t === 'cash') {
      // Near misses pay beside the car, where you're already looking.
      if (m.why === 'near') this.nearCash = this.nearFor > 0 ? this.nearCash + m.n : m.n; else this.note(`+¥${yen(m.n)}`, 'good', 3.4);
    }
  }
  private words(dt: number): void {
    if (this.bannerFor > 0) { this.bannerFor -= dt; if (this.bannerFor <= 0) { flag(this.banner, 'off', true); const n = this.sayNext; this.sayNext = null; if (n && !this.crashed) this.speak(...n); } }
    if (this.sayFor > 0) { this.sayFor -= dt; flag(this.say, 'off', this.sayFor <= 0); } if (this.pagerFor > 0) { this.pagerFor -= dt; flag(this.pager, 'off', this.pagerFor <= 0); } }

  // ───────── learning by doing ─────────

  /** At most one short line, when it matters, until you've done it. What's urgent (somebody to race, a road to pick, something you've just done) takes over at once; the rest waits its turn. */
  private teach(dt: number, mode: 'keys' | 'touch' | 'pad'): void {
    const { sim, save } = this.game, c = sim.car, D = sim.duel, new_ = (q: Cue): boolean => !save.taught.includes(q), learnt = (q: Cue): void => { if (new_(q)) save.taught.push(q); if (this.cueNow === q) this.cueFor = Math.min(this.cueFor, 0.5); };
    if (Math.abs(c.steer) > 0.2 && c.speed > 12) this.steered += dt; if (this.steered > 0.7 && (mode === 'touch' || c.throttle > 0.3)) learnt('go');
    let near = false; for (const e of sim.events) { if (e.t === 'near') near = true; if (e.t === 'duel' && e.phase !== 'start') learnt('duel'); if (e.t === 'leg' && this.cueNow === 'fork') learnt('fork'); }
    if (near) { this.missed++; learnt('near'); }
    // Nobody's told "so close!" about the one they hit.
    if (sim.events.some((e) => (e.t === 'bump' || e.t === 'wall') && e.power > 0.08)) { if (this.cueNow === 'close') { this.known('close'); this.cueNow = ''; this.cueFor = 0; flag(this.cue, 'off', true); } this.nearFor = 0; flag(this.near, 'off', true); near = false; }
    if (c.boosting) learnt('boost'); if (c.slide > 0.5) { this.slideHint += dt; if (this.slideHint > 0.6) learnt('slide'); } if (this.looking || this.input?.state.lookBack) learnt('look');
    if (this.cueNow === 'look' && (!D.on || D.gap < 6)) { if (this.read > 2.5) this.known('look'); this.cueNow = ''; this.cueFor = 0; }
    const wait = sim.rival?.waiting && Math.abs(Sim.along(c) - Sim.along(sim.rival)) < 70, tight = Math.abs(c.leg.at(c.s + c.speed * 1.2).curv) > 0.013, calm = !this.fork && !D.on && this.bannerFor <= 0;
    let q: Cue | '' = '';
    const lead = D.on && D.gap > 12 && new_('look') && (D.time > 6.5 || !new_('duel'));
    if (wait) q = 'flash'; else if (lead && !this.fork) q = 'look'; else if (this.cueNow === 'close' && this.cueFor > 0) q = 'close'; else if (near && new_('close') && !this.fork) q = 'close'; else if (this.fork && !D.on && new_('fork')) q = 'fork'; else if (D.on && D.time < 12 && D.time > 1.5 && new_('duel')) q = 'duel';
    else if (new_('go') && sim.time > 0.25) q = 'go'; else if (c.heat > sim.mods.heatLimit * 0.75 && new_('heat')) q = 'heat';
    else if (calm && !this.missed && new_('near') && new_('close') && sim.time > 11 && sim.traffic.some((t) => { const g = Sim.along(t) - Sim.along(c); return g > 20 && g < 130; })) q = 'near';
    else if (new_('boost') && !new_('close') && c.nerve > 40 && !c.cooked && !this.fork) q = 'boost'; else if (new_('slide') && sim.leg.spec.place === 'touge' && tight && !D.on) q = 'slide'; else if (sim.cargo.on && new_('cargo')) q = 'cargo'; else if (sim.law.on && new_('law')) q = 'law';
    if (this.cueFor > 0) { this.cueFor -= dt; this.read += dt; }
    const now = q === 'flash' || q === 'close' || q === 'fork' || (q === 'look' && (this.cueNow !== 'duel' || this.read > 3)) || (q === 'duel' && this.cueNow === 'go');
    if (q && q !== this.cueNow && (this.cueFor <= 0 || now)) { if (this.read > 2.5) this.known(this.cueNow); this.cueNow = q; this.cueFor = { go: 14, close: 4.6 }[q as string] ?? 6.5; this.read = 0; this.cueMode = ''; }
    if (this.cueNow === 'flash' && !wait) this.cueFor = 0;
    if (this.cueFor <= 0 && this.cueNow) { this.known(this.cueNow); this.cueNow = wait ? 'flash' : ''; if (this.cueNow) this.cueFor = 1; }
    if (this.cueNow && this.cueMode !== this.cueNow + mode) { this.cueMode = this.cueNow + mode; this.cue.replaceChildren(...this.cueText(this.cueNow, mode)); this.live.textContent = this.cue.textContent; restart(this.cue); }
    flag(this.cue, 'off', !this.cueNow || (this.bannerFor > 0 && this.cueNow !== 'go')); // the goal and the steering wheel come together
    flag(this.nerveBox, 'teach', this.cueNow === 'close' || this.cueNow === 'boost');
  }
  /** Read once is enough, except how to start a race and how to drive. */
  private known(q: Cue | ''): void { const T = this.game.save.taught; if (q && q !== 'flash' && !T.includes(q)) T.push(q); }
  private cueText(q: Cue, m: 'keys' | 'touch' | 'pad'): (Node | string)[] {
    const P = (a: Parameters<typeof press>[1]): HTMLElement => press(m, a), who = this.game.sim.rival ? rivalById(this.game.sim.rival.id).name.replace(/^(\w+) \w+$/, '$1') : 'them';
    switch (q) {
      case 'go': return m === 'touch' ? ['Slide ', P('steer'), ' to steer'] : [P('go'), ' to drive, ', P('steer'), ' to steer'];
      case 'near': return ['Pass them close. It fills your nerve.'];
      case 'close': return ['So close! That filled your nerve.'];
      case 'look': return m === 'touch' ? ['Hold ', P('look'), ' to see them'] : ['You’re in front. Hold ', P('look'), ' to see them'];
      case 'boost': return ['Hold ', P('boost'), ' to spend nerve on speed'];
      case 'flash': return [m === 'touch' ? 'Tap ' : 'Press ', P('flash'), ` to race ${who === 'Madam' ? 'Kuroda' : who}`];
      case 'slide': return m === 'touch' ? ['Hold ', P('slide'), ' while steering hard to slide'] : ['Hold ', P('slide'), ' into a corner to slide'];
      case 'heat': return ['Engine’s hot. Ease off the boost, find clean air.'];
      case 'fork': return m === 'touch' ? ['The road splits. Steer to choose'] : ['The road splits. ', P('steer'), ' to choose'];
      case 'duel': return ['Whoever’s behind loses spirit'];
      case 'cargo': return ['Something fragile’s aboard. Brake gently, hit nothing.'];
      case 'law': return ['Police about. Near misses pay triple, and get noticed.'];
    }
  }

  private thumbs(): void {
    const t = this.input!.touch, T = this.touch; t.buttons.forEach((b, i) => { const e = T.b[i]!; e.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`; e.style.width = e.style.height = `${b.r * 2}px`; flag(e, 'down', b.down); flag(e, 'off', !b.show); });
    const s = t.steer; flag(T.ring, 'off', !s.on); flag(T.knob, 'off', !s.on); if (s.on) { T.ring.style.transform = `translate(${s.x0 - s.reach}px, ${s.y0 - 26}px)`; T.ring.style.width = `${s.reach * 2}px`; T.knob.style.transform = `translate(${clamp(s.x, s.x0 - s.reach, s.x0 + s.reach) - 26}px, ${s.y0 - 26}px)`; }
  }
}

/** The little screen, whoever's holding it. */
export const pagerFace = (p: Page): HTMLElement => el('mw-pager-in', el('mw-lcd', text('b', '', p.code), h('span', { lang: 'ja-Latn' }, p.says)), el('mw-pager-say', text('b', '', p.means), p.note && text('span', '', p.note)));

const fill = (e: HTMLElement, v: number, flip = false): void => { const p = ((1 - clamp(v, 0, 1)) * 100).toFixed(1); e.style.clipPath = flip ? `inset(-10% 0 -10% ${p}%)` : `inset(-10% ${p}% -10% 0)`; };
/** Plays an element's entrance again. */
function restart(e: HTMLElement): void { e.classList.remove('off', 'pop'); void e.offsetWidth; e.classList.add('pop'); }
