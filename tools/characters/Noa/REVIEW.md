# Noa · reference review

## Framing and stance

The supplied 736 × 736 still uses about three display pixels per visible texel. Coordinates below are approximate source pixels measured from the top left. The Blender scene uses 115 pixels per world unit. Its origin projects to (368, 759). A straight orthographic camera in glTF at positive Z targets (0, 3.4, 0) with vertical span 6.4. The uncropped inspection view centers on height 3.15.

The cap spans (282, 33) to (468, 45), the eyes sit at y 171–201 and the chin at (375, 234). Cap to chin covers about 28% of the model height. The head faces forward above a tilted torso, with the pelvis near (350, 404). The straighter screen-left leg appears to bear more weight. The knees project near (315, 495) and (402, 510), with ankles near (299, 615) and (445, 624). The crossing text hides the upper thighs. The diverging leg gap narrows again between the inward-facing toes. The pose assumes both feet are down. Their undersides extend below the original crop.

## Close-up review

Sides refer to the picture. I compared the exported model in its resting pose to the full still, reopened the paired crops at matching scale with the viewer's pixel filter and inspected unfiltered, clay, wire and angled views.

| Region | Evidence and initial difference | Change, result and uncertainty |
| --- | --- | --- |
| Left shoulder | The dark glove covers most of the shoulder at (310, 255). A pale strip leads into the elbow near (300, 334). A loop of dark trim and too much upper arm showed initially. | Cut an opening through the dress and lining. Drew its back edge around the bent arm and shifted the glove across it. The narrow light strip now follows the outer edge. The source blends it into a feather more softly. |
| Right shoulder | The sleeveless edge at (430, 248) has a dark diagonal down to (425, 300). The first trim stood apart from the arm. | Fitted the armhole to the shoulder and ran a fine lock down from the temple. It moves with the hair. The dark diagonal might instead be a garment strap. |
| Left glove | A rounded end projects near the jaw, with a diagonal stack of knuckles leading to a blue crescent at the wrist. The original build treated this overlap as contact with the cheek. The user confirmed a point toward the camera. | Placed the elbow behind the wrist, extended the index in depth and curled the other three fingers around the palm. The index tip projects at approximately (345, 242). It stays visibly separate from the lips and ahead of the hand in profile. The fingertip sits a little lower than in the image and the blue cuff shows more of its opening. |
| Right glove | The matching blue cuff wraps the wrist just above the hip. A dark finger group falls beside the hem and a short thumb projects on the outer side. In the previous build the thumb folded back into a hook when viewed from behind. | Carried the palm into the thumb base as on Lumi. Both gloves now have the same short, straight thumb with taper and a rounded tip. The thumb rotates at its base on the pointing hand. The hanging fingers relax and stop before curling back toward the palm. The exact bends and palm orientation are inferred. |
| Crown, face and hair | Two folded cap points, a shallow central rise and horizontal stripes frame a four-part fringe. The inner screen-left tip reaches its pupil, the other stops by the upper lid. The original mesh had wavy stripes and slanted eyes. | Recut the bands and back, tucked the hair roots under the brim and corrected the cheek UV scale. The eye sides now stay upright with small square highlights. The still is softer, the cap stripes turn more abruptly and the mouth is slightly narrower. I interpreted the pale side disks as headphones. |
| Left boot | The shaft opening is near y 490. A small buckle, broad stripes and two studs near x 298 point forward. The first stripes were too curved. | Flattened the front of the knitted folds and fitted the buckle. Both studs now follow one centerline. The pink heel insert is partly hidden from the front. The sole depth and tread are inferred. |
| Right boot | A lower opening near y 512 follows an angled shin. Studs shift toward the other toe and the pink disk is near (500, 705). The first toe faced too far forward. | Rotated the entire last, straps and studs inward, lowered the side disk and separated the toes. The disk is rounder and the toe straps are brighter than in the still. |
| Wings | The pale fan reaches (207, 213) and (247, 310), while the blue one drops to (551, 380) and reaches (612, 295). The dark gap between the arm and the blue wing was lost in an earlier build. The user confirmed that both wings hover. | Removed both stems and gave each floating wing its own pivot. The fans share one eight-feather pattern. Tilting the white fan away shortens its apparent span and keeps its outline clear of the shoulder. The spacing in depth, exact feather count and rotation are inferred. |
| Clothing | The plaid hem showed through the shift in early builds. | Turned the plaid hem inward to stop the clipping. The small chest graphic is an interpretation of the indistinct white, blue and red marks. |

The scene contains just the character. The lighting is painted into vertex colors. The face and chest use small hand-authored pixel maps. The model omits the original display blur, sky, floor and interface.

## Rebuild and tests

Run from the repository root in PowerShell. Building replaces the generated scene, textures and export. Save any manual changes first.

```powershell
$blender = 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python tools/characters/Noa/model.py
& $blender --background --factory-startup --python-exit-code 1 --python tools/characters/Noa/verify.py
node tools/characters/capture.cjs Noa
node tools/characters/Noa/angles.cjs
```

The Node checks use Chrome and playwright-core. The last command saves three additional viewsheets in the local Noa input folder, sampling the resting pose and offsets of 1.25, 2.5, 3.75, 6.25, 7.5 and 8.75 seconds. They show the face, arms, underarms, gloves, hem and soles from both sides, underneath and behind.

Frame zero restores the source pose. The 10-second Idle clip loops at 24 fps. [The T-pose study](NEUTRAL.md) documents the segment checks. The verifier checks stationary soles, loop closure, wrist and cuff alignment, and elbow → wrist → index base → fingertip depth order throughout the animation. Over all frames the index direction has a dot product of 0.88–0.89 with the direction toward the camera. The fingertip stays at least 88 design units ahead of the most forward face vertex. Both poses passed per-object self-intersection checks. The posed gloves and cuffs cleared the head, shift and skirt at sampled frames. Both image maps are packed.

The revised glove was inspected from above, below and behind at the wrist, in color and clay. Each free thumb has nine tapering rings whose centers lie on a 27-unit line in both poses. The verifier compares corresponding neutral glove vertices, reflected vanes and vane edge lengths through the pose change. It also tests wing faces against every other part of the character in the T-pose and every tenth frame of the idle. The smallest sampled distance from a wing vertex to the character surface was 41.28 design units.
