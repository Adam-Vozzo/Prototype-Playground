# The regulars on P7

Approach an Orca at either Q1 roof or the Car meet and press E to talk. Each driver has an illustrated [portrait](../../src/prototypes/lowbeam/identity/crew.ts). The race number and event match the car. Mako stands beside her red 71. The other four cars have no standing figure, foot shadow or collision disc.

| Car | Portrait | Q1 radio roof |
| --- | --- | --- |
| 71 | [Mako](../../src/prototypes/lowbeam/identity/mako.webp) in a red ferry jacket | Outbound |
| 31 | [Tetsu](../../src/prototypes/lowbeam/identity/tetsu.webp) in charcoal rib knit | Outbound |
| 46 | [Kei](../../src/prototypes/lowbeam/identity/kei.webp) in a yellow courier shell | Outbound |
| 84 | [Yuri](../../src/prototypes/lowbeam/identity/yuri.webp) in plum with silver hairpins | Return |
| 01 | [Rei](../../src/prototypes/lowbeam/identity/rei.webp) with an ash braid and ivory collar | Return |

The Q1 replies set GPS destinations. The Car meet keeps dinner deliveries, pair runs and wagers. The directional guide targets a clear approach in front of each car and moves to the nearest panel at close range. The red car has a second interaction at Mako's greeting position.

## Model studies

The table records the 3D designs. Only Mako is currently present in play.

| ID | Driver | Silhouette and details | Response |
| --- | --- | --- | --- |
| 0 | Mako, 29 | Copper fringe, silver ear stud, a cream chevron and ferry patch on a vermilion pullover, brass token and stitched indigo denim | One elbow out, open wave, palm offered, thumb up |
| 1 | Tetsu, 36 | A doubled watch cap, cropped beard, folded hood, long indigo rain shell with pale seam tape and ankle bands | A wide, steady stance, lower wave, knuckles forward, chin dip |
| 2 | Kei, 25 | A gold bill over a dark six-panel cap, short gold shell, satchel with a diagonal strap and paper corners, rolled hems | Weight over the rear foot, two fingers up, quick fist on acknowledgment |
| 3 | Yuri, 32 | A blunt plum bob, wired over-ear set, quilted violet vest with a signal trace across the back, flared trousers | Fingers at one earcup, small movements in time, open hand, two-finger salute |
| 4 | Rei, 38 | An open eye port, dark raised visor, ivory suit with shoulder tabs, dark leg panels and waist adjusters | Hands resting together, measured wave, deeper nod and a short thumbs-up |

## Scene contract

Import [the entry point](../../src/prototypes/lowbeam/regulars/index.ts) and await `prepareRegulars()` with the other rooftop parts. It resolves immediately because the patterns and pigments ship in the module. Call `createRegular(id)` only for a driver who is [present in person](../../src/prototypes/lowbeam/regulars/presence.ts). Each call owns its geometry, material, textures and skeleton. The returned group has its origin on the ground, +Y up, and faces +Z. The venue sets its transform in metres, owns the foot shadows, and supplies the lighting and wet reflection.

Call `update(dt, clock, eye, focus, gesture)` before rendering. Both times are in seconds and `eye` is the world-space position of the player camera. Focus ranges from 0 to 1. Even without focus, a driver can notice someone approaching from the front. Gesture 0 leaves the driver at rest, 1 greets, 2 accepts a wager and 3 acknowledges a win. Changing to an action begins one performance. Keeping the value high lets the arm settle again. Return through 0 to repeat an action. The host can change actions during a greeting.

Call `dispose()` when the meet ends. It detaches the group and releases the actor's rendering resources. There are no handlers to unregister and no external assets to load.

## Editing the models

[Cut](../../src/prototypes/lowbeam/regulars/cut.ts) holds the millimetre landmarks and per-driver measurements. [Pattern](../../src/prototypes/lowbeam/regulars/pattern.ts) stitches the section grids and swept details into indexed triangles. Each model has a neutral T pose, with the back of each open hand up. The visible jacket continues from the yoke into the sleeve. The trouser legs meet at a single saddle through the rise. The fingers start in four curved webs and the thumb grows from an opening in the palm. The eye, mouth and eyebrow surfaces follow the same sampled face as the nose and cheeks.

The [Mako study](mako.md) uses a separate cut, atlas and two ink passes. Tetsu, Kei, Yuri and Rei keep their original materials. For those drivers [Dye](../../src/prototypes/lowbeam/regulars/dye.ts) draws each original print, the facial colour, irises, strands and fabric grain in one local 1,024-pixel square atlas. A second UV set selects roughness and metalness from an eight-texel table. The normal Three standard material receives the scene lights. The only animated atlas coordinates belong to the irises.

