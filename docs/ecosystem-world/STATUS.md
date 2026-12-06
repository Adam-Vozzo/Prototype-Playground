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
| `refs/` | Locked reference frames, painted by code (`tools/ecosystem-world/concept/`) | locked: ref-1 gallery, ref-2 cistern at flood, ref-3 pump hall, ref-4 den, ref-5 creature sheet, ref-6 r02 at low tide, ref-7 tide strip |
| `WORLD.md` | 12-room map, 19 links, tide clock, every room, the room file format | done; all twelve rooms have room files in `src/prototypes/ebblight/world/rooms/` |
| `CREATURES.md` | Food chain, six species, the player, populations, stability rules | done |
| `MOTION.md` | The twelve principles per animal: key poses, tick counts, what is measured, the critic's table | written and reviewed (round 2); `research/animation-principles.md` is its digest; helpers in `kit/motion.ts` |
| `ENGINE.md` | Module map, contracts, frame, light and water, tools, round-1 work split | done |
| `RULINGS.md` | The lead's decisions on open points. **Wins over the other documents** | done; add to it, never around it |
| `CRITICS.md` | Checks and the 0 to 10 scale for the six critics | done |
| `ROUNDS.md` | Log of every round: what was built, critic scores, what was reverted | rounds 0 and 1 |
| `rounds/round-N-critics.md` | The six critics' full verdicts for round N: checks, evidence, fixes | round 1 |
| `updates/` | Images sent to the owner as visual updates | ongoing; at most 3 MB a round from round 2 (R13) |
| `captures/` | Each round's capture set. Not in git: regenerate with `node tools/ecosystem-world/capture.mjs all --name round-N` | round 1 |

## How agents are run (owner's standing instruction: use discretion per role, save the limit)

- **Opus builds and measures; Fable leads and judges by eye.** The 5-hour limit is the scarce
  thing, and Fable use counts against it more heavily than Opus.
  - *Opus* (`model: 'opus'` on `agent()`, `model: "opus"` on the Agent tool): researchers, painters,
    design drafters, every builder, fixer and integrator, document sweeps, reviews of design
    documents against a written checklist, and the four critics that judge by measurement and
    checklist: **ecosystem, world design, performance, repo rules and interface**.
  - *Fable* (omit `model`, so the agent inherits the session model): the orchestrator (the lead:
    plans, rulings, accept or reject), and the two critics that judge by eye against the
    references: **art direction and creature motion**. An architect's pass runs on Fable only when
    a round changes contracts across most lanes (round 2 did); otherwise Opus.
  - The lead reads every Opus critic's verdict. If one passes a check its own evidence contradicts,
    or scores far from its neighbours without cause, that critic is run again on Fable.
  - Escalate one builder to Fable only when critics show Opus cannot reach the reference on that
    item after two rounds.
  - Measured so far: round 1's six Fable critics cost about 0.8 M output tokens and 140 M cached
    reads; the lead's own loop about 0.4 M output and 155 M cached reads over the session. Check-ins
    are therefore every 60 minutes while builders run, not every 30.
  - Background: `https://flaviocopes.com/fable-orchestrator/`.
- The container has 4 cores, so only two agents run at once. Keep each agent's task small enough that
  an interruption loses little: agents write their main file early and refine it.
- When a workflow stops on a usage limit or a container restart, resume it from its journal
  (`resumeFromRunId`) or start a follow-up script for the unfinished steps. Never redo finished work.
- Commit and push work in progress at every check.
- **A workflow's prompts must not depend on which agent finished first.** Round 2's main script
  listed earlier builders' requests in finish order; a resumed run then did not match its journal
  and re-ran six finished builders. List such things in the plan's order, and run agents in fixed
  pairs.
- **Launch and resume workflows only from a loop tick, or from a turn where the owner asked for that
  work.** The workflow harness shows every agent the user message of the turn that launched the run
  and tells it that message wins over the script's task. A workflow resumed in a turn where the
  owner had asked a question (which models run which roles) had three agents answer the question
  and do no work.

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

## Motion standard (owner's standing instruction)

