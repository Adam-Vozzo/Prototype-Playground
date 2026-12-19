# Nacre

Open Nacre.blend at frame 0. Play the timeline to see the 7.2 second loop. The **T-pose** checkbox in Scene Properties → Custom Properties switches the inspection pose at frame 0. The GLB carries **Idle** and **TPose** as separate clips. Select one at a time. The model uses transform controls and shape keys. It has no general skeletal rig.

Run Blender 5.3 with `--background --factory-startup --python-exit-code 1 --python tools/characters/Nacre/build.py` from the project root. The scene and GLB are regenerated together. To reproduce the comparisons, place the original and generated views in `characters.local/inputs/Nacre` and run `node tools/characters/capture.cjs Nacre` with Chrome and playwright-core available.

## Reference decisions

The original sets the 1024 × 1536 camera, tilt of the head, outstretched hand, mini jellyfish and lifted heel. The supplementary views supply the rounded rear bob, square sailor flap and depth of the shoe soles. I used the same cut patterns in the posed and level views. The angle and drape of each bell cuff follow its wrist. The smaller jellyfish stays with the open palm in the hero view and moves away from the extended arm for inspection.

| Check | Observation and revision |
|---|---|
| Head and fringe | Followed the rotated eye line on a single tapered face. Added short cheek pieces and inset the star mount against the temple after checking the profile. |
| Both shoulders | Inset the sleeve heads and lifted the striped collar over the extended arms. A tangent arc prevents the inside of the raised elbow from folding through itself. |
| Both gloves | Each glove is a closed 6,168-quad surface extending from inside the sleeve through the wrist, palm and five fingertips. An eight-edge opening in the control cage runs from the heel of the hand to the index knuckle. The outer loops form the thumb pad and the inner loops follow the web. Both arms share this neutral shape. The web deforms as the thumb closes toward the fingers. |
| Surface shading | Rounded the shade across the sleeves, dress panels, organza, tights, shoe sides and locks. Split normals at the collar folds, waist, turned shoe rim, individual lock boundaries and capped rims. |
| Bell and streamers | Used translucent surfaces, faceted bands and raised petals. The glow, ribbon twists and overlap remain approximations. |
| Hem and footwear | Moved the lining behind the skirt, cleared the thigh at the hem, and raised the acrylic heel line. The platform uses painted translucency to keep the geometry readable from underneath. |

## Repeating the checks

The measured open hand sets the proportions. The wrist, middle knuckle, two further joints and tip fall near 0%, 47%, 73%, 88% and 100% of the middle ray. The supplied relaxed hand studies guide the knuckle arc, thumb pad, paired middle and ring fingers and lifted little finger. The gloves retain tapered pearl fabric over the fingertips. The bent fingers turn inward in depth while the opposite hand remains open beneath the jellyfish.

The build checks both poses for self-intersections between non-adjacent faces on the gloves, sleeves, cuffs, dress and collar. It checks that each sleeve meets its dress, bell and glove, that the bracelet meets the glove, and that the sleeve clears both layers of the striped collar. A mirrored vertex comparison of the open gloves has a tolerance of 0.00001 Blender units. All those parts move together under the torso control in Idle.

Run `node tools/characters/Nacre/inspect.cjs` after capture for six angles per wrist in the actual viewer and in isolated clay. The script also writes `inspection-pair.png` with both T-pose gloves registered at the wrist and one reflected across the body midline. Use the painted and grazing-light rows in `Nacre-joins.png` and `Nacre-neutral-joins.png` for the shoulders, and `Nacre-motion.png` for the moving figure.

Use `inspection-gesture.png` to check the silhouette near the originally flagged camera angle. Run `node tools/characters/Nacre/reference.cjs` for the reference wireframe and relaxed hand alongside the saved Blender quads and posed glove, each registered at the wrist.

The hand study checks 13 points along the outer thumb base and the inner web in the open wireframe view. It ignores the part of the wrist hidden by the cuff. The script flags a deviation over two design points (about 2% of the wrist-to-middle-tip length). These readings constrain the silhouette in one view. Inspect the remaining depth and the thumb's rotation separately in the clay and gesture sheets.

The viewer adds a directional key and fine grain. Material Preview and other glTF players can differ in lighting and in how overlapping translucent surfaces are sorted. The garment layers remain separate. The stylized fingers follow the illustrated gestures approximately, especially where the lowered fingers overlap in projection.