[Motion](../../src/prototypes/lowbeam/regulars/motion.ts) solves both legs against fixed ankles, then counter-rotates the chest. In each 53-joint rig the [arm poses](../../src/prototypes/lowbeam/regulars/poses.ts) use a clavicle, elbow support, wrist and fourteen finger joints per hand. [The listening pose](../../src/prototypes/lowbeam/regulars/listen.ts) derives Yuri's wrist from the moving earcup and solves the elbow out away from the sleeve. Breath, eye movements, the hair tips and the loop or bag settle on separate phases.

The upper and lower lids travel different distances and meet along a shallow curve. Both edges of an eyelash use the same weights so that the line keeps its thickness when the eye closes. To keep a head turn continuous, attention eases off when a player circles behind the driver, even when the conversation still has focus.

## Camera and rendering

Use the following heights in metres above the group's origin for framing. They include the driver's posture at clock zero. The top includes hair, hats and helmets. The blink and sway can move the eye line a little.

| Driver | Eye line | Top | Close triangles | Distant triangles |
| --- | ---: | ---: | ---: | ---: |
| Mako | 1.559 | 1.691 | 55,262 | 19,302 |
| Tetsu | 1.664 | 1.816 | 21,080 | 11,180 |
| Kei | 1.526 | 1.666 | 23,776 | 11,684 |
| Yuri | 1.506 | 1.656 | 22,762 | 10,998 |
| Rei | 1.632 | 1.782 | 21,644 | 12,440 |

Mako draws the same mesh twice to ink the outline. The triangle counts above describe one pass. Each other visible driver takes one draw per camera pass. [Distance](../../src/prototypes/lowbeam/regulars/distance.ts) switches between two overlapping index ranges. Both use the same skinning, material, vertex normals and sewn panel boundaries. The pigment maps use another 20 MiB at base resolution, plus mipmaps.

At a vertical field of view of 59 degrees the switch is about 11.3 m from Mako. The distance scales with each driver's size and the camera's projection. Orthographic views and cameras with `userData.fullCar` keep full detail. The renderer restores the close range after each draw so a reflected camera cannot change the next view. The switch can change small folds and glints in the trim.

## Review

The following checks describe the original cast. The [current Mako verification](mako.md) supersedes her results from that pass.

The private Three harness renders the game export in neutral light, clay, wireframe and rooftop lighting. The form checks include front, back, profiles, diagonals, crown, soles, underarms, palms and knuckles. Compare both the neutral T pose and the planted stance when a pattern changes. The larger isolated views make small breaks in the wrist seams and shoulder panels easiest to spot. The lit game views show which colours still separate at a distance.

A 13.6-second pass at 60 Hz with a translated and rotated parent tracked 24 sole points on each driver. The feet held and the joints returned to their starting positions within a micrometre. Separate passes at 24, 30, 60 and 120 Hz switched gestures mid-wave. A six-second camera orbit at a radius of 0.71 m checked the gaze with conversation focus held for the whole turn.

The hand contact check sampled 54 combinations of gestures, times and viewing angles per driver. It excludes the wrist insertion and each hand's own cuff. A second check tested the moving fingers of the greeting hand against the palm and one another. These are sampled checks. The garments have authored overlap and follow the rig. There is no cloth simulation or general collision solver.

The distance check compared matched 117 × 158 pixel crops at eight angles per driver near the switch. The largest mean absolute difference across RGB channels was 0.79 on a 0–255 scale. Two rounds of creating, rendering and disposing the cast returned Three's geometry and texture counts to their initial values. These checks used Chromium with WebGL2 on Direct3D 11.

## Studies

The original turnarounds in the ignored `lowbeam.local/regulars/` folder came first. `study.png` shows Mako from the front, both sides and back, plus the knot and a raised palm. `family02.png` uses the same four views for the other drivers. The source drawings and the private Three harness live alongside those sheets. The game generates the finished meshes directly from the editable patterns.

The study of [hand construction](https://www.proko.com/course-lesson/how-to-draw-expressive-hands) informed the arc through the knuckles and the angle of the thumb. A [standing weight shift](https://posemy.art/figure-drawing-reference/female-contrapposto-standing-pose/5520/) informed the opposing slope of the hips and shoulders.

Clothing references covered [shell jackets](https://www.marieclaire.co.uk/fashion/shell-jackets), [messenger bag straps and buckles](https://manhattanportage.com/products/straphanger-messenger-m-1646) and [racing suit belts and cuffs](https://www.speedwaymotors.com/the-toolbox/choosing-your-next-racing-suit/31017). The [headphone](https://www.farnell.com/datasheets/2713170.pdf#page=8) and [helmet](https://www.araihelmet.eu/img/accessories/partsbook-car-51-17.pdf#page=3) parts diagrams helped place the cushions, pivots and seals. No reference image, branded graphic or third-party model is embedded.
