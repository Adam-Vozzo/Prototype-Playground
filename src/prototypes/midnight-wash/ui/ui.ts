import type { Sound } from '../audio/audio';
import type { Input } from '../core/input';
import type { Hero } from '../fx/hero';
import type { Game } from '../game';
import { SkipForward } from 'lucide';
import { button, flag, sealAhead } from './bits';
import { Hud } from './hud';
import { h } from '../../../lib/dom';
import { Row } from './row';
import type { Desk } from './pages/common';
import { dawnPage, endPage } from './pages/end';
import { garagePage } from './pages/garage';
import { pausePage, settingsPage } from './pages/pause';
import { rewardPage } from './pages/reward';
import { parkingPage } from './pages/shop';
import { shrinePage } from './pages/shrine';
import { titlePage } from './pages/title';

export interface Hands { /** The game's name, painted. */ art: HTMLCanvasElement; input?: Input; sound?: Sound; signal?: AbortSignal; /** Settings changed. */ apply?: () => void; /** The car or its colour changed. */ look?: (skin?: number) => void; /** How the garage shows it. */ hero?: () => Hero; /** Your car, as it is and where it is. */ shot?: (w: number, h: number) => HTMLCanvasElement }

const BEAT = 280; // ms

/** Everything flat over the picture: title, garage, HUD, choices, parking, endings, settings. */
export class Ui {
  readonly root = h('div', { class: 'mw-ui' });
  readonly hudBox: Hud; private row = new Row();
  /** No movement in the interface: reduced motion, or having your picture taken. */
  get still(): boolean { return this.root.classList.contains('still'); }
  set still(on: boolean) { this.root.classList.toggle('still', on); }
  /** Last thing touched was the keyboard or pad, so show where the focus is. */
  private byKeys = false;
  private page: HTMLElement | null = null; /** Pages on top of it, one over the other, each with what to go back to. */ private overs: { page: HTMLElement; back: Element | null }[] = [];
  private wipe = h('div', { class: 'mw-wipe', 'aria-hidden': 'true' }); private shown = '';
  private wiping = false; /** Sound is paused with the game, even if the game's been swapped for another. */ private held = false; private pad = { was: 0, hold: 0 }; /** What's down on the pad. */ private pressed = 0;
  private desk: Desk;
  /** A page that opens under your hands while you're driving takes nothing until they've let go of the wheel and a short beat has passed. */
  private shut = { keys: false, until: 0, tap: 0 }; private down = new Set<string>();

  private hold(): void { const now = performance.now(); this.shut = { keys: true, until: now + BEAT * 1.6, tap: now + BEAT * 1.6 }; }
  /** True while the keys or the pad you were driving with must be ignored. */
  private get kept(): boolean { const s = this.shut; if (s.keys && !this.down.size && performance.now() >= s.until) s.keys = false; return s.keys; }
  /** Watches every key from the outside, before any page hears of it. */
  private guard(signal?: AbortSignal): void {
    const on = { capture: true, ...(signal && { signal }) }, free = (): void => { this.shut.until = Math.max(this.shut.until, performance.now() + BEAT); };
    const stop = (e: Event): void => { e.preventDefault(); e.stopImmediatePropagation(); }, out = (e: KeyboardEvent): boolean => e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Tab' || e.ctrlKey || e.metaKey || e.altKey;
    addEventListener('keydown', (e) => { if (out(e)) return; const kept = this.kept; this.down.add(e.code); if (kept && this.root.contains(e.target as Node)) stop(e); }, on);
    addEventListener('keyup', (e) => { const kept = this.kept, had = this.down.delete(e.code); if (e.key === 'Meta') this.down.clear(); if (kept && had) { free(); if (this.root.contains(e.target as Node)) stop(e); } }, on);
    addEventListener('blur', (e) => { if (e.target === window) { this.down.clear(); free(); } }, on); // the window, not a button losing the focus
    // A thumb that was hammering Boost as the cards came up hasn't chosen one either. (detail 0: a key or a script, already dealt with.)
    addEventListener('click', (e) => { if (e.detail && performance.now() < this.shut.tap && this.root.contains(e.target as Node)) stop(e); }, on);
  }

