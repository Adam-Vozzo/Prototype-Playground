# Handover: the Thread of Fate

A notion Quillon pays for *Three readings*. Worn, and with the Lens held up, it shows a thread from the hero's hand along a way one can really go to the
next door on a recommended road, and on through it; in the goal's own room it ends round the thing. It recommends and never commands: nothing in the game
may depend on it, and somebody who goes another way finds it starting quietly from there.

## What this is
- `fate/goals.ts` what could be done next, in order, with a reason each · `choose.ts` which of them, and by which doors (only doors that open now, going one
  way costs a lot, the goal it named last is kept) · `way.ts` how one gets through the room, a little a frame · `strand.ts` how it looks · `index.ts` the
  notion itself, and `g.fate` for the checks.
- `fate/walked/<region>.json`: ways the real hero has walked, a line each. **Change a room and its ways may no longer fit**: `node tools/underloom/fate-ways.mjs --check`
  finds those, `node tools/underloom/fate-ways.mjs <region or room>` walks them again.
- In a room, best first: a walked way (joined where one is nearest); one found on the hero-sized map of the room; four metres of leaning towards the door,
  which is all it says when it knows no safe way. A stored way that doesn't fit its room is not shown.

- With the Lens just up it says at once what it can (`lean`: up to four metres towards the door), and the full way grows out of that when it is known.
- `drape.ts` is how it hangs: held up where the ground would hide it, once round in front of a doorway, and round the hero's feet (`coil`) when it goes
  off where the glass isn't looking; round the waist on a tall screen, whose glass doesn't reach the feet. The scan card changes sides rather than lie
  over its first nine metres (`place` in `ui/lens.ts`).

- What it recommends is for somebody who has just learnt to walk, not the shortest: `STEEP` in `choose.ts` makes a door dear that is hard to get to (the high
  gallery above the Thrums; the road to the Creel goes by the town's hoist), and `tools/underloom/ways/fate.js` holds the few ways of its own where the
  written one is quick and unkind. `fate-ways.mjs` marks with `!` what such a person wouldn't enjoy: long falls, leaps, dashes, long climbs.

- **What is left to do in a room** the room says itself: `r.todo(() => places)`, asked five times a second. A place is `{ id, at }`, with `wide` and `high` for a
  thing (the thread goes round it) and without `wide` for an empty spot (a small knot at `high`). `aside: true`: worth a stop on the way out, once, though the
  goal is elsewhere. `[]`: nothing here just now. `null`: a fight is on, and nothing at all is shown.
- Three ways of showing nothing in particular, all meant: a closed ring round the feet is "here, wait"; a ring with a loose end is "it goes off behind you"; nothing at
  all is a fight. A room where it shows nothing otherwise is a fault: it should at least lean towards the door.

## "Go back for them"
- The thread knows the straight road, and the third ending is off it. Nothing hints at that until somebody has stood at the last row and picked *Go back for them*
  (`story/scenes/end.ts`), which sets the flag `end.back`. From then until `end.tie` the goals are those of `fate/back.ts` and not of `goals.ts`: whoever is missing
  (`absent` in `story/now.ts`, the same list that decides `canTie` and what the panel names), the nearest first, and each at the next thing to do about it: the page
  before the Hand, a bell of one's own before the sixth. When nobody is missing, the last row. An ending seen doesn't end it, only tying off does.
- `checks/corners.js` plays it, talks and all: `after=1` with an ending seen, `off=1` with every Hand's talk broken off once, `with=` without the optional stitches.
  `fate-each.mjs --back` asks in every room that only this goes through; `fate-ways.mjs --back` walks them.
- Found by it: who broke off a Hand's talk at a question could never bring the matter up again, and the sixth Fleece fell out of the world while its room was made.

## Walking it again
- `fate-ways.mjs <region> --side` walks the road and the rooms beside it, from every door one can have strayed in by. A way is walked in the state the story
  is in when the thread asks for it (stitches and events), and `--check` builds the room in that same state.
- `fate-ways.mjs <room> --only from:to --own --tell` walks it without the written ways: often slower and kinder. If it is, `calm('<door>')` in `ways/fate.js` keeps it.
- `story/fate.mjs` puts what the town says beside the thread's goal, stage by stage. Where they part, neither is bent: it is a question for the story.

## Where it stands (27 December)
- Walked, with the rooms beside the road: Selvage, Thrums, Drifts, Creel, Cards, Harness. Elsewhere it looks for its own way or leans.
- Goals that are a fight or an event (`spot`) end at nothing yet. No model on the hero.
- No proof yet that a hero who does nothing but follow it gets through the game. `plan/fate.mjs` says so of the plan only.

## Learnt the hard way
- The walker takes leaps nobody should be advised to take: `drive({ gentle: true })` makes drops, high steps and sprint jumps dear.
- What is already cheap to walk may still need a written way in `ways/<region>.js`: the walker hops over whatever lies on the floor.
- A big room's map costs 200 to 500 ms of work. It is made while the Lens is down, 1.2 ms a step.
- "Doesn't fit its room" straight after walking it was the room built in another state of the story, or a post between the hero's shoulders. Look there first.
- A room's neighbours are made ahead, in the state the story is in then. Change the state in a check and every room that stands is out of date (`afresh` in
  `trace.mjs`): the Court still had its fight in it, and the scene before it, which has no page in Node to be on, held the hero through forty walks.
