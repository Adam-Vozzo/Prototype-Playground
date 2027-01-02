import type { CarStats, Mods } from '../core/types';
import { h } from '../../../lib/dom';
import type { Game } from '../game';
import type { Part, Perks } from '../run/parts';
import type { Run } from '../run/run';
import { flag } from './bits';
import { Tell, told } from './tell';
import { partSketch } from './things';

type Key = keyof CarStats | keyof Mods | keyof Perks;
interface Stick { part: Part; node: HTMLElement; /** Seconds left of its pulse. */ lit: number }

const SIZE = 38, LIT = 0.7;
/** How close counts without any help: the same as NEAR in sim/sim.ts. */
const NEAR = 1.15;
// What each thing that happens on the road sets off. Fixed lists, so a frame makes no rubbish.
const K = {
  near: ['nearNerve', 'nearCool', 'nearFree', 'nearKick', 'nearCash'], chain: ['chainPower', 'chainTime'], reach: ['nearReach'], heal: ['nearHeal'], awe: ['nearSpirit'],
  boost: ['boostPower', 'boostCost', 'boostGrip'], tunnelBoost: ['tunnelBoost'], rainBoost: ['rainBoost'], behindBoost: ['behindBoost'], hotBoost: ['hotBoost'], hurtBoost: ['hurtBoost'],
  slide: ['slideNerve', 'slideGrip', 'slideScrub', 'slideCool', 'slideHeal'], kicked: ['slideFree', 'slideKick'],
  bump: ['hitDamage', 'bully', 'hitNerve', 'hitCash'], wall: ['wallNerve', 'wallDamage', 'wallScrub'], guard: ['guard'], tunnel: ['tunnelNerve', 'tunnelPower', 'tunnelCool'],
  ahead: ['passSpirit', 'passFree', 'passNerve', 'aheadNerve', 'theirDrain'], behind: ['behindNerve'], flash: ['flashSpirit'], cooled: ['cookedTime', 'cooling'],
  draft: ['draftNerve', 'draftReach', 'draftWide', 'draftPower', 'draftHeat', 'draftGrip'], shield: ['draftShield'], rain: ['rainNerve', 'rainPower', 'rainCool', 'rainGrip'],
  hot: ['hotPower', 'hotNerve', 'hotGrip'], over: ['heatLimit'], hurt: ['hurtPower'], brake: ['brake', 'brakeGrip'], full: ['nervePower'], oncoming: ['oncomingNerve'], fast: ['fastGrip'],
  freeNear: ['nearFree'], freeSlide: ['slideFree'], freePass: ['passFree'], mend: ['mend'], cash: ['cash'], meter: ['kmCash'],
} as const satisfies Record<string, readonly Key[]>;
type What = keyof typeof K;

const cut = new Map<string, HTMLCanvasElement>();
/** A part's picture cut out of paper like the painted car: trimmed to what's drawn, cream round the edge and a dark line round that, so it reads on pink clouds and on black. */
function cutout(id: string): HTMLCanvasElement {
  let art = cut.get(id);
  if (!art) {
    const src = partSketch(id, 100), sw = src.width, sh = src.height, px = src.getContext('2d')!.getImageData(0, 0, sw, sh).data; let l = sw, r = 0, t = sh, b = 0;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (px[(y * sw + x) * 4 + 3]! > 40) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    const dpr = Math.min(3, Math.max(2, devicePixelRatio || 1)), W = Math.round(SIZE * dpr), room = W - 6.4 * dpr, k = room / Math.max(r - l, b - t, 1), w = (r - l) * k, hi = (b - t) * k, X = (W - w) / 2, Y = (W - hi) / 2;
    art = h('canvas', { width: W, height: W }); const g = art.getContext('2d')!; g.imageSmoothingQuality = 'high';
    const flat = (col: string): HTMLCanvasElement => { const c = h('canvas', { width: W, height: W }), q = c.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(src, l, t, r - l, b - t, X, Y, w, hi); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, W, W); return c; };
    for (const [col, by] of [['#14122a', 3], ['#fbf4e2', 2.1]] as const) { const c = flat(col); for (let i = 0; i < 20; i++) g.drawImage(c, Math.cos(i * 0.314) * by * dpr, Math.sin(i * 0.314) * by * dpr); g.drawImage(c, 0, 0); }
    g.drawImage(src, l, t, r - l, b - t, X, Y, w, hi); cut.set(id, art);
  }
  const c = h('canvas', { width: art.width, height: art.height, 'aria-hidden': 'true' }); c.getContext('2d')!.drawImage(art, 0, 0); return c;
}

