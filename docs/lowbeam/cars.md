# Coachwork

The Kogane Aster 26R is the starter coupe. The high deck, deep red rear panel and folded five-spoke wheels should read even in the tunnel with the plate lost in bloom. The prize car, a Kogane Ibis M36, has bright oval tail rings, swept buttresses, twin central exhausts and a cab-forward wedge profile. The Kogane Tobi 16T has a steep glass hatch, upright twin lamp stacks, charcoal wraparound moulding and short overhangs. Its turbine wheels, four studs and tartan interior set it apart from the coupes. The Orca 32T rivals share a squared steel lower shell, upright nose and two-tone waist. Their cabins, light patterns, aero and wheels identify them from several lanes back. All four bodies are original. All meshes, scripts, lens patterns, marks, numbers, vinyls, finishes and water maps are built locally at runtime. Each rear-view mirror in Bay 06 also uses a small static image rendered in that bay through the finished cabin.

Open [the local vehicle library](../../lowbeam.local/cars/library.html) to review motion, workshop and lighting studies alongside the photographic sources. The left and right arrow keys step through the index. On a paired study, drag the white line or focus it and use the same keys to align the two frames. Choose **Compare a still** or drop an image into a still view to hold a new render against the selected reference. The comparison stays local. In a source study, choose a photograph from the list or use Shift with either arrow key to step through the individual images. The **Source** link opens the original article. The URL remembers the chosen frame. The library, films and references are private working files outside the playable build.

## Dimensions and controls

Use metres, Y up, nose along −Z. Reflect lamp X positions for the other side. The Aster measures roughly 4.55 × 1.84 × 1.31 m, including the body kit and excluding the mirrors. Its wheelbase is 2.58 m, the front axle sits at −1.34 and rear at +1.24. The tyre radius is .325 m. Ground sits at zero. The Orca has a 2.625 m wheelbase and .32 m tyre radius.

| Module | Entry | Meaning |
| --- | --- | --- |
| `src/prototypes/lowbeam/cars/index.ts` | `createCoupe(color)` | Aster body, running gear, seat shells, lenses, aero options and finishes |
| `src/prototypes/lowbeam/cars/ibis.ts` | `createIbis(color)` | Ibis body and running gear, louvered engine cover, raised projector lamps, splitter and aero options |
| `src/prototypes/lowbeam/cars/tobi.ts` | `createTobi(color)` | Tobi three-door, compact turbine wheels, working rear wiper, period seats, dashboard and lamps |
| `src/prototypes/lowbeam/cars/rival.ts` | `createRival(color)` | Orca body and rival-specific trim, plate and spoiler, selected by driver paint |
| `src/prototypes/lowbeam/cars/meet.ts` | `createMeetRival(id,color)` | Parked Orca for the terrace. Add `root` to the scene, call `setDistance(metres)` from each camera pose and `dispose()` when leaving the scene. Driver and paint are independent. |
| Racing Orca | `signals(flash)` | An absolute 0–1 high-beam command. Each driver has a separate bank of high beams, response on the main lamps, and unchanged fog and corner filaments. Repeating a value does not upload the colour buffer. |
| Road cars | `root`, `update(dt, speedMps, steerRad, brake, throttle)` | Add the group to the world, update once per simulation frame. Steering is positive to the right. The player cars accept three optional arguments after throttle, body pitch in radians, shutter exposure from zero to one and a `WheelAngles` snapshot. Set exposure to zero for a sharp wheel in a still. Brake and throttle run from zero to one. |
| Road cars | `setPaint(hex)`, `dispose()` | Change base coat or release the model and all owned resources |
| Player cars | `setPlate(string)`, `setSpoiler(kind)`, `setRims(kind)` | Four digits. Aero choices are `clean`, `street`, `circuit` and `touring`. Wheel finishes are `silver`, `bronze` and `dark`. |
| Player cars | `setLivery(kind)`, `setWet(amount, clock = 0, covered = false)` | `plain`, `pinstripe` or `works`. A continuous zero to one adjustment drives droplet relief and outer lacquer roughness. Clock is in seconds. On the Aster and Tobi, rain above .85 starts a rear wipe on uncovered roads. Passing zero parks the blade. |
| Player cars | `setBuild(upgrades)` | Three equipment levels in turbo, tyre, cooler order. Zero is stock and three is the highest level for each part. The add-on components share two stock finishes. |
| Player cars | `setWear(left,right,nose)` | Three absolute values in [0,1]. Scrub the same numbers in a replay to reproduce paint transfer, scored primer, bare metal and a shallow crease in reflected highlights. Zero restores the repaired finish. |
| Player cars | `setHeat(front,rear)` | Set absolute front and rear disc temperatures from `Drive.rotors` using the two `glow` values. The swept friction rings start emitting above .4 and reach red-orange at 1. The hubs, calipers and studs retain their own finishes. |
| Player cars | `setDriver(visible)`, `pop(force = 1)` | Show the driver on the grid and during play. Hide the driver in the workshop. A shift cue can fire an exhaust pulse, which decays over .154 s. A sustained throttle lift above 24 m/s also triggers one. |
| Player cars | `primeDoor()` | Call once after drawing a walking frame in the bay. It advances preparation for about 1.25 ms until the car is ready. An individual drawing or geometry operation can take longer. |
| Player cars | `setDoor(open01, boarded = open01 > 0, preset = 0)` | Absolute door travel, full cabin visibility and a zero-based radio selection. Keep `boarded` true while seated, including when the door closes. Passing only zero restores the road model. |
| Player cars | `primeHood()` | Call immediately after `primeDoor()` during workshop walks. Door preparation takes priority. A hood-only call also works. The engine, its lettering and moving parts load in small steps. |
| Player cars | `setHood(travel01)` | Absolute travel for the front bonnet or rear engine cover. Any positive travel opens the bay. Call with zero to restore the original geometry. Taking a seat or switching to the driving model also restores it. |
| Cameras | `camera.userData.fullCar = true` | Disable the shorter indexed ranges used for chase and its road reflection. Apply on each camera requiring an unrestricted close-up. The racing rival always draws its full mesh. For a close-up on the terrace, use `setDistance(0)`. |
| Pose | `new WheelAngles()` | Use the Three-free module `cars/wheel-angles.ts`. Step at simulation rate with `angles.step(car,dt,speedMps,steerRad)`. Save `angles.copy()` with each checkpoint and pass the live or restored state as the eighth update argument. The right and left tyres travel different distances in a bend. Omitting the state lets the studio and the Orcas integrate locally. |
| Pose | `travelScale(roll,pitch)` | Multiply visual roll and pitch by this factor before applying them to the car or ghost. Pass the scaled pitch as the sixth update argument. Road banking stays separate. |
| Lamp anchors | `TAIL`, `HEAD`, `IBIS_TAIL`, `IBIS_HEAD`, `TOBI_TAIL`, `TOBI_HEAD`, `RIVAL_TAIL`, `RIVAL_HEAD`, `rivalHead(id)` | Local positions just forward of the lens. Light pools and glare are supplied by the world. |

