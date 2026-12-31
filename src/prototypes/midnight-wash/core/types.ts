/**
 * The contracts between the parts of Midnight Wash. Everyone imports from here; nobody but the lead changes it
 * without saying so in docs/midnight-wash/ROUNDS.md.
 *
 * Units: metres, seconds, radians, metres per second. World: three.js, Y up.
 * Road space: s = metres along a leg, d = metres to the RIGHT of its centre line, h = metres above the tarmac.
 * Heading 0 looks down -Z, and grows turning right. Curvature is positive for a right-hander.
 * It's Japan: people drive on the left. Lane 0 is the slow lane, on the left.
 */
import type { Leg } from './leg';

// ───────────────────────── places, weather, time ─────────────────────────

export type PlaceId = 'bayshore' | 'inner' | 'touge' | 'coast';
/** 0 dry, 1 pouring. The road stays wet for a while after the rain, so wetness is its own number. */
export interface Weather { rain: number; wet: number; fog: number }

/** What a stretch of road is for. Shown on the gantry before you choose it. */
export type LegKind = 'cruise' | 'duel' | 'courier' | 'patrol' | 'parking' | 'boss';

// ───────────────────────── the road ─────────────────────────

export interface RoadFrame {
  x: number; y: number; z: number;
  heading: number; curv: number; slope: number; bank: number;
  /** Half the width of tarmac between the barriers, either side of d = 0. */
  half: number;
}

export interface LegSpec {
  id: string;
  seed: number;
  place: PlaceId;
  kind: LegKind;
  length: number;
  lanes: number;
  /** true: one carriageway with oncoming traffic in the right-hand lane (touge, coast). */
  twoWay: boolean;
  /** Tunnels as [from, to] in s. */
  tunnels: [number, number][];
  /** 0–1: how sharp the corners are for this place. */
  twist: number;
  weather: Weather;
  /** Minutes after 21:00 when you drive onto it. The night ends at 480 (05:00). */
  clock: number;
  /** Rival waiting on this leg, for a duel or boss. */
  rival?: string;
  /** Reads on the gantry sign, e.g. ['湾岸線', 'BAYSHORE']. */
  sign: [string, string];
}

// ───────────────────────── driving ─────────────────────────

export interface DriveInput {
  /** -1 full left … 1 full right. */
  steer: number;
  throttle: number;
  brake: number;
  /** Handbrake: starts and holds a slide. */
  slide: boolean;
  /** Spend nerve. */
  boost: boolean;
  /** Pressed this step: flash the headlights. */
  flash: boolean;
  lookBack: boolean;
}

/** Numbers a car is made of, after its parts are fitted. All of them can be changed by a part. */
export interface CarStats {
  /** m/s flat out without boost. */
  top: number;
  /** m/s² from low speed. */
  accel: number;
  brake: number;
  /** Lateral grip in m/s². */
  grip: number;
  /** 0 planted … 1 loves going sideways. */
  loose: number;
  /** Extra push while boosting, m/s². */
  boost: number;
  /** How much nerve it holds (100 = standard). */
  nerveMax: number;
  /** Heat per second while boosting; the engine is in trouble past 100. */
  heatRate: number;
  cooling: number;
  /** Body: 100 = standard. */
  bodyMax: number;
  /** Multiplies damage from walls and traffic. */
  fragile: number;
  mass: number;
}

export interface Body {
  /** The leg it's on; s and d are measured along that. */
  leg: Leg;
  s: number; d: number;
  /** Heading relative to the road, + = nose to the right. */
  yaw: number;
  /** Velocity in road space, m/s: along s and along d. */
  vs: number; vd: number;
  yawRate: number;
  speed: number;
}

export interface CarState extends Body {
  stats: CarStats;
  /** Smoothed steering actually applied, -1…1, for front wheels and body lean. */
  steer: number;
  throttle: number;
  braking: boolean;
  boosting: boolean;
  /** 0 gripping … 1 fully sideways. */
  slide: number;
  gear: number;
  /** 0…1 through the rev range (idle to red line). */
  rev: number;
  nerve: number;
  heat: number;
  body: number;
  /** 0–1: how deep in someone's slipstream. */
  draft: number;
  /** Seconds left of high beams after a flash. */
  flash: number;
  /** Longitudinal and lateral acceleration, m/s², for body pitch and roll. */
  ax: number; ay: number;
}

export type TrafficKind = 'kei' | 'sedan' | 'van' | 'taxi' | 'truck' | 'bus' | 'police';
export interface TrafficCar extends Body {
  id: number;
  kind: TrafficKind;
  /** Colour index into the car painter's traffic palette. */
  tint: number;
  length: number; width: number;
  /** -1 for oncoming. */
  dir: 1 | -1;
  /** -1 left, 0 off, 1 right. */
  blinker: number;
  braking: boolean;
}

export interface RivalState extends CarState {
  id: string;
  /** Not raced yet; follow and flash to start. */
  waiting: boolean;
}

/** A spirit duel: whoever is behind bleeds spirit, faster the bigger the gap. */
export interface DuelState {
  on: boolean;
  /** 0–100 each. */
  you: number; them: number;
  /** Metres you are ahead (+) or behind (-). */
  gap: number;
  time: number;
}

// ───────────────────────── things that happen ─────────────────────────

/** Everything the sim tells sound, effects, HUD and the run. Power is 0–1 throughout. */
export type SimEvent =
  | { t: 'wall'; power: number; side: -1 | 1; s: number; d: number }
  | { t: 'bump'; power: number; id: number; s: number; d: number; side: -1 | 1 }
  | { t: 'near'; power: number; id: number; side: -1 | 1; chain: number }
  | { t: 'shift'; up: boolean; gear: number }
  | { t: 'boost'; on: boolean }
  | { t: 'slide'; on: boolean; time: number; score: number }
  | { t: 'overheat' }
  | { t: 'flash' }
  | { t: 'horn'; id: number; side: -1 | 1 }
  | { t: 'duel'; phase: 'start' | 'win' | 'lose'; rival: string }
  | { t: 'pass'; you: boolean }
  | { t: 'tunnel'; in: boolean }
  /** The gantry for the coming fork is readable. */
  | { t: 'fork'; options: LegSpec[] }
  /** Drove onto a new leg. */
  | { t: 'leg'; leg: LegSpec }
  | { t: 'wrecked' }
  | { t: 'police'; phase: 'spotted' | 'lost' | 'caught' };

// ───────────────────────── looks ─────────────────────────

/** One moment of the night as colours (linear RGB, 0–1+). Blended by clock, place and weather in paint/mood.ts. */
export interface Mood {
  zenith: Rgb; mid: Rgb; horizon: Rgb;
  /** Town glow low in the sky. */
  glow: Rgb;
  haze: Rgb;
  /** Haze per metre. */
  hazeDensity: number;
  /** Light from above and bounce from below on painted things. */
  ambientUp: Rgb; ambientDown: Rgb;
  /** Moon, or the sun once it's coming up. */
  key: Rgb; keyDir: [number, number, number];
  lamp: Rgb;
  cloudLit: Rgb; cloudShade: Rgb; cloudCover: number;
  stars: number;
  /** Share of windows still lit, 0–1. */
  windows: number;
  /** How strong lamps, headlights and neon read. Falls to ~0.2 at sunrise. */
  electric: number;
}
export type Rgb = [number, number, number];

export type CarId = string;
