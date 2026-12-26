import type { ScanCard } from '../../game/types';
import type { P } from '../mason';

/** What the Lens has to say about the town. `at` is where you look, `r` and `h` how big a thing to look at. */
interface Tale {
  at: P;
  r: number;
  h: number;
  card: ScanCard;
}
const tale = (id: string, title: string, sort: string, at: P, r: number, h: number, text: string, facts?: string[], tone: ScanCard['tone'] = 'lore'): Tale => ({
  at,
  r,
  h,
  card: { id: 'selvage:' + id, title, sort, tone, text, facts },
});

export const tales: Tale[] = [
  tale(
    'fountain', 'The Carried Bobbin', 'LANDMARK', [0, 1, 0], 1.6, 5,
    'It was in the shuttle when the shuttle stopped, so they stood it on end and piped water through it. The water left. Children are told the thread is what is holding the town up, and nobody has corrected them, because nobody has checked.',
    ['Thread: about nine miles', 'Loose end: goes up'],
  ),
  tale(
    'roof-kettle', "Oakum's Long Kettle", 'MECHANISM', [12.8, 7.2, 1], 1.5, 2.4,
    'Copper, lidded, and never yet off the boil. The steam will carry an open bell a good way up. Mother Oakum sets it going for people who are late home, and turns the spout toward wherever they said they would be.',
    ['Makes: rising air'], 'use',
  ),
  tale(
    'stair-door', 'A Door One Forearm High', 'DWELLING', [-6.2, 0.1, -3.2], 0.4, 1,
    'Planed, hung and painted by somebody with full-sized hands. A light is on. There is a pot by the step with a plant in it, and the plant has been watered today by something that spilled.',
    ['Tenant: up'], 'alive',
  ),
  tale(
    'shaft', 'The Shaft', 'GATE, SEALED', [-9, 0.6, -8.7], 1.6, 2.4,
    'Iron bars, an iron bar across the bars, a plank across that. The air coming through is warm and smells of moss. It comes for four seconds, then goes back in for four seconds.',
    ['Open: not today'], 'threat',
  ),
  tale(
    'chair', 'A Chair Facing the Bars', 'FURNITURE', [-5.6, 0, -8.4], 0.4, 1,
    'One seat, worn on the left. Somebody brings a bowl here at supper and takes it home empty. Selvage does not discuss which side of the gate it is emptied on.',
  ),
  tale(
    'lace-gate', 'The Lace Gate', 'GATE', [2, 6.4, -30], 1.6, 3,
    'Wrought in one winter by a smith who had only ever seen lace described. Goods come in by it, and people go round. One bar was left out on purpose, so that the pots beyond could be watered by a long arm.',
    ['Keeper: Sexton Hob', 'Opens: from the quay'], 'use',
  ),
  tale(
    'beam', 'The Weighing Beam', 'SCALES', [4.75, 0.24, -36.1], 1.6, 3,
    'It has weighed the same iron for so long that it no longer comes up to check. The other pan is quite clean. Nobody can reach it from the gate, and everybody in town has been asked.',
    ['Last weighed: nothing', 'It came to nothing'],
  ),
  tale(
    'number-four', 'Mooring Four', 'MISSING', [18.6, 0.4, -4], 0.6, 1.6,
    'Five bells moor the town, and the fourth went over the side in the spring. They sweep its frame every morning. When the others are rung there is a gap exactly long enough for it, and then, faintly, from below, it is filled.',
    ['Last seen: falling', 'Last heard: just now'],
  ),
  tale(
    'eye', 'The Eye', 'WAY DOWN', [-10.5, 0, 19.5], 1.8, 0.6,
    'The weft ran out through this hole when there was a weft. The brass is polished on one side, the side it was always leaning toward. Now it is a well for people. The bucket is large enough for one, or two on speaking terms.',
    ['Leads to: the nets'], 'use',
  ),
  tale(
    'painted-door', 'The Painted Door', 'WALL', [-14, 0.4, 2.2], 0.6, 1.8,
    'It is only paint, down to the keyhole. There is a scratch on the stone, at the height of a hand, where a great many people have tried a key.',
  ),
  tale(
    'felt-tree', 'Felt Tree', 'PLANT, PROBABLY', [-14.2, 5.4, -3.6], 0.9, 4.4,
    'A bale of offcuts was left out in the wet and took. It puts out leaves you could re-sole a boot with. Every so often it is taken in to be measured, and it has been the same size as you each time.',
    ['Sheds: felt'], 'alive',
  ),
  tale(
    'sundial', 'Stopped Dial', 'INSTRUMENT', [-10.6, 5, -9.2], 0.5, 1.4,
    'A copper fin on a stone plate. The light has not moved since the shuttle did, so it has said a quarter to for as long as anyone has been able to read it. People here are never late. They are only ever about to be.',
    ['Time: a quarter to'],
  ),
  tale(
    'great-lens', "Quillon's Great Lens", 'INSTRUMENT', [-12.6, 10.6, -22.2], 1.4, 2.2,
    'A disc of ground glass aimed at the still heddle. Through it the wires hang upside down, which Quillon says is the lens. On the desk is a drawing of the wires the other way up, with a note that says CHECK WHICH.',
    ['Shows: the heddle'], 'use',
  ),
  tale(
    'belt', 'Drive Belt', 'WAY ACROSS', [-12.7, 20.6, -22.4], 0.8, 1.2,
    'Four hundred hides, stitched end to end, off a machine nobody has seen. It bears one person at a walk. Two hundred steps are chalked along the edge in a neat hand, and then, further on, one more.',
    ['Leads to: the empty eye'], 'use',
  ),
  tale(
    'eye-seat', 'The Empty Eye', 'HEDDLE WIRE NO. 1', [-13, 24.9, -47.6], 0.9, 2,
    'The weft runs through every eye in the row but this one. Somebody has put down a floor, a chair and a kettle. From the chair you can see that the heddle is not still. It has been rising for as long as the town has been here, and is nearly at the top.',
    ['Movement: very slow'], 'use',
  ),
  tale(
    'two-cups', 'Two Cups', 'TABLEWARE', [-13.4, 5.5, -23.2], 0.4, 0.4,
    'Set out on the bench behind the loft where nobody from the town would see. One is chipped. Both are warm.',
  ),
  tale(
    'lodger', "The Lodger's Wall", 'WRITING', [0.4, -3.9, 6.4], 0.5, 1.8,
    'Twenty-seven fives, scratched in rows. Below the floor of a town with a hundred and thirty-five people in it, someone who has never been to supper is counting them in at night.',
    ['Count: 135', 'Tonight: 136'],
  ),
];
