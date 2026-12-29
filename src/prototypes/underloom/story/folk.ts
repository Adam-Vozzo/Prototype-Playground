/** The book knows what Ravel has seen or heard, never where somebody is going next. */
import type { Speaker } from '../people/talk';
import type { TalkLine } from '../game/types';
import { hands, type Hand, type Now } from './now';

interface Folk {
  name: string;
  seen: string;
  line: string;
  want(n: Now): string;
  words: Record<string, string>;
}

const nothing = 'There’s nothing you need to do for them just now.';
const drain = 'Pim can climb down the blocked drain because his hands stick to wet walls.';
const help = 'They need you to talk Pim down from the Crown so he can clear the drain.';
const home = (n: Now) => n.is('#treadler') && !n.is('#drained') && !n.flag('pim.down');
const favour = (n: Now, who: Hand, page: string, ask: string) =>
  n.flag('forgiven.' + who) ? nothing : n.flag('refused.' + who) ? 'They’re still waiting to hear the rest.' : n.page(page) ? ask : '';

export const folk: Record<string, Folk> = {
  oakum: {
    name: 'Mother Oakum',
    seen: 'A tortoise carries a stove and kettle on her back.',
    line: 'Mother Oakum runs the kitchen in Selvage and feeds the whole town.',
    want: (n) => n.said('oakum', 'truth') || n.said('oakum', 'news.row') ? 'She wants you to sit down and eat before you go on.'
      : n.said('oakum', 'news.caught') && !n.flag('quillon.sent') ? 'She wants you to ask Quillon in his loft why the loom is stuck.'
      : n.said('oakum', 'first') && !n.is('#caught') ? 'She needs you to catch the loose stitch in the Creel before the tear reaches town.'
      : n.said('oakum', 'news.caught') && !n.is('#row') ? 'She needs you to hold the stitch to keep the tear shut.' : nothing,
    words: {
      first: 'The loom keeps hitting the same row and the cloth is tearing.',
      cut: 'Your thread was cut with a blade.',
      crack: 'The soup and the bed are both free.',
      truth: 'She gathered the loose ends and sewed you back together.',
      nib: 'She’s calling the Nib you brought her Supper.',
      'news.caught': 'The crack in the square closed when you caught the stitch.',
      'news.farthing': 'She served one supper with four spoons.',
      'news.row': 'Everyone has packed, but nobody has left town.',
      farthing: 'Farthing went to look for a button and missed supper.',
      beaten: 'You can hide under a shelf when the loom strikes.',
      wrist: 'You are still holding the thread even when you forget it’s there.',
      'next-grub': 'The Case-Makers in Mothwood can teach you to climb walls.',
      'next-vinegar': 'The washing smells of vinegar from the Dyeworks.',
      'next-sheet': 'The list in the Roll tells you where you came from.',
    },
  },
  quillon: {
    name: 'Quillon Tace',
    seen: 'A stick insect wears several pairs of spectacles.',
    line: 'Quillon keeps a written record of what happens in Selvage.',
    want: (n) => n.flag('quillon.sent') && n.hands < 4 ? 'He wants you to ask the ' + (n.hands ? 'remaining ' : 'four ') + 'people holding the loom still to let go.'
      : n.said('quillon', 'home') && !n.save.doors['cr-hoist'] ? 'He wants you to start the Selvage hoist so he can ride home.'
      : n.said('quillon', 'lens') && !n.flag('quillon.sent') ? 'He’d like to see your map once you’ve copied the ones on the noticeboards.' : nothing,
    words: {
      first: 'Your map shows the places you’ve seen for yourself.',
      four: 'Four people are holding the loom still on purpose.',
      lens: 'Keep the Lens on something until you’ve got more than its name.',
      truth: 'A thrum is a piece of thread left behind when the cloth is cut away.',
      home: 'There’s a hoist back to Selvage further up the Creel.',
      'readings-done': 'He has the three readings you took with the Lens.',
      cut: 'If the loom finishes, everyone goes with the cloth.',
      reading: 'He’s reading aloud to the Reader.',
      'next-wood': 'The Case-Makers in Mothwood can teach you to climb walls.',
      'next-pedals': 'The two pedals used to take turns.',
      'next-cliff': 'The cliff that flutters is made of cards.',
    },
  },
  threes: {
    name: "The Ha'penny Three", seen: 'Several pairs of eyes peer out of a single coat.',
    line: 'The Ha’penny Three share a coat, a shop and a single name.',
    want: (n) => n.said('threes', 'first') ? 'They want lint in exchange for the things on their tray.' : nothing,
    words: {
      first: 'The little things on their tray help you when you wear them.',
      'first-two': 'They still insist there is only one merchant.',
      penny: 'Farthing is back in the coat with the others.',
      four: 'Their new coat is warm, if a little long.',
      'news.caught': 'They put up bunting to welcome you back.',
      'news.provost': 'People are singing again and the Three have put their prices up.',
      slept: 'You settled their bet about sleeping in the mill.',
    },
  },
  hob: {
    name: 'Sexton Hob', seen: 'A figure with a mended bell for a head wears a shawl.',
    line: 'Hob used to keep people quiet in the Harness and now looks after the goods gate.',
    want: (n) => n.flag('hob.comes') && !n.is('#provost') ? 'He wants you to go ahead of him to the Provost’s court.'
      : n.said('hob', 'door') && !n.is('#tuned') ? 'He needs you to quiet all four sounds in the Tuning Room to open the court.'
      : n.said('hob', 'news.caught') && !n.is('#provost') ? 'He’d like company on the way back to the Harness.' : nothing,
    words: {
      first: 'He minds the gate where goods come in from the Creel.',
      come: 'He walked out during supper without telling anyone why.',
      door: 'The fourth sound comes from a sleeping Beadle who hums on his back.',
      wants: 'The Provost rings every warning by hand and needs a rest.',
      'news.caught': 'He would go back to the Harness if somebody went with him.',
      court: 'He has taken a turn at ringing the bell.',
      'next-scissors': 'He hears scissors snipping at the top of the Creel.',
      'gate-now': 'He left the lever down so everyone could reach it.',
    },
  },
  wray: {
    name: 'Teasel Wray', seen: 'A mole in a wool coat carries two combs.',
    line: 'Teasel Wray combs the woolly creatures called Fleeces in the Drifts.',
    want: (n) => n.said('wray', 'sixth') && !n.flag('sixth.home') ? 'She wants you to call the sixth Fleece home with a small bell on the Walk.' : nothing,
    words: {
      first: 'She knows each Fleece by what it complains about.',
      sixth: 'Five of the six Fleeces come when she calls.',
      'sixth-home': 'All six Fleeces are home again.',
      'pin-back': 'She lent you a pin to stand on.',
      carder: 'The wind has stopped in the Drifts.',
    },
  },
  pim: {
    name: 'Pim Latchet', seen: 'A little tree frog carries a plank on his back.',
    line: 'Pim is a tree frog who climbs towers for a living.',
    want: (n) => n.flag('pim.down') ? nothing
      : n.said('pim', 'flooded') ? 'He could clear the drain in Selvage, if you talk him down from the Crown one foot at a time.'
      : n.said('pim', 'loft') || n.said('pim', 'why') || n.said('pim', 'wet') || n.said('pim', 'down') ? 'He wants to climb down by himself, with you talking him through it one foot at a time.'
      : n.said('pim', 'racks') && !n.said('pim', 'stair') ? 'He wants the ledge to himself because it can only hold one.' : nothing,
    words: {
      racks: 'He wants to stand on the very top of the loom.',
      stair: 'Jump from wall to wall to get up the Crown Stair.',
      loft: 'He got to the loft by himself and now he can’t climb down.',
      wet: drain, why: 'Every time he climbed up, someone else brought him down.',
      down: 'He wants to learn how to climb down by himself.',
      town: 'He climbed all the way down by himself.',
      drain: 'He likes sitting beside the drain to hear it gurgle.',
      rain: 'He held his hand out in the rain for an hour.',
      mum: 'His mum knows he’s safe and has put him to work.',
      up: 'Wait for the wind to stop before you jump.',
      plank: 'The plank gives him somewhere to sit wherever he climbs.',
    },
  },
  madder: {
    name: 'Madder', seen: 'A young hare wears an apron spattered with dye.',
    line: 'Madder is a hare learning to dye cloth.',
    want: (n) => n.said('madder', 'first') && !n.flag('madder.done') ? 'Madder wants to compare the colour of your scarf with their fur.' : nothing,
    words: {
      first: 'Madder is named after a red dye.',
      dipped: 'Madder is dyeing the awnings in every colour people asked for.',
      striped: 'Madder tried every colour at once and came out striped.',
      'next-black': 'There are lamps in the black water below the square.',
      done: 'Red followed by blue made the brown Madder wanted.',
    },
  },
  farthing: {
    name: 'Farthing', seen: 'A small creature has a notch in the brim of its hat.',
    line: 'Farthing is the little Nib with a notch in their hat.',
    want: (n) => n.is('#farthing') ? nothing : n.said('farthing', 'cup') ? 'Farthing wants you to lift the cup.'
      : n.said('farthing', 'first') && !n.is('#arrived') ? 'Farthing wants to lead you up to town.' : nothing,
    words: {
      first: 'The list says to bring someone in a bell hat up to town for soup.',
      'other-side': 'The other side of the list says to find a button.',
      who: 'Farthing mimed stirring a pot to tell you a cook sent them.',
      cup: 'Farthing kicked the cup and looked from your boots to the Tatter.',
      name: 'The label in the hat says to return Farthing to the coat.',
      where: 'Farthing pointed up towards town.',
    },
  },
  snell: {
    name: 'Mr Snell', seen: 'A tall man in grey wears a hat and gloves.',
    line: 'Mr Snell is the tall man in grey who spoke to you about the last row.',
    want: (n) => n.is('#finisher') ? 'He wants you to decide what happens to the cloth at the last hook.'
      : n.flag('scene.snell.fell') ? 'He wants your permission to finish the cloth.'
      : n.is('#row') ? 'He wants to cut the finished cloth off the loom.'
      : n.said('snell', 'still-here') || n.said('snell', 'office') || n.flag('scene.snell.office')
        ? n.hands === 4 ? 'He wants you to let go of your stitch in the Core so the loom can move.' : 'He wants you to ask the others to let go before you go to the Core.'
      : n.said('snell', 'box') ? 'He asked whether you would finish the cloth or leave it to wear through.' : nothing,
    words: {
      box: 'He cut the stitch hoping the four would let go to catch it.',
      bench: 'Mr Snell found no record of anyone drowning in the dyer’s street.',
      chapel: 'He kept the Treadler company at the Last Pedal.',
      office: 'Your file is empty, so he can’t say what will happen to you.',
      'still-here': 'All four have let go and only you are holding on.',
      cut: 'He cut the stitch hoping the four would let go to catch it.',
      'cut-me': 'He cut your thread without waiting for an answer.',
      job: 'He cuts the cloth off the loom when a world is finished.',
      finish: 'He cuts each finished cloth from the loom so the next one can begin.',
    },
  },
  murrey: {
    name: 'Master Murrey', seen: 'An enormous badger stirs a vat of dye.',
    line: 'Master Murrey is the dyer who put out the fires to stop the loom.',
    want: (n) => !n.is('#dyer') ? 'He wants you to leave him to his stirring.'
      : favour(n, 'murrey', 'tide', 'He wants to know if anyone survived the flood at the blue door.') || 'He’s afraid to hear what happened to his street.',
    words: { before: 'He thinks the blue dye drowned his neighbours.', released: 'The pumps are draining his street and you can walk along it now.', after: 'He still reaches for the paddle out of habit.', note: 'He thought everyone in his street had drowned.', kettle: 'He went home and put the kettle on.' },
  },
  provost: {
    name: 'The Provost', seen: 'A huge bell wears a chain of office.',
    line: 'The Provost guards the strings that move the loom.',
    want: (n) => !n.is('#provost') ? 'The Provost wants silence to hear if a string moves.'
      : favour(n, 'provost', 'stopped', 'The Provost wants to hear what Mrs Ott wrote.') || (!n.is('#reader') ? 'The Provost wants you to ring the bell at the door to the Reader.' : nothing),
    words: { before: 'The Provost keeps the strings still so the loom can’t move.', released: 'The bells told people when to hide from the loom.', after: 'You can walk normally in the court again.', letter: 'The Provost rang the warning as early as possible.', nicer: 'Hob softened the bell with a sock.', hour: 'The Provost would like an hour of silence.' },
  },
  treadler: {
    name: 'The Treadler', seen: 'An enormous woman sits on a pedal with a hand over her mouth.',
    line: 'The Treadler is the woman who held down the last pedal of the loom.',
    want: (n) => !n.is('#treadler') ? 'She wants you to leave the pedal down.'
      : favour(n, 'treadler', 'lowroad', 'She wants to hear about the flower that survived on the Low Road.') || 'She wants to know if the people in her street got out.',
    words: { before: 'She shook her head without taking her hand from her mouth.', released: 'She let the river in to stop the loom from finishing the cloth.', after: 'She’s been swimming since she let go of the pedal.', show: 'She won the flower show twenty-nine times before the flood.', tail: 'She mistook her tail for legs that had gone to sleep.' },
  },
  reader: {
    name: 'The Reader', seen: 'A thin figure has a card in each hand.',
    line: 'The Reader reads out the cards that tell the loom what happens next.',
    want: (n) => !n.is('#reader') ? 'The Reader wants to leave the last card unread.'
      : favour(n, 'reader', 'misfile', 'The Reader wants to know what you found on the folded cards.') || 'The Reader wants you to look at the back of the last card on the wall.',
    words: { before: 'The loom will move again if the Reader reads the last card.', released: 'There is no card for you because you aren’t part of the pattern.', after: 'The Reader has to wait to see what you do now.', corners: 'Skipping some cards saved the people named on them.', stay: 'The Reader stopped the loom by hiding the last card.', now: 'For once the Reader doesn’t know what will happen next.' },
  },
};