The shell uses monotonic cubic splines through measured cross sections. The same surfaces place the apertures, seams, doors and brightwork. Explicit surface derivatives keep the reflections continuous as each fender crosses a wheel arch. Paint, dark mouldings, inset rubber, plated metal, brushed alloy, seat trim and laminated glass have separate finishes. Water beads perturb the outer lacquer while the base reflection stays smooth. The side art follows the painted mesh without a floating decal. It has its own response to light.

## Kogane Ibis M36 integration

The fifth-rival reward is a cab-forward, rear-mid-engine two-seater with a 3.6 L twin-turbo V6 and its own tuning profile. The pure coordinates in `src/prototypes/lowbeam/cars/ibis-spec.ts` are safe to import before the body is built.

| Item | Value |
| --- | --- |
| Body | 4.28 m long, 1.92 m wide, 1.18 m high, excluding mirrors and optional aero |
| Running gear | Axles at Z −1.29 m and +1.23 m, 2.52 m wheelbase, .325 m tyre radius |
| Projectors | `IBIS_HEAD` at (±.555, .672, −1.916) |
| Tail rings | `IBIS_TAIL` at (±.617, .683, 2.079) |
| Twin exhaust outlets | (±.107, .224, 2.136) |
| Physical eye position | (.335, 1.018, −.304) |
| Suggested cockpit camera | (.31, 1.032, −.665), using the same forward allowance as the Aster |

## Kogane Tobi 16T integration

This 1988 three-door is a front-drive special built for the short port roads. Citrus yellow, a red coachline, dark bumpers and black-edged arches are the factory finish. The small kite and 潮浜 mark the home port. The standard plate reads 16-16. The three-quarter rear view should show both tinted stacks and the harbour sticker. Roof spoiler options keep the rear wiper and its clear path visible. The windscreen frames a right-hand steering wheel, ivory instruments, green radio display and striped cloth. Fourteen vanes and a four-stud hub distinguish the 15-inch wheels.

| Item | Value |
| --- | --- |
| Body | 3.69 m long, 1.65 m wide, 1.355 m high, excluding mirrors, aerial and optional aero |
| Running gear | Axles at Z −1.115 m and +1.205 m, 2.32 m wheelbase, .294 m tyre radius |
| Sealed beams | `TOBI_HEAD` at (±.515, .566, −1.741) |
| Tail stacks | `TOBI_TAIL` at (±.661, .788, 1.724) |
| Exhaust | (−.478, .167, 1.853) |
| Physical eye position | (.31, 1.153, −.137) |
| Cockpit camera | (.297, 1.171, −.466) |
| Steering hub | (.31, .871, −.523), outer radius .162 m |

## Switching cars

`createIbis(color)` and `createTobi(color)` return the same `Coupe` interface as `createCoupe(color)`. The factory owns the meshes, materials, controls and disposal. Construct only the chosen car. Keep the active reference behind a getter so shift cues and workshop controls follow a switch. For synchronous switching with factory imports, the world can use this pattern.

```ts
const makeCar = (p: Profile) => [createCoupe, createIbis, createTobi][p.car](p.paint)
let model = profile.car
let hero = makeCar(profile)

function selectCar(p: Profile) {
  if (p.car === model) return
  const parent = hero.root.parent ?? scene
  const next = makeCar(p)
  hero.dispose()
  hero = next
  model = p.car
  parent.add(hero.root)
  tune()
}

// Preserve access to the currently active vehicle.
const player = { get hero() { return hero } }
```

