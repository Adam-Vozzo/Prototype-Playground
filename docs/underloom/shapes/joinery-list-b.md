# Underloom joinery review B

## Shared causes worth fixing first

Paths below start at `src/prototypes/underloom/world/`.

- **Reed’s gates stand on the seam between rooms.** `regions/reed/comb.ts:72` builds a complete little frame in `porch`, bolted halfway up each jamb. At floor level the sill is only 0.04 deep. Give it feet that can clamp a timber, a roller or a bundle of warp threads. Start with both sides of the last knot (`re-5`), then the Batten and the Hook. See the calls in `regions/reed/shapes.ts:78,155,192,231`.
- **Crown’s distant roof loses the timbers that explain what carries it.** In `vistas/regions.ts:854–923` the roof panels, posts on ties and floors below are drawn separately. From the Roost and the Sword-Arm the same brace ends are silhouetted against sky. Finish the visible bays as units, with the bearings visible from below. Check the Field perimeter at the same time, since `regions/crown/roof.ts:104` limits the local slab to 0.05 at floor level and the deeper framing comes from the vista.
- **Harness cords get packing at their ends but pass through intervening stairs.** `regions/harness/office.ts:56` places the trunks and stuffing in `four`. The flights and landings in `regions/harness/under.ts:16,52,135–138` need to leave a lined opening around each cord. The cord crosses the gold stair in Vergers and cuts the landing edge at the wind door.
- **Harness porches repeat a gap and a flat mat.** `regions/harness/office.ts:364` puts the head 0.3 above the opening and lays the mat as a single face. Seat the frame against the inner jambs and bind the mat under a projecting sill. The gap is clearest in the Updraft and the mat repeats in [Narthex](../../../out/joins-b/harness.narthex-ha-2.jpg), [Nave](../../../out/joins-b/harness.nave-ha-5.jpg), [Tuning](../../../out/joins-b/harness.tuning-ha-11.jpg) and Card Lock.
- **Shallow water exposes its rectangular boundary.** Compare `regions/cards/end.ts:440` with `regions/moth/beds.ts:82`. Hide the perimeter of the shared `r.water` surface under low banks or a wet fringe, keeping the rain reflections and the water between the beds.
- **The Roll places woven people against a wall that can be covered.** `regions/roll/woven.ts:526` puts figures beside doors against the solid wall. The Office adds non-solid pleats in front of it in `regions/roll/office.ts:41–51`. Give the figures and the doorcase one clear width in the lining. I only saw this fail in the Office.

## Ten worst views

[Contact sheet](../../../out/joinery-list-b.jpg) in reading order.

1. **reed.shed** — Last knot on the way to the duel. [out/joins-b/reed.shed-b.jpg](../../../out/joins-b/reed.shed-b.jpg)
2. **crown.swordarm** — Roof above the crossing. [out/joins-b/crown.swordarm-a.jpg](../../../out/joins-b/crown.swordarm-a.jpg)
3. **roll.office** — Core shutter beyond the desk. [out/joins-b/roll.office-lining.jpg](../../../out/joins-b/roll.office-lining.jpg)
4. **harness.moorhead** — Both sets of sunken doorsteps. [out/joins-b/harness.moorhead-ha-moor.jpg](../../../out/joins-b/harness.moorhead-ha-moor.jpg)
5. **reed.rowend** — First moving step below the hoops. [out/joins-b/reed.rowend-re-3.jpg](../../../out/joins-b/reed.rowend-re-3.jpg)
6. **reed.dents** — Foot of the teeth at the lower exit. [out/joins-b/reed.dents-back.jpg](../../../out/joins-b/reed.dents-back.jpg)
7. **harness.vergers** — First gold stair. [out/joins-b/harness.vergers-a.jpg](../../../out/joins-b/harness.vergers-a.jpg)
8. **crown.gutters** — Dragon’s chin at the King Post exit. [out/joins-b/crown.gutters-back.jpg](../../../out/joins-b/crown.gutters-back.jpg)
9. **moth.silkshaft** — Mushroom landing above the shaft. [out/joins-b/moth.silkshaft-top.jpg](../../../out/joins-b/moth.silkshaft-top.jpg)
10. **cards.stormdoor** — Rain at the weather door. [out/joins-b/cards.stormdoor-b.jpg](../../../out/joins-b/cards.stormdoor-b.jpg)

## Reading the pictures

