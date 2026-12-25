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
