# Handover: story (every word said or written, and when)

## What this is
Everybody's lines, the found pages, scripted scenes, opening and endings, errands, shops, rumours, what is said on waking. Paths from `src/prototypes/underloom/`. What happened is in `docs/underloom/world.md`, who people are in `docs/underloom/cast.md`.
- **Who is where:** `story/where.ts`. Rooms call `person(room, 'pim', at)`; it puts them there if the story says so, else nobody.
- **What may be asked about a save:** `story/now.ts`. **What stops being true:** `story/truth.ts` (idle lines and barks are held against it).
- **Lines:** `people/lines.ts` (Oakum, Quillon, the Three, Hob), `story/voices/*` (the rest, and later lines for the town), `story/strangers.ts` (whoever comes far too early or late), `story/bouts.ts` (second fights), `story/gossip.ts`, `story/heard.ts`, `story/rumours.ts`, `story/next.ts` (what the town has noticed of the next place on the main road, stage by stage, and which stages are quiet on purpose).
- **Scenes:** `story/scenes/*`, run by `director.ts` (`Stage`: shot, frame, caption, wait, travel), drawn by `screen.ts`; `story/last.ts` is the live half of the last six rooms and `kite`.
- **The water:** `flood` and `pim.drain` in `story/scenes/flood.ts`, begun by `rises(room)` in `treadles.foot` and `falls(room)` in `crown.loft` (`story/tide.ts`). `wet(n)` in `voices/pim.ts` is true for as long as the town is under water and he is still up there: the town, the choice at the end, the ending `hold` and the names go by it. Seen with `film.mjs flood --room treadles.foot`, tried with `checks/flood.js`.
- **Between two places in one scene** `s.travel` waits in the dark until the next room has stood for a moment (`world.stood`) and two pictures of it have been drawn. Black for 0.4 to 0.5 s. While a scene is away the save keeps the room the hero is in, not the one in the picture (`stood` in the director), so a closed tab wakes where one was.
- **Mr Snell at Vent Foot** (`snell.measure`): between the four, on the way to the Dyer, he measures the hero for the roll. Plays by itself within 3.6 m of his mark, once; then he is gone. His act for it is `height` (`people/snell.ts`): the tape hangs from one hand to the floor, whatever the floor is. Once the Dyer has let go he no longer comes there.
- `story/pages.ts`, `story/epitaphs.ts`, `story/notes.ts`; `sim/errands.ts` + `commissions.ts`, `sim/shop.ts`. Models and acting in `people/` are not mine.

## Where it stands (25 December)
| | In the game | How I know |
| --- | --- | --- |
| Conversations | 13 voices, and the Three in 11 disguises | `orders.mjs --n 200`: 82,827 talks, 1,750 different lines, 0 that never end, 0 said when not so |
| Pages | all 37 of the plan | read in Node; not picked up one by one in their rooms |
| Errands | 20, four slips at a time, each leaves a visible change | taken and paid in Node; not each played through with the hero |
| Rumours | 113 lines | `hearsay.mjs --n 20`: asked 573 times, 8 times nobody knew anything |
| Opening | dark, flight, snip, waking in the Heap | filmed in one go. The three captions over the dark bells came after that: **not seen** |
| Endings | hold, finish, tie; then names; then back on the last row | each filmed to the end in the real room; skip tried in `tie`; phone looked at for one caption and the names |
| Mr Snell | hat, box, bench, chapel, office, Fell | office and Fell filmed in their rooms; the other four only as talk |
| The four Hands, before and after | all wired, forgiving or not | talk in Node; not filmed with the finished arenas |
| Shops | 11 stalls, 23 things, one of each, one price | town by `checks/people.js`; the others only listed |
| Waking lines | 136 | said in Node; which one comes is by what killed you (`sim/rest.ts` asks) |

Not in, or not right:
- `stillness` in `story/notes.ts`: twelve ideas for what comes out when you stand still. No room uses them yet.
- `notes` in the same file: `door-web`, `door-spinner`, `last-coat`. Written for the Lens; no room calls `r.read` with them.
- Names with reduced motion switched on: never looked at.
- `tie` came up 4 times in 200 random games. That is meant: it needs Farthing home, all four forgiven, Pim down, the sixth Fleece home (`canTie`).
- All the text has been read through once in full, not twice.