const errands: Partial<Record<Speaker, [string, string]>> = {
  oakum: ['live-nib', 'She’d like a live, unharmed Nib from the Thrums for company.'],
  quillon: ['three-readings', 'He wants you to study three different things with the Lens.'],
  threes: ['sleep-beat', 'They want you to sleep in the Buried Mill to settle their bet.'],
  hob: ['one-toll-off', 'He needs you to hold the fourth bell still in the net under the east rail.'],
};

export const arenas: Record<Hand, string> = { murrey: 'dye.redroom', provost: 'harness.court', treadler: 'treadles.foot', reader: 'cards.reading' };
export function met(n: Now, who: string) {
  return !!n.met(who) || !!n.flag('scene.' + who + '.before') || (who in hands && n.is(hands[who as Hand])) ||
    (who === 'snell' && (n.flag('scene.snell.hat') || n.flag('scene.snell.office') || n.flag('scene.snell.fell') || n.is('#finisher')));
}

/** Leave idle chatter alone. Record an answer when delivered, never while listing questions. */
export function remember(n: Now, who: string, topic: string, lines: TalkLine[]) {
  const tail = lines.at(-1);
  if (!tail) return lines;
  const sentence = !tail.choices && !tail.text.startsWith('(') && tail.text.match(/[^.!?]+[.!?]/g)?.at(-1)?.trim();
  const note = recollection(n, who, topic) ?? (sentence && '“' + sentence + '”');
  if (!note) return lines;
  return [...lines.slice(0, -1), {
    ...tail,
    run(game) {
      tail.run?.(game);
      ((game.save.story ??= {}).words ??= {})[who] = note;
    },
  } satisfies TalkLine];
}

