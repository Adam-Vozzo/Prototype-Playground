# High Water 88.7

Nao broadcasts from the back of a retired night transfer van. The pass behind the windscreen and the pleated curtains belong to its airport years. The badges still advertise Shiohama Tape Service. Under the raised hatch, a clipped microphone and two labelled cassettes, *Last Ferry* and *Open Channel*, sit beside the live meters. The van has a right-hand driving position and a single sliding door on its left.

The side graphic started as three brush lines broken where the water catches the last light. The same cut runs through the setting sun on the glass, grille, hubs and speaker caps. Bone lettering, a warm rack and short turquoise light strips give the booth a readable silhouette in the cool reflections. The body, lettering, marks, lens patterns and fitted audio are original. The project generates all geometry and artwork locally.

## Placement

Use metres with +Y up, front along −Z and the open booth facing +Z. Local zero is the ground point midway between axles. The figures below exclude any surface lift applied by the venue.

| Item | Local measurement |
| --- | --- |
| Body | 4.601 m long including plate hardware, 1.852 m across the widest trim, roof crown at 1.942 m |
| Axles | Z ±1.280 m, wheel centres at X ±0.773 m and Y 0.315 m |
| Suggested solid footprint | X ±0.94 m, Z ±2.31 m |
| Mirrors | Reach X ±1.099 m from Z −1.920 to −1.761 m at Y 1.121 to 1.400 m |
| Open hatch | Ends at Z +3.529 m with highest point at Y 2.363 m |
| Headroom | At least 1.978 m inside X ±0.635 m from Z +2.55 m to the trailing edge. Allow room for the stays near X ±0.70 m. |
| Contact and spill plane | X ±1.55 m, Z −2.90 to +4.30 m, Y 0.005 m. Colour and opacity fall away before the boundary. |
| Rear three-quarter view | Eye (3.45, 1.48, 6.30), target (0, 1.125, 0.92), vertical FOV 37° at 16∶9 |
| Listener | Eye (0.10, 1.608, 4.45), target (0, 1.169, 2.10), vertical FOV 54° |

## Scene contract

Import `prepareVan` and `createVan` from `src/prototypes/lowbeam/sound-van/index.ts`. Preparation resolves immediately. Add the returned `root` to the venue and call `update(dt, clock, bass, mid, air, power)` once per frame with seconds and four linear controls in [0, 1]. Call `dispose()` when the venue releases the model. It detaches the group and frees its geometries, materials and textures.

The van takes the host's analysis as input. Bass drives the cone excursion and copper light pipes. Both morph targets deform the surrounds and their normals while the outer lips, guard bars and bezels stay put. The apparent carrier is slowed to make the stroke visible in a 24–60 Hz render. Travel is bounded at +17 and −14 mm. The two 25-segment programme meters mix the three bands differently and retain decaying peaks. The hatch lights and desk follow the mid and upper bands. Power fades the booth and centres the cones at zero. Parking lamps stay lit.

The body uses the same loft and water-bead helpers as the cars. The orange transfer is sampled in panel space under the clearcoat. The perforated grilles and lamps share an atlas with the instruments and plate. Light reflected onto the vehicle comes from a local shader calculation. A premultiplied ground draw combines tyre contact, underbody shade and spill. The venue owns the actual wet reflection and all scene lights. The front cabin is dressed for exterior views.

## Detail and measurement

Each camera chooses the index range at render time. The perspective cut is 6.4 times the vertical projection scale, measured in metres from (0, 1, 0). At 59° vertical FOV it falls at 11.312 m. Set `camera.userData.fullCar = true` on the camera being inspected to force close detail. Orthographic views keep full detail. No additional update argument is needed.

Each finish has a single mesh. Four meshes partition their indices into close, common and distant runs. Distant surfaces can skip alternate samples where all vertices in the row fit a chord within 1 mm per axis on paint and 6 mm on hardware and graphics. The glass, diaphragms and ground patch retain their full shape. The renderer restores each complete close range after the pass.

| Check | Result |
| --- | --- |
| Submitted per view | 7 draws and 80,052 triangles close, 7 draws and 48,006 distant |
| Storage | 104,378 triangles across both ranges. Vertex, index and morph attributes total 3,311,040 bytes. |
| Wet apron | 14 additional draws across the two views when the complete vehicle is visible in both |
| Switch | Eight matched 360 × 210 crops at 59°. The largest mean absolute RGB difference was 0.263 on a 0–255 scale. The strongest individual differences appeared in highlights. |
| Motion | Fixed rim, moving surround and both stroke directions at 24, 30, 60 and 120 Hz. Zero power or zero bass centred the drivers. |
| Lifetime | Disposing the rendered van released seven geometries and four GPU textures, including the morph texture. Repeating creation and disposal returned to the same counts. |

The private harness used 1280 × 720 headless Chromium, D3D11 on an RTX 4090, the overlook probe, HDR film and live apron reflection. It checked all close faces and orientations against the original lofts, both sides of the walking-camera switch, the two rows of meter elements and a negative control with the meters hidden. WebGL reported no errors.

Seven interleaved batches of eight frames gave median paired costs of 0.425 ms close and 0.188 ms distant with the reflection, comparing the van shown and hidden. These are isolated timings with other vehicles, the crowd and structures omitted. One hidden-van batch took 36.75 ms per frame. Start-up wall time varied under the shared workstation guard.

Two production-mode IIFE builds compared the full game against an in-memory replacement that returned an empty group with the same API. The module added 51,847 minified bytes, 21,413 bytes with gzip and 21,470 bytes with Brotli quality 4. No models, textures or reference files need to be copied alongside the offline build.

## Studies

The framing came from [Ken Saito’s account of a night at Daikoku](https://www.jalopnik.com/you-arent-prepared-for-what-youll-see-at-japans-crazies-1793991567/) and [the Daikoku Hunters photo guide](https://www.daikokuhunter.com/pages/daikoku-pa-guide). The open lid reflects light onto the player and frames the equipment when walking up. The [JAP Spirit sound van](https://japspirit.com/toyota-hiace-h100-vanning-style-sotomuki-sound-car-blue-lighting-white-color/) helped establish the jamb taper, gasket and gas stays. [Curbside Classic’s cab-over photographs](https://www.curbsideclassic.com/blog/cc-cohort/cohort-sighting-toyota-town-ace-go-west-old-van/) informed the seat position above the axle and the relationship between door track, rain visor and glass.

[Mycar-life’s fitted cabinet](https://www.mycar-life.com/article/2019/09/29/20697.html) and [compact installation](https://s.mycar-life.com/article/2017/08/13/16295.html) informed the recessed electronics and bowed guards. [Auto Messe Web’s installation photos](https://www.automesseweb.jp/2016/08/29/9853) showed how much space to leave between a cone, its rim and the guard. A warm lower pair with a cooler upper rack kept the speaker shapes readable in the night lighting study.

The ignored private folder `lowbeam.local/sound-van/` contains the original drawings `layout.svg`, `study.svg` and `details.svg`, selected reference stills and source manifests under `references/`, and the isolated scene harness. Reference photos stay outside the game.

