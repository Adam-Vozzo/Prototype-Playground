# Joinery on the way to Selvage and beyond

## Shared causes worth fixing first

Source paths start at `src/prototypes/underloom/`. Short region paths start at `src/prototypes/underloom/world/regions/`. The pictures show what reads from the walk. A joint can exist in the mesh and still disappear from that angle.

- **Timber meets the floor without a foot.** In `world/regions/creel/scaffold.ts:72`, `uprights()` starts each post at floor level and adds straps at ten-metre intervals. A shoe tied across the boards here reaches the Low and High Racks, Spindles and the Run. Give the same shoe to the separate Hoist post in `creel/west.ts:457` and turn the blue runner around it. The Toll Road lamp line has its own plain posts in `thrums/road.ts:437`.
- **The brace follows the cloth edge.** In `areas/selvage/kit.ts:598`, `awning()` puts both lower ends at half the cloth width from centre. At the stall in `areas/selvage/square.ts:359–368` that is 2 m each way, while the posts are 1.55 m out. Let the caller give the bearing points or supply a crosspiece when the cloth overhangs. Check the right end from the counter.
- **The street loses its edge.** `areas/selvage/streets.ts:41` lays kerbs along the main way. The separate gate alley at lines 448–454 lays two faces just above the deck, and `world/regions/selvage/ways.ts:234–236` lays thin boxes along the hatch walk. Both need a visible bed where the stone meets timber. Keep the gaps left by borrowed kerbstones.
- **A door frame alone has to stand for the whole building.** `world/regions/selvage/bits.ts:14` makes a freestanding portal whose sill spans just the opening. At `selvage/mooring.ts:275–276` the walk ends inside the width of the posts. Give exposed portals a full bearing and a short return onto the walk. Check both sides of the link, including the staves in `selvage/ways.ts:270`.
- **Square passages lose their depth head on.** `world/kit.ts:133–157` already lines the cut and draws a sill. `world/regions/treadles/bed.ts:158` uses slab reveals above and below the tide mark. Carry a projecting stone head and one turned course around these mouths so they read from the quay and from the surface. The repeated wet passages below are sightings of this one fix.
- **Brackets and doorways meet a painted distance.** In `world/regions/dye/steam.ts:39` the walls themselves are steam. The corbels and portals in `dye/cellar.ts:208,234` need a little solid wall at their backs, especially at `dye/vent.ts:112` and `dye/mixing.ts:227–229,307–308`. The surviving steps in `thrums/landing.ts:219` have the same visual problem against pale arches. Show the bearing at each old bracket and leave the broken flight broken.
- **Dye covers the grain and joints.** `world/regions/dye/dress.ts:200` lays stains as solid patches. The red trail in `dye/chalk.ts:175` does this separately. Preserve the colour cue but show the underlying surface and let the wet edge follow a few joints.

## Ten worst views

[Contact sheet](../../../out/joinery-a.png) in reading order. I put the first climb, town entrance and places where the player stops to talk ahead of equally bare joints on short detours.

1. [Town · The loose brace at the book stall](../../../out/join-a/19-town-detail5_63_1_117_90.jpg)
2. [Toll Road · Daylight under the gate buildings](../../../out/join-a/06-tollroad-detail5_310_72_-20_103.jpg)
3. [Town · The open roof behind the oven](../../../out/join-a/19-town-detail9_169_120_262_209.jpg)
4. [Mooring · The doorway on the bottom button](../../../out/join-a/22-mooring-detail1_140_0_140_180.jpg)
5. [Combings · Comb teeth through fleece](../../../out/join-a/02-combings-detail3_36_50_-34_282.jpg)
6. [Town · Three floor finishes at the gate](../../../out/join-a/19-town-detail1_-221_1_123_90.jpg)
7. [Town · Loose slabs on the hatch walk](../../../out/join-a/19-town-detail6_221_0_-177_270.jpg)
8. [Drowned Landing · Stair brackets over the pool](../../../out/join-a/18-landing-detail1_-180_120_-57_90.jpg)
9. [Mixing Floor · The doorway in the steam](../../../out/join-a/72-mixing-detail1_183_220_-131_170.jpg)
10. [Field · The house above the red wheel](../../../out/join-a/40-field-detail1_-340_220_-155_100.jpg)

