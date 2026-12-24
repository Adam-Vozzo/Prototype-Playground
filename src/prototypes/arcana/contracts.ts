/**
 * Contracts between the parts of Arcana. Types and shared card geometry only.
 *
 *   cards/deck.ts     exports DECK: CardInfo[]         (78 cards, meanings)
 *   cards/scenes/*.ts default-export SceneDef          (one voxel world per card)
 *   cards/notes/*.ts  default-export CardNotes         (what can be tapped inside that world)
 *   engine/diorama.ts exports loadDiorama(id)          (renders a SceneDef)
 *   audio/index.ts    exports createSound(signal)      (sfx, cosmos bed, soundscapes)
 *   flow/*            the experience: rack → pack → tear → pull → inspect → enter
 */
import type { Texture, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';

export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles';
/** 'major-00' … 'major-21', 'wands-01' … 'wands-14' (11 Page, 12 Knight, 13 Queen, 14 King). */
export type CardId = `major-${string}` | `${Suit}-${string}`;

export interface Meaning {
  /** 3–5 short keywords, lower case. */
  keywords: string[];
  /** 2–3 sentences in second person. Plain, warm, specific. */
  text: string;
}

export interface CardInfo {
  id: CardId;
  /** "The Fool", "Knight of Swords". */
  name: string;
  /** Roman numeral as printed on the RWS card ("0", "XIX", "IV"), or "" for aces and courts. */
  numeral: string;
  arcana: 'major' | 'minor';
  suit?: Suit;
  /** 1–14 for minors, 0–21 for majors. */
  number: number;
  upright: Meaning;
  reversed: Meaning;
  /** One evocative line shown on entering the card's world. */
  whisper: string;
}

/**
 * Where a thing in a card's world is: an ellipse that faces the viewer, in scene units.
 * `on` names a part of the scene; `at` is then in that part's own space and moves with it. With
 * `on: 'sky'` (sun, moon, stars) `at` is a direction from the viewer and `r` a share of the distance.
 */
export interface Spot { at: readonly [number, number, number]; r: number | readonly [number, number]; on?: string }
/** Something in the picture that can be tapped, inside the card's world. */
export interface Note {
  /** What it is, as people would call it: "The serpent". */
  name: string;
  /** What it stands for when the card is upright, and when it is reversed. One short line each. */
  upright: string;
  reversed: string;
  /** Where it is. The first one gets the mark; more are for things that are long or in several places. */
  spots: Spot[];
}
/** `cards/notes/<id>.ts`, default export. */
export interface CardNotes {
  /** The line shown on entering the world of the reversed card (`CardInfo.whisper` is the upright one). */
  whisper: string;
  /** Nearest and smallest things first: the first one under the finger wins. */
  notes: Note[];
}
/** A `Spot` as last drawn by `renderWorld`: centre and radii as shares of the screen, 0–1 from the top left. */
export interface SpotOnScreen { x: number; y: number; rx: number; ry: number; seen: boolean }

/** What is drawn from a pack. */
export interface Pull {
  card: CardInfo;
  reversed: boolean;
}

export type PackSize = 1 | 2 | 3 | 4;
export type DeckChoice = 'full' | 'major';

/** Card geometry, in card units (card width = 1). The window is where the diorama shows. */
export const CARD_W = 1;
export const CARD_H = 1.72;
/**
 * Window rect centre and size, in card units, card centre = (0,0), +y up. Two shapes, measured from
 * the 1909 cards so nothing is cropped: majors, courts and aces have a lettered title strip under
 * the picture; the numbered minors (2-10) have no title and a taller picture.
 */
export interface WindowRect { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export const WINDOW_TITLED: WindowRect = { x: 0, y: 0.07, w: 0.86, h: 1.41 };
export const WINDOW_FULL: WindowRect = { x: 0, y: 0, w: 0.86, h: 1.515 };
export const hasTitle = (c: { arcana: 'major' | 'minor'; number: number }): boolean =>
  c.arcana === 'major' || c.number === 1 || c.number > 10;
export const windowFor = (c: { arcana: 'major' | 'minor'; number: number }): WindowRect =>
  hasTitle(c) ? WINDOW_TITLED : WINDOW_FULL;
/** Where the original hand-lettered title strip goes on titled cards. */
export const TITLE_STRIP: WindowRect = { x: 0, y: -0.735, w: 0.86, h: 0.15 };
/** The window is 208 voxels wide at the card plane (z = 0): fine enough to keep the scan's small details. */
export const WINDOW_VOXELS = 208;

/** A live card world. Owns GPU resources; call dispose(). */
export interface Diorama {
  readonly id: CardId;
  /** Seconds of one seamless loop. */
  readonly loop: number;
  /**
   * Render the scene as seen through the card's window into `target`.
   * `eye` is the viewer position in card space (card units, card centre = origin, +z out of
   * the card face); only the angle matters, the picture is always seen from the distance it was
   * composed for. Geometry in front of the card plane may poke out past the window, so the
   * target covers the window grown by `PORTAL_MARGIN` on each side; alpha is 0 outside.
   */
  renderPortal(renderer: WebGLRenderer, target: WebGLRenderTarget, eye: Vector3, time: number): void;
  /**
   * Render full screen into the current canvas.
   * `enter` 0 → 1 moves the camera from the card's framing into the world.
   * `look` is −1…1 on both axes (drag to look around), already smoothed by the caller.
   */
  renderWorld(renderer: WebGLRenderer, size: Vector2, time: number, enter: number, look: Vector2): void;
  /** Where a spot is on the screen in the last picture `renderWorld` drew. */
  locate(spot: Spot): SpotOnScreen;
  /** What can be tapped in here. */
  readonly notes: CardNotes;
  /** Hands a piece of the world to the graphics card; true once it is all there. Call it in quiet frames before the first picture. */
  warm(renderer: WebGLRenderer): boolean;
  readonly audio: SoundscapeRecipe;
  /** The card's own title strip in Pamela Colman Smith's lettering, or null for the numbered minors. */
  readonly title: Texture | null;
  dispose(): void;
}
/** Portal target covers the window grown by this many card units on every side. */
export const PORTAL_MARGIN = 0.07;
/** Aborting `signal` drops a world that hasn't been begun yet. */
export type LoadDiorama = (id: CardId, signal?: AbortSignal) => Promise<Diorama>;

// ---------------------------------------------------------------- audio

/**
 * A card's soundscape: continuous layers plus sparse events, all synthesised.
 * Every layer type is a small Web Audio patch in audio/layers.ts. `gain` 0–1.
 */
export interface SoundscapeRecipe {
  /** Musical centre for tonal layers, e.g. 'D3'. */
  root?: string;
  /** Scale for tonal layers. */
  scale?: 'major' | 'minor' | 'dorian' | 'lydian' | 'phrygian' | 'mixolydian' | 'pentatonic' | 'whole';
  /** 0 dry … 1 cathedral. */
  space?: number;
  layers: SoundLayer[];
  /** One-shots: scattered at random, or tied to moments of the loop. */
  events?: SoundEvent[];
}
export type LayerType =
  | 'wind' | 'gale' | 'breeze' | 'rain' | 'storm' | 'sea' | 'stream' | 'fountain' | 'drip'
  | 'fire' | 'embers' | 'crickets' | 'birdsong' | 'forest' | 'night'
  | 'pad' | 'choir' | 'drone' | 'shimmer' | 'harp' | 'organ' | 'strings' | 'musicbox' | 'heartbeat'
  | 'gallop' | 'march' | 'hammering' | 'crowd' | 'cloth' | 'rumble' | 'bees' | 'market' | 'clock';
export interface SoundLayer {
  type: LayerType;
  gain: number;
  /** Layer-specific speed / density, 1 = default. */
  rate?: number;
  /** Tone colour, 0 dark … 1 bright, 0.5 = default. */
  tone?: number;
  /** Heard only between these moments 0–1 of the scene's loop: a gust, a shower. `[0.9, 0.1]` runs on over the end of the loop. */
  during?: readonly (readonly [from: number, to: number])[];
}
export type EventType =
  | 'thunder' | 'bell' | 'gong' | 'chime' | 'crow' | 'owl' | 'hawk' | 'dove' | 'wolf' | 'dog'
  | 'horse' | 'lion' | 'swordRing' | 'swordClash' | 'trumpet' | 'coin' | 'splash' | 'fish'
  | 'whoosh' | 'crack' | 'creak' | 'laugh' | 'sigh' | 'glass' | 'page' | 'sparkle' | 'footstep' | 'drum'
  /** For `at`: one hoof put down, one stride of a gallop, hammer on chisel, wood on wood, something heavy coming down. */
  | 'hoof' | 'stride' | 'hammer' | 'knock' | 'thud'
  /** Iron links, let go. */
  | 'chain'
  /** One beat of a heart, lub-dub. */
  | 'heart';
/** `cue` is told on every frame where the picture is in its loop (0–1), and plays what is due. */
export interface PlayingWorld { cue(phase: number): void; stop(): void }
export interface SoundEvent {
  type: EventType;
  gain: number;
  /** Average seconds between occurrences, for what happens now and then. */
  every?: number;
  /** Or the moments 0–1 of the scene's loop at which it is heard, for what we see happen: a blow, a landing. */
  at?: number | readonly number[];
  /** With `stride`: seconds one stride takes. */
  pace?: number;
}

/** Everything the flow can ask the sound system for. All safe to call before unlock (no-ops). */
export interface Sound {
  /** Call inside a tap/pointerdown handler. */
  unlock(): void;
  muted: boolean;
  setMuted(m: boolean): void;
  /** Starry-room ambience between cards. `level` 0–1, eased. */
  cosmos(level: number): void;
  sfx: {
    /** Fingertip over the top of the packs; one tick per pack. `speed` 0–1, `index` for pitch variety. */
    riffle(index: number, speed: number): void;
    packLift(): void;
    packWhoosh(): void;
    packLand(): void;
    /** Call continuously while tearing. `progress` 0–1, `velocity` 0–1; silence when velocity is 0. */
    tear(progress: number, velocity: number): void;
    tearDone(): void;
    /** Card sliding out of the pack, continuous like tear(). */
    slide(progress: number, velocity: number): void;
    /** It is out. A major arcana card has a small chime of its own. */
    cardOut(kind?: 'major' | 'minor'): void;
    flip(): void;
    /** `mood` −1 (the Ten of Swords) … 1 (the Sun), 0 for most: a small fall or lift in the card's motif. */
    reveal(kind: 'major' | 'minor', reversed: boolean, suit?: Suit, mood?: number): void;
    /** A card spun round to be read the other way up. */
    turn(reversed: boolean): void;
    /** Something in a card's world was touched. `index` for variety. */
    note(index: number): void;
    cardDown(): void;
    /** Falling into / rising out of a card's world. */
    dive(): void;
    surface(): void;
    ui(): void;
  };
  /** This card may be entered soon: get its sounds ready in the background. */
  prepare(recipe: SoundscapeRecipe): void;
  /** Start a card's soundscape (fades in ~1.5 s). Stop fades out ~0.8 s. */
  enterWorld(recipe: SoundscapeRecipe): PlayingWorld;
  dispose(): void;
}