Creature animation is designed with, and assessed against, Disney's twelve principles of animation.
`RULINGS.md` R14 fixes how each principle is read in this game; `MOTION.md` gives the detail per
animal; shared helpers are in `kit/motion.ts`; the motion critic scores every principle for every
animal (`CRITICS.md` 2.9) from the capture tool's principles sheets. Every round that touches an
animal, the player or a moving piece of hardware works to this.

## The round loop

1. Builders implement this file's "Next round" plan, each on its own files.
2. `npm run build`, then capture stills and motion contact sheets with the capture tool.
3. Critics score the captures against `ART_BIBLE.md` (rubric) and `refs/`: art direction, creature
   motion, ecosystem behaviour, world design, performance, repo rules (`DESIGN.md`, `CLAUDE.md`).
4. Fix what they flag; revert anything that made things worse.
5. Update this file and `ROUNDS.md`.
6. Commit, open a PR, merge when CI is green.

Stop when every critic scores at least 8/10 two rounds running, or after round 10.

## The game on the web

Merging to `main` deploys the game at
`https://adam-vozzo.github.io/Prototype-Playground/#/ebblight`. It is public but unlisted
(`hidden: true` in `meta.ts`): not on the library page, not found by search, never prefetched. It is
listed when the loop ends or when the owner asks (`RULINGS.md` R13). Listing needs: `hidden`
removed, a README entry, and the `DESIGN.md` section 11 checklist passed by the repo critic.

Phone numbers: none yet. The owner's bench link is
`https://adam-vozzo.github.io/Prototype-Playground/#/ebblight?debug=1&bench=600` (R8). In round 1
the HUD panel does not fit a phone in landscape; round 2 lane U fixes that.

## Contract requests

`contracts.ts` is the truth where it differs from `ENGINE.md` 2.1. It changes only between waves:
a builder who needs a change leaves a `// CONTRACT:` comment in its own file and reports it; the
lead lists it here and applies it before the next wave.