/** What's fitted, as stickers in the middle of the top, on a second line if one's full: half faded, and bright for a moment when one does something, comes or goes. The same row on the road, at the choice after a duel and at the rest area. */
export class Row {
  readonly root = h('div', { class: 'mw-stickers', role: 'group', 'aria-label': 'On the car' });
  private run: Run | null = null; private was: string[] = []; private sticks: Stick[] = []; private by = new Map<What, Stick[]>(); private going = '';
  private edge = { draft: false, rain: false, hot: false, over: false, hurt: false, brake: false, full: false, oncoming: false, fast: false, shield: false }; private body = 0; private mended = 0;
  /** Whose free Boost is running, and how much of it was last drawn. */
  private free: Stick[] = []; private freeAt = -1;

  /** What the one you're pointing at does. Only where you're standing still: on the road the row is a picture. */
  readonly tell = new Tell(); private reads = false;
  read(on: boolean): void { this.reads = on; this.tell.hide(); flag(this.root, 'reads', on); for (const s of this.sticks) this.ready(s); }
  private ready(s: Stick): void { const b = s.node as HTMLButtonElement; b.tabIndex = this.reads ? 0 : -1; b.setAttribute('aria-label', this.reads && this.run ? told(s.part, this.run) : s.part.name); }
  private stick(part: Part): HTMLElement {
    const b = h('button', { type: 'button', class: 'mw-stick', tabIndex: -1 }, cutout(part.id)), show = (): void => { if (this.reads && this.run) this.tell.show(b, part, this.run); }; let was = false;
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(); }); b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.tell.hide(); });
    b.addEventListener('pointerdown', (e) => { was = e.pointerType !== 'mouse' && b.classList.contains('is-told'); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(); }); b.addEventListener('blur', () => this.tell.hide());
    b.addEventListener('click', () => { if (was) this.tell.hide(); else show(); was = false; }); return b;
  }

  constructor() { addEventListener('pointerdown', this.away, true); new ResizeObserver(() => this.root.parentElement?.style.setProperty('--row', `${this.root.offsetHeight}px`)).observe(this.root); } // what hangs below it makes room for the second line

  private away = (e: Event): void => { if (this.tell.open && !this.root.contains(e.target as Node)) this.tell.hide(); };
  dispose(): void { removeEventListener('pointerdown', this.away, true); }
  /** The one that would have to go, while you're looking at what replaces it, and the sets that break without it. */
  mark(id: string, broke = ''): void { if (id === this.going) return; this.going = id; const sets = broke.split(' '); for (const s of this.sticks) { flag(s.node, 'is-going', s.part.id === id); flag(s.node, 'is-breaking', s.part.id !== id && s.part.tags.some((t) => sets.includes(t))); } }

  /** Per frame, whatever's up. Nothing is drawn unless the parts changed. */
  update(dt: number, game: Game): void {
    const { run, sim } = game; let same = run === this.run && run.parts.length === this.was.length; if (same) for (let i = 0; i < this.was.length; i++) if (run.parts[i] !== this.was[i]) { same = false; break; }
    if (!same) this.fit(run, run === this.run);
    for (let i = 0; i < this.sticks.length; i++) { const s = this.sticks[i]!; if (s.lit > 0 && (s.lit -= dt) <= 0) s.node.classList.remove('lit'); }
    flag(this.root, 'gone', run.ended?.how === 'wrecked'); this.lend(game.phase === 'drive' && !run.ended ? sim.rig : null);
    if (game.phase !== 'drive' || game.paused || run.ended || !this.sticks.length) return;
    const c = sim.car, M = sim.mods, D = sim.duel, E = sim.events, limit = M.heatLimit, hurt = 1 - c.body / c.stats.bodyMax, tunnel = c.leg.inTunnel(c.s);
    for (let i = 0; i < E.length; i++) {
      const e = E[i]!;
      if (e.t === 'near') { this.pulse('near'); if (e.chain > 1) this.pulse('chain'); if ((1 - e.power) * (NEAR + M.nearReach) > NEAR) this.pulse('reach'); if (c.body < c.stats.bodyMax - 0.01) this.pulse('heal'); if (D.on) this.pulse('awe'); }
      else if (e.t === 'boost' && e.on) { this.pulse('boost'); if (tunnel) this.pulse('tunnelBoost'); if (c.sky.rain > 0.2) this.pulse('rainBoost'); if (D.on && D.gap < 0) this.pulse('behindBoost'); if (c.heat > limit * 0.8) this.pulse('hotBoost'); if (hurt > 0.65) this.pulse('hurtBoost'); }
      else if (e.t === 'slide' && e.on) this.pulse('slide'); else if (e.t === 'kick' && e.why === 'slide') this.pulse('kicked');
      else if (e.t === 'bump' && e.power > 0.05) this.pulse('bump'); else if (e.t === 'wall') this.pulse('wall'); else if (e.t === 'guard') this.pulse('guard');
      else if (e.t === 'tunnel' && e.in) this.pulse('tunnel'); else if (e.t === 'pass') this.pulse(e.you ? 'ahead' : 'behind'); else if (e.t === 'cooled') this.pulse('cooled');
      else if (e.t === 'flash' && D.on && D.gap < 0 && D.gap > -22) this.pulse('flash');
    }
    // And what starts to count, once each time it does.
    this.when('draft', c.draft > 0.2); this.when('shield', c.draft > 0.2 && D.on && D.gap < 0); this.when('rain', c.sky.rain > 0.2); this.when('hot', c.heat > limit * 0.8); this.when('over', c.heat > 100); this.when('hurt', hurt > 0.4);
    this.when('brake', c.ax < -7 && c.speed > 30); this.when('full', c.nerve > c.stats.nerveMax * 0.95); this.when('fast', c.speed > c.stats.top * 0.85); this.when('oncoming', c.leg.spec.twoWay && c.d > 0.9 && c.speed > 20);
    if (M.mend > 0) { if (c.body > this.body) this.mended += c.body - this.body; this.body = c.body; if (this.mended > 2) { this.mended = 0; this.pulse('mend'); } }
  }
  /** Boost that costs nothing, and for how long: a strip under the part it came from, burning down. */
  private lend(r: { free: number; freeOf: number; freeFor: string } | null): void {
    const left = r ? r.free : 0, q = left > 0 ? Math.ceil((left / r!.freeOf) * 40) : 0; if (q === this.freeAt) return; const was = this.freeAt; this.freeAt = q;
    if (q > Math.max(0, was)) { for (const s of this.free) flag(s.node, 'is-free', false); this.free = this.by.get(r!.freeFor === 'near' ? 'freeNear' : r!.freeFor === 'slide' ? 'freeSlide' : 'freePass') ?? []; }
    for (const s of this.free) { flag(s.node, 'is-free', q > 0); s.node.style.setProperty('--free', String(q / 40)); }
  }
  /** Money came in, and why. */
  paid(why: string): void { this.pulse('cash'); if (why === 'meter') this.pulse('meter'); }

  private when(what: keyof Row['edge'], on: boolean): void { if (on !== this.edge[what]) { this.edge[what] = on; if (on) this.pulse(what); } }
  /** One at a time: a part that's still lit from the last time stays as it is. */
  private pulse(what: What): void { const all = this.by.get(what); if (!all) return; for (let i = 0; i < all.length; i++) { const s = all[i]!; if (s.lit <= 0) { s.lit = LIT; s.node.classList.add('lit'); } } }

  /** The parts changed: what's new lands, what's been swapped peels off, and what's been taken is torn away. */
  private fit(run: Run, live: boolean): void {
    const sets = run.habits(), mine = run.fitted(), rank = (p: Part): number => { const i = sets.findIndex((t) => p.tags.includes(t)); return i < 0 ? 99 : i; };
    const order = [...mine].sort((a, b) => rank(a) - rank(b)), had = this.sticks, came = live && order.some((p) => !had.some((s) => s.part === p));
    const left = live ? had.filter((s) => !order.includes(s.part)).map((s) => ({ s, x: s.node.offsetLeft, y: s.node.offsetTop })) : [];
    this.sticks = order.map((part) => {
      const old = had.find((s) => s.part === part), node = old?.node ?? this.stick(part); node.classList.remove('is-going', 'is-breaking', 'lands');
      if (live && !old) node.classList.add('lands'); return old ?? { part, node, lit: 0 };
    });
    this.root.replaceChildren(...this.sticks.map((s) => s.node)); this.going = ''; this.run = run; this.was = [...run.parts]; this.tell.hide(); for (const s of this.sticks) this.ready(s); this.body = 1e9; this.mended = 0;
    for (const { s, x, y } of left) {
      const ghost = h('div', { class: `mw-stick ${came ? 'peels' : 'torn'}`, 'aria-hidden': 'true' }, cutout(s.part.id), !came && cutout(s.part.id)); ghost.style.left = `${x}px`; ghost.style.top = `${y}px`; this.root.append(ghost); setTimeout(() => ghost.remove(), 1100);
    }
    this.by.clear(); for (const s of this.free) flag(s.node, 'is-free', false); this.free = []; this.freeAt = -1;
    for (const what of Object.keys(K) as What[]) { const keys: readonly Key[] = K[what], who = this.sticks.filter(({ part: p }) => keys.some((k) => { const v = (p.mods as Partial<Record<Key, number>> | undefined)?.[k] ?? (p.stats as Partial<Record<Key, number>> | undefined)?.[k] ?? (p.perks as Partial<Record<Key, number>> | undefined)?.[k]; return v !== undefined; })); if (who.length) this.by.set(what, who); }
  }
}
