/**
 * Every single sound, by the name the game calls. `<species>.<what>`, `hero.*`, `get.*`, `step-*`, `door.*`, `lift.*`, `water.*`, `loom.*`, `shuttle.*`,
 * `bell.*`, `moment.*`, `talk-*`, `ui-*`. Unknown names are silence. List them with loudness and length: node tools/underloom/listen.mjs bank
 *
 * Thirty animals. Each has .idle .alert .tell .hurt .death, and what only it does:
 *   nib .thanks · shuttlejaw .roar .bite .drag · snips .snip .steal · heddle .string .step · beadle .ring .step .slam · tangle .grip* .letgo ·
 *   fleece .step .rise .bleat · teasel .roll* .stick · ermine .swim* .burst · quill .knock .swap .scuttle · spinner .feel .lay .mend ·
 *   shears .wings .grab .drop · mordant .spit .spark .slick .rinse · kermes .pop · scald .fill* .burst .rain · grub .chew* .build .crack ·
 *   moth .flutter* .dust · tatter .talk .trade .offend · linkman .step .lamp* .out · verger .lamp .tut .conduct · chorister .sing .choir* · glim .turn ·
 *   eel .charge* .shock · pike .pass .lunge · deckle .fold .tear .step · punch .stamp .jam · kite .string .flap .cry · filament .tick .strike ·
 *   bristletail .eat* .scuttle · rubbing .step .turn .ask            (* a loop: sound.loop)
 *
 * A tell is known by its shape before its pitch, so no two are built alike: some speed up, some slow down, some stop. How long each takes, in
 * seconds; the blow comes at the end:
 *   shuttlejaw  wooden clicks speeding up, climbing   0.45     beadle      four clanks of chain, even, going up  0.75
 *   snips       one blade opens, then nothing         0.45     heddle      wood leans, a string lets go, quiet    0.90
 *   tangle      a rope creaking slower, tighter       0.70     fleece      two snorts and a hoof                 0.80
 *   teasel      a rattle that only gets thicker       0.55     ermine      a hiss that sinks, then dead still    0.60
 *   quill       knock . knock-knock                   0.60     spinner     one string shaken, sliding up         0.60
 *   shears      blades part, ring, one is drawn       0.70     mordant     three gulps, each bigger              0.65
 *   kermes      a swelling and a pop                  0.40     scald       a kettle coming to the boil           0.70
 *   grub        clack, clack, spit                    0.60     moth        seven wingbeats, slower and nearer    0.60
 *   tatter      a needle out of a sleeve, in snags    0.60     linkman     a lamp's hum sinking, civilly         0.90
 *   verger      a shutter, and light pouring out      0.65     chorister   its note in two breaths               0.60
 *   glim        a shower of sparks, downward          0.40     eel         mains hum in five steps up            0.70
 *   pike        the floor drops, a jaw creaks open    0.90     deckle      fold . fold fold                      0.55
 *   punch       tick tick tick, and a stamp drawn up  0.60     kite        a rope hums, stops, the sail cracks   0.75
 *   filament    three zaps, each longer               0.55     bristletail a file, there and back                0.55
 *   rubbing     half a step behind you, a breath in   0.70     nib         stamps twice, tiny                    0.30
 *
 * The great opponents are `boss.<id>.*` in foes.ts, foes2.ts and foes3.ts, tuned in dials.ts: .wake .hurt .armour .down .turn .end .settle and one warning to a move, named after the move and as long as it.
 * Their gestures mean the same whoever makes them (warn.ts): a slide up, jump; a fluttering slide down, duck; knocks closing up, get away; a breath filling,
 * get behind it; two notes becoming one, come in close; a tock and a shiver, strike now.
 * What a blow sounds like when it lands is `blow.<stuff>.<how>` (blows.ts), for all of them already.
 */
import { blows } from './blows.ts';
import { chinaBank } from './china.ts';
import { fauna1 } from './fauna1.ts';
import { fauna2 } from './fauna2.ts';
import { fauna3 } from './fauna3.ts';
import { foes } from './foes.ts';
import { foes2 } from './foes2.ts';
import { foes3 } from './foes3.ts';
import { heroBank } from './hero.ts';
import { hourBank } from './hour.ts';
import { lifeBank } from './life.ts';
import { peopleBank, uiBank } from './people.ts';
import { worldBank } from './world.ts';
import type { Shelf } from './kit.ts';

export const bank: Shelf = { ...heroBank, ...fauna1, ...fauna2, ...fauna3, ...foes, ...foes2, ...foes3, ...blows, ...chinaBank, ...hourBank, ...worldBank, ...lifeBank, ...peopleBank, ...uiBank };
/** What the prototype called some of them. */
for (const [was, now] of Object.entries({
  'nib-squeak': 'nib.idle', 'nib-alarm': 'nib.alert', 'jaw-hiss': 'shuttlejaw.alert', 'jaw-open': 'shuttlejaw.tell', 'jaw-bite': 'shuttlejaw.bite', 'jaw-roar': 'shuttlejaw.roar',
  'snips-snip': 'snips.snip', 'snips-screech': 'snips.alert', 'heddle-string': 'heddle.string', 'heddle-step': 'heddle.step', 'beadle-step': 'beadle.step', 'beadle-ring': 'beadle.ring', 'beadle-slam': 'beadle.slam',
}))
  bank[was] = bank[now];
