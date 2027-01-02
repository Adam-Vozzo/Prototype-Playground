# Mako at Overlook 07

Mako used to work the last crossing. The embroidered ferry, the watch on her left wrist and the token on her right hip tie the costume to her tip about the crew at Ferry Landing. The watch, zipper and token each have a distinct highlight against the heavy fabric.

Mako is the only driver model on the deck. Approach her or her car to talk. The [illustrated portrait](../../src/prototypes/lowbeam/identity/mako.webp) accompanies her lines and appears on the Q6. Tetsu, Kei, Yuri and Rei answer at their cars through the same [conversation panel](../../src/prototypes/lowbeam/identity/crew.ts). Their old models stay in the source for future studies.

## Construction

The original design sheet establishes the swept copper hair, freckle pattern, high collar, cream chevron, stacked jeans and wheat boots. The study used [VINNE's car composition](https://x.com/vinneart/status/1696268606407852308) and the [MY WAY preview](https://www.creativebloq.com/art/see-an-exclusive-preview-of-digital-artist-vinnes-first-book) for silhouette and use of colour. Mako has her own face, haircut, outfit and occupation. No reference pictures are embedded in the runtime.

[Assembly](../../src/prototypes/lowbeam/regulars/assemble.ts) uses the same 53-joint rig as the other drivers. The [head](../../src/prototypes/lowbeam/regulars/mako/head.ts) has a shaped brow, cheek plane, profile and jaw. The [eye drawing](../../src/prototypes/lowbeam/regulars/mako/eyeliner.ts) follows the blink and gaze. The [hair](../../src/prototypes/lowbeam/regulars/mako/hair.ts) uses individual swept cross sections with fine ink strokes and springing ends. The reverse faces expand less at the tips of the locks.

The [pullover](../../src/prototypes/lowbeam/regulars/mako/pullover.ts) and [sleeves](../../src/prototypes/lowbeam/regulars/mako/sleeve.ts) share their armholes. The woven stripe follows the bind pose. The [denim](../../src/prototypes/lowbeam/regulars/mako/denim.ts) carries two lines of shaped stitching around each knee. Toe guards follow each last. The [inks](../../src/prototypes/lowbeam/regulars/mako/ink.ts) receive local point lights, flatten incidental shading across the face, and retain the warm key colour under the game film. Cloth volume and the hair motion are authored, with no general dynamics solver.

## Matching and checking

At Overlook 07, visit the driver beside the red 71. Check a walk up from the aisle, a view across the bonnet, the profile from her left and the pump of the elbow during the wave. With the camera locked, check that the wheels, road, lights, exposure and stance are in the same place before comparing a new pass. For a studio capture use Q1 link 29, 1,130 m, wetness 0.79, exposure 0.85, bloom 0.71, clock 6 seconds.

| Rooftop eye | Target | Vertical field of view |
| --- | --- | ---: |
| −14.474, 6.79, −10.67 | −16.25, 6.6, −10.26 | 60° |
| −15.29, 6.75, −10.50 | −16.21, 6.69, −10.26 | 25° |
| −15.78, 6.70, −11.24 | −16.25, 6.715, −10.25 | 21° |

Neutral front, profile, low three-quarter, back, clay and wire views exposed a lip ridge reaching the cheek, a gap at the crown, the closing seam on the jeans and the break at the shoulder. The next passes localized the mouth section, extended the cap and swept locks, moved the stitching onto the leg, and adjusted the jacket weights and boot bevel. The final rotation used 24 positions for both full-body and head views.

A second silhouette study aligned the front views at 821 pixels high. In rows 126–172 below the crown the mean absolute difference between the drawing and model widths fell from 59.3 pixels to 2.6 pixels. At row 150 both measured 144 pixels, down from 196 on the first model. This is a silhouette measurement for the front pose only. The view from the side and the moving figure were judged separately.

The [fitting block](../../src/prototypes/lowbeam/regulars/cut.ts) lowers the shoulder pivot, brings the arms inward and resets the wrist and elbow lengths. The collar leads down into the sleeve cap. Folds collect closer to the elbow. The hem sits above the coin. At the armholes, both pieces have the same positions and skin weights on 25 vertices per side, including the closing samples. The rig still has 53 joints. Turning the chest eases a hand past the hip seam. An isolated side clearance check sampled the hands and forearms against the hem and jeans through gaze turns and gesture interruptions. The test in the repository checks the upper silhouette, seam weights and reach.

The desktop fixture tracked 720 frames at 60 Hz, including interrupted gestures. Both ankle targets and rigid segment lengths stayed fixed to within 0.001 mm. All 33,820 vertices had normalized weights. No collapsed near triangles remained. The near and distant passes submitted 110,524 and 38,604 triangles including outlines. Disposal left zero tracked geometries and textures. The installed lighting comparison used eight matched views plus detail and car-only shots.

A 12-second camera study on Q1 sampled the production animation in the game renderer at 1920 × 1080 and 30 frames per second. After a full-body approach, the shot cuts to the wave, travels past the sleeve from the side and pulls away during the offer. The same two conversation states drive the gesture. Frames 87, 118, 180, 239 and 272 count from zero and isolate the stance, crest of the wave, shoulder in profile, portrait and hand extension. All 360 frames rendered with no reported WebGL errors. The right wrist rose 49 cm from rest during the wave. This is a staged camera pass. It makes no measurement of live frame pacing.

Run `node --test scripts/test-lowbeam-regulars.mjs` to check the bind pose, distance switch and gesture transitions without a browser. Run `node --test scripts/test-lowbeam-car-meet.mjs` to check the interactions at each car. Compare Mako’s wave and her close portrait as you approach from either side of the red car.
