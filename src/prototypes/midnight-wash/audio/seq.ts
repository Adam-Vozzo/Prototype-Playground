/** Plays the tracks: samples from a worker, bars written one at a time, scheduled a little ahead so a slow frame never drops a beat. */
import { Rng } from '../core/rng';
import type { Clip, InstrumentId } from './synth';
import { INSTRUMENTS, RATE, render, rootOf } from './synth';
import { TRACKS, type Bar, type Hit, type Track, type TrackId } from './tracks';

export interface Sample { buffer: AudioBuffer; loop?: [number, number]; rate: number }

/** Every sound that's been made so far. Made in a worker when asked for, kept for the evening. */
export class Bank {
  private have = new Map<string, { buffer: AudioBuffer; loop?: [number, number] }>();
  private asked = new Map<string, { promise: Promise<void>; done: () => void }>();
  private worker: Worker | null = null;
  private broken = false;
  constructor(private ctx: BaseAudioContext, private signal: AbortSignal) { signal.addEventListener('abort', () => { this.worker?.terminate(); this.worker = null; this.have.clear(); for (const a of this.asked.values()) a.done(); }, { once: true }); }

  get(id: InstrumentId, midi: number): Sample | null {
    const root = rootOf(id, midi), s = this.have.get(`${id}:${root}`);
    return s ? { ...s, rate: INSTRUMENTS[id].step ? 2 ** ((midi - root) / 12) : 1 } : null;
  }
  need(list: Iterable<readonly [InstrumentId, number]>): Promise<void> {
    const all: Promise<void>[] = [];
    for (const [id, midi] of list) {
      const root = rootOf(id, midi), key = `${id}:${root}`; if (this.have.has(key)) continue;
      let a = this.asked.get(key);
      if (!a) { let done = (): void => {}; const promise = new Promise<void>((r) => { done = r; }); a = { promise, done }; this.asked.set(key, a); this.ask(id, root); }
      all.push(a.promise);
    }
    return Promise.all(all).then(() => {});
  }
  private ask(id: InstrumentId, root: number): void {
    if (this.signal.aborted) return;
    if (!this.worker && !this.broken) {
      try {
        this.worker = new Worker(new URL('./bank.worker.ts', import.meta.url), { type: 'module' });
        this.worker.onmessage = (e: MessageEvent<{ id: InstrumentId; root: number; clip: Clip }>) => this.keep(e.data.id, e.data.root, e.data.clip);
        this.worker.onerror = () => { this.broken = true; this.worker?.terminate(); this.worker = null; for (const key of this.asked.keys()) { const [i, r] = key.split(':'); this.slow(i as InstrumentId, Number(r)); } };
      } catch { this.broken = true; }
    }
    if (this.worker) this.worker.postMessage({ id, root }); else this.slow(id, root);
  }
  /** No worker: one at a time, giving the page a breath in between. */
  private queue: Promise<void> = Promise.resolve();
  private slow(id: InstrumentId, root: number): void { this.queue = this.queue.then(() => new Promise((r) => setTimeout(r, 4))).then(() => { if (!this.signal.aborted) this.keep(id, root, render(id, root)); }); }
  private keep(id: InstrumentId, root: number, clip: Clip): void {
    if (this.signal.aborted) return;
    const key = `${id}:${root}`, buffer = this.ctx.createBuffer(clip.ch.length, clip.ch[0]!.length, RATE); clip.ch.forEach((c, i) => buffer.copyToChannel(c, i));
    this.have.set(key, { buffer, ...(clip.loop && { loop: clip.loop }) }); this.asked.get(key)?.done(); this.asked.delete(key);
  }
}

/** Everything a track will ever ask for, quiet or racing; or only what section `only` does. */
export function wants(track: Track, only = -1): [InstrumentId, number][] {
  const seen = new Set<string>(), out: [InstrumentId, number][] = [];
  for (const heat of [0, 1]) for (const seed of [1, 2]) { let n = 0; const rng = new Rng(seed); for (const [k, [sec, of]] of track.sections.entries()) if (only < 0 || only === k) for (let i = 0; i < of; i++) for (const h of track.bar({ n: n++, i, of, sec, rng, heat, night: 1 })) { const id = track.channels[h.ch]!.i, root = rootOf(id, h.n), key = `${id}:${root}`; if (!seen.has(key)) { seen.add(key); out.push([id, root]); } } }
  return out;
}

