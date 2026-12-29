# Underloom: start here

You are taking over a game that is half made. It was built from 24 to 26 December by about twenty agents in a cloud container; now it moves to a desktop, a new lead and a small team. This page is the way in. It assumes you remember nothing.

**Newest first: [night-29-december.md](night-29-december.md), where everything stopped and what to do before anything new.**

**Underloom** is a third-person 3D metroidvania and immersive sim in the browser: you are Ravel, small, hatted with a bell, in a river valley under one stopped afternoon, where an enormous loom stands and has fallen quiet. `src/prototypes/underloom/`, in a library of prototypes whose rules are in [CLAUDE.md](../../CLAUDE.md).

## Read, in this order (forty minutes)

1. [owner.md](owner.md): what the owner asked for, in their words. It outranks everything here.
2. [bar.md](bar.md): how good it has to be, what a finished room is, and who may say so.
3. [handover/review.md](handover/review.md): an outsider's verdict on the plan and on what stands. Written without hearing ours.
4. [world.md](world.md): the place, the story, the regions, animals, people, bosses. §3 first.
5. [score/thrums.md](score/thrums.md): how a region is written before it's built. The model for all.
6. [score/pictures.md](score/pictures.md): every region's arrival, judged from the running game.
7. Then the page of whatever you touch in [handover/](handover/), and [engine.md](engine.md) and [regions.md](regions.md) when you build.

Play it before you plan anything: `npm install`, `npm run dev`, `#/underloom`. **One person has played it so far, for half an hour: [handover/playtest.md](handover/playtest.md).** Whatever you feel in the first ten minutes is worth more than anything on these pages.

## Where it stands (27 December)

**Newer than this section and the next: [stock.md](stock.md), 28 December, after the owner finished the game.** Where the two differ, that page is right.

A room goes through three states: it stands, it dances, it sings (bar.md). **All 156 rooms stand, and every region has been gone over once in the look the owner chose. None has been signed off by the owner except the Heap.** What the outside judges found is in `score/<region>-verdict.md`, and what is still open on each region's page in `handover/`.

| | Now | Not yet |
| --- | --- | --- |
| Rooms | all remade in the soft look with loud accents; every region judged by somebody who built none of it, and most of what they found is mended | the town is one mauve-brown; Mothwood's Hall is dark where one lands |
| Size | the hero is four fifths of what they were (`SIZE` in `player/me.ts`, 1.08 m standing), with a lower jump; rooms kept their size and were checked again one by one | the owner has only played this since the first evening of it |
| Ways | `plan.mjs` says nobody can get stuck; every room's doors are walked by a script; whoever gets somewhere early can get out again | a person, beyond the town and what lies near it |
| The first hour | from waking to the trapdoor a script that follows only what it sees arrives; doors on the way hold nothing up; it runs in Firefox | the owner hasn't said whether the start feels slow |
| Opponents | all twelve can be won in their real rooms by a script; the Treadler, the Reader, the Provost and the Old Kite have bodies one can look at close by | the others are being remade or mended one at a time; second bouts aren't built |
| Sound | every blow is heard where it lands; all twelve opponents have warnings that say what to do | **no person has listened to any of it** |
| Story | opening, people, errands, three endings, credits | nobody has read it from end to end while playing |

## What to do, in order

1. **Watch the owner play** and write down where they are bored, lost, or stop to look ([playtest.md](handover/playtest.md)). Whatever they say comes before everything below.
2. **What the judges found** and isn't mended: the verdict pages, the town's light and colour first.
3. **The opponents**: a body one believes, a voice that warns. One at a time, same moves, same timing.
4. **Bring the toys forward.** `node tools/underloom/plan/wander.mjs`: after the dash at 0:24 a typical player waits until 2:48 for the next stitch and has the line only at 6:59. Aim for the pin to stand on (`tacking`) inside the first hour and the line (`catch`) in the second. Change the plan, keep `plan.mjs` at OK, then the rooms.
5. Then propose the cut to a shorter game on one page, for the owner to decide.

**Frozen:** no new rooms, species or systems.

Before a release: build, `plan.mjs`, `room.mjs <region> --brief` for all twelve, `whole.mjs`, the opening film, `checks/firstdoors.js`, `checks/arenas.js` for what was touched, `firefox.mjs`. A check that fails once on a busy machine is told from a real one by `doors.mjs . 5 --first`. **No test may be heard, seen or take the mouse** ([playtest.md](handover/playtest.md)): browsers only through `browser.mjs`.

## What the owner has decided, and what is open (26 December)

- **Decided: a shorter, excellent game** instead of 14 to 18 hours. How much shorter isn't fixed; the review guesses eight to ten hours. Don't delete anything yet: close off what isn't in the slice, make the slice sing, then propose the cut to them on one page.
- **Decided: bigger, and as deep as it is.** They found the rooms too small, and loved that it "kept going deeper and deeper". Then, of the bigger world: "the props feel too big relative to the character; and the character's jump feels too high". So the hero is small for good, props are made to their measure and the jump is lower; every room was checked for it. There is no setting for it any more.
- **Decided: no falling loom, no hunger.** "I think the toll and feeding system should be removed." Both are out (26 December): no clock, no bells before a blow, nobody runs for shelter; sleep is free, always mends everything, and moves the world on; food is only a stitch mended by a bun or Oakum's soup. In the story the reed still comes down, at night, while everybody sleeps. Pages that speak of the Beat, the Toll as an event, pips or going hungry are older than this. Animals still eat and hunt each other.
- **Decided: soft, with loud accents.** The town's misty way everywhere, strong cloth only on what deserves a look. Their choice, from [the side by sides](score/look/side-by-side.jpg); what it means for a room is at the top of [bar.md](bar.md) §1. The Heap keeps some loud cloth and wakes one up with it; the valley beyond it is soft. Show them the first two or three rooms in it before you carry it further.
  - Soft: mostly shared work, once (palettes, haze, quieter sheets), then a light pass a room. The risk is brown porridge in any room without a real source of light.
  - Accents: each placed by hand, few, where the way goes. Mothwood and the Heap are too loud all over now and have to be calmed first; Cards and Crown need light more than colour.
  - First of all: daylight under the roofs. Only about 25 of some 110 roofed rooms ask for it (`r.daylight()`), usually one line each, and it is the largest gain there is.

