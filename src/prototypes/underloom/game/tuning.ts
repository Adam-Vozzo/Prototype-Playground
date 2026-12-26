import type { Knob, Tuning } from './types';

/**
 * Every number that sets how the game feels. The Sampler's workbench edits these live.
 * Starting values come from docs/underloom/research-systems.md (metres, seconds), brought down for a hero of 1.08 m.
 */
export const makeTuning = () =>
  ({
    move: {
      run: 6,
      sprint: 9.5,
      crouch: 2.6,
      accel: 60,
      brake: 70,
      airAccel: 26,
      turn: 16, // how fast the body turns to the wish, 1/s
      overrun: 3.5, // speed above the cap lost per second in the air
      climb: 3.3,
      swim: 4.4,
      coyote: 0.12,
      buffer: 0.13,
    },
    jump: {
      speed: 10.9, // 1.8 m up, five thirds of their height
      rise: 34, // gravity going up
      fall: 54, // gravity coming down
      hang: 0.55, // gravity factor near the top while jump is held
      cut: 0.45, // speed kept when jump is let go early
      max: 26, // terminal fall
      air: 0, // extra air jumps (notions add to this)
      wall: 8.4, // push off a wall: enough for a chimney four metres wide
      wallUp: 10.4,
      skid: 2.5, // slide down a wall
      again: 9, // speed of an air jump
      pogo: 11.4,
      glide: 2.6, // fall speed under the bell
    },
    dash: { speed: 19, time: 0.15, cool: 0.42, slide: 11, slideTime: 0.55 },
    line: { range: 17, reel: 20, swing: 17, cost: 1, shot: 75, winch: 7, weight: 22 }, // weight: gravity on the rope
    pin: { speed: 44, drop: 5, out: 1.15, damage: 4 }, // out: metres of pole left standing
    combat: { reach: 2.1, damage: 5, hitstop: 0.06, knock: 7, mercy: 1.1, threadPerHit: 1, mendCost: 6, mendHeal: 3, mendTime: 1.1 },
    camera: { back: 5, up: 1.55, side: 0.35, fov: 60, ease: 9, lockRange: 16, aimBack: 2.3, aimSide: 0.72, kick: 8 },
    life: { senses: 1, pace: 1, damage: 1 },
    // `calm`: seconds between two Beats, in the world.
  }) satisfies Tuning;
export type Tuned = ReturnType<typeof makeTuning>;

export const knobs: Knob[] = [
  { group: 'move', key: 'run', label: 'Run speed', min: 2, max: 14, step: 0.25 },
  { group: 'move', key: 'sprint', label: 'Sprint speed', min: 4, max: 20, step: 0.25 },
  { group: 'move', key: 'airAccel', label: 'Air control', min: 0, max: 80, step: 1 },
  { group: 'jump', key: 'speed', label: 'Jump speed', min: 5, max: 22, step: 0.1 },
  { group: 'jump', key: 'rise', label: 'Gravity up', min: 8, max: 70, step: 1 },
  { group: 'jump', key: 'fall', label: 'Gravity down', min: 8, max: 90, step: 1 },
  { group: 'jump', key: 'air', label: 'Air jumps', min: 0, max: 5, step: 1 },
  { group: 'jump', key: 'pogo', label: 'Plunge bounce', min: 5, max: 24, step: 0.5 },
  { group: 'dash', key: 'speed', label: 'Dash speed', min: 8, max: 40, step: 1 },
  { group: 'line', key: 'range', label: 'Line range', min: 5, max: 40, step: 1 },
  { group: 'combat', key: 'hitstop', label: 'Hit-stop', min: 0, max: 0.2, step: 0.005 },
  { group: 'camera', key: 'back', label: 'Camera distance', min: 2, max: 12, step: 0.25 },
  { group: 'camera', key: 'fov', label: 'Field of view', min: 40, max: 100, step: 1 },
  { group: 'life', key: 'senses', label: 'Creature senses', min: 0, max: 3, step: 0.1 },
  { group: 'life', key: 'pace', label: 'Creature pace', min: 0.2, max: 2.5, step: 0.1 },
];