/** How far ahead notes are handed over. Stretched while the page is struggling to keep up. */
const AHEAD = 0.7, FAR = 2;

/** How empty the night has to be before each of them has gone. Keys, bells and the flute stay up. */
const LEAVES: Partial<Record<InstrumentId, number>> = { open: 0.1, ride: 0.1, crash: 0.1, tamb: 0.15, shaker: 0.2, hat: 0.3, clap: 0.35, organ: 0.35, brass: 0.35, lead: 0.4, chop: 0.4, snarebreak: 0.45, ghost: 0.3, snare: 0.45, strings: 0.4, saws: 0.5, pluck: 0.55, kickbreak: 0.55, kickhard: 0.55, kickdry: 0.6, kick: 0.62, tom: 0.5, reese: 0.6, round: 0.85, riser: 0.25, rim: 0.7, brush: 0.75 };

/** One track on one side of the mixer. */
export class Deck {
  readonly out: GainNode;
  heat = 0;
  night = 0;
  /** 0 a full band … 1 whoever's still awake. */
  hush = 0;
  private inputs = new Map<string, AudioNode>();
  private nodes: AudioNode[] = [];
  private lfos: OscillatorNode[] = [];
  private pump: GainNode;
  private rng: Rng;
  private section: number;
  private barIn = 0;
  private barAt: number;
  private count = 0;
  private due: (Hit & { at: number; len: number })[] = [];
  private ends = Infinity;
  /** Every bar line so far worked out, for changing tracks on the beat. */
  nextBar: number;
  /** Start of the last bar written, which may still be to come. */
  private lastBar: number;

  constructor(private ctx: BaseAudioContext, private bank: Bank, readonly track: Track, dest: AudioNode, room: AudioNode, at: number, section: number, seed: number) {
    this.rng = new Rng(seed); this.section = section; this.barAt = this.nextBar = this.lastBar = at;
    const out = (this.out = ctx.createGain()); out.gain.value = track.gain; out.connect(dest);
    this.pump = ctx.createGain(); this.pump.connect(out);
    // Tape echo, a dotted eighth, darker each time round.
    const echo = ctx.createDelay(1), dull = ctx.createBiquadFilter(), again = ctx.createGain(), thin = ctx.createBiquadFilter();
    echo.delayTime.value = Math.min(0.95, (60 / track.bpm) * (track.beats === 3 ? 1 : 0.75)); dull.type = 'lowpass'; dull.frequency.value = 2300; thin.type = 'highpass'; thin.frequency.value = 260; again.gain.value = 0.36;
    echo.connect(dull).connect(thin).connect(again).connect(echo); thin.connect(this.pump);
    const roomIn = ctx.createGain(); roomIn.connect(room);
    this.nodes.push(out, this.pump, echo, dull, again, thin, roomIn);
    for (const [name, c] of Object.entries(track.channels)) {
      const g = ctx.createGain(); g.gain.value = c.gain; let end: AudioNode = g; this.nodes.push(g);
      const chain = (n: AudioNode): void => { end.connect(n); end = n; this.nodes.push(n); };
      if (c.hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = c.hp; f.Q.value = 0.5; chain(f); }
      if (c.cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = c.cut; f.Q.value = 0.4; chain(f); }
      if (c.pan || c.sway) { const p = ctx.createStereoPanner(); p.pan.value = c.pan ?? 0; if (c.sway) { const l = ctx.createOscillator(), d = ctx.createGain(); l.frequency.value = c.sway[0]; d.gain.value = c.sway[1]; l.connect(d).connect(p.pan); l.start(at); this.lfos.push(l); this.nodes.push(d); } chain(p); }
      end.connect(c.pump ? this.pump : out);
      if (c.room) { const s = ctx.createGain(); s.gain.value = c.room; end.connect(s).connect(roomIn); this.nodes.push(s); }
      if (c.echo) { const s = ctx.createGain(); s.gain.value = c.echo; end.connect(s).connect(echo); this.nodes.push(s); }
      this.inputs.set(name, g);
    }
  }