I checked all 71 rooms in scope, leaving out `crown.walk` as requested. I used `room.mjs --brief` for the routes and `shot.mjs` for the hero’s camera. I inspected 435 frames at their native 640 × 360, including 178 door starts, two stops along each room’s route, a look back and 44 additional angles or retakes. The route samples use the walking chart and settled hero positions. Door starts include the far sides of latches and drops. I retook the Court aisle after the scene and the last crossing after the duel. The Rootdrop route includes swimming.

The ranking favours unavoidable crossings, long approaches and places where the player pauses. A second view of the same fault gets one place in the ten. “Fine” means no separate repair beyond the shared parts above. Coordinates are local hero `x, y, z` in metres, followed by the camera bearing measured from south towards east. The pictures and sheet are local to this worktree under `out/`.

## Mothwood

**moth.silkshaft · Mushroom landing above the shaft**

[out/joins-b/moth.silkshaft-top.jpg](../../../out/joins-b/moth.silkshaft-top.jpg) · `9.9, 78, 9.6` · W (-90°) · `regions/moth/stocking.ts:144–149`

At the last turn the mushroom and lamp sit on a knife-thin pink shelf with the whole drop visible underneath and no seam into the gallery. Double the stocking back under the shelf and hitch its outer corners to the gathered cloth overhead with two taut cords.

**moth.garden · Water between the mushroom beds**

[out/joins-b/moth.garden-mo-4.jpg](../../../out/joins-b/moth.garden-mo-4.jpg) · `-3.7, 0.1, -18.1` · S (0°)

Both blue channels stop at the same ruler-straight cut across the green ribs as if pieces of blue paper had been laid on them. Raise a soft bank at each end and carry dark wet threads a little way up the ribs.

**moth.silkshaft · Lower door to the Casemakers**

[out/joins-b/moth.silkshaft-b.jpg](../../../out/joins-b/moth.silkshaft-b.jpg) · `-0.7, 16, 11.5` · S (0°)

The tall bowed strips beside the square opening plunge into the herringbone floor on either side of a bare dark threshold. Gather the strips into reinforced buttonholes and bind the near edge of the threshold into the floor.

**moth.farthing · Shutter beyond the cup**

[out/joins-b/moth.farthing-b.jpg](../../../out/joins-b/moth.farthing-b.jpg) · `-4.3, 0, 6.5` · W (-90°)

The wooden shutter sits flat in an almost unbroken cream surface with only a blue hairline for a frame. Roll the blue border into a raised welt around the opening and carry the bottom turn forward as a sill.

- moth.hem — fine
- moth.firstfold — fine
- moth.lantern — fine
- moth.market — fine
- moth.casemakers — fine
- moth.hall — fine
- moth.gully — fine
- moth.moonroom — fine
- moth.larder — fine
- moth.tinea — fine
- moth.rootdrop — fine
- moth.hole — fine

## Harness

**harness.moorhead · Both sets of sunken doorsteps**

[out/joins-b/harness.moorhead-ha-moor.jpg](../../../out/joins-b/harness.moorhead-ha-moor.jpg) · `-10.7, 0, -14.1` · S (0°) · `regions/harness/front.ts:36–49`

From the town door bright slits show through the back and both sides of the steps cut into the stage, and the flight at the other door repeats the gap. Box both pockets in with timber cheeks and a full riser rebated under the deck nosing.

**harness.vergers · First gold stair**

[out/joins-b/harness.vergers-a.jpg](../../../out/joins-b/harness.vergers-a.jpg) · `3.6, 0.7, -16.9` · E (90°)

A huge twisted cord comes up through the middle of several consecutive treads, with the gold stripes still leading straight into it. Turn the flight round a small landing with a lined eye for the cord and divide the gold stripe around it.

**harness.moorhead · Posts under the HUSH sign**

[out/joins-b/harness.moorhead-a.jpg](../../../out/joins-b/harness.moorhead-a.jpg) · `-1.5, 1, -8.7` · SE (66°)

Two storey-high posts by the HUSH sign vanish straight into the pale boards with no sign of how the floor fits round them. Run a darker sill between the posts and wedge each foot through a neatly trimmed opening in it.

**harness.updraft · Bell-Maker’s landing**

[out/joins-b/harness.updraft-back.jpg](../../../out/joins-b/harness.updraft-back.jpg) · `-8.3, 22, 7` · E (74°)

The triangular cap and jambs stand proud of a second rectangular opening with blue wall showing between the two heads. Carry the jambs through to the inner frame with deep cheeks and fill the band under the cap with a proper lintel.

