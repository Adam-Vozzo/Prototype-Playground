# Handover: Mothwood (`moth`, 15 rooms)

## What this is
The wood off the town and the Thrums, made of a giant's clothes: lamps, moths, Tinea the boss.
**All fifteen rooms have been remade**, each one piece of clothing in plain cloth with one loud thing in it: read `docs/underloom/score/moth.md` first (idea, order, what is wrong in each room).
Files: `src/prototypes/underloom/world/regions/moth/` (`hem.ts`, `fold.ts`, `bell.ts` the Lantern, `beds.ts` the Mushroom Beds, `skirt.ts` the Market, `jumper.ts` the Case-Makers, `stocking.ts` the Silk Shaft, `moon.ts` the Moon Room, `feast.ts` the Hall, `scarf.ts` the Gully, `hankie.ts` Under the Cup, `casket.ts` the Larder, `fur.ts` Dam Tinea, `flannel.ts` the Hole, `fringe.ts` the Root, `coats.ts`, `low.ts`, `high.ts`, `wood.ts`, `index.ts`, `things.ts`, `palette.ts`), plan `world/plan/moth.ts`,
walker hints `tools/underloom/ways/moth.js`, region check `tools/underloom/checks/mothwood.js` (`checks/moth.js` is the Moth animal, not the region).

## Where it stands
**The first eight are agreed to** (Hem, First Fold, Lantern, Beds, Market, Case-Makers, Silk Shaft, Moon Room; small mends since). **Hall, Gully, Cup, Larder, Tinea, Root and Hole are remade and wait to be judged.**
- Last round, all of it checked at the end: `through.js` both ways through every door of every room (`running+ladder+bias+plumb`), every part of `mothwood.js`, `room.mjs` for all fifteen, also after `#tinea`: nothing wrong.
- Triangles / draws: Case-Makers 39926 / 15 (1.4 s to make), Hall 31840 / 9, Tinea 26108 / 7, Larder 25818 / 9, Gully 18910 / 11, Root 12500 / 6, Hole 12166 / 5, Cup 9336 / 9, First Fold 20310 / 13 (0.8 to 1.0 s).
- `drapes` puts an invisible solid between the cloth and the wall, so that nobody drops in there. Not where it is given `keep`.
- Way to the Larder: thread to the west gallery, chimney to 28.4, off the top past the glass, `bias` without a stick up through the hole at the FRONT of the gallery floor. It was the room: the hole lay too far back and the roof cloth hung into the corner.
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
- Numbers (triangles, before in brackets): Hem 16540, Fold 23000 (37410), Lantern 12420 (9430), Beds 22270 (27510), Market 23864 (22440), Case-Makers 23770 (24580), Silk Shaft 22580 (22010), Moon Room 11634 (15720); 5 to 14 draws. The Market takes about 0.9 to 1.2 s to make, by how busy the machine is.
- What lies on the ground must be laid on `laid(...)`, not on the ground's own function, or it sinks in and comes out as scraps. `stitching` ends each stitch in the middle of its hole for the same reason.
- The moon is a real hole. What keeps the hero from jumping out is an invisible solid put up in `index.ts` (`r.m.clip`), because a solid in the shape would stop the light.
- Checked: all door pairs of these five with `running`, also after `#tinea`; `mothwood.js` lantern, valley, back, gullyway, thread, market, trade, scale, scaleup; the finds `mo-lint-1` (`running+bias`), `mo-pin-market`, `mo-page-lantern`, `mo-notion-spore` (`catch`). Upper floors looked at every 0.4 m for holes: none.
- Weak: see the table in the score.

**Every door-to-door way walks with running+ladder** (through.js, `rooms=moth`, `failed: nothing`, this last session): hem, firstfold (all 20 pairs), lantern, market,
garden, casemakers both ways, silkshaft (all 6), hall, gully (all 6), moonroom, farthing, tinea, hole (all 6, incl. ro-moth).
The Larder has only one door; the Root's lower one needs `plumb`.
- engine's road log earlier listed `mo-pin-market` ("it isn't there"), `mo-notion-eye` and `mo-pocket-cup` as out of reach; ways/moth.js has entries for pin and eye since. Not re-confirmed on the road.

## What is next
Somebody who did not build it looks at all fifteen in one go. Then what they find; the table in the score says what the builder thinks weak. Still open: `through.js rooms=moth` with `knows=running` and `running+catch` for the rooms the plan lets you into without the ladder.

## How to work on it
    node tools/underloom/room.mjs moth --brief
    node tools/underloom/shot.mjs --room moth.hem --script tools/underloom/checks/through.js --query "rooms=moth&knows=running+ladder&budget=200"   # ~2.5 min
    node tools/underloom/shot.mjs --blind --room moth.hem --script tools/underloom/checks/mothwood.js --query part=larder

## Learnt the hard way
- The walker jumps at "talk" scenes: `mothwood.js` clicks through speech; a scripted route that meets a Tatter needs the same.
- Silk shaft and gully need the hand-written routes in `ways/moth.js`; the walker cannot find the chimneys or the fold itself.
- A `climb` in `ways/moth.js` must aim at a height the thread reaches, or it never takes hold.
- The market pin is a three-swap chain (mushroom, oil, spark); `swaps()` in `ways/moth.js` does it.

## Against the bar (docs/underloom/bar.md)
All rooms were looked at from their doors for the score page; the judgement is in its table. Nobody but the builder has looked at the last seven yet.
