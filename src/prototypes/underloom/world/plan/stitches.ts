/** What Ravel learns, in the order most people will. Data only. */
export interface StitchPlan {
  name: string;
  /** One line for the moment you get it. */
  gives: string;
  /** What locks it opens, as you'd see them. */
  opens: string;
  /** Its use in a fight. */
  fight: string;
  from: string;
  /** Who or what teaches it, and how. */
  how: string;
  /** Hours in, for the typical player the planning script walks. The middle ones come in any order. */
  hour: number;
}
/** Known from the first minute: run, sprint, jump, ledges, strike, plunge, mend, lens, crouch, eat, carry and throw. */
export const stitches: Record<string, StitchPlan> = {
  running: {
    name: 'Running Stitch',
    gives: 'Dash, in the air as well. With crouch: slide.',
    opens: 'Gaps a jump will not cross, slots too low to walk under, and walls of packed lint, which burst.',
    fight: 'Through a blow instead of away from it.',
    from: 'thrums.knot',
    how: 'The Snarl was tied round it. When the knot comes undone the loose end jumps, and so do you.',
    hour: 0.4,
  },
  tacking: {
    name: 'Tacking',
    gives: 'Two long pins to throw. In soft things they stick, and hold you.',
    opens: 'Cork and cloth walls, far-off catches, gears that only need something put through them.',
    fight: 'Hurts from a distance, and nails small things down.',
    from: 'drifts.needleroom',
    how: 'In the pocket of a coat on the last hook by the door. The coat is still waiting for someone.',
    hour: 2.1,
  },
  catch: {
    name: 'Catch Stitch',
    gives: 'Throw a line of live thread. Swing on rings, pull light things, fly to heavy ones.',
    opens: 'Anchor rings, everywhere. You have been walking under them since you woke up.',
    fight: 'You arrive before you are expected.',
    from: 'creel.run',
    how: 'The dropped stitch comes past, climbing. You put out the Crook and catch it, and it teaches you by pulling.',
    hour: 3.5,
  },
  ladder: {
    name: 'Ladder Stitch',
    gives: 'Hold to walls and jump from one to the next.',
    opens: 'Shafts, chimneys, and the insides of folds.',
    fight: 'The wall is behind you on purpose now.',
    from: 'moth.casemakers',
    how: 'A grub the size of a dog shows you, by doing it badly.',
    hour: 6,
  },
  wick: {
    name: 'Lampwick',
    gives: 'A flame at the head of the Crook, lit and put out as you like.',
    opens: 'Webs, wax plugs, cold rooms and dark ones.',
    fight: 'Strikes set light to what burns. Some animals will not come near; others come from miles away.',
    from: 'dye.boiler',
    how: 'The boiler has been kept in, at a very low flame, by nobody. You take a light from it.',
    hour: 9.6,
  },
  bell: {
    name: 'The Bell',
    gives: 'Your hat, retuned. Hold jump while falling to hang under it.',
    opens: 'Long gaps and rising air.',
    fight: 'Time to think, straight up.',
    from: 'harness.bellmaker',
    how: 'The bell-maker has been dead a good while but left your hat on the ticket: one crack, mend while you wait.',
    hour: 4.1,
  },
  toll: {
    name: 'Small Toll',
    gives: 'Ring your own bell. Everything near hears it.',
    opens: 'Glass, bell-locks, and Beadles, who stand aside for the office if not for you.',
    fight: 'A ring of sound that stops whatever is in mid-leap.',
    from: 'harness.court',
    how: 'The Provost hands you the clapper out of their own head.',
    hour: 4.7,
  },
  plumb: {
    name: 'Plumb',
    gives: 'Lead soles, and air held in the bell. Walk on the bottom.',
    opens: 'All that water you have been looking at the top of.',
    fight: 'What lives down there is at home. So, a little, are you.',
    from: 'treadles.divingbell',
    how: 'Your smock has had the buckles for them all along.',
    hour: 10.5,
  },
  bias: {
    name: 'On the Bias',
    gives: 'One more jump, in the air, where there is nothing to jump off.',
    opens: 'The ledge above the one you could reach, all over the world.',
    fight: 'Change your mind on the way down.',
    from: 'crown.roost',
    how: 'The Old Kite leaves a feather longer than you are. You cut it on the slant and sew it in your hat.',
    hour: 7.9,
  },
  unpick: {
    name: 'Unpick',
    gives: 'Undo what was woven: red knots, loose weave, a stay.',
    opens: 'The places that were sewn shut on purpose.',
    fight: 'Armour is only something somebody made.',
    from: 'cards.lastcard',
    how: 'The Reader looks for your card and there is none. Whatever is not in the pattern can take it apart.',
    hour: 12.3,
  },
};
/** Set by events, in the order the story needs them. */
export const flags: Record<string, string> = {
  '#arrived': 'Ravel has come in by the toll arch, and the town has seen the hat.',
  '#caught': 'The dropped stitch has been caught. Act two.',
  '#dyer': 'Master Murrey, first of the Hands, has given up a stay.',
  '#provost': 'So has the Provost.',
  '#treadler': 'So has the Treadler. The water goes down, and the shuttle runs.',
  '#reader': 'So has the Reader.',
  '#row': 'With no stays left the loom takes one step. Everything moves along by a row. Act three.',
  '#truth': 'Ravel has read the names in the Roll.',
  '#kite': 'The Old Kite lets go of the sword-arm.',
  '#end': 'It is finished, or held, or taken down.',
};
/** Heads for the Crook: each changes how striking and plunging work. */
export const heads: Record<string, { name: string; does: string; room: string }> = {
  plain: { name: 'Plain Hook', does: 'Three cuts, middling reach.', room: 'thrums.heap' },
  teasel: { name: 'Teasel Comb', does: 'Quick and short. The fourth cut rakes, and thread comes in twice as fast.', room: 'drifts.sortingloft' },
  gaff: { name: 'Gaff', does: 'Long and straight. Pokes from out of reach; the plunge goes through armour.', room: 'dye.samplebook' },
  weight: { name: 'Loom Weight', does: 'Two slow swings that carry you round. The plunge shakes the floor.', room: 'moth.larder' },
};
