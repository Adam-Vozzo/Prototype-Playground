/**
 * Where everybody is, and why. The first line that holds is where they are; a person is in one place at a time, except the Three, who
 * are always there before you. Rooms only offer somewhere to stand (`person(room, ...)`); this decides who is standing there.
 */
import type { Who } from '../people/talk';
import type { Now } from './now';

export interface Stay {
  room: string;
  when(n: Now): boolean;
  /** How they are dressed or sitting: `look` of people/bodies.ts. */
  look?: string | ((n: Now) => string | undefined);
  /** For the next person to read this. */
  why: string;
}
const town = 'selvage.town';
const madderLook = (n: Now) => (n.flag('madder.done') ? '3' : n.hands >= 2 ? '2' : n.is('#dyer') ? '1' : undefined);
/** He measures whoever holds the stitch, on their way to the Dyer: scenes/snell.ts. */
export const tape = (n: Now) => n.is('#caught') && !n.is('#dyer') && !n.is('#truth') && !n.flag('scene.snell.measure');
const some = (n: Now, ...rooms: string[]) => rooms.some((r) => n.been(r));

export const stays: Record<Who, Stay[]> = {
  oakum: [{ room: town, when: () => true, look: (n) => (n.is('#truth') ? 'bowl' : undefined), why: 'She is a kitchen.' }],
  quillon: [
    { room: 'cards.reading', when: (n) => n.is('#reader') && n.been('cards'), why: 'Reads to somebody who has never been read to.' },
    { room: 'cards.copyists', when: (n) => n.been('cards'), why: 'Took the bed by the window. Everything is already written down here, so he can stop.' },
    { room: 'creel.counting', when: (n) => n.been('creel') && !n.is('#caught') && !n.hands, why: 'An expedition of two hundred metres. He comes home once there is something to work out.' },
    { room: town, when: () => true, why: 'His loft.' },
  ],
  threes: [], // see `stalls`
  hob: [
    { room: 'harness.court', when: (n) => !!n.flag('hob.comes') || n.is('#provost'), look: 'provost', why: 'Fetched, or went when he heard it stop. He rings the Toll now, with his own arm.' },
    { room: 'harness.refectory', when: (n) => n.been('harness'), why: 'Walked up behind you, and got as far as the tables.' },
    { room: town, when: () => true, why: 'The gate.' },
  ],
  wray: [
    { room: 'drifts.fold', when: (n) => !n.flag('wray.down') || (n.is('#row') && !n.flag('sixth.home')), why: 'She lives there. She goes back if nobody has fetched the sixth.' },
    { room: town, when: () => true, why: 'Brought five down to the green, and looks up at the wind.' },
  ],
  pim: [
    { room: town, when: (n) => !!n.flag('pim.down'), look: (n) => (n.is('#treadler') ? 'happy' : undefined), why: 'Came down behind you, telling you where to put your feet.' },
    { room: 'crown.loft', when: (n) => n.been('crown') || n.hands >= 3, look: 'stuck', why: 'Got this far.' },
    { room: 'harness.crownstair', when: (n) => n.is('#caught') || n.hands >= 1, why: 'The next thing up. He goes by how long it has been, not by where you are.' },
    { room: 'creel.highracks', when: () => true, why: 'Out on the end of a rack. He meant to be.' },
  ],
  madder: [
    { room: town, when: (n) => n.is('#dyer'), look: madderLook, why: 'The awnings wanted doing.' },
    { room: 'dye.prentice', when: () => true, why: 'Somebody has to sweep.' },
  ],
  snell: [
    { room: 'reed.fell', when: (n) => n.is('#row') && some(n, 'reed.fell') && !n.is('#finisher'), why: 'Where he was always going to be.' },
    { room: 'roll.office', when: (n) => n.is('#truth') && !n.is('#row'), look: 'tea', why: 'He gets up when you come in.' },
    { room: 'treadles.chapel', when: (n) => !n.is('#treadler') && !n.flag('snell.chapel'), look: 'umbrella', why: 'Keeping the water off the last pew. He did not like to come empty-handed.' },
    { room: 'dye.ventfoot', when: (n) => tape(n), why: 'On the main road, where the tin comes down. He had a tape with him, and you were the one he had not done.' },
    { room: 'dye.dryingloft', when: (n) => !n.is('#truth') && !n.flag('snell.bench'), look: 'tea', why: 'Looking at good cloth.' },
    { room: 'harness.confessional', when: (n) => !n.is('#truth') && !n.flag('snell.box'), why: 'The other half of the box was empty.' },
  ],
  farthing: [
    { room: 'moth.farthing', when: (n) => n.is('#arrived') && !n.is('#farthing'), look: 'cup', why: 'Went to buy a button for a coat with four of them in it.' },
    ...['heap', 'combings', 'stair', 'knot', 'slipway', 'tollroad', 'ropewalk', 'warrens'].map((r): Stay => ({ room: 'thrums.' + r, when: (n) => !n.is('#arrived') && !n.is('#farthing'), why: 'Showing you the way, as asked by the kitchen.' })),
  ],
};
/** Snell and Farthing can be waiting in more than one room, because you will only ever walk into one of them at a time. */
const several: Who[] = ['snell', 'farthing'];