  constructor(private game: Game, private hands: Hands) {
    this.guard(hands.signal); hands.signal?.addEventListener('abort', () => this.row.dispose(), { once: true }); const first = { capture: true, ...(hands.signal && { signal: hands.signal }) };
    addEventListener('pointerdown', () => this.skip(false), first); addEventListener('keydown', (e) => { if (!e.repeat && !/^(Escape|KeyP|Tab)$|^(Alt|Control|Meta)/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) this.skip(/Enter$/.test(e.code)); }, first);
    const self = this;
    this.hudBox = new Hud(game, hands.input ?? null, () => this.pause(true));
    this.desk = { game, get mode() { return self.hands.input?.mode ?? 'keys'; }, get still() { return self.still; }, apply: () => hands.apply?.(), click: (w) => hands.sound?.ui(w), open: (p) => this.cover(p), close: () => this.uncover(), look: (n) => hands.look?.(n), cue: (w, n) => hands.sound?.shrine(w, n), get hero() { return hands.hero?.() ?? null; }, shrine: () => this.sweep(() => game.go('shrine')), another: () => this.sweep(() => game.another()), shot: (w, t) => hands.shot?.(w, t) ?? h('canvas'), mark: (id, broke) => this.row.mark(id, broke),
      begin: () => this.sweep(() => game.begin()), carryOn: () => this.sweep(() => game.carryOn()), home: () => this.sweep(() => game.attract()), garage: () => this.sweep(() => game.go('garage')), leave: () => { if (game.films) game.leave(); else this.fade(() => game.leave()); } };
    game.turn = (f) => this.fade(f);
    this.root.append(this.hudBox.root, this.hudBox.live, this.row.root, this.row.tell.root, this.wipe);
    this.root.addEventListener('keydown', (e) => { this.byKeys = true; this.key(e); }); this.root.addEventListener('pointerdown', () => { this.byKeys = false; });
  }

  /** Nobody has to watch. Going out, any press hands you the wheel. Coming in, your hands are still driving, so only somebody who `means` it skips: the Skip button, Enter, Esc, or a pad's B. */
  private skip(means: boolean): void { const f = this.game.film; if (f && !f.open && (means || f.what === 'out')) this.game.skip(); }

  /** Called whenever game.phase changes. */
  phase(): void {
    const { game } = this, watching = game.phase === 'parking' && !!game.film && !game.film.open, p = watching ? 'film' : game.phase, driving = p === 'drive'; if (this.desk.hero) this.desk.hero.want = null; this.clear(); if ((this.shown === 'drive' || this.shown === 'film') && !driving) this.hold(); else if (driving) this.shut.keys = false;
    if (game.paused || this.held) { game.paused = this.held = false; this.hands.sound?.pause(false); } flag(this.row.root, 'off', game.paused);
    const next = p === 'title' ? titlePage(this.desk, this.hands.art) : p === 'garage' ? garagePage(this.desk) : p === 'shrine' ? shrinePage(this.desk) : p === 'reward' && game.run.reward ? rewardPage(this.desk) : p === 'parking' && game.run.shop ? parkingPage(this.desk) : watching && game.film?.what === 'in' ? this.film()
      : p === 'dawn' ? dawnPage(this.desk, () => this.set(endPage(this.desk), true)) : p === 'over' ? endPage(this.desk) : null;
    flag(this.hudBox.root, 'away', !driving); this.hudBox.root.inert = !driving; flag(this.hudBox.root, 'dim', game.paused); if (driving && this.shown !== 'reward' && this.shown !== 'parking' && this.shown !== 'film') this.hudBox.reset();
    this.shown = p; this.root.dataset.at = p; this.row.mark(''); this.row.read(p === 'reward' || p === 'parking'); this.set(next, true);
    if (this.hands.input) { this.hands.input.driving = driving; if (!driving) this.hands.input.clear(); }
  }
  /** While the car's driven into its bay. */
  private film(): HTMLElement { return h('div', { class: 'mw-film', 'aria-label': 'Pulling into the rest area' }, button('Skip', () => this.skip(true), { kind: 'bare', icon: SkipForward, auto: true })); }
  private set(next: HTMLElement | null, focus: boolean): void {
    const old = this.page; this.page = next; if (old && this.still) old.remove(); else if (old) { old.inert = true; old.classList.add('leaving'); setTimeout(() => old.remove(), 200); }
    if (next) { this.root.insertBefore(next, this.row.root); if (focus) this.focus(next); }
  }
  /** The glass was turned on its side. What's laid out by hand for one way up is laid out again, as it was and at once. */
  turned(): void {
    if (this.shown === 'garage') { this.page?.dispatchEvent(new Event('turned')); return; } if (this.shown !== 'over' || this.over) return;
    this.page?.remove(); this.page = null; const p = endPage(this.desk); p.classList.add('is-there'); this.set(p, true);
  }
  /** With keys or a pad the main button has the focus; otherwise the page does, and nothing's ringed until you press something. */
  private focus(p: HTMLElement): void { p.tabIndex = -1; if (!p.ariaLabel) { const t = p.querySelector('h1, h2'); p.setAttribute('role', 'group'); p.ariaLabel = t?.ariaLabel ?? t?.textContent ?? ''; } (this.byKeys ? p.querySelector<HTMLElement>('[data-first]') ?? p.querySelector<HTMLElement>('button') ?? p : p).focus({ preventScroll: true }); }
  /** A page on top of whatever's there. */
  private cover(p: HTMLElement): void { const under = this.over; this.overs.push({ page: p, back: document.activeElement }); const below = under ?? this.page; if (below) { below.inert = true; below.classList.add('is-under'); } this.root.insertBefore(p, this.wipe); this.focus(p); }
  /** Takes the top one off and goes back to where you were on the one below. */
  private uncover(focus = true): void { const o = this.overs.pop(); if (!o) return; o.page.remove(); const under = this.over ?? this.page; if (under) { under.inert = false; under.classList.remove('is-under'); } if (focus) (o.back as HTMLElement | null)?.focus?.({ preventScroll: true }); }
  private clear(): void { while (this.overs.length) this.uncover(false); }
  private get over(): HTMLElement | null { return this.overs[this.overs.length - 1]?.page ?? null; }

