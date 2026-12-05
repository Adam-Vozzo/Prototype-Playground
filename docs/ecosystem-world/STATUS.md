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

**Round 2: fix what the six critics flagged.** The plan is `rounds/round-1-critics.md` (48 fixes,
cited below as critic and number: AD art, CM motion, EB ecosystem, WD world, PF performance, RR
repo) under the rulings R12 and R13. Every builder reads those two rulings and its critics'
sections before touching code.

**Running now**: workflow `ebblight-round2-fix-wave`, run `wf_5a2253cc-5aa` (steps 1 to 4 below; the
critics are a separate workflow afterwards). Builders run in fixed pairs so a stopped run resumes
cleanly: P1 with B1, Y1 with E1, S1 with B2, S2 with B3, B4 with E2, Y2 with P2, U with T1, G with
M, T2 with D, then the two integration passes. Each builder's brief is in
`rounds/round-2-briefs/`, and the architect writes the seams between builders to
`rounds/round-2-interfaces.md`.

**Progress** (updated at each check, 19:40 UTC): the architect and eight builders are done (P1 look,
B1 and B2 machines, Y1 player rig, E1 ecology, S1 Lintel, S2 Float and Stud, B3 far halls and food).
Six of them (Y1, E1, B2, S1, B3, S2) ran a second time after the 18:45 resume, because of a fault in
the script (below); the second passes were useful but cost about six agent runs of the usage window.
B4 (rooms), E2 (kit and sim) and Y2 (player movement) finished at about 20:30 UTC; P2 (cost) is
running. B4: the arch across r11|r21 is one span, light falls unbroken from r30's grille to r32's
water, lairs are marked in r11, r21 and r31, r31's tower opens on a far bay, no bake step over
2 ms; rubric failures across 24 stills fell from 20 to 13 with none worse. E2: hearing keeps every
sound (was 18 %), no Lintel pad overlaps a solid on the stair, the death skip no longer freezes a
frame (worst 16 ms, was up to 880). Y2: ladder snags and leaps fixed, S1 can be entered with the
upright body, the rig gets the draw environment, physics unchanged. The lead then ruled r11's lair
back under the arch (R13); the movers builder does it first.

At 21:30 UTC P2 (cost), U (interface) and T1 (captures) are also done; G (game core) and M
(movers) are running; T2, D and the two integration passes remain. P2: stills byte-identical;
sim ticks over 1 ms in a cycle fell from 172 to 21 and water is no longer the cause of slow ticks
(138 to 3); light-bake steps 1.3 ms at most when warm. U: the picture on small phones (568 x 320:
320 x 180, was 160 x 90; 667 x 375: 480 x 270, was 320 x 180), the glow gauge, failure panels, no
target under 40 px at 12 sizes. T1: `capture.mjs all` runs in 5 minutes with ember stills, overlays,
knock and enter-and-return captures, a real-input walk (82 of 86 legs; the 4 failures are the flap,
which the movers builder opens) and principles sheets; the water mask no longer causes false
rubric failures; the measured rubric passes on 46 of 80 stills (the 80 include mid-flood and ember
stills round 1 did not have).

At 22:30 UTC **all eighteen builders are done** and the first integration pass (the whole game) is
running; the captures pass follows. G: Node and browser hashes equal in five rooms, shaders warm
behind the status line (no long task in the first 5 s of play), background work at a 4 ms budget
(single frames still reach 5 to 9 ms), lost context and failed bake stop the sim and show a panel.
M: the clack shuts 40 ticks after the knock, the flap opens to a push from below, the ebb spill
runs from about 5 s into the ebb until the pool is back at the crest; r11's lair is back under the
arch. T2: the bench in three states with per-frame series, heap, cut and background numbers;
determinism through three rooms; phone steps at real pixel ratios; failure stills. D: `WORLD.md`,
`CREATURES.md` and `ENGINE.md` agree with R12 to R14 and the code (60 stale statements, now none).

At 23:25 UTC the first integration pass is done and the captures pass is running. The whole game,
measured by the integrator: `npm run build` passes (main chunk 10.30 kB, unchanged; game chunk
483 kB); lint and validator clean; the soak passes on seeds 1 to 3 with releases Float 0/0/0, Stud
0/0/0, Lintel 1/0/0 and Float births against deaths 48/53, 52/47, 49/49; the real-input walk
arrives on 86 of 86 legs; page A = page B = Node over 153 hashes through five rooms with animals;
frozen flicker 0 in four rooms; worst background frame 3.6 ms; nothing uploaded on a cut; failure
states 10 of 10; every phone check passes at six sizes; the player's draw allocates 0.85 KB a
render (was 49.5 KB); all `// CONTRACT:` notes answered.

Left by the integrator for the polish pass:
- Floats flow one way along the drowned row and starve in r32 (38 of 42 starvations in seed 1);
  r31's lair has no prey once its Floats ride down, so one Lintel still starves in seed 1. Needs
  food on the lines in r31, r32 and r22 and a way back up on the flood.
