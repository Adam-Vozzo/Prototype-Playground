import * as THREE from 'three';
import type { CarId, CarState, Rgb, TrafficCar, TrafficKind } from '../core/types';
import type { CatSpot } from './cat';
import { Hero } from './hero';
import { artHere, fetchArt } from './liveries';
import { info, load, need } from './load';
import { styleOf } from './looks';
import { lampsOf, Traffic } from './traffic';

/** How somebody's car looks. Only `id` is needed; anything unknown falls back to something sensible. */
export interface CarLook { id: CarId; paint?: Rgb; /** Decal set, e.g. a rival's crew. */ crew?: string; /** Lower half of a two-tone. */ paint2?: Rgb; /** Graphics over the paint (cars/liveries.ts). */ livery?: string;
  /** Whose it is, when it's a rival's: gives it their own body, colours and trimmings (cars/looks.ts). `id` is used if they have none. */ who?: string;
  /** Things bolted on that show. */ parts?: readonly string[]; rims?: Rgb; /** Who's at the wheel (PEOPLE in cars/looks.ts), or null for nobody. Theirs, or you. */ driver?: string | null; /** Trim stripes and small painted parts. */ stripe?: Rgb }
/** Part ids that change how a car looks; any others are ignored. wing: a tall one on posts. dice: on the mirror. pods: rally lamps on the nose. snorkel: up the pillar. cage: a hoop behind the seats. telescope: on the back seat (hachi only). gloves, scarf: on the driver. soba / fish / moon: whose van it is (hako only). */
export type Extra = 'wing' | 'dice' | 'pods' | 'snorkel' | 'cage' | 'telescope' | 'gloves' | 'scarf' | 'soba' | 'fish' | 'moon';

/** A car you can put on the road. Its origin is on the tarmac between the axles, nose towards -Z. */
export interface CarModel {
  readonly root: THREE.Object3D;
  /** Pose and light it from the sim. `at` = [s, d] for the street lamps. */
  update(c: CarState, dt: number): void;
  /** Current to its lamps, 1 = all there is, 0 = dead. The effects turn it down when the car is wrecked. */
  power?: number;
  /** Yours only: where the cat is, or null when it's somewhere else. */
  cat?: CatSpot | null;
  /** 0–1: how far the cat is through its jump from the ground to the bonnet. */
  hop?: number;
  /** Indicators: -1 left, 1 right, 2 both. They flash by themselves. */
  blink?: number;
  /** There's a parcel beside the cat, so it moves over. */
  scoot?: boolean;
  /** What leans and bounces on the springs, for things carried in it; where they'd stand behind the back window, [x, y, z, size]; how high the roof is. */
  readonly inside?: THREE.Object3D; readonly shelf?: readonly number[]; readonly tall: number;
  /** The middle of a tail lamp's glass, 0 left and 1 right, in the world, where it's drawn this frame: leaning, squatting, knocked in. Answers how much life is left in it, 0–1. */
  lamp(side: 0 | 1, out: THREE.Vector3): number;
  /** The same for any point of its body, e.g. one of `points`. */
  spot(p: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
  /** Something lands in the back of it. */
  thump?(power: number): void;
  /** Points in the car's own space: tail lamps, headlamps, exhaust, tyre contact patches. For glows, smoke and skids. */
  readonly points: { tail: THREE.Vector3[]; head: THREE.Vector3[]; exhaust: THREE.Vector3[]; tyres: THREE.Vector3[] };
  /** Its graphics, if it wears any: `slowly` while nobody can see it, and whether all of them are on the graphics card. */
  readonly art?: { slowly: boolean; readonly sent: boolean } | null;
  dispose(): void;
}
/** Everything on the road that isn't you or a rival. */
export interface TrafficModels { readonly root: THREE.Object3D; /** `eye`: where you are. Only cars near it are drawn again for the wet road's mirror. */
  update(list: TrafficCar[], dt: number, eye?: THREE.Vector3): void; dispose(): void;
  /** Reduced motion: sirens glow instead of turning. */ calm: boolean;
  /** The same as trafficLamps(). */
  lamps(kind: TrafficKind, tint: number): { head: readonly number[]; tail: readonly number[] };
  /** Make every kind of car now, unseen, so none is put together the moment it turns up. */
  stock(): void }

/** Loads whatever the models need. Awaited once before the title shows. `on` hears how much has come, 0 to 1. */
export const loadCars = (on?: (share: number) => void): Promise<void> => load(on);
/** A car out of the shrine comes in a file of its own: wait for this before makeCar(), or you get Hachi's shape. Its graphics come with it, if it wears any; without them it's in its plain colour. Never fails; false if the car couldn't be had. */
export const fetchCar = (look: Pick<CarLook, 'id' | 'who' | 'livery'>): Promise<boolean> => Promise.all([need(styleOf(look.who, look.id).body).then(() => true, () => false), Promise.race([fetchArt(look.id, look.livery), new Promise((r) => { setTimeout(r, 6000); })])]).then(([car]) => car);
/** It's all here already. */
export const carHere = (look: Pick<CarLook, 'id' | 'who' | 'livery'>): boolean => !!info(styleOf(look.who, look.id).body) && artHere(look.id, look.livery);
export const makeCar = (look: CarLook): CarModel => new Hero(look);
/** Where a traffic car's lamps are: [x, y, z] of the right-hand one from the middle of the car on the road, nose towards -z, on the face of the lens; the left one is at -x. For whoever draws their glow: each kind, and each body within a kind, has them somewhere else. Allocates nothing. */
export const trafficLamps = (kind: TrafficKind, tint: number): { head: readonly number[]; tail: readonly number[] } => lampsOf(kind, tint);
export const makeTraffic = (): TrafficModels => new Traffic();
