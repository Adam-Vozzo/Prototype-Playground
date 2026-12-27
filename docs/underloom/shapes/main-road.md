# The main road · follow a load of wool

**Go west first.** Walk down into Mothwood, learn to climb, come out in the light high above the path you took in. Across the Ropewalk a white fringe stirs. Beyond it lies a field of snow. In the Fold the woman who combs the wool lends you a pin. Where does her wool go? Out over the stove, along the belt, up on the reels, right to the scissors.

[![Today the two branches end in a turn in place. On the proposed walk the Ladder leads up and the pin leads out to the Creel.](main-road.png)](main-road.svg)

**The test is the view back into First Fold.** Below is the valley you crossed on foot. Running away along the rim is the red stitch you saw overhead. You know where it goes without opening the map. If I had a day I’d do this return, then watch someone try it unaided. Change the recommended order only when the way out of Wray’s works too.

| From Quillon | Today | Proposed |
|---|---:|---:|
| Through Catch, repeat entries / all entries | 10 / 30 | 4 / 29 |
| Through Catch, seconds in familiar rooms / all walking | 160 / 477 (33.5%) | 64 / 447 (14.3%) |
| Through the Hook, repeat entries / all entries | 46 / 134 | 21 / 114 |
| Through the Hook, seconds in familiar rooms / all walking | 799 / 2,136 (37.4%) | 370 / 1,763 (21.0%) |
| Visits to town including the start | 6 | 3 |

The early walk saves **one room entry**. The gain is what you do in the others. The late figures include two unplayed proposals below. Keep today’s late order and the whole count is **40 / 133**, 703 / 2,106 seconds. These are the plan’s allowances. The Shaft alone took me 33 seconds against an allowance of 18.

## Four changes, in order

### 1 · Give the Ladder a view home

**Today** the way out retraces the Mushroom Beds. **Try** the green darn beside the gift. Let the bottom of it show between the two hanging cords as the lesson clears. Carry the same green round the lip into the Silk Shaft. At each of the four turns let a little of the next lamp show over the ledge. At the last turn the low light should be moonlight on the stocking. The high warm lamp is the temptation to go to dinner in Tinea’s Hall.

[![The gift between the cords, foot of the Shaft, the Moon Room and the high return to First Fold](main-road-silk.jpg)](main-road-silk.jpg)

**Played on the current geometry.** Entered the Case-Makers from the Beds, Running alone. Took Ladder and went continuously to the upper walk. From the gift, 13.3 s to the Shaft, 32.9 s up 62 m into the Moon Room, 7.1 s through the latch into Lantern Hollow, 31.6 s through the Hollow into First Fold. About 88 s of stepped play including camera stops. The walker knew the moves. That last drop and walk took almost as long as the climb.

Two tries taught me where to spend the time. The lamp post at the corner leads into the edge of the moon door if you cut diagonally. Stay inside it, then square up at local (9.25, 78, 3.3) and (10.25, 78, 3.3). At the Hollow, step out farther than the pocket’s lip, towards (−3.65, 0.2, −2.7), then round the glass by (−4.4, 0.3, 2.6). The nearer landing point hung the walker up. Put the low candle’s light on the landing below the lip. Keep the bed and a clear way back to the latch. Test a first miss in each chimney. If that sends a beginner all the way down, catch the miss on a turned cuff before recommending the loop.

**Cost.** No new door. Record the climb and descent in `ways/moth.js` and the gentle approach in `ways/fate.js`. There is no stored Mothwood region in `fate/walked` here. Prefer the loop on the first departure carrying Ladder. The model charged 50 extra route seconds for leaving the Case-Makers by `mo-5` in `choose.ts`. Scope that preference to the way home when Ladder and the other route are available. Never shut the Beds. Keep the Hall, Gully, market and both routes to Tinea.

### 2 · Give Wray a way to send the wool out

Swap the first two recommendations in `fate/goals.ts`. Quillon can still care about Wray. Send a player who heads for her first straight there. The problem with sending everybody there first is that the pin leaves the next gift on the opposite side of town.

**One new opening, between existing neighbours.** Wray painted the coal hatch shut nine times. Let her keep that joke. Leave `dr-12`, her departure scene, the storm cone and the two stranded loads on the wool lift to the Carder. Above the hatch put a small *outgoing* wool wicket. Try a sill at world **(201.3, −59.5, 20)**, facing north from the Fold. The rooms share six metres of wall. This puts the sill at Fold +4.5, Belt +18.5, directly over the +0 / +14 hatch. A 2.6 × 3 opening leaves 1.5 m between frames before trim. Check the lintel, boots, hooks and flue in section.

