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

## Where it stands (27 December)
- Rough. Only the road from the town to Wray is walked (seven rooms). Everywhere else it looks for its own way or leans.
- Goals that are a fight or an event (`spot`) end at nothing yet. No model on the hero. Goals' stitches have not been matched with what stands in the rooms.
- No proof yet that a hero who does nothing but follow it gets through the game. `plan/fate.mjs` says so of the plan only.

## Learnt the hard way
- The walker takes leaps nobody should be advised to take: `drive({ gentle: true })` makes drops, high steps and sprint jumps dear.
- What is already cheap to walk may still need a written way in `ways/<region>.js`: the walker hops over whatever lies on the floor.
- A big room's map costs 200 to 500 ms of work. It is made while the Lens is down, 1.2 ms a step.
