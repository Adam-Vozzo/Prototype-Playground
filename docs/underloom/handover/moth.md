# Handover: Mothwood (`moth`, 15 rooms)

## What this is
The wood off the town and the Thrums, made of a giant's clothes: lamps, moths, Tinea the boss.
**29 December.** Mothwood is the first country after the town. The plan, places and shapes have fifteen rooms. The [score](../score/moth.md) now records three faults in each from all 37 doorways and from the paths, including the high ones.
Files: `src/prototypes/underloom/world/regions/moth/` (`hem.ts`, `fold.ts`, `bell.ts` the Lantern, `beds.ts` the Mushroom Beds, `skirt.ts` the Market, `jumper.ts` the Case-Makers, `stocking.ts` the Silk Shaft, `moon.ts` the Moon Room, `feast.ts` the Hall, `scarf.ts` the Gully, `hankie.ts` Under the Cup, `casket.ts` the Larder, `larder.ts` what breaks in it, `fur.ts` Dam Tinea, `flannel.ts` the Hole, `fringe.ts` the Root, `coats.ts`, `low.ts`, `high.ts`, `wood.ts`, `index.ts`, `things.ts`, `palette.ts`), plan `world/plan/moth.ts`,
walker hints `tools/underloom/ways/moth.js`, region check `tools/underloom/checks/mothwood.js` (`checks/moth.js` is the Moth animal, not the region).

## Where it stands

**Fourth group, for review.** Under the Cup, Dam Tinea, the Ravelled Root and the Hole in the Wood. Also the Mushroom Beds. The only change in the Market is light at the Three’s stall. After merging, rebuild the distant views of the five changed shapes.

- The walk in by the wardrobe with Running alone went through mo-1, mo-3 and mo-5, down to the flower and back up between the knitted folds to mo-6. At the ribbed knee the mushroom road looks as if it only goes straight on to market. A short green end now trails out of a case across the wet ground to the lamp at the village door. I left the red seams at the Hem, the worn tape of the Fold and the flower at the climb alone.
- The line was catching a mushroom at (-14.4, 1.14, -8). The row has moved to z = -1.9. With a level camera from five places near mo-4 the hero took the lower ring, swung, let go and floated to the door at mo-5. The high button holds an empty case.
- Under the Cup the gap faces the road. Before `#arrived` there is just the bait. With Farthing inside, three taps lift the rim and a light shows underneath. The hand lift is at the rim. Catch takes the blue handle. Paying the second guard used to give one heave out of reach, so the guard now sees the lift through.
- I left the fight and the ground of Dam Tinea as they were. The hollow by the fourth lamp is embroidery with no collision. The pale cuffs have a trail of down through the Hole to the north door. The spent lamps, your own flame and the six seconds of stillness are still hers to judge.
- Outside the region, `world/plan/moth.ts` moves `mo-notion-spore` intact to Dam Tinea alongside the Patch, both for `#tinea`. `sim/shop.ts` takes the Puffball off the Mixing Floor tray (opportunity 19). Miss Dibble’s errand stays.
- The detached tree visible from the Beds has **no room id**. I traced its maker to `linen()` in `world/vistas/ground.ts`, where trees go on the folds. Foot at (-184.39996, -91.2, 15.37903), height 10.23591, root 1. Its piece measures 25.4 m². The shared landscape and the generated views belong to the lead.
- The real hero made all 18 directed crossings of the five rooms at high water before meeting Farthing and Tinea, then all 18 at low water afterwards. The walker retried a hop at (12.7, 3.3, 2) in the Beds, a pole and a dive in the Root and two hops at (0.8, 3.4, 1.2) in the Hole. In the Beds the five throws also worked with the camera at rest (pitch 0.24). With the walker aiming down three of five missed everything. None took a mushroom.
- Catch from (10.1, 0, 0.3) at the Gully door took the handle on the first throw. The hero pulled, freed Farthing, picked up the pocket, opened mo-12 and arrived in the Market. In another run the hero paid with a mushroom and collected the same pocket.
- Died to Tinea, woke in the Case-Makers, returned to find her asleep. Won in 58.6 seconds, found both prizes, walked out both ways and came back without another fight. Separately walked up to all four lamps and put each out. Stood still at (8.15, 0, 7.4) until she woke. A check two seconds after the story flag missed the prizes. Wait through the end of her 3.4 second movement. Picked up both, came back to neither. With the old Beds save the hero kept one Puffball and neither room had a second.

