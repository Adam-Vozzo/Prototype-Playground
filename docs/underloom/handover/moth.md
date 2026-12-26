# Handover: Mothwood (`moth`, 15 rooms)

## What this is
The lace forest off the town and the Thrums: stacked dark sheets, lamps, moths, Tinea the boss. Made walkable and dressed; last pass was checking.
**Now being remade room by room** in one plain cloth, with one loud lining to a view: read `docs/underloom/score/moth.md` first (idea, order, what is wrong in each room).
Files: `src/prototypes/underloom/world/regions/moth/` (`hem.ts`, `fold.ts`, `coats.ts`, `low.ts`, `high.ts`, `wood.ts`, `shapes.ts`, `index.ts`, `things.ts`, `palette.ts`), plan `world/plan/moth.ts`,
walker hints `tools/underloom/ways/moth.js`, region check `tools/underloom/checks/mothwood.js` (`checks/moth.js` is the Moth animal, not the region).

## Where it stands
**The Hem is remade twice and waits to be judged again; First Fold has had a first pass**; the other thirteen rooms still have the old look (flower pattern on everything).
- `hem.ts` and `fold.ts` are the rooms; `coats.ts` the pieces for the next ones: `drapes` (a side of a room, parted at its doors), `gather` (a trunk; give it `over: ground` or its skirt floats on a slope), `eaten` (a sheet with real holes), `coat`, `plate` (a button), `nibble`, `stitching`, `skin` (any curved piece of cloth).
- One plain weave to a garment, all in `look/recipes/moth.ts`: `herringbone`, `chalkstripe`, `corduroy`, `heather` (felt with a seam), and `roving` for thin sheets far off. A light tint per weave; the pattern does the rest.
- No facets: `m.quad` takes a last argument with the direction, colour and glow at each corner. `land` does it when given `soft`.
- Palettes `mothCoats` and `mothFold`. `grade` near 0 pulls everything close to the room's hue to grey, at 0.8 to one lavender; 0.6 to 0.7 leaves the cloths their own colours.
- Sun: in the Hem the holes are given (`SOUTH`) and the ray is followed to the ground; in the Fold the places on the way are given (`SPOTS`) and the holes are cut where the sun needs them. Both leave `ray` marks for the shafts; holes in the roof leave `fall`.
- The Hem's long way round has a reward: a clump of mushrooms by the Post (marks `crop`), the first of what the Tatter Market takes. Stepping off the shelf is still quicker.
- Checked: both rooms clean in room.mjs, also after `#tinea`; Hem 16540 triangles, 14 draws; Fold 22460 (was 37410), 13 draws; every pair of doors of both with `running`; `mothwood.js` hem, lantern, valley, back, gullyway, thread, scale, scaleup.
- Weak in the Hem: the child's coat is cut off by the top of the picture from half way down; warm lamps are few and small. In the Fold: the bottom, looking north-east, is grey on grey; the way up from the gully's door starts against a blank bank; the lint on its button still has no way for the walker.

**Every door-to-door way walks with running+ladder** (through.js, `rooms=moth`, `failed: nothing`, this last session): hem, firstfold (all 20 pairs), lantern, market,
garden, casemakers both ways, silkshaft (all 6), hall, gully (all 6), moonroom, farthing, tinea, hole (all 6, incl. ro-moth).
larder and rootdrop have only one door anybody with those stitches can use, so through.js has nothing to walk there.
- `room.mjs moth --brief`: one "wrong", in farthing: two damask faces in one plane at 8.4, 0, 7.3 (will flicker). Not fixed.
- Not re-run this session: walking with `running` alone or `catch`; finds. From the builder's last runs of `mothwood.js` (before later walker changes):
  ok: hem, lantern, valley, market, cases, shaft, hall, hole, cup, eye, breath, sit, back, tinea, root, rootback, scale, scaleup, trade.
  **NO: larder** (hall, up through the floor of the minstrels' gallery with ladder+bias; last run turned at -11.9, 14, -26). Whether the room or the check is wrong is open.
- engine's road log earlier listed `mo-pin-market` ("it isn't there"), `mo-notion-eye` and `mo-pocket-cup` as out of reach; ways/moth.js has entries for pin and eye since. Not re-confirmed on the road.

## What is next
The rest of First Fold (its bottom), then Lantern Hollow, Market, Mushroom Beds, once the Hem has been agreed to. From the last checking round, still open: (1) `through.js rooms=moth` with `knows=running` and `running+catch` for the rooms the plan lets you into without ladder;
(2) `mothwood.js --query part=larder`, then look at the gallery from where the player stands before touching the check; (3) `part=cup,eye,trade` for the finds; (4) the farthing flicker.

## How to work on it
    node tools/underloom/room.mjs moth --brief
    node tools/underloom/shot.mjs --room moth.hem --script tools/underloom/checks/through.js --query "rooms=moth&knows=running+ladder&budget=200"   # ~2.5 min
    node tools/underloom/shot.mjs --blind --room moth.hem --script tools/underloom/checks/mothwood.js --query part=larder

## Learnt the hard way
- The walker jumps at "talk" scenes: `mothwood.js` clicks through speech; a scripted route that meets a Tatter needs the same.
- Silk shaft and gully need the hand-written routes in `ways/moth.js`; the walker cannot find the chimneys or the fold itself.
- The market pin is a three-swap chain (mushroom, oil, spark); `swaps()` in `ways/moth.js` does it.

## Against the bar (docs/underloom/bar.md)
All rooms were looked at from their doors for the score page; the judgement is in its table. Known: the flicker in farthing; larder's approach unproven.