If splitting the code into a lazy chunk, await the dynamic import in the garage and install the result while the active choice still matches. The road and cockpit can read the anchor constants until then.

## Boarding in Bay 06

The dimensions in `cars/door-spec.ts` are in metres in each car’s local coordinates. The approach leaves room for the open door. The entry point sits between the beltline and upper seal. Use the seated eye when framing still photographs through the windscreen. The Tobi’s relaxed parked pose sits 22 mm below and 60 mm behind the forward driving position.

| Model | Hinge axis through | Full swing | Approach | Entry | Seated eye |
| --- | --- | --- | --- | --- | --- |
| Aster | (.843, .538, −.877) | 58° | (2.50, 1.61, .682) | (.790, 1.032, .160) | (.337, 1.120, .106) |
| Ibis | (.846, .533, −.871) | 61° | (2.50, 1.61, .366) | (.765, .941, −.180) | (.335, 1.018, −.304) |
| Tobi | (.742, .535, −.748) | 57° | (2.50, 1.61, .684) | (.728, 1.067, .088) | (.310, 1.131, −.077) |

During preparation `DoorCuts` divides only the marked body panels along their actual shut lines. It interpolates positions, normals, vertex colours and UVs along each cut. The moving leaf carries the painted shell, lower mouldings, side window, pull, latch, mirror, inner panel and controls. The frame retains the seals and strike plate. The cockpit borrows the driving dials and their artwork. A station change modifies only the four UV corners of the receiver display. Presets 0–3 show P1 Last Ferry, P2 Glass Signal, P3 Open Channel and P4 High Water at 88.7. The fourth tile sits below the neutral lamp on the same sheet. Each mirror plate is a flipped crop of its own workshop view, baked once in the reference harness. It has no live parallax. The closed road and workshop models keep their original meshes and draw counts. Partial work stays off the scene graph. Opening a door immediately finishes any remaining work in the same iterator, while a car change can safely abandon it.

## Inspecting the engine

The Aster has a longitudinal straight-six with twin cam covers, six inlet runners and an oil separator. The Ibis carries a V6 behind the seats, with a pair of turbos, two pleated filters and a transaxle below the brace. Its raised louvres have open slots. The Tobi's four cylinders run across the nose, with the cooler mounted under the offset scoop. The openings in all three bodies follow the road model's existing panel surfaces. Each mechanism uses a moving hinge and two telescoping gas springs.

The interaction points and camera suggestions come from `cars/hood-spec.ts`. The start of each row is a latch that the player can reach. The aim is the point of interest after lifting. All dimensions are local metres.

| Model | Latch | Aim | Eye for inspection | Full lift | Peak Y |
| --- | --- | --- | --- | --- | --- |
| Aster | (0, .66, −2.04) | (0, .63, −1.45) | (.49, 1.59, −2.72) | 1.12 s, 63° | 1.821 |
| Ibis | (0, .88, 1.74) | (0, .722, 1.15) | (−.596, 1.658, 2.43) | 1.24 s, −55° | 1.962 |
| Tobi | (0, .704, −1.63) | (0, .63, −1.235) | (.43, 1.52, −2.36) | .98 s, 68° | 1.535 |

The first and third values in `setBuild` select compressor, intake and cooling hardware. A level change under an open bonnet replaces only these parts. The labels share a 1024 × 512 sheet on each inspected model. A small height field shades the inserts once during construction. Closing the cover puts the untouched road geometry back and hides the workshop hardware. There is no engine render pass while driving.

## Workshop landmarks

The tuning camera measures azimuth in radians about positive Y, starting directly behind the car. Positive yaw turns toward the right-hand side. These targets sit on the visible part of the assembly.

| Part | Aster point | Aster azimuth | Ibis point | Ibis azimuth | Tobi point | Tobi azimuth |
| --- | --- | --- | --- | --- | --- | --- |
| Turbo exhaust | (−.545, .179, 2.303) | −.36 | (0, .224, 2.136) | .27 | (−.478, .167, 1.853) | −.38 |
| Tyre shoulder | (.90, .325, −1.34) | 1.73 | (.915, .325, −1.29) | 1.73 | (.815, .294, −1.115) | 1.73 |
| Charge cooler | (.265, .26, −2.15) | 2.99 | (.80, .49, .52) | 1.38 | (.13, .236, −1.777) | 3.00 |

## Touring package

On the coupes the final aero selection replaces the wing with a ducktail, flared side skirts and a front apron. The Aster has a continuous high rear edge, broad rocker kick-ups and a braced lower lip. The Ibis has a low central saddle between raised tips, tapered skirts feeding the side intakes and twin corner vanes. The small plaque on the trailing face carries the model number. Both have a recessed three-section brake lamp. Each aero option is built on first equip. The Tobi uses a double roof spoiler, lower apron with twin stays, swept side skirts and small corner vanes. The Touring parts reuse the existing paint, dark trim and stop light. Removing the set restores the previous body surfaces.

## Paint at Nami Pass

The pass owns a set of player-car finishes created by `createPassFinish(air, forestShade(), horizon.sheet)`. Pass the player’s group and quality level to `bind(root, quality)`. Returning to the harbour, roof or workshop calls `bind(null)` and restores every original material. Reusing a car keeps its mountain programs warm. A car swap releases the variants with the outgoing player. The sky and forest keep ownership of their textures.

