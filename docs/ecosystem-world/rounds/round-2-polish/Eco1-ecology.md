# Round 2 polish: Eco1, the last holes in the ecology

You own `src/prototypes/ebblight/eco/**`, `species/float.ts` and `tools/ecosystem-world/soak.mjs`.

Read `RULINGS.md` R13 (with "Rulings made during round 2"), `CREATURES.md` sections 2.1, 4 and 5,
`CRITICS.md` section 3, and the integrator's findings below. The rooms builder (A2) has just put
food on the lines in r21, r31, r32, r22 and r12 and the light builder changed baked light, so
take a fresh soak baseline on seeds 1 to 3 before you change anything.

The integrator found:

- Floats flow one way along the drowned row (r01, r02, r12, r22, r32: 39 tide moves into r32 and
  7 back in 20 tides) and starve there: 38 of 42 starvations on seed 1.
- r31's Floats ride the tide down to r32 and none come back, so r31's lair has no prey for six
  tides and its Lintel starves at tide 13.
- No Float dozes or sinks in two minutes of a watched room (the doze's score, 0.35, cannot win),
  so two motion sheets cannot be staged.
- A drained count still jumps to the nearest open line instead of staying stranded
  (`abstractCount`, when `nav.carry` returns -1).
- Sprouts count toward biomass as lit though none is painted. A1 and A2 have now built the
  painter and the light resolve: make `sproutsLit` and the biomass figure follow them (R13).

**Added by the lead after the motion builder's report** (`RULINGS.md` R15, "Prey read the tell
too"). For this one item you also own `species/lintel.ts`. A watched Lintel catches on nearly
every strike (17 of 20), so under R13's economy it strikes about once in two tides and the strike
is almost never seen. Make Floats under a Lintel answer its tell: they dart away on the second
flash, and those still within 10 px of the comb's middle when it lands are caught. The Lintel
strikes when it is hungry and prey is under its span. Aim: in r11 held in view, about one strike a
low slack and about half of them catches; the unwatched catch rate set to the watched one as R13
asks; the soak still passing.

**Two more findings, from the rooms and tools builders.** (1) Floats over a room's pool capacity
shuttle between rooms on every tide step: with two more strings in r32 a soak logged 82,000
migrations in 20 tides and the census hit its ceiling of 60. A Float that has just been carried
stays where it lands until the tide's next phase. (2) In the procession at the knock a Lintel
walks into r21 and stands stuck at about x 135, y 149 from t 46 to the end of high slack (the
moments capture shows it; S1 saw the same stall on r21's mound). You own `species/lintel.ts` for
this as well: find whether it is the route (`eco/nav.ts`) or the walk, and fix it, so every live
Lintel is at the roost at every high slack.

Deliver a Float that circulates: carried down on the ebb and back up on the flood through the
same water links, so no room is a sink; a census of 30 to 50; births within 10 % of deaths; no
room where more than a third of the map's Float starvations happen. No Lintel starves in 20 tides
on seeds 1 to 3. Doze and sink can happen and do, in a watched room, within two minutes of a
quiet low slack. Fix causes (routes, food, scores), never the clamps or the cap.

Checks: the soak on seeds 1, 2 and 3 for 20 tides and on seed 1 for 60, before and after, with
the table of releases, births, deaths by cause and by room, and tide moves by link in each
direction; equal hashes on a repeat run; Node probes for the doze and for a stranded Float;
`npx tsc --noEmit`, lint-sim.

Evidence: working files in `captures/round-2/Eco1-ecology/`; at most two images to
`updates/round-2/` named `Eco1-ecology-*.png` (a census chart over 20 tides before and after is
a good one).
