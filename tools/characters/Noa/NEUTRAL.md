# Noa’s proportion check

Choose **T-pose** in the viewer. In Blender, stop on frame zero and toggle **Scene → Custom Properties → T-pose**. The pose uses the same 85 meshes, UVs and control loops as the pointing character. Each mesh has a second shape key. The GLB has separate `Idle` and `TPose` clips. The two endpoints are intended for inspection. The shape keys do not form a skeletal rig.

## Depth and joint lengths

The original face-touching interpretation placed the fingertip close to the cheek. The user clarified that the index points toward the camera. The raised wrist is ahead of the elbow, which explains why little of the bare forearm is visible from the front. Turning the camera sideways separates those landmarks. The blue roll stays on the wrist, with the same construction on both hands.

I measured the centers of the skin loops under the clothing in the revised Blender model. Each Blender unit represents 115 design units. Sides are screen-relative. Values are rounded to one decimal.

| Segment | Posed left | Posed right | Neutral left | Neutral right |
| --- | ---: | ---: | ---: | ---: |
| Shoulder to elbow | 82.0 | 82.0 | 82.0 | 82.0 |
| Elbow to wrist | 80.0 | 80.0 | 80.0 | 80.0 |
| Hip to knee | 90.0 | 90.0 | 90.0 | 90.0 |
| Knee to ankle | 148.6 | 148.6 | 148.6 | 148.6 |

The first check exposed an upper arm measuring 73.8 against 82 in neutral, an 8-unit difference between extended gloves, and unequal lengths under the skirt. The correction adjusted elbow depth and placement, matched finger arc lengths, and moved the hidden hip and ankle centers. The elbow and knee should bend without changing segment length. `neutral.audit()` checks these distances, the straight axes and level joints, equal glove reach, guide correspondence and sole heights.

The neutral study has shoulder centers 124 units apart, hip centers 56 apart, a 448-unit wrist span, 110.04 units of extended glove reach per side and a total span near 668. The head without its hair, ears and hat is 156 high, 140 wide and 135 deep. The neck mesh spans 58 vertically including the portions inside the head and body. The ribcage is 82 deep. Each broad sole measures about 110 across and 168 front to back. The legs are straight and splayed slightly so the oversized soles clear one another. The foot lights, garter and gaiter folds retain their intentional asymmetry.

The T-pose brings both floating wing fans to the same height and orientation. Each fan has eight vanes. Their neutral geometry mirrors across the centerline while the white and blue lighting remains as painted. The raised glove unfolds to the same shape as its partner, including the thumb pad and finger spacing. A mirrored vertex check in `verify.py` covers both pairs.

## Visual checks and limits

I inspected front, back, both profiles and obliques of the neutral export in color, clay and wireframe, then compared the posed silhouette and side views. The garment openings follow the extended arms. The skirt hem and gaiters are level in profile and both soles meet the same plane. The painted light on the two arms still differs because the vertex colors follow the reference lighting. The image does not establish the hidden joint centers, rear surfaces or exact glove depth. These measurements test consistency between poses.