## Reading the list

All 84 rooms in these six regions are covered. I looked at 516 hero-camera pictures at capture size, including all 224 door ends, the start, a short walk and a look back in each room, plus extra positions along the routes. I used `shot.mjs` with room starts and placed the hero for the extra views. This samples the ordinary approaches in the starting world state. It does not test a continuous playthrough or later repairs. Some arrivals are locked, one-way, in water or over a drop, and some return views are obscured.

Each picture is local to this worktree. Positions are the hero’s room-local x, y, z in metres rounded to tenths. The view is the camera bearing clockwise from north (−z), with east at 90°. The numbered entries match the sheet. Within each region the most visible problems come first.

## Thrums

| Place and view | Picture | What shows | What a builder would do |
| --- | --- | --- | --- |
| **2.** Toll Road, last flight to the town gate · `(31, 7.2, -2)` E 103° | [`out/join-a/06-tollroad-detail5_310_72_-20_103.jpg`](../../../out/join-a/06-tollroad-detail5_310_72_-20_103.jpg) | Bright slits run under the buildings on both sides of the stair, making the stonework look suspended above the timbers. | Run the gate sill out under both wings, with short oak knees down to the great beam below. |
| **5.** Combings, first climb · `(3.6, 5, -3.4)` W 282° | [`out/join-a/02-combings-detail3_36_50_-34_282.jpg`](../../../out/join-a/02-combings-detail3_36_50_-34_282.jpg) | Every orange tooth cuts straight into the pale fleece on the right with no change in the pile at its foot. | Pack a ridge of wadding between the teeth and bind the compressed edges with a few coarse stitches. |
| **8.** Drowned Landing, from Dry Gallery · `(-18, 12, -5.7)` E 90° | [`out/join-a/18-landing-detail1_-180_120_-57_90.jpg`](../../../out/join-a/18-landing-detail1_-180_120_-57_90.jpg) | The broken flight over the pool has a pair of brackets under every tread, each ending against bright air. | Leave the breaks in the flight and sink each surviving pair into a damp pier between the arches. |
| Toll Road, approach by the barrel · `(12, 4.5, -6)` E 100° | [`out/join-a/06-tollroad-detail1_120_45_-60_100.jpg`](../../../out/join-a/06-tollroad-detail1_120_45_-60_100.jpg) | The tall black post carrying the lamp line at left has a flat end set straight into the soft verge. | Stand it on a cross-timber pegged to the road edge and heap the turf against the timber. |
| Combings, back to the Heap · `(-7, 0, 4)` SW 245° | [`out/join-a/02-combings-detail2_-70_0_40_245.jpg`](../../../out/join-a/02-combings-detail2_-70_0_40_245.jpg) | The return hole is a ruler-cut rectangle in a flat pale wedge between the two rolls, with a bright seam under the sill and the left roll apparently afloat. | Pin a folded cuff round the opening beneath the top roll and bank loose stuffing against both feet. |
| Knot Hall, end of the red runner · `(-18.7, 0, 15)` N 355° | [`out/join-a/04-knot-detail2_-187_0_150_355.jpg`](../../../out/join-a/04-knot-detail2_-187_0_150_355.jpg) | The thick handrope disappears into a black upright that itself ends flush against the boards. | Take a turn round a belaying pin on the upright and strap its foot to a crossboard. |
| Slipway, lift yard · `(20.6, 0, -6.7)` E 90° | [`out/join-a/05-slipway-back_206_0_-67_90.jpg`](../../../out/join-a/05-slipway-back_206_0_-67_90.jpg) | The shutter sits flush in a banded wall with no visible guides and the pale timbers balance on cut corners at left. | Set a squared frame on a continuous sleeper with chocks for the spare timbers and a groove for the shutter. |
| Heap, facing the exit · `(7.9, 2.4, -0.5)` E 105° | [`out/join-a/01-heap-detail2_79_24_-5_105.jpg`](../../../out/join-a/01-heap-detail2_79_24_-5_105.jpg) | The stitches at the sack edges stop just short of the smooth striped insert around the first door, leaving the fabric and frame visibly separate. | Turn the sack hems over the jambs and lace them through the frame above the opening. |
| Stair, looking back into the passage · `(-6, 0, -4)` N 340° | [`out/join-a/03-stair-detail1_-60_0_-40_340.jpg`](../../../out/join-a/03-stair-detail1_-60_0_-40_340.jpg) | A fine bright seam traces the join between the curved passage floor and the boards beneath the lamp. | Cut a curved threshold across the board ends and run the skirting into it. |
| Gallery, stalls · `(-8, 0, 0.3)` E 90° | [`out/join-a/13-gallery-detail1_-80_0_3_90.jpg`](../../../out/join-a/13-gallery-detail1_-80_0_3_90.jpg) | The gilded front over the aisle looks like a ribbon suspended across the curtain, with the carpet running straight underneath. | Return the gilded edge into the side walls and show a pair of carved brackets between the stalls. |
| Weights, lower entry · `(16.1, 0, 2.3)` W 270° | [`out/join-a/14-weights-th-20_161_0_23_270.jpg`](../../../out/join-a/14-weights-th-20_161_0_23_270.jpg) | Two straight black posts punch clean through sloping tile courses and the near paving changes size on a single line. | Give each post a raised stone shoe with cut tiles around it and turn the nearest course across the threshold. |
| Garden, poppies · `(2, 0, 4.8)` S 163° | [`out/join-a/10-garden-back_20_0_48_163.jpg`](../../../out/join-a/10-garden-back_20_0_48_163.jpg) | The enormous cup sits on an unbroken green slope without so much as a dark contact ring, and even the flower stems look stuck on. | Sink its foot into a crushed circle of turf and gather earth and leaves around the stems. |
| Warrens, west opening · `(-6.6, 0.1, 14.3)` W 270° | [`out/join-a/08-warrens-back_-66_1_143_270.jpg`](../../../out/join-a/08-warrens-back_-66_1_143_270.jpg) | The quilt has stitches everywhere except round the knife-square hole where it meets the plank passage. | Turn the cut edges back around a wooden hoop and sew them down with the same broad stitches. |
| Ropewalk, undercroft hatch · `(12.6, -1.1, -1)` E 90° | [`out/join-a/07-ropewalk-back_126_-11_-10_90.jpg`](../../../out/join-a/07-ropewalk-back_126_-11_-10_90.jpg) | The door and a short dark rectangle of boards look pasted on the vast blank strip beneath the hanging skeins. | Extend the boards to the hanging rail and bind the two side posts into the outer turn of rope. |
| Westfray, return along the suspended walk · `(10.6, 0, 0.3)` E 90° | [`out/join-a/12-westfray-back_106_0_3_90.jpg`](../../../out/join-a/12-westfray-back_106_0_3_90.jpg) | The pale walk runs straight into a flush, differently grained rectangle with no indication of where it is fastened. | Wrap the last cloth panel over a wall cleat and carry its ends up as the doorposts. |
| Pipe, foot of the stairs · `(-12.6, 0, 0.3)` W 271° | [`out/join-a/16-pipe-back_-126_0_3_271.jpg`](../../../out/join-a/16-pipe-back_-126_0_3_271.jpg) | Three saturated bands end in a single straight cut across the water before the stone step, like a printed mat. | Let the colours trail unevenly from three stained joints under the lowest step. |

