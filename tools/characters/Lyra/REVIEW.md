# Lyra · profile study

Open the standalone Characters.html and select **Compare** for the full 1080 × 1346 reference beside the exported model. The paired views share zoom, pan and a 50% overlay. The live figure opens on the matched profile. **Front** shows the equal wing spread in orthographic projection. **Left** shows the same profile without perspective. **Right** reveals the other hand. **T-pose** returns this same mesh to the neutral stance.

## Measurements and depth

The matched profile uses one off-axis perspective lens. At the framing plane, 99 design units toward the lens from the midline, one Blender unit spans 200 drawing pixels. The camera has yaw π/2 and zero elevation. The optical center is (946, 330) on the drawing, with a camera distance of 17.5 Blender units from the midline and a vertical span of 6.73 at the framing plane. The near-circular earcup, hidden far arm and nearly upright support leg favor a level profile camera. I pitched the head down 33° at the neck. The 185 px between the drawn hair crown and chin is about a seventh of the 1292 px visible height. The earcup center is near (683, 126) and the chin ends at (703, 231).

| Region | Evidence in the original | Test and interpretation |
| --- | --- | --- |
| Hanging arm | Shoulder near (650, 243), elbow (646, 431), wrist (658, 637). The cuff obscures the hip. | Projected spans are 188 and 206 px. With segment lengths 190 and 207, the elbow can move by about 28 px in depth and the wrist by another 20. Folding inward places the wrist inside the hip. The outward solution clears the hip. In perspective the far fingers emerged above the near hand. A 2.6° backswing at the shoulder and progressive far forearm roll restore the overlap with fixed limb lengths. |
| Fingers | Four sharp tips point back toward the large blade. Only a short triangular shape appears between the upper two fingers. | Used a shared palm with four splayed fingers and a folded thumb behind. A thumb placed toward the lens obscures the index web. The unseen opposite hand uses the same construction. Its exact gesture remains uncertain. |
| Legs | The near shin hides part of the far calf. The far knee projects toward the right while its heel lifts behind. | The standing knee is near (780, 864) and ankle (820, 1215). The far leg rotates to a knee near (843, 863) and ankle near (644, 1155) before projection. Putting that shin on the near side reverses the occlusion. The limbs have the same lengths in both poses. |
| Foot pitch | The two shoes show different faces of their heel hardware. The angled outsole looks longer. | Tested 34°, 39° and 42° pitch and adjusted the far knee and ankle with fixed limb lengths. Mirrored one last, extended the toe on both feet and narrowed the arch. The raised toe is still about 36 px higher than drawn. The planted toe is about 15 px longer. |
| Wing depth | The pale leading bevel crosses in front of the more distant black blade. Near and far tips end at (466, 1334) and (575, 1106). | The wings share a mirrored assembly. The near and far tips project within 3 px of the drawing. The lateral sweep, exact lens distance and rear locks are inferred. |

In T-pose the neutral head measures 130 × 165.5 × 154 in width, depth and height before the hair and headset. The neck pivot sits 74 above the shoulder line. The shoulder centers are 178 apart and hip centers 118 apart. The fitted torso measures 193 across and 150 deep. The hip envelope spans 226 across and 155 in depth. Hand span is 1270, each hand envelope is 155 × 47 × 30, and the boots measure 86 across and 189 heel to toe. The thigh and shin lengths are 273.69 and 353.28. Preserving those ratios keeps the stylized long lower legs.

## Iterations and limits

- The initial eye spacing of 67.2% of the face width looked too wide in front view. I moved the eyes and brows closer to the bridge, then narrowed the face while holding iris separation at about 48% of its width. I refitted the bob and headphones and checked the jaw in front, profile and three-quarter views. These proportions are estimates from a single profile.
- The first profile hid a thigh protruding through the stocking. Rebuilt the thigh ends against the boot sections and tested front, both profiles, back and three-quarter views. Resampled the metallic inserts on the curved sleeve and boot surfaces to remove breaks.
- The first elevated leg had an abrupt inner knee. Spread the bend over several sections, then recut the knee highlights and the inside boot ties. Adjusted the waist bands, throat, crown, eyeliner and toe box following independent review.
- The profile hides the front and back of the costume. I continued the silver straps into a lined central panel there. Highlight stripes are painted or modeled on the surfaces. The viewer adds the depth outlines, warm paper gradient and grain. Other GLB viewers show the base materials. The third panel displays selected Blender control loops for readability.
- The four-second idle keeps the feet fixed, with small changes in the chest, head, arms and wing rack. The two poses are inspection states built with shape keys and rigid controls. There is no general-purpose humanoid animation rig.
- The current checks cover non-manifold edges, degenerate faces, self-intersections within each evaluated mesh, boot clearances, stance, the idle seam and pose switching. They do not prove clearance between every possible pair of decorative surfaces. Some fitted panels and mount components overlap intentionally.

## Rebuild

Run from the repository root with Blender 5.3 on the path. The build regenerates the scene and GLB. Back up manual sculpt edits first.

```powershell
blender --background --factory-startup --python-exit-code 1 --python tools/characters/Lyra/build.py
blender --background --factory-startup --python-exit-code 1 --python tools/characters/Lyra/verify.py
node tools/characters/capture.cjs Lyra
node tools/characters/inspect.cjs characters.local characters.local/inputs
```

In Blender run the packed text `set_pose.py` to toggle the T-pose. The export capture includes both clay and painted sheets, neutral wire, raw profile, motion and enlarged crops in `characters.local/inputs/Lyra`. The capture also compares the frame-zero PNG byte for byte before and after a T-pose round trip. See [portrait](HEAD.md), [wings](WINGS.md) and [shoes](SHOES.md) for construction notes.
