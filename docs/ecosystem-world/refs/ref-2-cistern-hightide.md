# ref-2-cistern-hightide

![ref-2](ref-2-cistern-hightide@4x.png)

Painted by `tools/ecosystem-world/concept/ref2_cistern.py` (`--lights-off` renders rubric check 6).

**What this frame locks.** The wet rule and the standard for every flooded room: a lit tank under a
dark lid. The tide line is one row at y 38 across every free water column, T1 wherever the lit tank
lies under it, W5 over the Shutter's back, which shadows S(x), W1 beneath; over the head it lifts 3
px (x 205 to 237), breaks into T2 dashes and carries no mirror. Above the line everything is wall,
because the near colonnade's flat lintel closes 2 px under it: K2/K3 courses with K1 joints, a
dressed lintel course, unlit mineral rings and a tick-only gauge with four ticks left dry; no crust
and no wet band, since the room lies below high water and the line is rising. Three lights own their
pixels up there, and the snap is split by owner (brick only where the amber owns the pixel): the
player's amber (glow 0.55, radius 38, cut flat by the lid above and the walkway below, showing true
brick, pale lintel stone and a verdigris pipe), the roof well (an open shaft without bars, the way
up to the gallery; a cistern has no grate of its own, so this is its only light from outside: three
stone steps down the wall, S3 to S1) and food (float guts and a few joint beads). Below the line the
water is flat W bands with ripple-dashed edges: the far halls' light is a baked scalar dying over 40
px of depth and held under the W5 cut, giving W4 down to y 86, W3 to y 115 and W2 below; the well's
beam is one flat step on whatever band is behind it, a wedge that narrows to a point about 75 px
down and is shadowed under the Shutter. Everything behind the water is a flat step of that band: the
far colonnade at 0.62 two steps down with its feet at y 117, the one at 0.38 one step down with its
feet at y 86 (the two band edges fall on those feet), the arcaded end wall at 0.23 one step down on
its own floor line at y 67, all toward a vanishing point on the line at x 236; the near piers (25 px
wide, 160 apart) and the machine are ink with faint courses unless food lights them. Play-plane
solids keep their K2 hatch and dashed hidden lines under water and take the water's light on their
top edge. The machine is a pump: a volute casing 92 px across that fills its bay, a rising main up
the left wall through the line into the lid, and a suction main along the bed to the drowned culvert
(about 280 px by 150 in all), lit only by what grows on it. Food follows the hardware: rivet-buttons
and beaded seams thick near the bed, climbing one flank and the nozzle, the crown and the bolt
circle mostly bare, six grazed discs; along the suction main only at the piers' feet; seam-glow up
one arris of each near pier to a different height; six bead-strings floating up from the casing's
crown, two grazed short under floats. Submerged food makes three pools: surfaces V2 to V4, water V1
to V3 with no depth term, nothing above L* 50 but emitters. The animals: the Shutter (198 px long,
15 thick, flat K1, head levelled 6 px under the line with one slot and three barbels reaching the
walkway's end, plate gaps notching the outside of each bend so the silhouette is slats, 43 carmine
pixels in those gaps, its body eclipsing the bead-strings and the pier's seam); the player (20 x 6
at the end of the walkway, 3 px above the water, B1 on amber brick with an O1/O2 sac, the only warm
thing in frame); three floats riding the line with E3/E4 gut windows and K1 keels; six studs as K1
bosses, five with E3/E4 slots in the discs they grazed and one shut on the bare crown. No
foreground. Measured: 34 colours; 66% of pixels below L* 12, 29% in L* 18-50, 1.4% above 50, 0.6%
above 70; emitters 0.8% (E 317 px, O 10, T 133); every measured check of `rubric()` passes.
