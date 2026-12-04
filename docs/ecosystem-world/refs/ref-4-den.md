# ref-4-den

![ref-4](ref-4-den@4x.png)

Painted by `tools/ecosystem-world/concept/ref4_den.py` (`--lights-off` renders rubric check 6).

**What this frame locks.** The den, and how safety reads at a glance: a small dry valve chamber
(nook 55 x 20 px under a 10 px soffit, chamber 100 x 75 px) cut into a mass of section masonry that
fills most of the frame (K0 with the K2 hatch every 8 px, S1 cut lines, dashed K3 hidden lines for
the main under the floor, the valve's spindle extension, the bore's sealed twin and a drain), so the
pocket is enclosed on every side but one. Inside there is no food, no line, no grate and no water:
the player's organ on true brick is the whole picture, graded with `LUT_DEN` split by owner
(amber-lit pixels and the rims beside them K + B only, unlit wall K2/K3 courses with K1 joints and S1
cut lines, copper K + V). The pool (radius 48) is shaped by the architecture: cut flat under the
soffit's lip, opening past the lip's end as a broad fan up the back wall, the relieving arch and the
valve, cut by the floor, with its hot core held to about 6 px on the floor under the chin (a taller
core over a lying animal reads as a campfire). The den's machine is a gate valve on the main:
rusted iron one step darker than brick, so in the pool it is a dark mass against lit brick, with the
unlit yoke and hand-wheel kept as K3 on K2. The mouth is the one 10 px bore, copper in section (V2
flanges at both ends, V1 inside back with K2 crown and invert), 30 px long from a 5 px step. The
view out is cold and wet: the cistern at high tide, its line at y 128 just 13 px under the bore's
sill and 4 px under the crust, tank light from a far arch behind the water, the gauge board, and
the Shutter's head levelled under the line in front of the mouth, flat K1 against W3/W4 water, which
lifts the line into T2 dashes over it. The animals: the player at rest (a new lying pose, 20 x 5,
belly on the floor, B1 with a 2 px sac, facing the mouth), a stud asleep beside it in side view
(dark dome, slit gut that lights nothing), a float on the line over the Shutter's back, and the
Shutter (C2 slits on the outside of its bends, no two marks side by side at the head, so nothing
reads as a pair of eyes). Warm, small and still inside; cold, open and moving outside; the only
link is the bore. Measured: 28 colours; 90.5% of pixels below L* 12, 5.3% in L* 18-50, 0.34% above
50, 0.09% above 70; emitters 0.09%; 31 C2 pixels; every measured check of
`eblib.rubric(kind='den')` passes.