`thrums.fringe` — fine

`thrums.jawrun` — fine

`thrums.bellpull` — fine

`thrums.longdrop` — fine

## Selvage

| Place and view | Picture | What shows | What a builder would do |
| --- | --- | --- | --- |
| **1.** Town, the Ha’penny Three’s stall · `(6.3, 0.1, 11.7)` E 90° | [`out/join-a/19-town-detail5_63_1_117_90.jpg`](../../../out/join-a/19-town-detail5_63_1_117_90.jpg) | The right awning brace ends in a bright gap beside the upright, in view the whole time you stand at the counter. | Bolt a crosspiece to both uprights and land the braces on its projecting ends. |
| **3.** Town, second landing towards Berth · `(16.9, 12, 26.2)` SW 209° | [`out/join-a/19-town-detail9_169_120_262_209.jpg`](../../../out/join-a/19-town-detail9_169_120_262_209.jpg) | A wedge of sky splits the left roof slope from the great gable beyond the oven, exposing the flat inside of the building. | Carry the roof to the ridge and over the gable on projecting purlins, with a bargeboard closing the edge. |
| **4.** Mooring, bottom button facing town · `(14, 0, 14)` S 180° | [`out/join-a/22-mooring-detail1_140_0_140_180.jpg`](../../../out/join-a/22-mooring-detail1_140_0_140_180.jpg) | The square timber surround projects past both edges of its tiny bridge, with sky behind and below the left corner. | Run two splayed knees from the button rim to a full-width sill and return the sides onto the bridge as short windbreaks. |
| **6.** Town, first step through the gate · `(-22.1, 0.1, 12.3)` E 90° | [`out/join-a/19-town-detail1_-221_1_123_90.jpg`](../../../out/join-a/19-town-detail1_-221_1_123_90.jpg) | Flagstones stop at a strip of bare deck, pink setts start again like a mat and the arch piers sit straight on boards. | Bed the piers on broad stone feet and tie them with a cross-sill that holds the first row of setts. |
| **7.** Town, blue line to the hatch · `(22.1, 0, -17.7)` W 270° | [`out/join-a/19-town-detail6_221_0_-177_270.jpg`](../../../out/join-a/19-town-detail6_221_0_-177_270.jpg) | The pale slabs look like loose paper rectangles stuck to the deck and the load of the upper house comes down to a bare post beyond them. | Set the stones in a recessed timber bed with a dark lip and key the post into its outer beam. |
| Town, looking back towards the square from the north · `(2, 0.1, -25)` S 180° | [`out/join-a/19-town-detail14_20_1_-250_180.jpg`](../../../out/join-a/19-town-detail14_20_1_-250_180.jpg) | The two diagonal braces under the left half of the broken bridge end in air in front of the house. | Seat both low ends on a wall plate tied into the floor beams and leave the break in the span. |
| Town, mooring landing · `(-19.7, 34, -46)` S 180° | [`out/join-a/19-town-detail8_-197_340_-460_180.jpg`](../../../out/join-a/19-town-detail8_-197_340_-460_180.jpg) | Two huge cream staves pierce the boards like unfinished blocks, with a handrail ending beside them. | Notch the deck rim round each stave, strap the cut edges and take the handrail to a bolted eye. |
| Town, turn into the square · `(-6, 0, 12)` NE 62° | [`out/join-a/19-town-detail3_-60_0_120_62.jpg`](../../../out/join-a/19-town-detail3_-60_0_120_62.jpg) | The pink paving cuts across the boards in a straight line just short of the square’s raised kerb, leaving a triangular scrap of bare deck. | Turn the end of the kerb round the bend and fit short setts into the corner. |
| Undercroft, foot of stair · `(-12, 0, 22)` N 0° | [`out/join-a/20-undercroft-detail1_-120_0_220_0.jpg`](../../../out/join-a/20-undercroft-detail1_-120_0_220_0.jpg) | The stair stringers on the right end in sharp diagonal cuts in the pale deck beside a dark gap under the flight. | Seat both stringers in a single cross-sleeper with iron straps like those higher up the flight. |

