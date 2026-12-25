/** What the interface and the sound are allowed to know and do. app.ts at the top level implements it. */
import type { FloorId, Item, Prop } from './types';
import type { CamRig } from '../look/camera';
import type { Stage } from '../look/stage';
import type { Profile } from '../sim/profile';
import type { Sim } from '../sim/game';

/** hub is the landing; tally is the end-of-floor pick; dead is out of fuses. */
export type Mode = 'title' | 'hub' | 'floor' | 'tally' | 'dead';

export interface App {
  readonly sim: Sim;
  readonly stage: Stage;
  readonly cam: CamRig;
  readonly profile: Profile;
  readonly mode: Mode;
  /** True while a panel or the pause screen is up. Time stands still on a floor, not on the landing. */
  paused: boolean;
  /** 0–4, may be fractional: how hard the music should go. */
  readonly intensity: number;
  /** After a floor: choose one. */
  readonly offers: readonly Item[];
  /** The stall on the landing. */
  readonly stock: readonly { item: Item; price: number }[];
  /** Milliseconds the last frame took, for the settings panel. */
  readonly ms: number;
  /** Leave the title screen. The first time goes straight to floor 1. */
  start(): void;
  /** Ride the lift. Fades out, builds, fades in. */
  go(floor: FloorId): Promise<void>;
  take(offer: number): void;
  buy(index: number): boolean;
  /** Pay to raise an item to the volts of the highest floor you've finished. */
  rewire(item: Item): boolean;
  rewireCost(item: Item): number;
  /** Highest floor you can ride to this turn, 1–3; 4 means you may go over the top. */
  readonly reach: number;
  /** Ride past the last floor: next turn, tougher staff, better kit. */
  overTheTop(): void;
  wipe(): void;
  /** Reduced motion right now, live. */
  readonly calm: boolean;
  onUse?(p: Prop): void;
}
