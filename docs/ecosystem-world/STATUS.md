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
| `research/rain-world.md`, `research/animal-well.md`, `research/techniques.md` | Research digests | round 0, in progress |
| `ART_BIBLE.md` | Locked visual direction, palette, lighting recipe, critic rubric | round 0, in progress |
| `refs/` | Locked reference frames, painted by code (`tools/ecosystem-world/concept/`) | round 0, in progress |
| `WORLD.md` | Map, tide, rooms, room file format | round 0, in progress |
| `CREATURES.md` | Food chain, species, player, populations | round 0, in progress |
| `ENGINE.md` | Module map, contracts, frame, tools, work split | round 0, in progress |
| `ROUNDS.md` | Log of every round: what was built, critic scores, what was reverted | not started |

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
| 0 | in progress | Research → three art-direction pitches with painted key frames → judged → locked art bible and reference frames → world, creature and engine design. Then capture tools and the engine foundation. |

## Next round

Round 0, part 2 (after the design workflow returns): review the locked references, resolve the
completeness critic's open points, then build the foundation from `ENGINE.md`'s round-1 work split.
