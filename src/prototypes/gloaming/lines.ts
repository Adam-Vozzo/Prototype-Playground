import type { Resident } from '../characters/landing';
import type { SiteKind } from './responses';

type Triplet = [string, string, string];
type Duet = [Resident, Resident, Triplet, Triplet];

// The first resident opens the first exchange, the second opens the next.
// Keep the parts with their speakers regardless of who approaches whom.
const duets: Duet[] = [
  [
    'Vey',
    'Marrow',
    ['A letter came for the bell.', 'Read it to me.', 'It says, “I heard you.”'],
    ['Your bag just struck two.', 'It’s full of last goodbyes.', 'I’ll walk you the rest of the way.'],
  ],
  [
    'Vey',
    'Rook',
    ['All six of them signed this, Rook.', 'What did they put for an address?', '“Last bunk on the left.”'],
    ['Anything from my crew?', 'Just a patch for your coat.', 'Still mothering me, the lot of them.'],
  ],
  [
    'Vey',
    'Sable',
    ['Your admirer’s left no name.', 'Does the paper smell of cloves?', 'I’ll file it under cloves.'],
    ['Do you ever read my fan mail?', 'Only what’s on the outside.', 'I’ll put the good bits there.'],
  ],
  [
    'Vey',
    'Wick',
    ['The moths ate my street map.', 'All of it?', 'They left the way to your house.'],
    ['I left your corner dark.', 'We can manage a little light.', 'I thought you’d like to see the stars.'],
  ],
  [
    'Vey',
    'Brine',
    ['I can’t post a live eel.', 'Write “ribbon” on the box.', 'A ribbon wouldn’t sign for itself.'],
    ['Any chance of a stamp on credit?', 'You still owe me for that eel.', 'That ribbon got there, didn’t it?'],
  ],
  [
    'Vey',
    'Mirren',
    ['Did you order a hatbox full of fog?', 'I ordered pearl grey.', 'Best open it indoors, then.'],
    ['May I borrow one of your quills?', 'I need both to find my way home.', 'I’ll put the bow on you, then.'],
  ],
  [
    'Marrow',
    'Rook',
    ['One bell out in the fog.', 'Any sign of a ship?', 'Just the rope, pulling itself.'],
    ['You rang three times. I ran.', 'Good.', 'Marrow, I was in the bath.'],
  ],
  [
    'Marrow',
    'Sable',
    ['May I come to the Pearl?', 'Of course. Why ask?', 'Last time I stood up, everyone fled.'],
    ['I’ve saved a place for you.', 'Front row?', 'On stage, darling. Bring all six feet.'],
  ],
  [
    'Marrow',
    'Wick',
    ['Will you light the east pier?', 'It sank in June.', 'Someone’s still waiting at the end.'],
    ['A moth’s asleep inside your bell.', 'I know. She’s very small.', 'So that’s why it’s been noon all day.'],
  ],
  [
    'Marrow',
    'Brine',
    ['There’s a knocking in that basket.', 'It’s the crab. Let him finish.', 'He’s asking for a solicitor.'],
    ['Could use you at the stall.', 'For my claws?', 'For the bell. I’m losing my voice.'],
  ],
  [
    'Marrow',
    'Mirren',
    ['No more velvet, please.', 'But it suits you.', 'Nobody heard the last ship come in.'],
    ['Hold still. I need to measure you.', 'All six legs?', 'You asked for spats.'],
  ],
  [
    'Rook',
    'Sable',
    ['The crew still ask for you.', 'Same old song?', 'Aye. Same awful harmony.'],
    ['I know who sends me the cloves.', 'I never sign those letters.', 'You just did.'],
  ],
  [
    'Rook',
    'Wick',
    ['Out of oil?', 'I leave that one dark for the moths.', 'I’ll stand watch there, then.'],
    ['I saw six lights out on the water.', 'Did you see a seventh?', 'Yours. They’re following you.'],
  ],
  [
    'Rook',
    'Brine',
    ['How much for six herring?', 'For your lot? Same as always.', 'I’ll leave the shells on the step.'],
    ['Tell your cook I want my pan back.', 'I’ll ask when the tide turns.', 'And no more barnacles.'],
  ],
  [
    'Rook',
    'Mirren',
    ['I don’t wear hats.', 'I know. Hold still.', 'You’ve put a bow on my hook.'],
    ['The widow wants her veil back.', 'Her husband’s home?', 'His boots are. Still walking about.'],
  ],
  [
    'Sable',
    'Wick',
    ['Could you dim the lamps at ten?', 'For the show?', 'So the shy ones can dance.'],
    ['You missed a step last night.', 'You were watching?', 'I was the one you danced with.'],
  ],
  [
    'Sable',
    'Brine',
    ['Throw roses next time, darling.', 'That was my finest trout.', 'It winked at me, Brine.'],
    ['My bass wants a seat at the Pearl.', 'Can he pay?', 'He knows all the low parts.'],
  ],
  [
    'Sable',
    'Mirren',
    ['I asked for a little drama.', 'Too many feathers?', 'Where’s the rest of the bird?'],
    ['Is that my widow’s hat?', 'I wore it for luck.', 'So did her second husband.'],
  ],
  [
    'Wick',
    'Brine',
    ['Is that fish still keeping time?', 'Aye. Lost a minute, though.', 'Put him nearer the bell.'],
    ['Fancy a herring, Wick?', 'I’m on duty.', 'I’ll hold the lamp. You have a bite.'],
  ],
  [
    'Wick',
    'Mirren',
    ['Mirren, that’s my feather.', 'You dropped it.', 'I was still attached.'],
    ['How do you keep your hat so level?', 'I practise on one leg.', 'Show me. Take my arm.'],
  ],
  [
    'Brine',
    'Mirren',
    ['I asked for a hat that sheds rain.', 'That one does.', 'It’s shedding rain inside.'],
    ['The price is three pearls.', 'Could I pay you in oysters?', 'We’ll open them here.'],
  ],
];