`selvage.berth` — fine

`selvage.cellar` — fine

## Creel

| Place and view | Picture | What shows | What a builder would do |
| --- | --- | --- | --- |
| Hoist, arrival from the Run · `(-3.7, 30, -6.1)` S 180° | [`out/join-a/36-hoist-detail1_-37_300_-61_180.jpg`](../../../out/join-a/36-hoist-detail1_-37_300_-61_180.jpg) | A black upright lands squarely across the blue runner just inside the door and hides the turn. | Cut a keyed shoe into the deck and bend the runner around it to meet the crosswise strip. |
| Spindles, lit aisle · `(13, 0, 14.3)` W 270° | [`out/join-a/28-spindles-detail1_130_0_143_270.jpg`](../../../out/join-a/28-spindles-detail1_130_0_143_270.jpg) | The flat black end of the central post seems planted on a rectangle of light while the spindles beside it have weighty turned feet. | Set it into a low iron collar with two bolt heads and a contact shadow. |
| Threadbridge, winding drum · `(14.3, 42, -1)` S 180° | [`out/join-a/33-threadbridge-detail1_143_420_-10_180.jpg`](../../../out/join-a/33-threadbridge-detail1_143_420_-10_180.jpg) | The two splayed legs carrying the giant drum disappear diagonally into bright floorboards with nothing to stop them spreading. | Seat the legs in notched timber skids and tie them together under the axle. |
| Run, lower aisle · `(10.3, 0, 12.1)` N 0° | [`out/join-a/35-run-cr-12_103_0_121_0.jpg`](../../../out/join-a/35-run-cr-12_103_0_121_0.jpg) | The pale boards seem to lead straight under a dark, unshod upright. | Fit a square collar and turn the cut boards round its foot. |
| High Racks, cart by the tall spool · `(26, 0, 1)` W 270° | [`out/join-a/30-highracks-detail2_260_0_10_270.jpg`](../../../out/join-a/30-highracks-detail2_260_0_10_270.jpg) | The broad strapped timber left of the cart ends flush on the planks with no sign of the load below. | Seat it in a low iron shoe pinned to the joist under the cart track. |
| Low Racks, green row · `(-7.7, 0, 34.1)` N 0° | [`out/join-a/25-lowracks-cr-thrums_-77_0_341_0.jpg`](../../../out/join-a/25-lowracks-cr-thrums_-77_0_341_0.jpg) | The green support ends on the bare boards with no pad or fixing, repeated down the coloured rows. | Carry the existing iron straps down to a shoe across two boards. |
| Reacher, below the entry · `(1, 0, 0.3)` E 90° | [`out/join-a/37-reacher-back_10_0_3_90.jpg`](../../../out/join-a/37-reacher-back_10_0_3_90.jpg) | The incline shows a single smooth triangular side with a blunt toe laid on the floor like a wedge. | Build the cheek from planks with a pitched stringer, a cleat at the toe and a tie at the head. |
| Crab Shelf, first slope · `(-6.8, 17.3, 9.3)` W 270° | [`out/join-a/29-crabshelf-back_-68_173_93_270.jpg`](../../../out/join-a/29-crabshelf-back_-68_173_93_270.jpg) | The green runner breaks at the lip and reappears from underneath the landing, with the two ends offset. | Return the runner over a rounded nosing and pin it to the first sloping plank. |

