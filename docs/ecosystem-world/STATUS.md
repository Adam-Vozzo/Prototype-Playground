# Ebblight: build status

The single source of truth for the build loop. Read this first every round; update it last.

## What this is

**Ebblight** (working title, `src/prototypes/ebblight/`) is an original pixel ecosystem game for the
Prototype Playground: a drowned waterworks colonised by a bioluminescent food chain, a tide that
floods and drains the map on a clock, and a small glowing animal in the middle of the food chain.
Direction comes from two games' *qualities* (Rain World's living ecosystem and procedural animation;
Animal Well's dense, dark, richly lit single-screen rooms). Nothing of theirs is copied: no
characters, creatures, names, symbols, layouts or art.

The working method follows the prompt behind xikhar's Emberwick
(`https://gist.github.com/xikhar/4ebdb9a8e5d01f2ada942dedaefcf525`): research, then lock references
and design, then engine and tools, then rounds of builder agents and strict critic agents, all
tracked here.

## Fixed numbers

- 320×180 internal resolution, integer-scaled. One room is one screen: 64×36 tiles of 5 px.
- Map v1: 12 rooms, 4 wide × 3 tall. Top row dry, middle row tidal, bottom row drowned at high tide.
- One tide cycle: 4 to 5 minutes.
- TypeScript + WebGL2, no libraries, no image files. 60 fps on a mid-range phone.

## Documents

| File | What it holds | State |
| --- | --- | --- |
| `research/rain-world.md`, `research/animal-well.md`, `research/techniques.md` | Research digests | done |
| `pitches/` | Three competing art-direction pitches and `JUDGING.md` (C "Wet light" 21.5, A 19, B 18) | done |
| `ART_BIBLE.md` | Locked visual direction "Wet light": palette, lighting recipe, 12-check critic rubric | locked |
| `refs/` | Locked reference frames, painted by code (`tools/ecosystem-world/concept/`) | locked: ref-1 gallery, ref-2 cistern, ref-3 pump hall, ref-4 den, ref-5 creature sheet. ref-6 (r02 at low tide) is a round-1 task |
| `WORLD.md` | 12-room map, 19 links, tide clock, every room, the room file format, four key grids | done; eight rooms still need grids (round 1) |
| `CREATURES.md` | Food chain, six species, the player, populations, stability rules | done |
| `ENGINE.md` | Module map, contracts, frame, light and water, tools, round-1 work split | done |
| `RULINGS.md` | The lead's decisions on open points. **Wins over the other documents** | done; add to it, never around it |
| `CRITICS.md` | Checks and the 0 to 10 scale for the six critics | done |
| `ROUNDS.md` | Log of every round: what was built, critic scores, what was reverted | started |
| `updates/` | Composite sheets made for the owner's visual updates | ongoing |

## How agents are run (owner's standing instruction: use discretion per role)

- **Fable decides and judges; Opus builds.** The owner's instruction is to use discretion per role.
  - *Fable* (omit `model`, so the agent inherits the session model): the orchestrator, every critic
    and judge, the lead art director's accept or reject calls, the engine architect, the
    completeness critic. These steer everything downstream and produce few tokens.
  - *Opus* (`model: 'opus'` on `agent()`, `model: "opus"` on the Agent tool): researchers, painters,
    design drafters and every builder and fixer. This is where most tokens go, and a locked spec
    plus a strict critic carries the work.
  - Escalate one builder to Fable only when critics show Opus cannot reach the reference on that
    item after two rounds. The render pipeline escalates after one failed compare (`RULINGS.md` R10).
  - Background: `https://flaviocopes.com/fable-orchestrator/`. Fable use counts roughly double
    against the 5-hour limit, which stopped round 0 twice.
- The container has 4 cores, so only two agents run at once. Keep each agent's task small enough that
  an interruption loses little: agents write their main file early and refine it.
- When a workflow stops on a usage limit or a container restart, resume it from its journal
  (`resumeFromRunId`) or start a follow-up script for the unfinished steps. Never redo finished work.
- Commit and push work in progress at every check.

## Visual updates (owner's standing instruction)

The owner wants regular visual updates on creatures, biomes, lighting and colours. At every check
that has something new to show, send images with `SendUserFile` (display `render`) and say in one
line each what they show. Good material:

- new or changed reference frames and the palette;
- creature close-ups and model sheets, and motion contact sheets once creatures move;
- engine captures of each biome at low and high tide, beside the matching reference frame;
- lighting debug views (lights off, food light only, lamps only) and before/after pairs for fixes.

Composite sheets made for updates live in `updates/` (close-ups are cut from frames at 1x and
enlarged with nearest-neighbour scaling). Never send the same image twice unless it changed.

## The round loop

