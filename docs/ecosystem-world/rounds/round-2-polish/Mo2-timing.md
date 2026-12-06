# Round 2 polish: Mo2, designed ticks against measured ticks

You own `src/prototypes/ebblight/player/rig.ts`, `species/float.ts`, `species/stud.ts` and
`species/lintel.ts` (drawing and animation only: change no rule that decides where an animal goes,
what it eats or when it dies, and do not touch `player/player.ts`).

The capture tool can now put each action's designed ticks from `MOTION.md` section 3 beside the
ticks it measures. Read `RULINGS.md` R14 (with its rulings) and R15's "A shut Stud has no slot to
narrow", `MOTION.md` sections 2, 3 and 7, and then every `principles/*-timing.txt`,
`*-keys.png` and twin log in `captures/round-2/T3-tools/all/principles/` (make a fresh set first
with `capture.mjs principles` and your own `--out`, since the ecology builder changed the Float
and the Lintel after that set was made).

The tools builder's findings to start from:

- The player's tail tip starts trailing on t0, not t3; after a run-stop the head settles on t10
  (designed t8), the tail on t10 (designed t20) and the gills on t25. The rig's `TRACK.TAIL`
  point stays a fixed 8.75 px from the centre in the run: either the tail's lag does not reach
  the tracked point or it does not happen.
- The Float's dart: drawn area varies by 93.5 % in the sheet (the rule is 15 %).
- The Lintel's duck eases hip height by 0.08 a tick, about 150 ticks, where `MOTION.md` 3.4 gives
  a 12-tick rise and a 30-tick drop. Its tell-and-strike and lift rest boxes are outside 10 % of
  the model sheet's.
- Many keys are marked FAIL or NOT SEEN.

Deliver: every key pose of every action of the player, the Float, the Stud and the Lintel inside
its tolerance (15 % of its phase or 1 tick), every squash and stretch inside 15 % of the rest
area, follow-through that the tracked points show, and no twins. Where the design itself is wrong
(a tick count the rig cannot meet without breaking a ruling, or a measure that counts a
neighbour's pixels), do not bend the animal: list the row and the number you propose, for the
lead. The player's physics trace must stay identical with the rig on and off.

Checks: the principles set before and after, with a table of keys passed, failed and not seen
per animal; the twelve principles scored by you for each animal (0, 1 or 2 with the evidence), as
the motion critic will; soak seed 1 passes with the same hash as before your change (you change
no rule); `npx tsc --noEmit`, lint-sim.

Evidence: working files in `captures/round-2/Mo2-timing/`; at most two images to
`updates/round-2/` named `Mo2-timing-*.png`.