  pause(on: boolean): void {
    const { game } = this; if (on === game.paused || (on && game.phase !== 'drive')) return;
    game.paused = this.held = on; game.pace = 0; this.hands.sound?.pause(on);
    if (on) { this.hold(); this.hands.sound?.ui('page'); this.cover(pausePage(this.desk, () => this.pause(false))); } else { this.shut.keys = false; this.clear(); (document.activeElement as HTMLElement | null)?.blur?.(); }
    flag(this.hudBox.root, 'dim', on); flag(this.row.root, 'off', on); this.hudBox.root.inert = on; if (this.hands.input) { this.hands.input.clear(); this.hands.input.driving = !on; }
  }
  /** Open a page directly, for tests and pictures. */
  peek(which: 'settings' | 'pause'): void { if (which === 'pause') this.pause(true); else this.cover(settingsPage(this.desk)); }
  /** Esc and the pad's B: one page back, whatever's on top. */
  escape(): void {
    const { game } = this; if (game.film && game.phase === 'parking') { game.skip(); return; }
    if (game.paused && this.overs.length < 2) this.pause(false); else if (this.over) { const way = this.over.querySelector<HTMLElement>('[data-back]:not([inert] *)'); if (way) way.click(); else { this.hands.sound?.ui('back'); this.uncover(); } } else if (game.phase === 'drive') this.pause(true); else if (game.phase === 'garage') { this.hands.sound?.ui('back'); this.desk.home(); } else if (game.phase === 'shrine') this.page?.querySelector<HTMLElement>('[data-back]:not([inert] *)')?.click();
  }

