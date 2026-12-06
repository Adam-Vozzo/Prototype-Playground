# Round 2 brief: Lane B, task 3: far halls and food

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## AD4 (Art direction, fix 4, large): Open far halls behind the machines and paint them as arcades

**Why.** By the wet rule the back wall and the machine go to ink under water, so a flood is only a lit tank where a far hall shows. r12 at t 84 has lit water in 110 of 320 columns against ref-2's 194; r01-high 79; r31-high 8. r11's gate stands on brick, so 'the gate is a silhouette in lit water' (bible section 7) cannot happen. In air the colonnade painter leaves blank panels: r12-low a flat K3 field 44 x 61 px with four bars hanging from y 35 to 90; r02's east bay a flat K3 field 18 x 115 px where ref-6 has a two-tier arcade in K1, K2, K3. r10's far hall is an arch inside a flat rectangular frame.

**Where.** Room files: r11 (a bay behind the gate, K steps as in ref-1), r21, r12 (carry the colonnade behind the volute and east of x 260), r22 (no farhall prop), r32 (farhall hidden by the bar-screen box), r01, r31. bake/farhalls.ts wallAt() for kind=colonnade: piers must stand to the floor in air and stay visible through every water band. Needs the lead's ruling first (see notes).

## AD5 (Art direction, fix 5, medium): Grow food on the machines and thin the wash

**Why.** 27 of 39 stills are under the 0.5% emitter floor, and the machines are where the references keep their food. r20's flywheel has no '+' point at all (R2 requires them in a captured room); r02's six '+' points sit at rows 27-31, mostly behind bed B, so the disc's box is 4.6% V3-V5 against ref-6's 48.7%; r12's volute has 5 points. r11's gate has the opposite fault as well: 60% of the leaf is V3-V5 (15% V4, 3% V5) against ref-1's 23.4% with no V5, so it reads as a flat green slab with few lights on it.

**Where.** Room grids: '+' on r20's wheel rim, round r02's bolt circle on both flanks, round r12's casing rim; r11's '!' anchors move from the gantry row 12 to the gate's lip. bake/flora.ts: a '*' must fill the joints within 14 px (now one run), and dim beads must fill the seam between lit heads. Check the stain step on machine plates (bake/tidechart.ts) against r11's leaf.

## What works and must not be broken

From the art direction critic:

- Every room is a building with the lights off. All 24 lights-off stills keep section hatch, cut lines, brick courses and a legible machine. This is the best defence against the 'dark cave' reading and must survive every lighting change.
- Palette discipline: 0 stray colours in 39 stills, never more than 36 on screen, no E run over 6 px, T only on the line, the line unbroken and at least 45 L* over the row beneath.
- Light is steady: 0% flicker with time frozen and 0.0025% at most live. Hues never blend; where two lights meet there is an edge, not a gradient.
- The upper works at low or high tide are close to ref-3. r20 passes the whole value table (60.9 / 22.1 / 3.7); its ash shaft, flywheel and stepped far bays are right. r10's wedge and r30's shaft hold the same look.
- r11 at low tide passes the value table (66.2 / 28.0 / 2.6) and has three owned lights, a far hall in four flat steps to S5 haze, hidden lines and a hatched section.
- The player matches the model sheet: 20 px, warm B1 body, sac under the chin, the only warm thing in the frame, 40 L* or more from its backdrop in air. The amber pool on true brick, with its brick-shaped edge and its cuts at floor and soffit, is the most reference-like thing the engine draws.
- The wet rule's port (gfx/shaders/common.ts) is faithful where its inputs are right: r12's centre bay at t 84 and r11's east bay at mid tide are flat W bands with ripple-dashed edges and specks, as ref-2 paints them.
- The Lintel stands in the arch as one more doorway with five carmine pits, and its pits flash twice before the drop.
- The tide chart is baked: the crust row shows in r01, r21 and r31 and crosses the far halls.

