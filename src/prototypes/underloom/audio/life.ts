/**
 * When the small things of a place speak up. They are the first to know: a hunter within thirty metres thins them out, the ringing before the Beat empties
 * the place altogether, and after it, for the better part of a minute, there is lint settling and then one thing that asks if it is over.
 */
import type { Now } from './score.ts';

/** Seconds between them, on average, and how much there is besides: three sounds each, by their number in bank/life.ts. */
const places: Record<string, { every: number; many: number; far: number }> = {
  selvage: { every: 4.5, many: 4, far: 26 },
  thrums: { every: 5, many: 3, far: 24 },
  drifts: { every: 11, many: 3, far: 34 },
  creel: { every: 4, many: 3, far: 26 },
  dye: { every: 5, many: 3, far: 24 },
  moth: { every: 3.2, many: 3, far: 18 },
  harness: { every: 9, many: 3, far: 36 },
  treadles: { every: 8, many: 3, far: 32 },
  cards: { every: 5, many: 3, far: 20 },
  crown: { every: 6, many: 3, far: 40 },
  roll: { every: 13, many: 3, far: 18 },
  reed: { every: 10, many: 3, far: 24 },
};
/** What has to have happened for the wrens to come. */
const ALIVE: Record<string, string> = { selvage: '#arrived', thrums: '#caught', drifts: '#carder', creel: '#row', dye: '#dyer', moth: '#tinea', harness: '#provost', treadles: '#treadler', cards: '#reader', crown: '#kite', roll: '#truth' };

export interface Quiet {
  phase: 'calm' | 'toll' | 'beat' | 'hush';
  /** Metres to the nearest thing that hunts; Infinity. */
  hunter: number;
  open: boolean;
  /** Head under water, or a boss, or somebody talking. */
  shut: boolean;
}
export class Life {
  private next = 3;
  private since = 99;
  private last = '';
  private rand: () => number;
  constructor(rand: () => number = Math.random) {
    this.rand = rand;
  }
  /** Called as often as you like; says what to play and from how far off, or nothing. */
  step(dt: number, region: string, q: Quiet, now: Pick<Now, 'has' | 'tension'>): { name: string; far: number; gain: number } | null {
    this.since = q.phase === 'toll' || q.phase === 'beat' ? 0 : this.since + dt;
    if ((this.next -= dt) > 0) return null;
    const p = places[region];
    if (!p) return (this.next = 5), null;
    const r = this.rand;
    this.next = p.every * (0.35 + 1.3 * r()) * (q.open ? 0.85 : 1);
    if (q.shut || q.phase === 'toll' || q.phase === 'beat') return null;
    const far = 8 + r() * (p.far - 8);
    if (this.since < 45) {
      this.next *= 1.6;
      // Dust, dust, and then somebody.
      const name = this.since > 14 && r() < 0.4 ? 'life.first' : 'life.dust';
      return { name, far: Math.min(far, 14), gain: 0.9 };
    }
    // The nearer it is the fewer, and the ones that are left are further away.
    const hush = Math.max(now.tension > 0.2 ? 0.92 : 0, q.hunter < 30 ? 0.85 * (1 - q.hunter / 34) + 0.1 : 0);
    if (r() < hush) return null;
    const alive = ALIVE[region] && now.has(ALIVE[region]) && r() < 0.35;
    let name = alive ? 'life.wren' : `life.${region}.${Math.floor(r() * p.many)}`;
    if (name === this.last) name = `life.${region}.${Math.floor(r() * p.many)}`;
    this.last = name;
    return { name, far: hush ? Math.max(far, 18) : far, gain: 0.7 + 0.5 * r() };
  }
}
