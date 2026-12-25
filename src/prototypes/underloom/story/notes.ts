/** Things the Lens can read that are the story's to word, for whoever builds the room: `r.read('door-web', at, notes['door-web'])`. */
export interface Note {
  title: string;
  sort: string;
  text: string;
  tone?: 'lore' | 'use' | 'threat' | 'alive';
  facts?: string[];
}
export const notes: Record<string, Note> = {
  // thrums.landing, on the door to the Treadles: before, and once she has come to see who rang.
  'door-web': {
    title: 'A Door, Kept',
    sort: 'WEB, ELEVEN GENERATIONS THICK',
    tone: 'use',
    text: 'Somebody has gone over this door every evening for so long that the web has a grain, like wood. There is a neat square left bare in the middle, about where a visitor would knock. It has never been needed.',
    facts: ['Burns: yes, all at once', 'Made by: somebody who would hear a bell'],
  },
  'door-spinner': {
    title: 'The Doorkeeper',
    sort: 'SPINNER, BY APPOINTMENT',
    tone: 'alive',
    text: 'She was told that somebody would ring, and to have the door done nicely for when they did. That was eleven generations ago. She has come down in her good cap to let you in, and is trying not to look as if she ran.',
    facts: ['Rung for: once', 'Will mind the door: again from tonight'],
  },
  // drifts.needleroom: the last coat.
  'last-coat': {
    title: 'The Fortieth Coat',
    sort: 'ON ITS HOOK',
    tone: 'lore',
    text: 'Forty hooks and forty coats, hung up at the start of a shift. This is the smallest. The sleeves have been turned up twice, by somebody who sewed better than the person whose coat it was. There is a pin in the pocket, and half a bun, for after.',
    facts: ['Pocket: one pin', 'Name tape: too faded, but long'],
  },
};

/**
 * Who comes out when you do nothing (docs/underloom/world.md, "Here all along"): for one phrase of the tune, about nine seconds, near `by`,
 * where the draught moves the scarf the wrong way. For whoever builds the room; each is small, and none is ever needed. `leaves` is what
 * is different afterwards, for somebody who didn't see it and comes past again.
 */
export interface Stillness {
  room: string;
  by: string;
  comes: string;
  leaves?: string;
}
export const stillness: Stillness[] = [
  { room: 'thrums.combings', by: 'the biggest of the straw heaps', comes: 'Three Nibs, in step, with a teaspoon. They stop when they see you, and go on stopping for quite some time.', leaves: 'The teaspoon, on the far side of the room from where it was.' },
  { room: 'thrums.garden', by: 'the bench with a view of the drips', comes: 'A Snips, down its line, to water one plant with one drop. It looks at the plant. It goes back up for another.', leaves: 'One flower more than there was. One, every time.' },
  { room: 'drifts.fold', by: 'the place in the wall where the wind doesn’t come', comes: 'A Fleece’s calf, backwards, out of what you had taken for its mother. It tries lying down beside you. It is about the same size as you are.', leaves: 'A hollow in the lint, two bodies wide.' },
  { room: 'drifts.needleroom', by: 'the clock', comes: 'The minute hand. It goes on one, looks round, and goes back.' },
  { room: 'creel.lowracks', by: 'any empty peg', comes: 'A Quill, small, in a thimble. It measures your hat, from behind, and is disappointed.', leaves: 'A thimble, empty, by the next bobbin up.' },
  { room: 'dye.dryingloft', by: 'the last of the red cloths', comes: 'A Mordant with no colour on it at all, on its way to the bath, with its tail over its face.', leaves: 'Wet feet on the boards, in one colour going and another coming back.' },
  { room: 'moth.hall', by: 'the end of the line of cups', comes: 'The Tatters who were dancing when you came in and stopped. They were only waiting for you to finish looking. There is a gap in the line, about as wide as you.', leaves: 'The gap.' },
  { room: 'harness.nave', by: 'the fourth pillar, where the floor is worn', comes: 'The eight Choristers, one at a time, on the note each of them would rather have been given.', leaves: 'They are in the wrong order when you next look. It sounds better.' },
  { room: 'treadles.chapel', by: 'any pew', comes: 'An eel, along the row, stopping at each place as if there were a plate. It leaves something in the plate.', leaves: 'One lint, in a hymn-book rack.' },
  { room: 'crown.gutters', by: 'the spout with a face', comes: 'The kite that isn’t the Old Kite. It lands by you, holding its own string, and holds it out. Then the wind changes, and it’s embarrassed.', leaves: 'Nothing. But it goes by a little lower after that.' },
  { room: 'cards.blanks', by: 'the reader’s stool', comes: 'A Punch. It makes one hole in one blank card, holds it up to the light, turns it round, and puts it at the bottom of the pile.', leaves: 'The card. It is the first bar of the tune, with the note in.' },
  { room: 'selvage.town', by: 'the bench on the green', comes: 'Hob, to sweep round you. Not under. He does your feet very carefully and moves on, and when he has gone there is a you left, in dust.', leaves: 'The shape of somebody small sitting down. He goes round it, from then on.' },
];
