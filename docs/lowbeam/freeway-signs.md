# Port expressway signs

At the first split the player should be able to tell someone which lane goes to Foundry before the chevrons start on the deck. The route code and the bend of the arrow have to survive a glance in rain. The reverse side has to work as a real object when the player turns round in photo mode.

## Fit study

The [Metropolitan Expressway driving guide](https://www.shutoko.jp/lang/driving/howto/) shows the relationship of arrows, route marks and bilingual place names. The [Tokyo Harbor Tunnel installation](https://www.eye.co.jp/projects/examples/detail/id/t32/cid/3/sid/0/) shows the gap behind the notice housing and the short hangers above it. Lowbeam's old North Quay chase camera gives the distance and exposure comparison. All artwork, symbols and construction for this network are drawn in the engine. The earlier port's mesh writer samples the closed harbour lap at every vertex. Here the steelwork needs to stay straight across a curved, pitched link.

```
Plan from above                      Driver looking in
               /   \                            +-------+
              /     \                       ____| 100 m |____
             |       |                +-----------+ +-----------+
             |       |                | ↖ W2 鋳物町| |硝子街 E3 ↗ |
             |       |                |   Foundry | |Glass Mile |
   mast     ==========     mast       +-----------+ +-----------+
            ▬  ▬   ▬  ▬                ▬    ▬        ▬    ▬
             |   :   |               ║╱                       ╲║
          A  |   :   |               ║           __            ║
             |   ↑   |               ║_______  _/  \_  ________║
             |   ↑   |                −5.42               +5.42

Section at A, traffic right         Back towards the camera
           tab                       +--------+ +--------+
         ┌─┐  hanger                  |-|--|---|-|---|--|-|
     face│ │══ chord                 ╞═╪══╪═══╪═╪═══╪══╪═╡
         │ │    ╲                    ║╲│ /│╲ /  V  ╲│\ │╱║
         │ │══ chord                 ╞═╪══╪═════════╪══╪═╡
         └─┘ ║                        └────────┘ └────────┘
   lamp ▰════╝                       ║                   ║
   5.6 m minimum headroom            ║                   ║
       deck → ║                      ║                   ║
  rail ─┐    ║   return plate         ╩                   ╩
     ───┴─┐ ═╩                         wall saddle
          ├──┘
```

The bearings sit 620 mm outside each edge of the pavement. A steel saddle returns to the outer face of the concrete cornice behind the folded rail. Twin chords and a diagonal web take the frames. The face lamps cantilever off the hangers. The small boards use the same saddle with a single socket and a strapped backplate. From the side, a board, a rack, a head and a lit lens should be distinct. Look along the bracket and under the shoe before repeating it. Inspect the left and right verge, both arrows and the shortest common deck. The 1.8 m wide car is the scale check.

## What to read on the road

[The survey](../../src/prototypes/lowbeam/freeway/signs/plan.ts) follows the same ordered successors as the navigation map. On Quay Line, the left arrow leads to Foundry W2 and the right arrow leads to Glass Mile E3. Both gantries name the same destinations. A pale 500 m tab gives time to move over. A yellow 100 m tab is the last confirmation. At 216 km/h those two reminders are roughly 6.7 seconds apart. Where the approach has room, a small fork diagram with both route codes appears a kilometre out, or two kilometres out if a span occupies that position.

* Green carries destination and route information. The outer arrows bend away from the centre line. The seven coloured caps match the [map shields](../../src/prototypes/lowbeam/freeway/map/lettering.ts). Letter, number and direction also work without colour. The same shield appears on a small nameplate after joining a road, where space allows.
* A yellow 300 m pictogram shows which side the other stream enters from. Vermilion chevrons follow the outside of a substantial bend. Their white points face into the turn. The planner samples signed curvature every 12 m and prefers short runs at roughly 28 m spacing. When a merge sign occupies the entry, a chevron on the gentler lead-in gives earlier warning where space allows.
* Blue service plates pair a short name with a cup, garage, gathering or viewpoint symbol. They refer to a point ahead on that route. Bay 06 lies only 62 m into Quay Line, so each incoming arm gets its own notice before the merge.
* A white pump and rising left arrow on blue announce a Night Owl stop 300–450 m ahead. The number is measured along the main road to the station centre. The taper starts sooner. The planner first tries 400 m and 350 m, then searches within the rest of that interval and rounds the label to the nearest 10 m.
* A kilometre plate counts whole kilometres from the start of the current link. The network has loops and several links share a route code. Neither this value nor the countdown to a fork measures the journey remaining to a selected map destination.

The [canvas artwork](../../src/prototypes/lowbeam/freeway/signs/plates.ts) uses original bilingual place names, arrows and silhouettes. A small glyph test selects port silhouettes in place of the Japanese names when the browser supplies the same missing glyph for both test characters. The English name and route code remain in place. No downloaded font or image is needed.

## Installation

[Each assembly](../../src/prototypes/lowbeam/freeway/signs/steel.ts) uses the local right, up and reverse tangent at its bearing. The crossbeam stays straight and follows the road grade. The two main cassettes each measure 5.044 × 2.514 m. Four lit fixtures sit below them. Lower edges start at 3.04 m above the deck. Wider plates reach farther across the fence, so they sit higher. The inside of a bend adds up to 48 cm because the sightline from the near lane crosses the rail sooner. Boards turn slightly towards the approach. The truss, folded back, socket, braces and fasteners are physical surfaces. Only the forward face of each cassette receives its image.

Stations stay on full-width pavement, at least 78 m from a link boundary. Placement skips tunnel mouths, bridge approaches, lamp rows and a 22 m radius along the road at sprint and toll markers. Gantries need 6 m from the nearest lamp station and small plates need 3 m. A separate sightline check leaves extra room after a pole on the same verge. For each fuel stop in the [navigation list](../../src/prototypes/lowbeam/freeway/navigation.ts), the planner reserves 185 m in either direction for the forecourt and tapers. This excludes left posts and overhead frames. The right verge remains usable. Countdowns can differ from surveyed distance by up to 7 m, service labels by 5 m and kilometre marks by 3 m. Optional plates yield to fork, merge and bend warnings.

## Runtime

Await `prepareSigns()` with the other freeway preparations. It schedules the survey, atlas and per-site geometry in small batches. [`createSigns(scene, grain)`](../../src/prototypes/lowbeam/freeway/signs/index.ts) takes ownership of the prepared data. Concurrent preparations share a single pending task. Direct creation without a waiting batch also works, with the cost of a synchronous rebuild.

`update(view, camera)` reads the camera position in world space. It selects every direction in 25 nearby 384 m cells, including higher and lower roads. Looking back, drawing mirrors and rotating the photo camera use the same selection. Every 8 m of camera travel or change in quality repacks two instanced buffers. Metal takes its fixed key colour and direction from the local lamp plan. The moving headlight beam, wet highlights, reflective print and night haze follow the view each frame. A pair of light pools on each panel models the four face lights without adding scene lights.

| Quality | Selection radius | Brackets and trim | Mean triangles | Peak triangles |
| --- | ---: | ---: | ---: | ---: |
| Fast | 500 m | 93 m | 726 | 4,468 |
| High | 624 m | 148 m | 1,060 | 5,260 |
| Ultra | 748 m | 220 m | 1,466 | 7,016 |

The triangle counts cover the sign layer at 9,759 camera positions per quality, 15 m apart. At most two draws per view use a single 2048 × 1775 atlas and two 33,600-byte instance buffers. The packed site data uses about 452 KiB. An RGBA8 texture of this size uses roughly 18.5 MiB with mipmaps, separate from the backing canvas. In the isolated Fast sweep all 3,184 checks for signs within 340 m succeeded, including 1,671 behind the viewer. Turning in place needed no buffer upload.

These are measurements from muted headless Chromium with Direct3D 11 on a GeForce RTX 4090. In the final isolated run the pose and selection loop averaged about 1–2 μs per sample. The first preparation took 632 ms of wall time and a repeat took 28 ms. Scene creation after preparation took 1.2 ms and 0.3 ms respectively. The shared CPU limit made preparation timings highly variable. These numbers exclude the rest of the game and do not predict frame rate.

`dispose()` removes the group, clears its spatial index, releases both geometries, the shared sign material and its texture, and shrinks the backing canvas. The caller retains the pavement grain. After three mounts and disposals the isolated scene had no objects, textures or geometries left. If the world closes during loading, one prepared batch can remain available for the next visit. It has no GPU allocation.

## Checks and limits on the original carriageway

The 54-link survey stretches 145.97 km. Its 402 sites contain 36 gantries at 18 splits, 12 advance diagrams, 36 merge warnings, 49 route confirmations, 55 kilometre posts, 189 chevrons and 25 service notices. The 13 fuel stops each have one board. The other 11 destinations have 12 notices including both approaches to Bay 06. The fuel layout leaves every gantry, advance diagram, merge warning and chevron at its previous station.

For another service stop, use `sites(link)` from the sign planner in an offline survey. A negative `side` means left, zero means a gantry and a positive value means right. Look for a clear 185 m on each side of the proposed station centre and room for a board 300–450 m upstream. Keep the service data independent of the planner, which reads the same data through navigation.

| Measured minimum | Distance |
| --- | ---: |
| Clearance above pavement | 5.794 m |
| Hardware below 5.6 m, outside lane edge | 0.135 m |
| Overlap at the concrete bearing | 0.037 m |
| Longitudinal gap to lamp station | 2.527 m |
| Longitudinal gap to sprint or toll marker | 24.527 m |
| Longitudinal gap from left post or gantry to fuel stop | 209.636 m |

The clearance test projects all 7,230 packed member bounds back into their road frames, checks the overlap at each wall saddle and follows connected parts from the bearing to the plates. It also samples unrelated decks every 4 m. This catches missing brackets and obvious crossing conflicts. It is a geometry check for this survey. Moving a junction, tunnel, screen, lamp row or activity should trigger a fresh check.

An independent 4 m sweep found 29 arcs turning at least 15 degrees with radius below 435 m. Each had at least two chevrons pointing into the turn. The first marker fell a median 2 m into the tight part of the bend and at most 43 m in. The fence test traced the lower print past the surface layer’s screen segments from a 1.04 m eye in either lane and a 2.19 m chase eye in the near lane. At 10, 18, 24 and 32 m all 1,428 checked views cleared the cap. A separate pole test at 18, 24 and 32 m cleared all 3,294 checked approaches. At longer distances a pole or fence can still cross a small part of a plate on a curve.

The first fitting used a single gantry. Front, underside, rear, oblique and saddle views showed an uplight hiding the tail of the “y” in Foundry. Lowering the lamp and lifting the text kept the border visible. In the driving view, a pole crossed the first chevron on Foundry. That view led to the extra spacing after a pole. A low look up at the Overlook 07 notice then showed the top rail crossing its distance, so the height now accounts for the width of the plate.

At 40 m before each gantry, both names and the distance tab fit inside the camera in all 432 combinations of gantry, lane, view and aspect. The check used 63 m/s, chase, hood and cockpit projections at 1280 × 720 and 480 × 854. A 0.60 m patch of lettering projected to 8.4–9.0 pixels and 6.8–6.9 pixels respectively. This measures geometry. Traffic, windscreen trim, focus, rain and human reading speed still matter. The narrow view is a desktop simulation.

For a drive check, start in the left lane of Quay Line. Pass the white tab, move to the right lane before the yellow tab, then follow Glass Mile. Repeat in the left lane to follow Foundry and watch the first outside chevrons. Look back under a gantry in photo mode. The lamps should have visible arms and the back should show straps and steel. Check both approaches to the Quay Line merge for opposite yellow diagrams and the same blue Bay 06 notice. On South Pier, check the pump and rising left arrow before South Gate.

## Gantry floodlights

The Quay Line lamp seen from 117 m showed the same white surface on its top, front and ends. This made its metal case hard to locate. Keep the gantry study above and the two existing pools on each sign as the guide. At 40 m out the name, arrow and tab should take priority. In a side view of the installed fixture show where the lens ends, how it can be aimed and how the weight reaches the upright.

~~~
Quay Line approach along +s                 Side view along the chord
       5.044 m sign                    +z towards approaching driver →
┌─────────────────────────────┐               ┌──┐
│        Glass Mile           │    chord  ═╦══╡  │ face
└─────────────────────────────┘            ║  └──┘  bottom at 6.138 m
   ▰▰▰▰                ▰▰▰▰                ║╲      ╱↖         ↖
   └─┬┘                └─┬┘                ╚═╲═══╧════╦════╛  lens
   ±1.48 from panel centre                        ▀╤══╩══╤▀   swivel
                                             road ──────────────

A from above, looking down                     B below the lamp
       arm to vertical strap                        brace
              ║                                       ║
 ┌──────┬─────╨┬──────┬──────┐                ═══════╦╩╦═══════
○│••••••│••••••│••••••│••••••│○  pin         ───────╢ ╟─────── fins
 │••••••│••••••│••••••│••••••│               ───────╢ ╟───────
 └──────┴──────┴──────┴──────┘                ═══════╩═╩═══════
             cut-off lip
~~~

Each head is about 1.17 m wide. The long axis stays parallel to the lower chord. Tilt the optical tray slightly back towards the cassette and leave the sealed end cheeks opaque. Follow a rear clamp around the horizontal tube, then check that the strut reaches the arm. Compare the first installation from above, directly below and beyond the signs. Keep the two poles 620 mm outside the lane and the head above the existing minimum clearance.

The Quay Line test used a single fitted assembly. Its four lamp heads now have pressed end cheeks, swivel pins, cooling fins, clips, a braced arm and a slightly tilted tray. A dark seal separates four banks of paired prisms. The top aperture carries the brightest light. The side glass receives a lower level and the base stays opaque. The original artwork, arrow layout and two light pools on each panel stay in place. The folded backing, centre stiffener, truss clamps and collars are visible from the other side.

The original 402-site layout passed the fit check again after installation. The test counted 12,486 members and retained the 5.794 m minimum over the deck. The 432 projection combinations and 3,184 rear and nearby sign checks passed. The 9,759-pose sweep per quality measured 849, 1,278 and 1,829 average triangles on Fast, High and Ultra. Peak submissions were 7,004, 7,796 and 12,088 respectively. The two draws and artwork atlas stayed the same. Both buffers grew to 63,808 bytes. Three isolated mount and disposal cycles left no textures, geometries or scene objects behind.

The 1,440 × 810 image checks included a view directly over the paired prisms, the asset library's SG-10 macro, a view up at the fins, the rear, and approaches at 28, 40 and 100 m. A drive at speed on a phone is still needed to judge the short reading window.

## Reading a fork from both directions

The signs now follow `allLinks` and `allPlaces`. Read each link's own ordered exits to keep arrows and names aligned with traffic. A kilometre plate counts from the start of that directed link. The two directions can share a plate texture when the code, destination and symbol agree. The backing, lamps and steel still follow their own road frames.

~~~text
Q1 looking up the left shoulder at Bay 06

       left exit    right exit
       ┌────────┐  ┌────────┐
       │   ↖    │  │   ↗    │──┐
       └────────┘  └────────┘╱ │
                    ╲──────────┤
                               │
  apron    ↑            ↑      │     ↓           ↓
═══════════════════════════════╧   ═══════════════════
                                gap
~~~

A garage or pull-off can occupy the space under the outboard support. Five fork assemblies carry their load through the median column with a steel socket, a knee and a braced end panel. Their left end stops at the lower truss chord. For advance notices use the outer shoulder when the approach is clear. The compact 1.48 × 1.16 m version fits the 1.8 m median without overhanging an oncoming vehicle.

The paired layout initially contained 801 sites with 23,998 components. The lowest gantry hardware measured 5.794 m above the running surface. The setback for lower fittings was at least 135 mm to the nearest millimetre. A 4.30 m test volume swept both roads under each assembly at 16,020 positions. There were no intersections with the volume or with the neighbouring median poles and signs. At 40 m the installed fork boards and distance tabs fit all 816 approach combinations across both lanes, three camera heights and two orientations of the display. The shortest continuous window with 6 px text above the test threshold was 26 m at 480 × 854. This projection check does not measure a driver's reading speed.

The isolated 19,521-pose check per quality kept the assembly layer to two draws. The paired set used a 2048 × 3022 artwork sheet and two 117,568-byte instance buffers. Three load and disposal cycles released the geometry, textures and artwork canvases.