`creel.beltfoot` — fine

`creel.counting` — fine

`creel.turning` — fine

`creel.windgap` — fine

`creel.washing` — fine

`creel.dowager` — fine

`creel.flue` — fine

## Drifts

| Place and view | Picture | What shows | What a builder would do |
| --- | --- | --- | --- |
| **10.** Field, first descent by the red wheel · `(-34, 22, -15.5)` E 100° | [`out/join-a/40-field-detail1_-340_220_-155_100.jpg`](../../../out/join-a/40-field-detail1_-340_220_-155_100.jpg) | The pale house behind the wheel stops in a straight line above the boundary wall, leaving a strip of sky under the windows as the descent begins. | Continue the lower storey behind the wall and bring two dark piers down through the drift. |
| Mill, below the clock · `(16, 0, 11.3)` W 270° | [`out/join-a/45-mill-detail1_160_0_113_270.jpg`](../../../out/join-a/45-mill-detail1_160_0_113_270.jpg) | A riveted diagonal cuts into the floor on one corner at left, without the shoe visible on other mill columns. | Set the angled end into a bolted iron saddle across the floor joists. |
| Ermine Den, return to the walk · `(-16, 1.7, 11)` S 180° | [`out/join-a/44-ermineden-detail1_-160_17_110_180.jpg`](../../../out/join-a/44-ermineden-detail1_-160_17_110_180.jpg) | The white floor stops at a sharp rectangular patch of boards in front of the door, even beside the bales. | Carry a few tongues of lint over the plank ends and sweep the worn middle clear. |
| Vent, upper grate · `(-12.1, 20.2, -2.7)` E 90° | [`out/join-a/52-vent-dr-14_-121_202_-27_90.jpg`](../../../out/join-a/52-vent-dr-14_-121_202_-27_90.jpg) | The grate surround looks cut out with a compass and the rail pins go straight into it, even at the nearest edge. | Raise a riveted hoop under the rail and bank lint against its cooler outer edge. |

