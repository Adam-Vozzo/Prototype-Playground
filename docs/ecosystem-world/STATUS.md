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
| `refs/` | Locked reference frames, painted by code (`tools/ecosystem-world/concept/`) | ref-1 gallery, ref-2 cistern, ref-3 pump hall painted; ref-4 den and the set review in progress |
| `WORLD.md` | Map, tide, rooms, room file format | round 0, in progress |
| `CREATURES.md` | Food chain, species, player, populations | round 0, in progress |
| `ENGINE.md` | Module map, contracts, frame, tools, work split | round 0, in progress |
| `ROUNDS.md` | Log of every round: what was built, critic scores, what was reverted | not started |

## How agents are run (owner's standing instruction: use discretion per role)

- **Fable decides and judges; Opus builds.** The owner's instruction is to use discretion per role.
  - *Fable* (omit `model`, so the agent inherits the session model): the orchestrator, every critic
    and judge, the lead art director's accept or reject calls, the engine architect, the
    completeness critic. These steer everything downstream and produce few tokens.
  - *Opus* (`model: 'opus'` on `agent()`, `model: "opus"` on the Agent tool): researchers, painters,
    design drafters and every builder and fixer. This is where most tokens go, and a locked spec
    plus a strict critic carries the work.
  - Escalate one builder to Fable only when critics show Opus cannot reach the reference on that
    item after two rounds.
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

## Round log

| Round | State | Summary |
| --- | --- | --- |
| 0 | in progress | Done: research; three pitches judged; art bible locked; reference frames 1 to 3. Running (workflow `ebblight-round0b`): den frame, set review, WORLD.md, CREATURES.md, ENGINE.md, completeness check. Then capture tools and the engine foundation. |

## Next round

Round 0, part 2 (after the design workflow returns): review the locked references, resolve the
completeness critic's open points, then build the foundation from `ENGINE.md`'s round-1 work split.
