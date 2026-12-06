# Round 2 polish: F1, the flood look

You own `src/prototypes/ebblight/light/**`, `gfx/**`, `water/**`, `bake/**` except
`bake/machines/crosshead.ts`, `world/rooms/**` (far bays, vanishing points, props and growth
points only: move no tile that a body can touch and no border tile), `world/roomfile.ts`,
`world/FORMAT.md`, `world/validate.ts` (rule 5 only), and `tools/ecosystem-world/scenarios.json`
(the staging of the compares only).

Read `RULINGS.md` R15 in full, including "After the light builder's pass", R12 "Look", R1 and R3,
`ART_BIBLE.md`'s two rules and section 13. Read the light builder's notes and numbers in
`captures/round-2/A1-light/` (`NOTES.txt`, `rubric-before-after.txt`, `farbays.txt`,
`r12-vp-experiment.png`) and the rooms builder's in `captures/round-2/A2-rooms/` if it left any.
Open at 4x with the Read tool: `refs/ref-2-cistern-hightide@4x.png`, `refs/ref-7*`, `refs/ref-6*`,
`updates/round-2/A1-light-r12-flood-before-after-ref2.png` and
`updates/round-2/A1-light-map-high-before-after.png`.

Where things stand: R15 is built (no light lands on anything under the line; an emitter is its
own pixels and a small halo). The green blobs are gone. What is left is that a flooded room is
now too dark and its machines are flat ink: eleven stills lost the rubric's middle-band check
(flood row r01, r11, r21, r31 at high tide: 16.5 to 21.8 % against 25 to 40; deep row r22 and r32:
6.7 to 11.2 % against 12 to 30; r01 and r21 at low tide just under 22). Their reference frames
pass. Capture all 12 rooms at low, t 84 and high and the five compares before you change
anything: that is your baseline.

Deliver:

1. **A machine under water keeps its drawing**: the two or three darkest steps of its own wet
   ramp, with ribs, rims, bolt circles and cut lines kept; nameable at 1x in a flood; no wash, no
   light landing on it. ref-2's volute is the model.
2. **A flood's middle values come from far water**: for each room whose flood or high-tide still
   fails the middle band, more open far bay behind its water and the far vanishing point on the
   flood line, until the bright top band and the far bays read as ref-2 and ref-7 paint them. The
   far halls stay arcades in flat steps (R12), one of them behind the machine.
3. **The eleven stills pass the middle band again** with no wash and no check lost elsewhere; the
   low-tide stills and the upper works do not change except where you intend it.
4. **The r12 compare is staged as ref-2 is** (the line 2 px over the lid, Floats on the line,
   strings below) and hangs beside it: the same bright band, the same pier silhouettes, light
   between far piers, a volute that is a snail.
5. The rooms builder got emitters to 0.5 % in r12, r30, r31 and r32, and set r12's far vanishing
   point at row 13 (at 7.6 r12's low-tide dark band fell to 51.7 %, under its floor of 55): both
   tides must pass. It could not feed r22 or open r32's far colonnade higher without losing a
   low-tide check, and its volute "is a dark silhouette, not yet ref-2's snail". R15 now lets a
   bead-string rise from any pool's bed as its own light group: change the validator's rule 5 to
   say so, and put one or two such strings by r22's Float lines (8,31) and (56,31). Keep it to
   that: the ecology builder is tuning Float numbers beside you, and two extra strings in r32
   made Floats shuttle between rooms 82,000 times in a soak.

Checks: before and after stills of all 12 rooms at low, t 84 and high, ember stills, the five
compares; `measure.py` pass and fail counts per check before and after; frozen flicker 0 in r11,
r02, r20, r00; lights-off stills still a building; validate-rooms clean and the 17 shared edges
unchanged; the soak for seed 1 passes (hashes will move: record them); `npx tsc --noEmit`,
lint-sim. Judge r12 at flood and the high-tide map against the references at 4x with your own
eyes and say plainly what still differs.

Evidence: working files in `captures/round-2/F1-flood/`; at most two images to `updates/round-2/`
named `F1-flood-*.png` (r12 beside ref-2, and the high-tide map before and after).