/** The Three have a stall in every region, always the same coat, and never the same merchant. */
export interface Stall {
  room: string;
  /** Who they say they are. */
  guise: string;
  /** What they have on over the coat. For whoever dresses it. */
  dress: string;
}
export const stalls: Stall[] = [
  { room: town, guise: "The Ha'penny Three", dress: 'the coat, the moustache' },
  { room: 'thrums.ropewalk', guise: 'A Passing Merchant', dress: 'a rope end for a beard' },
  { room: 'drifts.vent', guise: 'Two Sheep, Coming Home Late', dress: 'a bit of fleece on top, and a bell' },
  { room: 'creel.lowracks', guise: 'A Large Bobbin', dress: 'wound round once with red thread, a label' },
  { room: 'dye.mixing', guise: 'A Bolt of Cloth, Remaindered', dress: 'a yellow remnant over the hat' },
  { room: 'moth.market', guise: 'One Tatter, Tall', dress: 'the coat inside out; two of them' },
  { room: 'harness.narthex', guise: 'A Beadle, Off Duty', dress: 'a flowerpot, for a bell' },
  { room: 'treadles.drygallery', guise: 'A Diver', dress: 'a jam jar over the hat' },
  { room: 'cards.index', guise: 'Drawers 40 to 60', dress: 'three handles sewn down the front' },
  { room: 'crown.arch', guise: 'A Chimney', dress: 'a saucepan with the bottom out, smoking slightly' },
  { room: 'roll.before', guise: 'Nobody. We Are Woven', dress: 'standing very flat against the wall' },
];
export const stallIn = (room: string) => stalls.find((s) => s.room === room);

/** Why they are in this room now, or null if they aren't. */
export function stay(n: Now, who: Who, room: string): (Stay & { dressed?: string }) | null {
  if (who === 'threes') {
    const s = stallIn(room);
    if (!s) return null;
    // One has gone to ask about the fourth, from the time you find the other two in Mothwood until all of them are back.
    const dressed = n.is('#farthing') ? '4' : n.been('moth.market') || room === 'moth.market' ? '2' : undefined;
    return { room, when: () => true, why: s.guise, dressed };
  }
  const here = several.includes(who) ? stays[who].find((s) => s.room === room && s.when(n)) : stays[who].find((s) => s.when(n));
  if (!here || here.room !== room) return null;
  return { ...here, dressed: typeof here.look === 'function' ? here.look(n) : here.look };
}
/** The room somebody is in now. For the Three and anybody who can be waiting in several, null. */
export const whereIs = (n: Now, who: Who) => (who === 'threes' || several.includes(who) ? null : (stays[who].find((s) => s.when(n))?.room ?? null));
/** Every room a person can ever be in, for the checks and for whoever builds those rooms. */
export const haunts = (who: Who) => (who === 'threes' ? stalls.map((s) => s.room) : [...new Set(stays[who].map((s) => s.room))]);
/** The people one can see together at the end of the row, each holding something out: everyone who was helped. */
export const helped: { who: Who; when(n: Now): boolean; holds: string }[] = [
  { who: 'hob', when: (n) => n.met('hob') > 0, holds: 'the broom, across, for a step' },
  { who: 'wray', when: (n) => !!n.flag('sixth.home') || !!n.flag('wray.down'), holds: 'both cards, held flat' },
  { who: 'threes', when: () => true, holds: 'the tray' },
  { who: 'pim', when: (n) => !!n.flag('pim.down'), holds: 'the plank' },
  { who: 'madder', when: (n) => n.is('#dyer'), holds: 'one end of an awning' },
  { who: 'quillon', when: (n) => n.met('quillon') > 1, holds: 'the longest arm he has' },
  { who: 'oakum', when: () => true, holds: 'the lid of the pot, and will want it back' },
];