export function exchange(a: Resident, b: Resident, variant: number): { speaker: Resident; text: string }[] {
  const duet = duets.find(([x, y]) => (a === x && b === y) || (a === y && b === x));
  if (!duet) return [];
  const [first, second, opening, reply] = duet;
  const alternate = variant % 2 !== 0;
  const lead = alternate ? second : first;
  const other = alternate ? first : second;
  return (alternate ? reply : opening).map((text, i) => ({ speaker: i === 1 ? other : lead, text }));
}

const asides: Record<Resident, Record<SiteKind, string>> = {
  Vey: {
    post: 'My writing. I haven’t sent it yet.',
    lamp: 'Oh, good. My cousins are in town.',
    fountain: 'A return address. Just this once.',
    garden: 'Careful. That seal’s still warm.',
  },
  Marrow: {
    post: 'Hush. There’s a heartbeat in the seal.',
    lamp: 'One, two… Oh, do hold still.',
    fountain: 'Listen. It rings back.',
    garden: 'Six feet each. Just like me.',
  },
  Rook: {
    post: 'Still smells of tar. Hello, boys.',
    lamp: 'Easy there. Mind your wings.',
    fountain: 'One more supper with the lads.',
    garden: 'That one’s got my skipper’s whiskers.',
  },
  Sable: {
    post: 'Cloves. I knew it.',
    lamp: 'Save a dance for the tall one.',
    fountain: 'Let me hear my mother laugh again.',
    garden: 'Look who’s dressed for the Pearl.',
  },
  Wick: {
    post: 'A bill for the moon. Again.',
    lamp: 'Gently, friends. The glass is hot.',
    fountain: 'One night with every window warm.',
    garden: 'You lot put my lantern to shame.',
  },
  Brine: {
    post: 'There’s my stamp. Where’s the eel?',
    lamp: 'Look at all that lovely bait.',
    fountain: 'I wished for change. Where’s my coin?',
    garden: 'Relax. I’ve already eaten.',
  },
  Mirren: {
    post: 'My ribbon’s wriggling again.',
    lamp: 'Away from the felt, you little devils.',
    fountain: 'One last fitting. He’s lost weight.',
    garden: 'Hold that pose. I’ve got a pencil.',
  },
};

export function reflection(name: Resident, kind: SiteKind): string {
  return asides[name][kind];
}