The reflection direction comes from the camera, body normal and water on the clearcoat, so a swipe of the rear blade changes the reflected image too. The reflected sky follows the sun direction at either end of the pass. The horizon’s cloud sheet supplies optical density, reflected sunlight and upper wisps at higher quality. The forest map gives the colour and shade moving across a body panel. This estimates the nearby crowns in world space. Individual branches and moving cars do not appear in the reflection.

At high quality, a point on the lacquer or glass also reflects the portal frames of Kite Bridge. `cars/pass-kite.ts` transforms its reflected ray into the bridge’s graded frame. A shallow arch, two web planes and the six surveyed lamp stations give a moving silhouette without a second scene render. The outer ironwork follows the 13 m bays. The crown uses a parabola to approximate the stepped girder. On Low the paint retains the sky and nearby forest with no cloud or bridge lookup.

`cars/pass-hardware.ts` gives the tyre shoulders a small amount of diffuse light from the sky. A low sun ahead of the car cannot shine onto the top of a rear silencer under the bumper. A mask in the local body frame attenuates those direct highlights, then releases them as the car turns towards a side-on view. The brake rotors, light-emitting meshes, rims and exhaust fire retain their original materials.

## Recognising a challenger

On the road, the paint key selects an original cabin, spoiler, lamp assembly and spinning wheel pattern. The lower body, plate substrate and material set are retained when the challenger changes.

| Driver | Profile | Light signature |
| --- | --- | --- |
| Mako | Orange notchback, brass chin, grille-protected fog lights, low ducktail, eight spokes and twin rectangular outlets | Three raked red blocks per side |
| Tetsu | Blue fastback, raised intake and bonnet vents, body-colour bridge, five swept blades and one large heat-blued tip | Two parallel strips in a long horizontal housing |
| Kei | Gold two-door estate, strapped newspaper bundles, high visor, flexible flaps and one oval outlet | Stacked rear lamps continuing up the rear pillars |
| Yuri | Violet targa, raised wind fence, louvres, pink-tipped aerial and staggered bronze tips | Opposed red chevrons and round headlamps |
| Rei | Charcoal GT, extended arches, folded canards, vermilion tow eye, two-tier wing and central outlets | Four red rings and narrow white beams |

The five sunstrips use the same sheet as the door graphics and backlight numbers. Their text follows the event names. Each bonnet picks up its own motif from the doors, from Mako’s sail to Yuri’s radio waveform. The road model includes a helmeted driver, belts, a steering wheel with hands on the rim, seats, dashboard and mirror behind smoked glass. Mirror each X coordinate in the table to position both lights. For the original shared anchor use `RIVAL_HEAD`, or use `rivalHead(id)` for the driver’s exact low-beam point.

| Driver | Front treatment | X | Y | Z |
| --- | --- | --- | --- | --- |
| Mako | Warm twin rectangles, brushed grille, two round yellow driving lamps | ±.638 | .607 | −2.293 |
| Tetsu | Stacked blue-white lamps over an exposed cooler with an offset plate | ±.558 | .622 | −2.296 |
| Kei | Raised rectangular lamps over a second row of high beams and amber markers | ±.548 | .807 | −2.165 |
| Yuri | Deep round lenses with rose-coloured rims, two bulbs per side | ±.659 | .603 | −2.287 |
| Rei | Rising slashes, dark second row and crimson intake markers | ±.531 | .616 | −2.294 |

### North Quay display fleet

The five parked variants use the same design surfaces for the roof, lamps, wheels and aero. Driver ID selects the trim even if the paint changes. A single 1536 × 1152 sheet holds every graphic, registration, quay pass and newsprint label. The last car to leave the scene releases that sheet. The initial body combines painted, rubber, glass and metal surfaces in one batch and keeps the lights and lettering separate. On approach at 11 m, each parked car builds its detailed body once. Beyond 13 m it switches back. Straddling the threshold keeps the most recent choice.

Near the car, the opening under the roof extends down to a floor, seats and centre tunnel. Wipers follow the windscreen and the right-hand dash, binnacle, receiver, floor shift, steering wheel and rear bench sit inside. Yuri and Rei have harnesses. The other three use separate padded headrests. One more draw handles the smoked glazing. Its transmission falls to zero between 4 and 11 m, preserving the specular reflection at oblique angles. The brakes, studs, machined hub, tyre valve and rim are part of the static body draw.

The bounds cover both parked meshes, rounded outwards to the nearest millimetre. Triangle counts include all four wheels.

| ID | Driver | Front Z | Rear Z | Height | Distant | Close | Racing |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Mako | −2.385 | 2.324 | 1.323 | 4,882 | 23,868 | 18,698 |
| 1 | Tetsu | −2.341 | 2.398 | 1.277 | 4,670 | 24,398 | 18,448 |
| 2 | Kei | −2.338 | 2.324 | 1.668 | 5,146 | 25,048 | 19,132 |
| 3 | Yuri | −2.330 | 2.381 | 1.443 | 4,880 | 24,786 | 19,338 |
| 4 | Rei | −2.361 | 2.333 | 1.396 | 5,124 | 24,728 | 19,480 |

The mirrors reach X ±1.040 at Z −.586 to −.452 and Y .858 to .962. Front and rear tyres occupy Z −1.650 to −1.010 and .975 to 1.615 respectively. Their outer edges reach X ±.911 on the first four bodies. The GT reaches ±.968 front and ±.991 rear.

