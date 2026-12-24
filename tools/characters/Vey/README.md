# Vey · Dead-letter clerk

> “There’s one for you. It’s in your handwriting.”

Vey waits at a packet landing with two sealed letters. The fronds of her antennae echo the wings on the post office badge. Her eyes sit in the shadow of the peak, with no irises to indicate who she is watching.

## Art direction

I studied the harbour and classroom shots in [Scumhead’s RINGWYRM teaser](https://www.youtube.com/watch?v=204fBMmjb5g&t=129s), the [Steam gallery](https://store.steampowered.com/app/4982940/Ringwyrm/) and [Nika turning in profile](https://bsky.app/profile/scumhead.bsky.social/post/3mzxy4eaig22y). The [artist’s workflow](https://bsky.app/profile/scumhead.bsky.social/post/3mru4v7nxjs2c) and [joint animation notes](https://bsky.app/profile/scumhead.bsky.social/post/3msmbxrtypk2k) informed the rigid movement.

Vey, the uniform, the post office insignia, the texture and the landing are original. The gallery suggested an angular outline with most small changes in colour painted into the fabric. The game’s mesh and atlas sizes were unavailable. I chose eight sides for the sleeves, twelve for the head and cap, and a single 256 × 256 RGBA atlas. The final GLB contains 3,978 triangles in 22 meshes, including the two envelopes and satchel. The landing lives in the viewer only.

## Open and inspect

- Open **Packet-Landing.html** or **Vey.html** in a WebGL 2 browser. Select a portrait stamp or press 1 to 4 to change characters. Use **Portrait**, **Figure**, **T-pose** or **Mesh**. Drag to orbit, use right drag or two fingers to pan, and pinch or scroll to zoom. Double-click to restore the active camera. Home resets the viewer.
- In Playground, open **Characters → Vey**. The URL fragment is `#/characters?name=Vey`. The library has a neutral background and linked model, portrait and wireframe panels.
- **Vey.blend** contains the packed atlas, camera and editable meshes. It opens on the first frame of the idle. Animate the parent objects under **Vey • Dead letters**. In the NLA editor unmute the **TPose** tracks at frame 0 for a neutral comparison. Mute them again to play **Idle**.
- **Vey.glb** contains five six-second actions plus **Idle** and **TPose**. Play one at a time. **Idle** lasts six seconds. **TPose** is a single pose with the envelopes hidden. The joints use parent transforms. There is no deforming skeleton or independent finger animation. The lower mantle uses two shape keys so the cloth follows an arm lift.
- Preserve nearest texture filtering, alpha cutout, vertex colour multiplication and unlit shading on import. The ends of the fringe and antennae use painted cutouts. They look solid in the untextured wireframe.

## Performances

- **Read the Seal** raises the envelopes to inspect the wax and glances up.
- **Special Delivery** offers the letters and opens the other palm.
- **Startled Quills** turns toward a noise, recoils and shields the face.
- **Last Ferry** waves over the shoulder, then beckons twice.
- **Moth Mail** sends a brass moth from the seal to hover over the open glove and back.

Use [next_take.py](../next_take.py) in Blender’s Text Editor to cycle the object and shape key tracks together. In the portable viewer select a named loop or play all five. Scrub the timeline for a still image.

## Rebuild from the project root

The Blender build replaces the saved scene and library model. Save hand edits separately. Use Blender 5.3, CPython with Pillow, and the project’s Node dependencies.

```sh
python tools/characters/Vey/paint.py
blender --background --factory-startup --python-exit-code 1 --python tools/characters/Vey/build.py
blender --background tools/characters/Vey/Vey.blend --python-exit-code 1 --python tools/characters/Vey/verify.py
node tools/characters/Vey/show.cjs
```

The last step bundles all four residents in `characters.local/ring/Packet-Landing.html` and updates the original `Vey.html` link. The verification script checks the mirrored gloves, thumb clearance from the satchel, letter grip, packed image and loop closure. The first orbit exposed a lifted strap and a sleeve through the cape. Profile views prompted a revised envelope angle and a staggered stance. The final check covers all 145 frames of each action and the idle, including the loop seam.

## Neckline and hat revision

The scarf was a closed ten-sided form crossing the closed sixteen-sided cape. The two silhouettes changed order at different angles. The folded scarf and turned cape rim now use a shared sixteen-vertex contour. The neck continues into the head, leaving space between the fabric and the chin. The verifier distinguishes that intentional skin overlap from any contact between the jaw and fabric. It also checks the neutral pose.

The warm flecks under the chin and around the back were closing faces mapped to a different patch of paint. Those faces and the neck now sample the same chalk palette as the face. The feather shafts are painted directly into their folded cutouts. A centreline test checks that both quills stay seated in the hat throughout the idle.
