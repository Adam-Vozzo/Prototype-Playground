# The water at a threshold

World metres, on the build that already has the vat plug at Tidemark Street. `node tools/underloom/waters.mjs --all` tests 204 crossings between 156 rooms. Leave off `--all` for the 20 touched by water. The flags in parentheses give one example for each pair. It says nothing about whether the shutter is open.

## In order of what I would mend

1. **Sluice Head to Left, dy-sluice.** The one the player can find from the street. After the Treadler lifts her tail, the cart landing in Left stands 1.4 m clear of water. Step through its shutter and be swimming under 5.2 m of dye, even if the Dyer is alive. In the other direction, float above the hidden exit. **Mended** by carrying the sides of the cart road up just past the waterline. The road drains into Left, the mill race still feeds the wheel. Follow the old handrail to the same Plumb shutter. No change to who gets through, where the lint lies or where the eel swims.
2. **Chapel to Foot, tr-13.** Plain on the optional return from the Treadler. The two pedals have released the seal. Coming back from the dry side one sees paving and the red thread going straight on through a doorway, then one is swimming 11.8 m down. On the wet side, one sees the foot of the chair high and dry. The two little splashes under the lintel acknowledge a leak but cannot hold up the chapel. **For the Treadles builder.** Keep the two-pedal seal. Give the entry landing in the Foot a second shutter at its inner end and a grated sump along one edge. Fill the short passage before the chapel leaf rises, drain it before the other lifts. Always admit a return, including after a reload on the landing. Keep the red thread unbroken through the grating.
3. **Foot to Climb, tr-14.** Easy to miss if one only compares saved games. The Foot takes 34 seconds to empty. I held the hero at the exit, set `#treadler` and watched the actual shutter. It was over 90% open at 2.9 s, water at −212.82, still 15.18 m above the dry exit. This tests the mechanism, not how early one can swim there from the last blow. **For the Treadles builder.** Give the leaf a visible float on the wet side and let it rise only when the water falls past the sill, about 15 seconds into the ebb. Keep the door available immediately on a drained save. Confirm that the hero can wait safely at the landing and that no escape depends on going through earlier.
4. **Lower priority, both sides under water.** The Treadles are a series of inverted bells. The air under different roofs carries different loads (`treadles/bed.ts`). It explains a difference of head where both lintels stay drowned. It is least convincing where the two colours or a very large head meet in a plain opening. The starkest is tr-8. Take the little inverted cup already used to give the swimmer air and turn the crown of the arch itself into one, tiled lip down, a wavering silver underside and bubbles escaping into the lower-pressure hall. Keep the swimmer below it. I would do that before making another lock. Do not level those rooms wholesale. The surfaces are the landings for the controls.

[Sluice Head, before on the left, after on the right](../score/pictures/dye.sluice-lane.jpg) · Looking towards Left, towards Sluice Head, down the road, back up it and from the quay. The first two are held at sill height on purpose. The last three let the camera and the hero float. Both columns show red dye.

[The Treadles, one side in each column](../score/pictures/treadles.heads.jpg) · The Chapel looking into the Foot and back, the exit to the Climb while draining, the same exit after draining, then tr-8 before the ebb. The hero is still swimming in the second pair.

## What the two sides showed

Each row reads from the first room to the second. Heights are the tops of water volumes at the **opening**, including trapped water. After means after the Treadler, except where named. Dry includes an empty passage above a lower pool.