`drifts.lintgate` — fine

`drifts.fold` — fine

`drifts.thicket` — fine

`drifts.walk` — fine

`drifts.drums` — fine

`drifts.needleroom` — fine

`drifts.pickerhall` — fine

`drifts.blowroom` — fine

`drifts.belt` — fine

`drifts.sortingloft` — fine

`drifts.whiteout` — fine

## Treadles

| Place and view | Picture | What shows | What a builder would do |
| --- | --- | --- | --- |
| Dry Gallery, Drowned Landing passage · `(23.4, 28, 2.3)` E 90° | [`out/join-a/54-drygallery-detail1_234_280_23_90.jpg`](../../../out/join-a/54-drygallery-detail1_234_280_23_90.jpg) | After a hall full of arches the return to the pool looks like a square punched clean through the stonework, with the dangling stair brackets visible beyond. | Spring a shallow relieving arch above a dressed stone head and carry the quay kerb through the jambs. |
| Climb, bottom landing · `(0.3, 0, 0.3)` W 270° | [`out/join-a/68-climb-detail1_3_0_3_270.jpg`](../../../out/join-a/68-climb-detail1_3_0_3_270.jpg) | The crossed shutter looks stuck on the middle of a brick wall and the tall post to its right has no foot at all. | Seat the post and the door guides on stone pads and bridge the opening with a heavy hoist beam. |
| Diving Bell, quay · `(6.4, 12, -5.7)` E 90° | [`out/join-a/57-divingbell-detail1_64_120_-57_90.jpg`](../../../out/join-a/57-divingbell-detail1_64_120_-57_90.jpg) | A naked wooden rectangle interrupts the blue tile between the stone ribs, with barely a line of shadow to seat it. | Frame the hatch in a thick riveted rim like the bell and bring its lower lip out over the quay. |
| Eel Race, return to Crank Hall · `(29.1, 4, -0.2)` E 90° | [`out/join-a/62-eelrace-back_291_40_-2_90.jpg`](../../../out/join-a/62-eelrace-back_291_40_-2_90.jpg) | The top of the opening coincides exactly with the change from block to tiny tile, so both end on the same straight cut. | Span the race with one projecting course of dressed stone and turn the tile into its wet recess. |
| Crank Hall, return to First Sump · `(-18.9, 8, 10.3)` W 270° | [`out/join-a/59-crankhall-back_-189_80_103_270.jpg`](../../../out/join-a/59-crankhall-back_-189_80_103_270.jpg) | The red line vanishes through a square in the masonry without any bearer over the opening. | Make a low culvert with a row of wedge stones and a worn rope groove in the sill. |
| Left, sluice end · `(16.2, 28, -9.4)` E 90° | [`out/join-a/60-left-back_162_280_-94_90.jpg`](../../../out/join-a/60-left-back_162_280_-94_90.jpg) | The tile above the passage stops in a square notch halfway between two unrelated piers. | Bring the piers forward as gate cheeks and tie them with the stained header of the sluice. |
| Right, north mouth · `(23.3, 7.9, -16.9)` N 0° | [`out/join-a/61-right-back_233_79_-169_0.jpg`](../../../out/join-a/61-right-back_233_79_-169_0.jpg) | A plain rectangle under the waterline cuts the masonry beside the red pipe with no visible bearing for the blocks above. | Carry a projecting stone head over the passage and turn its end down beside the pipe. |
| Pike Pool, Eel Race mouth · `(11.3, 4, 20.9)` S 180° | [`out/join-a/65-pikepool-back_113_40_209_180.jpg`](../../../out/join-a/65-pikepool-back_113_40_209_180.jpg) | The small tile grid continues to the very edge of a rectangular hole in an otherwise uninterrupted wall. | Run a band of bullnose tile round the mouth and let silt collect on its bottom lip. |
| Kelp, Mothwood end · `(-14.7, 24, -14.9)` N 0° | [`out/join-a/64-kelp-back_-147_240_-149_0.jpg`](../../../out/join-a/64-kelp-back_-147_240_-149_0.jpg) | The change to deep red is confined to a sharp square in the brown tile without a trace of roots across it. | Turn the lining out round the opening and let two roots follow the joints into the pool. |
| Foot, upper entrance · `(2.3, 36, 20.9)` S 180° | [`out/join-a/66-foot-back_23_360_209_180.jpg`](../../../out/join-a/66-foot-back_23_360_209_180.jpg) | The bright crossed shutter appears pasted onto tiles beneath the vault, directly over the red line. | Let the vault rib run down beside it and set the shutter in recessed metal runners. |
| Underbeam, flooded entrance · `(20.3, 4, -10.9)` N 0° | [`out/join-a/69-underbeam-back_203_40_-109_0.jpg`](../../../out/join-a/69-underbeam-back_203_40_-109_0.jpg) | The waterline leaves a bare rectangle barely below the surface with no visible support for the courses over it. | Run a lintel between the block ends with a dark tide line in the recess. |

