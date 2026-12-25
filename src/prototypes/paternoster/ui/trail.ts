/** Where you've been, how far up you are, and the one line that says what's next. */
import type { App } from '../core/app';
import type { Beat, Encounter, Land } from '../core/types';
import { FLOOR } from './words';

const PLAIN: Record<Beat['kind'], string> = {
  start: 'Way in', walk: 'Keep going', fight: 'Staff on duty', rest: 'Somewhere quiet', loot: 'Something to open', arena: 'A yard with gates', setpiece: 'Something large', secret: 'A side door', boss: 'The one in charge', exit: 'The lift',
};
/** The same places as somewhere to go. */
const GO: Record<Beat['kind'], string> = {
  start: 'Go on in', walk: 'Keep going', fight: 'Get past the staff', rest: 'Find somewhere quiet', loot: 'See what’s in the way', arena: 'Cross the yard', setpiece: 'Something large ahead', secret: 'Try the side door', boss: 'Find the one in charge', exit: 'Find the lift',
};
export const beatName = (b: Beat): string => b.label ?? PLAIN[b.kind];

export class Trail {
  land: Land | null = null;
  /** 1 where the Fitter has been close enough to see. Same index as land.grid. */
  seen = new Uint8Array(0);
  /** Main beats in order, and how many of them you've reached. */
  main: Beat[] = [];
  at = 0;
  /** The arena or horde that's on. */
  enc: Encounter | null = null;
  private t = 0;

  constructor(private app: App) {
    app.sim.bus.on('floor', (e) => this.enter(e.land));
    app.sim.bus.on('encounter', (e) => (this.enc = e.state === 'done' ? null : e.enc));
  }
  private enter(land: Land): void {
    this.land = land;
    this.seen = new Uint8Array(land.grid.walk.length);
    this.main = land.beats.filter((b) => b.main);
    this.at = 0;
    this.enc = null;
    this.t = 0;
  }
  update(dt: number): void {
    const { land } = this;
    if (!land || (this.t -= dt) > 0) return;
    this.t = 0.2;
    const h = this.app.sim.hero;
    const g = land.grid;
    const R = 8;
    const cx = Math.floor(h.x) - g.ox;
    const cz = Math.floor(h.z) - g.oz;
    for (let z = Math.max(0, cz - R); z <= Math.min(g.h - 1, cz + R); z++)
      for (let x = Math.max(0, cx - R); x <= Math.min(g.w - 1, cx + R); x++) {
        const i = z * g.w + x;
        if (this.seen[i] || !g.walk[i] || (x - cx) ** 2 + (z - cz) ** 2 > R * R) continue;
        if (land.sight(h.x, h.z, x + g.ox + 0.5, z + g.oz + 0.5)) this.seen[i] = 1;
      }
    // far enough into a stretch counts as there; you never go back down the strip
    for (let i = this.main.length - 1; i > this.at; i--) {
      const b = this.main[i];
      if (Math.hypot(b.x - h.x, b.z - h.z) < Math.max(3, b.r)) {
        this.at = i;
        break;
      }
    }
  }
  get bossDown(): boolean {
    return !!this.land?.encounters.some((e) => e.kind === 'boss' && e.state === 'done');
  }
  /** The next thing on the way up, and where it is. */
  goal(): { text: string; x: number; z: number } | null {
    const { land } = this;
    if (!land) return null;
    const lift = land.props.find((p) => p.kind === 'lift');
    if (land.floor === 0) return lift ? { text: 'Take the lift', x: lift.x, z: lift.z } : null;
    if (this.enc && this.enc.state === 'live' && this.enc.waves > 1) return null;
    if (this.bossDown) return lift ? { text: 'Ride the lift on', x: lift.x, z: lift.z } : { text: `${FLOOR[land.floor].name} is clear`, x: 0, z: 0 };
    const b = this.main[Math.min(this.at + 1, this.main.length - 1)];
    return b ? { text: b.label ? `Next: ${b.label}` : GO[b.kind], x: b.x, z: b.z } : null;
  }
}