**harness.cardlock · Threshold from the Court**

[out/joins-b/harness.cardlock-ha-15.jpg](../../../out/joins-b/harness.cardlock-ha-15.jpg) · `7.4, 0, 9.3` · N (-162°)

The pale strip on the right ends like a sawn-off beam short of the post, just beyond a grey mat that looks painted onto the boards. Catch the mat under a wear strip and turn the low rail into the post with a shaped end block.

**harness.crownstair · Foot of the gold climbing panel**

[out/joins-b/harness.crownstair-a.jpg](../../../out/joins-b/harness.crownstair-a.jpg) · `-3.6, 24, -10.8` · SW (-49°)

The gold-edged climbing panel disappears into a broad pale deck without a curb or a visible socket. Trim a slot across two joists and seat the panel in iron shoes on either side.

**harness.stopped · Wind door landing**

[out/joins-b/harness.stopped-cr-wind.jpg](../../../out/joins-b/harness.stopped-cr-wind.jpg) · `-12.1, 2, -19` · E (90°)

A great spiral cord takes a bite out of the right edge of the landing, taking the stair trim with it. Return the trim round a scalloped edge and pack the gap with the felt used at the cord’s foot.

**harness.confessional · Screen beside the listener**

[out/joins-b/harness.confessional-b.jpg](../../../out/joins-b/harness.confessional-b.jpg) · `-1.2, 0, -2.1` · N (167°)

Every black bar ends flat on the pale partition and the whole partition stops just short of the bench behind it. Set the bars in a drilled hardwood cap and carry it into a matching end post beside the bench.

- harness.narthex — fine
- harness.nave — fine
- harness.choir — fine
- harness.refectory — fine
- harness.bellmaker — fine
- harness.tuning — fine
- harness.penitents — fine
- harness.court — fine
- harness.gallery — fine

## Cards

**cards.stormdoor · Rain at the weather door**

[out/joins-b/cards.stormdoor-b.jpg](../../../out/joins-b/cards.stormdoor-b.jpg) · `3.8, 0, 6.6` · S (-4°)

The rain lands in perfectly rectangular pools with dry right angles between them, like reflective floor tiles. Let water collect in the low board joints and darken a ragged wet margin round each pool.

**cards.index · Lower ring of drawers**

[out/joins-b/cards.index-a.jpg](../../../out/joins-b/cards.index-a.jpg) · `8.6, 0, 15.6` · S (0°) · `regions/cards/drum.ts:161–173`

At floor level the drawer fronts run straight down to the boards between bare uprights, so an entire storey of cabinetry reads like wallpaper. Set the cases on a continuous recessed plinth and carry a scuffed brass kick strip around the posts.

**cards.reading · Reader’s shelves from the entrance**

[out/joins-b/cards.reading-ca-12.jpg](../../../out/joins-b/cards.reading-ca-12.jpg) · `-13.2, 12, -13.9` · SE (55°) · `regions/cards/end.ts:229–237`

Three tiers of upright cards reach around three sides of the arena on lines so thin that the cards look pinned to the wall. Run a dark shelf nose below each row and carry the long spans on paired brackets at the panel joints.

**cards.blanks · Path to the bed**

[out/joins-b/cards.blanks-a.jpg](../../../out/joins-b/cards.blanks-a.jpg) · `-3.5, 0, 2.3` · E (70°) · `regions/cards/end.ts:168–178`

The overlapping sheets lose their edges against the woven floor and merge into a single pale zigzag. Turn up a few leading corners and give each overlap a short shadow where the next sheet slides under it.

**cards.yard · Post through the stock**

[out/joins-b/cards.yard-stack.jpg](../../../out/joins-b/cards.yard-stack.jpg) · `17, 0, 14.2` · W (-77°)

On the way round the fallen cards a dark post runs straight through a pale stack at left, even showing below its front edge. Move the stack clear of the post and let a few loose offcuts lean against its foot.

**cards.lastcard · Green turn at the upper stair**

[out/joins-b/cards.lastcard-ca-14.jpg](../../../out/joins-b/cards.lastcard-ca-14.jpg) · `-6.8, 14, -8.3` · SE (37°)

Two squared lengths of green runner overlap out of line and the brass ends beside them look like broken strips on the floor. Mitre the runner across the turn and catch its end under a stair rod between the two rail posts.

**cards.press · Inspection walk corner**