`treadles.windlass` — fine

`treadles.lamproom` — fine

`treadles.firstsump` — fine

`treadles.chapel` — fine

`treadles.lowroad` — fine

## Dye

| Place and view | Picture | What shows | What a builder would do |
| --- | --- | --- | --- |
| **9.** Mixing Floor, first descent from Vent Foot · `(18.3, 22, -13.1)` S 170° | [`out/join-a/72-mixing-detail1_183_220_-131_170.jpg`](../../../out/join-a/72-mixing-detail1_183_220_-131_170.jpg) | The yellow doorway on the left is a narrow slice of wall with white air on both sides and a sliver of arch trailing off it. | Return the masonry into the nearest pier and spring the little arch from that corner. |
| Vent Foot, looking across the grate · `(-5.7, 0, 14.1)` N 0° | [`out/join-a/70-ventfoot-detail1_-57_0_141_0.jpg`](../../../out/join-a/70-ventfoot-detail1_-57_0_141_0.jpg) | Three dark stepped brackets under the high arcade stick down into pale empty space above the low wall. | Carry narrow brick pilasters up from the wall to receive the brackets, keeping the steam visible between them. |
| Drying Loft, return to the high door · `(14.4, 24, 10)` E 90° | [`out/join-a/71-dryingloft-back_144_240_100_90.jpg`](../../../out/join-a/71-dryingloft-back_144_240_100_90.jpg) | A stone frame stands by itself on a plank shelf with its little wall lamp apparently hanging in open air to the right. | Bring a short section of the wall through the steam and fix the lamp to a timber bolted across it. |
| Mixing Floor, looking across from the red door · `(15.3, 14, 22.1)` N 0° | [`out/join-a/72-mixing-detail2_153_140_221_0.jpg`](../../../out/join-a/72-mixing-detail2_153_140_221_0.jpg) | In the centre a stone pier stops at a moulding in the mist and at right the stepped ends below the walk have nothing to bear on. | Carry the pier down behind the pipe and seat the nearest brackets against a return of solid brick. |
| Prentice, across the workshop · `(6, 0, -1.7)` W 270° | [`out/join-a/77-prentice-detail1_60_0_-17_270.jpg`](../../../out/join-a/77-prentice-detail1_60_0_-17_270.jpg) | The stair and landing are one bare white wedge planted on the floorboards, with a pipe disappearing into its side. | Face the stair with the same low brickwork as the room and carry a sloping timber stringer past a collar on the pipe. |
| Tidemark, foot of the fall · `(5.3, 0, 34.1)` N 0° | [`out/join-a/84-tidemark-detail1_53_0_341_0.jpg`](../../../out/join-a/84-tidemark-detail1_53_0_341_0.jpg) | The falling water lands on a perfect blue rectangle laid across the tiles with no edge or way out. | Sink a shallow catch basin between the slabs and cut a runnel from its low corner. |
| Kermes Wall, bench to door · `(-2, 0, 10.3)` W 270° | [`out/join-a/76-kermeswall-detail1_-20_0_103_270.jpg`](../../../out/join-a/76-kermeswall-detail1_-20_0_103_270.jpg) | The red drops are flat many-sided spots that cover tile and mortar alike, like tokens laid out in a row. | Let the glaze show through the stain and draw a little red along the deepest joints. |
| Drying Loft, green cloth aisle · `(-16, 0, -22.7)` E 90° | [`out/join-a/71-dryingloft-detail3_-160_0_-227_90.jpg`](../../../out/join-a/71-dryingloft-detail3_-160_0_-227_90.jpg) | The dark rack legs stop cleanly at the deck beside a flat green patch that hides every plank seam. | Pin each pair of legs into a common skid and let the drips soak into the grain between them. |
| Boiler, approach to the fire · `(6.3, 0, -5.8)` S 180° | [`out/join-a/79-boiler-way_63_0_-58_180.jpg`](../../../out/join-a/79-boiler-way_63_0_-58_180.jpg) | Four bent legs narrow to points on the flags under the great weight of the boiler beside massive square plinths. | Spread the load with cast feet bedded into the flags and blacken the stone around each foot. |
| Madder, entrance from the Mixing Floor · `(-8.7, 0, -20.1)` S 180° | [`out/join-a/73-madder-dy-3_-87_0_-201_180.jpg`](../../../out/join-a/73-madder-dy-3_-87_0_-201_180.jpg) | Two thick roots end in smooth diagonal cuts against undisturbed soil. | Bank earth up the outside of each bend and let a handful of fine roots follow the furrows. |
| Sample Book, return to the steps · `(-3.4, 0, 0.3)` E 90° | [`out/join-a/81-samplebook-back_-34_0_3_90.jpg`](../../../out/join-a/81-samplebook-back_-34_0_3_90.jpg) | The coloured samples appear printed straight on the deck in a grid with bare boards between them. | Tack them to a common piece of linen and let one or two loose corners curl. |

`dye.weld` — fine

`dye.woad` — fine

`dye.steamlift` — fine

`dye.waxworks` — fine

`dye.redroom` — fine

`dye.sluicehead` — fine