function recollection(n: Now, who: string, topic: string) {
  if (topic === 'wash' || topic === 'wash-ask') return drain;
  if (topic === 'news.treadler') return n.is('#drained') ? 'Pim cleared the drain and the water went down.' : 'The square flooded because the drain was blocked.';
  if (topic === 'first' && who === 'oakum' && n.is('#caught')) return 'She sent for you because a loose stitch was tearing its way towards town.';
  return folk[who]?.words[topic];
}

export function account(n: Now, who: string) {
  const f = folk[who], said = (id: string) => n.said(who, id);
  const giant = who in hands, done = giant && n.is(hands[who as Hand]);
  const seen = !n.met(who) && !giant && !(who === 'snell' && (n.flag('scene.snell.office') || n.flag('scene.snell.fell') || n.is('#finisher')));
  if (seen) return { line: f.seen, want: 'No request yet.', last: who === 'snell' && n.flag('scene.snell.hat') ? 'He raised his hat across the gap in the Creel.' : 'You haven’t spoken yet.' };
  let line = f.line, want = f.want(n);
  // Old saves keep the first occurrence of each exchange in insertion order.
  const prefix = 'said.' + who + '.';
  let last = n.save.story?.words?.[who];
  if (!last) {
    for (const key of Object.keys(n.save.flags).reverse()) {
      if (key.startsWith(prefix) && n.flag(key) && (last = recollection(n, who, key.slice(prefix.length)))) break;
    }
  }
  if (giant) {
    last ??= f.words[done ? 'released' : 'before'];
    if (who === 'treadler' && !done) line = f.seen;
    if (n.flag('forgiven.' + who) && !said('kettle') && !said('nicer') && !said('up') && !said('own')) {
      last = { murrey: 'He knows his neighbours got out and wants to know if there’s still soup.', provost: 'The Provost will try a gentler note for Elsie.', treadler: 'She’s glad one flower survived under a jam jar.', reader: 'The Reader let people live by skipping their cards.' }[who as Hand];
    }
  }
  if (who === 'snell') {
    if (said('box') || said('bench') || said('chapel') || n.flag('scene.snell.measure') || n.flag('scene.snell.office') || said('finish') || n.is('#finisher') || n.flag('scene.snell.fell')) line = 'Mr Snell cuts finished worlds off the loom.';
    else if (!said('box')) line = 'Mr Snell is the tall man in grey gloves.';
    if (n.is('#finisher')) last = 'He left the choice to you at the last hook.';
    else if (n.flag('scene.snell.fell')) last = 'He wants to cut the cloth now, while you still have a chance to stop him.';
    else if (n.flag('scene.snell.office') && !said('office')) last = 'He cut the stitch, but you caught it before the four could let go.';
    else if (n.flag('scene.snell.measure') && !said('box') && !said('bench') && !said('chapel') && !said('office')) last = 'He measured you, and kept you a place on the roll beside Mother Oakum.';
  }
  if (who === 'pim' && n.flag('pim.down') && !said('town')) last = n.is('#drained') ? 'He climbed down and pulled a hat out of the drain.' : 'He decided to go first and talk you down too.';
  if (home(n) && (said('wash') || said('wash-ask') || said('news.treadler'))) want = help;
  const job = errands[who as Speaker];
  if (job && n.job(job[0]) === 'open') want = job[1];
  if (job && n.job(job[0]) === 'done') want = 'They have a reward waiting for you.';
  return { line, want, last: last ?? 'You haven’t heard the rest of their story yet.' };
}