From Wray’s warm side, a lock in the same binding as [the count](../score/pictures/drifts.fold-tacking.jpg) shivers in the draught above the boots. A folded sack takes the pin. Give it a low step and a lip reachable from one pin even without Ladder. Hook the load on that lip. On the far side let it run down a timber slide to the existing +14 walk. Lay cleats back up beside the slide. Keep both faces usable from the moment Tacking is known, even after recalling the pin.

[![The present high walk at the coal hatch, Belt Foot, the north aisle and the red reel seen through the wire](main-road-wool.jpg)](main-road-wool.jpg)

**What works already.** In the wind I walked from the Belt side of the coal hatch to the Creel lift sill. I started again at Belt Foot and reached the Low Racks sill. Entering the Racks from the north I got through to the Turning Stair in 36.6 s. These were separate starts. The proposed wicket and early lift have **not** been built or crossed.

The Belt has a real loose cork hub. The existing pin action drives the belt *up* towards Wray. Let the outbound load coast down the still flight to the lower carrier. Keep the working uphill ride for the return. Show the rotating shaft through the frame on that return. At Belt Foot the bank and the running fleece already lead to the incline. The weak part comes next. From `cr-1` it’s 54 m along a brown floor to the start of the rolling road. From the north, hang the low bight of the existing red yarn in the light between the blue and ochre posts. It should dip behind the wire and come up on the red rolling reel. See the reel turn from the last post. The other end still needs its grand entrance.

**Cost and guardrails.** One seal (`dr-eye`, Tacking either way), two short landings and a change to the existing lift `cr-belt` in both directions (`#carder|tacking`). The lift is a separate covered carrier, independent of the loose hub. Its old description about the wind must change. Preserve the Carder’s shortcut to the stove, the direct lift to town and the change of weather. The newly accessible Belt side holds the bar of `dr-11`. Require `#carder` there before lifting it, retaining its side, or the guide routes newcomers into the back of the boss. Keep the normal approach from Picker Hall. Check an old save at the Belt, the lower hatch after the wind, and a single pin with no Ladder on both sides. Check that an early Ladder doesn’t make Wray’s count unintelligible. Let a skilful wall jump take the page.

### 3 · Make the Ropewalk a crossing

On the way up from town the first stop that matters is the slate rag and blue lamp at **−66**. Through the west opening show the warm moving light beyond the last fixed post. On the return, stand on that same landing. Let the pale ends of the Fringe lift in the opening opposite, **eight metres up** at −58. Catch the white light on the inner edge of the rising turn. The player has already climbed the lower 34 m. They need never descend them for the next stitch.

Both mouths have shutters. Put the hanging ends and their light on the Ropewalk side so the invitation works from across the shaft with the neighbour asleep. Only show the moving light beyond the west opening when it lifts.

The Hem has a good return in the striped coat. Try one small green darn where its near sleeve meets the high entry shelf, visible only from below. Leave West Fray quiet. Going out you lose the fixed lamps one at a time. Walking back they come on one at a time as you clear the washing. This is the short stretch where walking the same boards is welcome.

**Cost.** One sightline each way and a reverse walk to record from `th-9` to `th-7`. Keep the lifts, the bed, the Stair latch, the net and the high cut through Snips’ Gallery. The Gallery is good for someone who chose the Creel first. As the default after Ladder it would take you past the new east road before you had Wray’s pin. Keep its existing `STEEP` entry. The south approach and the chute remain useful for anyone arriving from town.

### 4 · Later, spend the Toll where you got it

| Today | Proposed |
|---|---|
| After Catch, home through the goods quay, up to the Provost | **Keep.** Ride up behind the wheel that looked impossible from the setts. Use Catch at the Mooring. |
| After the Provost, 16 doors to the pumps. After the Treadler, climb up through town to the Reader. | Carry the Toll straight through Card Lock into the Ear. Canyon → Index → Holes → Lace Stair → Blanks → Reader. The Toll gets you past the Blanks before Lampwick. |
| After Unpick, 19 doors to Names through town and the drowned works | Unpick the mouth of the waste chute. Fall among the white dots seen earlier in High Racks. Lower the rope ladder into Counting. Cross Low Racks to the wool carrier, ride back towards Wray, leave her loft above the snow. This time cross the Field towards the Walk, Mill and Warm Vent to the pumps. |
| The Roll lies behind a return from the Cards | Keep the dye and diving roads. After the Treadler return through the Chapel to Crank Hall. The right pedal is down. Light the space **under** its beam. Right → Underbeam → Galleries → Press → Before → Names. |
| 18 doors from the Core to the Finisher | **Keep the length for now.** Surface by the cellar stove into the same square. Take the familiar Mooring once more. From the Crown Stair on, the roof is new country because the Cards were reached through the Ear. |

