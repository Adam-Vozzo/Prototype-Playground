/** What the hero has worked out or been given that isn't a thing one can wear: for the logbook. In the order it is shown. */
import type { Need } from '../world/types';
import type { Now } from './now';
import { knots } from './bouts';

export interface Finding {
  title: string;
  text: string;
  /** Known from then on. */
  when: Need | ((n: Now) => boolean);
}
export const findings: Record<string, Finding> = {
  toll: { title: 'The bells come first', text: 'Eight bells, then the reed. You have as long as it takes to find a shoe. Under something is safe. Beside something is a bandstand.', when: '#firsttoll' },
  wrist: { title: 'A thread, saffron, held', text: 'It is round your left wrist, and it goes up. It has stopped the climbing stitch. It pulls a little when the reed comes down, as if somebody had remembered something.', when: '#caught' },
  held: { title: 'Held in four places', text: "Quillon's working, in ink: the loom isn't broken. It is being kept from finishing. The fire, the strings, the pedals and the cards, each with somebody sat on it.", when: (n) => !!n.flag('quillon.sent') },
  dyer: { title: 'A stay: red thread', text: 'Master Murrey sewed the fire shut with the best red he ever made. A finished cloth is cut off, he says, and rolled up in the dark, with everybody in it.', when: '#dyer' },
  provost: { title: 'A stay: bell rope', text: 'The Provost told the strings not to move. The Toll was never a threat. It was as much warning as one arm could give.', when: '#provost' },
  treadler: { title: 'A stay: under a heel', text: "She put her foot down, and sat on it. She has had a long time to think if it was the right foot.", when: '#treadler' },
  reader: { title: 'A stay: one card', text: 'It was in a frame, and they were one short. It has one hole in it, the shape of a pair of scissors.', when: '#reader' },
  empty: { title: 'An empty drawer', text: 'Everybody in Selvage has a drawer in the Index, and a card in it for tomorrow. Yours has a name on it, and nothing in it, and nothing behind it.', when: '#reader' },
  truth: { title: 'Thrums', text: 'Ends left on the loom when a cloth is cut away. Somebody has been round after every cutting, with a basket, picking up the ends. Somebody had a warm kitchen, and wool, and rather large hands.', when: '#truth' },
  fifth: { title: 'One more stay', text: 'All four are out, and the loom did not move. It was waiting for whoever had hold of the other end. It was very patient. You let go.', when: '#row' },
  ...Object.fromEntries(Object.entries(knots).map(([who, k]) => ['knot-' + who, { title: 'A knot: ' + k.name, text: k.text, when: k.event }])),
};
