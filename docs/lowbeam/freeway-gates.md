# Port readers and flying kilometres

The driver should be able to recognise the installation before reading it. Two independently lit apertures mean both lanes are open. A single illuminated starter board and a bank of lenses mean a flying kilometre starts here. Keep the road, the car and the gap ahead legible in rain. No barrier, booth, stop line, fee, countdown or finish gate.

## Fit study

The [Tainai free-flow antennas](https://www.driveplaza.com/search/soukou_seigen/change_guidance_method.html) separate the overhead readers from the lane markings. The [service rail on the toll bridge](https://www.kapsch.net/en/tolling/multi-lane-free-flow) gives its equipment a second plane. Both inform the pair of pitched radio housings under a heavy crosshead. The [Motegi starter](https://www.mr-motegi.jp/ms-amuse_m/) has deep signal shades and a raised display. The port's starter has a lighter open web, a place strip, a flight of stationary checks and steady running lights. The lettering, marks, fixtures and paint here are original.

```
Toll approach                   Toll return                     Section looking left
         ______________                 ______________           reader     service rail
     ___| )) TOLL EAST |___         ___|_||________||_|___            ___    ┌┐
  ╔═[ ↓ OPEN ] [ ↓ OPEN ]═╗      ╔══╤════╤══╤════╤══╤══╗         ▎ |███|══╧╪
  ║  ◉  ╱▔╲      ╱▔╲  ◉  ║      ║══╧════╧══╧════╧══╧══║         ╲◉  ╲▰    │
  ║                        ║      ║   ▬    ▪      ▪    ▬ ║             ║
  ║                        ║      ║                      ║             ║
  ║    __/‾‾\__            ║      ║           __/‾‾\__   ║        ┌───╨───┐
 =╩===▔========▔===:=======╩=    =╩=========:=▔========▔=╩=       ╞══╤════╡
    two 4.8 m clear lanes             no rear instructions          ╲ │

Timing approach                 Timing return                   Plan at Midnight Run
     ╔═══ FOUNDRY MILE ═══╗        ╔╦═╦════╦════╦═╦╗              |      ↑      |
  ╔═╬▚▚  START   1 km  ▚▚╬═╗     ╔╩╬╱╲╱╲╱╲╱╲╱╲╬╩╗           ╔═╪═════════════╪═╗   frame
  ║ ╙◉═══ ● ● ● ● ● ═══◉╜ ║     ║ ▪╚═══╤╤╤╤╤═══╝▪ ║           ║ |  ┃      ┃  | ║
 ▚║                       ║▚   ▚║    rear plugs    ║▚            |  ◉      ◉  | )   lamp
 ▚║     __/‾‾\__          ║▚   ▚║            /‾‾\  ║▚            |      ↑      |     s = 760
 =╩====▔========▔===:=====╩=    =╩=========:=▔====▔=╩=             |             |
```

The 1.8 m coupe sets the scale. Check the folded steel seat against the concrete return at 480 mm outside the road edge, then trace both legs up to the head. Set a minimum of 5.45 m under every fitting and keep the heads over the lane centres. From a low side view the visor should stand forward of the glass and the back of the housing should bear against its rack. Check from behind, under the reader and along the support at the right shoulder. Keep fixed high-contrast trim visible at a distance and put small fixings, cables and pivots in the near view.

The Nami Pass kit has different faces for each driving direction and a fixed road frame. The expressway fork boards use two directional signs on a thin tubular truss. Preserve the local expressway surface profile, pitch, headlight beam, fog, grain, lamp positions and wet-road reflections. Give these instruments their own casing, row of working parts and close-up finishes.

## Reading the installations

The [site list](../../src/prototypes/lowbeam/freeway/navigation.ts) supplies the name, link and exact metre of each passage. The gate layer has no second list of trigger points. [Journey](../../src/prototypes/lowbeam/freeway/journey.ts) owns stamps, clean passes and timing. The end of a run can lie on either branch beyond a fork, so only its starting station has structure.

* East, West, Basin and South Gate carry a violet radio mark, two mint **↓ OPEN** panels and vertical 通行 plates. A separate tilted receiver hangs above each lane. Registration cameras face the approach from the outside corners. Warm service lamps shine from behind the receivers. From the rear the maintenance walkway, posts, vents and rails replace the illuminated instruction.
* Foundry Mile, Kiln Dash, Tideway, Breakwater, Midnight Run and Customs Cut carry the route number and local name over an illuminated **START 1 km** stencil. Two chequered pennants hang beyond the truss legs, with 計時 on the facing plates. Five hooded amber lights are steady. In the gap beneath them the driver sees the next corner and traffic. Each lane has a blue-glass camera and the two white-blue lamps wash the outer edges of the road.

One [printed sheet](../../src/prototypes/lowbeam/freeway/gates/art.ts) holds ten place strips, a racing board, radio marks, pennant, signal and both stamped inscriptions. The Japanese strokes are drawn directly. Moving the place strips forward to the drip edges kept the bottom of the names visible from an 8 m low approach.

## Fitting the steel

The [rigs](../../src/prototypes/lowbeam/freeway/gates/rig.ts) sit on the local grade. Each uses the right, up and reverse tangent from `link.frame`, with its origin surveyed by `link.at`. Contact plates sit just outside the 480 mm concrete return. Both lane centres sit 2.4 m from the axis. Most frames stand 620 mm beyond the trigger so that their projecting heads sit over it. At Midnight Run the right-hand lamp stands almost exactly on the mark. There the crosshead stands 2.69 m farther down the road and braced arms return the two camera pivots to the start.

A [surface shader](../../src/prototypes/lowbeam/freeway/gates/light.ts) lights the cases from the nearest actual road lamp, the car's headlights and the coloured fittings. The shared road grain breaks up the wet highlights. A separate patch of additive light follows the deck for 14 m either side of the lamps, writes no depth and fades under the player's chassis. Both lamps can reflect across the lane divider. Fast retains the direct pool and skips those extra reflections. The lights and folded flags have no clock, trigger or animation history. Reframing, seeking and reducing motion leave the instruments in the same state at a given camera and car pose.

## Runtime and measured cost

Await [`prepareGates()`](../../src/prototypes/lowbeam/freeway/gates/index.ts) with the other freeway layers. It shares concurrent requests, yields between building the three steel patterns and painting the sheet, then hands both to the next `createGates(scene, grain)`. Direct creation can also build them synchronously. Each rig has its own draw range over shared attributes. The layer checks all ten distances from the camera, including views looking back down the link. It allocates no extra scene lights.

| Quality | Fine hardware within | Outer selection radius |
| --- | ---: | ---: |
| Fast | 56 m | 468 m |
| High | 102 m | 609 m |
| Ultra | 156 m | 744 m |

One nearby gate takes two draws, including 28 triangles for the pool. Outside 100 m there is only the solid draw. A gate outside the selection radius submits nothing. All ten assemblies together use 661,944 bytes of distinct attribute and index data. The shared 1,024 × 760 RGBA sheet costs about 3.96 MiB with mipmaps. The road owns the grain texture.

| Installation | Triangles near, with light | Triangles far | High at 15 m, median GPU time |
| --- | ---: | ---: | ---: |
| East Gate | 2,680 | 1,104 | 0.075 ms |
| Foundry Mile | 2,872 | 1,512 | 0.060 ms |
| Midnight Run | 2,920 | 1,560 | 0.048 ms |

These isolated measurements used a 1,280 × 720 half-float target on an RTX 4090 in headless Chromium with ANGLE D3D11. Each median uses five GPU timer queries of four renders of the scene, divided by four. Times include clearing the target. The [final audit](../../lowbeam.local/freeway-gates/final/report.json) took 34.2 ms to prepare including the yield and 1.3 ms to create the scene layer. Timing varied under load. The [earlier audit](../../lowbeam.local/freeway-gates/audit2/report.json) measured 0.018–0.026 ms medians for the same three near views and a single distant outlier of 10.24 ms. A separate close-up run spent 537 ms between the start and end of preparation including scheduling.

## Verification

The 54-link survey checked the hardware triangles against the swept road opening and both versions of each nearby lamp. Measured minimum headroom was 5.567 m at the readers and 5.581 m at the starters. All steel below 5.45 m stood at least 480 mm outside the deck edge. The farthest fitting was 3.222 m along the road from its marker. Midnight Run had the closest lamp at 1.738 m and the nearest sign station at 25 m. All installations cleared bridges and tunnels through the full ±18 m reservation. Sampling other links every 2 m put the nearest other centreline 88.4 m away at Customs Cut.

The audit traced nine rays per gate to the lower lettering from 1.04 m above the road, 8 m out, in each lane and at the divider. All 90 reached the printed face. A further 732 rays from both chase views reached the lower edge of the starter artwork after lowering the [long camera arms](../../lowbeam.local/freeway-gates/span/arm.jpg). Removing one gate made the audit fail as expected. The audit checked draw counts looking back. Visiting another site, seeking back, changing the clock and turning off motion preserved identical pixels at a fixed pose. Three creation and teardown cycles each released 20 geometries, 12 materials and one sheet, shrank the canvas and left only the caller's grain. Releasing the grain brought both renderer counts to zero.

The driving harness stepped Drive and Journey at their fixed timestep through all ten sites in both lanes on the live freeway. At 188–189 km/h all twenty passes cleared without impacts, scrapes or bumps. Eight toll passes awarded ¥60 apiece. Twelve starters set the timed end 1,000 m ahead. The opposite-lane pass used Fast with motion disabled and a 480 × 854 portrait viewport on desktop hardware. Separate dry forward views covered 82 m to 22 m out. The HUD was hidden to inspect the actual road image.

The [private inspection index](../../lowbeam.local/freeway-gates/README.md) links the driving captures, hardware close-ups and reports. The full driving scene leaves Three's shared 16 × 16 physical-material lookup texture, `DFG_LUT`, in the renderer after the scene is released. The gate layer neither creates nor owns that texture.