**Cost.** Move Reader and Unpick together just after Toll. The slide is a genuine one-way drop. The guide normally charges 600 seconds for one. Waive it for `ca-chute` alone before the pumps, carrying Unpick, Tacking, Ladder, Catch and Bell. Keep the drop one way and the test for a route home. Keep the Last Card latch for the cautious. Without the waiver, the model still works but sends you back through the Index, with **28 repeats in 119** overall.

**Risk.** Earlier Reader, two Hands close together, no Lampwick or Plumb in the Cards, earlier access to the Roll via Unpick. Check the Reader’s difficulty, every reference to the “fourth” Hand, and the check on moving the Loom in the Core with each Hand missing. Do not advance the Loom merely for reaching Names. Prove the chute landing, `cr-13` from above, both directions of the carrier and the climb back to the Field before recommending the drop. This is a sketch. The gain depends on that whole chain.

## What draws the eye, waking to Catch

A picture walk. I used the [first road](../handover/firstroad.md), [opening pictures](../score/pictures/thrums.heap.jpg), [first-hours survey](first-hours-views.md), [newcomer’s ten](newcomer-2.md), [Mothwood review](../score/moth-verdict.md), my earlier room frames and new door views. The saved pictures span several versions. The two strips above are from this checkout. The observations below include proposals where the new road changes the answer.

| Choice | What wins now and what would help |
|---|---|
| Heap → Combings | White layers rise to the hanging line. A miss drops you onto your last choice. Leave it. At Farthing, give the little face and the live loop a moment together. The moving knot steals the scene. |
| Dripping Stair → Knot Hall | The close shutter beats the runner until you turn. Keep the satisfying discovery of its back later. Bring the edge of the red quilt into the first view of the bolt. Let the bed show above the next turn. |
| Snarl → Slipway | The hand dominates the fight. The reward keeps the eye low afterwards. Let the first hanging cord swing across the way out, its lower end in the lesson’s pool of light. |
| Slipway → Toll Road | The ship wins over the cage, reasonably. Show its launching ropes climbing to the landing. At the upper stop the old view offered the button down and an unguarded step. Check the landing from the moving cage before adding anything. |
| Toll Road → square | The number 240 pulls sideways. Let it. Turning back gives the lit round window over red steps. Keep the wheel partly hidden from the gate and judge it from the setts at world (3, −14, −4). That is the return promise. |
| Square → Undercroft | Oakum’s light, Quillon’s bridge and the jobs board all have a claim. Let the same blue rope that passes the square run taut into the hatch. Below, follow the rail round its switchback. The wool shed is fascinating. Its storm cone and closed canvas should make it safe to leave alone. Show the hanging hemp of the other lift through the stair. |
| Ropewalk → West Fray | A bright circle in the floor beats a climbing route. Keep that invitation to come back with weight. Follow the inner winding up past the Warrens to the slate rag. Beyond the west lamp keep the cold branch to Bell Pull quiet until Toll. |
| Hem → First Fold | The striped coat is right. The high red stitches in First Fold are too convincing on the first descent. Let the near cloth curl into sunlight down towards the one warm tent. Keep the high red thread visible across the cut, and the scarf to the Gully for the curious. |
| Beds → Case-Makers | Red caps take the eye downhill. The market is straight ahead at the bottom. Let an occupied window in the western pile show at the last bend. Once inside, lights appear below your boots. Follow them to the green darn. |
| Ladder → Lantern → high rim | A lamp and loose cords partly obscure the green. At the Shaft’s foot you see only the first zigzag. The moon itself is unmistakable once you turn the corner. At the new side of the Hollow the hanging ends come first. Look down to the candle, then out into day. The red thread finally belongs underfoot. |
| Ropewalk again → Fringe | The pale east lamp is higher than eye level from the west sill. See change 3. At the Fringe, keep the low side latch in shade. The uphill turn between the tassels should bleach into the white sky. |
| Lint Gate → First Field → Fold | The idle lift is a temptation. The wheel, flags and one lit window do better. Keep the roof of Wray’s house visible beyond the last flag as the ground falls away. The attic road and the animals can wait. |
| Wray → Belt → Belt Foot | From the loft follow the mittens down to the stove. The rack is already out of this line. Give the glowing fire a second, cooler light above it. Outside on the high boards you see pale wool first. Let one end bend over the rail towards the lower lift. |
| Low Racks → Turning Stair | From the town the reel behind wire is the lesson. From the north the bare boards and side bays win. See change 2. Keep the first half turn underfoot. For the last missing boards show the lower bobbin before asking for the big running leap. |
| Turning Stair → Spindle Wood | Red steps are unambiguous. Keep wheel, chimney and skilled dash. At the last turn put the first taut crossing against the light between trunks. The newcomer missed it. Give the next spindle a moving shadow on the landing. |
| High Racks → Washing Day | The wind and high sail beckon. Keep both. Give the nearer sheet a moving hem in the opening. Notice the white dot falling from the ceiling for later. The dark final sheet and [bright tongue beyond](../score/pictures/creel.cr-9-tongue.jpg) work. |
| Thread Bridge → Dowager → Run | Follow the dyed reels round the turn. Give the red thread a clean span between sleepers. The scissors can disappear close to the stage. After the fight let the newly open western gap borrow the Run’s stripe of daylight. |
| Catch → home | The checked cloth leads to the gift. Keep the salute, then the ring on the way to the fallen cage. The pinning ledge and the red way along the bottom are for a second look. Leave the deliberate skylight drop intact. |