  get where(): number { return this.section; }
  /** The first bar line not before `t`, even if its bar is already on paper. */
  lineAfter(t: number): number { return this.lastBar >= t ? this.lastBar : Math.max(t, this.nextBar); }
  /** The page froze and notes went missing. The beat never stopped; pick up on the next one, from the top of a bar, so the bass and chords are there too. */
  catchUp(now: number): void {
    if (this.nextBar > now + 0.05 && this.due.length) return;
    const beat = 60 / this.track.bpm, behind = now + 0.03 - this.lastBar; this.due.length = 0; if (behind > 0) this.barAt = this.nextBar = this.lastBar + Math.ceil(behind / beat) * beat;
  }
  /** No new notes from `at` on; everything's silent and gone `fade` seconds later. */
  finish(at: number, fade: number): void {
    this.ends = at; const g = this.out.gain; g.cancelScheduledValues(at); g.setValueAtTime(this.track.gain, at); g.linearRampToValueAtTime(0, at + fade);
  }
  /** A race is on: straight to the part that suits it, at the next bar. */
  jump(): void { const to = this.track.spans?.[this.heat]?.[0] ?? this.track.hot; if (to !== undefined && this.section !== to) { this.section = to; this.barIn = 0; } }
  over(now: number): boolean { return now > this.ends + 6; }
  fadeIn(at: number, secs: number): void { const g = this.out.gain; g.setValueAtTime(0, 0); g.setValueAtTime(0, at); g.linearRampToValueAtTime(this.track.gain, at + secs); }

  tick(now: number, ahead = AHEAD): void {
    const until = now + ahead;
    while (this.barAt < until && this.barAt < this.ends) this.write();
    let k = 0;
    for (; k < this.due.length && this.due[k]!.at < until; k++) { const h = this.due[k]!; if (h.at < this.ends + 0.02 && h.at > now - 0.03) this.strike(h, Math.max(h.at, now + 0.004)); }
    if (k) this.due.splice(0, k);
  }

  private write(): void {
    const T = this.track, [sec, of] = T.sections[this.section]!, info: Bar = { n: this.count, i: this.barIn, of, sec, rng: this.rng, heat: this.heat, night: this.night }, spb = 60 / T.bpm / (T.push?.(info) ?? 1), at = this.barAt;
    for (const h of T.bar(info)) {
      const stay = this.stays(h.ch); if (stay < 0.04) continue;
      const six = Math.round(h.t * 4), late = Math.abs(h.t * 4 - six) < 0.01 && six % 2 ? T.swing : 0;
      this.due.push({ ...h, v: h.v * stay, at: at + (h.t + late) * spb + (this.rng.next() - 0.35) * T.loose, len: h.d * spb });
    }
    this.due.sort((a, b) => a.at - b.at);
    this.count++; this.lastBar = at; this.barAt = this.nextBar = at + T.beats * spb;
    if (++this.barIn >= of) { this.barIn = 0; const [a, b] = T.spans?.[this.heat] ?? [T.back, T.sections.length - 1]; this.section = this.section < b && (!T.spans || this.section >= a) ? this.section + 1 : a; }
  }

  /** They go home one at a time: whatever hisses first, then whoever keeps time, then the bass. A race calls most of them back. */
  private stays(ch: string): number { const at = LEAVES[this.track.channels[ch]!.i], h = this.hush * (this.heat ? 0.4 : 1); return at === undefined ? 1 : Math.min(1, Math.max(0, 1 - (h - at) / 0.22)); }

  private strike(h: Hit & { len: number }, at: number): void {
    const T = this.track, c = T.channels[h.ch]!, s = this.bank.get(c.i, h.n), input = this.inputs.get(h.ch); if (!s || !input) return;
    const I = INSTRUMENTS[c.i], ctx = this.ctx, src = ctx.createBufferSource(), g = ctx.createGain(), drum = !I.step, v = h.v ** 1.35 * (1 + (this.rng.next() - 0.5) * 0.12), attack = c.attack ?? I.attack, release = c.release ?? I.release;
    src.buffer = s.buffer; const rate = s.rate * (drum ? 1 + (this.rng.next() - 0.5) * 0.025 : 1);
    if (h.glide) { src.playbackRate.setValueAtTime(rate * 2 ** (h.glide[0] / 12), at); src.playbackRate.exponentialRampToValueAtTime(rate, at + h.glide[1]); } else src.playbackRate.value = rate;
    const off = at + Math.max(h.len, attack + 0.01);
    if (attack) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + attack); } else g.gain.value = v;
    if (!drum || s.loop) { if (s.loop) { src.loop = true; src.loopStart = s.loop[0]; src.loopEnd = s.loop[1]; } g.gain.setValueAtTime(v, off); g.gain.setTargetAtTime(0, off, release / 2.5); }
    src.connect(g).connect(input); src.start(at); if (!drum || s.loop) src.stop(off + release * 3);
    src.onended = () => { src.disconnect(); g.disconnect(); };
    if (T.duck && h.ch === 'kick' && h.v > 0.5) { const p = this.pump.gain; p.setTargetAtTime(1 - T.duck, at, 0.006); p.setTargetAtTime(1, at + 0.05, (60 / T.bpm) * 0.19); }
  }

  free(): void { for (const l of this.lfos) { try { l.stop(); } catch { /* never began */ } l.disconnect(); } for (const n of this.nodes) n.disconnect(); this.due.length = 0; }
}

