# Lowbeam field notes

## What to preserve in play

The [NIGHT-RUNNERS Prologue description](https://store.steampowered.com/app/2707900/) identifies the tension between a wager, a personalised car, overheated hardware and the next encounter. Look for those consequences on return to the start. A faster lap needs a reason beyond a clock. Lowbeam uses a fictional harbour, five drivers, one continuous route and a brake, boost and heat model. The car is initially usable, and a drive without a wager earns funds. The player can move from a duel straight to buying a part.

Review the private clips in the [local comparison room](../../three-nights.local/Reference.html) with these questions.

* **Tunnel pass**. Read a box truck's outer corners through the change in exposure. Keep the road ahead of the roof and the rim of the player car against it visible as the tail lights turn red.
* **Bridge approach**. Watch how fast the near rail moves past the lamps. Compare the parallax of the shipyard, towers and sky. A landmark that appears only for a second has less value than a silhouette that builds for a whole bend.
* **Parked car**. Move the camera round an unlit end of the car. Look for a transition from painted panel to glass, tyre, coarse wall and painted parking line. An even stripe of white reflected on all five calls for another material pass.
* **Motion**. Repeat the same run in chase, low chase and cockpit. The eye should settle on the next open lane. Keep a dry view with the grain and motion sliders at zero around as a control. Check the warning signs at speed as well as at a standstill.

The source library includes stills, video-only samples and manifests for internal reference. The browser game draws its own geography, signage, vehicles, instruments, dashboard, lighting and effects. It embeds no source game footage or music.

## Building a place from real parts

[Shutoko's Yokohama Bay Bridge overview and section](https://www.shutoko.co.jp/activities/database/bridge/bay-bridge/) show how cable pairs load the slender superstructure. Crossheads, foundations and the dark service deck help explain its scale at a distance. Lantern Bridge has a 720 m deck with towers at 1,656 m and 2,016 m on the course. Its fans of stays each reach a separate housing on the outer service deck. Roadside lamps remain inboard. The pylon wash turns from silver to cold blue overhead, with beacon lamps against the dark sky.

The [Metropolitan Expressway driving guide](https://www.shutoko.jp/lang/driving/howto/) illustrates route identifiers, direction boards, junction diagrams and local condition messages. Keep them distinct. Here the green boards carry two lines of place text, emergency boxes are lit at eye level, and the message signs use a cut amber matrix. They use a shared runtime atlas. Check the directional chevrons against actual corner curvature. The tunnel entrance combines a permanently readable sign with lane lights on the inside.

## Lighting and evidence

The [Afterlight development report](https://developers.openai.com/blog/building-afterlight-with-astra) is useful because it follows one surface under changing light. Separate the colour, geometry and reflection response, then repeat the same camera movement and look for any feature that slides with the camera. The road and walls in Lowbeam share the same headlight function. Wet patches, stripes, tyre tracks, joints and studs have different transmission of the reflected camera. The actual traffic, pillars and underside of each gantry render into the moving mirror. A second optical lobe extends the lamp reflection through rougher patches. The main car gets moving lights and a radiance probe. The work bay has its own lighting and static bounce.

The [rain rendering chapter](https://advances.realtimerendering.com/s2006/Chapter3-Artist-Directable_Real-Time_Rain_Rendering_in_City_Environments.pdf) and [fxguide's wet materials study](https://www.fxguide.com/fxfeatured/game-environments-partc/) help check where a reflection belongs. Varying the roughness within a puddle and under a passing car is especially important from a low camera. In fog, look for distant reflected highlights that should have died away with the corresponding lamp.

### Controlled comparisons

| Subject | First observation | Change | Repeat |
| --- | --- | --- | --- |
| Bridge, 1,735 m | An anonymous straight between two rows of road lights | Two towers, lower truss, tapered shafts, cable anchor boots, service rail, coloured lights | [Before](../../lowbeam.local/structure0/deck.jpg) · [After](../../lowbeam.local/structure1/deck.jpg) |
| Tunnel, 2,841 m | The dark backing cut through the route name and speed limit | Eye-space projection, near-plane precision, sign mounting offset | [Before](../../lowbeam.local/sign1/gate.jpg) · [After](../../lowbeam.local/sign2/gate.jpg) |
| Menu, phone | The camera could orbit outside the parapet | Keep the orbit inside the narrowest permitted radius, even at the end of the idle sway | [Before](../../lowbeam.local/cars/road03/collision.png) · [After](../../lowbeam.local/cars/road04/collision.png) |
| Full lap | Relative speed carried the player through a slower lane | Resolve contact in route coordinates and preserve side clearance while merging | [100 deterministic races](../../lowbeam.local/soak-02.json) |

The simulation uses a 120 Hz fixed tick. To rerun the collision comparison from the project root use `node tools/three-nights/lowbeam/soak.mjs 100 lowbeam.local/soak-new.json`. Run the hardware browser test with `node tools/three-nights/lowbeam/road-test.mjs keyboard-new button --movie --cameras`. During parallel work on the shared Windows computer prefix significant commands with the local CPU quota runner. Timing of this test includes image capture, recording and any resource quota. Inspect the stored trace before interpreting a delay as rendering cost.

## Pools of light

The [Tokyo Harbor Tunnel lighting installation](https://www.eye.co.jp/projects/examples/detail/id/t32/cid/3/sid/0/) gives a useful scale for the lamp fittings and the panels beside the road. The first tunnel pass filled the wall too evenly. It also left the rear deck a similar brightness for most of a lamp cycle. Narrows now has paired fixtures with narrow housings. Light runs down the segmented ceramic wall to the gutter, leaving a much darker bay between lamps. The Cutting carries a warm row of fixtures over a curved concrete roof.

The [old wall](../../lowbeam.local/dusk0/tiled.jpg) and [current wall](../../lowbeam.local/dusk1/tiled.jpg) use the same camera. Median luma in a 280 by 190 region of the wall went from 86 to 40 on an eight-bit scale. In twelve one-metre steps the light on a fixed crop of the boot lid now ranges from 59 to 109, formerly 92 to 124. These are measurements of the graded render. They show the variation in contrast between fixtures. See [measurement code](../../tools/three-nights/lowbeam/light-metrics.py).

## Another engine in the lane

The [Designing Sound discussion of RPM and engine load](https://designingsound.org/2014/08/11/vehicle-engine-design-project-cars-forza-motorsport-5-and-rev/) informs the separation of engine speed from the sound of an open throttle. The other driver shifts, backs out behind traffic and has a limited overboost supply. Both movement and throttle are audible in the stereo image. The second crank follows its own rev counter with [playback rate](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode/playbackRate) adjusted for relative motion. Its position comes from the two actual cars on the circuit. An early reflection returns from the opposite side of a covered lane. The two inductive voices leave room for the radio.

Listen to the [other car on the right](../../lowbeam.local/pursuit01/grid.wav), the [left pass](../../lowbeam.local/pursuit01/left.wav), [reflections](../../lowbeam.local/pursuit01/underpass.wav) and [filtered inside view](../../lowbeam.local/pursuit01/cabin.wav). The [integrated keyboard race](../../lowbeam.local/pursuit-live/radio.webm) includes both engines, contact sounds, the pass effects and the original station music. The recording is separate from the silent footage used for visual reference.

## Freezing the drive

The [GPU Gems depth of field chapter](https://cgvr.cs.uni-bremen.de/teaching/cg_literatur/Practical%20Post-Process%20Depth%20of%20Field.pdf) and [Bart Wronski's notes on bokeh](https://bartwronski.com/2014/04/07/bokeh-depth-of-field-going-insane-part-1/) describe a central problem of lens effects. A distant light should disappear behind a sharply focused wheel. An out-of-focus object near the lens can spread *over* the sharp outline behind it.

In photo mode the renderer saves linear HDR colour with a depth attachment. The signed radius comes from the sensor width, focal length, stop, depth and distance to the focal plane. Negative radii mark foreground material. The half-resolution gather tests a 52-sample disk and tracks near and far coverage separately. A full-resolution blend restores sharp edges near the focus plane. Bloom, film response and grain follow. A tap reads one packed depth value from a one-pixel target. These targets are released on leaving the camera. The camera conceals any traffic body directly between a chosen subject and the lens without touching the simulation. Occluded background detail cannot be recovered by this screen-space approach.

The [same wheel in focus](../../lowbeam.local/photo2/wheel.png) and [with focus set beyond it](../../lowbeam.local/photo2/far.png) come from one pause. The [workshop](../../lowbeam.local/photo2/bay.png), [road](../../lowbeam.local/photo2/tail.png) and [portrait](../../lowbeam.local/photo2/mobile.png) are real exports, with no interface or external retouching. A tap near the wheel centre read 3.008 m. Four camera round trips returned to 119 tracked geometries and 33 textures in this scene. The [test](../../tools/three-nights/lowbeam/photo-test.mjs) also checks the saved time, pause, playback position, file dimensions and six small layouts.

## Two kinds of wet road

Two questions from [Building Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra) informed this pass. Where is a bright shape coming from, and what changes on the road when we turn it off? In [Mill Village before](../../lowbeam.local/ridge/gloss1/brake-before.jpg) the grey road carries ambient sky light, even though a drink machine faces the shoulder. In [the second frame](../../lowbeam.local/ridge/gloss1/brake.jpg) the machine and the yellow curve sign have distinct reflections. Remaining beneath both are two worn tyre paths and a narrow strip of rain in the gutter.

[Wet surface observations by Sébastien Lagarde](https://seblagarde.wordpress.com/2013/03/19/water-drop-3a-physically-based-wet-surfaces/) informed the choice to darken diffuse asphalt while varying water coverage within a single metre. The city can afford a second view reflected across one nearly horizontal plane. The pass climbs 297 metres and changes slope repeatedly. It uses a separate [wet surface shader](../../src/prototypes/lowbeam/ridge/glaze.ts) inspired by [McGuire and Mara’s screen-space tracing](https://jcgt.org/published/0003/04/04/). It follows a projected ray from each wet fragment of the visible road. Reciprocal depth is linear along that segment. Closely spaced first samples preserve thin posts by the shoulder. Five refinements bring back the break between the top and bottom chord on Kite Bridge. A depth check, edge fade and roughness filter limit long false streaks when something disappears behind the car. The fallback is the original sky lobe. Except for the sky, a surface outside the picture cannot appear in this pass.

## Reading Nami Pass

Compare [the Ashinoko ridgeline](https://hakone-japan.com/discover/national-park/area-information/ashinoko-skyline/) with the [Izu road sequence](https://drive-2020.com/Chubu/Shizuoka/No416.html). A mountain view needs a nearby object to show how rapidly the road falls away. The climb uses a low perforated coastal parapet and a narrow cable rail near the top. Inside the forest the lighter, folded steel face catches the approaching headlights. [Japan’s road sign chart](https://www.mlit.go.jp/road/sign/sign/douro/ichiran.pdf) and the [road-marking guide](https://www.cgr.mlit.go.jp/kurayoshi/road/koutuujiko/08page_top.htm) helped separate a warning ahead of a turn from the stripes showing its actual path. The arrow, bend number and timing equipment are original game graphics.

[The Shimanto crossing photographs](https://www.tosa-days.net/entry/2016/03/01/014722) show how much thinner the overhead bracing looks than the outer trusses. The game uses two upper trusses, each eight panels long, and one open span with its girder below the deck. See [the entrance](../../lowbeam.local/ridge/gloss1/gate.jpg), [the first opening](../../lowbeam.local/ridge/bridge1/look.jpg) and the [change in morning light](../../lowbeam.local/ridge/gloss1/woods.jpg). The track, valley and bridge are invented. The [photographic notes](../../tools/three-nights/library/ridge-studies/README.md) identify the field sources and the exposure checks.

## Motion through the city

The earliest camera stretched the picture away from its centre. It dragged a taxi sideways even when its driver held our speed. [GPU Gems on depth reconstruction](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-27-motion-blur-post-processing-effect) and [McGuire and colleagues on reconstruction filters](https://casual-effects.com/research/McGuire2012Blur/McGuire12Blur.pdf) informed a new [local-frame shutter](../../src/prototypes/lowbeam/shutter.ts). The exposure projects each scene point twice, separated by a small fraction of a second. It accounts for our own car, eight nearby bodies and the cabin independently. A foreground sample can spread onto a background pixel if its velocity crosses the pixel during the exposure. This keeps the rear quarter legible against a bright tunnel.

Watch the [matched study](../../lowbeam.local/shutter/motion-01/speed.mp4). The first method is on the left. At equal speed look for a crisp licence plate on the right against moving light. At the truck pass, look at the changing direction of the body relative to the wall. Refresh rate and the previous displayed frame do not control exposure, so a jump on the replay timeline does not smear unrelated shots.
