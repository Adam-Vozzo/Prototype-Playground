# Lyra’s wings

The size difference in the drawing comes from the view. The first build gave the wings different lengths to match their outlines in an orthographic projection. In a frontal view one blade then ended much higher. Both sides now use the same 29 linked meshes, mirrored through the sagittal plane. They share the tip, sweep, thickness, latch hardware and paint. Each wing has a nickel outer bevel and a dark inner face with a rose return edge. The fixed housing between them is a single assembly.

## Reconstructing the profile

The outer tips in the drawing are near (466, 1334) and (575, 1106). The leading arcs pass near (46, 675) and (317, 574). Extending the lines between the corresponding points suggests a vanishing point around (946, 330). The inferred camera sits 3500 design units from the midline, with a framing plane 99 units toward the lens. At that plane one Blender unit spans 200 pixels. The distance and wing spread are estimates from one drawing.

The leading edge follows a spline. At each station, the lateral spread sets the distance along the camera ray. The result is one fixed 3D surface. Its reflected twin automatically projects smaller on the far side. For lateral distance d, a point on the near blade projects (3500 + d) / (3500 − d) times farther from the optical center than its twin. The viewer and Blender use that lens for the whole scene in the matched shot. Switching to Front, Back, Left, Right or T-pose removes perspective for measurement.

## Checks

- The two projected lower tips land at (466.0, 1334.0) and (576.2, 1103.6). The curved pink edge on the far side still sits higher than in the drawing. I kept the shared structure.
- All 76 parts connect through the central yoke. The 29 pairs have a maximum corresponding vertex error of zero after reflection at frame zero, the idle midpoint and T-pose. The exported GLB keeps one mesh ID per pair, the same parent and exactly reflected local transforms.
- Run `verify.py` to repeat those symmetry and tip checks. Open `Lyra-turns.png` and `Lyra-neutral-figure.png` in the local input folder for the level views. The projected length difference disappears in orthographic profile.

Run Blender with `--background --factory-startup --python-exit-code 1 --python tools/characters/Lyra/part.py -- wings`, then run `node tools/characters/Lyra/part.cjs wings`. The assembly views are in `characters.local/review/Lyra/wings`.
