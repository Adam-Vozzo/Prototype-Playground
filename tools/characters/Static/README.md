# Static

Build with Blender 5.3 in background factory startup mode and pass this directory's build.py to --python. Then run `node tools/characters/capture.cjs Static` in the project root. The Blender file contains the fabric image, separately editable meshes, vertex paint, a portrait camera, an idle on the upper body and head, and muted TPose tracks on the moving meshes. TPose is a display state using shape keys. This model does not include skeletal skinning.

## Calibration

The 1024 by 1536 hero takes precedence over views.png. The additional angles establish shoe depth, the collar, the print on the back and the overall T-pose. The model faces the viewer at 250 design pixels per unit. The leading hair tip is at (260,98), the crest near (334,12), chin near (432,215), and shoe contacts at y=1509. The complete silhouette spans about 7.4 heads including hair. The skull without hair measures approximately 142 by 162 by 146. The eyes have a 74-unit pupil span, with about 20 between inner corners on a face roughly 132 wide. The eye on the far side is inferred. The neck fits inside the headphones. The visible gap below the shirt opening is intentional.

The bass slopes up at about 36 degrees. Its bridge lies at (239,824,231) in x, y-down, depth-toward-viewer coordinates. I tested a hand bent parallel to the neck and one curling over its lower edge. The parallel alignment lost contact and placed the thumb in front. In the final version the palm is behind and the four bare fingers fold over the strings. Only three are clearly legible in the hero, so the fourth and the thumb are inferred. The near picking hand crosses in front of the bridge.

| Measured segment | Image plane | Estimated depth change | Model length |
| --- | ---: | ---: | ---: |
| Screen-left shoulder to elbow | 208 | 70 | 219 |
| Screen-left elbow to wrist | 161 | 120 | 200 |
| Screen-right shoulder to elbow | 215 | 37 | 218 |
| Screen-right elbow to wrist | 162 | 122 | 203 |

Each arm uses these same lengths when straightened. The neutral shoulder span is 258, arm span about 1408, hand length about 153, torso depth about 174 and garment width at the hip about 350. The trousers conceal the knee joint. The straight hip-to-ankle axes measure approximately 706 and 692, with a common neutral height of 697. Both boots come from one pattern about 276 deep. The garment folds and pocket positions differ with the stance.

## Export review

The [hair builder](hair.py) uses a continuous foundation shaped to the skull, a dark undercut and 30 tapered locks. The part and root overlaps are inferred from the fringe, temple and rear silhouette because the artwork has no overhead view. Each lock has smooth broad faces with sharp ridges and turned edges. The builder checks that each lock intersects the foundation and that its own faces do not fold through each other. Neighbouring locks overlap by design.

The two long strands follow the ears and fall forward over the headphones. Five samples from the reference pose to the T-pose check the roots against the crown and the drape against the cheeks and headphones.

In the offline viewer, **Compare → Changes** pairs the old and new crown, portrait and rear views. **Crown** shows nine matching T-pose views in colour and side-lit clay. Use **Fringe** for the hairline alongside the original. The archive also includes the posed crown angles and the earlier armhole comparison.

The sleeveless shirt has a continuous front, back and shoulder pattern. Each open armhole turns back along its own boundary to form the binding. The smooth skin extends from one wrist through the shoulders and upper torso to the other wrist. Transported cross sections follow the bend of each elbow. The sling crosses the shoulder on a path fitted to the shirt separately for the two poses. It wraps around the flank to a pin on the bass.

The builder checks the shirt's four openings and the continuity of the arm surface. It tests those meshes for self-intersections and checks the shirt against the arms, monitors and sling at five steps between stance and T-pose. Cloth creases and the cuts at rolled edges retain explicit normal splits. The same lighting bake covers the upper body, the trousers and separate accessories.

The waistband, seat and both pant legs are a continuous twill surface. Shared vertices run from the fly under the crotch to the rear seam. The piping uses corner colours so the stripes meet the slanted belt without splitting the mesh. **Compare → Seams** pairs the posed shoulder orbit with the T-pose in colour and side-lit clay.

The builder checks the three open garment edges at the waist and two ankles. It also tests for intersections between non-adjacent trouser triangles in the stance, T-pose and halfway between the two. Separate hardware, topstitching and accessories remain layered.

I inspected the model against both images and checked the turntable, profile, underside, neutral clay and wire sheets and motion samples. Successive passes addressed a disconnected grip, an exposed upper shoulder, the shaved temple, back of the crown, mirrored neutral fingers, belt overlap, protruding laces and flat soles. The hands, arms, instrument and sling move as one during the idle, and the legs stay planted.

Remaining differences include exact cloth folds and strap clearance, illustrated edge lighting, fingertip occlusion and the pose of the partially hidden eye. A separate unclothed body, exact mirrored vertex overlays, and collision tests for all moving surfaces are not part of this review.
