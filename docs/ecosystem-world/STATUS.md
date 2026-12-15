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
| 3 | done | A second fix round: references repainted under R15, ten builders. Critics: art 4, motion 4, ecosystem 4, world 7, performance 4, repo 6. See `ROUNDS.md` and `rounds/round-3-critics.md`. |
| 4 | next | A short round aimed at round 3's twelve failed checks, with a regression gate. |

## Next round

**Round 4: twelve failed checks, and nothing else.** Round 3's verdicts are in
`rounds/round-3-critics.md`: art 4 (2 failed checks), motion 4 (3), ecosystem 4 (3), world 7 (0),
performance 4 (4), repo 6 (1). Four critics have stood at 4 for two rounds because each fix round
breaks things beside what it fixes. Round 4 is therefore small and gated:

- **One cause at a time.** (a) Grazing shows: a site under 0.6 in each tidal room each tide, a
  third of Studs grazing at low slack, a grazed disc and an eaten string in the compares (art 8,
  ecosystem 3.2). (b) The watched Lintel's tide: it leaves at the knock, is never drawn standing
  in a flood, does not starve at the roost (ecosystem 3.4). (c) A cut obeys capacity everywhere
  (ecosystem 3.6). (d) Den valves take the owner's ramp: brick tones only inside the amber pool
  (art 10). (e) Float life at rest in a raft; the Stud's righting teleport; the sink and fall
  sheets (motion 1, 6, 7). (f) Cost: Lintel and player draw budgets, heap back under 22.7 KB, the
  death skip at 4 ms, the first cut, the low-slack start tick (performance 5.2, 5.3, 5.6, 5.7).
  (g) `CREATURES.md` and `ENGINE.md` swept against the build (repo 6.7).
- **A regression gate.** Round 3's capture checks are the baseline (180 pass). A builder's change
  is kept only if every check that passed still passes; otherwise it is taken out.
- **Cost is judged by a same-session A/B** (the performance critic's advice), not by records from
  different days.
- Builders on Opus; the two eye critics on Fable.

**Not built, with reasons**: the Stud's sliding core from the motion critic's fix 3 (a light moving
in a slot is a pupil, R14).

**Waiting, with reasons**: saving and sound (after the fix rounds, R16); Turnkey and Shutter (when
motion and ecosystem both reach 6, R13; both are at 4); drawing between ticks (after a phone run); the Stud's sense cost
(inside budget; watch it).

**Usage limit.** The 5-hour limit covers Opus agents as well as Fable. One window fits roughly
eight to ten builder runs, so round 2 spans about three windows. When a workflow stops on the
limit, resume it with `resumeFromRunId` after the reset: finished agents replay from the journal.
