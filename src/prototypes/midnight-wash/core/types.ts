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
  /** What its tyres have under them: the weather now, as it eases across a join, not what the road is coming to. */
  sky: Weather;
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
  /** 0 relaxed … 1 tyres at the edge of what they have: squeal and light smoke, before any slide. */
  bite: number;
  /** Leaning on a barrier this very step: -1 left, 1 right, 0 no. Sparks and scraping for as long as it lasts. */
  scrape: -1 | 0 | 1;
  /** Metres the body sits above (+) or below (-) its rest height: joints, crests, dips. Move the body, not the wheels. */
  heave: number;
  /** Overheated: down on power and no boost until it has cooled off. */
  cooked: boolean;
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
  /** Seconds left of flashing its high beams at you (oncoming cars, when you're in their lane). */
  flash?: number;
  /** Police with lights and siren on. */
  siren?: boolean;
  /** Been hit: hazards on, pulling over. */
  hurt?: boolean;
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
  you: number; them: number; /** What `them` started at. */ full: number;
  /** Metres you are ahead (+) or behind (-). */
  gap: number;
  time: number;
  /** Bosses have several stages, 1-based. Ordinary duels are 1 of 1. */
  round: number; rounds: number;
}

/** Near misses in a row. `left` counts down (1 → 0) to the end of the chain. */
export interface ChainState { count: number; left: number }

/** Something fragile on the passenger seat. `on` only while driving a courier leg. */
export interface CargoState { on: boolean; health: number }

/** Police interest in you, on patrol legs. */
export interface LawState {
  on: boolean;
  /** Cars after you right now. */
  chasing: number;
  /** 0–100. Fills while one is on your bumper; caught at 100. */
  caught: number;
  /** Metres to the nearest one chasing (Infinity if none), + behind you. */
  gap: number;
  /** 0–1: how nearly you've shaken them off. */
  lost: number;
}

/**
 * What fitted parts do to driving, beyond CarStats. Read live by the sim as `sim.mods`; neutral() = no parts at all.
 * Names ending in a verb-ish noun are multipliers around 1; "…Add" and per-second numbers are around 0.
 */
export interface Mods {
  // Earning nerve (multipliers)
  nearNerve: number; draftNerve: number; slideNerve: number;
  // Earning nerve in new ways (nerve per second, or per event)
  wallNerve: number; rainNerve: number; tunnelNerve: number; oncomingNerve: number; behindNerve: number; aheadNerve: number; hotNerve: number;
  /** Always, per second. */ nerveDrip: number;
  /** Per shift up; per pass in a duel; per flash; per traffic bump. */ shiftNerve: number; passNerve: number; flashNerve: number; hitNerve: number;
  // Near misses
  /** Extra metres that still count. */ nearReach: number;
  /** × seconds before a chain ends, × what each link adds. */ chainTime: number; chainPower: number;
  /** m/s of speed, heat taken off, body healed, rival spirit taken, per near miss. */ nearKick: number; nearCool: number; nearHeal: number; nearSpirit: number;
  // Slides
  /** × the kick of speed on a clean exit. */ slideKick: number;
  /** Per second sliding: heat taken off, body healed, rival spirit taken. */ slideCool: number; slideHeal: number; slideSpirit: number;
  /** × grip while sideways, and × how little speed a slide costs (0.5 = half the loss). */ slideGrip: number; slideScrub: number;
  // Slipstream
  /** × length, × width, × how hard it pulls. */ draftReach: number; draftWide: number; draftPower: number;
  /** × heat gained there. Body healed per second. */ draftHeat: number; draftHeal: number;
  /** 0–1: share of spirit loss you're spared while tucked in. */ draftShield: number;
  // Boost
  boostPower: number; boostCost: number; boostHeat: number;
  /** Extra boost power (× added) in tunnels, in rain, when behind in a duel, above 80 heat, below 35 % body. */
  tunnelBoost: number; rainBoost: number; behindBoost: number; hotBoost: number; hurtBoost: number;
  /** Seconds of free boost right after a near miss / a clean slide exit / winning back the lead. */ nearFree: number; slideFree: number; passFree: number;
  /** 0–1 extra steering grip while boosting. */ boostGrip: number;
  // Engine
  /** Power added (×) at 100 heat, at 0 body, in rain, in tunnels, with full nerve. 0.2 = +20 %. */
  hotPower: number; hurtPower: number; rainPower: number; tunnelPower: number; nervePower: number;
  /** × cooling in the rain, in tunnels. */ rainCool: number; tunnelCool: number;
  /** Heat the engine takes before it's cooked (100), and × how long it sulks. */ heatLimit: number; cookedTime: number;
  // Tyres
  /** Share of the grip lost to a wet road that you keep, 0–1. Over 1 = better in the wet. */ rainGrip: number;
  /** Grip added (×) at 100 heat, in the slipstream, at top speed, while braking. */ hotGrip: number; draftGrip: number; fastGrip: number; brakeGrip: number;
  // Body
  wallDamage: number; hitDamage: number;
  /** × speed lost against walls. */ wallScrub: number;
  /** Body per second, always. */ mend: number;
  /** Hits shrugged off per leg. */ guard: number;
  /** m/s shoved into traffic you hit: 0 normal, 1 they fly and you barely slow. */ bully: number;
  // Duels
  /** × what they bleed when behind, × what you bleed. */ theirDrain: number; yourDrain: number;
  /** Spirit taken when you pass, and from flashing right on their bumper (once every 6 s). */ passSpirit: number; flashSpirit: number;
  /** × spirit lost when you hit something. */ hitSpirit: number;
  // The world
  /** × cars on the road. */ traffic: number;
  /** 0–1 added chance that a flash makes the car ahead move over. */ flashClears: number;
  /** × how easily police notice; × how fast you shake them. */ notice: number; shake: number;
  /** × jolts to cargo. */ jolt: number;
}