## Visual sources and review

* The [early morning run above Hakone](https://newsroom.porsche.com/en/2025/scene-passion/porsche-early-morning-hakone-runners-japan-38943.html) shows when a low sun first clears a wooded shoulder. [Mazda’s Turnpike photographs](https://www.mazda.com.au/mazda-news/zoom-zoom-magazine/hakone-turnpike-drive/), a [forest drive](https://www.gqjapan.jp/car/story/20170127/pagani-touge-run-japan-2016-gallery) and [a shaded country road](https://wata-boxster.seesaa.net/article/2015-10-22.html) informed the contrast between the windscreen and the bright patches on the roof. `ref/hakone.jpg` collects the studies with their local filenames. `ref/hakone.json` records the original pages.
* These galleries show the [long straight-six and strut brace](https://bringatrailer.com/listing/1991-nissan-skyline-gt-r-55/), [rear-mounted V6 and paired inlet ducts](https://bringatrailer.com/listing/1992-venturi-coupe/) and [hatchback with a cooler above the engine](https://bringatrailer.com/listing/1995-toyota-starlet/). The source index is `ref/motor.json`. The component layouts, badges and service stickers in the game are original.

* The [night racer reference](https://store.steampowered.com/app/2707900/) sets a camera and illumination target. Compare low rear three-quarter parking shots to still 08 and the moving car's footprint and brightness to still 01.
* [Toyota's 1986 three-door](https://global.toyota/en/detail/7768079), [Honda's intercooled city car](https://global.honda/jp/news/1983/4831026.html), [Nissan's 1989 compact](https://www.nissan-global.com/EN/HERITAGE_COLLECTION/433_march_super_turbo.html) and [modified small cars in Tokyo](https://japanesenostalgiccar.com/events-2015-new-year-meeting-part-07-compact-flash/) informed the Tobi's overhangs, bumpers and period bonnet scoop. [A detailed cabin and rear view](https://bringatrailer.com/listing/1989-nissan-march/) and [period Toyota hatchbacks](https://japanesenostalgiccar.com/events-all-toyotafest-part-04-starlets-tercels/) informed the fabric inserts, rear glazing and upright hatch. Compare `ref/tobi.png` and `ref/stern.png` against the original three-view drawing in `tobi.svg`.
* [Disc Brakes Australia’s track-day photographs](https://www.dbabrakes.eu/pdfs/Technical_Bulletin_DBA_Rotors-For-Track-Days.pdf) show the dark bell and caliper, an incandescent friction ring behind moving spokes and the concentric scoring left on a cool disc. Compare `ref/rotor-0.jpg` and `ref/rotor-2.jpg` with `heat-road02/sheet.jpg`.
* [Rays' five-spoke profile](https://rayswheels.co.jp/en/products/brand/detail/71) and [Enkei's twin-spoke photographs](https://enkei.com/shop/wheels/racing/rpf1/) informed recess depth at the wheel centres, bolt pockets and where a branch joins the forged face. [Cross-drilled discs](https://www.brembo.com/en/solutions/for-your-car/xtra-disc) informed hole spacing.
* A [1988 CRX photo gallery](https://bringatrailer.com/listing/1988-honda-crx-si-r-2/) helped establish the Tobi’s padded cloth inserts, separate headrests and compact shift gate. The seat and door studies are in `ref/boarding.jpg`. The Aster and Ibis use their own slotted and split-spine steering wheels, harnesses and gauge hoods to maintain continuity with their driving views.
* [Pro Shop Wave's period aero](https://japanesenostalgiccar.com/pro-shop-wave-nissan-180sx-90s-drifting/) and [a Hiroshima wide-body coupe](https://fatlace.com/hiroshima-bomber/) informed the width, stepped ends, cooling slots and dark supports on the Touring package. The reference sheet is `ref/touring.png`.
* The [period fastback build](https://www.motortrend.com/features/1994-nissan-180sx-jdm-build-air-force/) and [period parts photography](https://www.hfm.parts/collections/vehicles/nissan-180sx-sr20-1991-1998/) informed wheel placement, greenhouse length and body kit clearance.
* For Kei’s raised lamps compare the [lit face of an early retractable lamp](https://gazoo.com/ilovecars/introduce/1980s/toyota/22/12/17/) with the [cheek fasteners, folded cap and curved glass in close-up](https://www.auto-motor-und-sport.de/oldtimer/toyota-mr2-w1-1984-1989-w2-1989-1999-kaufberatung-1/). The selection is in `ref/raised.json`.
* [Period projector lamp housings](https://clearcorners.com/products/nissan/s13/f_hlamp2/) informed the distinction between the dark lens, chrome projector rim, fluted surrounding glass and lower amber chamber.
* [Drew Manley's Tokyo garage photographs](https://blog.cooledcollective.com/tokyo-day02-part-ii-the-secret-secret-but-not-so-secret-underground-meet/) informed the width and falloff of reflections on the shoulders, lacquer and glass. Compare vehicles 8, 38, 64 and 67 in the local selection.
* [Toyota's October 1989 MR2 launch notes](https://global.toyota/en/detail/7838423), [Toyota's period photographs](https://media.toyota.co.uk/images/model/mr2-1990-2000/), [Honda's 1990 press photographs](https://global.honda/jp/news/1990/4900913/image_download.html) and [Venturi rear views](https://commons.wikimedia.org/wiki/Category:Venturi_400) informed the relationship between cockpit, cooling intakes, engine cover and rear aero on the Ibis.
* The [EXA Canopy](https://www2.nissan.co.jp/HERITAGE/DETAIL/317.html), [sports estate side views](https://commons.wikimedia.org/wiki/Category:Nissan_EXA_Canopy), [period two-door and three-door variants](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60009032/index.html) and [touring race hardware](https://www.nissan-global.com/EN/HERITAGE_COLLECTION/389_skyline_gt-r_gr_a.html) informed how far to vary the roof and arches on shared running gear.
* The [1987 two-door GTS-X](https://www.nissan-global.com/EN/HERITAGE_COLLECTION/Skyline_2-door_Sports_Coupe_GTS-X_Twin-cam_24V_Turbo.html) and [1986 Soarer](https://www.toyota-global.com/company/history_of_toyota/75years/vehicle_lineage/car/id60010557/index.html) suggested the more upright rear quarter, thin rub strips and planted stance of the Orca.

Reference images and clips live outside the shipped game, in `three-nights.local/reference/lowbeam` and `lowbeam.local/cars/ref`. The latter includes source manifests. Original side, front and rear studies live alongside the test captures in `lowbeam.local/cars/sheet.svg`, `ibis.svg`, `tobi.svg`, `rival.svg` and `series.svg`.

Use `lowbeam.local/cars/inspect.mjs` against the local development server to review the models in a neutral strip-lit environment. Compare `driver`, `quarter`, `profile`, `rear`, `rim`, `chase` and `close`. Output directory names beginning with `rival` select the Orca. Names beginning with `ibis` select the Ibis. Names beginning with `tobi` select the Tobi. The integrated `lineup.mjs` covers the post-processed route. Inspect `works`, `stripe`, `worksRace`, `head`, `near`, `brake`, `path`, `closeWet` and `closeDry`. These local harnesses run muted and headless. The shared development CPU guard is `./three-nights.local/gentle.exe 3 node` followed by the script and arguments.

## Measurements and checks

The Aster street body uses 19 material submissions and 78,656 triangles before the driver. The Ibis street body uses 19 submissions and 79,930 triangles. The Tobi uses 18 submissions and 62,386 triangles. The separate helmet and suited torso add two submissions and 3,000 triangles. All four wheel corners share a batch for each finish. The five racing Orcas use 14 submissions each and fewer than 20,000 triangles, including their character-specific graphics. Reflections in the road and workshop render the vehicles a second time.

* `lamp-check.jpg` compares the forged wheels, calipers, tyre embossing, optical inserts and grille against the earlier passes. `garage-front.jpg` verifies the plate, lamps and front valance under workshop light. `nose-compare.jpg` pairs the revised front with the packaged critique. `orca01/review.png` shows the five greenhouse and lighting treatments. `duel01/review.jpg` compares the same cars at night, during the preview, chase and pass. `orca02/review.png` checks the five outlet details. Subsequent passes balanced the larger aero pieces against the rolling assembly. Their latest racing bodies span 18,448 to 19,480 triangles and 14 draws.
* `kite-film01/kite-crossing.mp4` puts two uphill shots and one descent together at 54.4–55.9 m/s. This 6.4-second silent H.264 film contains 192 frames at 1280 × 720 and 30 Hz. `kite-film01/proof.jpg` samples nine frames from each angle. The decoder measured .97632 SSIM. `kite01/board.jpg` and `kite02/board.jpg` compare the active and disabled bridge reflection on matched uphill and downhill frames.
* `under01/board.jpg` and `under03/board.jpg` show a low directional sun, an unlit comparison and a flat colour per material at six angles. In the Aster’s opening chase frame the brightest sun contribution beneath the bumper fell from 178 levels to 7 at the exhaust, and 161 to 4 at the right return. All visible pixels matched when switching between full and trimmed geometry. `under03/tread-shade.jpg` shows the sky on the shoulder and tread with the directional light disabled.
* `pass03/board.jpg` compares both coatings on all three cars seen in the cedar forest, on the coast and beside the shrine. Each near and distant quality test included body graphics, wear and changing wetness. The original and returning 960 × 540 harbour frames matched in every pixel on all three models. Both program IDs were stable for the harbour and both for Nami. `pass03/results.json` shows 35 live programs before and after repeated route changes, then zero geometries, textures and programs on disposal. `passflow01/board.jpg` shows the moving canopy over a 13.64 m descent starting at the 3,497 m mark.
* `glance02/look-back.mp4` records five real pair handovers with two flashes each. The 120 Hz driving simulation advances four steps per frame at normal speed. Each 72-frame shot contains a full-strength pulse, a second at .78 and a clean pass. The 12-second silent H.264 film contains 360 frames at 1280 × 720. The decoded frames measured .98103 SSIM against their sources. `glance02/proof.jpg` shows nine frames per driver. `glance02/film.json` records the frame numbers and `glance02/review.json` the four edit points.
* `flash06/beam.jpg` compares dipped lamps, high beams, and the near and distant parked models of all five challengers. The 2,510 upper-cabin samples in the moving cars cleared the roof by 8.70 mm or more. All 170 switches per parked car restored the original frame. The five parked cars released their shared sheet and all geometry, textures and shader counts returned to baseline. The colour upload for a change of beam is 2,712 to 5,760 bytes.
* `flash-road02/crop.jpg` shows pairs of images at 4.77, 11.93 and 20.23 metres in the rear-facing camera. At 1,152 × 648 pixels the change in mean lamp-area luminance ranged from 19.08 to 31.14 levels. This pass preceded the final rounded lenses on Kei’s car.
* `meet06/delta.jpg` shows all ten front and rear pairs from 15 m, followed by twice the pixel difference between the distant and close mesh. All 6,289 high cabin samples stayed inside the roof with at least 1.77 mm of clearance. After 170 distance switches per car, every restored frame matched exactly. The pooled atlas was released once. Geometry, texture and shader counts returned to the original baseline. `terrace01/sheet.jpg` checks the initial driver and car placement. `terrace02` covers the upgraded wheels and `terrace04` checks the full interior under the actual deck lighting.
* `helmet.svg` defines the upper-body silhouette. `pilot03/checks.png` and `neutral01/checks.png` show the exported upper torso rotating, posed and neutral. The open-hand version is a local fitting study. The driver is cropped below the sill. The glass hides most of the suit. Both steering poses were checked, with maximum helmet heights of 1.242 m in the Aster and 1.131 m in the Ibis. Across five steering inputs, 641 Aster and 610 Ibis roof samples gave minimum helmet clearances of 56 mm and 42 mm respectively. No sampled vertex escaped the canopy. No independent character review was run.
* `tobi03/board.jpg`, `tobi03/detail.jpg` and `tobi-check02/sheet.jpg` cover the bonnet opening, 15-inch turbines, lamps, plated hardware, wing options and revised Touring splitter. The Tobi cleared all 962 sampled helmet rays by at least 55 mm. Over 800 tyre poses, peak contact-height error was .030 mm. The Touring lip stayed at least 26 mm above the ground and the tyre meshes stayed 48 mm clear of the front apron and skirt ends along Z. The rear blade stayed at least .328 mm outside the hatch surface through the sweep and stowed after entering cover.
* `forged03/sheet.jpg` compares each wheel pattern, chamfer, valve, bolt recess and friction surface under moving strip lights. In `shutter01/sheet.jpg` and `shutter03/sheet.jpg`, the six phases of rotation are followed by the mean of twelve frames. At 54 m/s and 60 Hz the fraction of pixels in a circular wheel crop that changed by more than 45/255 in successive samples fell from 20.02% to .11% on the Aster, 21.77% to .11% on the Ibis and 13.34% to .13% on the Tobi. The wheel keeps the same draw count. At speed the forged face integrates each spoke over the shutter interval, and the lettering blurs along the tyre circumference. `wheel-road01/sheet.jpg` shows the body in motion at different photo shutter settings.
* `hood-clear04/clearance.json` checks 53,607 distinct upper engine vertices over 18 positions per lid, covering all 16 combinations of turbo and cooling parts per model. The closest sampled vertical gaps at the latch were 12.96 mm for Aster, 51.71 mm for Ibis and 17.94 mm for Tobi. Both springs cleared every sampled part at every position.
* `hood04/checks.json` verifies repeatable upgrade swaps and closure in the actual workshop. The original rendered pixels returned exactly for all three models. `hoodprime02.json` covers 27 interrupted and complete preparations and confirms all 27 label sheets were released. Of 277 timed preparation calls the median took 1.4 ms and the 95th percentile took 3.1 ms. Five samples exceeded 250 ms under the shared CPU limiter, so these wall-clock samples cannot establish a frame-time guarantee.
* `lift02/engine-lift.mp4` is a silent, 14.4-second comparison of the three under-bonnet views. Nine 48-frame captures follow the workshop latch and lift mechanism with stage-three parts fitted. The 1,600 × 900 source frames were scaled to 720p at 30 fps. The encoded comparison measured .9794 aggregate SSIM.
* `entry-aster02`, `entry-ibis03` and `entry-tobi02` include the boarding arc, hinge, jamb, seats, wheel and console under workshop lighting. The camera cleared the nearest mesh by at least 130, 86 and 122 mm respectively on the sampled path. On all three cars, moving from P1 to P2 to P3 and back to P1 changed only the tuner UVs and restored the original rendered pixels. Each test released all tracked resources.
* `receiver01/sheet.jpg` compares all twelve station displays under the workshop lights. Each car passed twelve preset selections, including repeats, jumps and an invalid index. Each change uploaded eight UV scalars and left the texture version alone. Returning to a previous selection restored the full 960 × 540 frame exactly.
* `entrance02/bay-seats.mp4` shows the Aster entry, Ibis exit and Tobi entry with a final glance toward the stereo. This silent film has 432 frames at 1280 × 720 and 30 Hz. It follows the in-game boarding path with a short camera turn after seating. The Ibis sequence runs in reverse. The decoded frames measured .98044 SSIM against their sources. `entrance02/proof.jpg` samples nine frames per car.
* `prime01.json` measures the first build, a warm build, immediate seating and interrupted preparations. All 21 dial textures allocated during 24 cases were released. Once ready, the first view change took at most .1 ms in that run. The warm builds took 9–18 calls each, with a maximum measured step of 2.7 ms. The first cold builds included four steps over 3 ms. `door-speed02.json` compares the faster per-vertex panel classification against the original triangle-by-triangle clipping. The 2,493,899 compared scalar values matched exactly.
* `angles.json` checks 72,000 fixed ticks per model with opposite steering, independent checkpoint copies and stationary frames. `angle-switch01/sheet.jpg` compares a photograph with one recovered after changing models and jumping through a recording. On all three cars each of the 64 tyre matrix entries matched, as did the sampled 640 × 360 RGB image.
* `heat-road02/sheet.jpg` pairs a cold disc with a simulated 80 m/s stop, a hotter preset, rear views, whole-car profiles and the cool-down. In `heat-road02/results.json`, twelve replay seeks per model reproduced live front and rear temperatures, position and speed exactly. At the peak, seeking backward and forward restored the entire 640 × 360 red-channel sample to within one 8-bit level. The disc uses the existing wheel metal draw and the cut and drilled pattern rotates behind a separate caliper.
* `ibis-bay01/photos.png` shows the three wing shapes and graphic packages in the workshop. `ibis-road01/photos.png` tests the tunnel, brake lights, wet surface, menu and highway. `ibis-white03/check.png` isolates the intakes, wheel openings and lamp surrounds in strip light.
* `touring02/stand.jpg` and `touring02/detail.jpg` compare the street and Touring sets under strip lights. Each Touring set uses three submissions. Aster adds 2,860 triangles and Ibis adds 3,100, replacing the existing wing and its submissions. `touring-road01/review.jpg` checks both cars in the workshop, in traffic and under braking.
* `wiper02/sheet.jpg` shows the rear blade moving over the heater grid and the clean arc that gradually gathers fresh droplets. The mechanism moves 255 vertices within the existing trim mesh. A 60 Hz pass started outdoors, entered cover, returned to park and stayed parked for another cycle. Aster position samples stayed at least .437 mm above the analytical glass surface. `switch06/rain-1.57.jpg` is the full travel pose in wet chase.
* `plume03/sheet.jpg` compares the heat and ignition stages at each outlet on all three cars. Both exhausts on the Ibis render as two instances in one submission and have a separate eddy phase. The Tobi plume scales with its smaller pipe. On each model a separate simulated throttle lift also triggered a flash.
* `chase11/counts.json` compares 84 full and trimmed view pairs across all three models, with straight driving, extreme steering, steep underbody angles and a bright backdrop to reveal leaks. All 42 reflected pairs matched exactly. One pixel, on an Ibis deck, differed by 13 levels out of 255. Every other pixel stayed within 12 levels.
* `switch06/results.json` compares twelve live road, ghost and menu views with and without the shorter triangle runs, using Touring aero, worn paint, warm brakes, moving wheels and optional hardware. Their 1152 × 648 frames matched exactly. At 45 m/s both chase cameras saved 52,037 triangles on the Aster, 51,929 on the Ibis and 30,228 on the Tobi. Counts include the reflected view. Nine successive swaps held 118–121 geometries depending on model, 29 textures and 33 shader programs, then returned to zero. Seeking through three wear poses returned each car to a pixel-identical frame.
* `articulation01/sheet.jpg` caught a tyre crossing a fender during simultaneous steering, dive and roll. `articulation02/check.json` and `articulation-slow/check.json` test 100 poses per model at 44 m/s and at rest. The revised camber curve, steering rack and progressive bump stops kept each sampled tyre inside its fender return. The worst contact height error was 0.11 mm on a level test surface.
* `thermal02/hard-stop.mp4` follows an 80 m/s stop on each car, with original paint, level-three hardware and cleared roads. The stops took 4.73, 4.40 and 4.125 seconds in Drive. Each is condensed to two seconds including the final 34 simulation ticks at rest. All 180 frames match a fresh tape seek for the speed, distance, front heat and four wheel angles. The 1280 × 720 silent clip runs at 30 Hz. `thermal02/proof.jpg` shows start, mid-stop and end poses sampled from the decoded stream.
* `atelier02/atelier-three.mp4` adds the Citrus Tobi and a Porcelain Touring build to the original comparison. `film-three-proof.jpg` in the same folder shows the twenty-four start, change and end frames decoded from the 12 s silent film. Camera azimuth, pitch and range match at every one of the 120 corresponding frame positions. The file contains 360 H.264 frames at 30 Hz. It retains the original Aster and Ibis frames and adds the Tobi under its own workshop lighting.
* `atelier02/atelier.mp4` and `atelier02/board.jpg` show four matched camera moves in the workshop. The 1280 × 720 silent clip has 240 frames at 30 Hz. Each pass changes from the showroom finish to Touring with all three upgrades and Works graphics. The Aster uses Porcelain and Racing red. The Ibis uses Kelp and Porcelain. The cameras move through identical positions at the same frame numbers on each car. The dashboard and menus stay outside the capture.
* `motion01/near.mp4` shows the van pass, lift, tunnel entry and boost shift. This is a deterministic 60 Hz capture with simulated throttle and steering, separate from the live game UI. The development runs used a muted hardware-accelerated browser. They establish camera and material behaviour only on the tested desktop GPU. Mobile framing was also checked in narrow browser viewports.
