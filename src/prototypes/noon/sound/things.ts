/**
 * What the big things and the small things sound like, by where they stand. The
 * places themselves know nothing about it: this only looks at where you are, on
 * which day, and what you have found and started.
 */
import { MOMENTS, momentById } from '../moments';
import { clamp, lerp, smooth, type Day } from '../time';
import type { SoundFrame } from './index';
import type { Inst } from './render';
import { hourAt, HOURS, PARTS, pitch } from './score';

/** What the engine lends out. */
export interface Host {
  ctx: BaseAudioContext;
  out: AudioNode;
  wet: AudioNode;
  air: AudioBuffer;
  to(p: AudioParam, v: number, tc: number, eps?: number): void;
  place(p: PannerNode, x: number, y: number, z: number): void;
  /** Somewhere to play one-off sounds from; full loudness within `near` metres. */
  at(x: number, y: number, z: number, near?: number, last?: number): AudioNode;
  note(inst: Inst, midi: number, o: { gain: number; wet?: number; at?: number; dark?: number; bus?: AudioNode; glide?: number; cut?: number }): void;
  noise(name: string, rate: number, o: { gain: number; wet?: number; at?: number; dark?: number; bus?: AudioNode }): void;
}
/** A held sound. Hiss: centre in Hz, loudness, and how fast it flutters. */
interface Held { chord: [number, number, number]; gain: number; cut: number; hiss?: [number, number, number]; bend?: number }
interface Thing {
  id: string;
  x: number;
  y: number;
  z: number;
  days: Day[];
  /** Heard within this many metres. */
  reach: number;
  /** Full loudness within this many. */
  near: number;
  /** For something that moves east and west with you. */
  east?(x: number): number;
  when?(f: SoundFrame): boolean;
  hold?(f: SoundFrame, t: number): Held;
  /** Called every frame while in reach, for sounds that come and go. */
  live?(f: SoundFrame, t: number, d: number): void;
}
interface Pad { out: GainNode; pan: PannerNode; osc: OscillatorNode[]; filter: BiquadFilterNode; hf: BiquadFilterNode; hg: GainNode; flut: OscillatorNode; id: string }

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Where a statue of you stands tomorrow, more or less. */
const STOOD: Record<string, [number, number]> = {
  midnight: [14, -366], voice: [196, -144], sleeper: [552, -74], orchard: [756, 126], stair: [976, 236], dial: [1176, -54],
  vase: [1336, -144], parts: [1496, 186], well: [1676, 46], spire: [1806, -144], crowd: [2014, 126], theatre: [2174, -114],
};
export const DOORS = [{ x: 315, z: 222, other: 15 }, { x: 1515, z: 22, other: 3 }];
const FOLD = { x: 1010, z: -394 };
/** The nth note of the hour's scale, counting up from its lowest C or so. */
export const degree = (h: { tonic: number; scale: number[] }, n: number, low = 36) => low + (h.tonic % 12) + h.scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);

export class Things {
  private list: Thing[];
  private pads: Pad[] = [];
  private next = new Map<string, number>();
  private count = new Map<string, number>();
  private cx = NaN;
  private strode = 0;
  private met = new Set<string>();
  private lean = 0;
  private rolling = 0;
  private side = 0;