- A Lintel's strike on a Float is rarely seen: 0 to 1 in six watched tides in r11.
- `Baker.sprout` is a stub: sprouts are never painted yet count as lit (against R13).
- The bench's heap figure (106 to 132 KB a frame) includes background baking; in play it is about
  16 KB a frame. The bench should measure after the bakes are done.
- 3 to 5 frames per bench state are over 3 times the median (the Lintel's route search, a water
  crossing).

For the integrator and the polish pass, from the builders' last reports (the first three are now
fixed or measured above):
- `player/rig.ts` drawSpine allocates about 49 KB a render; the bench shows 110 to 148 KB of heap
  growth a frame (round 1: 23 KB). A regression to fix before the critics.
- Under the arch r11's Lintel catches less (seeds 1/2/3: 1, 2 and 0 in six tides) and starved once.
- Single bake steps still take 2 to 17 ms cold; background frames reach 5 to 9 ms.
- The crosshead's moving rod is not built. The clack's open and shut states are hard to tell
  apart; the ebb current's streaks read as rain in a still.
- `rounds/round-2-interfaces.md` section 2 and `world/FORMAT.md` still describe lairs as first
  planned (r01, r02, r12; r11 at 27,32); the rule is R13's and the room files'.

Where the numbers stand after the second passes:
- **Soak, 20 tides, seeds 1 to 3: passes R13.** Floats: none released, 39 to 44 born against 40 to
  47 dead, 36 to 39 alive at tide 20 (target 30 to 50). Studs: none released, 0 to 2 starved.
  Lintels: 1 to 2 released; both live Lintels are at the roost in r30 at 17 to 18 of 20 high
  slacks; one catch feeds a Lintel for two tides (R13) and Floats eaten fell from 33-39 to 10-11.
- **Rubric, 24 stills:** emitters pass in 19 (round 1: 5), mid band in 18 (was 12); the ref-1 and
  ref-6 compare sheets pass every measured check.
- **Player rig:** drawn area inside 15 % in every action; 43 to 120 distinct shapes per action
  where round 1 drew 1 to 6; physics trace identical.

Open, with where each goes:
- Lairs in r21 and r31 have no Floats in reach, so their Lintels starve at tides 12 to 17; bead
  tips must reach the line in r21, r31, r12, r22 and r32; r11's west basin must join its lair
  pool. All B4.
- The rig's rim fix, feet, tracked points and buffered crouch are built but switched off until
  `player/player.ts` passes the draw environment: Y2.
- Emitters under 0.5 % in five stills (r12, r30, r31 low); three low-tide mid bands (r22, r31,
  r32); the volute's wash; the mirror in r10's tank; a string by a machine stretches and dims the
  machine's pool of light (`light/lightbake.ts`): the art pass after integration.
- Not built from `MOTION.md`: the Lintel step's anticipation and un-twinned knees; the Stud's hop
  untwin, clamp overshoot and unclamp peek: the motion pass after integration.
- Allocation in `species/float.ts` and `stud.ts` is still about 4 KB a tick (PF6): integrator.

**Do not resume run `wf_5a2253cc-5aa` again.** Each builder's prompt lists earlier builders'
requests in the order they happened to finish, so a resumed run does not match its journal and
re-runs finished builders. When this run stops (limit or end), write a continuation script that
carries the finished builders' requests and "not done" lists as fixed text, lists requests in the
plan's order, and calls only the builders that have not finished.

**After integration** (R13): the lead looks at the captures; a polish workflow runs an art pass and
a motion pass (Opus); the captures are made again; then the critics.

**Done beside it**: the motion standard (R14). `research/animation-principles.md`, `MOTION.md`
(reviewed and accepted, with the lead's rulings on its open points) and `kit/motion.ts` (47 checks
pass) are in the tree. The briefs of builders Y1, S1, S2, E2, T1, M and D carry R14.

Workflow steps, two agents at a time:

1. **Architect's pass** (one agent, Fable). Widens `contracts.ts` for the round (the open rows
   above), with thin implementations so the tree builds; removes the nine cross-owner imports and
   the `__ebLintel` global; gives `lint-sim.mjs` an owner check and a `globalThis` check (RR3).
2. **Lanes** (Opus). A lane owns its files outright; tasks inside a lane run one after another.

