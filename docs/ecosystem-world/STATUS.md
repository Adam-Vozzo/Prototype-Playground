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
| `ROUNDS.md` | Log of every round: what was built, critic scores, what was reverted | rounds 0 to 2 |
| `rounds/round-N-critics.md` | The six critics' full verdicts for round N: checks, evidence, fixes | rounds 1 and 2 |
| `updates/` | Images sent to the owner as visual updates | ongoing; at most 3 MB a round from round 2 (R13) |
| `captures/` | Each round's capture set. Not in git: regenerate with `node tools/ecosystem-world/capture.mjs all --name round-N` | rounds 1, 2 and 3 |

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
`https://adam-vozzo.github.io/Prototype-Playground/#/ebblight?debug=1&bench=600` (R8). Since round 2
the debug panel fits a phone in landscape and scrolls. The repo critic's one outstanding request to
the owner is to run it on a real phone; the numbers go here when it has been run.

## Contract requests

`contracts.ts` is the truth where it differs from `ENGINE.md` 2.1. It changes only between waves:
a builder who needs a change leaves a `// CONTRACT:` comment in its own file and reports it; the
lead lists it here and applies it before the next wave. **The integrator sweeps this table at the
end of every pass** (R16): it went stale twice when only a docs builder kept it.

Everything asked for in rounds 1 and 2 is applied and built: the widened `Nav` and `Ecology`, the
context callbacks and failure panels, the shared player bodies, the movers (clack, flap, spill,
crosshead), the bench's `Stats`, sprout painting and its light group, `VIEW_BAKE` on (Node and two
browser pages agree through five rooms), r30's valve stack, the louvre's bars. No `// CONTRACT:`
comment is left in the tree. Open now:

| Request | From | State |
| --- | --- | --- |
| The debug API reads the drawn string tips (`StringsFx` on `Game`) | capture builders (T3, T4) | open: `__eb.sites()` gives the sim's tip (`Ecology.stringLength` x biomass) |
| `Stats` carries per-species draw ms and the upload split (PF5) | T4, P3 | open: the bench times the species' draw calls itself in the debug chunk; `Stats.cut.parts` is built |
| `PlayerView` publishes the player's collision box | X1, X3 | open: `world/movers.ts` still infers it from the head chunk |
| `LightField` tells a far backdrop (`back(wx, wy)`), so the rim reads r01's far bay as dark | Y3 | open |
| `BodyPose` gets a release tick | motion builders | open |
| `Sim.load` restores `SaveState` (saving) | R4 | waits: after the fix rounds |
| `ui/audio.ts` is still a stub | R10 | waits: after the fix rounds (R16) |
| Drawing between ticks on 90 and 120 Hz screens | performance critic, R13 | waits for the owner's phone run |

Applied in round 3 (no `// CONTRACT:` comment is left in the tree): the crosshead carries its
rider down; a bead-string stands on a machine's crown (`fx/strings.ts`); the twin log compares
mirrored poses and skips diagonal pairs at `PAIR_LAG`; `WorldGrid.sdGrad`, `Pipeline.holdStep`
and `Stats.cut.parts` (P3); `NavNode.kind` `'perch'` and `NavTable.perch` (E3, the integrator);
the dynamic layer's fast `blit` (Mo3, P3); a Lintel passing through a watched room (R16, the
integrator).

## Round log

| Round | State | Summary |
| --- | --- | --- |
| 0 | done | Research; three art-direction pitches judged (C "Wet light" won); art bible and five reference frames locked; world, creature and engine design; completeness check; the lead's rulings and critic rubrics. |
| 1 | done | The whole engine, three animals, twelve rooms, the tools. Critics: art 3, motion 3, ecosystem 3, world 3, performance 3, repo 3. |
| 2 | done | A fix round: the critics' 48 fixes, the twelve principles of animation as the motion standard (R14), every light stops at the line (R15), a polish pass. Critics: art 4, motion 4, ecosystem 4, world 6, performance 4, repo 6. See `ROUNDS.md` and `rounds/round-2-critics.md`. |
| 3 | captured, critics next | A second fix round from `rounds/round-2-critics.md` under R16: ten builders, then the integrator's `capture.mjs all --name round-3` (`updates/round-3/README.md`). |

## Next round

**Round 3: a second fix round.** The plan is the six verdicts in `rounds/round-2-critics.md` (45
fixes) under R16. No new species: motion and ecosystem are at 4 and R13's gate is 6. Every builder
reads R14, R15 and R16 and its critics' sections first.

**Step 1 is done** (run `wf_d2da0cb6-5f4`): the references are repainted under R15 and accepted by
the lead art director (ref-1, ref-2, ref-4, ref-6, ref-7; ref-6 and three panels of ref-7 were
rejected as painted and corrected), the value table is derived again (`ART_BIBLE.md` section 3: a
new `flood6` row for drowned rooms with dark far halls, a deeper `deep` row), and round 2's stills
measured on it give round 3's baseline: 65 of 80 pass every check, 17 checks fail
(`updates/round-3/README.md` lists every failing still). The lead's rulings on the director's
questions end R16.