  constructor(private h: Host) {
    const { h: host } = this;
    /** True once every `gap` seconds or so. */
    const due = (id: string, t: number, gap: number, loose = 0.4) => {
      const at = this.next.get(id) ?? t + gap * 0.25;
      if (!this.next.has(id) || at < t - 20) this.next.set(id, at < t - 20 ? t + gap * 0.25 : at);
      if (t < at) return -1;
      this.next.set(id, t + gap * (1 - loose / 2 + loose * Math.random()));
      const n = this.count.get(id) ?? 0;
      this.count.set(id, n + 1);
      return n;
    };
    const has = (flag: string) => (f: SoundFrame) => !!f.flags?.includes(flag);
    const not = (flag: string) => (f: SoundFrame) => !!f.flags && !f.flags.includes(flag);
    this.list = [
      // Each door lets out the other half of the day: insects, and its chord.
      ...DOORS.map((d, i): Thing => ({
        id: `door${i}`, x: d.x, y: 26, z: d.z, days: [1, 2], reach: 120, near: 26,
        hold: (_, t) => {
          const b = HOURS[d.other].bed;
          return i
            ? { chord: [b[1], b[2], b[3]], gain: 0.034, cut: 700, hiss: [4300, 0.13 * (0.25 + 0.75 * smooth(-0.1, 0.35, Math.sin(t * 1.7) + 0.4 * Math.sin(t * 0.43))), 17] }
            : { chord: [b[1], b[2], b[3]], gain: 0.034, cut: 1500, hiss: [5600, 0.17 * (0.4 + 0.6 * smooth(-0.6, 0.9, Math.sin(t * 0.37))), 31] };
        },
      })),
      // It groans when you make it lean, and only then.
      {
        id: 'balance', x: 985, y: 62, z: -84, days: [0, 1], reach: 190, near: 46,
        hold: (f) => {
          this.lean += (clamp((Math.abs(f.dHour) / Math.max(f.dt, 1e-3)) / 0.07, 0, 1.6) - this.lean) * Math.min(1, f.dt * 3);
          const tilt = Math.sin((f.hour - 9.85) * 1.7), b = hourAt(985).bed[0];
          return { chord: [b, b + 7, b + 12], gain: 0.006 + 0.066 * this.lean, cut: 170 + 330 * this.lean, hiss: [150, 0.24 * this.lean, 5 + 4 * this.lean], bend: tilt * 2.4 };
        },
        live: (f, t, d) => {
          const s = Math.sign(Math.cos((f.hour - 9.85) * 1.7));
          if (this.side && s !== this.side) host.noise('creak', 0.34, { gain: 0.55 * (1 - d / 220), at: t, bus: host.at(985, 50, -84, 90) });
          this.side = s;
        },
      },
      // A moon hung on a rope: it sings very quietly, and the rope complains.
      {
        id: 'moon', x: 128, y: 20, z: -262, days: [1, 2], reach: 95, near: 24,
        hold: (f, t) => ({ chord: [57, 64, f.day === 2 ? 69.12 : 69], gain: 0.035 * (0.75 + 0.25 * Math.sin(t * 0.5)), cut: 1100 }),
        live: (_, t) => {
          if (due('moon', t, 5) >= 0) host.note('glass', [81, 88, 86, 93, 81, 76][(this.count.get('moon') ?? 0) % 6], { gain: 0.11, wet: 0.9, bus: host.at(128, 30, -262, 26) });
          if (due('rope', t, 14) >= 0) host.noise('creak', 0.62, { gain: 0.14, wet: 0.4, bus: host.at(128, 44, -262, 24) });
        },
      },
      // A clock, and a small wireless that knows the tune of everything you have found, and nothing else.
      {
        id: 'room', x: 2316, y: 2, z: -62, days: [1, 2], reach: 46, near: 5,
        live: (f, t) => {
          const n = due('clock', t, 1, 0);
          if (n >= 0) host.noise('tick', n % 2 ? 0.86 : 1, { gain: 0.2, bus: host.at(2312.6, f.y + 2.6, -65.6, 5, 1) });
          const k = f.found.length ? due('wireless', t, 5.2, 0.1) : -1;
          if (k < 0) return;
          const id = f.found[k % f.found.length], p = PARTS[id], h = hourAt((momentById.get(id)?.hour ?? 0) * 100), bus = host.at(2319.6, f.y + 1.2, -64.6, 6);
          p.flourish.split(' ').slice(0, 9).forEach((tok, i) => pitch(tok, h).forEach((m) => host.note('box', m > 84 ? m - 12 : m, { gain: 0.3, wet: 0.12, dark: 2400, at: t + 0.1 + i * Math.max(0.16, Math.min(0.42, p.pace * 1.3)), bus })));
        },
      },
      // A ball twelve metres across, rolling along beside you in its groove.
      {
        id: 'follower', x: 1625, y: 8, z: 310, days: [0, 1], reach: 80, near: 14, east: (x) => clamp(x, 1451, 1799),
        hold: (f) => {
          const roll = f.x > 1451 && f.x < 1799 ? clamp(Math.abs(f.dHour) / Math.max(f.dt, 1e-3) / 0.07, 0, 1.8) : 0, b = hourAt(f.hour * 100).bed[0];
          this.rolling += (roll - this.rolling) * Math.min(1, f.dt * 4);
          return { chord: [b, b + 12, b + 19], gain: 0.002 + 0.012 * this.rolling, cut: 260, hiss: [170 + 50 * this.rolling, 0.2 * this.rolling, 1.4 + 2.6 * this.rolling] };
        },
      },
      // Paper as big as a hill.
      {
        id: 'fold', x: FOLD.x, y: 50, z: FOLD.z, days: [1, 2], reach: 170, near: 60,
        hold: (_, t) => ({ chord: [38, 45, 50], gain: 0.012, cut: 200, hiss: [240 + 160 * Math.sin(t * 0.23), 0.13 * (0.6 + 0.4 * Math.sin(t * 0.31)), 0.7] }),
        live: (_, t) => {
          if (due('paper', t, 9) >= 0) host.noise('cloth', 0.24, { gain: 0.32, wet: 0.7, dark: 1800, bus: host.at(FOLD.x + (Math.random() - 0.5) * 90, 70, FOLD.z, 60) });
        },
      },
      // Somebody small, a long way up, still going.
      {
        id: 'ladder', x: 1905, y: 10, z: 372, days: [1], reach: 84, near: 22,
        live: (_, t) => {
          if (due('ladder', t, 7, 0.2) < 0) return;
          const h = hourAt(1905);
          for (let i = 0; i < 13; i++) host.note(i % 4 ? 'kalimba' : 'glass', degree(h, 10 + i), { gain: 0.3 * 0.86 ** i, wet: 0.3 + i * 0.05, at: t + i * 0.2, bus: i % 4 ? host.at(1905, 14 + i * 7, 380 + i * 13, 26 + i * 10, 5) : host.at(1905, 14 + i * 7, 380 + i * 13, 26 + i * 10) });
        },
      },
      // What yesterday started. The ship brought some of the sea with it.
      {
        id: 'ship', x: 1330, y: 4, z: 310, days: [1, 2], reach: 80, near: 16, when: has('boat'),
        hold: (_, t) => ({ chord: [45, 52, 57], gain: 0.01, cut: 300, hiss: [460 + 240 * Math.sin(t * 0.62), 0.16 * (0.5 + 0.5 * Math.sin(t * 0.62 - 0.6)), 0.5] }),
        live: (_, t) => {
          if (due('hull', t, 7) >= 0) host.noise('creak', 0.7, { gain: 0.17, wet: 0.4, bus: host.at(1330, 6, 310, 18) });
          if (due('sail', t, 11) >= 0) host.noise('cloth', 0.8, { gain: 0.12, wet: 0.3, bus: host.at(1330, 20, 310, 18) });
        },
      },
      {
        id: 'light', x: 2060, y: 46, z: -340, days: [1, 2], reach: 620, near: 90, when: has('buoy'),
        live: (f, _, d) => {
          // One low note as the beam goes over you.
          const w = Math.sin(f.time * 0.24 - Math.atan2(f.x - 2060, f.z + 340)), was = this.sweep;
          this.sweep = w;
          if (was === 0 || Math.sign(was) === Math.sign(w) || Math.abs(w - was) > 0.2) return;
          const b = hourAt(f.hour * 100).bed[0], bus = host.at(2060, 46, -340, 110), g = 0.42 * (1 - smooth(260, 620, d));
          host.note('horn', b, { gain: g, wet: 0.7, bus });
          host.note('horn', b + 7, { gain: g * 0.4, wet: 0.7, bus });
        },
      },
      {
        id: 'egg', x: 650, y: 6, z: -320, days: [1, 2], reach: 130, near: 60, when: has('egg'),
        live: (_, t) => {
          // It has not gone far. It is very big, and very young.
          const n = due('egg', t, 12);
          if (n < 0) return;
          const d = 150 + (n % 3) * 40, bus = host.at(650 + Math.cos(0.55) * d, 30, -320 + Math.sin(0.55) * d, 130);
          for (let i = 0; i < 2 + (n % 2); i++) host.note('reed', 50, { gain: 0.34, wet: 0.9, dark: 1500, glide: 10, cut: 0.26, at: t + i * 0.52, bus });
          for (let i = 0; i < 3; i++) host.noise('step', 0.5, { gain: 0.34, wet: 0.7, at: t + 2 + i * 0.95, bus });
        },
      },
      // And before it was started: small sounds over a lot of water.
      { id: 'boat0', x: 1330, y: 14, z: 190, days: [0], reach: 90, near: 14, when: not('boat'), live: (_, t) => { if (due('boat0', t, 3.4) >= 0) host.noise('cloth', 2.1, { gain: 0.16, wet: 0.5, bus: host.at(1330, 14, 190, 16) }); } },
      { id: 'buoy0', x: 2060, y: 16, z: -280, days: [0], reach: 240, near: 40, live: (_, t) => { const n = due('buoy0', t, 3.1, 0.7); if (n >= 0) host.note('tube', n % 3 ? 69 : 74, { gain: 0.34, wet: 0.8, bus: host.at(2060, 16, -280, 46) }); } },
      { id: 'egg0', x: 650, y: 14, z: -320, days: [0], reach: 70, near: 10, when: not('egg'), live: (_, t) => { const n = due('egg0', t, 2.6, 0.8); if (n >= 0) for (let i = 0; i < 2 + (n % 3); i++) host.noise('tick', 1.9, { gain: 0.3, wet: 0.5, at: t + i * 0.13, bus: host.at(650, 14, -320, 12, 1) }); } },
      // Tomorrow, every one of you hums the note of what it found.
      ...MOMENTS.filter((m) => STOOD[m.id]).map((m): Thing => ({
        id: `you-${m.id}`, x: STOOD[m.id][0], y: 6, z: STOOD[m.id][1], days: [2], reach: 56, near: 12, when: (f) => f.found.includes(m.id),
        hold: (f, t) => {
          const b = hourAt(f.hour * 100).bed;
          return { chord: [b[1] + 12, b[2] + 12, b[3] + 12], gain: 0.045 * (0.8 + 0.2 * Math.sin(t * 0.9)), cut: 1300 };
        },
        live: (_, t, d) => {
          if (d > 48) this.met.delete(m.id);
          if (d > 24 || this.met.has(m.id)) return;
          this.met.add(m.id);
          const h = hourAt(m.hour * 100), p = PARTS[m.id], bus = host.at(STOOD[m.id][0], 8, STOOD[m.id][1], 20);
          p.flourish.split(' ').forEach((tok, i) => pitch(tok, h).forEach((n) => host.note('choir', n, { gain: 0.09, wet: 0.7, at: t + 0.2 + i * Math.max(0.24, p.pace), bus })));
        },
      })),
    ];
    this.build();
  }
  private sweep = 0;

