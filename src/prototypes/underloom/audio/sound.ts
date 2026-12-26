/**
 * What the player hears. Nothing is worked out here: the oven (a worker) makes the samples, score.ts says what is played and when, and this puts them in
 * the room, in the right place, at the right loudness, and clears up after them.
 *
 * What may be called is at the top of bank/index.ts. How loud everything is against everything else: levels.ts.
 */
import * as T from 'three';
import { createAudio } from '../../../lib/audio';
import type { Entity, Game, Sound, SoundLoop, V3 } from '../game/types';
import { dull, DUCK, echo, fade, makeup, SQUASH, START } from './levels.ts';
import { Life } from './life.ts';
import type { Order } from './oven.ts';
import { Score, type Note, type Now, type Piece } from './score.ts';
import { bosses } from './scores/bosses.ts';
import { pieces } from './scores/index.ts';
import { Shelf } from './shelf.ts';
import { Stray } from './stray.ts';
import { spaceOf, type Space } from './space.ts';

/** Voices at once, besides music. Past this the least important gives way. */
const MANY = 30,
  MANY_NOTES = 44,
  /** Seconds written ahead: a dropped frame or six must not be heard. */
  AHEAD = 0.35;
/** Everything else holds its breath for these, s. */
const HUSH: Record<string, number> = { 'get.stitch': 4.6, 'moment.snip': 2.4, 'moment.stay': 4.5, 'moment.row': 6, 'moment.truth': 5, 'moment.hat': 2 };
/** The world used to call these by other names. */
const LAYERS: Record<string, string> = { beat: 'beat.drone' };
/** Ready before the first tap: what a hero does in the first ten seconds. */
const FIRST = 'step-thread step-wood step-cloth step-stone jump jump-thread land swing hit dash splash hurt hero.mend mend ui-move ui-open ui-close ui-ok ui-no pickup-lint door.shutter-up door.shutter-down nib.idle nib.alert nib.tell nib.hurt nib.death'.split(' ');

interface Voice {
  name: string;
  src: AudioBufferSourceNode;
  gain: GainNode;
  nodes: AudioNode[];
  ends: number;
  rank: number;
  loud: number;
  deck: Deck | null;
  /** On the move: where it is now, how far it carries, and how loud it would be at arm's length. */
  goes?: { at: () => V3; reach: number; full: number; pan: StereoPannerNode; low: BiquadFilterNode; send: GainNode };
}
interface Going {
  name: string;
  at: V3 | (() => V3) | null;
  level: number;
  pitch: number;
  /** Heard now, 0.. ; where it is going. */
  now: number;
  stopped: boolean;
  /** Out: music's own beds go where the deck goes. */
  deck: Deck | null;
  /** Its own wind and weather. */
  stray?: Stray;
  live: { src: AudioBufferSourceNode; gain: GainNode; nodes: AudioNode[]; pan: StereoPannerNode | null; low: BiquadFilterNode | null; send: GainNode } | null;
}
interface Deck {
  id: string;
  score: Score;
  out: GainNode;
  wet: GainNode;
  beds: GainNode;
  loops: Map<string, Going>;
  /** When it will have gone. */
  ends: number;
}

