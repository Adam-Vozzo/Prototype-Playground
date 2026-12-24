/** Every animal is somebody: a name, a temper that bends its numbers, and one thing that happened to it. */
import type { Species } from '../game/types';

export interface Temper {
  /** All 0..1, half is ordinary. */
  bold: number;
  nervous: number;
  greedy: number;
  sociable: number;
}
export interface Self {
  name: string;
  temper: Temper;
  /** One word for it. */
  word: string;
  history: string;
  /** Voice, 1 = ordinary. */
  pitch: number;
}

const names: Record<Species, string[]> = {
  nib: [
    'Pell', 'Tuppence', 'Dab', 'Hemlet', 'Ort', 'Purl', 'Tansy', 'Nubbin', 'Mote', 'Crumb', 'Selvy', 'Little Gather', 'Fennet', 'Pocket',
    'Thrum', 'Snood', 'Bias', 'Wick', 'Spare', 'Tack', 'Ruche', 'Odd', 'Gusset', 'Dibs', 'Placket', 'Mim', 'Tatters', 'Second Purl',
  ],
  shuttlejaw: [
    'Old Nine Yards', 'Widow Treadle', 'The Alderman', 'Longmeasure', 'Mister Overshot', 'Aunt Selvage', 'Patience', 'The Fourth Floor',
    'Godfrey', 'Under-the-Stairs', 'Halfpast', 'The Understudy',
  ],
  snips: [
    'Notch', 'Mrs Pinking', 'Quarter-To', 'Regret', 'Kerf', 'Left-Handed Tom', 'Nick', 'Ninepence', 'Whet', 'The Cousin', 'Bevel', 'Shortly',
    'Pinch', 'Edgeways',
  ],
  heddle: ['Grandmother Interval', 'The Long Afternoon', 'Slowly', 'Opus Nine', 'Mild Augusta', 'The Tuesday Heddle'],
  beadle: [
    'Constable Hush', 'Ambrose Mute', 'Warden Pock', 'Brother Clapper', 'Mister Quietly', 'Sergeant Lull', 'Verger Doom', 'Deputy Shh',
  ],
};
const histories: Record<Species, string[]> = {
  nib: [
    'It was third in line for its hole, and is now first, and does not discuss it.',
    'It once hid inside a real thimble for two days and was very nearly happy.',
    'It has been counted twice this week, by different animals.',
    'It keeps a crumb of blue lint it will not eat.',
    'It was carried to a den once and put down again. Nobody has explained this to it.',
    'It believes the Heddle is weather.',
    'It is the oldest here. It is four months old.',
    'It can hear a jaw open through a wall, and wishes it could not.',
    'It once stood its ground. The ground was sold shortly after.',
  ],
  shuttlejaw: [
    'It ate a bell in its youth. On cold days you can hear it.',
    'It lost a den to a smaller animal and has walked home by the long way since.',
    'It keeps the thimbles. All of them, in a row, by size.',
    'It was woven into a wall by mistake and spent a year learning the wall.',
    'It has bitten a Beadle once. The dent is on the wrong side.',
    'It leaves the third lamp from the end alone. Something was said there.',
    'It waited eleven days for a Nib to come out, and then forgot why it was sitting there.',
  ],
  snips: [
    'It has cut one line that mattered and boasts about a different one.',
    'It has eleven pins and nothing to pin.',
    'It was raised by a pair of ordinary scissors, who did their best.',
    'It once cut its own perch. It tells this as a story about somebody else.',
    'It steals buttons in fours. If there are three, it waits.',
    'It is owed a favour by a lamp.',
    'It sleeps with one blade open. The other animals have agreed not to mention it.',
  ],
  heddle: [
    'It has walked this round since before the floor was finished, and used to step over the gap.',
    'Somebody strung it a new top string forty years ago. It still leans that way to listen.',
    'A family of Nibs was born under its left forefoot. It stood on three legs for a month.',
    'It passed the other Heddle once, on the stairs. They both stopped. That was in spring.',
  ],
  beadle: [
    'It was cast for a church that was never built, and has been looking for the congregation.',
    'It once silenced a whole market. The market apologised.',
    'It wrote itself up for snoring.',
    'It rang on the wrong floor, years ago, and four hundred people went home early.',
    'It keeps a list of noises. The hero of the list is a door.',
    'It was struck by lightning and found it unnecessarily loud.',
  ],
};
const words: Record<keyof Temper, [string, string]> = {
  bold: ['timid', 'bold'],
  nervous: ['placid', 'nervous'],
  greedy: ['picky', 'greedy'],
  sociable: ['solitary', 'sociable'],
};

/** `taken` names are only used again when there are no others left. */
export function invent(species: Species, rand: () => number, taken: string[], given?: string): Self {
  const pick = <V>(list: V[]) => list[(rand() * list.length) | 0];
  const free = names[species].filter((n) => !taken.includes(n));
  // Two rolls each, so most are near the middle and a few are characters.
  const roll = () => (rand() + rand()) / 2;
  const temper: Temper = { bold: roll(), nervous: roll(), greedy: roll(), sociable: roll() };
  let most: keyof Temper = 'bold';
  for (const k of Object.keys(temper) as (keyof Temper)[]) if (Math.abs(temper[k] - 0.5) > Math.abs(temper[most] - 0.5)) most = k;
  return {
    name: given ?? pick(free.length ? free : names[species]),
    temper,
    word: words[most][temper[most] > 0.5 ? 1 : 0],
    history: pick(histories[species]),
    pitch: 0.88 + rand() * 0.24,
  };
}