  private build() {
    const { ctx, out, wet, air } = this.h;
    const wave = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.45, 0.3, 0.16, 0.1, 0.06]));
    for (let i = 0; i < 2; i++) {
      const g = ctx.createGain(), pan = ctx.createPanner(), filter = ctx.createBiquadFilter(), hf = ctx.createBiquadFilter(), hg = ctx.createGain(), am = ctx.createGain(), flut = ctx.createOscillator(), depth = ctx.createGain(), src = ctx.createBufferSource(), send = ctx.createGain();
      g.gain.value = hg.gain.value = 0;
      pan.panningModel = 'equalpower';
      pan.distanceModel = 'inverse';
      pan.rolloffFactor = 1;
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      hf.type = 'bandpass';
      hf.Q.value = 1.4;
      am.gain.value = 0.6;
      depth.gain.value = 0.4;
      flut.connect(depth).connect(am.gain);
      flut.start();
      src.buffer = air;
      src.loop = true;
      src.connect(hf).connect(am).connect(hg).connect(g);
      src.start(0, i * 2.3);
      const osc = [0, 1, 2].map((k) => {
        const o = ctx.createOscillator();
        o.setPeriodicWave(wave);
        o.detune.value = [-3, 4, 1][k];
        o.connect(filter);
        o.start();
        return o;
      });
      filter.connect(g).connect(pan).connect(out);
      send.gain.value = 0.4;
      pan.connect(send).connect(wet);
      this.pads.push({ out: g, pan, osc, filter, hf, hg, flut, id: '' });
    }
  }

  /** How near a door you are, 0–1, and the hour behind it. */
  door(f: SoundFrame): { k: number; other: number } {
    if (f.day === 1 || f.day === 2) for (const d of DOORS) {
      const r = Math.hypot(f.x - d.x, f.z - d.z);
      if (r < 48) return { k: 1 - smooth(18, 48, r), other: d.other };
    }
    return { k: 0, other: 0 };
  }
  /** The Fold sends back whatever you do in front of it. */
  echo(f: SoundFrame): { wait: number; bus: AudioNode; gain: number } | null {
    if ((f.day !== 1 && f.day !== 2) || Math.abs(f.x - FOLD.x) > 90) return null;
    const d = f.z - FOLD.z;
    if (d < 0 || d > 150) return null;
    return { wait: 0.16 + d / 150, gain: 0.7 * (1 - smooth(70, 150, d)), bus: this.h.at(f.x, 40, FOLD.z, 60, 5) };
  }

  update(f: SoundFrame): void {
    const { h } = this, t = h.ctx.currentTime;
    const near = this.list.filter((q) => q.days.includes(f.day)).map((q) => ({ q, d: Math.hypot((q.east?.(f.x) ?? q.x) - f.x, q.z - f.z) })).filter(({ q, d }) => d < q.reach && (!q.when || q.when(f)));
    for (const { q, d } of near) q.live?.(f, t, d);
    const held = near.filter(({ q }) => q.hold).sort((a, b) => a.d / a.q.reach - b.d / b.q.reach).slice(0, this.pads.length), used = new Set<Pad>();
    for (const { q, d } of held) {
      const p = this.pads.find((o) => o.id === q.id) ?? this.pads.find((o) => !o.id);
      if (!p) continue;
      used.add(p);
      const s = q.hold!(f, t), fresh = p.id !== q.id;
      p.id = q.id;
      p.pan.refDistance = q.near;
      s.chord.forEach((m, i) => h.to(p.osc[i].frequency, hz(m + (s.bend ?? 0)), fresh ? 0.01 : 0.25, 0.0003));
      h.to(p.filter.frequency, s.cut, 0.3, 0.01);
      h.to(p.hf.frequency, s.hiss?.[0] ?? 400, 0.3, 0.01);
      // The pad's own level carries both, so the hiss is written as a share of it.
      h.to(p.hg.gain, s.hiss ? s.hiss[1] / Math.max(0.004, s.gain) : 0, 0.2, 0.01);
      h.to(p.flut.frequency, s.hiss?.[2] ?? 1, 0.2);
      h.place(p.pan, q.east?.(f.x) ?? q.x, q.y, q.z);
      h.to(p.out.gain, s.gain * (1 - smooth(q.reach * 0.55, q.reach, d)), 0.35);
    }
    for (const p of this.pads) if (p.id && !used.has(p)) {
      h.to(p.out.gain, 0, 0.25);
      if (!this.quiet.has(p)) this.quiet.set(p, t);
      if (t - (this.quiet.get(p) ?? t) > 1.4) p.id = '';
    } else this.quiet.delete(p);
    this.someone(f, t);
  }
  private quiet = new Map<Pad, number>();

  /** The other figure, past the edge of today. Each step takes as long to reach you as it should, so its last one lands after yours. */
  private someone(f: SoundFrame, t: number) {
    const n = f.found.length;
    if (f.day !== 1 || !n) {
      this.cx = NaN;
      return;
    }
    if (Number.isNaN(this.cx) || Math.abs(f.x - this.cx) > 200) this.cx = f.x;
    const go = (f.x - this.cx) * (1 - Math.exp(-f.dt * 0.8));
    this.cx += go;
    this.strode += Math.abs(go);
    if (this.strode < 35) return;
    this.strode = 0;
    const z = 960 - 430 * Math.sqrt(n / MOMENTS.length), d = Math.hypot(z - f.z, 1), k = n / MOMENTS.length, wait = d / 343;
    const bus = this.h.at(this.cx, 0, z, d, wait + 5);
    this.h.noise('thud', 0.42, { gain: lerp(0.1, 0.42, k), wet: 0.5, dark: lerp(170, 420, k), at: t + wait, bus });
    this.h.noise('step', 0.36, { gain: lerp(0.07, 0.34, k), wet: 0.8, dark: lerp(260, 600, k), at: t + wait + 0.05, bus });
  }
}