/** Two decks and a hand on the fader. */
export class Music {
  private decks: Deck[] = [];
  private now: TrackId | null = null;
  private wish = 0;
  private left = new Map<TrackId, number>();
  private heat = 0;
  /** 0 nine in the evening … 1 sunrise. */
  night = 0;
  /** How far the band has thinned out. */
  hush = 0;
  private seed = 1;
  constructor(private ctx: BaseAudioContext, readonly bank: Bank, private dest: AudioNode, private room: AudioNode) {}

  get playing(): Track | null { return this.now ? TRACKS[this.now] : null; }
  /** Makes a track's sounds before they're needed. */
  ready(id: TrackId): Promise<void> { return this.bank.need(wants(TRACKS[id])); }

  /** Change the music at the next bar line. `now`: straight away. */
  async play(id: TrackId | null, opts: { fade?: number; now?: boolean; /** Start at this section, on the very next bar line. */ from?: number } = {}): Promise<void> {
    if (id === this.now) return;
    this.now = id; const mine = ++this.wish;
    // Enough to begin with; the rest gets made while that plays.
    if (id) { await this.bank.need(wants(TRACKS[id], opts.from ?? this.first(id))); void this.ready(id); }
    if (mine !== this.wish) return;
    const t = this.ctx.currentTime + 0.12, old = this.decks.filter((d) => !d.over(t)).at(-1), quiet = !old || this.ticked > 0 && this.ctx.currentTime - this.ticked > this.ahead, fade = opts.fade ?? 1.6;
    // The line after the one already written.
    const at = old && !opts.now && !quiet ? opts.from !== undefined ? old.lineAfter(t) : Math.max(t, old.nextBar) : t;
    if (old) { this.left.set(old.track.id, old.where); old.finish(at, fade); }
    if (!id) return;
    const T = TRACKS[id], d = new Deck(this.ctx, this.bank, T, this.dest, this.room, at, opts.from ?? this.first(id), 97 * this.seed++);
    d.heat = this.heat; d.night = this.night; d.hush = this.hush; d.fadeIn(at, quiet || opts.from !== undefined ? 0.03 : fade * 0.6); this.decks.push(d); d.tick(this.ctx.currentTime);
  }
  /** Where to come in: where it was left, or the thick of it if there's a race on. */
  private first(id: TrackId): number { const T = TRACKS[id]; return T.spans ? T.spans[Math.min(this.heat, T.spans.length - 1)]![0] : (this.heat && T.hot) || (this.left.get(id) ?? 0); }
  /** 1: someone's racing you. Takes effect at the next bar. */
  race(heat: number): void {
    const starts = heat > this.heat; this.heat = heat;
    for (const d of this.decks) { d.heat = heat; d.night = this.night; if (starts) d.jump(); }
  }
  /** When the music's next bar begins, for things that want to land on it. */
  get nextBar(): number { return this.decks.at(-1)?.nextBar ?? this.ctx.currentTime; }
  private ahead = AHEAD;
  private ticked = 0;
  tick(): void {
    const t = this.ctx.currentTime, gap = this.ticked ? t - this.ticked : 0, was = this.ahead; this.ticked = t;
    this.ahead = Math.min(FAR, Math.max(AHEAD, gap * 1.8, this.ahead - gap * 0.05));
    if (gap > was) for (const d of this.decks) if (!d.over(t)) d.catchUp(t);
    for (let i = this.decks.length - 1; i >= 0; i--) { const d = this.decks[i]!; d.night = this.night; d.hush = this.hush; if (d.over(t)) { d.free(); this.decks.splice(i, 1); } else d.tick(t, this.ahead); }
  }
  stop(): void { this.wish++; for (const d of this.decks) d.free(); this.decks.length = 0; this.now = null; }
}
