# Underloom: working together

Many people build this at once, in one checkout. Read [world.md](world.md) (what we're making), [design.md](design.md) §2, 5, 6, 8 (verbs, matter, screen, jump metrics) and
[engine.md](engine.md) (rooms). Then the plan file of any region your work touches: `src/prototypes/underloom/world/plan/<region>.ts`. Everything here must be true to those; if something in them is
wrong or dull, say so to the coordinator (`main`) with a better idea, and carry on.

## Who owns what

Paths are under `src/prototypes/underloom/`. Edit only your own files. Need something elsewhere: message the owner by name, or add an *optional* field to `game/types.ts` (tiny, append-only edits).

| Name | Files |
| --- | --- |
| `main` (coordinator) | `world/plan/*`, `world/types.ts`, `fauna/web.ts`, docs, `meta.ts` |
| `engine` | `game/*` and `world/*.ts` but for `keeper`'s, `areas/mason.ts`, `index.ts`, `fauna/{nav,society,warden}.ts`, `sim/cycle.ts`, `tools/underloom/{plan,room,shot}.mjs` |
| `keeper` | `game/save.ts`, `sim/rest.ts`, `world/{life,follow,fall}.ts` |
| `boss-a` | `bosses/*`, boss models. Read [bosses.md](bosses.md) once it exists |
| `hero` | `player/*`, `sim/notions.ts`, `sim/purse.ts`, `sim/items.ts` (new: everything the plan can hand you), `models/Ravel.glb` |
| `ui` | `ui/*`, `style.css` |
| `story` | `story/*` (new), `people/*` except models and rigs, `sim/{commissions,shop}.ts` |
| `cast` | `people/figure.ts`, person models, `tools/underloom/folk` |
| `audio` | `audio/*` |
| `look` | `look/*`, `areas/palettes.ts`, `world/kits/*` |
| `architect` | `world/frame.ts`, `world/vistas.ts`, [anatomy.md](anatomy.md): what holds everything up, and what you see through every opening |
| `fauna-a` | tangle, ermine, mordant, eel, pike |
| `fauna-b` | fleece, teasel, quill, spinner, grub, bristletail |
| `fauna-c` | shears, moth, chorister, kite, scald, filament, glim, kermes |
| `fauna-d` | tatter, linkman, verger, rubbing, deckle, punch |
| region builders (named after their region) | `world/regions/<region>/*`, `tools/underloom/checks/<region>.js`. Read [regions.md](regions.md) |

A species is `fauna/<species>.ts` (its brain, a `Nature`, default export), `fauna/rigs/<species>.ts` (its body, a `RigMaker`, default export), `fauna/breeds/<species>.ts` (its words), `models/<Species>.glb` and
`tools/underloom/<Species>/`. Switch it on with one line each in `fauna/fauna.ts` (`later`) and `fauna/rigs/index.ts`. Shared files `fauna/{creature,brain,senses,relations}.ts` belong to `fauna-a`: ask, or make a small
additive change and tell them. Who eats whom is in `fauna/web.ts`.

## Rules

- **[bar.md](bar.md) says how good things have to be, and who says that they are.** Read it first. Nothing is finished because it works.

- **Git.** One branch, `claude/bold-maxwell-qes2ch`, one shared working tree. Commit often, only your own files, by name (`git add path path`), never `-A`, `stash`, `reset`, `checkout` of others' files or `rebase`. Don't push: the coordinator sends everybody's commits together about every 25 minutes. `git push` only checks: it compiles what is committed in a clean copy and says what's missing. If that's yours, commit it (types and stubs before the
  files that import them); if not, carry on. Never `--no-verify`. End every commit
  message with the two lines the coordinator gives you. No names of AI models in code, docs or commits.
- **`npx tsc --noEmit` stays clean** whenever you commit. If somebody else's half-done edit breaks it for a minute, wait; don't fix their file.
- **Machine:** 4 cores, 15 GB, no graphics card. The dev server is already up at http://127.0.0.1:5173; don't start another, reload after edits. `tools/underloom/shot.mjs` queues so that three browsers run at most: go through it. Keep any one command under 90 seconds and split slow
  checks. Close what you start, and nothing else. Scratch files go in `/tmp/claude-0/s/907905507647/scratchpad/<your name>/`, never in the repo.
- **Blender** is a Python module: `/tmp/claude-0/s/907905507647/scratchpad/blender-venv/bin/python tools/underloom/<Name>/build.py`. Read `.claude/skills/character-models/SKILL.md` before modelling. `nice` it.
- **Size:** the main `index-*.js` must not grow; only `meta.ts` is eager. A creature model is under 120 kB, a person under 250 kB. Load late.
- **Style:** dense, plain TypeScript like the files around it. Comments say why. No new dependencies. UI icons are Lucide, never emoji or symbols typed as text.
- **Words** (cards, names, labels, dialogue): plain British English, a fact and then an odd one. Specific and dry. No lore dumps, no "ancient", "whispers", "echoes", "forgotten", no chains of three adjectives, no em dashes. Never borrow names or phrases from the games that inspired us.
- **Look at your work.** Take pictures (`shot.mjs`, `fauna-sheet.mjs`), look at them critically beside the style rules in [research-art.md](research-art.md), and redo what isn't good, as often as it takes. "It compiles" is not done, and neither is "it works".
- **Play your work.** Drive the real hero or the real animal and measure.

## The progress page

The owner follows along on a page that updates live. Keep one row for yourself. How: `/tmp/claude-0/s/907905507647/scratchpad/dashboard/HOWTO.md` (load the tools with ToolSearch: `select:mcp__claude-artifacts__db_write,mcp__claude-artifacts__upload_asset`).
- Your row is `agents/<your name>`. Set it when you start, update it about every 15 minutes and whenever what you're doing changes, and set `state: done` at the end. It's written for a designer: what a player will see, in plain words, no file names.
- When something is finished and visible, add one `feed/` row **with a picture** (16:9), and move its `world/` row along (`planned`, `building`, `game`). Pictures of animals and places are what the owner enjoys most; make them good. The `world/` rows already exist at version 1.
- Never write to `state/now`; the coordinator does.

## Finishing

End with a short report to the coordinator: what works, what you measured, what doesn't work or wasn't done, and what others need to know. Be exact; nobody minds a gap that is named.