| Passage | Sill | Before | After | On the walk |
| --- | ---: | --- | --- | --- |
| th-18 Long Drop / Pipe | −146 | −145.88 / dry | same | A shallow reflection inside a boxed well, a raised stone landing and dry flags beyond. No swimming. |
| dy-18 Mixing / Tidemark | −168 | −161.8 / −166 | dry / dry after Dyer | The red seal fills the opening until both are out. Keep the plug. |
| dy-sluice Sluice Head / Left | −194 | −188.8 / −184.6 | dry / dry | Before the ebb both lintels stay submerged, the two colours meet at a shutter. The Dyer changes the colour at the same height. |
| mo-root Root Drop / Kelp | −158 | −137 / −146 | −148 / −146 | The shutter stays deep inside both pools. No surface on the way through. |
| tr-2 and tr-3 Windlass / Lamp Room and Diving Bell | −162 | −137, −143.5, −150, −156.5 or empty / dry | same | A working lock. Going down triggers the plug at the shutters. Coming the other way sets it empty. Both mouths dry in the crossing check. |
| tr-4 Diving Bell / First Sump | −174 | −165.6 / −168.6 | −173.965 both | Drowned, then a film on both floors. The bell's moving air pocket is away from this door. |
| tr-5 First Sump / Crank Hall | −198 | −168.6 / −171.4 | −180 / −182.4 | Swim under the arch both ways. |
| tr-6 Crank Hall / Left | −202 | −171.4 / −184.6 | −182.4 / −195.4 | The chock changes the air under the pedal away from the opening. |
| tr-7 Crank Hall / Right | −202 | −171.4 / −197.4 | −182.4 / −181.4 | Under the lid. The vent raises the near water through −185 to −171.6 before the ebb. Lowest head is still above the lintel. |
| tr-8 Crank Hall / Chapel tower | −202 | −171.4 / −197.2 | −182.4 / −197.4 | Largest difference, 25.8 m. The tower keeps its own water above the arch even after the nave drains. |
| tr-9 Crank Hall / Eel Race | −194 | −171.4 / −175.6 | −182.4 / −175.6 | The race keeps running. Both sides drowned. |
| tr-10 Eel Race / First Sump | −194 | −175.6 / −168.6 | −175.6 / −180 | One-way current under water. |
| tr-11 Eel Race / Pike | −186 | −175.6 / −166 | same | Drowned throughout. |
| tr-12 Pike / Kelp | −178 | −166 / −146 | same | Deep both sides, strong colour change but no surface at the arch. |
| tr-13 Chapel / Foot | −220 | −197.2 / −212 | −208.2 / dry | See above. |
| tr-14 Foot / Climb | −228 | −212 / dry | dry / dry | Red seal before the win. Opens early during the ebb. |
| tr-15 Crank Hall / Low Road | −182 | −171.4 / −163.4 | dry / dry | The iron flap lifts after the ebb. The hall is then 40 cm below the sill. |
| tr-16 Low Road / Lamp Room | −168 | −163.4 / dry | dry / dry | Latch on the Low Road side. No way to that side before tr-15 opens. |
| tr-17 Right / Underbeam | −176 | −171.6 / −171 | dry / dry | The high passage is over both pools after the ebb. |

## What the numbers miss

I compared the overlapping water boxes and the surface sheets against a metre in from each face, including both ends of separate shafts. I also looked both ways in the game, holding the camera at the opening where the hero would float away. These are resting levels, not a simulation of moving water. The tool tries the four combinations of the two pedals, then the win and the town drain, each crossed against all four pump and Dyer combinations. Some are deliberately more permissive than the story. The live Windlass, Diving Bell, Right under the lid and town flood are added separately. The interior of a bell and the moving water during a drain need eyes as well. I tested the Foot exit live as well as the saved states.

No other hatch, drop or shaft touches a pool. A surface elsewhere in a room can be higher than a door. At dy-19 the street water ends behind a raised crossing with a trickle. At the dye rooms the vats have banks, including Woad when the pumps open dy-9. The Windlass top and the gallery stop a metre below tr-1. The two explicit neighbour views are clear too. Landing water is below the net from the Ropewalk. The town flood stops short of the perimeter and below the goods gate seen from the Hoist. Neither opening needs a shutter for water. The 17 cuts in `vistas/holes.ts` face outdoors. None shares an opening with an adjacent room. Only the Dry Gallery’s west arch dips below the high waterline. It looks out over the lake and has a glass boundary.