| Lane | Files it owns | Tasks, in order |
| --- | --- | --- |
| P picture | `gfx/**`, `light/**`, `water/**`, `fx/**`, `bake/materials.ts` | P1 look: AD1 flooded columns under a soffit, AD2 organ ramp and the cut at the line and the wet halo, AD3 drowned ambient, AD8 mirror and surface, WD5 shafts through exits (bake side). P2 cost: PF2 water refill, PF4 light-bake steps, PF5 texture reuse, PF6 allocation here, PF8 shader compile, PF1 light field, lost-context callbacks |
| B bake and rooms | `bake/**` except `materials.ts`, `world/rooms/**`, `world/world.map`, `world/roomfile.ts`, `world/validate.ts`, `tools/ecosystem-world/validate-rooms.mjs` | B1 machines: bar-screen, pump-heart, weir-gate, crosshead. B2 machines: header-tank, drum-screen, penstock-gates, and the four off-model ones redrawn (AD7, WD1). B3 far halls as arcades behind machines, food on machines, thinner wash, gratings at the crust (AD4, AD5, R12). B4 room logic: the arch drawn once, S1, slits off exits, lairs and the roost, r02 ways out, D2's bore, r21's notch, r30's leak pipe, room jobs, the validator on the engine's body, bake steps under 2 ms (WD2, WD3, WD5, WD8, PF4, R13) |
| S species | `species/**` | S1 Lintel: the hit test, the tell, the rigid comb, rims, the route and roost behaviour, strike rate (CM2, CM4, CM6, EB1, EB3). S2 Float and Stud: spacing, slots, rafts and the knock, outriggers, life at rest, allocation (AD6, CM3, CM5, EB2, EB4, EB7, EB8, PF6) |
| E ecology and sim | `eco/**`, `kit/**`, `core/sim.ts`, `core/clock.ts`, `core/events.ts`, `tools/ecosystem-world/soak.mjs` | E1 ecology: wader routes, lairs, one Lintel per lair, Floats carried by the tide, the unwatched knock, bodies spread over their places and arriving through exits, sprouts, the release cap in the soak (EB1, EB2, EB4, EB5, EB8, CM7). E2 kit and sim: hearing, the step-corner clip, the coarse death skip (EB7, CM7, PF7) |
| Y player | `player/**` | Y1 the spine rig, life at rest, flat ink under the line (CM1, CM3, CM7, R12). Y2 movement: the ladder snag, the 10 px leap, upright in a narrow shaft (WD6, WD2) |
| U interface | `ui/**`, `style.css`, `index.ts`, `debug/hud.ts`, `debug/hud.css` | Failure panels, the Quality control, the HUD on a phone, small phones, the glow gauge, focus order, reduced motion, Escape (RR1, RR2, RR5, RR6, RR7, RR8) |
| T tools | `tools/ecosystem-world/**` except `soak.mjs`, `validate-rooms.mjs`, `lint-sim.mjs`, `concept/`; `debug/capture.ts`, `debug/overlay.ts`, `debug/api.ts` | T1 captures: the water mask, motion gaps, sense and unwatched-world overlays, a real-input walk, tide stills, ember stills, a Lintel in the ref-1 compare (AD8, CM8, EB6, WD7). T2 numbers: the bench (three states, per-frame series, heap, cut, background), determinism through three rooms with the bake attached in Node, phone steps at real pixel ratios, failure-state stills (PF1, PF3, RR1, RR6) |

3. **Second wave** (Opus), after the lanes: **G game core** (`core/game.ts`, `core/loop.ts`: bake
   attached before a room ticks, the 4 ms background budget, nothing uploaded round a cut, shaders
   warmed behind the status line, lost context and failed bake stop the sim; PF1, PF3, PF4, PF5,
   PF8, RR1) and **M movers** (`world/movers.ts`, `world/grid.ts`, with leave to touch
   `player/player.ts` and `core/sim.ts`: the clack, the flap, the ebb current; WD4).
4. **Integration** (Opus): build, lint, validator, walk every room with real input, the soak on
   seeds 1 to 3 under R13's release cap, `capture.mjs all --name round-2`; compare with round 1's
   numbers and revert anything that got worse without a reason.
5. **Docs** (Opus): `WORLD.md`, `CREATURES.md`, `ENGINE.md` brought in line with R12 and R13 (RR4).
6. **Critics** (six, Fable, `CRITICS.md`), then `ROUNDS.md`, this file, a visual update, merge.

Rules for builders sharing the tree: touch only your lane's files; check with `npx tsc --noEmit`
and fix only errors in your own files; build into `scratchpad/dist-<lane>`, never `dist/`; never
overwrite `preview.log`; no git commands; save evidence under `captures/round-2/` and copy at most
two images per task to `updates/round-2/`.

**Not built, with reasons**: the Stud's sliding core from the motion critic's fix 3 (a light moving
in a slot is a pupil, R14).

**Waiting, with reasons**: saving and sound (after the fix round); Turnkey and Shutter (when motion
and ecosystem both reach 6, R13); drawing between ticks (after a phone run); the Stud's sense cost
(inside budget; watch it).

**Usage limit.** The 5-hour limit covers Opus agents as well as Fable. One window fits roughly
eight to ten builder runs, so round 2 spans about three windows. When a workflow stops on the
limit, resume it with `resumeFromRunId` after the reset: finished agents replay from the journal.
