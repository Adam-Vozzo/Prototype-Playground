# Underloom: working together

For a small team in one or a few checkouts. First [HANDOVER.md](HANDOVER.md), then this. Each file has one owner at a time: whoever has been given the room, the animal or the system. Need something in somebody else's? Ask, or make a small additive change and say so.

## Where things live

Paths are under `src/prototypes/underloom/`.

| What | Files | Its page |
| --- | --- | --- |
| The plan: doors, items, events, times, places | `world/plan/*`, `world/types.ts`, `fauna/web.ts` | [world.md](world.md) |
| Engine: streaming, baking, building kit, clock, tools | `game/*`, `world/*.ts`, `areas/mason.ts`, `index.ts`, `fauna/{nav,society,warden}.ts`, `sim/cycle.ts` | [engine.md](engine.md), [handover/engine.md](handover/engine.md) |
| Rest, saves, who is about | `game/save.ts`, `sim/rest.ts`, `world/{life,follow,fall}.ts` | [handover/living-world.md](handover/living-world.md) |
| A region | `world/regions/<region>/*`, `tools/underloom/checks/<region>.js`, `tools/underloom/ways/<region>.js` | `handover/<region>.md`, `score/<region>.md`, [regions.md](regions.md) |
| The hero | `player/*`, `sim/{notions,purse,items}.ts` | [handover/hero.md](handover/hero.md) |
| Bosses | `bosses/*` | [handover/bosses.md](handover/bosses.md) |
| Animals | `fauna/<species>.ts`, `fauna/rigs/`, `fauna/breeds/`, `models/`, `tools/underloom/<Species>/` | [handover/animals.md](handover/animals.md) |
| People and words | `story/*`, `people/*`, `sim/{commissions,shop}.ts` | [handover/story.md](handover/story.md) |
| Interface | `ui/*`, `style.css` | [handover/ui.md](handover/ui.md) |
| Sound | `audio/*` | [handover/sound.md](handover/sound.md) |
| Look, building pieces, far view | `look/*`, `areas/palettes.ts`, `world/kits/*`, `world/frame.ts`, `world/vistas/` | [handover/look.md](handover/look.md), [anatomy.md](anatomy.md) |

## Rules

- **[bar.md](bar.md) says how good things have to be, and who says that they are.** Nothing is finished because it works.
- **Git.** Several in one checkout: commit often, only your own files, by name (`git commit -- path path`; `git add` new ones by name first), never `-A`, `stash`, `reset`, `rebase` or `checkout` of others' files. A commit must compile on its own: types and stubs before what imports them (`node tools/underloom/whole.mjs` checks that). No names of AI models in code or docs.
- **Types stay clean**: `node tools/underloom/types.mjs [part of a path]`, fast, with a cache; `npm run build` before a merge.
- **Machine.** Runs of the game go through `tools/underloom/shot.mjs`, which queues them. Ask everything you want to know in one run, not one run per question; what Node can answer (`plan.mjs`, `room.mjs`) goes to Node. Stop what you start, and nothing else. Scratch files stay out of the repo.
- **Blender** is a Python module: [tools/underloom/README.md](../../tools/underloom/README.md). Read `.claude/skills/character-models/SKILL.md` before modelling.
- **Size.** The main `index-*.js` must not grow; only `meta.ts` is eager. A creature model is under 120 kB, a person under 250 kB. Load late.
- **Style.** Dense, plain TypeScript like the files around it. Comments say why. No new dependencies. Icons in the interface are Lucide, never emoji or symbols typed as text.
- **Words** (cards, names, labels, dialogue): plain British English, a fact and then an odd one. Specific and dry. No lore dumps, no "ancient", "whispers", "echoes", "forgotten", no chains of three adjectives, no em dashes. Never borrow names or phrases from the games that inspired us.
- **Look at your work** in the running game, through its own camera, and redo what isn't good, as often as it takes.
- **Play your work.** A check has an `expect` for every claim you make in your report.
- **Say what isn't so.** End with a short report: what works, what you measured, what doesn't work or wasn't done, what others need to know. Nobody minds a gap that is named.
