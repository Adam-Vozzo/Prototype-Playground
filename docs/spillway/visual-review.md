# Spillway visual review

[Return to the game plan](plan.md) · [Visual checks for future games](../../GAMEPLAN.md#check-the-views-a-player-can-reach)

A model can read clearly at speed and still fall apart at arm’s length. On this pass, straight-on shots hid the depth of the rooms. Collision tests could confirm a successful jump over an object even when the fittings on its face were floating. Our original checks for visible seams also missed a pier that touched its slab but had no convincing transition.

**Acceptance rule.** Cover the route colour and any badges. Follow the part to its support, attachment and point of use. If these cannot explain the shape at player scale, change its construction or remove it before producing more instances. A clearly intentional sign or piece of public art has its own job. The structure holding it still has to make sense.

## Why the footbridge door escaped review

The builder made a second entrance out of flat coloured panels. Nobody had to demonstrate where the rails attached or how the push bars worked before the generator repeated it. The old review looked at the café pull and furniture on City 5. It omitted the uphill tower exit on the same bridge. The running test could cross the deck without ever facing this door. A passing grip check applied only to the café, and the fixed camera positions could drift when a district moved.

Begin with [the builder's example and dimensions](plan.md#before-changing-the-buildings). For the footbridge, the builder checks both ends and the junction between each assembly and the landing. The same steel leaf now fits both the single tower entrance and the double exit. The café has different construction because it looks into a furnished space.

For every roof district in the inspection run, [the survey](../../scripts/spillway-review.mjs) requires seven views. It computes eye positions from the actual landing, including mirrored layouts. Missing placements or missing views abort the run. The capture camera must project the specified fittings into the frame. [Mesh probes](../../scripts/spillway-contacts.mjs) check both mounts on both push bars and all four rail sockets. A flush stripe, missing support or unseated rail needs rework. A ray can hit the wrong object and a camera can be obstructed. Inspect the fittings in the images as well.

**Failure checks.** The [regression](../../scripts/test-spillway-variety.mjs) drops the exit view and then reverses its camera while keeping its name. Each fault must be rejected. In separate in-memory builds on City 8, removing one push-bar mounting position and moving the rail sockets 19 cm inboard also caused the intended contact errors.

Review each distinct assembly separately. A useful inspection starts with the widest view to check that the landing and frame belong to the building. Then follow the opening from the threshold to the weather hood. Inspect the recesses at an angle and test that both leaf edges, the fixed supports and the rail returns make sense together. Reject a missed camera, a featureless slab or an unexplained material change. Record findings before accepting the model.

### Builder record · City 8

The weakest view was the far pane from beside the right push bar. Its individual wire strips broke into dashes when viewed obliquely. Filtering the wire pattern at the scale of the pixel kept the grid legible at close range. Compare the [camera sweep](footbridge.mp4) with the [close view](latch.webp). Turning around exposed two overlapping deck surfaces, doubled posts and a beam sharing the face of its pier. The deck now ends at the terrace edge, the rail turns on one post and the crossbeam sits inside the pier width. The mirrored views showed the same joints from the other hand.

The full survey covered 33 footbridges on 25 populated courses. Inspection included contact sheets of all 433 images, selected native-resolution close-ups and a separate 91-frame pass at the door. This samples the city. It leaves other routes and placements open to further inspection.

## Revisit these locations

| Location | What failed | What to inspect now |
| --- | --- | --- |
| City 1, uphill end of the footbridge | Two flat panes and bars passed as a door. The rails ran into coloured trim. | Look from the [threshold to the lintel](footbridge.webp), then along the [push bar](latch.webp). The handrail sockets anchor to concrete clear of the frame. Check the [corner post and pergola](bridgeCorner.webp) on the way back. |
| City 1, waterfall gallery | The old landing left less than a body width between the handle and rail. | Check the [rain hood](towerDoor.webp) against the wall above and the [lever](towerLever.webp) against the clear walk. The tests check all three landings per tower. |
| City 8, both hands of the quay | The return had two posts at one corner, a beam shared a face with its pier and the serving window showed a lift. | Compare the left, centre and right views from `--builder bridge 8`. Check the single post, seated crossbeam, clear [serving window](serving.webp) and the floor beyond the glass. |
| City 1, turn around at the start | The [large wheel](behind-old.webp) implied a mechanism with no reason to exist. | The [propagation room](behind.webp) has its own floor and rear daylight. Walk to the glass and look across the [planting benches](nurserySide.webp). |
| City 1, intake | The [earlier service panel](inlet-old.webp) read like a badge. Some fins ended outside the collar. | Check [the returns](inlet.webp), the sill and the bearing under the upper ring. Face along the wall to check each material break. |
| City 1, 24 m, east stair | The spout and bowl looked like a single moulded object. | Trace the [fountain](basin.webp) from its separate push valve and wall plate to the bent spout, rolled rim and [drain](tap.webp). |
| City 1, first shutter | The cable entered the middle of the drum and the mounting bolts dominated the mechanism. | Check the [drum](drum.webp), tangent cable and [pinned termination](winch.webp). Look up under the [last shutter guide](guide.webp) as well. |
| City 1, west weir | The [side wall](weir-old.webp) was coplanar with its jambs. | Pan along the [recessed shell](weir.webp). The regression checks the reveal and remaining contact on both outer jambs. |
| City 1, 85–135 m | The generator could squeeze an occupied bay to 18 cm. Repeated vents and coloured strips made unrelated things look identical. | Look across the [open garden](plot.webp) and [landing](sill.webp). Inspect the [glass rebate](reveal.webp), [lobby mail](mail.webp), [loading edge](loading.webp), [intake panel](intakePanel.webp), [screen feet](posts.webp) and [pipe crossing](pipes.webp). |
| City 1, shelter | An oversized lock plate, hinges and repeated grille read as a drawing of a door. | Check the [whole leaf](door.webp) and [hardware](lever.webp) in shade. |
| City 1, 552 m, facing uphill | The [old corner](corner-old.webp) did not carry the arch convincingly. An intermediate version added a glowing strip and cut the square pier off at a curved slab. | A single cast [corner pier](corner.webp) widens on both outer faces. Check the [underside](bearing.webp) and the [related return](archReturn.webp) in the earlier arcade. |
| City 5, canal | The [old waterline](canal-old.webp) was a canyon of blank walls. The first café used thick polygon discs for tables and stools. | Compare the [new canal](canal.webp), [chairs](chairs.webp), [table](table.webp), [feet](feet.webp) and the [door pulls from the side](handle.webp). |

The chair proportions and folding construction draw on [Fermob’s Bistro range](https://welcome.fermob.com/visiativ/navigation/VDocWEBExplorer/fileLink?f=m0IyLuwWSXekd%2FxcmjwcTQyX2vLmaPSzvO2HCv8Z12YCcNr02bpSqjfBIKYtFHPq#page=77). Other construction references include [gate hoist machinery](https://www.publications.usace.army.mil/Portals/76/Publications/EngineerManuals/EM%201110-2-2610_FINAL_18Mar2025.pdf), [timed basin controls](https://www.delabie.com/our-products/water-controls-for-public-and-commercial-places/time-flow-basin-water-controls/748626-tempostop) and [louvred steel doors](https://www.hag.co.uk/product/armourdoor-louvred-steel-door-ad30).

## Repeat the review

1. Run `node scripts/test-spillway-models.mjs` for street geometry, supports, upright clearance and a real slide under each delivery door. Rooms in these blocks require at least 3.4 m of width, 2.5 m of depth and a sill above the finished floor. These thresholds belong to this building kit.
2. Run `node scripts/qa-spillway.mjs` with Chromium and Playwright available. This also checks the waterfall junctions, then tests the route with scenery. In the inspection build, rays cross both sides of the timber joints and three sections of each café pull return. These tests catch gaps that the player's collision body could never detect.
3. Open `spillway.local/inspection/review.html`. The report starts with every capture unreviewed. Open a frame at native resolution, toggle greyscale to check the silhouette and compare its oblique view. Log the weakest detail and save the findings. A greyscale image still shows painted lines, so also check geometry without the markings when they carry the silhouette.
4. Give a second reviewer a route without the camera list. This found an 8 cm gap below the timber uprights and handles 10 cm off the café glass. Both views now have dedicated checks. On the next pass, add the newly discovered worst view to [the camera list](../../scripts/spillway-review.mjs), then rerun the same seed and a different instance.

The winch, tap, doors, furniture and quay ladder are scenery. The apartment windows use simulated rooms. The planting room has a modelled interior behind closed glass. The water resets the player. Metal reflections approximate the gallery around the fixtures. Tests sample the generated city and cannot judge whether a place feels inhabited.