- The ground test found that the hero could stand inside the caps at the back of the handkerchief. Gave the three caps solid tops and stems and checked the room again. No sinking or hovering. The knot overhead still has 0.14 m² of turned faces. Thin edges on trim in the Market, Beds and Tinea. Nothing bare or floating in the local rooms.

**Third group, approved.** The Tatter Market, Mushroom Beds, Linkman's Gully, the Moon Room and Mother's Larder. Also the Silk Shaft and the small crescent on the pocket in Lantern Hollow. Rebuild distant views after merging. The Hall plate has a new transfer, with no change to the shape of the Hall. The only edit outside Mothwood is the optional face texture in `sim/goods/china.ts`.

- Walked all 24 ordered door pairs before and after `#tinea` with Running, Ladder, Bias, Plumb and the Weight. One missed hop on each return from the cases at (12.7, 3.3, 2), then the walker found the bank. The Moon Room's first sweep of velvet stopped both ways at the Shaft door. It now lifts above the sill. The Larder has only one door. Walked in from the Hall, tried a plain head, took the Weight, broke the dish, pig, egg and parcels, plunged through the plate, left, remade both rooms and walked through the openings.
- Walked `mothwood.js` parts `market,cases,trade,gully,groove,bottom,root,rootback,eye,shaft,backdoor`. Separately, with Unpick, held Use at (-10.5, 14, -11) on the last turn towards the Cup. Took the bulb through mo-11 and mo-12 and traded it for the pin. The save remembers the seam in the Gully as `lining`. The original three trades and Candle End stay. The following group moves Puffball.
- Before the fourth group, in the Beds, turn the camera **up** towards (-11.8, 8.2, -12.4). With `drive.js` use `d.tilt = -1` here. At the default pitch the line took a mushroom on four of five tries. Looking up from all five starts near the Market road, the hero swung, let go and glided to within 11 cm of (-20, 0.1, -12.7) by the cases. The higher ring then served the Puffball.

**The toe of the stocking.** At the door walk off the shelf. The upper thread is at (1.4, 8.6, 6.95). A split under the shelf opens at (-1.5, 8.6, 9.1). Drop through it. At the bottom turn towards the light. Hop at the thread from (-1.5, 0.02, 10.72), hold forward until over the edge, then come round and hop at the upper one from (1.4, 8.6, 5.55). Walking flat-footed into the stitches misses them. For the reverse, step off towards the rungs, then pull back once held.

- With **no stitches**, 37 starts on the floor and 36 on the web. At each height I tried the centre, all four corners, the middle of each wall, the four sides and two corners of each of the four pillars, either side of the upper thread and the edge of the split. The extra floor start is directly under the split. The real hero walked to the foot, caught and climbed each thread in turn, and stood on the entrance shelf. I also fell through the split and walked and climbed back to mo-6. On both ladders I caught the top in the centre and 42 cm to either side, descended and stepped off on the floor or web. Six of six.
- A 10 cm grid using the hero's collision checks (`fits`, `ground`) and four-way flood fill found 36 isolated clearances at the walls below and eight on the web. The folds now draw in at the foot. Retested the whole square from -11.5 to 11.5 on each axis, excluding the interiors of the pillars. All 37,795 clear floor points and all 37,458 clear web points connect to their take-off. The grid complements the walks. It samples space, it does not play every point.
- The static ground check sees 45 gaps in the web where the live film is drawn, and the cake inside the Larder's live glass. Two mean normals turn back at the rolled foot of the Gully door (0.0794 m²). The distant check from the Beds sees a loose piece of wetwood and mossfelt from (-188, -92.2, 12.4) to (-181.3, -81, 18.1). No loose pieces in the local shapes.

