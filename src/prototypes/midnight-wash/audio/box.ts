/** The mystery box: wood, rope, steel and a big drum while you wait, and bells only once it's yours. Every beat is asked for on the frame it's seen. */
import type { Mix } from './mix';
import type { InstrumentId } from './synth';

export type BoxBeat = 'near' | 'down' | 'pay' | 'coin' | 'hang' | 'tight' | 'start' | 'tick' | 'heart' | 'stall' | 'land' | 'snap' | 'burst' | 'name' | 'line' | 'off';
/** The home note of the tune that's on in the garage, so the fanfare belongs to it. */
const HOME = 62;
const LINE: [note: number, at: number][] = [[7, 0.05], [4, 0.19], [2, 0.33], [4, 0.41], [7, 0.49], [12, 0.63]], CHORD = [0, 4, 7, 12];

export class BoxSound {
  /** All the waiting goes through here, so it can stop dead. */
  private wait: GainNode | null = null;
  constructor(private mix: Mix) {}
  private need(): void {
    const one: InstrumentId[] = ['boom', 'crash', 'riser', 'clappers', 'blow'], list: [InstrumentId, number][] = [...one.map((i): [InstrumentId, number] => [i, 0]), ...([['peg', 4], ['taiko', 2], ['creak', 2], ['shutter', 2], ['stamp', 3]] as const).flatMap(([i, n]) => Array.from({ length: n }, (_, k): [InstrumentId, number] => [i, k]))];
    for (const [n] of LINE) list.push(['bell', HOME + 12 + n], ['ep', HOME + n]); for (const n of CHORD) list.push(['strings', HOME + n], ['brass', HOME - 12 + n], ['bell', HOME + 24 + n]); void this.mix.bank.need(list);
  }
  private still(): void { const w = this.wait; if (!w) return; this.wait = null; const t = this.mix.ctx.currentTime; w.gain.setTargetAtTime(0, t, 0.012); setTimeout(() => w.disconnect(), 400); }

  beat(what: BoxBeat, n: number): void {
    const M = this.mix, t = M.ctx.currentTime, out = (this.wait ??= (() => { const g = M.ctx.createGain(); g.connect(M.paper); return g; })());
    switch (what) {
      case 'near': this.need(); break;
      case 'down': M.shot('shutter', { take: 0, gain: 0.34, out }); break;
      case 'pay': M.shot('cassette', { gain: 0.5, out }); M.shot('blow', { gain: 0.16, rate: 1.3, out }); M.dim(0.5, 0.3); M.open(900, 0, 0.5); break;
      case 'coin': M.shot('peg', { gain: 0.34, rate: 0.8 + 0.4 * n, out }); break;
      case 'hang': M.shot('peg', { gain: 0.5, rate: 0.7, out }); M.shot('creak', { gain: 0.4, out }); M.shot('taiko', { take: 1, gain: 0.45, out }); break;
      case 'tight': M.shot('creak', { gain: 0.6, rate: 1.5, out }); M.shot('taiko', { take: 0, gain: 0.55, out }); M.dim(0.22, 0.5); M.open(420, 0, 0.5); break;
      case 'start': M.shot('riser', { gain: 0.24, rate: n || 1, out }); break;
      // Louder and higher as it slows: each one might be the last.
      case 'tick': M.shot('peg', { gain: 0.2 + 0.5 * n, rate: 0.92 + 0.3 * n, pan: (Math.random() - 0.5) * 0.3, out }); break;
      case 'heart': M.shot('taiko', { take: 1, gain: 0.24 + 0.4 * n, rate: 1 + 0.12 * n, out }); break;
      case 'stall': M.shot('creak', { gain: 0.5, rate: 0.8, out }); M.dim(0.05, 0.15); break;
      case 'land': this.still(); M.dim(0, 0.03); M.shot('clappers', { gain: 0.62, out: M.paper }); M.shot('taiko', { take: 1, gain: 0.3, out: M.paper }); break;
      case 'snap': M.shot('creak', { gain: 0.5, rate: 2.2, out }); break;
      case 'burst': {
        this.still(); const o = M.paper; M.open(16000, 0, 0.3); M.dim(0.12, 0.05, 2.6);
        M.shot('taiko', { take: 0, gain: 0.95, out: o }); M.shot('boom', { gain: 0.5, out: o }); M.shot('shutter', { take: 1, gain: 0.34, out: o }); M.shot('crash', { gain: 0.3, out: o });
        for (const [k, at] of LINE) { M.shot('bell', { note: HOME + 12 + k, gain: 0.24, at: t + at, pan: 0.12, out: o }); M.shot('ep', { note: HOME + k, gain: 0.26, at: t + at, out: o }); }
        for (const [i, k] of CHORD.entries()) { M.shot('strings', { note: HOME + k, gain: 0.1, at: t + 0.6, fade: 1.5, pan: (i - 1.5) * 0.3, out: o }); M.shot('brass', { note: HOME - 12 + k, gain: 0.16, at: t + 0.63, pan: (1.5 - i) * 0.2, out: o }); M.shot('bell', { note: HOME + 24 + k, gain: 0.07, at: t + 0.78 + i * 0.07, pan: (i - 1.5) * 0.4, out: o }); }
        M.shot('taiko', { take: 0, gain: 0.55, at: t + 0.63, out: o }); break;
      }
      case 'name': M.shot('stamp', { gain: 0.7, rate: 0.9, out: M.paper }); M.shot('taiko', { take: 1, gain: 0.4, out: M.paper }); break;
      case 'line': M.shot('stamp', { gain: 0.34, rate: 1.25, out: M.paper }); break;
      case 'off': this.still(); M.dim(1, 0.4); M.open(16000, 0, 0.4); break;
    }
  }
}
