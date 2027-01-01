# Bay 06 on Quay Line

A lift of the striped bottom bar reveals a second pool of street light, forty-one metres away. Slow between the benches to tune the car or drive right through.

## Fit study

The compact roll, wide bottom bar and flared rail mouths in [Cornell’s installed service door and section](https://www.cornelliron.com/docs/default-source/1v-data-sheets/feature-sheets/cornell/fs_rolling_door.pdf#page=2) give the gate depth in the last few metres. Hide its weather hood behind an illuminated lintel and expose the coil on the dry side. The [inspection room](workshop.md) supplies the cream stencil, oxide-orange chevrons, blue-green steel and paired fluorescent tubes. Keep the big number and the two clearance signals readable against a quiet roof. All graphics and surfaces are made in the game.

The [forecourt kit](../../src/prototypes/lowbeam/freeway/stations/stock.ts) builds capped pipes, folded panels, labels and a detail range in one batch. Bay 06 uses its fittings and the shared road headlamps. The shutter needs enough room above the opening to wind onto a real axle.

```text
PLAN    increasing station →                       A looks in, D looks back
 x −15.20   ┌─ rack ─┬─ reel ─┬ works ─┬─ 06 ─┬─ bench ─┬─ stores ─┐
   −14.70   ╞                                                      ╡
            ║       B →                 ┌─────┐                    ║
   −10.55 A→║                           │ car →    C →             ║← D
            ║                           └─────┘                    ║
    −6.70   ╞                                                      ╡
    −6.15   └─── windows ─────┴ lockers ┴ drawers ┴─── windows ────┘
          −20.50                     s = 120 m                    +20.50
                  through lanes →      E ↖

SECTION ACROSS THE ROAD                            SECTION ALONG THE GUIDE
              roof vent                               weather    dry side
                ┌───┐                                   cap ┌────────────┐
     ┌──────────┴───┴──────────┐                            │       ___  │
     ├═════════════════════════┤                       sign │     ╱ ╭─╮╲ │
     │    ╨╨            ╨╨     │  paired lamps              │    │  ╰─╯│ │
     │                         │                       seal └──┐ ║╲___╱  │
     │                         │  4.22 m clear when open       │ ║ guide
     ▓        ╭─────╮          ▒                               │ ║
     ▓       ┌┴─────┴┐         ▒  1.82 m wide Ibis             │ ║
     ▓       └●─────●┘         ▓                               │ ▀ rubber
─────┴─────────────────────────┴────                      ─────┴─────────────

APPROACH    cold steel + orange mark             FROM INSIDE    edge of coil
 ╔═══════════════════════════════╗                  ┌─────────────────────┐
 ║  ≫  BAY 06          GARAGE    ║                  ├─◉═════════════════◉─┤
 ╠╤─────────────────────────────╤╣                ╱ │ ─────────────────── │ ╲
 ║│ ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬ │║               │ ●      · lamps ·      ● │
 ◇│      SHIOHAMA     06        │◇               │ ║      ╱  road  ╲     ║ │
 ╫└═════════════════════════════┘╫               │ ║     ╱          ╲    ║ │
 ╫    ╲________ lit lane ____╱   ╫               │ ║    ╱            ╲   ║ │
```

The revealing view is B at eye height looking along the inner cheek. Check that the slats enter between the rails, the bearing is fixed to the post and light reaches the road from the open side of the lamp. D checks the second face and the sign orientation. At E the street-side sill must explain what stopped the car even where the driver can see through the building.

## On the road

The [two garage sites](../../src/prototypes/lowbeam/freeway/service-sites.ts) have different grades. Each starts at local station 99.5 m and ends at 140.5 m. At installation, [the freeway layer](../../src/prototypes/lowbeam/freeway/workshop/index.ts) maps each joint through the road’s `at` function. Local X increases with traffic, Y is height above the deck and positive Z points back towards the motorway from the building centre at road x = −10.675 m. The stopping line is centred on the car at road x = −10.55 m.

The [door rig](../../src/prototypes/lowbeam/freeway/workshop/shutter.ts) uses the same [simulation value](../../src/prototypes/lowbeam/freeway/visit.ts) for both doors on the active link. The other building stays shut. Each curtain has a 160 mm bottom rail and 39 articulated steel sections on a 125 mm pitch. The outside face carries one stencil split across the moving sections. Its worn safety band goes up with the rubber seal. The two guides flare above the fully raised bar. Each pin follows its neighbour onto a spiral that adds 36 mm of radius per turn. The inner end stays on the spindle. A narrow clamp rotates with it. Only the leading portion of the position buffer changes on travel.

The amber and mint lenses on each post switch when the opening reaches 1.96 m, the same threshold the bumper check uses. This is vertical clearance. The car still needs to line up between the posts. Replays and paused photos read the position directly, without advancing a separate clock.

The [hall](../../src/prototypes/lowbeam/freeway/workshop/hall.ts) has a low crash wall under open louvred windows on the traffic side. Look through them to see the [tool stations](../../src/prototypes/lowbeam/freeway/workshop/equipment.ts). Coming from the low station numbers, the first rack holds loose tyres and mounted wheels. An air gauge taps the hose reel above a hanging impact wrench. Past the big number, a bench lamp picks out nine spanners, the vice handle and a row of sockets with one missing. A rag hangs over the tray lip. Stock shelves stand by the far exit. Both ends have red fire hose cabinets with brass nozzles in clips. Steel lockers and tool drawers line the other side.

Follow the [overhead lines](../../src/prototypes/lowbeam/freeway/workshop/services.ts) to the compressed air valve, gauge and work lights. The two faces of the clock on the centre beam read 02:04, the time on the office clock in the inspection room. A pair of extractors sit behind the inclined blades on the street side. The rear wall has downpipes and a second bank of vents.

Each lamp on the [road lighting plan](../../src/prototypes/lowbeam/freeway/surface/plan.ts) sits between two real tubes. The glass, reflectors, hangers and transverse beams belong to the hall. The apron, parking marks, pavement reflections and lighting on the car belong to the road. The [material](../../src/prototypes/lowbeam/freeway/workshop/finish.ts) samples the closest strips of both rows and the task lights under the wall cabinets. The wet steel highlight moves with the camera.

At each end of the street wall, one short work strip hangs from the rail below the louvres. The fitting sits 18.306 m from the bay centre at road x = −6.453 m and height 2.674 m. It lights the inside of the jamb and grazes the back of the moving slats. The next windows remain dark. The sill and uprights break the [spill](../../src/prototypes/lowbeam/freeway/workshop/spill.ts) on the hatched apron. This additive light extends from x = −6.15 to −4.864 m, 12 mm above the deck. It has no collision, writes no depth and leaves the underlying lines visible.

The [lettering sheet](../../src/prototypes/lowbeam/freeway/workshop/print.ts) carries the labels, scratches and stencils. During preparation, the near fixtures cast their silhouettes onto two narrow strips at the foot of this sheet. The strips soften shadows where a line or tool sits close to the wall. The cast direction is fixed to the lamps. Moving shutters, cars and their headlights do not alter the wall shadows. This uses the same texture and draw as the signs.

## Verification

The local [film sheet](../../lowbeam.local/workshop-road/isolated/sheet.jpg) and [measurements](../../lowbeam.local/workshop-road/isolated/report.json) use the integrated motorway and game film at 1280 × 720, High, in muted Chromium on D3D11 and an RTX 4090. The private file fixture covered 36 cameras on link 0. Seventeen close views also checked the first intersection against the intended part. Removing one building and reversing the guide camera both invalidated the corresponding check. The workshop TypeScript check passed.

Both eye and aim use metres in the order station relative to 120 m, road x, height above the local deck. The angle is vertical.

| Local capture | Eye | Aim | Field | Lift |
| --- | --- | --- | --- | --- |
| [Entry](../../lowbeam.local/workshop-road/isolated/half.png) | −30, −10.44, 1.19 | −20.5, −10.7, 2.78 | 45° | 49% |
| [Inner cheek](../../lowbeam.local/workshop-road/isolated/head.png) | −17.22, −13.99, 1.49 | −20.007, −12.813, 4.83 | 52° | 75% |
| [Aisle](../../lowbeam.local/workshop-road/isolated/inside.png) | −17, −10.55, 2.19 | 2, −10.55, 0.62 | 55° | 100% |
| [Tools](../../lowbeam.local/workshop-road/isolated/tools.png) | 5, −12.38, 1.49 | 7.5, −15.1, 1.54 | 56° | 100% |
| [Return](../../lowbeam.local/workshop-road/isolated/reverse.jpg) | 33, −6.85, 1.43 | 20.5, −10.55, 2.8 | 43° | 32% |
| [Window](../../lowbeam.local/workshop-road/isolated/lit.jpg) | 13.33, −3.394, 1.327 | 18.82, −6.393, 1.348 | 52° | 44% |

The [first entry view](../../lowbeam.local/workshop-road/pilot/half.jpg) showed bright dashes on the folds. Wrapping each paint strip around the lips removed those flashes at the same camera. The street view was the weakest side. The new warm strip picks out the return beyond the last window. Compare the apron [with light](../../lowbeam.local/workshop-road/isolated/street.jpg) and [without it](../../lowbeam.local/workshop-road/isolated/street-noPool.jpg). The light changed 1,854 pixels by more than four red levels in that frame.

The first clearance check caught a hose cabinet handle 2 mm inside the aisle. With the handle recessed, the nearest low hardware on links 0 and 54 ends at x = −14.7135 and −6.6345 m. Fixed headroom is 4.313 m. The fully raised seal is 4.22 m. Over 101 lift positions per site, the seal tracked the simulation within 0.001 mm and adjacent slat pins met within 0.003 mm. All 280 curtain rays, 96 sign rays and 210 entry cases passed. All 16 lamp centres on each grade matched the road plan within 0.026 mm.

Each visible shell takes one draw with 32,652 near or 9,448 distant triangles. The nearby window spill adds one draw and 32 triangles. Both buildings share one 1280 × 1280 sheet. The combined geometry buffers use 2,822,864 bytes. The layer released its four geometries, three materials and one sheet while leaving the shared grain in place. The film fixture did not time the GPU in isolation.

The current approach, closed, raised, passing and interior views had no non-finite HDR pixels with the workshop either visible or hidden. The archived initial scene timed out on reload, so the source of the earlier black patch remains unconfirmed here. Link 54 was checked geometrically. A human drive on both grades should still judge the lane change, the timing of the clearance cue and the view through the cabin in motion.
