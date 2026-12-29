/** What Ravel learns. The first comes first and the last comes last; in between, any order (`node tools/underloom/plan/wander.mjs`). Data only. */
export interface StitchPlan {
  name: string;
  /** One line for the moment you get it. */
  gives: string;
  /** Said with it: the one place it lets one go, by name. True whenever it is found. */
  leads: string;
  /** What locks it opens, as you'd see them. */
  opens: string;
  /** Its use in a fight. */
  fight: string;
  from: string;
  /** Who or what teaches it, and how. */
  how: string;
  /** Hours in, for the middle one of 300 players who go where they like. Anybody's may be hours either side. */
  hour: number;
}
/** Known from the first minute: run, sprint, jump, ledges, strike, plunge, mend, lens, crouch, eat, carry and throw. */
export const stitches: Record<string, StitchPlan> = {
  running: {
    name: 'Running Stitch',
    gives: 'Dash, on the ground and once in the air.',
    leads: 'It bursts packed lint, like the wall across the road to the town.',
    opens: 'Gaps a jump will not cross, slots too low to walk under, and walls of packed lint, which burst.',
    fight: 'Through a blow instead of away from it.',
    from: 'thrums.knot',
    how: 'The Snarl was tied round it. When the knot comes undone the loose end jumps, and so do you.',
    hour: 0.4,
  },
  tacking: {
    name: 'Tacking',
    gives: 'A pin to throw. It sticks in soft things, and holds you.',
    leads: 'Through a wheel, it stops the stair in the Creel from sinking.',
    opens: 'Cork and cloth walls, far-off catches, gears that only need something put through them.',
    fight: 'Hurts from a distance, and nails small things down.',
    from: 'drifts.fold',
    how: 'Teasel Wray takes the long pin out of her own hat, and tells you it is a loan.',
    hour: 2.8,
  },
  catch: {
    name: 'Catch Stitch',
    gives: 'Throw your thread at a ring, and swing on it or fly to it.',
    leads: 'There are rings over the roofs of the town, and they go a long way up.',
    opens: 'Anchor rings, everywhere. You have been walking under them since you woke up.',
    fight: 'You arrive before you are expected.',
    from: 'creel.run',
    how: 'The dropped stitch comes past, climbing. You put out the Crook and catch it, and it teaches you by pulling.',
    hour: 7,
  },
  ladder: {
    name: 'Ladder Stitch',
    gives: 'Hold on to a wall, and jump from one to the next.',
    leads: 'It gets you up chimneys. With it goes a pin, which Teasel Wray lends. She lives in the Drifts.',
    opens: 'Shafts, chimneys, and the insides of folds.',
    fight: 'The wall is behind you on purpose now.',
    from: 'moth.casemakers',
    how: 'A grub the size of a dog shows you, by doing it badly.',
    hour: 3.3,
  },
  wick: {
    name: 'Lampwick',
    gives: 'A flame on your hook. It burns webs and melts wax.',
    leads: 'Past the red vat, the way on is shut with wax.',
    opens: 'Webs, wax plugs, cold rooms and dark ones.',
    fight: 'Strikes set light to what burns. Some animals will not come near; others come from miles away.',
    from: 'dye.boiler',
    how: 'The boiler has been kept in, at a very low flame, by nobody. You take a light from it.',
    hour: 9.6,
  },
  bell: {
    name: 'The Bell',
    gives: 'Hang under your bell. You fall slowly, and rising air lifts you.',
    leads: 'Through the arch here the air goes up, to a room that hums.',
    opens: 'Long gaps and rising air.',
    fight: 'Time to think, straight up.',
    from: 'harness.bellmaker',
    how: 'The bell-maker has been dead a good while but left your hat on the ticket: one crack, mend while you wait.',
    hour: 7.3,
  },
  toll: {
    name: 'Small Toll',
    gives: 'Ring your own bell. Glass breaks, and Beadles stand aside.',
    leads: 'So does a door near here, with a bell for an ear.',
    opens: 'Glass, bell-locks, and Beadles, who stand aside for the office if not for you.',
    fight: 'A ring of sound that stops whatever is in mid-leap.',
    from: 'harness.court',
    how: 'The Provost hands you the clapper out of their own head.',
    hour: 10.7,
  },
  plumb: {
    name: 'Plumb',
    gives: 'Lead soles, and air in your bell. Walk under water.',
    leads: 'The drowned street goes on down from here.',
    opens: 'All that water you have been looking at the top of.',
    fight: 'What lives down there is at home. So, a little, are you.',
    from: 'treadles.divingbell',
    how: 'Your smock has had the buckles for them all along.',
    hour: 5.5,
  },
  bias: {
    name: 'On the Bias',
    gives: 'Turn once in the air, and all your speed goes the way you point.',
    leads: 'There is a mast on this roof that nothing else will reach.',
    opens: 'Whatever is too far, too high, and has a long drop in front of it.',
    fight: 'Fall on one thing and arrive at another.',
    from: 'crown.roost',
    how: 'The Old Kite leaves a feather longer than you are. Cloth cut on the slant gives. Sewn in your hat, so does the air.',
    hour: 11.5,
  },
  unpick: {
    name: 'Unpick',
    gives: 'Undo what somebody sewed shut in red.',
    leads: 'There is a door like that in this room.',
    opens: 'The places that were sewn shut on purpose.',
    fight: 'Armour is only something somebody made.',
    from: 'cards.lastcard',
    how: 'The Reader looks for your card and there is none. Whatever is not in the pattern can take it apart.',
    hour: 13.6,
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
  gaff: { name: 'Gaff', does: 'Long and straight. Pokes from out of reach; the plunge goes through armour.', room: 'creel.crabshelf' },
  weight: { name: 'Loom Weight', does: 'Two slow swings that carry you round. The plunge shakes the floor, and goes through old china.', room: 'moth.larder' },
};
