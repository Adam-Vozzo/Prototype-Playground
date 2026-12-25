# Underloom: start here

You are taking over a game that is half made. It was built from 24 to 26 December by about twenty agents in a cloud container; now it moves to a desktop, a new lead and a small team. This page is the way in. It assumes you remember nothing.

**Underloom** is a third-person 3D metroidvania and immersive sim in the browser: you are Ravel, small, hatted with a bell, in a river valley under one stopped afternoon, where an enormous loom stands and has fallen quiet. `src/prototypes/underloom/`, in a library of prototypes whose rules are in [CLAUDE.md](../../CLAUDE.md).

## Read, in this order (forty minutes)

1. [owner.md](owner.md): what the owner asked for, in their words. It outranks everything here.
2. [bar.md](bar.md): how good it has to be, what a finished room is, and who may say so.
3. [handover/review.md](handover/review.md): an outsider's verdict on the plan and on what stands. Written without hearing ours.
4. [world.md](world.md): the place, the story, the regions, animals, people, bosses. §3 first.
5. [score/thrums.md](score/thrums.md): how a region is written before it's built. The model for all.
6. [score/pictures.md](score/pictures.md): every region's arrival, judged from the running game.
7. Then the page of whatever you touch in [handover/](handover/), and [engine.md](engine.md) and [regions.md](regions.md) when you build.

Play it before you plan anything: `npm install`, `npm run dev`, `#/underloom`. **No person has ever played the big version, and it has never run on a machine with a graphics card.** Whatever you feel in the first ten minutes is worth more than anything on these pages.

## Where it stands

A room goes through three states: it stands, it dances, it sings (bar.md). **All 156 rooms stand. None has been signed off as finished.** The Toll Road, the Moth lantern and the woven town in the Roll come nearest.

@@STATE@@

## What to do, in order

@@NEXT@@

## How to work now

The owner asked for fewer agents and more intention. Twenty at once were good at breadth: 156 rooms in two days. They were bad at what's needed now: everybody finished things, nobody looked at the whole, and a crowded machine made every look slow.

- **Two or three at a time, one phrase of rooms at a time**, until it sings. Then the next.
- **You are the director**: play it, choose, say no, show the owner. Don't hand out what you haven't looked at yourself.
- Four helpers are ready in `.claude/agents/`: `underloom-composer` (a room or a phrase, from standing to singing), `underloom-critic` (judges, never builds), `underloom-walker` (makes ways go, never redesigns), `underloom-creature` (one animal at a time). In a tool that doesn't read that folder, paste the file as the task. The stronger model for what a player sees, feels or is led by; a lighter one for walking, checking, and work with a clear right answer.
- Give a helper the goal, the pages to read and the files it owns. Nobody signs off their own work. Read what they made and look at the pictures before you believe the report.
- [team.md](team.md) has the rules for several in one checkout (files by name, never `-A`, no resets). With worktrees they matter less.
- Commit small, open a pull request, merge when its checks are green: merging publishes the site.

## What is decided, and why

- **An open valley, not a hall and not a void.** Everything is built into ground, bank, cliff or loom, and one can see what bears it. Sky is welcome; bare nothing below the horizon isn't.
- **One stopped, late, low sun in the south-west**, until the very end, when it moves.
- **No fixed order.** Four ways out of the town at once. A region must teach its rule from nothing from every entrance; harder by how many great fights are behind one, never by health. Dark or deep rather than locked. People and the map name goals, never roads. A solver proves nobody gets stuck: `node tools/underloom/plan.mjs` must say OK after any change to a door, gate or item.
- **The Beat**: every so often the loom comes down, everybody takes shelter, animals too. It is the pulse of the game.
- **Rooms are drawn from data and pure shapes** (`world/plan/`, `world/regions/<region>/`), streamed and baked while one plays, so that there are no loading screens.
- **The bell and the crook, no gun, no numbers.** Eleven great fights; several can be ended without a blow.
- The planned length, 14 to 18 hours, comes from pretend players. Nobody has measured a person. If fewer rooms make a better game, cut: the owner asked for excellence last, and length first.

## What nobody knows yet

- How it runs on real machines and phones. [handover/engine.md](handover/engine.md) says how to find out.
- What it sounds like: it was judged by numbers only. [handover/sound.md](handover/sound.md).
- How long it is, how hard it is, whether the free order feels free.
- Whether the living world makes scenes worth telling.

## Everything else

| For | Look in |
| --- | --- |
| The hero, stitches, camera | [handover/hero.md](handover/hero.md) |
| Rooms, streaming, saves, all commands | [handover/engine.md](handover/engine.md), [engine.md](engine.md), [handover/living-world.md](handover/living-world.md) |
| Where a hero walking by itself gets stuck | [handover/road.md](handover/road.md) |
| Regions | `handover/<region>.md` (state), `score/<region>.md` (what it should become), `world/plan/<region>.ts` (doors, items, events) |
| Animals | [handover/animals.md](handover/animals.md), [animals-air.md](handover/animals-air.md), [animals-new.md](handover/animals-new.md) |
| Bosses | [handover/bosses.md](handover/bosses.md), [score/bosses.md](score/bosses.md), [bosses.md](bosses.md) |
| People, words, endings | [handover/story.md](handover/story.md), [cast.md](cast.md), [handover/people-models.md](handover/people-models.md) |
| Look, light, materials | [handover/look.md](handover/look.md), [research-art.md](research-art.md) |
| Interface | [handover/ui.md](handover/ui.md), `DESIGN.md` at the root |
| What other games taught us | [research/](research/), [handover/research.md](handover/research.md) |
| The owner's progress page | [handover/progress-page.md](handover/progress-page.md) |

When you've taken something over, change its page in `handover/` or delete it: a stale page is worse than none.