export function makeSound(game: Game, on?: BaseAudioContext): Sound & { readonly state: () => Record<string, unknown> } {
  let ctx: BaseAudioContext | null = null,
    dead = false,
    region = 'selvage',
    space: Space = 'hall',
    open = false,
    tension = 0,
    phase = 1,
    boss: string | null = null,
    /** Music may not begin before this, s: the silence before a fight, and after one. */
    hold = 0,
    quietSince = -99,
    duckTill = 0,
    hushTill = 0,
    under = 0,
    soft: boolean | undefined;
  let master: GainNode, squash: DynamicsCompressorNode, trim: GainNode, fx: GainNode, fxSend: GainNode, sink: BiquadFilterNode, sinkSend: BiquadFilterNode, bells: GainNode, glass: GainNode, tune: GainNode, tuneSend: GainNode, duck: GainNode, verb: GainNode;
  const rooms: { conv: ConvolverNode; in: GainNode; out: GainNode; space: Space | null }[] = [];
  let here = 0;
  const shelf = new Shelf(),
    life = new Life(),
    voices: Voice[] = [],
    notes: Voice[] = [],
    loops = new Set<Going>(),
    layers = new Map<string, Going>(),
    last = new Map<string, number>(),
    lastTake = new Map<string, number>(),
    decks: Deck[] = [],
    visits = new Map<string, number>(),
    late: { name: string; at: Going['at']; opts: PlayOpts; since: number; until: number }[] = [];
  const right = new T.Vector3(),
    to = new T.Vector3(),
    ear = new T.Vector3(),
    spot = new T.Vector3();
  type PlayOpts = { gain?: number; pitch?: number; lasts?: number };
  const has = (f: string) => !!game.save?.events?.[f];
  const counts = { played: 0, dropped: 0, stolen: 0, cost: 0 };

  /* ---------- the desk ---------- */

  function build(c: BaseAudioContext) {
    ctx = c;
    const gain = (v: number) => {
      const g = c.createGain();
      g.gain.value = v;
      return g;
    };
    const low = () => {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 20000;
      f.Q.value = 0.4;
      // Always two channels: panned and unpanned sounds meet here, and a filter that changes its count can click (Firefox says so).
      f.channelCount = 2;
      f.channelCountMode = 'explicit';
      return f;
    };
    master = gain(1);
    squash = c.createDynamicsCompressor();
    trim = gain(1);
    master.connect(squash).connect(trim).connect(c.destination);
    fx = gain(1);
    sink = low();
    fx.connect(sink).connect(master);
    fxSend = gain(1);
    sinkSend = low();
    verb = gain(1);
    fxSend.connect(sinkSend).connect(verb);
    bells = gain(1);
    bells.connect(master);
    glass = gain(1);
    glass.connect(master);
    duck = gain(1);
    tune = gain(1);
    tune.connect(duck).connect(sink);
    tuneSend = gain(1);
    tuneSend.connect(verb);
    for (let i = 0; i < 2; i++) {
      const r = { conv: c.createConvolver(), in: gain(1), out: gain(0), space: null };
      r.conv.normalize = false;
      r.in.connect(r.conv).connect(r.out).connect(master);
      rooms.push(r);
    }
  }
  /** Browsers only allow sound after a tap or key. */
  function wake() {
    if (!ctx && !dead) build(createAudio(game.signal));
  }
  if (on) build(on);
  else {
    for (const e of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(e, wake, { signal: game.signal, once: true });
    document.addEventListener(
      'visibilitychange',
      () => {
        const c = ctx as AudioContext | null;
        if (c) void (document.hidden ? c.suspend() : c.resume()).catch(() => {});
      },
      { signal: game.signal },
    );
  }

  /* ---------- hearing ---------- */

  /** Loudness and side of a point, heard from the camera. */
  function hear(at: V3, reach: number) {
    to.copy(at).sub(ear);
    const d = to.length();
    return { d, gain: fade(d, reach), pan: d > 0.5 ? (to.dot(right) / d) * 0.75 : 0 };
  }
  const where = (at: Going['at']) => (typeof at === 'function' ? at() : at);
  const busOf = (bus: string) => (bus === 'bell' ? bells : bus === 'ui' ? glass : fx);

  function drop(v: { src: AudioBufferSourceNode; nodes: AudioNode[] }) {
    try {
      v.src.stop();
    } catch {
      /* it never began */
    }
    v.src.disconnect();
    for (const n of v.nodes) n.disconnect();
  }
  /** Room for one more of this rank? Whoever matters least goes quietly. */
  function room(list: Voice[], many: number, rank: number, loud: number) {
    if (list.length < many) return true;
    let w = 0;
    for (let i = 1; i < list.length; i++) if (list[i].rank < list[w].rank || (list[i].rank === list[w].rank && list[i].loud < list[w].loud)) w = i;
    const v = list[w];
    if (v.rank > rank || (v.rank === rank && v.loud > loud)) return false;
    counts.stolen++;
    drop(v);
    list.splice(w, 1);
    return true;
  }
  /** `long`: for what is made to measure, to the hundredth of a second. */
  const orderOf = (name: string, take: number, long = 0): Order => {
    const ms = Math.round(long * 100) * 10;
    return { key: `${name}#${take}${ms ? '@' + ms : ''}`, sort: 'sound', name, take, long: ms ? ms / 1000 : undefined };
  };
  const measure = (name: string, lasts?: number) => (shelf.list?.cards[name]?.long ? (lasts ?? shelf.list.cards[name].long!) : 0);
  /** Never the same one twice running. */
  function takeOf(name: string, takes: number) {
    if (takes < 2) return 0;
    const was = lastTake.get(name) ?? -1;
    let t = Math.floor(Math.random() * takes);
    if (t === was) t = (t + 1) % takes;
    // One that is ready is better than another that is not.
    if (!shelf.has(`${name}#${t}`)) {
      const other = shelf.any(name, takes, t);
      if (other >= 0) return shelf.want(orderOf(name, t), 2), other;
    }
    return t;
  }
  function translate(name: string, o: PlayOpts) {
    // A blow calls itself, once as it draws breath.
    if (name === 'beat' && o.pitch === 0.5) return { name: 'beat.gather', o: { gain: Math.min(1, (o.gain ?? 0.35) / 0.35), pitch: 1 } };
    return { name, o };
  }
  function play(asked: string, from: Going['at'] | undefined, given: PlayOpts, retry = false, since = 0) {
    const { name, o } = translate(asked, given),
      card = shelf.list?.cards[name];
    if (!ctx || !card || sound.muted || (ctx.state !== 'running' && !on)) return;
    const now = ctx.currentTime,
      goes = typeof from === 'function',
      at = from ? where(from) : null;
    if (!retry && now - (last.get(name) ?? -1) < 0.035) return;
    const h = at ? hear(at, card.reach) : { d: 0, gain: 1, pan: 0 },
      loud = (o.gain ?? 1) * h.gain;
    if (loud < 0.012) return;
    last.set(name, now);
    const long = measure(name, o.lasts);
    let take = 0,
      buffer: AudioBuffer | null,
      stretch = 1;
    if (long) {
      buffer = shelf.get(ctx, orderOf(name, 0, long), 9 + card.rank);
      const near = buffer ? 0 : shelf.nearest(name, long);
      // Nobody knew of this length. Rather a little too high or low than too late.
      if (near) ((buffer = shelf.get(ctx, orderOf(name, 0, near))), (stretch = near / long));
    } else buffer = shelf.get(ctx, orderOf(name, (take = takeOf(name, card.takes))), 6 + card.rank);
    if (!buffer) {
      // First time ever: it will be along in a moment, and a moment late is better than not at all.
      if (!retry) late.push({ name: asked, at: goes ? from : at ? new T.Vector3().copy(at) : null, opts: given, since: now, until: now + (card.tell || card.rank > 6 ? 0.3 : 0.14) });
      else counts.dropped++;
      return;
    }
    if (!room(voices, MANY, card.rank, loud * 10 ** (card.level / 20))) return void counts.dropped++;
    lastTake.set(name, take);
    counts.played++;
    // Warnings last as long as the player has asked for them to.
    const slow = card.tell && !long ? (game.save.settings.assist?.slow ?? 1) : 1,
      bent = 1 + (Math.random() - 0.5) * 2 * card.loose,
      rate = Math.max(0.1, long ? stretch : ((o.pitch ?? 1) * bent) / slow),
      // One made to measure ends when it should, so what comes late begins in the middle.
      gone = long && since ? (now - since) * rate : 0,
      src = ctx.createBufferSource(),
      g = ctx.createGain(),
      out = busOf(card.bus),
      nodes: AudioNode[] = [g];
    src.buffer = buffer;
    src.playbackRate.value = rate;
    let level = loud * (card.loose ? 0.88 + Math.random() * 0.24 : 1);
    if (soft && card.level > -14) level *= 0.5;
    g.gain.value = level;
    let tail: AudioNode = g,
      low: BiquadFilterNode | null = null,
      side: StereoPannerNode | null = null,
      wet: GainNode | null = null;
    if ((h.d > 2 || goes) && card.bus !== 'ui') {
      const f = (low = ctx.createBiquadFilter());
      f.type = 'lowpass';
      f.frequency.value = card.bus === 'bell' ? dull(h.d, card.reach) * 1.5 : dull(h.d, card.reach);
      src.connect(f).connect(g);
      nodes.push(f);
    } else src.connect(g);
    if (Math.abs(h.pan) > 0.02 || goes) {
      const p = (side = ctx.createStereoPanner());
      p.pan.value = h.pan;
      g.connect(p);
      nodes.push((tail = p));
    }
    tail.connect(out);
    if (card.bus !== 'ui') {
      const s = (wet = ctx.createGain());
      s.gain.value = card.bus === 'hero' ? 0.16 : echo(h.d);
      tail.connect(s).connect(fxSend);
      nodes.push(s);
    }
    const dur = (buffer.duration - gone) / rate;
    if (card.loop) {
      // A loop asked for once: a breath of it.
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(level, now + 0.12);
      g.gain.setValueAtTime(level, now + Math.max(0.15, dur - 0.4));
      g.gain.linearRampToValueAtTime(0, now + dur);
    }
    src.start(now + 0.002, gone);
    voices.push({ name, src, gain: g, nodes, ends: now + dur + 0.05, rank: card.rank, loud: level * 10 ** (card.level / 20), deck: null, goes: goes && low && side && wet && !card.loop ? { at: from, reach: card.reach, full: level / h.gain, pan: side, low, send: wet } : undefined });
    if (card.tell && loud > 0.15) duckTill = Math.max(duckTill, now + dur + 0.08);
    if (HUSH[name]) hushTill = Math.max(hushTill, now + HUSH[name]);
  }

  /* ---------- things that go on ---------- */

  function going(name: string, at: Going['at'], level: number, pitch: number, deck: Deck | null = null): Going {
    const g: Going = { name, at, level, pitch, now: 0, stopped: false, deck, live: null };
    loops.add(g);
    return g;
  }
  function silence(g: Going) {
    if (g.live) drop({ src: g.live.src, nodes: g.live.nodes });
    g.live = null;
  }
  function tend(g: Going, k: number, dt: number) {
    const c = ctx!,
      bed = !!g.deck,
      card = bed ? null : shelf.list?.cards[g.name];
    if (!bed && !card) return g.stopped && void loops.delete(g);
    const at = where(g.at),
      h = at ? hear(at, card?.reach ?? 40) : { d: 0, gain: 1, pan: 0 },
      want = g.stopped ? 0 : g.level * h.gain,
      off = card?.stray ? (g.stray ??= new Stray(card.stray)).step(dt) : null;
    g.now += (want - g.now) * k;
    if (g.now < 0.004 && want < 0.004) {
      // Nobody could hear it: it costs nothing.
      if (g.live) silence(g);
      if (g.stopped) loops.delete(g);
      return;
    }
    if (!g.live) {
      const buffer = shelf.get(c, bed ? { key: g.name, sort: 'bed', name: g.name } : orderOf(g.name, 0), 6);
      if (!buffer) return;
      const src = c.createBufferSource(),
        gain = c.createGain(),
        send = c.createGain(),
        nodes: AudioNode[] = [gain, send];
      src.buffer = buffer;
      src.loop = true;
      gain.gain.value = 0;
      let pan: StereoPannerNode | null = null,
        low: BiquadFilterNode | null = null,
        tail: AudioNode = gain;
      if (at) {
        low = c.createBiquadFilter();
        low.type = 'lowpass';
        pan = c.createStereoPanner();
        src.connect(low).connect(gain).connect(pan);
        nodes.push(low, (tail = pan));
      } else if (off) {
        low = c.createBiquadFilter();
        low.type = 'lowpass';
        src.connect(low).connect(gain);
        nodes.push(low);
      } else src.connect(gain);
      tail.connect(g.deck ? g.deck.beds : busOf(card!.bus));
      if (!bed) tail.connect(send).connect(fxSend);
      src.start(c.currentTime, Math.random() * buffer.duration);
      g.live = { src, gain, nodes, pan, low, send };
    }
    const l = g.live,
      t = c.currentTime;
    l.gain.gain.setTargetAtTime(g.now * (off?.level ?? 1), t, 0.05);
    l.src.playbackRate.setTargetAtTime(Math.max(0.05, g.pitch * (off?.pitch ?? 1)), t, 0.06);
    if (l.pan) l.pan.pan.setTargetAtTime(h.pan, t, 0.05);
    if (l.low) l.low.frequency.setTargetAtTime(Math.min(off?.tone ?? 15000, at ? dull(h.d, card?.reach ?? 40) : 15000), t, 0.08);
    l.send.gain.setTargetAtTime(at ? echo(h.d) : 0.1, t, 0.1);
  }

  /* ---------- music ---------- */

  const now: Now = {
    get tension() {
      return tension;
    },
    get phase() {
      return phase;
    },
    get room() {
      return roomId;
    },
    has,
  };
  let roomId = '';
  /** What a piece will want, found by playing it to nobody. */
  const foreseen = new Set<string>(),
    asked = new Set<string>();
  function foresee(id: string, rank: number) {
    const piece = pieces[id] ?? bosses[id];
    if (!piece || !shelf.list || foreseen.has(id + rank)) return;
    foreseen.add(id + rank);
    const seen = new Map<string, { n: number; order: Order }>();
    const count = (n: Note) => {
      const o = noteOrder(n);
      if (!o) return;
      // One version is enough to begin with.
      const e = seen.get(`${o.name} ${o.at}`);
      if (e) e.n++;
      else seen.set(`${o.name} ${o.at}`, { n: 1, order: { ...o, take: 0, key: `${o.name} ${o.at} 0` } });
    };
    for (const ph of bosses[id] ? [1, 2, 3] : [1]) {
      const s = new Score(piece, 0, id + ph, count, { tension: 0, phase: ph, room: '', has });
      s.update(bosses[id] ? 12 : 45, { tension: 0, phase: ph, room: '', has });
      for (const [b, v] of Object.entries(s.beds())) if (v > 0) shelf.want({ key: b, sort: 'bed', name: b }, rank + 1);
    }
    if (piece.hunted) {
      const s = new Score(piece, 0, id, count, { tension: 1, phase: 1, room: '', has });
      s.update(6, { tension: 1, phase: 1, room: '', has });
    }
    // The thirty it leans on most. The rest are made when they are first due, a moment ahead.
    for (const e of [...seen.values()].sort((x, y) => y.n - x.n).slice(0, 30)) shelf.want(e.order, rank + Math.min(0.9, e.n * 0.02));
  }
  function noteOrder(n: Note) {
    const inst = shelf.list?.instruments[n.inst];
    if (!inst) return null;
    const at = inst.every ? Math.round(n.midi / inst.every) * inst.every : 60,
      want = inst.takes > 1 ? Math.floor(Math.abs(Math.sin(n.t * 991)) * inst.takes) : 0,
      ready = inst.takes > 1 ? shelf.any(`${n.inst} ${at}`, inst.takes, want, ' ') : want,
      take = ready < 0 ? want : ready;
    if (take !== want) shelf.want({ key: `${n.inst} ${at} ${want}`, sort: 'note', name: n.inst, at, take: want }, 1);
    return { key: `${n.inst} ${at} ${take}`, sort: 'note' as const, name: n.inst, at, take };
  }
  function note(deck: Deck, n: Note) {
    const c = ctx!,
      order = noteOrder(n);
    if (!order) return;
    const inst = shelf.list!.instruments[n.inst],
      buffer = shelf.get(c, order, 5);
    if (!buffer || n.t < c.currentTime - 0.12) return;
    if (!room(notes, MANY_NOTES, 1, n.gain)) return;
    const src = c.createBufferSource(),
      g = c.createGain(),
      rate = 2 ** ((n.midi - (inst.every ? order.at : 60)) / 12),
      t = Math.max(n.t, c.currentTime),
      nodes: AudioNode[] = [g];
    src.buffer = buffer;
    src.playbackRate.value = rate;
    src.connect(g);
    let tail: AudioNode = g,
      ends = t + buffer.duration / rate;
    if (inst.held) {
      src.loop = true;
      ends = t + n.dur;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(n.gain, t + n.up);
      if (n.dur > n.up + n.down) g.gain.setValueAtTime(n.gain, ends - n.down);
      g.gain.linearRampToValueAtTime(0, ends);
    } else g.gain.value = n.gain;
    if (Math.abs(n.pan) > 0.02) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, n.pan));
      g.connect(p);
      nodes.push((tail = p));
    }
    tail.connect(deck.out);
    tail.connect(deck.wet);
    src.start(t);
    if (inst.held) src.stop(ends + 0.02);
    notes.push({ name: n.inst, src, gain: g, nodes, ends: ends + 0.05, rank: 1, loud: n.gain, deck });
  }
  function deckOf(id: string, piece: Piece, at: number, rise: number): Deck {
    const c = ctx!,
      nth = (visits.get(id) ?? 0) + 1;
    visits.set(id, nth);
    const make = (into: AudioNode, v: number) => {
      const g = c.createGain();
      g.gain.setValueAtTime(rise ? 0 : v, c.currentTime);
      if (rise) (g.gain.setValueAtTime(0, at), g.gain.linearRampToValueAtTime(v, at + rise));
      g.connect(into);
      return g;
    };
    const d: Deck = { id, out: make(tune, 1), wet: make(tuneSend, piece.wet ?? 0.3), beds: make(fx, 1), loops: new Map(), ends: Infinity, score: null as unknown as Score };
    d.score = new Score(piece, at, id + nth + (on ? '' : Math.random()), (n) => note(d, n), now);
    decks.push(d);
    return d;
  }
  function leave(d: Deck, seconds: number) {
    const t = ctx!.currentTime;
    if (d.ends < t + seconds) return;
    d.ends = t + seconds;
    for (const g of [d.out, d.wet, d.beds]) {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, d.ends);
    }
  }
  function bury(d: Deck) {
    for (let i = notes.length - 1; i >= 0; i--) if (notes[i].deck === d) (drop(notes[i]), notes.splice(i, 1));
    for (const g of d.loops.values()) (silence(g), loops.delete(g));
    for (const g of [d.out, d.wet, d.beds]) g.disconnect();
    decks.splice(decks.indexOf(d), 1);
  }
  /** The right piece for now: a boss, the silence before one, or the place. Four seconds from one to the other, and on the beat if there is one. */
  function conduct() {
    const c = ctx!,
      t = c.currentTime,
      id = boss ? (phase > 0 ? boss : null) : region,
      piece = id ? (bosses[id] ?? pieces[id]) : null,
      on = decks.filter((d) => d.ends === Infinity);
    for (const d of on) if (d.id !== id) (leave(d, boss ? 1.5 : bosses[d.id] ? 2.5 : 4), (quietSince = t));
    if (id && piece && t >= hold && !decks.some((d) => d.id === id && d.ends === Infinity) && shelf.list) {
      const old = decks.find((d) => d.id === id);
      if (old && !bosses[id]) {
        // Back through the same door before it had gone.
        old.ends = Infinity;
        for (const [g, v] of [[old.out, 1], [old.wet, piece.wet ?? 0.3], [old.beds, 1]] as const) {
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(v, t + 3);
        }
        return;
      }
      if (old) bury(old);
      const from = decks.find((d) => !bosses[d.id]),
        start = bosses[id] ? Math.max(t + 0.12, quietSince > 0 ? quietSince + 1.2 : 0) : from ? from.score.beat(t + 0.3) : t + 0.3;
      foresee(id, 3);
      deckOf(id, piece, Math.min(start, t + 2), bosses[id] ? 0 : 4);
    }
  }

  /* ---------- the room itself ---------- */

  function settle() {
    if (rooms[here].space === space) return;
    const c = ctx!,
      ir = shelf.room(c, space);
    if (!ir) return;
    const old = rooms[here],
      next = rooms[1 - here],
      t = c.currentTime;
    next.conv.buffer = ir;
    next.space = space;
    verb.connect(next.in);
    next.out.gain.cancelScheduledValues(t);
    next.out.gain.setValueAtTime(0, t);
    next.out.gain.linearRampToValueAtTime(1, t + (old.space ? 1.5 : 0.05));
    if (old.space) {
      old.out.gain.cancelScheduledValues(t);
      old.out.gain.setValueAtTime(1, t);
      old.out.gain.linearRampToValueAtTime(0, t + 1.5);
      old.space = null;
    }
    here = 1 - here;
    swapped = t;
  }
  let swapped = -1;

  const mine = { heart: null as Going | null, deep: null as Going | null };
  const sound: Sound & { readonly state: () => Record<string, unknown> } = {
    muted: false,
    play(name, at, opts = {}) {
      play(name, at, opts);
    },
    ready(wanted) {
      if (!shelf.list) return false;
      let all = true;
      shelf.keep.clear();
      for (const { name, lasts } of wanted) {
        const card = shelf.list.cards[name];
        if (!card) continue;
        for (let take = 0; take < (card.long ? 1 : card.takes); take++) {
          const o = orderOf(name, take, measure(name, lasts));
          shelf.keep.add(o.key);
          if (shelf.has(o.key)) continue;
          // Warnings first, and one version of everything before the second of anything. All of it before music.
          shelf.want(o, 8 + (card.tell ? 1 : 0) - take * 0.1);
          all = false;
        }
      }
      return all;
    },
    cut(name) {
      for (let i = late.length - 1; i >= 0; i--) if (late[i].name === name) late.splice(i, 1);
      if (!ctx) return;
      const t = ctx.currentTime;
      for (const v of voices)
        if (v.name === name) {
          v.goes = undefined;
          v.gain.gain.cancelScheduledValues(t);
          v.gain.gain.setTargetAtTime(0, t, 0.015);
          v.ends = Math.min(v.ends, t + 0.09);
          duckTill = Math.min(duckTill, t);
        }
    },
    layer(name, level, at) {
      const real = LAYERS[name] ?? name;
      let g = layers.get(real);
      if (!g) {
        if (level <= 0) return;
        layers.set(real, (g = going(real, null, 0, 1)));
      }
      g.level = level;
      // It may be the caller's own vector, or one it will write over: either way it is where the sound is now.
      g.at = at ?? null;
    },
    loop(name, at, opts = {}): SoundLoop {
      const g = going(LAYERS[name] ?? name, at, opts.level ?? 1, opts.pitch ?? 1);
      return {
        level: (v) => void (g.level = v),
        pitch: (v) => void (g.pitch = v),
        // One that nobody hears is over at once: it would hold on to whoever made it, and to their room, for as long as no sound is running.
        stop: () => void ((g.stopped = true), g.live || loops.delete(g)),
      };
    },
    tension(v) {
      tension = v;
    },
    area(name) {
      region = pieces[name] ? name : name === 'hub' ? 'selvage' : name === 'sampler' ? 'sampler' : region;
      open = name === 'sampler';
      space = open ? 'sky' : 'hall';
      foresee(region, 2);
    },
    place(p) {
      if (pieces[p.region] && p.region !== region) {
        region = p.region;
        // What was wanted for somewhere else can wait.
        shelf.forget(1);
      }
      roomId = p.room.split('.').pop() ?? p.room;
      open = !!p.open;
      space = spaceOf(p.region, p.size, open);
      foresee(region, 2);
      if (ctx) shelf.room(ctx, space);
    },
    near(id) {
      asked.add(id);
      foresee(id, 0.5);
    },
    boss(id, ph = 1) {
      const t = ctx?.currentTime ?? 0;
      if (id === boss && ph === phase) return;
      if (!id) {
        if (!boss) return;
        // Nobody says anything for a while.
        hold = t + (boss.startsWith('ending') ? 1 : 7);
        boss = null;
        phase = 1;
        return;
      }
      if (!bosses[id]) return;
      if (id !== boss && ph > 0 && decks.some((d) => d.ends === Infinity)) quietSince = t;
      if (id !== boss) hold = 0;
      boss = id;
      phase = ph;
      foresee(id, 4);
    },
    update(dt, g) {
      if (!ctx || ctx.state === 'closed') return;
      const started = performance.now(),
        c = ctx,
        t = c.currentTime,
        s = g.save.settings,
        k = 1 - Math.exp(-dt * 6),
        p = g.player;
      ear.setFromMatrixPosition(g.camera.matrixWorld);
      right.setFromMatrixColumn(g.camera.matrixWorld, 0);

      for (let i = voices.length - 1; i >= 0; i--) if (t > voices[i].ends) (drop(voices[i]), voices.splice(i, 1));
      for (const { goes, gain } of voices)
        if (goes) {
          const h = hear(goes.at(), goes.reach);
          gain.gain.setTargetAtTime(goes.full * h.gain, t, 0.03);
          goes.pan.pan.setTargetAtTime(h.pan, t, 0.03);
          goes.low.frequency.setTargetAtTime(dull(h.d, goes.reach), t, 0.03);
          goes.send.gain.setTargetAtTime(echo(h.d), t, 0.03);
        }
      for (let i = notes.length - 1; i >= 0; i--) if (t > notes[i].ends) (drop(notes[i]), notes.splice(i, 1));
      for (let i = decks.length - 1; i >= 0; i--) if (t > decks[i].ends) bury(decks[i]);
      for (let i = late.length - 1; i >= 0; i--) {
        const l = late[i],
          name = translate(l.name, l.opts).name;
        if (t > l.until) (late.splice(i, 1), counts.dropped++);
        else if (measure(name) ? shelf.nearest(name, 1) : shelf.any(name, shelf.list?.cards[name].takes ?? 1, 0) >= 0) (late.splice(i, 1), play(l.name, l.at, l.opts, true, l.since));
      }

      if (!!s.soft !== soft) {
        soft = !!s.soft;
        const q = soft ? SQUASH.soft : SQUASH.usual;
        for (const n of ['threshold', 'knee', 'ratio', 'attack', 'release'] as const) squash[n].value = q[n];
        // Quiet things come up a little in the soft setting; that is the point of it.
        trim.gain.value = (soft ? 1.5 : 1) / makeup(q);
      }
      const vol = s.sound / START.sound,
        hush = t < hushTill ? 0.12 : 1;
      master.gain.setTargetAtTime(sound.muted ? 0 : 1, t, 0.04);
      fx.gain.setTargetAtTime(vol * (hush < 1 ? 0.45 : 1), t, 0.06);
      fxSend.gain.setTargetAtTime(vol * 0.62, t, 0.06);
      bells.gain.setTargetAtTime(vol * (s.bells ?? 1), t, 0.05);
      glass.gain.setTargetAtTime(vol * (s.taps ?? 1), t, 0.05);
      const music = (s.music / START.music) * hush;
      tune.gain.setTargetAtTime(music, t, hush < 1 ? 0.08 : 0.25);
      tuneSend.gain.setTargetAtTime(music * 0.8, t, hush < 1 ? 0.08 : 0.25);
      duck.gain.setTargetAtTime(t < duckTill ? DUCK : 1, t, t < duckTill ? 0.03 : 0.3);

      // Under water everything comes through the water, and there is somebody else in here: you.
      const wet = !!g.solids.zone('water', ear) || p.breath !== undefined;
      under += ((wet ? 1 : 0) - under) * (1 - Math.exp(-dt * 9));
      const cut = 20000 * (460 / 20000) ** under;
      sink.frequency.setTargetAtTime(cut, t, 0.03);
      sinkSend.frequency.setTargetAtTime(cut, t, 0.03);
      const frail = p.hp > 0 && p.hp <= 1 ? 0.55 : 0,
        air = p.breath === undefined ? 1 : p.breath,
        beat = Math.max(frail, under * (0.5 + 0.5 * (1 - air)));
      if (beat > 0.02 && !mine.heart) mine.heart = going('heart', null, 0, 1);
      if (mine.heart) ((mine.heart.level = beat), (mine.heart.pitch = 1 + 0.75 * (1 - air) + (frail ? 0.2 : 0)));
      if (under > 0.02 && !mine.deep) mine.deep = going('deep', null, 0, 1);
      if (mine.deep) mine.deep.level = under;

      const v = p.vel.length();
      sound.layer('rush', p.grounded || wet ? 0 : Math.min(1, Math.max(0, v - 8) / 16));

      conduct();
      if (on || c.state === 'running')
        for (const d of [...decks]) {
          d.score.update(t + AHEAD, now);
          for (const [n, l] of Object.entries(d.score.beds())) {
            let b = d.loops.get(n);
            if (!b && l > 0) d.loops.set(n, (b = going(n, null, 0, 1, d)));
            if (b) b.level = l * d.score.piece.gain;
          }
        }
      for (const g of [...loops]) tend(g, k, dt);
      settle();
      // The other room's echo has died: stop working it out.
      if (swapped > 0 && t > swapped + 5) ((swapped = -1), verb.disconnect(), verb.connect(rooms[here].in));

      // In the Shed the warp moves in silence, including the distant calls.
      const shed = region === 'reed' && roomId === 'shed';
      const l = life.step(dt, region, { hunter: hunter(dt), open, shut: shed || under > 0.5 || !!boss || g.ui?.busy === true }, now);
      if (l) {
        const a = Math.random() * Math.PI * 2;
        spot.set(ear.x + Math.cos(a) * l.far, ear.y + (Math.random() - 0.2) * l.far * 0.5, ear.z + Math.sin(a) * l.far);
        play(l.name, spot, { gain: l.gain });
      }
      counts.cost += (performance.now() - started - counts.cost) * 0.02;
    },
    dispose() {
      dead = true;
      for (const d of [...decks]) bury(d);
      for (const g of loops) silence(g);
      loops.clear();
      for (const v of voices.splice(0)) drop(v);
      if (ctx) for (const n of [master, trim, squash]) n.disconnect();
      shelf.stop();
    },
    state: () => ({ voices: voices.length, notes: notes.length, loops: loops.size, live: [...loops].filter((g) => g.live).map((g) => g.name), decks: decks.map((d) => d.id), space, region, boss, phase, tension, ...counts, shelf: shelf.size, ctx }),
  };

  /** Metres to the nearest thing alive that eats people. Looked at twice a second. */
  let nearest = Infinity,
    look = 0;
  function hunter(dt: number) {
    if ((look -= dt) > 0) return nearest;
    look = 0.5;
    nearest = Infinity;
    for (const e of game.things.all) {
      const c = e as Entity & { menace?: number; dead?: boolean };
      if (c.gone || c.dead || c.asleep || !(c.menace! > 0.15)) continue;
      nearest = Math.min(nearest, ear.distanceTo(c.pos));
    }
    return nearest;
  }

  // What the world says through bells, wherever they are struck. Choristers sing for themselves.
  game.bus.on('bell', ({ at, pitch, source }) => {
    if (source?.kind === 'chorister') return;
    play(pitch < 0.33 ? 'bell-low' : pitch < 0.67 ? 'bell-mid' : 'bell-high', at, { pitch: 2 ** (((pitch * 3) % 1) * 0.9) });
  });
  // The first things needed, before anybody has touched anything.
  shelf.opened = (list) => {
    for (const n of FIRST) if (list.cards[n]) shelf.want(orderOf(n, 0), 1.5);
    foresee(region, 2);
    for (const id of asked) foresee(id, 0.5);
  };
  return sound;
}