// ───────────────────────── things that happen ─────────────────────────

/** Everything the sim tells sound, effects, HUD and the run. Power is 0–1 throughout. */
export type SimEvent =
  | { t: 'wall'; power: number; side: -1 | 1; s: number; d: number }
  | { t: 'bump'; power: number; id: number; s: number; d: number; side: -1 | 1 }
  /** `squeeze`: between two at once, or a car and a barrier. `oncoming`: it was coming the other way. */
  | { t: 'near'; power: number; id: number; side: -1 | 1; chain: number; squeeze?: boolean; oncoming?: boolean }
  /** A shove of speed you earned. Kick the camera, hiss the turbo. */
  | { t: 'kick'; power: number; why: 'slide' | 'near' | 'pass' | 'boost' }
  /** Expansion joint under the wheels: a soft ba-dum. */
  | { t: 'joint'; power: number }
  | { t: 'shift'; up: boolean; gear: number }
  | { t: 'boost'; on: boolean }
  | { t: 'slide'; on: boolean; time: number; score: number }
  | { t: 'overheat' }
  /** Cooled down enough to boost again. */
  | { t: 'cooled' }
  | { t: 'flash' }
  | { t: 'horn'; id: number; side: -1 | 1 }
  | { t: 'duel'; phase: 'start' | 'win' | 'lose'; rival: string }
  /** A waiting rival flashed at you: flash back to start. */
  | { t: 'challenge'; rival: string }
  /** A boss is down a stage and drives harder from here. Not a win, and mustn't look or sound like one. */
  | { t: 'round'; round: number; rounds: number; rival: string }
  /** The cargo took a knock. health 0 = ruined. */
  | { t: 'cargo'; power: number; health: number }
  /** The parcel's leapt into the car from where it stood, or been thrown out at the end of the road, in this shape. */
  | { t: 'parcel'; in: boolean; health: number }
  /** You drove through an omamori: the `i`th of charmsOf(leg), and how many that makes on this road. */
  | { t: 'charm'; i: number; n: number }
  /** One of the charms a boss or the sunrise gives you, the `n`th of `of`: it turns up in front of the car, `side` of the middle, and hops in. */
  | { t: 'gift'; n: number; of: number; side: number }
  /** A hit that a part shrugged off. */
  | { t: 'guard' }
  | { t: 'pass'; you: boolean }
  | { t: 'tunnel'; in: boolean }
  /** The gantry for the coming fork is readable. */
  | { t: 'fork'; options: LegSpec[] }
  /** Drove onto a new leg. */
  | { t: 'leg'; leg: LegSpec }
  /** A car ran into something light that stood on the road: the `i`th of looseOf(leg). `vs`, `vd`: how fast it was hit. */
  | { t: 'knock'; you: boolean; leg: Leg; i: number; board: boolean; side: -1 | 1; s: number; d: number; vs: number; vd: number }
  /** That would have been a wreck, but you had a second chance (run/upgrades.ts). */
  | { t: 'saved' }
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
  /** Light caught in thin cloud edges beside the moon or sun; light from the town on cloud bases. */
  cloudRim: Rgb; underglow: Rgb;
  /** How much of each painted cloud sheet shows: towers, small fair-weather clouds, the rain ceiling, wisps. 0–1. */
  clouds: [number, number, number, number];
  /** Degrees the clouds still have to travel before sunrise, so every hour has its own sky and the last one is composed. */
  drift: number;
  /** Low light where the sun went down or is coming up, and the pigment of far silhouettes and of open water. */
  sunGlow: Rgb; far: Rgb; water: Rgb;
  /** Where they stand: degrees right of straight ahead, degrees up, strength 0–1. */
  moonAt: [number, number, number]; sunAt: [number, number, number];
  stars: number;
  /** Share of windows still lit, 0–1. */
  windows: number;
  /** How strong lamps, headlights and neon read. Falls to ~0.2 at sunrise. */
  electric: number;
  /** How many of the street lamps have gone out for the day, 0 to 1. */
  lampsOut: number;
}
export type Rgb = [number, number, number];

export type CarId = string;
