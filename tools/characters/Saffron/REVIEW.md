# Saffron

Rebuild from the repository root with Blender 5.3. The scene uses its own Palette colour attribute, including baked contact shading. There are no external image dependencies. Run the verification and capture commands after rebuilding.

```powershell
& "C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe" --background --factory-startup --python-exit-code 1 --python tools/characters/Saffron/build.py
node tools/characters/Saffron/verify.mjs
node tools/characters/capture.cjs Saffron
```

Frame 0 is the reference pose. In Blender use the Idle NLA tracks from 0 through 143. The repeat key is 144 at 24 fps. To inspect the level pose in Blender mute the Idle tracks and unmute all TPose tracks, including the shape keys, at frame 1. The viewer handles this automatically. The shirt, puff clips, quads, bag and each limb section are separate editable meshes. Within a mesh, Select Linked isolates details such as wheel rims, lashes and lace loops.

## Source and depth estimates

The 1024 × 1536 hero drawing determines the silhouette and gesture. Use an orthographic camera at +Z in glTF, targeting (0, 3.0085888, 0), with 6.144 vertical units. All quantities below are design pixels at 250 per world unit. The extra generated sheet helps estimate the profile, far surfaces, ribbed socks, heel blocks, and strap routing. Hidden anatomy and depth remain estimates.

- The puffs run from about x105 to x733, starting at y6. The crown at y138 and chin at y356 give about seven head heights excluding puff volume. The two pupils are near (391,272) and (460,298). Their spacing is about 74 pixels on a face about 161 pixels across. The inner gap is about 31. The head center is set at (423,249) with 11 degrees of pitch, 16 degrees of yaw and 16 degrees of clockwise roll.
- The original has a short **screen-left** forearm and the glove overlaps the jacket edge. A short arm held alongside the body would leave the hand behind the chest. Advancing that wrist toward the lens by about 210 units explains the 77-unit projected forearm with a 224-unit length. The fingers curl over the cream placket. The concealed thumb is inferred. On **screen-right** the 222-unit projected forearm points very slightly forward. The fingers slope away from the thumb in depth. A face-on, spread palm showed too much of the inner fingers.
- The pelvis is at (335,702). Screen-left hip, knee and ankle are about (264,681), (303,952), (222,1255). On screen-right they are (409,703), (563,995), (759,1246). The projected thighs are about 274 and 330. Both knees come forward of the hips, by about 188 and 36 respectively. Sending the screen-left knee back put the leg behind the bag and contradicted the visible pad face. Both ankles recede. The extended skate points farther right. Axles and wheel diameters are identical.
- Neutral skull dimensions are approximately 170 × 196 × 170, excluding hair. The neck from upper suit edge to lower jaw is about 30. Shoulder centers are 188 apart, hip centers 148. Chest depth is about 196. Upper arm, forearm, thigh and calf lengths are 181, 224, 332 and 333 on each side, measured between estimated joint centers. The neutral glove including fingers is 177 long. Full reach is about 1330. Skate extents including hardware are 142 × 285 × 256.
- The puff stars and bands are mounted. Ringlets, hoops and the star zipper charm extend free of the body. The crossbody strap returns around the shoulder and side to the pouch. Its over-jacket route follows the secondary sheet. The hero image obscures the upper end. The dark teal floor shadow and strong warm outline are lighting.

## Iteration log

### Surface and attachment pass

- The original jacket and shorts used face normals in geometry and baked colour. The revised curved fabric uses smooth normals with marked edges at hems, collar breaks, ribbing and strap borders. Paint samples the split corner normals.
- The old face assigned a separate colour to each horizontal strip. A brightness threshold exaggerated the transition below the eyes and at the mouth. Skin now uses a continuous vertex gradient with explicit coverage for the face and nose. The freckle, lash and lip graphics retain their own paint.
- Each puff uses one continuous surface with blended curl valleys. The swept crown shares its ridge loops, the forehead locks retain cut edges, and the visor, ringlets and side locks use smooth normals along the curves. Star clips and the visor rim retain sharp edges.
- The GLB verifier checks copies of each smooth position after export. The previous face had 528 colour splits across 624 sampled positions. The new skin has none across 832 positions. Each puff has 10,242 sampled positions and no normal or colour splits. The test excludes the hard caps, clips and separate graphic details.
- The original waist and two padded leg tops overlapped. The shorts now share one saddle, a rolled waistband and two hems that follow the hip frames. A first pass pinched the raised inside hem. A second pass moved the inner clearance plane with the paired thighs. The exported mesh check welds colour splits for analysis, checks connectivity and checks the Euler characteristic.
- The strap now curves over the shoulder and meets the same pouch anchor in both poses. The gathered sleeves use a continuous curved elbow with controlled compression on the inside. Ribbed cuffs return into a lined opening. Both open gloves face palm down, thumbs forward. The inferred neutral thumb reaches 85 design units from the wrist, about one third of the way from the index knuckle to its tip.
- Viewed the exported shaded and clay turns, underarm and underside obliques, both joins sheets, hand and hip close-ups, and idle samples. The Blender self-intersection check covered the main shells of the jacket, strap, sleeves and shorts in both poses. It excludes trim and contact between layers. The grip and pouch depth remain estimates from the drawing.

Open the Saffron-prefixed captures under characters.local/inputs/Saffron. The repeated checks use the live viewer renderer.

| Capture | Source observation and revisions |
| --- | --- |
| hairline, detail | Raised winged lids, amber irises, freckles, angled smile and a high visor. Lifted the shield to expose the center fringe, adjusted the lashes and moved the puff stars from off the surface to the leading curls. The highlights, halo and curl pattern remain stylized. |
| leftShoulder, rightShoulder | Checkers roll onto the front of both full sleeves. Rotated the stripe, moved both wristlets from shoulder space into forearm space and reshaped the curved elbow sections. |
| leftHand | Short foreshortened wrist and inward-turning finger group. Changed depth and finger curl several times to sit at the open jacket. The small hidden thumb web and exact pinch are inferred. |
| rightHand | Thumb separate, extended index ahead of the other fingers. Rolled the wrist and tucked middle, ring and little fingers into depth. The glove panel is a shaped colour insert. |
| bag, turns | Left hip pouch with visible right gusset. Reversed its yaw, fitted the buckle and routed the strap above the outer jacket after the first rear views showed the shell crossing it. |
| knees, neutral-figure | Tilted guard on the bent leg, stripe on outer shorts. Adjusted guard angle, reduced the covered skin envelope where it broke through the rear seam, and reflected the full neutral pair. |
| skate, footwear, oblique | Cuffed ankles, slouch folds and separate wheels. Adjusted each shaft to follow the shin without shearing the wheel assembly. The opaque amber wheels and simplified leather panels differ from the painted translucent wheels. |

The neutral figure, clay and wire sheets use the same meshes as the motion clip. The numerical check reflects all seven left/right groups and tests world-space positions in both directions, including morphs and parent transforms. It checks the loop seam, stationary skates and pose restoration. Freestanding details, cuffs, finger curls and collar fit received visual checks. The model uses intersecting garment layers and separately fitted details. There is no exhaustive collision or watertightness guarantee. This is a posed character with an editable loop and neutral pose, without a general-purpose skeleton.