[out/joins-b/cards.press-ca-9.jpg](../../../out/joins-b/cards.press-ca-9.jpg) · `-11.5, 14, -22` · SE (61°)

The two handrails just miss each other above the corner seam and each bright piston meets its dark crosspiece without a visible bearing. Share a corner post between the rails and put a dark flanged collar round each piston.

**cards.misfile · Copies under the green lamp**

[out/joins-b/cards.misfile-a.jpg](../../../out/joins-b/cards.misfile-a.jpg) · `1.8, 0, 0.4` · W (-99°) · `regions/cards/drum.ts:449–456`

All the loose copies are perfectly flat against the floor, even where they overlap in the strongest light. Fold down a corner on a few as on the cards overhead and tuck a short shadow beneath the lifted paper.

- cards.ear — fine
- cards.canyon — fine
- cards.copyists — fine
- cards.holes — fine
- cards.lacestair — fine
- cards.chain — fine
- cards.chute — fine

## Crown

**crown.swordarm · Roof above the crossing**

[out/joins-b/crown.swordarm-a.jpg](../../../out/joins-b/crown.swordarm-a.jpg) · `4.1, 3.5, -21.4` · S (-15°)

On the long approach and crossing, the V-shaped roof braces on both sides stop in the sky a whole storey above the open timber grid. Carry the visible eaves down to the cross ties at the first complete bay on each side and seat the short braces on those posts.

**crown.gutters · Dragon’s chin at the King Post exit**

[out/joins-b/crown.gutters-back.jpg](../../../out/joins-b/crown.gutters-back.jpg) · `-5.6, 0, -32.3` · S (16°) · `regions/crown/spout.ts:222–224`

A bright gap runs under the whole black block supporting the jaw, making even that little foundation seem to float. Run two joists past the deck edge and seat the block across their ends with iron straps.

**crown.field · Exposed corner on the way to the Roost**

[out/joins-b/crown.field-end.jpg](../../../out/joins-b/crown.field-end.jpg) · `-1.3, 0, 35.1` · NW (-142°)

Looking back from the last roof corner, a square-ended timber runs free beside the left edge with open sky between it and the thin deck above. Carry the corner on a return truss, bring the joists up to it and fold the lead over a real fascia.

**crown.roost · Both eaves above the departure gate**

[out/joins-b/crown.roost-b.jpg](../../../out/joins-b/crown.roost-b.jpg) · `-18.8, 0, 9.5` · S (0°)

From beside the nest the two roof edges already hang clear of the deck, framing the red seal with rows of loose brace ends. Finish the last bay on a pair of posts flanking the approach so the same frame holds up from the nest and from the bridge.

**crown.arch · Grate at the foot of the King Post**

[out/joins-b/crown.arch-a.jpg](../../../out/joins-b/crown.arch-a.jpg) · `-13, 0.1, 0` · E (83°) · `regions/crown/post.ts:180–185`

The glowing orange strips run flat across the lead like tape and disappear under the thin round floor. Recess a single iron frame between the joists and let the light show up through its crossbars.

**crown.eaves · Upper gutter landing**

[out/joins-b/crown.eaves-back.jpg](../../../out/joins-b/crown.eaves-back.jpg) · `-14.8, 10, 19` · NE (128°)

The black post beside the copper run ends dead on the light planks and the timber above it has a square lower edge hanging over the roof. Put a shoe over a doubled joist and return the side of the timber wall onto a braced sill.

**crown.eaves · Overhead timbers from the Loft**

[out/joins-b/crown.eaves-kr-1.jpg](../../../out/joins-b/crown.eaves-kr-1.jpg) · `-10.7, 30, -20.1` · S (0°)

Two great horizontal timbers above the rail end square against the sky at different lengths, with nothing picking up either end. Bring both back to the last upright and run a diagonal shore from it under the projecting ends.

**crown.weathercock · White gangway to the lower sail**

[out/joins-b/crown.weathercock-back.jpg](../../../out/joins-b/crown.weathercock-back.jpg) · `11.3, 0, 0.5` · N (-160°)

A square tongue sticks out into space beside the round deck with a rail cut off at each end of the join. Fan the last boards out onto a radial rib, strap the ends below and take both handlines to a common newel.

**crown.cellar · Bottle bays by the far wall**

[out/joins-b/crown.cellar-back.jpg](../../../out/joins-b/crown.cellar-back.jpg) · `-7.9, 0, 7.2` · NE (130°)