**Second group for review.** Shapes changed in the Hem, First Fold, Lantern Hollow, the Case-Makers and the Silk Shaft. The lead rebuilds the distant views. No change to the fight, the plan or what anyone learns.
- Look in from the wardrobe door before turning. The high rail runs across the room and the low one runs away on the left. The sleeves lying on the ground carry feet now.
- First Fold has a light on the ground beside the climbing thread. Another lamp hangs against the loose lining at the top, and the door into the Hollow now spills warm light.
- The bed under the glass faces the opening. Walk in by the cord. From sleep Ravel steps out at (1.77, 0.16, -0.17), on the round quilt. The brass shoes are at the ends of the rolled edge of the glass.
- The first stitch here is Ladder. Catch belongs to the Creel. With Running alone the walker took Ladder, clung, caught the lip and went out into the Shaft in 25 seconds. The two ribs have straight inside faces where one jumps and curl over on the other side.
- In the Shaft the same spinning makes the threads and the thin film underneath. Each crossing takes its height and bend from the pieces of spoke that carry it. The four flues have torn threads and a green seam leading from one to the next.

**Walked for the second group.** All 32 ways through the five rooms, both before and after `#tinea`. From the Shaft back to the village the walker missed the hop at (-10.7, 17.2, -11.9) once in each run and found another way up. Outbound it got up the flue at the first go. Also walked `checks/mothwood.js` parts `hem,lantern,thread,cases,casesback,climb,shaft,backdoor`. In the Shaft the four climbs are 12, 16, 18 and 16 metres.

**Where to check the silk.** `ground.mjs` reports 49 hovering patches, all on the Shaft's web at 8.6 m. It sees the clip and the individual strands. The film between them is drawn by `gossamer` in the living half at 8.55 m. I stood Ravel on all 49 reported points with the game camera. Feet were on the ground within 2 cm of 8.6 m at every point. Look from (0.4, 16.2, 7.35) over the lip, then from (-9.1, 8.7, 0.6) towards the middle of the web.

**First pair, approved.** First Fold and the Eaten Hall.
- First Fold's high path has a scalloped border. The tape in the valley follows the actual triangles underfoot. Check the napkin from both ends and the hanging edge against the letters from above.
- In the Hall check both states of the Larder plate. For the open hole set `g.save.rooms['moth.hall'] = { plate: 2 }` before the room loads, or walk `checks/larder.js`. From (-9.9, 22.2, -24.75) look down, then from (-11.9, 0.3, -24.4) look back towards the chair.
- `checks/mothwood.js` now starts with `hem`. In `part=thread` the hero caught the ledge at 18.6 m, stood at 20 m, then turned and jumped down again because the walker was waiting for a pole grip at 20.4 m. The walker now accepts feet on the lip and carries on to the next point. The grip and the hero are unchanged.

**Walked for this pair.** All twenty ways through First Fold and six through the Hall, both before and after `#tinea`, with `running+ladder+bias+plumb+weight`. Also the pole without stitches, and the plate with the Larder walk. The lamp now shows under the tent from the Gully, though the way still turns off to the right of the picture. From the rim of the broken plate you see the light first. The flower mat comes fully into view on the way down.

**Since the first pair.** The stockinet in the Case-Makers no longer flickers at (-7.8, 12.7, -7.6). The lead mended the loose piece in the distant view.

## Earlier rounds