## What I was in the middle of
1. Film the opening again, for the captions over the bells: do they fight with the title?
2. Second read of everything with `text.mjs`, only to cut.
3. Film `murrey.after`, `provost.after`, `reader.after` in their finished arenas: the forgiving is the heart of the game and I have only read it. (The Treadler's is filmed, 27 December: at her ear, letting go, and the forgiving in the pool. Her hand stays on her mouth until the words take it away: `told` in `bosses/treadler.ts`.)
4. Give rooms the `stillness` ideas, one each, with whoever builds the room.
5. An idea not decided: the dyer's No. 611, "the Colour of What Is Outside", might turn out to be called Morning, and be the sky of the tie-off. Nobody should say so aloud.

## How to work on it
- `node tools/underloom/story/orders.mjs --n 40` (17 s): plays 40 orders and holds every line against what was so. Run it after any change to a line. `--facts oakum` prints her lines with what was true each time.
- `node tools/underloom/story/hearsay.mjs --n 20`: what somebody stuck would hear. `node tools/underloom/story/text.mjs snell` prints his words; without a name, all 34,783.
- `node tools/underloom/story/film.mjs kite --room crown.roost --out out/kite`: films a scene in its room as a sheet of frames with the words. Also `opening --room none`, `endings --room reed.fell`. One to five minutes.
- `node tools/underloom/shot.mjs --room selvage.town --hud --blind --script tools/underloom/checks/people.js --query "part=1/2"`, then `2/2`: talk in the real page. Last: 0 wrong of 19, 0 of 12.
- The same with `checks/next.js` (1.5 minutes): every line of `story/next.ts` heard once at its stage, also the ones called after one. Last: 0 wrong of 39.
- `asides` on a voice: what is worth hearing and not worth standing for. One is called over the shoulder after each talk, as one walks off; then the `next` line that was held back. In tools: `converse()` gives them as `parting()`. The first talks in the town are 13 speeches with them and were 26 (Three 4, Oakum 3, Quillon 3, Hob 3). **Put a new worry there, not into the first talk.**

## The voice
A plain fact, then an odd one. Funny because it is exact. British spelling, no em dashes, no symbols.
- **Count things.** "Cords, 400. Weights hung, 399."
- **Let the odd thing be practical.** "It is on the shelf by the flue, talking."
- **In sad places say less, and about something small.** Snell: "I only wish it held."
- **Everybody wants something, and it isn't the hero's errand.** Pim: "I'm not stuck, if that's what you're thinking. I'm having a look at it."
- **On the main road, say it plainly:** `docs/underloom/plain.md` is the rule and the measure. Done by it so far: from waking to the first tools, the Run, Quillon on the four, and the four Hands with Hob and Madder. **Not yet:** Mr Snell's meetings and scenes, the Roll and the Core, his fight, the last row and its three endings, and the wording of `story/next.ts`. The first line is the fact, the last says what now, with a place one can see. Rumours, pages and small talk may still name only what can be seen, heard or smelled of a place.
- **Say only what this save knows.** The four Hands fall in any order; put a `when` on it, or a rule in `truth.ts`.
- **Each voice has one habit.** Oakum feeds. Quillon knows the date. The Three are "ourself". Hob is brief and kind. Wray shouts. Madder says sorry and names colours. Snell is courteous, tired and never lies. The Provost is plural; the Treadler has one breath a sentence, and is wrong about herself (she thinks she held her breath, and that her legs have gone to sleep); the Reader answers before you ask; Murrey talks in recipes.
- **Tatters, Dam Tinea and the Old Kite have no words.** A caption says what they do.

## Learnt the hard way
- A scene that finds nobody there must `return false`, or it counts as seen and is lost. `scene().play()` waits for `who.settle()`.
- After `s.travel`, set the first shot in its callback, or the old picture shows for a moment.
- `s.frame(e)` stands in front of a face at its own height: right for people, wrong for anything in the air. For the Kite the camera stays on the roof and looks up, within 11 m: further off it is among the timbers.
- Load `people/lines.ts` before `sim/errands.ts` in Node: they import each other in a ring.
- Checks must send keyup as well as keydown, or `input.blocked` stays on. Hob won't speak twice within 26 s.
- Interacts with others: `areas/dream/opening.ts` and the scene `wake` are the hero's; `bosses/index.ts` offers second fights and `bouts.ts` words them; `ui/` hides itself while the root has `is-scene`.

## Against the bar (worst first)
1. Forgiving a Hand has not been judged as a picture. It should be the best minute of each region.
2. The Kite's scene has three plain shots of something large against grey; it lets go in words more than in movement.
3. In the tie-off people stand and hold out an end; each should do it in their own way (`helped` in `where.ts` says what each holds, and nobody holds it yet).
4. The visible change after each errand (built by whoever had the town) has not been looked at by the writer, one by one.
5. 34,783 words is a lot for a game that shows rather than tells. Cutting will help more than adding.