1. Builders implement this file's "Next round" plan, each on its own files.
2. `npm run build`, then capture stills and motion contact sheets with the capture tool.
3. Critics score the captures against `ART_BIBLE.md` (rubric) and `refs/`: art direction, creature
   motion, ecosystem behaviour, world design, performance, repo rules (`DESIGN.md`, `CLAUDE.md`).
4. Fix what they flag; revert anything that made things worse.
5. Update this file and `ROUNDS.md`.
6. Commit, open a PR, merge when CI is green.

Stop when every critic scores at least 8/10 two rounds running, or after round 10.

## Contract requests

`ENGINE.md` section 2 (`contracts.ts`) changes only between waves. A builder who needs a change
leaves a `// CONTRACT:` comment in its own file and reports it; the lead lists it here and applies
it before the next wave.

| Request | From | State |
| --- | --- | --- |
| `SaveState` gains `clockOffset`, `worldRng`, `wakeDen`, `secrets` | foundation, R4 | applied; `Sim.load` restores them in round 2 |
| `InputSource.pad(state)` | foundation | applied |
| State hash leaves out the cosmetic stream | foundation | applied (`ENGINE.md` 5.1) |
| `WHO.SMALL` for Studs: open at `BORE`, solid at `PIPE` | doc sweep, R5d | applied by the wiring pass |
| `RoomDef.weights` | doc sweep, R5e | applied by the wiring pass |
| `PlayerView.curled`, `Player.wake()` | doc sweep, R4 | applied by the wiring pass (6 ticks per frame while curled, measured in the browser) |
| `Sim.skipTo(tick)` | doc sweep, R4 | applied by the wiring pass (real bodies become abstract first; death holds 2 s, then wakes in the den at the next low slack) |
| `GEOM.COPPER` | doc sweep, R2 | applied by the wiring pass (copper mirrored into the geometry flags) |
| `SimEvent` `{ kind: 'ebb' }` | doc sweep, R6 | applied by the wiring pass |
| Validator: `*` is legal on any open tile with a brick back plane, not only beside `#` | doc sweep, R2 | applied by the wiring pass |
| `LightField.at(wx, wy, except?)` leaves out one creature's own lamp | light bake | applied |
| `PaintCtx.surface()` passes `GEOM.COPPER` through | machines | applied in `bake/bake.ts` |
| Den valves: `core/game.ts` registers `PROP_PAINTERS` under their bare kind | machines | applied |
| r11's grate slot was one tile short of its roof, so no shaft reached the wall | light bake | fixed in `r11.room` (grille height 5) |
| The player writes glow `g`, not emission, to `store.glow[0]` | light bake | checked by the wiring pass |
| `DynLayer.glow`'s bloom byte: strength = byte / 170 | render pipeline | written into `ENGINE.md` by the wiring pass |
| Per-group pool settings (reach, samples, gain, soften) come from a fitted rule in `light/lightbake.ts` | light bake | accepted as is; revisit only if critics fault the pools |
| `world/roomfile.ts`: add `valve` to the prop kinds | rooms (14a) | applied by the wiring pass |
| `world/validate.ts` rule 8: accept a door prop that no link names (r22's clack) | rooms (14a) | applied by the wiring pass |
| `world/validate.ts` rule 5: accept `*` inside a `pier` prop's box (a pier's back plane is brick) | rooms (14a) | applied by the wiring pass |
| `world/validate.ts` rule 9, lead's ruling: a den must be reachable from at least one exit at each tide, and from every exit at some tide. It need not be reachable from every exit at both | rooms (14a) | applied by the wiring pass |
| `bake/farhalls.ts` reads `haze=1` (a pale far end) | rooms (14a) | applied by the wiring pass |
| r21: restore `prop valve L2 22 3 3 6 kind=gate-valve` (den D2's stack, which ref-4 needs) and remove the rungs on x 9 so the ledge route is tide-gated again, once rule 9 allows it | rooms (14a) | open: integration (15 part 2) |
| r22: the clack becomes a door prop `id=clack22 state=open` once rule 8 allows it | rooms (14a) | open: integration (15 part 2) |
| r12: seam points back on the pier arrises once rule 5 allows it | rooms (14a) | open: integration (15 part 2) |
| Den D2's rest spot is (16,9), as in `world.map`; `WORLD.md` section 3 says (16,8) | rooms (14a) | lead's ruling: (16,9); fix `WORLD.md` (integration) |
| Machines with no painter yet (crosshead r21, pump-heart r22, bar-screen r32) bake as plain stand-in plates; in r32 the plate hides the outfall's far hall | rooms (14a) | round 2 (the eight remaining machines); integration may shrink r32's stand-in box so the far hall shows |
| New contract items from the wiring pass: `PlayerView.wakeDen`, `Ecology.bite`'s result, `Ecology.pressure`, `Shell.onRestart`, `Game.godmode`, `Game.render({ fxStep })`, `Game.setView` | wiring | applied |
| Lead's ruling: r21's flap-well kerb tops go down to row 28, so the middle pool is one body and r11 and r21 hold their line at row 28 as `WORLD.md` says (validator rule E2 fails until then) | rooms (14b), wiring | open: integration (15 part 2) |
| `eco/population.ts`: counts that land in the visible room must be realised (r11's Floats and Studs do not appear until the view leaves and returns) | grazers | open: integration (15 part 2) |
| `eco/director.ts` `release()`: put Studs only on nodes that are dry at the low-tide step | grazers | open: integration (15 part 2) |
| `species/stud.ts`: migration must respect the destination room's range (Studs pile into den r00 and starve; r00's biomass dips to 26 % in the soak) | wiring | open: integration (15 part 2) |
| `scenarios.json`: player tiles for the eight new rooms (r10 [40,24], r30 [24,27], r01 [50,18], r31 [24,26], and sensible ones for r12, r21, r22, r32), and the Float sheet at low tide with spawn [30,27] | rooms, grazers | open: integration (15 part 2) |
| `CREATURES.md` 4.3: a Stud's bite restores 0.015 x b per second (was 0.010), as the soak required | grazers | lead's ruling: accepted; write it into `CREATURES.md` (integration) |
| The grille painter ignores `bars=6` (r10's louvre throws one wedge of light, not six bars) | rooms (14b) | round 2 |
| Seven machines have no painter and bake as stand-ins: crosshead (r21), pump-heart (r22), bar-screen (r32), header-tank (r10), drum-screen (r30), penstock-gates (r01), weir-gate (r31) | rooms | round 2 |
| A sprouted colony (from a light-fall) needs its own light group and a re-solve | ecosystem, wiring | round 2 |
| The engine's water shading must follow `eblib.wet_water` and `tank_steps`; `measure.py` needs the deep-flood row | art director | applied (one pool height per run of columns, specks on the stepped band, the deep row). Open: every bottom-row room stays at full flood at every tide until r01 and r31 have room files; integration (15 part 2) must confirm low tide drains |

## Round log

| Round | State | Summary |
| --- | --- | --- |
| 0 | done | Research; three art-direction pitches judged (C "Wet light" won); art bible and five reference frames locked; world, creature and engine design; completeness check; the lead's rulings and critic rubrics. See `ROUNDS.md`. |
| 1 | in progress | Build the engine to `ENGINE.md` section 7 with the changes in `RULINGS.md` R10. |

## Next round

**Round 1**, in four workflows, with a look at the result between each:

1. **Foundation** (assignment 1). **Done and committed.** The build passes; a box walks, jumps and
   collides on flat tiles and the cut between two test rooms works. Contract changes accepted:
   `SaveState` gained `clockOffset`, `worldRng`, `wakeDen`, `secrets`; `InputSource` gained `pad()`.
   `contracts.ts` is the truth where it differs from `ENGINE.md` 2.1.
2. **Engine wave** (assignments 2 to 12). **Done and committed**: all eleven modules build together
   (`npm run build` passes; stubs left: `species/index.ts` for step 3, `ui/audio.ts` for round 2).
   ref-6 and ref-7 are painted and the wet rule is one function (`eblib.wet_water`); the art
   director's review of them (Fable) is the last thing running in workflow
   `ebblight-round1b-engine-wave`. The doc sweep is done.
3. **Animals, rooms, integration.** **Done and committed.** Float, Stud and Lintel; all twelve
   rooms; wiring; the whole-game pass. `npm run build`, `lint-sim` and the validator are green; a
   scripted play-through crosses every room at both tides; the 20-tide soak passes for seeds 1 to 3;
   `capture.mjs all --name round-1` runs every step. The capture set lives in
   `captures/round-1/` (regenerable, not in git) and is indexed in `updates/round-1/README.md`.
   The measured rubric fails on every still (529 checks pass, 70 fail): look gaps for the critics.
4. **Critics** (six, on Fable, `CRITICS.md`). **Running**: workflow `ebblight-round1d-critics`. Then:
   fix what they flag or carry it into round 2, `ROUNDS.md`, a visual update to the owner, mark the
   PR ready, merge on green.

At the end of round 1, ask the owner to open the bench link on a real phone (`RULINGS.md` R8).

**Images and the repo's size.** Evidence images are now about 12 MB in `updates/round-1/`. From
round 2 on, builders save evidence to `captures/round-N/` (not in git); only the images picked for
the owner's updates are copied into `updates/round-N/`.

**Usage limit.** The 5-hour limit covers Opus agents as well as Fable. One window fits roughly
eight to ten builder runs, so the engine wave will span more than one window. When a workflow
stops on the limit, resume it with `resumeFromRunId` after the reset: finished builders replay
from cache.