Walked by somebody else (`docs/underloom/score/moth-verdict.md`): five rooms kept, ten mended since, none redone. Nobody has judged the mends.
- **New shape in the Gully, not judged** (plan: `docs/underloom/shapes/moth.md`, "Where the light goes"): from the second bend a hem (`lip`) carries the thread to the Cup, and the light goes down a groove (`cut`) under it to the bones. The groove is about a metre higher in its middle than the plan says, or the bank hides the light from the hem. Check it with `mothwood.js` parts gully, groove, bottom.
- **The end of the scarf, finished, not judged** (same plan, section 2): mo-10 is 5 x 5; its cloth is drawn aside with `curtain`, its edge rolled and run out over the ground with `rolled`, the sill covered with `doorstep` (all `coats.ts`), and the scarf (`knit.ts`) goes through it and ends in tassels under the tablecloth. The lamp in the napkin hangs near its north mouth, and one side of that mouth is turned back: from the Gully it is what one goes home to.
- **What lies on the ground lies closer than 14 cm to something solid**, or `areas/mason.ts` takes it for a loose thing and it thins out round the hero: the scarf had a hole in it that followed one all the way down.
- Both rooms walked as somebody who has never been there: the list is at the end of `docs/underloom/score/moth.md`, with what has moved since. Four of it are mended, not judged: the wall, the third bend, half way down the Fold, and both rooms after `#tinea`. The bored stretches are left alone on purpose.
- New in `things.ts`: `breath` (the air by the standing cloth: marks `breath` where it comes up, `end` for the loose ends on top), `rested` (the wanderer's light after `#tinea`, mark `rest`), and `swarm` takes a place (`about`). First Fold has a palette of its own after `#tinea`, `mothFoldWings`, given in the plan.
- `r.mist` is a box with a hard underside. It must begin under the floor, or it is a line across the room for whoever stands as high as it begins.
- To see a room after `#tinea` start the shot in another room (`--room moth.tinea`): one that was loaded before the event has no wings.
- The floor of the groove needs the cloth beside it: a wider berth for the scarf there took 0.7 m off it and nobody got up any more (`mothwood.js` part groove finds it). And the day behind the holes in the Fold lies in front of the backing at 17.4, or the holes are black.
- Checked at the end: `through.js` both ways through every door (`running+ladder+bias+plumb`), also with `events=%23tinea` (the `#` must be written so, or no event happens); the parts of `mothwood.js` for every room touched; `room.mjs` for all fifteen, also after `#tinea`; her fight, won unhurt by the careful bot; the build.
- Triangles / draws: Case-Makers 31554 / 14 (0.86 to 1.65 s to make, on a machine that was fully busy; 12% fewer rays than before), Hall 32502 / 9, Tinea 26136 / 7, Shaft 24230 / 10, Market 24556 / 14, Fold 29225 / 15 (after `#tinea` 29663), Gully 31893 / 15 (32209), Larder 17686 / 9 (was 25818), Root 12500 / 6, Moon Room 12090 / 5.
- **A rolled edge must not stand higher than what one stands on.** The hero was up to the hips in one at the Button Eye. A button there is only sewn on; a flat `m.clip` carries the feet.
- Tinea's shadow is her own now (`Under` in `bosses/tinea.ts`), not `f.omen`: as wide as what the dive hits, with an edge, not dimmed by dust, and it follows the ground. The dust thins while she dives.
- Lights that move: `leader` (Hem, and the Gully down to the bones; marks `lead`), `diver` (Root, down to the exit; marks `dive`). Both in `things.ts`.
- The high road past Tinea has a bend more, at (-0.4, 9.5, -14.4). No fur grows between it and her.
- The first two piles of the Case-Makers' stair changed places in depth: tops at (14.6, 1.7, -13.3) and (11.7, 3.4, -11.2).
- `drapes` puts an invisible solid between the cloth and the wall, so that nobody drops in there. Not where it is given `keep`.
- Way to the Larder: thread to the west gallery, chimney to 28.4 (`ladder`), off the top and in by the open casement with the lamp in it. The way out is the plate in the gallery floor, broken with the Loom Weight that lies in there: `weight.md`. What breaks in the room is in `larder.ts`, the room itself in `casket.ts`.
- `mothwood.js` parts `moon`, `hole` and `cup` were wrong, not the rooms: latches lift by themselves, and Farthing is there only after `#arrived`.
- `hem.ts` and `fold.ts` are the rooms; `coats.ts` the pieces for the next ones: `drapes` (a side of a room, parted at its doors), `gather` (a trunk; give it `over: ground` or its skirt floats on a slope), `eaten` (a sheet with real holes), `coat`, `plate` (a button), `nibble`, `stitching`, `skin` (any curved piece of cloth).
- One plain weave to a garment, all in `look/recipes/moth.ts`: `herringbone`, `chalkstripe`, `corduroy`, `heather` (felt with a seam), and `roving` for thin sheets far off. A light tint per weave; the pattern does the rest.
- No facets: `m.quad` takes a last argument with the direction, colour and glow at each corner. `land` does it when given `soft`.
- Palettes `mothCoats` and `mothFold`. `grade` near 0 pulls everything close to the room's hue to grey, at 0.8 to one lavender; 0.6 to 0.7 leaves the cloths their own colours.
- Sun: in the Hem the holes are given (`SOUTH`) and the ray is followed to the ground; in the Fold the places on the way are given (`SPOTS`) and the holes are cut where the sun needs them. Both leave `ray` marks for the shafts; holes in the roof leave `fall`.
- The Hem's long way round has a reward: a clump of mushrooms by the Post (marks `crop`), the first of what the Tatter Market takes. Stepping off the shelf is still quicker.
- Checked: both rooms clean in room.mjs, also after `#tinea`; Hem 16540 triangles, 14 draws; Fold 22460 (was 37410), 13 draws; every pair of doors of both with `running`; `mothwood.js` hem, lantern, valley, back, gullyway, thread, scale, scaleup.
- Pieces added since: `drapes` with `quilt` and `round` (stuffed diamonds, rounded corners; weave `quilting`), `puff`, `once` (a ground that remembers its corners: halves the time of a room with ways), `coat` with `drop` (let down on a cord).
- **A solid stops lamplight, glass as well.** The bell in the Lantern is therefore put up in `index.ts` (`glass`), not in the shape. The walker's map doesn't know it: `ways/moth.js` goes round.
- Tatters look over their tables: the eye is at about 0.8, so a table top of 0.7 blinds whoever is behind it, and then they offer nothing. They stand 0.26 deep in the cloth now and 2.5 m off.
- Numbers of an earlier round (triangles, before in brackets): Hem 16540, Fold 23000 (37410), Lantern 12420 (9430), Beds 22270 (27510), Market 23864 (22440), Case-Makers 23770 (24580), Silk Shaft 22580 (22010), Moon Room 11634 (15720); 5 to 14 draws. The Market takes about 0.9 to 1.2 s to make, by how busy the machine is.
- What lies on the ground must be laid on `laid(...)`, not on the ground's own function, or it sinks in and comes out as scraps. `stitching` ends each stitch in the middle of its hole for the same reason.
- The moon is a real hole. What keeps the hero from jumping out is an invisible solid put up in `index.ts` (`r.m.clip`), because a solid in the shape would stop the light.
- Checked: all door pairs of these five with `running`, also after `#tinea`; `mothwood.js` lantern, valley, back, gullyway, thread, market, trade, scale, scaleup; the finds `mo-lint-1` (`running+bias`), `mo-pin-market`, `mo-page-lantern`, `mo-notion-spore` (`catch`). Upper floors looked at every 0.4 m for holes: none.
- Weak: see the table in the score.

**Every door-to-door way walks with running+ladder** (through.js, `rooms=moth`, `failed: nothing`, this last session): hem, firstfold (all 20 pairs), lantern, market,
garden, casemakers both ways, silkshaft (all 6), hall, gully (all 6), moonroom, farthing, tinea, hole (all 6, incl. ro-moth).
The Larder has only one door; the Root's lower one needs `plumb`.
- engine's road log earlier listed `mo-pin-market` ("it isn't there"), `mo-notion-eye` and `mo-pocket-cup` as out of reach; ways/moth.js has entries for pin and eye since. Not re-confirmed on the road.

## What is next
Wait for review of the second group. The new table at the top of the score is the list for the next pass. Never run: `through.js rooms=moth` with `knows=running` alone or `running+catch`, for the rooms the plan lets you into without the ladder.
The critic saw two test runs go wrong that passed on fresh starts (a Button Eye run ended in the Lantern, a forced jump to the Beds after the fight stalled). Cause unknown.

## How to work on it
    node tools/underloom/room.mjs moth --brief
    node tools/underloom/shot.mjs --room moth.hem --script tools/underloom/checks/through.js --query "rooms=moth&knows=running+ladder&budget=200"   # ~2.5 min
    node tools/underloom/shot.mjs --blind --room moth.hem --script tools/underloom/checks/mothwood.js --query part=gully
    node tools/underloom/shot.mjs --room moth.hall --script tools/underloom/checks/larder.js

## Learnt the hard way
- `hung(..., roof, clear)` in wood.ts takes a cocoon's threads up to the cloth overhead. A thread that ended in the air was the commonest thing hanging loose here.
- The walker jumps at "talk" scenes: `mothwood.js` clicks through speech; a scripted route that meets a Tatter needs the same.
- Silk shaft and gully need the hand-written routes in `ways/moth.js`; the walker cannot find the chimneys or the fold itself.
- A `climb` in `ways/moth.js` must aim at a height the thread reaches, or it never takes hold.
- The market pin is a three-swap chain (mushroom, oil, spark); `swaps()` in `ways/moth.js` does it.

## Against the bar (docs/underloom/bar.md)
The verdict on all fifteen is `docs/underloom/score/moth-verdict.md`; what is weak after the mends is in the table of the score, by the builder's own eye.