Everything asked for in round 1 is applied (the list is in this file's history and in
`contracts.ts`'s comments). Open now:

| Request | From | State |
| --- | --- | --- |
| `Nav` and `Ecology` widened so species stop importing eco and bake internals (anchor positions, room range, string length, the bite, wader routes, lairs, the roost) | repo and ecosystem critics, R13 | contract applied in the architect's pass with thin versions in `eco/`; the nine imports and the `__ebLintel` global are gone and `lint-sim.mjs` checks owners. Lane E writes the rules, lane S calls them (`rounds/round-2-interfaces.md` 1 to 3) |
| Pipeline tells the game about a lost or restored context; the game stops the sim and calls `Shell.fail` | repo critic | contract applied (`Pipeline.onContext`, `Shell.interrupt`, `FAIL`, `Game.fault`); lanes P, U and G build it (interfaces 8) |
| The player's body turns upright in a two-tile shaft; the validator uses the engine's body | world critic, R13 | constants applied (`PLAYER_BODY`, `PLAYER_MOVE`), read by `player/player.ts` and `world/validate.ts`; lanes Y and B (interfaces 6) |
| Movers: door states the sim steps and a current the player and Floats feel (`world/movers.ts`) | world critic | contract applied (`Movers`, the `'push'` event, `WorldGrid.doorAt` and `doors`, `TideState.knocked`, `timed=clack`); lane M (interfaces 7) |
| Bench numbers: per-frame CPU series, heap growth, cut cost, background time (`Game.stats`) | performance critic | fields applied (`Stats`, `BenchResult`, `Game.resetStats`, `Pipeline.warm` and `uploadBytes`, `Sim.skipLeft`), all still empty; lanes G, P, E and T (interfaces 11) |
| A sprouted colony needs its own light group and a re-solve | ecosystem critic, R13 | contract applied (`SPROUT`, `Baker.sprout`, `Bakery`, `Ecology.sproutsLit`); lanes E, B and P (interfaces 10). The `// CONTRACT:` note in `eco/growth.ts` stays until lane E moves sprouts to their own groups |
| `VIEW_BAKE` in `core/sim.ts` is `false`, so the architect's pass moved no hash. With it on, Node and the browser gave the same 12 hashes through r00, r11 and r21 (they split inside 300 ticks with it off) | performance critic, R13 | open: lane E turns it on as the first edit of its first task (interfaces 9) |
| r30's file header still says the parser refuses `prop valve`; it has accepted it since round 1's integration, so D3's valve stack can go back in | rooms | round 2, lane B (B4) |
| The grille painter ignores `bars=6` (r10's louvre throws one wedge of light, not six bars) | rooms | round 2, lane B |
| `Sim.load` restores `SaveState` (saving) | R4 | waits: after the fix round |
| `ui/audio.ts` is still a stub | R10 | waits: after the fix round |
| Drawing between ticks on 90 and 120 Hz screens | performance critic, R13 | waits for the owner's phone run |

## Round log

| Round | State | Summary |
| --- | --- | --- |
| 0 | done | Research; three art-direction pitches judged (C "Wet light" won); art bible and five reference frames locked; world, creature and engine design; completeness check; the lead's rulings and critic rubrics. |
| 1 | done | The whole engine, three animals, twelve rooms, the tools. Critics: art 3, motion 3, ecosystem 3, world 3, performance 3, repo 3. See `ROUNDS.md` and `rounds/round-1-critics.md`. |
| 2 | in progress | A fix round: the critics' 48 fixes, no new species (R13). |

## Next round

**Round 2, a fix round, is in its last stretch.** Its plan was the six critics' 48 fixes
(`rounds/round-1-critics.md`) under rulings R12 to R15. Order of work:

1. **Done: the main workflow** (run `wf_5a2253cc-5aa`; do not resume it). An architect's pass on
   the contracts and the seams (`rounds/round-2-interfaces.md`), eighteen builders in fixed pairs
   on disjoint files (briefs in `rounds/round-2-briefs/`), the motion standard beside it
   (`MOTION.md`, `kit/motion.ts`), two integration passes and a capture set
   (`captures/round-2/`, indexed in `updates/round-2/README.md`).
2. **Running: the polish pass**, workflow `ebblight-round2-polish`, run `wf_8f6341f9-ae5`, launched
   23:55 UTC on 5 December. Briefs in `rounds/round-2-polish/`. Fixed pairs, so it can be resumed:
   A1 light (R15: every light stops at the line; r12 at flood against ref-2; on Fable, since an
   Opus builder's compare failed, R10) with Mo1 motion (the Lintel's comb as one plate, its step,
   a strike that is seen, the Stud); then A2 rooms, food and machines with T3 capture gaps; then
   Eco1 Float circulation with X1 the crosshead's rod; then I3, integration and the capture set
   made again.
   *At 05:40 UTC:* F1 and Eco1 are done; X1 (crosshead) and Mo2 (timing) are running; I3 follows.
   - F1: flooded machines keep their drawing in the dark steps of their wet ramp; far halls in
     seven rooms are composed for the flood line with arcaded end walls. Stills passing every
     check 31 to 55 of 70; failed checks 45 to 19; the eleven lost middle bands all pass. r12 at
     flood has ref-2's composition; it lacks the strings under the Floats and a larger volute
     (round 3, R15).
   - Eco1: Floats circulate (lifted on the flood, carried down on the ebb, no room a sink);
     starvations 67 to 1 in 60 tides; census 35 to 44; the room-to-room shuttle is gone (154,000
     migrations to 0 to 5); no Lintel starves in 20 tides on three seeds or 60 on one; Floats
     doze and sink; the Lintel no longer sticks in r21; a strike can miss (5 strikes, 3 catches on
     seed 1 in 20 watched tides).

   *At 04:45 UTC:* the usage limit stopped F1 and Eco1 about 25 minutes in (their partial work is
   committed); the run was resumed from its journal (task `wanps8brb`) and they continue.

   *At 01:40 UTC on 6 December:* A1, Mo1, A2 and T3 are done. The run was stopped at that pair
   boundary and resumed (task `wc2f35yyg`, same run id) with two builders added; the four finished
   ones replay from the journal. Now: **F1 the flood look** (on Fable) with **Eco1**; then **X1**
   the crosshead with **Mo2**, designed ticks against measured ticks; then I3.
   - A1: R15 is built (no light lands on anything under the line) and the depth origin is fixed.
     The blobs are gone; eleven stills lost the middle-band check and machines under water are
     flat ink. The lead's rulings on that end R15; F1 does them.
   - Mo1: the Lintel's comb is one plate at rest, its step has an anticipation, its knees are not
     twins (794 of 1094 standing ticks to 10 of 926). The strike is still rarely seen: Eco1 takes
     it (R15, "Prey read the tell too").
   - A2: emitters pass in 72 of 75 measured stills (was 53); stills passing every check 24 to 33
     of 82; food on the lines in r21, r31, r32 and r12; Floats at tide 20: 34 to 43. Not r22.
   - T3: principles sheets with designed against measured ticks, key-pose stills, staging and twin
     logs; a capture of the ten moments; `capture.mjs all` 130 checks pass, 1 fails (the rubric).
3. **Next: the six critics**, as their own workflow launched from a loop tick: art direction and
   creature motion on Fable, the other four on Opus (`CRITICS.md`). Then `ROUNDS.md`, this file, a
   visual update, the pull request, merge on green.

**Where round 2 stood before the polish pass** (the integrators' numbers):

- Build passes; main chunk 10.30 kB (unchanged), game chunk 483 kB; lint and room validator clean.
- Soak, 20 tides, seeds 1 to 3: passes R13. Releases Float 0/0/0, Stud 0/0/0, Lintel 1/0/0; Float
  births against deaths 48/53, 52/47, 49/49; both live Lintels at the roost at 18 to 19 of 20 high
  slacks.
- The real-input walk arrives on 86 of 86 legs. Two browser pages and Node agree over 153 hashes
  through five rooms with animals. Frozen flicker 0 in four rooms.
- Capture set: 125 checks pass, 3 fail (the rubric, and two Float sheets that cannot be staged).
  Measured rubric on round 1's still set: 24 stills pass with 16 failed checks (round 1: no
  still, 70 failed). Over all 80 round-2 stills: 42 pass, 47 checks fail (emitters 20, mid band 18).
- Bench, round 1 to round 2: background worst frame 23.1 to 3.5 ms; death skip 647 to 5.5 ms;
  bytes uploaded round a cut 1.15 MB to 0; longest task at boot 1200 to 56 ms; heap 22.7 to
  26.4 KB a frame; CPU means 0.33 to 0.55 ms at low slack (more is simulated and drawn).
- Interface: no target under 40 px at twelve sizes; the picture on small phones doubled; failure
  panels for no WebGL2, a lost context, a failed restore and a failed bake.

**What the polish pass is for** (the lead's look at the captures, and the builders' "not done"
lists): green food-light washes over flooded rooms and r12 at flood darker than ref-2 (R15);
emitters under 0.5 % in r12, r30, r31 and r32; the Lintel's comb at rest reading as bars; the
Lintel step's anticipation and un-twinned knees; a Lintel strike that is almost never seen;
Floats draining one way along the drowned row and starving in r32; sprouts counted but never
painted; the clack's two states looking alike; the ebb current reading as rain; the crosshead's
rod not moving; principles sheets without designed-against-measured ticks; no capture of the
ten moments.

**Not built, with reasons**: the Stud's sliding core from the motion critic's fix 3 (a light moving
in a slot is a pupil, R14).

**Waiting, with reasons**: saving and sound (after the fix round); Turnkey and Shutter (when motion
and ecosystem both reach 6, R13); drawing between ticks (after a phone run); the Stud's sense cost
(inside budget; watch it).

**Usage limit.** The 5-hour limit covers Opus agents as well as Fable. One window fits roughly
eight to ten builder runs, so round 2 spans about three windows. When a workflow stops on the
limit, resume it with `resumeFromRunId` after the reset: finished agents replay from the journal.
