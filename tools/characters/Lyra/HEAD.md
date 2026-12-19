# Lyra’s portrait

The 1080 × 1346 source shows one side of the head. The earcup is nearly circular and the far eye and cup are hidden. I treated this as a level profile and pitched the head forward 33°. The angle follows the line of the lids and the cut of the nape when the reference is turned upright. A tilted camera would change the angle of the supporting leg as well.

The local origin is the earcup center at (683, 126), with a neck pivot at (661, 169). In the neutral pose the portrait rotates back 33° as a unit. The bare head spans about 154 design pixels from crown to chin, 130 from temple to temple and 165.5 from nape to nose. The span across the headphones is 190.1. The face width, rear cut, far side, iris color and exact headband path are inferred. The visible near earcup hides the position of the ear.

| Area | Source evidence and check |
| --- | --- |
| Profile | The nose reaches (753, 213). The mouth ends near (739, 217) and the chin near (703, 231). The nose, philtrum and chin use the same section loops as the cheeks. A narrow raised bridge gives the pointed silhouette while retaining cheek volume in front view. |
| Eyes | A short dark wedge projects beside the cup. The upper lid masks nearly all the eye. Its length in this view depends on the depth of the socket and the sweep of the liner. The front view determines the inferred gap across the bridge. Both eyes share one mirrored construction. |
| Hair | The back reaches (564, 90), the crown (677, 46) and the lower nape (621, 168). The white outer sweep and warm lower layers have separate hems around the neck. I replaced a closed oval underneath with two open, curved layers after an oblique view showed a protrusion. The nape notch is broader in the model. |
| Headset | The garnet center sits above a rose metal yoke and an offset hinge. I reduced the initial peak of the band to follow the crown and tucked the clip into the gasket. The degree of shine and the hidden headband curvature are estimates. |

## Frontal proportions

The first profile hid how far the eyes wrapped around the temples. Moving the eyes toward the bridge corrected the spacing, but the jaw and temples still looked wide from the front. I narrowed the actual skull sections, keeping the height, front plane and nape depth. I eased the slope below the cheekbones after the first pass left an abrupt corner at the jaw and very little room at the far end of the mouth in three-quarter view.

The crown and nape layers follow the new width. Each earcup moves inward 5.95 units as a rigid assembly so its diameter and physical thickness stay unchanged. The two cushions still meet the sides of the head. In the local viewer, **Compare → Changes** shows the previous and current exports from the same two level cameras in the upright pose.

Measurements use the upright model in design pixels. The iris centers are the mean lateral positions of their ruby facet vertices. The frontal proportions are estimates from one profile.

| Measurement | Before narrowing | Revised |
| --- | ---: | ---: |
| Width at the temples | 141.9 | 130.0 |
| Distance between the centers of the two ruby iris facets | 67.0 | 61.2 |
| Bare face width at h = 2 | 139.0 | 126.7 |
| Iris separation as a fraction of face width | 48.2% | 48.3% |
| Gap between the inner tips of the liner | 29.8 | 27.3 |
| Width across the lower cheeks at h = 39 | 112.5 | 97.2 |

For a close inspection run `part.py -- head` in Blender and then `node tools/characters/Lyra/part.cjs head`. The profile, front, back, low and oblique renders go into `characters.local/review/Lyra/head`. The full export’s `Lyra-hairline.png` and `Lyra-neutral-figure.png` also show the neck attachment. The final component check found no open edges or self-intersections between nonadjacent faces within each evaluated mesh. The lining meets the scalp, the cushions fit over the temples and the band sits in the cup assembly.
