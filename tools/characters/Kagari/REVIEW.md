# Kagari

Open Kagari.blend at frame 0 for the matched pose. The embedded set_pose.py toggles the neutral stance from Blender's Text Editor. Idle loops at frame 144, at 30 fps. In the GLB, use the Idle and TPose clips separately. Clothing, limbs and the raised shoe use rest shape keys together with rigid parent transforms. This is a posed model with two authored states and a short breathing loop. It has no skeletal or cloth simulation rig.

From the repository root, run Blender 5.3 in background with --factory-startup --python-exit-code 1 --python tools/characters/Kagari/build.py to regenerate both files. Use python tools/characters/Kagari/verify.py with NumPy for measurements on the exported vertices, and node tools/characters/capture.cjs Kagari for the paired images.

## Camera and depth

The original 1024 × 1536 image sets the palette, stance and open fans. I used the supplemental front, side and rear image for the unseen garment construction and ponytail volume. The camera is orthographic, 250 design pixels per unit, full height 6.144, centered on [0, 2.904, 0] in glTF. Construction points are in original pixels with depth positive toward the camera. The source spans about x 9–944 and y 12–1494. The crown is near y 86 and chin at y 283, or about 7.1 head heights from crown to sole.

I used the nose and ear occlusion to turn the head toward screen right. Pupil spacing is about 50 pixels in the painting, with the inner corners about 19 apart. I estimated a neutral 150-wide skull at eye level, 64 between pupils and 20 between inner corners, and kept the locks outside the skull. The near lock passes in front of the ear, the far lock hangs clear of the jaw. The knot carries the crane, woven cord, tassels and ponytail.

| Landmark | Screen left, x y depth | Screen right, x y depth |
| --- | --- | --- |
| Shoulder | 411 378 56 | 575 378 -49 |
| Elbow | 349 534 76 | 650 462 77 |
| Wrist | 216 681 256 | 775 347 284 |
| Hip | 476 629 64 | 468 651 -64 |
| Knee | 481 942 276 | 626 987 6 |
| Ankle | 422 1272 208 | 760 1277 -116 |

Both upper arms are 169 long. Projected lengths of 168 and 113 give about 20 and 126 in depth. Both forearms are 268. Their projections are about 198 and 170. The lowered wrist is 180 closer than its elbow, the raised one 207. The earlier version mistook the short sleeve hem for the elbow. That bent the lowered arm backwards when seen from the side. The revised joint sits below the gathered hem and the forearm bends forward into the wrist. The lowered thumb is on the visible face of the fan. The raised thumb is behind the rivet. The exact web and finger contacts on the hidden sides are inferred.

A wider frontal placement of the hip joints left a large gap between the thighs. Turning the pelvis nearly into profile and solving each knee and ankle at fixed length places the nearer knee in front of the other thigh. The gap opens around y 874. The level stance has hips 128 apart, shoulders 208 apart, 378 between hip and knee, 342 from knee to ankle, and 1082 between wrists. Neutral head height including hair is about 180, head depth about 185, neck height about 70, chest depth about 170, hand length about 90, and the shoe lasts about 178. Measurements are design estimates from the drawings.

## Visual checks

I opened the matched pair, detailed crops, raw render, front, both profiles, rear, oblique and sole angles, motion samples, and neutral color, clay and wire views from the viewer capture. The integrating reviewer independently flagged the first pass's hidden jaw, lining, skirt, shoulder caps and stance.

| Region | Revision and remaining differences |
| --- | --- |
| Crown and face | Moved the skull clear of the neck and adjusted the root-to-tip fall, temple locks and eyeliner. The far lock and ear are simpler than the painting. |
| Left and right shoulders | Replaced rounded caps with folded ridges and returned edges. Redrafted the overlapping lapels. Fold shadows and the shoulder seams remain more angular. |
| Left and right hands | Both hands share the same palm, web, joint spacing, fingertip taper and curved nail beds. The raised fingers splay over the fan and the lower hand pinches the two caps. The raised index is slightly less extended than in the painting and the knuckles are softer. |
| Both sleeves | The forearm arch and hanging panel now form a single outer surface with an inset lining and a continuous red cuff. The printed rays follow the folds. The open sleeve is rounder than in the illustration and lies very close to the skirt. |
| Waist and legs | Reshaped the split hem and extended the rear pleats over the hip after checking both profiles. The garment layers overlap by design. Small intersections at seams are possible. |
| Shoes | Fitted both shafts to the shins and tilted the lifted last independently. Both ankle knots sit on the left as in the original. Toe divisions and platform corners are more faceted. |

The GLB check compares the reflected neutral silhouettes for hosiery, shoulder folds, upper and lower sleeves, heels, arches, front blocks, forearms, hands and nails. Maximum deviation was below 0.001 design units. Both front blocks and the planted heel reach zero, and the lifted heel clears the ground by 16.53 units. The first and last Idle keys match. Both legs and soles remain fixed through frames 0, 36, 72, 108 and 144. The viewer also checked the return to the matched pose after TPose.

## T-pose hand review

TPose opens both hands with the palms down and hides both fans. Switching back restores the two different gestures. The digit lengths are fixed along the same control paths in every pose. The inspection pose gives each thumb about 30 units of free length against a knuckle span of about 49. Its tip reaches approximately a third of the way along the extended index when projected onto the arm axis.

Run `node tools/characters/Kagari/inspect.cjs` after the build. Open `inspection-pair.png` for three pairs of actual T-pose renders registered at the wrists. The right column reflects the raised arm. The offline viewer embeds this sheet under **Compare ? T-pose hands** with linked zoom and overlay. Compare `inspection-grip.png` with `inspection-noFan.png` and `inspection-upperGrip.png` with `inspection-upperNoFan.png` for the same grips with and without props.

Blender checks found no intersections between nonadjacent skin faces in either hand and forearm in the matched pose or the T-pose. The pads overlap the pivots slightly to represent contact. The GLB verifier checks the relative positions of the skin, caps and all ten nails at five idle samples. These checks do not establish clearance between every garment or at every intermediate frame.

## Cloth and shoulder review

The sleeve now has 24 samples around the upper arm. Smooth normals follow the sleeve, lining, bodice, lapels, obi, boot uppers and hair. The occlusion bake keeps the same value at shared corners on these surfaces. Sharp edges follow the folded returns, hem, cuff and hair tips through both poses. The pressed skirt pleats, folded fans, crane and platform soles keep their angular faces.

Oblique views of the isolated arms showed the gathered sleeve piercing the shoulder fold. The fold now arches over the sleeve and rises at the front of the raised arm. The build checks both sides for triangle intersections between those two pieces in Dance and Level. Both share a rigid idle transform. Inspect the exported result in `inspection-arm.png` and `inspection-raised.png` alongside the color and clay turnarounds. The upper and hanging sleeves still overlap at their sewn join.