## How to work now

The owner asked for fewer agents and more intention, and on the evening of 26 December for many again, with their quality held: one region and one checkout each, a stop after the first room and after every phrase, the lead looks at every picture before the next, and somebody who built none of it judges. What follows still explains why the stops matter. Twenty at once were good at breadth: 156 rooms in two days. They were bad at what's needed now: everybody finished things, nobody looked at the whole, and a crowded machine made every look slow.

- **One phrase of rooms at a time in a region**, until it sings. Then the next.
- **You are the director**: play it, choose, say no, show the owner. Don't hand out what you haven't looked at yourself.
- Four helpers are ready in `.claude/agents/`: `underloom-composer` (a room or a phrase, from standing to singing), `underloom-critic` (judges, never builds), `underloom-walker` (makes ways go, never redesigns), `underloom-creature` (one animal at a time). In a tool that doesn't read that folder, paste the file as the task. The stronger model for what a player sees, feels or is led by; a lighter one for walking, checking, and work with a clear right answer.
- Give a helper the goal, the pages to read and the files it owns. Nobody signs off their own work. Read what they made and look at the pictures before you believe the report.
- [team.md](team.md) has the rules for several in one checkout (files by name, never `-A`, no resets). With worktrees they matter less.
- Commit small, open a pull request, merge when its checks are green: merging publishes the site.

## What is decided, and why

- **An open valley, not a hall and not a void.** Everything is built into ground, bank, cliff or loom, and one can see what bears it. Sky is welcome; bare nothing below the horizon isn't.
- **One stopped, late, low sun in the south-west**, until the very end, when it moves.
- **No fixed order.** Four ways out of the town at once. A region must teach its rule from nothing from every entrance; harder by how many great fights are behind one, never by health. Dark or deep rather than locked. People and the map name goals, never roads. A solver proves nobody gets stuck: `node tools/underloom/plan.mjs` must say OK after any change to a door, gate or item.
- **Nothing hurries the player.** The world moves on when they sleep, and slowly while they are awake; it never makes them stop and hide.
- **Rooms are drawn from data and pure shapes** (`world/plan/`, `world/regions/<region>/`), streamed and baked while one plays, so that there are no loading screens.
- **The bell and the crook, no gun, no numbers.** Eleven great fights; several can be ended without a blow.
- The planned length, 14 to 18 hours, comes from pretend players. Nobody has measured a person. If fewer rooms make a better game, cut: the owner asked for excellence last, and length first.

## What nobody knows yet

- How it runs on phones and ordinary computers. On a 4090 it draws 144 pictures a second in Chrome; the town fell to 37 in Firefox at 3840 wide. [handover/engine.md](handover/engine.md) says how to find out.
- What it sounds like: it was judged by numbers only. [handover/sound.md](handover/sound.md).
- How long it is, how hard it is, whether the free order feels free.
- Whether the living world makes scenes worth telling.

## Everything else

| For | Look in |
| --- | --- |
| The hero, stitches, camera | [handover/hero.md](handover/hero.md) |
| What the Loom Weight breaks | [handover/weight.md](handover/weight.md), places for it: [shapes/weight.md](shapes/weight.md) |
| Rooms, streaming, saves, all commands | [handover/engine.md](handover/engine.md), [engine.md](engine.md), [handover/living-world.md](handover/living-world.md) |
| Where a hero walking by itself gets stuck | [handover/road.md](handover/road.md) |
| Regions | `handover/<region>.md` (state), `score/<region>.md` (what it should become), `world/plan/<region>.ts` (doors, items, events) |
| Animals | [handover/animals.md](handover/animals.md), [animals-air.md](handover/animals-air.md), [animals-new.md](handover/animals-new.md) |
| Bosses | [handover/bosses.md](handover/bosses.md), [score/bosses.md](score/bosses.md), [bosses.md](bosses.md) |
| People, words, endings | [handover/story.md](handover/story.md), [cast.md](cast.md), [handover/people-models.md](handover/people-models.md) |
| Look, light, materials | [handover/look.md](handover/look.md), [research-art.md](research-art.md) |
| Interface | [handover/ui.md](handover/ui.md), `DESIGN.md` at the root |
| What bears what, room by room (long; for reference) | [anatomy.md](anatomy.md) |
| What other games taught us | [research/](research/), [handover/research.md](handover/research.md) |
| The owner's progress page | [handover/progress-page.md](handover/progress-page.md) |

The pages name commits by number. On `main` this work is one commit; the small ones are in pull request 111: `git fetch origin pull/111/head`.

When you've taken something over, change its page in `handover/` or delete it: a stale page is worse than none.