Turning among the shelves puts the camera through the masonry, leaving tiers of bottles in midair above a grey void. Keep a strip of floor inside the back wall clear for the turn and give the curved bays solid backs that stop the camera.

- crown.loft — fine

## Roll

**roll.office · Core shutter beyond the desk**

[out/joins-b/roll.office-lining.jpg](../../../out/joins-b/roll.office-lining.jpg) · `5.8, 0, 0.2` · E (90°)

The shutter makes a sharp rectangle in the cream lining with no visible doorcase, and a pleat cuts the little woven figure on the right in half. Gather the lining onto a timber doorcase, turn it inside the reveal and leave a whole figure’s width beside it.

**roll.before · Projecting street landing**

[out/joins-b/roll.before-back.jpg](../../../out/joins-b/roll.before-back.jpg) · `11.6, 23, -20.6` · S (18°)

From the top steps the little blue landing and the next sloping flight project from the embroidered houses with nothing visibly carrying the outside corner. Give each turn a projecting sill on two knees picked up by the house fronts and take the gilt edging round it.

**roll.names · Tape by the pile of names**

[out/joins-b/roll.names-ro-6.jpg](../../../out/joins-b/roll.names-ro-6.jpg) · `1.2, 0, 4.2` · N (-169°)

The pale path ends square against the coil without turning up into it, like a separate strip pasted on the floor. Turn the last length up into the outer wrap with a fold and a narrow shadow underneath.

**roll.outer · Foot of the numbered timber**

[out/joins-b/roll.outer-back.jpg](../../../out/joins-b/roll.outer-back.jpg) · `28.8, 14, -1.6` · W (-102°)

The tall dark timber slices straight into the patterned cloth beside the luggage, with the pattern running right under the edge. Turn the carpet up against a low timber foot and tack the fold down around the corners.

- roll.galleries — fine
- roll.rubbings — fine
- roll.presser — fine
- roll.core — fine
- roll.stairs — fine

## Reed

**reed.shed · Last knot on the way to the duel**

[out/joins-b/reed.shed-b.jpg](../../../out/joins-b/reed.shed-b.jpg) · `-12.6, 0, 10.4` · SE (29°)

The seal stands like a lone rectangular door set on the white threads, with the next floor sticking out past both sides and clear sky all around. Make it a working clamp across the warp, spreading the strands into a crossbeam under the posts and leading the red lacing back along both edges.

**reed.rowend · First moving step below the hoops**

[out/joins-b/reed.rowend-re-3.jpg](../../../out/joins-b/reed.rowend-re-3.jpg) · `31.6, 18, 12.2` · W (-104°) · `regions/reed/index.ts:204–235`

The orange tread appears to float in front of the first hoop because it hides its own handle from the spot where you wait to jump. Fork the helper’s handle into two visible arms under the near corners of the step, leaving the timed jump clear.

**reed.dents · Foot of the teeth at the lower exit**

[out/joins-b/reed.dents-back.jpg](../../../out/joins-b/reed.dents-back.jpg) · `25.5, 0, -6.6` · W (-96°) · `regions/reed/shapes.ts:26–28`

The teeth meet a broad pale bearer in a row of hard square cuts with no sign of a socket, even at arm’s length. Seat them in a continuous slotted iron comb with a dark rebate and put a keeper plate across its end.

**reed.fell · Looking back across the last knot**

[out/joins-b/reed.fell-reverse.jpg](../../../out/joins-b/reed.fell-reverse.jpg) · `-2, 22, -18` · N (-180°)

From the far side of the last knot the gold binding stops square and a whole width of white floor sticks out sideways as thin as paper under the green shelter. Carry the binding into the gate clamp and turn the white threads round a visible roller beneath the shelter.

**reed.batten · Lower landing facing the hoops**

[out/joins-b/reed.batten-b.jpg](../../../out/joins-b/reed.batten-b.jpg) · `-26.6, 0.3, -9.5` · NW (-135°)

The stays have convincing feet but the square gate beyond them sits astride the change of deck with nothing connecting it to the purple frame. Carry the landing bands up the jambs and pin a return brace into the first upright behind each one.

**reed.hook · Return view from the shears**

[out/joins-b/reed.hook-home.jpg](../../../out/joins-b/reed.hook-home.jpg) · `1, 0, 7` · NE (125°)

Beyond the last shutter a line of trees and a tall post appear to float in the pale sky where the distant ground washes out. Bring a darker fold of hillside up around the trunks and carry a narrow line of shade along its crest.

- reed.armfoot — fine