  /** Per frame, whatever's up. */
  hud(dt: number): void {
    for (const m of this.game.hear()) { this.hudBox.hear(m); if (m.t === 'cash' && m.n > 0) this.row.paid(m.why); }
    if (this.game.phase === 'drive') { this.hudBox.update(dt); flag(this.hudBox.root, 'away', !!this.game.film); } this.row.update(dt, this.game);
  }
  private spare = 0;
  /** Menus with a gamepad. Per frame. */
  menu(dt: number): void {
    if (this.game.phase !== 'drive' && (this.spare += dt) > 0.2) { this.spare = 0; sealAhead(); }
    const pad = this.hands.input?.gamepad(); if (!pad) return;
    const b = (i: number): boolean => (pad.buttons[i]?.value ?? 0) > 0.5, x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0;
    const now = (b(9) ? 1 : 0) | (b(0) ? 2 : 0) | (b(1) ? 4 : 0) | (b(12) || y < -0.6 ? 8 : 0) | (b(13) || y > 0.6 ? 16 : 0) | (b(14) || x < -0.6 ? 32 : 0) | (b(15) || x > 0.6 ? 64 : 0), hit = now & ~this.pad.was; this.pad.was = now;
    if (now) this.byKeys = true;
    { const all = pad.buttons.reduce((n, x, i) => (i !== 9 && x.value > 0.5 ? n | (1 << i) : n), 0), fresh = all & ~this.pressed; this.pressed = all; if (this.game.film && !this.game.paused) { if (fresh) this.skip((fresh & 2) > 0); if (!this.game.film?.open) return; } }
    if (this.shut.keys) { if (now) this.shut.until = Math.max(this.shut.until, performance.now() + BEAT); if (this.kept && !(hit & 5)) return; }
    if (hit & 1) { if (this.game.phase === 'drive') this.pause(!this.game.paused); return; }
    if (this.game.phase === 'drive' && !this.game.paused) return;
    if (hit & 4) { this.escape(); return; }
    if (hit & 2) { const top = this.over ?? this.page, at = document.activeElement as HTMLElement | null; (at && (top?.contains(at) || this.row.root.contains(at)) && at !== top ? at : top?.querySelector<HTMLElement>('[data-first]'))?.click(); return; }
    let go = hit & 120; this.pad.hold = now & 120 ? this.pad.hold + dt : 0; if (this.pad.hold > 0.42) { go = now & 120; this.pad.hold = 0.3; }
    if (go) this.move(go & 32 ? -1 : go & 64 ? 1 : 0, go & 8 ? -1 : go & 16 ? 1 : 0);
  }
  private key(e: KeyboardEvent): void {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; } // held down is still one press
    const top = this.over ?? this.page; if (e.key === 'Enter' && document.activeElement === top) { e.preventDefault(); top?.querySelector<HTMLElement>('[data-first]')?.click(); return; }
    const t = e.target as HTMLElement, d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, go = d[e.key];
    if (!go || (this.game.phase === 'drive' && !this.game.paused) || t.matches('select, input[type=radio]') || (t.matches('input[type=range]') && go[0])) return;
    e.preventDefault(); this.move(go[0], go[1]);
  }
  /** Focus goes to the nearest thing in that direction. Sideways on a slider moves the slider. */
  private move(dx: number, dy: number): void {
    const top = this.over ?? this.page, at = document.activeElement as HTMLElement | null; if (!top) return;
    if (dx && at instanceof HTMLInputElement && at.type === 'range') { dx > 0 ? at.stepUp(2) : at.stepDown(2); at.dispatchEvent(new Event('input')); return; }
    const row = this.over ? null : this.row.root, here = !!at && (top.contains(at) || !!row?.contains(at)), all = [top, row].flatMap((b) => [...(b?.querySelectorAll<HTMLElement>('button:not(:disabled, [tabindex="-1"]), a[href], input, select') ?? [])]).filter((e) => e.checkVisibility()); if (!at || at === top || !here) { (top.querySelector<HTMLElement>('[data-first]') ?? all[0])?.focus(); return; }
    const a = at.getBoundingClientRect(), ax = a.x + a.width / 2, ay = a.y + a.height / 2; let best: HTMLElement | null = null, cost = 1e9;
    for (const e of all) { if (e === at) continue; const r = (e.closest('label') ?? e).getBoundingClientRect(), X = r.x + r.width / 2 - ax, Y = r.y + r.height / 2 - ay, along = X * dx + Y * dy, off = Math.abs(dx ? Y : X); if (along < 6) continue; const k = along + off * 2.2; if (k < cost) { cost = k; best = e; } }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); this.hands.sound?.ui('move'); }
  }
  /** With reduced motion, a short fade through the dark instead of the sweep. For going somewhere else, not for turning a page. */
  calm = false;
  private fade(change: () => void): void {
    if (!this.calm) { this.sweep(change); return; } if (this.wiping) return; this.wiping = true; const w = this.wipe, to = (a: number, b: number, duration: number): Animation => w.animate([{ opacity: a }, { opacity: b }], { duration, fill: 'both', easing: 'ease-in-out' });
    w.style.cssText = 'visibility: visible; background: #0b0e20'; const dark = to(0, 1, 180); setTimeout(() => { this.wiping = false; change(); const light = to(1, 0, 260); dark.cancel(); setTimeout(() => { light.cancel(); if (!this.wiping) w.style.cssText = ''; }, 260); }, 180);
  }
  /** Sweeps wet paint across while something behind it changes. */
  sweep(change: () => void): void {
    if (this.still) { change(); return; }
    if (this.wiping) return; this.wiping = true; const now = new AbortController();
    const w = this.wipe; w.className = 'mw-wipe in';
    const over = (): void => { if (!this.wiping) return; this.wiping = false; now.abort(); clearTimeout(wait); change(); requestAnimationFrame(() => requestAnimationFrame(() => { if (this.wiping) return; w.className = 'mw-wipe out'; setTimeout(() => { if (w.className.endsWith('out')) w.className = 'mw-wipe'; }, 460); })); }, wait = setTimeout(over, 340);
    // Nobody has to wait for paint: any tap or key while it's coming gets you there at once.
    const hurry = (e: Event): void => { if (!(e instanceof KeyboardEvent && e.repeat)) over(); }, on = { capture: true, signal: now.signal }; addEventListener('pointerdown', hurry, on); addEventListener('keydown', hurry, on);
  }
}