Two debts to the other games. [Queen’s Domain](queens-domain-atlas.md) gives you one change of height to understand at a time. In the Shaft show one ledge and the lamp beyond. [Pseudoregalia](../pseudoregalia.md) lets the player who arrived early keep the advantage. A visitor who gets to Wray first should still be able to ride out with a single pin, or reach the Creel by the bobbin lift before meeting either teacher.

## What the guide and the town would owe the player

| Change | Stored walks and least equipment | People and checks |
|---|---|---|
| 1 | Record the western descent with Running alone, from Ropewalk through the gift. Then Ladder alone in addition to Running, through `mo-6, mo-7, mo-13, mo-2, mo-1, mo-road`. Try the latch from both sides before and after. | Move Quillon’s upstairs observation or Oakum’s grub into the first town visit. Today `wood` in `story/next.ts` requires Tacking. Retain it for pin-first saves. Check the first conversation lengths in `people/lines.ts`. |
| 2 | Add the opening in both plans’ surroundings, one door record and its position in `world/plan/places.ts`. Walk `dr-2 → Wray → dr-eye → cr-belt → cr-1 → cr-3`, then reverse the wool route. Check with and without the Carder and with Tacking alone. Give the guide the broken boards in Low Racks rather than the long sprint. | Keep Oakum’s missing tea, Hob’s blue rope and `told.wray`. Hold Hob’s scissors hint for someone ready to go there. Test the pin-first exception. No new speech needed at Wray. Check `wray.hatch` and `wray.down` after the Carder. |
| 3 | Store separate approaches to the two lamps and the crossing from west to east. Keep the existing thread through the Undercroft for strays. | `firstroad.js` covers the opening through town. Keep its tests and add the west turn to a focused continuation. Check the blue rope and first Wray reference still agree. |
| 4 | Record Ear → Reader without Wick, Chute → Counting, the reverse belt, Field → Walk, Foot → Underbeam, then the first roof ascent. Test without the chute waiver too. | In `next.js` and `story/next.ts` move Quillon’s cliff before Reader, Oakum’s vinegar after it. Keep Madder’s black, Quillon’s pedals and Oakum’s sheet dependent on the world state. Leave alternate orders valid. No required errand back to town to hear any of them. |

For each changed pair, run `checks/needs.js` on the named rooms and doors, including `low=1`. Refresh the affected `fate/walked` lines and their side entries with `fate-ways.mjs` in the right story states. A change of arrival door alone can invalidate the approach. Recheck `next.js` in both orders and with a late first conversation. Check the plain and skilled home paths before shipping. None of those release checks was run for this paper study.

### Counting the same road

I replayed [the guide’s stages](../../../tools/underloom/plan/fate-stages.mjs) in memory from Quillon, using the supplied `again.mjs` convention. Count the starting room once. Skip the shared room between stages. Mark rooms seen after each stage. Sum each counted room’s `plan.secs` (fallback 20), including the destination. Lift and preference costs select the path but don’t enter the sum. There were no changes of target mid-leg in the proposed run.

For reproduction, the only inputs to the model were the two goal moves above, the 50-second preference on the Case-Makers side, `dr-eye` as a two-way Tacking seal, `cr-belt` as above, the Carder condition on `dr-11`, and the conditional slide waiver. The last two are important. Leaving the bar available from the Belt can turn the supposed short road into a back entrance to the Carder. Dropping every one-way penalty would recommend falls elsewhere. No geometry, dialogue, saves, guide files or game code changed in this study.
