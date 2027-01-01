# North Quay from the water’s edge

Stand just outside Bay 06 and look south. The pale concrete towers and lit
crossheads pick up Lantern Bridge from the drive. Traffic climbs behind the
old gantries. A van shuttles between two covered sheds on the far quay.
Turning east puts the oil tanks and linked office towers under the moon.
Looking west follows the bridge into the steam above the mill.

The original freighter keeps its berth and silhouette. The tyres hang from
the rail, the scanner turns above the wheelhouse and two pairs of lines
connect the deck to fixed mooring posts. The original hull, the new
fittings and the shipboard lights follow the same heave. The lines move
most at the ship and stay fixed at the bollards.

Back at the depot, clerestory lights, a roof ladder and a radio mast carry
the warehouse above the original inspection cutaway. The smaller vent on
the office return leaves the blue drum and both pallets clear. The original
quay lights, chain, roller door, car and service lane remain in place.

## Integration

[The exterior](../../src/prototypes/lowbeam/workshop/exterior/index.ts)
belongs to the [workshop](workshop.md). Mount it with the existing ink and
substrate maps after decoding the room. It starts hidden so the game can
compile all six materials with the rest of the workshop before the player
turns toward the door.

```ts
const exterior = createExterior(scene, { ink, substrate })
// Once per room update, before drawing the floor reflection
exterior.update(dt, camera, walking)
// When the workshop is released
exterior.dispose()
```

Pass seconds on every update, including inspection views. The clock wraps
at 4096 seconds in step with the workshop. Only walking and the Eye photo
camera show the extension. The same flag in the workshop vertex pass hides
the original finite water and painted backdrop and moves the hull. The
ordinary orbit keeps its original view.

All exterior geometry stays out of the lightmap packer and the walking
collision grid. The only shared resources are the two room textures. The
extension owns its six geometries, six materials, a 128 × 128 two-channel
weather field and a 256 × 256 office-window tile. Releasing the workshop
also releases these resources. There is no network fetch or additional
render target.

## Reflection and visibility

The shutter is at Z = 10 m between X = 2.56 and 8.42 m. From inside,
test a padded box about that opening against the camera frustum. Its
vertical bounds are symmetric about the slab so the floor reflection can
see the same scene through a shifted lens. A ray test at the opening also
prevents reflected city light from leaking below the walls while the floor
is hidden. Each pass uses the active camera and viewport.

The floor still uses the workshop’s real planar reflection. The water uses
a cheaper approximation. Each selected lamp projects a streak onto the
sea at Y = −1.17 m. The wave field distorts these streaks, the broadside
reflection and the raindrop rings close to the coping. The water does not
reflect arbitrary extra meshes.

The structural mesh discards closed faces that point away from the entire
eye volume. The bounds include the ramp, the quay and the eye reflected
below grade. Recheck them in [fabric.ts](../../src/prototypes/lowbeam/workshop/exterior/fabric.ts)
if the walk area or Eye camera range expands. The [port layout](../../src/prototypes/lowbeam/workshop/exterior/layout.ts)
also shares the hull origin and angle with the original berth.

## Rendering cost

With the harbour in view, each camera draws one structural mesh, one
water plane, one sky and three sets of instanced quads for lights, water
streaks and weather. Together they submit 24,202 triangles. The main and
reflected views together add twelve calls. A hidden group adds zero.
Vertex and index data take 1,396,016 bytes. The two generated textures
take about 384 KiB including mip levels.

The table gives median GPU time in milliseconds over seven alternating
pairs at a fixed clock. Both columns include the workshop, the car, the
floor mirror and the film pass. The baseline restores the original harbour
surfaces and disables the extension. These are warm render timings on an
RTX 4090 in muted headless Chromium with ANGLE D3D11. Portrait uses the
desktop GPU at phone dimensions. Opening cost and physical mobile
performance are outside this measurement.

| View | Buffer | Quality | Original | Extended |
| --- | --- | --- | --- | --- |
| Freighter | 1280 × 720 | 1 | 1.152 | 1.492 |
| Back towards the garage | 1280 × 720 | 1 | 1.716 | 2.057 |
| Freighter | 390 × 844 | 0 | 0.744 | 0.979 |
| From the shutter | 390 × 844 | 0 | 1.057 | 1.356 |

## Local checks

The ignored `lowbeam.local/exterior/` harness uses the existing Vite
session at `http://127.0.0.1:5273/`. Run one command at a time from the
repository root. The paired captures match the clock, camera, lens and
car. They also render a third frame with the shutter cull bypassed to
check for a missing reflection. The original frame comes first in each
pair, above the extended view in landscape or to its left in portrait.

For a useful view of the bridge, stand at (5.12, 1.61, 14.107) m with
yaw 2.95 and pitch 0.042 radians. For a low view across the bow, move
to (1.172, 0.78, 18.84) m with yaw 2.54 and pitch 0.016. The motion
captures use a fixed time step and check that a paused frame repeats
exactly. The full-world smoke test also uses the local harbour harness
to exercise Eye photos, a return to the drive and all three car bodies.

```powershell
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/clearance.mjs
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/cull.mjs ship,edge,west,quay,roof,jamb,office,towers,bow,room
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/life.mjs
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/game.mjs studio 1024x576 1
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/pairs.mjs matched ship,quay,cargo,shore,highway,room,bow,west 1280x720 1
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/pairs.mjs mobile ship,bow,quay,west,highway,room,roof,enter 390x844 0
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/pairs.mjs gate enter,front,ramp,crew,far,back,beam,office 960x540 1
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/cost.mjs desktop ship,highway 1280x720 1
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/cost.mjs portrait ship,quay 390x844 0
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/motion.mjs walk quay 72 18
./three-nights.local/limit.exe 3 node lowbeam.local/exterior/motion.mjs fixed ship 54 18
```
