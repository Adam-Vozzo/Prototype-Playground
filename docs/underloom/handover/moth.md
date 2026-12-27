# Handover: Mothwood (`moth`, 15 rooms)

## What this is
The wood off the town and the Thrums, made of a giant's clothes: lamps, moths, Tinea the boss.
**All fifteen rooms have been remade and judged**, each one piece of clothing in plain cloth with one loud thing in it: read `docs/underloom/score/moth.md` first (idea, order, what is wrong in each room).
Files: `src/prototypes/underloom/world/regions/moth/` (`hem.ts`, `fold.ts`, `bell.ts` the Lantern, `beds.ts` the Mushroom Beds, `skirt.ts` the Market, `jumper.ts` the Case-Makers, `stocking.ts` the Silk Shaft, `moon.ts` the Moon Room, `feast.ts` the Hall, `scarf.ts` the Gully, `hankie.ts` Under the Cup, `casket.ts` the Larder, `larder.ts` what breaks in it, `fur.ts` Dam Tinea, `flannel.ts` the Hole, `fringe.ts` the Root, `coats.ts`, `low.ts`, `high.ts`, `wood.ts`, `index.ts`, `things.ts`, `palette.ts`), plan `world/plan/moth.ts`,
walker hints `tools/underloom/ways/moth.js`, region check `tools/underloom/checks/mothwood.js` (`checks/moth.js` is the Moth animal, not the region).

## Where it stands
**The region is closed.** Walked by somebody else (`docs/underloom/score/moth-verdict.md`): five rooms kept, ten mended since, none redone. Nobody has judged the mends.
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
Nothing here but what the owner finds. The table in the score says what is still weak. Never run: `through.js rooms=moth` with `knows=running` alone or `running+catch`, for the rooms the plan lets you into without the ladder.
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
