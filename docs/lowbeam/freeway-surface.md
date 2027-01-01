# Freeway deck

The driver should be able to pick the left or right opening before the lane line becomes a hatched median. The brightest small shapes belong to fittings and the divider. The skyline should show through the handrails and the car should break up the reflections.

## Fit study

The [Tokyo Harbor Tunnel installation](https://www.eye.co.jp/projects/examples/detail/id/t32/cid/3/sid/0/) gives a useful reference for the dark ceiling, trays and paired luminaires. The [Shutoko driving guide](https://www.shutoko.jp/lang/driving/howto/) gives the junction context. The existing Lantern Bridge chase view sets the game scale. All geometry, markings and lighting here are drawn in the engine. The expressway has its own fixture profile, local palettes and dimensions.

```
Plan, traffic travelling up            Cross section, 9.6 m seal

   ||   ||       ||   ||                  canopy / duct
    \\   \\     //   //                  ____          ____
     \\   \\[B]//   //            8 m   |  ▾            ▾  |
      |   | V |   |              6 m    |   ╲________╱   |
      |   | V |   |              4 m    |    |      |    |  tunnel option
      |   | V |   |              1 m    =    |      |    =
      |   |/ \|   |              0 m    ╞═╤══════╤═════╤═╡
      | ↖   |   ↗ |            −1.25 m  └─┴──────┴─────┴─┘
      |     :     |                     −4.8     0    +4.8
      |    [A]    |                        support head

A looking in                 B looking back          Side view
     ▾      ▾                     ▾       ▾          glass ⊏════╲
  ╲    ___    ╱                 ╲    |    ╱                     │ taper
   ╲  |Λ Λ|  ╱                   ╲   :   ╱            ═╤════╤═══╪═ rail
    ╲  ╱ ╲  ╱                     ╲  :  ╱             ▒┴════┴═══╧═ curb
     ╲  V  ╱                       ╲ : ╱              ░▒▒▒▒▒▒▒▒▒▒▒ fascia
```

The first 17 m of adjoining single lanes share a seam. Carry the outside barriers across that seam and keep the painted gore flush until a cushion fits between the diverging edges. Reverse that construction at a merge. Check B looking down at the nose and back through the opening for a missing wedge. Check a tunnel from the rear as well as the front, including the attachment of the light to the tray and the contact of the collar with the road slab.

The old harbour mesh writer bakes the harbour route into every vertex. Reuse the game's gravel texture, headlights, fog and depth reflection pass. Build new local sections for the branching layout so the nearest rail and light can also be used on the opposite side, on a grade and on the narrow ramps.

## Road construction

The mesh uses the layout's local metres, right and up vectors and actual half-width. An exterior lane starts 2.4 m from the centre of the common road. For the next 86 m its new carriageway is 4.8 m across. It widens to 9.6 m by metre 190. The crossing paint ends in a paired line. Its chevrons and the apron between the two surveyed inner edges share one transverse distance, so a stripe has a single point even if the two curves have different radii.

One of the two ramp tiles carries the full join, including a bottom and an end face. The divider starts at 60 m. Its six-cell impact cushion projects back to 56.94 m, matching the 57 m collision station. The inside rail starts at the divider while the outside rail continues through the entire junction. A merge has the same construction reversed. The bottom of the box girder is 1.25 m below the wearing course.

The running side of the parapet carries two folded beams, clamp plates, amber and red edge reflectors, a curb and a grated gutter. The wind fence bolts to the inboard beam, leaving the outside free for the pole foot. Pressed panels close the lower part of the fence on freight roads. The open bridge sections preserve the view through the rails.

## Night Owl forecourts

Each of the 26 directional service bays adds width on the left. The normal traffic lanes retain their centres at ±2.4 m. The extra seal follows `fuelWidth(link.id, s)` for 160 m on each side of the site. A 108 m flare opens onto 104 m of constant width. The outside edge reaches x = −16 m. The left girder edge, gutter, reflector posts, wire screen, mast feet and lamp heads follow that edge. The 104 m centred on the pump has no left-hand masts.

The broken shoulder line and two arrows lead into and out of the bay. A hatched strip separates the standing area from through traffic. The ochre and ivory owl faces the arriving driver, followed by corner marks and a stop bar. The centre of the box is x = −9.2 m at the site. Aligned with the steering path, the damp tyre tracks peel off the main road and cross a lighter jointed slab beneath the canopy.

The wider road uses nine short spans with six additional transverse samples. All eleven samples per row fit the same allocation as a normal span. A second set of coordinates for the reflection pass covers the apron. Paint, joints and grain use actual road metres across both pours.

## Lighting and cover

Exterior lights alternate sides at 8.04 m, except for the common throat and service areas. Each light has one surveyed position and colour. The lamp head, halo, pool, wet reflection and source exposed to the car all use that same position. The carriageway changes between sodium, cool white and mixed replacement bulbs. The lighting query includes other links on the same level, so both sides of an opening share a pool. Height and beam tests prevent a road from lighting a second deck underneath it.

The station model carries the canopy fittings. The surface places two seven-light rows at 4.48 m, from 12 m before the site to 12 m beyond, every 4 m. The warm row at x = −9.1 m uses power 26 per head. The mint row at x = −11.75 m uses 18. The positions come from the link survey at each head. Their pools, reflections and the nearest lights for the car use the same emitters. These heads do not reserve separate gantry positions.

The three pump islands, four column feet, tyre trolley, booth and totem have short contact shadows in the pavement shader. The shadows follow the clipped corners of the concrete plinths and fade at a distance. The driver can read the standing lane even where the canopy itself is too high to fit in the shot.

The cold tiled Glass Mile has a chamfered cut-and-cover ceiling. Kiln Cut, Freight Loop and the northern cape use a higher ribbed vault with pipework. The two linings fit a common 7.53 m portal envelope and hang their twin tubes at 5.51 m. The tile glaze follows the actual spacing between pairs of lamps. Cabinet doors sit between ribs, above the shoulder. Both mouths have a return face and a sill that meets the projecting barrier.

`prepareSurface()` populates the per-link plans. Signs use `lampStations(link)` in local metres to avoid mounting a gantry through a pole. Each call to `createSurface(scene, grain)` owns its view-dependent buffers and reflection target. Call `update(view, camera)` after the camera matrices are current and before reading `lights`. The list is sorted by distance to the car, with a 46 m limit.

Pass the same list of visible traffic to `surface.setFleet(visible)` and the fleet renderer after visibility and camera fades are computed. Rear lamps leave a pair of warm red marks on the wet surface, growing under braking. They use the car's actual orientation and a vertical tolerance of 1.1 m. The fleet owns the contact patch.

The film uses `glaze.draw` for the nearby wet deck. Fast quality retains highlights from actual lamps with the reflection pass disabled. `dispose()` detaches the whole group and releases its GPU resources. The caller owns the shared grain texture.

## Streaming

A 360 m grid indexes the whole road network. The renderer retains all directions for the rear glass within 365 m of a span and tests the main camera frustum farther out. The search radius is 1,300 m. A swept margin covers small changes of pose between selections. Distances are clamped at zero when the camera is inside a span's bounding sphere.

Each selected span owns a reusable slot. Each slot has a line in a floating-point texture with up to 64 surveyed stations. Four numbers place a copy of a fitting using two station addresses, a side and a direction. The pavement uses indexed triangles and the same station breaks as both sides of the girder. Changing detail alters the selected indices and fitting addresses. Shared throats keep the full set of stations. A change of camera selects ground in world space, including flyovers unrelated to the driver's route.

## Baseline review of the original carriageway

The weakest early shot was the view down the first fork. The first pass drew two independent sets of stripes, with a double point where the two lane edges diverged. Measuring both halves from the same surveyed gap made the point continuous. The corresponding low shot from behind the cushion caught open rail ends. Those now have a cap and a backed impact assembly. The reverse view below the deck caught the headlights shining through the slab. That face now receives only indirect light.

A close shoulder view also caught the nearest span disappearing whenever the eye was inside its bounding sphere. The corrected selection keeps a distance of zero for that span. The rail and its wire can be followed from the near post into the bend. A camera aimed up from the gutter checks the pole base, brace and lamp housing. The tunnel check includes both mouths, the underside of a light cassette, a fire cabinet and the change from cool ceramic walls to the freight vault.

The 54-link layout measured about 146 km at review. A private geometry sweep covered 407 camera positions, including all 36 junctions, 16 tunnel mouths, all links in reverse and both levels of 15 stacked crossings. The smallest centreline height difference at those crossings was 20.70 m. All sample cameras had nearby rails and emitters. No lamp from the other level entered the car lighting list. The sibling edges were level through all 36 painted aprons. Their narrowest opening at the divider was 1.43 m.

At Market Slip the entry view includes the sign reflected in the shoulder. The lower camera sees the owl and the stopping marks in sequence. The reverse shot looks back along the inner edge of the hatch and catches the reflection of the pump. The first pass used a plain owl head. The final marking borrows the angular wings, ivory face and ochre pupils of the sign above the driver.

All 182 forecourt emitters appeared in the local lighting queries. Comparing the near mesh against the extra road width at 14,742 samples along the flares and standing areas gave a maximum difference of 4.65 mm. The minimum distance from the marked path to the left driving limit was 2.25 m beside the pump. The local light positions differed from the glass on the rigid canopy by at most 2.51 mm along the lane and 3.34 mm in height. The outer canopy corner stood 0.76 m inside the road edge. Low views along the outside of Market Slip confirmed that the additional girders and wider pier heads carry the new slab. The close views of both end pumps and the tyre trolley showed contact with the concrete at their feet.

The busiest sampled view used 23 surface draws and 132,342 triangles before post-processing. At most 95 spans were live in the sweep. The conservative all-directions allocation allowed 253. Geometry attributes, indices and the station texture together occupied 7.66 MiB of typed arrays. This excludes scene objects, driver copies, the shared grain map and screen-size reflection buffers.

The shared game renderer was checked with the original harbour, then North Quay, the right-hand exit and Glass Mile. The first fork separates the warmer industrial lights on the left from the cool white approach on the right. A second test held the camera and scene fixed on the North Quay underpass and switched a pair of brake lights between the two elevations. The upper pair changed zero red-channel values in the lower 56% of the image. On the lower road the same pair left two visible streaks. The sedan and truck shots confirmed the difference in lamp spacing.

The Fast check in the game covered North Quay and the lowest crossing from the chase camera, cockpit with mirrors, reverse chase, bonnet and a three-quarter photo. The surface used 13 to 17 draws in those views. The mirrors retained the road behind the car. The rails frame the car in the photograph. A further game pass at Market Slip covered the approach, turn, line-up, stop, reverse view and return arrow. Those six views used 16 to 17 surface draws. In close views the canopy pools and headlights together could bleach out the amber paint. Reducing the diffuse contribution of the overlapping lights and tinting the reflected headlight beam restored the colour.

Portrait tests covered dry and wet pavement, the first split and exit, the lit tunnel and the Night Owl approach, stop and return. Fast and High both kept the stopping marks visible. A camera sweep every 32 m checked 4,590 poses and 3,996 rear sightlines. A further 2,067 poses covered all 13 service lanes at 2 m intervals. These were automated checks on desktop Chromium using Direct3D 11. Phone frame rates and a human driving assessment remain open.

## Fittings at driving height

The lower view through a side window showed a square peg in the rail, no joint in the upper return and a patch of black stripes for a drain. At the split the six blocks shared a flat lid. Inside Kiln Cut the cabinet was a red slab and the mouth of the tunnel a blank concrete ring. The Tokyo Harbor Tunnel installation above establishes the layered overhead services. Keep the heated freight bores distinct from the cool tiled gallery. All dimensions below are for the game's own parts.

~~~
North Quay plan along the left edge             Section through a shoe, looking ahead
 road side       A →        B ←                  mesh
      amber lens    jaw   lens                     │      mast
    ──────◀─────────┬────────▷────  cap      1.05 ┌┴──┐    ║
    ──────────────[ • • ]─────────  folds         └─┬─┘    ║
                    ┴                         .89  ∕│      ║
       mast foot                            .79  •〉│      ║
                                             .67  ╰┴══╤═══╩═╗
A at the joint                B from outside .55 ▷┓  ╱       ║  .48 out
 ═══════╤══╤════               ═════╤══════        └─╱        ║
 ───────┼••┼────               ────┬┴┬─────    0  ┅┅┅│________║
   ◀    └──┘                    ___┴─┴_____         edge
~~~

The zinc saddle crosses the folded steel and clamps to the back post. The amber lens faces the approach, its reverse faces the mirror. A car can pass either side of the fork cushion. The curb carries the front skid, the lid seams meet the energy cells and the arrow sits ahead of its struts. Retain the 57 m contact station and the 1.43 m minimum gap. Check both approaches, then look down at the installed cushion from above the left lane.

~~~
Kiln Cut, entering at A                     Looking back towards A
         ____crown____                            ____  ____
       /  ║          ║  \                        /  ▥    ▥  \
      /   ◎   ▤▤▤▤   ◎   \   twin bells        /  ◎  ═══  ◎  \
     | ▾                ▾ |   tubes           | ▾            ▾ |
     ║ [▣]        [ ]     ║   hose reel       ║    [ ]     [▣] ║
     ╚═╤═════car═══════╤══╝                   ╚══╤══════════╤══╝
       −4.8    0     +4.8
Plan, ↑ travel                            Section along a fan
       ║ ║       ║ ║   B                         roof
     ══╪═╪═══════╪═╪══ rib                  ───╦━━━━━━╦───
       ║ ║  ▤ ▤  ║ ║                        ╭──╩──────╩──╮
       ║ ║  ▤ ▤  ║ ║               5.91 m   │ ↷───●───↶ │
     ══╪═╪═══════╪═╪══ rib                  ╰────────────╯
       ║ ║       ║ ║   A                    clear above lamp line
~~~

Leave the twin light rows on their surveyed centres. The flat bore takes a shallow extract register. The higher freight crown takes round fans on saddles between two ribs. Both mouths need a deep lip that reads against the sky without adding a new traffic signal. Check both ends of an installed barrel and its gap to the ribs, then the same fittings from both seats. Keep the wall colour and centre of the bright lamps clear of the cabinet hardware.

### Installed details

At North Quay the lamps now catch zinc saddle plates on alternate shoes. Each plate wraps around both folds of the guard, with four hex heads, a cap clamp and a return on the far side. The reflector has two faces under a pressed hood. Dark runnels follow the shoes and shutter ties interrupt the concrete. Framed gullies follow the widened left shoulder at each service bay. On the pavement, a pair of bolt rows now follows each finger joint at 54 m intervals. The joints interrupt the white paint. Short patches of new asphalt vary between wheel tracks. The existing tyre shadows, brake reflections and Night Owl markings use the same paths as before.

At the 57 m divider the six sliding cells have independent lids, guide channels and a central skid keyed into the end block. Two round amber reflectors sit above the sign. In the tunnels, two rows of unchanged lamps frame a louvred trunk in Glass Mile and twin fans in the higher Kiln Cut vault. The view back through each mouth shows a second rim. The emergency cabinet now has a raised reel, hinges, pull, vents and a conduit.

The deck still shares one station atlas. The renderer selects rigid fittings by the distance to their station so a long piece of road approaching the eye need not bring every bolt into view at once. Continuous folded sections still change detail together. `deck.ts` places the parts. `stock.ts` supplies the circular sections, fasteners and instance buffers. `sections.ts` and `tunnels.ts` define their profiles. `paint.ts` and `shade.ts` handle the road and metal finishes.

Review the guard at link 0 near 106 m, the fork at link 1 near 55 m, the first ceiling register at link 2 near 422 m and the paired fans at link 4 near 1,893 m. The local gallery uses RD-15, RD-18 and RD-22 through RD-30 for these views.


### Fitting checks

A contact check at 0.42 mm tolerance caught a gap below the central skid and two shallow lenses without a return to their hood. With those corrected, all eight fitting assemblies formed connected meshes. The same test caught a deliberately detached bracket. The sweep of 123 covered bays and 246 cabinet positions found a minimum 5.49 m below the new extract equipment. Its lowest point stays 22 mm above the lowest lamp part, at least 0.88 m sideways from the lamps and 3.86 m along the road from the nearest rib. Every cabinet clears its nearest rib by at least 1.21 m.

Across 22 fixed High views the surface averaged 68,851 triangles, up from 64,014. The peak rose from 127,766 to 131,514 and from 23 draws to 25. The isolated layer took 0.107 ms median and 0.317 ms at the 95th percentile on a shared RTX 4090. These 66 samples used six renders apiece into a 1,280 × 720 half-float target in Chromium on ANGLE Direct3D 11. Scheduling varied between passes, so the timings describe this run only.

The wet game render covered 18 views including a reverse through Kiln Cut, the bonnet at the first divider, the cockpit inside Glass Mile, a pass through Lantern Bridge and a return to Market Slip. Eight mirror views with the in-game projection matched a direct rear selection pixel for pixel. Disposal cleared both freeway layers and left the shared texture with its owner.

The 407-camera survey reached 25 surface draws and 133,930 triangles. Its peak of 95 live tiles fits the allocation of 253. Typed geometry, indices and station data totalled 7.94 MiB. The review included 54 routes, 36 throats, 16 tunnel mouths and all 13 forecourts. A phone and a human pass at speed are still needed to judge the timing of the joint glints, lamp rhythm and lane changes.

## Paired carriageways

The two decks share individual longitudinal stations on the survey, measured in opposite directions. On a bend the outer arc is longer. Match a section with `backStation` and take the direction, width and grade from each road's own frame.

~~~
Quay Line plan, looking north along the established increasing station
   west                                              east
   mesh   drive  pass   right     right    pass  drive   mesh
    ║      ↑      ↑      │         │        ↓      ↓      ║
    ║      ↑   ┊  ↑      │         │        ↓   ┊  ↓      ║
  −4.8   −2.4   +2.4   +4.8      +6.6     +9.0  +13.8  +16.2
    ╚══════ 9.6 m ═══════╝  1.8 m  ╚═══════ 9.6 m ════════╝

At the first Y the two ways across the junction occupy separate levels
        ↖    ↗         ↘   ↙             section across flyover
         ╲  ╱           ╲ ╱                 ↘ deck
          ↑              ↓            ╚══════════╝
                                               ↑   ↑
                                         ╚════════════╝
~~~

At the common section, check the fork in both directions and the merge in the mirrors. Keep the tall screen outside the paired roadway so both streams of lights can be seen above the low median rails. Place the vehicle lighting and wall wash on the appropriate carriageway, especially inside the twin bores. At a service stop the left edge remains the outer edge of each road.

Both roads in `allLinks` use their own surveyed stations, split and merge order, enclosure and width. Mesh bins and the lamp field cover both roads together. The far carriageway drops its smallest fittings sooner on Fast and High. The 11.4 m between centrelines leaves room for two 5.65 m inner jambs. The outer faces of the lining sit at 5.56 m. Light from the neighbouring bore or an opposite canopy cannot reach the car inside a tunnel. Outdoors the median reduces the opposite side's contribution to the asphalt and wet highlights.

A stop at `placeSite(id)` has its own 232 m apron. The road eases out over 68 m, maintains the full 11.2 m extension from 48 m before the site to 49 m beyond it, then returns over 67 m. The four cuts match `vergeWidth(id,s)`. Links with fuel and another destination receive two independent pours. The main carriageway keeps a broken white edge at these pull-offs. Each stop supplies its arrows and parking marks. Keep left poles and sign posts away from the approach, especially at Bay 06 on links 0 and 54.

The paired survey covered 291.90 km of directed travel, 108 links and 72 throat ends. A 946-view check measured a maximum join error below 0.001 mm, no borrowed lights across the 96 vertical crossings and no missing light lists. All 247 tunnel bays and 494 cabinet positions retained at least 5.49 m over the lanes. The 26 fuel aprons stayed within 4.65 mm of the continuous width at their closest detail level. The busiest view used 209 of 526 tile slots. Peak draw count was 26.

The full-game wet drive included both roads under the X5 flyover, the Glass Mile and Kiln Cut portals, the single-lane return at Old Customs, two shared bridge spans and bumper and cockpit views. An isolated 44-camera High test at 1280 × 720 on a desktop RTX 4090 measured 0.33 ms median surface time. All 16 main-camera versus mirror selections produced identical pixels in the 244 m mirror projection. Surface and bridge groups both detached with zero geometries or textures after disposal.

### Low-eye visibility and covered roads

On level paired stretches, each inside concrete barrier carries a folded rain cap at 686 mm. The two caps leave the oncoming dipped beams visible above the reflectors. A grade difference above 1.25 m, an exposed single-lane split or a covered section keeps the full 1.05 m rail. The outer guard stays at full height. For the sightline check use an eye at x = 2.4 m and h = 1.19 m on link 58 at 1,778.54 m or link 83 at 844.13 m. With the opposing estate 29 m ahead, the bottom of each headlamp clears the median.

Bay 06 and Overlook 07 use two ceiling rows at x = −8.55 m and −12.55 m, height 4.56 m. The first light sits 17.5 m before the midpoint. The last sits 17.5 m beyond it. The paved floor has a vertex under each batten at the nearest detail level. The car lighting, rain streaks and colour baked into the floor use the same 16 sources. The garage combines ivory and pale cyan. The meet combines a cool inner strip with an apricot outer strip. The floor paint belongs to the stop.

The pavement and screen-space glaze share `surface/moisture.ts`. Inside a tunnel, the reserved gap channel in `mark.x` carries negative metres of cover. A short, uneven wet edge leads to longer wheel traces and beads at the gutter. The exit transition is shorter in the direction of travel. The shutter and wall dimensions govern the same transition at a roofed stop. An exposed forecourt keeps its own paint and track shape. Each pass samples the same four grain layers using the actual lateral metres of the second pour, including its wet reflection. The mountain pass omits the optional material and retains its existing trail profile.

At fixed exposure 0.85, the covered-road check paired Glass Mile and Kiln Cut at the portal and inside each bore, both garage approaches and both meet bays. It exercised dry, 79% and full rain on Ultra. The two medians were also compared in rain, for 68 frames in all. The road remained wet before the portal. In the deep orange bore the sampled pavement stayed within 1.3 display levels of its dry mean even at full rain. The 64 roof lights all matched the corresponding road samples. The test finished with no GL errors and released all geometry and texture allocations. This was a desktop check at 864 × 486.
