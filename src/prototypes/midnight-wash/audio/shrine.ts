/** The shrine: a bell on a rope, steel and a big drum while you wait, somebody else's engine behind the door, and the tune only once it's yours. Every beat is asked for on the frame it's seen. */
import type { ShrineBeat } from '../world/shrine/visit';
import type { Mix } from './mix';
import type { InstrumentId } from './synth';

/** The home note of the tune that's on in the garage, so the fanfare belongs to it. */
const HOME = 62;
const LINE: [note: number, at: number][] = [[7, 0.05], [4, 0.19], [2, 0.33], [4, 0.41], [7, 0.49], [12, 0.63]], CHORD = [0, 4, 7, 12];

export class ShrineSound {
  /** All the waiting goes through here, so it can stop dead. */
  private wait: GainNode | null = null;
  constructor(private mix: Mix) {}
  private need(): void {
    const one: InstrumentId[] = ['boom', 'crash', 'riser', 'clappers', 'blow'], list: [InstrumentId, number][] = [...one.map((i): [InstrumentId, number] => [i, 0]), ...([['peg', 4], ['taiko', 2], ['creak', 2], ['shutter', 2], ['stamp', 3]] as const).flatMap(([i, n]) => Array.from({ length: n }, (_, k): [InstrumentId, number] => [i, k]))];
    for (const [n] of LINE) list.push(['bell', HOME + 12 + n], ['ep', HOME + n]); for (const n of CHORD) list.push(['strings', HOME + n], ['brass', HOME - 12 + n], ['bell', HOME + 24 + n]); void this.mix.bank.need(list);
  }
  private still(): void { const w = this.wait; if (!w) return; this.wait = null; const t = this.mix.ctx.currentTime; w.gain.setTargetAtTime(0, t, 0.012); setTimeout(() => w.disconnect(), 400); }

  beat(what: ShrineBeat, n: number): void {
    const M = this.mix, t = M.ctx.currentTime, out = (this.wait ??= (() => { const g = M.ctx.createGain(); g.connect(M.paper); return g; })());
    switch (what) {
      case 'in': this.need(); break;
      case 'pay': M.shot('blow', { gain: 0.2, rate: 1.3, out }); M.dim(0.5, 0.3); M.open(1400, 0, 0.6); break;
      // Small things landing in a wooden box, each a little higher.
      case 'coin': M.shot('peg', { take: Math.round(n * 9), gain: 0.34, rate: 0.72 + 0.5 * n, pan: 0.35, out }); break;
      // The bell's shaken by its rope: one clang and the rattle after it.
      case 'bell': M.shot('creak', { gain: 0.3, rate: 1.3, pan: 0.35, out }); for (let i = 0; i < 5; i++) { M.shot('bell', { note: HOME + 24 + [0, 7, 2, 7, 0][i]!, gain: 0.3 * 0.72 ** i, at: t + i * 0.115, pan: 0.35, out }); M.shot('peg', { take: i, gain: 0.2 * 0.7 ** i, rate: 1.7, at: t + i * 0.115, pan: 0.35, out }); } break;
      case 'hush': M.dim(0.06, 0.25); M.open(420, 0, 0.3); M.shot('blow', { gain: 0.26, rate: 0.7, out }); break;
      case 'crack': M.shot('shutter', { take: 0, gain: 0.4, rate: 1.15, out }); M.shot('taiko', { take: 0, gain: 0.6, out }); M.shot('riser', { gain: 0.26, rate: 1, out }); break;
      case 'heart': M.shot('taiko', { take: n > 0.7 ? 0 : 1, gain: 0.4 + 0.45 * n, rate: 1 + 0.1 * n, out }); M.shot('creak', { gain: 0.3 + 0.3 * n, rate: 1.1 + 0.6 * n, out }); M.shot('peg', { take: 2, gain: 0.3, rate: 0.5, out }); break;
      case 'up': M.shot('shutter', { take: 1, gain: 0.55, out }); M.shot('taiko', { take: 0, gain: 0.8, out }); M.shot('boom', { gain: 0.34, out }); M.shot('blow', { gain: 0.4, out }); break;
      case 'flare': M.shot('clappers', { gain: 0.5, out }); break;
      case 'burst': {
        this.still(); const o = M.paper; M.open(16000, 0, 0.3); M.dim(0.12, 0.05, 2.6);
        M.shot('taiko', { take: 0, gain: 0.95, out: o }); M.shot('boom', { gain: 0.5, out: o }); M.shot('crash', { gain: 0.3, out: o });
        for (const [k, at] of LINE) { M.shot('bell', { note: HOME + 12 + k, gain: 0.24, at: t + at, pan: 0.12, out: o }); M.shot('ep', { note: HOME + k, gain: 0.26, at: t + at, out: o }); }
        for (const [i, k] of CHORD.entries()) { M.shot('strings', { note: HOME + k, gain: 0.1, at: t + 0.6, fade: 1.5, pan: (i - 1.5) * 0.3, out: o }); M.shot('brass', { note: HOME - 12 + k, gain: 0.16, at: t + 0.63, pan: (1.5 - i) * 0.2, out: o }); M.shot('bell', { note: HOME + 24 + k, gain: 0.07, at: t + 0.78 + i * 0.07, pan: (i - 1.5) * 0.4, out: o }); }
        M.shot('taiko', { take: 0, gain: 0.55, at: t + 0.63, out: o }); break;
      }
      case 'name': M.shot('stamp', { gain: 0.7, rate: 0.9, out: M.paper }); M.shot('taiko', { take: 1, gain: 0.4, out: M.paper }); break;
      case 'line': M.shot('stamp', { gain: 0.34, rate: 1.25, out: M.paper }); break;
      case 'engine': case 'held': case 'late': case 'go': case 'stop': case 'done': break; // its own engine, which the view has (Sound.lot)
      case 'off': this.still(); M.dim(1, 0.4); M.open(16000, 0, 0.4); break;
    }
  }
}
