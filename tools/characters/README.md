# Characters

Open **Characters** in Prototype Playground. The selected model is shareable at `#/characters?name=Static` or with another character's name. On Static, select **Crown** in the camera menu for linked colour, side-lit clay and mesh views. **Matched** restores his original pose. The library loads the GLBs directly. The separate offline comparison uses local source art.

Drag to orbit. Right-drag or slide two fingers together to pan, and pinch or use the mouse wheel to zoom. With the canvas focused, arrow keys rotate, Shift + arrows pan and Home resets. The same gestures work in Goldfall. In the offline comparison, dragging either sheet moves both when zoomed in.

Run `npm run build` followed by `node tools/characters/library.cjs` to test the character, town and diorama prototypes from the production build in Chrome with `playwright-core`. The test serves the built files through browser request interception. Set `REVIEW_DIR` to an output directory to save screenshots.

Use the [character guide](../../.claude/skills/character-models/SKILL.md) for a new build and its [independent review prompt](../../.claude/skills/character-models/references/review.md#independent-review-prompt) for the second pass. The offline viewer opens on Saffron. The library keeps Lumi as the default. Select a character, drag to orbit, and use **Idle** or **Spin** to check the figure in motion.

Noa, Yuki, Rin, Lyra and the four Arcade characters each have a **T-pose** for inspecting the same geometry at rest. The camera menu provides level front, left, right and rear views. Choose **Matched** to restore the original camera and gesture. For example, **Left** shows how Noa's index finger extends toward the original camera, and **Right** shows how far Rin's knees extend forward when seated. Use **T-pose** and the same camera menu to check limb proportions. In Blender, see [Noa's neutral measurements](Noa/NEUTRAL.md), [Rin's inspection notes](Rin/MATCH.md) and [Lyra's profile study](Lyra/REVIEW.md) for pose controls and limits.

## The Packet Landing

Select a name in Characters or open `#/characters?name=Marrow`. The seven residents share the landing's winged postal seal, oxidised metalwork, pale eyes and painted light. Each has an individually painted 256 by 256 atlas embedded in its GLB and Blender scene.

| Figure | Silhouette | Triangles | Inspection pose |
| --- | --- | ---: | --- |
| [Vey](Vey/README.md) | Moth clerk, folded cape, quills and mailbag | 3,978 | Letters put away |
| [Marrow](Marrow/build.py) | Six-legged walking belfry with a bell hanging in its open chest | 13,566 | Unfolded arms, open claws |
| [Rook](Rook/build.py) | Sea wolf with one armoured shoulder and a barbed harbour hook | 10,414 | Tool stowed and open paws |
| [Sable](Sable/build.py) | Cabaret singer with a shell comb, long gloves and a trailing gown | 17,964 | Open arms and a shoulder correction |
| [Wick](Wick/build.py) | Heron lamplighter, articulated stilts and a swinging lantern | 11,396 | Wings extended |
| [Brine](Brine/build.py) | Toad fishmonger, oilskins, a basket and dangling fish | 9,536 | Arms out |
| [Mirren](Mirren/build.py) | Fox milliner, parasol, embroidered bell skirt and white-tipped brush | 15,790 | Parasol stowed |

Run `node tools/characters/Vey/show.cjs` to build the self-contained `characters.local/ring/Packet-Landing.html`. The original `Vey.html` link opens the same viewer. Click the seven portrait stamps or press 1 to 7 to switch. Use **Portrait** to inspect faces, **Mesh** for topology and **Rest** or **T-pose** for neutral proportions. Append `?name=Sable` to start on a specific figure. Use `?name=Sable&plate=figure` or `?name=Sable&plate=portrait` for a paused, clean frame.

Both viewers start Vey, Marrow, Rook and Sable with their five actions in sequence. Wick, Mirren and Brine start on **Walk**. Select a named action, **Walk** or **Idle** to loop it. The portable viewer also has previous and next buttons and a timeline. Dragging the playhead pauses on a frame. Use the play button to resume.

| Character | 01 | 02 | 03 | 04 | 05 |
| --- | --- | --- | --- | --- | --- |
| Vey | Read the Seal | Special Delivery | Startled Quills | Last Ferry | Moth Mail |
| Marrow | Sound the Bell | Shell Snap | Tripod Scuttle | Court Bow | Hail the Ferry |
| Rook | Moonlit Howl | Breakwater Thrust | Scan the Horizon | Salt Oath | Storm Signal |
| Sable | Curtain Call | Pearl Aria | Blown Kiss | Velvet Sway | Fan Flourish |

Each of the twenty performances runs for six seconds at 24 fps. All start and end on the same pose as frame zero of that character’s **Idle** clip. **TPose** is reserved for inspection. For frame captures use `?name=Vey&plate=figure&clip=Moth+Mail&phase=0.55`, with phase measured from zero to one.

Every folder contains a Blender 5.3 scene, a painted PNG, palette, build scripts, a `motions.py` and a `verify.py`. Follow the [Vey build steps](Vey/README.md#rebuild-from-the-project-root) with the corresponding name. The [shared generator](packet.py) bakes synchronized NLA tracks on the object pivots and shape keys. To switch a whole performance in Blender, open [next_take.py](next_take.py) in the Text Editor and use **Run Script** once per change. The script returns the scene to frame zero. Press Space in the 3D viewport to play. To review an exported sequence, run `node tools/characters/motion-sheet.cjs Marrow` with Chrome and playwright-core installed.

Keep signed morph weights for Sable’s expressions, shoulder folds and gown. Her fan folds into her palm and shrinks away. Vey’s moth unfolds from the seal and her mantle lifts with her sleeves. Marrow’s tripod steps return to the same place. Rook’s gaff follows his grip, and his inspection pose uses open paws. Keep object animation and shape keys on import. There is no skinned humanoid skeleton. The harbour is separate from the GLBs.

## Gloaming

Open **Gloaming** at `#/gloaming` or run `node tools/characters/town.cjs` to generate a self-contained `characters.local/ring/Gloaming.html`. The GLBs have their own in-place Walk clips. Each model records its stride length on the glTF scene in model units. The simulation advances the clip by distance travelled, accounting for character scale, and blends into Idle at stops.

| Resident | Walk at 24 fps | Character motion |
| --- | ---: | --- |
| Vey | 28 frames | Quick steps with the letters tucked close, swinging pleats and quills |
| Marrow | 36 frames | Two tripods of legs alternate beneath the bell |
| Rook | 40 frames | Heavy boot plants and a braced gaff |
| Sable | 36 frames | Heel roll, swaying hips and a trailing velvet train |
| Wick | 40 frames | High steps and lantern swing |
| Brine | 28 frames | Short rocking steps with a delayed swing of the catch |
| Mirren | 26 frames | Brisk steps, bobbing parasol and counterbalancing tail |

Choose **Square**, **Park** or the castle icon for a street-level view across the harbour. Drag to orbit, right-drag or use two fingers to pan, and scroll or pinch to zoom. Reduced motion starts the town paused.

The residents meet on their rounds. To introduce two of them, pick a portrait, choose **Talk** and pick a second portrait. You can also tap the other resident in the street. Each of the 21 pairs has two exchanges. Tap the speech bubble to advance. Voices start after the first tap or keystroke. **M** toggles the seven stylized voices and leaves the captions on.

Tap a landmark to send a nearby resident there. While following someone, try **Wish** at the fountain, **Lamp** for the moths, **Post** for a winged letter, or **Garden** for butterflies. A tap on the pavement sends them on a detour. They return to their rounds on their own. **1–7** and arrow keys select residents. Escape cancels the current command or leaves follow mode. Space toggles playback when the canvas is focused.

The runtime in `src/prototypes/gloaming` stages meetings on reachable ground, blends gestures into the exported clips and drives the props from the visitor's pose. The caption and audio share the same letter timings. The formant filters in `voice.ts` shape a short reed sound into nonverbal chatter, with a separate pitch, pace and vowel profile per resident. All audio runs locally. The two-person staging and effects belong to the town, so they won't appear if you inspect a single GLB.

Run `node tools/characters/town-check.cjs` to check spontaneous activity, every pairing, all four landmarks per resident, all seven lamp positions, ten minutes of free walking and individual routes to five destinations. Test the production mount and responsive controls with `node tools/characters/library.cjs` after a build.

## Arcade 01

[Saffron](Saffron/REVIEW.md), [Nacre](Nacre/REVIEW.md), [Kagari](Kagari/REVIEW.md) and [Static](Static/README.md) each include a Blender 5.3 scene and a `build.py` in their own folder. The GLBs use vertex paint, shape keys and object animation. Play either **Idle** or **TPose**. Each folder has notes on its Blender controls.

For the offline comparison, place each original in `characters.local/inputs/<Name>/reference.png` and the corresponding 1536 × 1024 front, profile and rear sheet in `views.png` alongside it. **Compare → Angles** places this generated study beside three renders of the actual posed GLB. Use **Full sheet** to compare the matched gesture, or the live viewer’s **T-pose** to inspect the neutral stance.

## Noa, Yuki, Rin and Lyra

Each character has a packed Blender source, a build script and a separate GLB. Run the following from the repository root with Blender 5.3 on the path. Each build replaces the corresponding Blender scene and GLB. Save any manual edits separately first.

| Character | Source | Blender script | Review |
| --- | --- | --- | --- |
| Noa | [Noa.blend](Noa/Noa.blend) | `tools/characters/Noa/model.py` | [Notes](Noa/REVIEW.md) |
| Yuki | [Yuki.blend](Yuki/Yuki.blend) | `tools/characters/Yuki/build.py` | [Notes](Yuki/REVIEW.md) |
| Rin | [Rin.blend](Rin/Rin.blend) | `tools/characters/Rin/build.py` | [Notes](Rin/MATCH.md) |
| Lyra | [Lyra.blend](Lyra/Lyra.blend) | `tools/characters/Lyra/build.py` | [Notes](Lyra/REVIEW.md) |

```powershell
blender --background --factory-startup --python-exit-code 1 --python tools/characters/Noa/model.py
node tools/characters/capture.cjs Noa
```

Substitute the script and name for each character. Capture and offline review use Chrome and `playwright-core`. Place the original images in `characters.local/inputs/<Name>/reference.png`. The capture tool reads the exported GLB with the viewer's renderer. It saves the paired details from [details.cjs](details.cjs), a raw render, turntable, oblique views, clay, wireframe and four samples from the idle loop. Yuki's sheet includes front and back views of the T-pose and her new UV atlas. Noa's figure uses a reduced pixel grid. Her portrait and mesh retain full resolution.

The standalone **Compare** dialog includes a full original and matched still for each model. The detail buttons reflect the available source views. L and R refer to the screen. Noa and Lyra have a **Wings** crop. Noa’s wings float free. On Lyra, use **Matched** for the perspective profile and **Left** to see the same pair in orthographic projection. Lyra’s profile shows only one hand and shoulder, with an extra crop for her knees. **Overlay** places the source at half opacity over the render. The source images stay in the offline review and are not shipped with the library.

## Lumi and Vesper

Lumi.blend and Vesper.blend are editable Blender 5.3 scenes with packed artwork. The Characters page loads the GLBs in src/prototypes/characters on demand. The viewer poses the head using the Gaze empty. Vesper has additional controls for the torso, shoulders and hips. All three Vesper views use the same leg geometry and hip pose. The boot soles and heels sit on the same plane.

Lumi's resting stance follows the front and profile wireframes in the [rotation reference](https://au.pinterest.com/pin/859343172679943327/). The legs and shoes share ankle positions. The knees sit ahead of the ankles, with more weight over the straighter leg. The Nape control carries the chin tuck through the idle. The three sheet views add their own gaze offsets.

### Idle animation

Play the timeline in Blender to see Lumi's 16-second loop or Vesper's 18-second loop at 24 fps. Switch to Material Preview for the animated eyelids. Frame zero is the reference pose. The matching final key sits one frame beyond the playback range so the loop has no duplicate frame.

`idle.py` keys the chest, neck, shoulders and hair independently. The `Eyelids` empty drives twelve painted lid positions with its vertical scale, from 1 for open to 2 for closed. The GLBs include the `Idle` motion clip. The viewer's face shader and Blender material read the eyelid control, so a generic glTF player will play the motion with open eyes.

**Idle** synchronizes the portrait, figure and wireframe and runs independently of **Spin**. It starts off when the system requests reduced motion. Turning it off returns both models to their inspection poses. The standalone comparison always uses stills captured with motion disabled.

The viewer updates the depth maps for each animated pose and reuses them for camera-only changes. Blender bakes short-range occlusion for Vesper into the `_CLOTH_AO` vertex attribute.

### Rebuilding

Run from the repository root. Back up any manual edits to the Blender files before running build.py, which regenerates both scenes from their control loops.

- To regenerate the artwork, run `node tools/characters/paint.cjs`. Use `--blink-only` to regenerate just the eye atlases. The PNGs are included, so this step is optional.
- Run `blender --background --factory-startup --python-exit-code 1 --python tools/characters/build.py`. Append `-- Lumi` or `-- Vesper` to rebuild a single character.
- Run `blender --background --factory-startup --python-exit-code 1 --python tools/characters/verify.py` to check the loop seam, planted feet, breathing, eyelid drivers and packed images. At frame zero the verifier checks manifold edges, face orientation, degenerate faces and self-intersections after modifiers. It also tests the arms against the sleeve walls.
- Run `npm run build` and then `node tools/characters/inspect.cjs` to check ground contact on the exported Vesper model in each viewer pose and generate the offline viewer and inspection sheets in dist/characters-review. You can supply an alternate output folder as the first argument. The two optional Node tools require playwright-core and Chrome.
- The inspection files use 0 for Lumi and 1 for Vesper as the first digit. The second digit selects the turntable (0), close-ups (1), neutral material (2), six hand angles in color and clay (3) or the hand control mesh (4).

## Offline reference comparison

For Kagari, **T-pose** opens both hands and hides the fans. In **Compare → T-pose hands**, the two columns show the real T-pose palms, backs and edges. The raised side is reflected for **Overlay**. Nacre also has a mirrored glove comparison. Run `node tools/characters/Kagari/inspect.cjs` or `node tools/characters/Nacre/inspect.cjs` after rebuilding the respective model and before packaging the HTML.

For Nacre, **Compare → Hand study** shows the supplied wireframe and relaxed gesture beside the glove's Blender quads and posed surface. Run `node tools/characters/Nacre/reference.cjs` with `hand-wire.png` and `hand-relaxed.png` in `characters.local/inputs/Nacre`. The two views use the same hand pattern in different states. The photographed pose is a guide to articulation. The glove retains the character's stylized finish.

Select **Compare → Seams** to check the eight-angle shoulder study in the posed and neutral states. Each colour row has a matching side-lit clay row underneath. Scroll to zoom, then drag to follow an edge or armhole through the turn. Run `node tools/characters/capture.cjs <Name>` before packaging to refresh these studies for models with an exported T-pose. The full-size `-joins` and `-neutral-joins` PNGs stay in the model's input folder. The HTML uses the smaller `-seams` pair.

For all four Arcade characters, Lyra and Noa, select **Compare → Changes** to see the old and revised models side by side. Both panels support linked zoom, pan and overlay. **Full sheet** returns to the source art. The optional comparison stills in `characters.local/review/<Name>/<Name>-comparison.png` use two equal columns with a 58 px title strip. The packager skips a still when the character GLB is newer, so a rebuilt model never silently reuses a previous comparison.

If Lumi-rotation.html is present in the output folder when you generate the review, Compare links to the rotation study. Use Current and Before to compare the two Blender poses against the same video frame. Figure shows the stance. Wireframe shows the joint placement. Camera angles are approximate.

Run `node tools/characters/inspect.cjs characters.local characters.local/inputs` to embed the review in Characters.html. The input folder holds the original reference sheets (`origA.jpg`, `origB.jpg`) plus the previous renders. Save qa03 and qa13 as before0 and before1, and qa04 and qa14 as beforeWire0 and beforeWire1, keeping the PNG extensions. Use the same camera settings for each pair.

Choose Compare or use the #compare fragment for the full sheets. Face crops the large portrait, and Figure face crops the smaller full-body view with its own head pose and lighting. Scroll or click to zoom and drag to pan the reference and model together. The right pane uses a fixed render from the live viewer. Close the dialog to orbit freely.

Choose Hands or open with the #hands fragment to compare the previous hands with the new meshes. The reference crops stay fixed while the two model views change together. Palm isolates the hand to avoid occlusion by the body. Below shows the pad and end of the thumb. The hand wireframes come from the original Blender edges before subdivision. The verifier checks both the editable and smoothed hands for loose vertices and intersections between faces without shared vertices.
