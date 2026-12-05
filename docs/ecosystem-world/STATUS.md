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
| `MOTION.md` | The twelve principles per animal: key poses, tick counts, what is measured, the critic's table | being written (round 2); `research/animation-principles.md` is its digest |
| `ENGINE.md` | Module map, contracts, frame, light and water, tools, round-1 work split | done |
| `RULINGS.md` | The lead's decisions on open points. **Wins over the other documents** | done; add to it, never around it |
| `CRITICS.md` | Checks and the 0 to 10 scale for the six critics | done |
| `ROUNDS.md` | Log of every round: what was built, critic scores, what was reverted | rounds 0 and 1 |
| `rounds/round-N-critics.md` | The six critics' full verdicts for round N: checks, evidence, fixes | round 1 |
| `updates/` | Images sent to the owner as visual updates | ongoing; at most 3 MB a round from round 2 (R13) |
| `captures/` | Each round's capture set. Not in git: regenerate with `node tools/ecosystem-world/capture.mjs all --name round-N` | round 1 |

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
| `Nav` and `Ecology` widened so species stop importing eco and bake internals (anchor positions, room range, string length, the bite, wader routes, lairs, the roost) | repo and ecosystem critics, R13 | round 2, the architect's pass (first step) |
| Pipeline tells the game about a lost or restored context; the game stops the sim and calls `Shell.fail` | repo critic | round 2, architect's pass, then lanes P and G |
| The player's body turns upright in a two-tile shaft; the validator uses the engine's body | world critic, R13 | round 2, architect's pass, then lanes Y and B |
| Movers: door states the sim steps and a current the player and Floats feel (`world/movers.ts`) | world critic | round 2, architect's pass, then lane M |
| Bench numbers: per-frame CPU series, heap growth, cut cost, background time (`Game.stats`) | performance critic | round 2, architect's pass, then lanes G and T |
| A sprouted colony needs its own light group and a re-solve | ecosystem critic, R13 | round 2, lanes E and P |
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

**Also running**: workflow `ebblight-motion-principles`, run `wf_2c116aa5-de3`, for the owner's
motion guidance (R14): a research digest (`research/animation-principles.md`), `MOTION.md`, a lead
animation director's review of it, then `kit/motion.ts`. The briefs of builders Y1, S1, S2, E2, T1,
M and D already carry R14.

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

**Waiting, with reasons**: saving and sound (after the fix round); Turnkey and Shutter (when motion
and ecosystem both reach 6, R13); drawing between ticks (after a phone run); the Stud's sense cost
(inside budget; watch it).

**Usage limit.** The 5-hour limit covers Opus agents as well as Fable. One window fits roughly
eight to ten builder runs, so round 2 spans about three windows. When a workflow stops on the
limit, resume it with `resumeFromRunId` after the reset: finished agents replay from the journal.