**Steps 2 and 3 are done** (run `wf_da8fc71f-c4f`): ten builders and the integrator. The round-3
capture set is in `captures/round-3/` (`updates/round-3/README.md` indexes it): 180 checks pass, 12
fail; the measured rubric passes on 83 of 83 stills (round 2's stills on the same table: 65 of 80);
principles keys on their ticks 81 of 95; the walk 88 of 88 plus 6 of 6 routes; the soak passes on
three seeds with one Lintel released on seed 2. Still over R16's limits: draw budgets (Lintel about
120 us against 30, player about 50 against 10), heap 33.5 KB a frame, the death skip 13.5 ms.

**Running now: the critics**, workflow `ebblight-round3-critics`, run `wf_c338cec3-e65` (launched
20:20 UTC on 15 December; script `ebblight-round3-critics.js`). Then: verdicts to
`rounds/round-3-critics.md`, rulings, `ROUNDS.md`, the pull request, merge.

**Earlier**: step 2, workflow `ebblight-round3b-builders` (launched about 12:00 UTC on 6
December, run `wf_da8fc71f-c4f`, task `wrt208wu2`). Briefs in `rounds/round-3-briefs/`. Fixed
pairs: L1 light (Fable) with E3 ecology and the Stud; Mo3 the Lintel and the Float with W3 rooms,
food and machines; Y3 the player with X3 moving hardware; P3 cost with T4 captures and measures;
U3 interface and documents with R5 the creature sheet; then I4, integration and
`capture.mjs all --name round-3`.

Order of work (each step its own workflow, launched from a loop tick; builders on Opus in fixed
pairs on disjoint files; the lead and the two eye critics on Fable):

1. **References first** (R16): `eblib` learns R15; ref-2, ref-6 and ref-7 are painted again; the
   value table is derived again; the lead art director (Fable) accepts or rejects each frame.
   Nothing else in the look starts before this.
2. **Builders**, grouped by the checks that failed:
   - *Art (6 failed checks: line, value, palette, player, food, light).* The line over gratings;
     one owner per pixel where amber meets food; the player's rim and the 12 px wet halo; den
     valves on the amber ramp, D2's chamber, the den sub-palette; beaded seams, no lamp columns,
     grazed discs, eaten strings; food light in air as pools (r20 back to ref-3); the value
     table's last gaps (r22 low, r02's rising strip, r00, r11 mid, the ember stills); far halls in
     r10, r21 east and r31's east third; Floats in rafts.
   - *Motion (3 failed: silhouette, glitches, the twelve principles).* The Stud readable on dark
     growth, its fall on an arc, its breath when sat; the player's gill ringing, floor-row pixels
     and eye drop-outs, its feeding and burst poses, diagonal pairs two ticks apart; the Float's
     outline on unlit walls, its sink and its pads; the Lintel's comb tilting with the beam, its
     stops and timing misses; the `MOTION.md` tables filled.
   - *Ecosystem (2 failed: the tide moves everyone, off-screen is believable).* Perches above the
     crust so tidal Studs climb at the knock; the unwatched step obeying pool capacity; grazing
     that shows (a site under 0.6 each tide); the third Lintel; a Lintel home by low slack and
     striking about once a low slack; r32's Stud starvation; logs that tell the truth.
   - *World (1 failed: the tide changes the map).* `WORLD.md` corrected (S1's window, the
     crosshead, r30's light); a rider carried down by the crosshead; the ebb spill readable in a
     still; r20's flywheel turning with the beat; the volute's discharge joined to the rising
     main; route legs and released-clock stills in the walk.
   - *Performance (4 failed: frame budget, allocation, the cut, regression).* The Lintel's draw
     (its new `clipLegs` is most of the polish pass's 18 to 26 % rise); the R15 tank-origin pass
     cached; heap toward 1 KB a frame; a cut that costs no more than a frame; the remaining long
     ticks and bake steps; a bench that labels its staging and uses R16's slow-frame line.
   - *Repo (1 failed: docs match).* This file's tables (done at the close of round 2); the
     no-WebGL2 panel's own next-step line; notched-inset phone captures; a scroll cue in the menu.
3. **Integration**, with the integrator sweeping `WORLD.md` and this file's tables; then
   `capture.mjs all --name round-3`, only the official set counting (R16).
4. **The lead's look at the captures** and, if needed, a short polish pass.
5. **Critics**: art direction and creature motion on Fable, the other four on Opus.

**Where round 2 ended** (the integrator's numbers, confirmed by the critics): the capture set runs
131 checks with 1 failing (the measured rubric: 62 of 80 stills pass every check, 20 checks fail;
round 1 had none of 39 and 70). The soak passes on three seeds with no director releases; the walk
arrives on 88 of 88 legs; two browser pages and Node agree through five rooms; frozen flicker is 0.
CPU means are 0.65, 0.76 and 0.45 ms at low, flood and ebb (budget 0.55); heap 29.8 KB a frame at
low slack; the game chunk is 514 kB.

**Not built, with reasons**: the Stud's sliding core from the motion critic's fix 3 (a light moving
in a slot is a pupil, R14).

**Waiting, with reasons**: saving and sound (after the fix rounds, R16); Turnkey and Shutter (when
motion and ecosystem both reach 6, R13; both are at 4); drawing between ticks (after a phone run); the Stud's sense cost
(inside budget; watch it).

**Usage limit.** The 5-hour limit covers Opus agents as well as Fable. One window fits roughly
eight to ten builder runs, so round 2 spans about three windows. When a workflow stops on the
limit, resume it with `resumeFromRunId` after the reset: finished agents replay from the journal.
