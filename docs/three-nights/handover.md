# Three Nights handover

State on 1 January 2027. Three games came out of one long unattended session. Work stopped at 08:41 when the agents ran out of usage, and was checked and closed out later the same day. Nobody has given player feedback on any of them yet.

| Game | Reference | Play | Read first |
| --- | --- | --- | --- |
| Chimefall | (the) Gnorp Apologue | `#/chimefall` | [brief](../chimefall/north-star.md), [mechanics](../chimefall/mechanics.md), [visual](../chimefall/visual.md) |
| Moltwood | Everything is Crab | `#/moltwood` | [brief](../moltwood/north-star.md), [mechanics](../moltwood/mechanics.md), [visual](../moltwood/visual.md) |
| Lowbeam | Night-Runners Prologue | `#/lowbeam` | [brief](../lowbeam/north-star.md), [research](../lowbeam/research.md), and one guide per area in the same folder |

## Start here next time

1. Play each game for ten minutes and write down what the owner says. Everything so far rests on agents' judgement and automated runs, so this comes before any item below.
2. Then take the unfinished art notes, in the order listed.

## Where the files are

- **In git:** game source, docs, test scripts and [tools/three-nights](../../tools/three-nights).
- **Only on the owner's PC, ignored by git:** `three-nights.local/Arcade/index.html` (offline launcher with all three games), `three-nights.local/Reference.html` (references beside our captures), and the working captures in `chimefall.local`, `moltwood.local` and `lowbeam.local`. The reference media belongs to other people. Keep it out of the repo.

## Where each strand of work stopped

| Strand | State |
| --- | --- |
| Lowbeam, saved replay | Done. **Watch best** on the Nami Pass card replays a personal best after closing the game. |
| Lowbeam, pass sound | Done. The last reported fault, uneven axle thumps in slow replays on 144 Hz screens, is fixed. The final mix was measured but not listened to after that edit. |
| Lowbeam, mountain terrain | Done. Mirror and main views matched the uncut scene. |
| Lowbeam, forest and horizon | Done. |
| Lowbeam, villages and summit | In the game and rendering. Two checks were never finished: whether buildings at the edge of the cockpit mirror disappear (three cases failed, were changed, and need a rerun), and loading the scenery a second time in one session. |
| Lowbeam, photo mode reflections | Fixed. A small difference between repeated stills was being looked at and has no conclusion. |
| Chimefall, art review | Cut off after three findings. One is fixed. No final report exists. |
| Moltwood, art review | Cut off after three findings. Two are fixed. No final report exists. |

## Unfinished art notes

### Chimefall: the bell rests on the gold

When the heap is full its crest reaches the clapper, so strikes stop reading as strikes. In `world.ts` the centre column (x 243) caps at height 48, putting the crest at y 114. `bronze.ts` draws the clapper down to the same row.

Try a shallow, uneven hollow under the clapper with 7 to 10 native pixels of clear fall, pushing the gold out to the shoulders. Keep the total and the earnings unchanged. It works if a late-game phone screenshot shows lip, clapper, shower and crest as separate shapes without zooming.

### Chimefall: late Peals look smaller than early ones

The camera pulls back when the shipyard opens (`scene.ts`, vertical fit 202 to 318). A heap with 18 times more gold then covers less of the screen, and the payout disappears into the sun and the first returning shower.

Try a few larger, dark-edged packets led up the chain into open sky on a delayed arc, then bring back full density underneath. Do not change when rewards land. It works if the late Peal looks bigger than the early Moonrise one at thumbnail size.

### Moltwood: who hit whom

Seed 19 shows it best. Rye, the scarecrow, a mole and a damage number pile up at the collision while red fox lanes heading away draw the eye.

- Fade the scarecrow on contact, as canopies already do.
- Put hit numbers on the free side of Rye's head.
- Reduce the red fill on distant attacks that cannot reach the player. Keep the rail.
- Give a defeated fox a 70 to 100 ms recoil silhouette behind the fruit. At present it turns straight into plums.

It works if someone can point to who hit whom with captions off.

### Fixed from the same reviews

- Chimefall's reduced-motion freight view now keeps the furnace, wagons and signal in frame.
- Moltwood's results card shows who came home on phones as well as desktop.
- Moltwood's Glintsaw stays visible through a counter instead of vanishing and reappearing.

## What was checked at close

- Simulation tests: Chimefall 79, Moltwood 126, Lowbeam 48. All pass.
- Nami Pass in both directions by simulated keyboard, including save, reload, ghost and saved replay. These runs use a fast clock and say nothing about frame rate.
- Chimefall returns, shift reports and freight. Moltwood results, portraits, tide and rescue screens.
- The offline arcade from a moved folder: controls, saves, touch and simulated gamepad. No script errors or outside requests.

## What is not known

- **Whether any of it is fun, or reads clearly to a person.**
- **Smoothness in normal play.** The one real-time Lowbeam recording ran with CPU limits and a screen recorder on, drew about 52 frames a second and had 81 gaps over 48 ms. The GPU timings in the docs are from an RTX 4090. Test uncapped, and on a weaker machine and a real phone.
- **Real controllers and phones.** Both were simulated. Chimefall and Moltwood have no gamepad play in the game itself.

## Commands

Run from the repo root. The offline builds write to the ignored `*.local` folders.

```sh
node --test scripts/test-chimefall.mjs     # likewise moltwood, lowbeam
node scripts/build-chimefall.mjs           # likewise moltwood, lowbeam
node tools/three-nights/lowbeam/ridge-live.mjs check --quick          # add --down for the descent
node tools/three-nights/arcade/build.mjs   # after all three builds
node tools/three-nights/arcade/verify.mjs
```

Browser scripts need Playwright, which the main branch does not list as a dependency. Some Chimefall scripts also start from saves in `chimefall.local`. On the owner's PC, prefix heavy jobs with `./three-nights.local/gentle.exe 3`, which limits CPU and runs one job at a time. The owner asked for the whole machine to stay under 80%. It briefly passed that twice, at 92% and 82%, while the limited job itself read 0%. The cause was not found.

The agents' full conversations are under **Build Three Browser Games** in T3 Code.
