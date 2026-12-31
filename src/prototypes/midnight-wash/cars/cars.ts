import * as THREE from 'three';
import type { CarId, CarState, Rgb, TrafficCar } from '../core/types';
import { Hero } from './hero';
import { load } from './load';
import { Traffic } from './traffic';

/** How somebody's car looks. Only `id` is needed; anything unknown falls back to something sensible. */
export interface CarLook { id: CarId; paint?: Rgb; /** Decal set, e.g. a rival's crew. */ crew?: string; /** Lower half of a two-tone. */ paint2?: Rgb;
  /** Whose it is, when it's a rival's: gives it their own body, colours and trimmings (cars/looks.ts). `id` is used if they have none. */ who?: string;
  /** Things bolted on that show. */ parts?: readonly string[]; rims?: Rgb; /** Who's at the wheel (PEOPLE in cars/looks.ts), or null for nobody. Theirs, or you. */ driver?: string | null; /** Trim stripes and small painted parts. */ stripe?: Rgb }
/** Part ids that change how a car looks; any others are ignored. wing: a tall one on posts. dice: on the mirror. pods: rally lamps on the nose. snorkel: up the pillar. cage: a hoop behind the seats. telescope: on the back seat (hachi only). gloves, scarf: on the driver. soba / fish / moon: whose van it is (hako only). */
export type Extra = 'wing' | 'dice' | 'pods' | 'snorkel' | 'cage' | 'telescope' | 'gloves' | 'scarf' | 'soba' | 'fish' | 'moon';

/** A car you can put on the road. Its origin is on the tarmac between the axles, nose towards -Z. */
export interface CarModel {
  readonly root: THREE.Object3D;
  /** Pose and light it from the sim. `at` = [s, d] for the street lamps. */
  update(c: CarState, dt: number): void;
  /** Points in the car's own space: tail lamps, headlamps, exhaust, tyre contact patches. For glows, smoke and skids. */
  readonly points: { tail: THREE.Vector3[]; head: THREE.Vector3[]; exhaust: THREE.Vector3[]; tyres: THREE.Vector3[] };
  dispose(): void;
}
/** Everything on the road that isn't you or a rival. */
export interface TrafficModels { readonly root: THREE.Object3D; /** `eye`: where you are. Only cars near it are drawn again for the wet road's mirror. */
  update(list: TrafficCar[], dt: number, eye?: THREE.Vector3): void; dispose(): void }

/** Loads whatever the models need. Awaited once before the title shows. */
export const loadCars = (): Promise<void> => load();
export const makeCar = (look: CarLook): CarModel => new Hero(look);
export const makeTraffic = (): TrafficModels => new Traffic();
