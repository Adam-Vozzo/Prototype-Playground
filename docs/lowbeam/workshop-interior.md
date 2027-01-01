# Bay 06 on foot

These changes belong to the [existing inspection hall](workshop.md). The highway workshop is a separate location. The [model library](asset-library.md) identifies the service lane as WS-01 to WS-03, the benches as WS-04 and WS-05, the locker and dispenser as WS-09 and WS-10, and the loaded pallets as WS-14.

## Approach and fit

Keep the bright car and the dark sea visible on opposite approaches. From the rear quarter, follow the orange hose onto the pad. Walk past the creeper toward the 06 stencil. The blue and cream service bottles separate the bench from the ramp. Turn left for the exhausts and paint counter, right for the locker. The office glass, illuminated cans and open shutter mark the return route.

The original North Quay fixture elevations, the WS-04 and WS-05 archive views and the parking photographs from the original workshop study set the scale. For the new hand tools the form references are a gravity-feed body-shop gun with a tapered top cup, a riveted automotive paint deck and a slotted steel key rail. All dimensions below are layout choices for this bay, in metres.

```text
PLAN       ramp  /  06   Power bench    locker       north  z = −10
           gun ┐       ↑      ↑           ↑
        paint ┘    jack     pad   creeper
        tyres        coupe         hose
           office        ↓ machine       ↓ shutter          z = 10
                                 pallet | drum        quay  z = 13.76

PAINT       front               side                   looking down
             ┌──┐               cup                     backboard
             ╰┬─╯                │  hook                ──┬────────
         cap ═╪══◉        wall ├─┴──┐                    gun   lamp
               )╲             │  ╲ │                      fan   /
            trigger            │ hose                   counter lip
          ──────────────── 0.981 worktop ──────────────────────────

LOCKER      front, 0.49 clear    side            MACHINE          side
        ┌────────────────┐     shelf ──┐         lamp      glass │
 1.428  ├────────────────┤        rail ├┐         air gap         │
        │  ○    ○    ○   │      jacket│○          sample         │
        │ 01   02   03   │        key │╵          foot ═══ shelf │
        │   jacket       │
```

Keep the gun clear of the existing cabinet and lamp. Carry its weight through a holder to the steel, put the swatches within reach and terminate both welding leads. Hang the three sets of keys from the front edge of the shelf so the coat, open return and latch still read from either side. Look behind the machine at crouch height. Check the pallet from the lane, then turn back from the mooring chain. Leave the handoff on the drum lid, away from the bung.

The power counter has a loose brake disc. Use the front wheel's concentric casting and track as the reference for the turned lips. Retain the 288 mm disc diameter already on the counter. The original solid stub hides the reason for the part. At eye height the bore and five fastener holes should read through the top. From the side a shadowed vent separates the two plates. Ground the bottom plate, socket rail, vice and tray on the same steel sheet.

```text
DISC      top                half section, millimetres
             •                bore  stud hole  turned shoulder
         •   ○   •      +68     │─────┐ ┌─────┐
                                │     └─┘     │
           •   •        +27                   └─────────────────┐
         Ø 288          +09                    ┌──────────────┘ │
  counter y = 0.978      0  ───────────────────┴────────────────┴──
```

## Lighting and surfaces

The [Afterlight walkthrough](https://developers.openai.com/blog/building-afterlight-with-astra) informed the comparison method. Hold the camera, film and light sources fixed to judge where an object touches its support. Then move the eye across a reflection to check that it follows the surface.

- The original lightmap supplies the colour of the light under each task lamp. The two workstations sample the steel just in front of the tools to estimate fill on the lower pegboard, tool undersides and leading drawer edges. The reflected eye ray samples that station's pegboard before fading back to the room probe. These local reflections reproduce the broad light and shadow on the sheet. They cannot resolve individual tools.
- A single red channel records the nearest low surfaces on the slab and the two counters. A projection away from each task tube adds small shadows behind the spanners and drivers. The sharper mip carries the contact and the broader mip softens its edge. Applying both after the specular contribution keeps a lamp reflection from shining through the foot of a tool.
- The slab still uses the live reflected scene. Oil follows worn tracks, stops at the drains and leaves the paint and cracks relatively dry. Smear and brush direction affect the counter's roughness. Cast parts reflect a wider strip than milled fittings. The rubber leads retain their section count and now interpolate their normals around bends.
- The eighteen printed samples share the two existing lit shelves in walk, photo and inspection views. Each foot meets the shelf, with at least 12 mm to the light above. The wall cutaway also hides the samples when it hides their cabinet. The outlet sits below the office window. On the quay the drum moves 320 mm toward the open berth. The order, landing shadow and sound meet at (2.024, 0.865, 13.716).

## Model and bake

`hall.model().faces` is the writable chart list. The simple disc and can silhouettes remain there as bake casters. They never enter a render batch. The mounted hardware in `fixtures` reads single samples projected onto its support after packing. The floor resolver sees the original broad shapes. This lets the new hardware share the detail batch and keeps the checked-in irradiance texture usable. The old bake still contains the broad shadow at the original drum position. A short radial falloff grounds the new rim on the quay.

The contact texture is constructed once at workshop creation from the same faces as the room and released with it. The first 1,536 rows cover 20 × 20 m at 13 mm per texel. The bottom strip covers the counters and boards at 6.25 mm per texel. R8 at 1,536 × 2,048 uses 3 MiB of source pixels and about 4 MiB with GPU mipmaps. The room loads the existing five images and uses the existing mirror pass.

The model comparison found the same 37,388 charts at the same locations and sizes in the 2,048 × 866 atlas. All 3,003 mounted faces sample inside their supports. The 900 caster faces stay out of the room batches. The drum's widest ring clears the deck by 40 mm, the nearest pallet runner by 71 mm and the carton by 111 mm. The ends of the vending cable meet within 0.13 mm.

## Fixed views

Use the stock Aster with the hood and doors shut. Hold grain time and the fans still between captures. Compare at 1,280 × 720, 59° vertical field of view, default exposure and the walking film settings. Coordinates are world X, Y, Z in metres.

| View | Eye | Aim | Inspect |
| --- | --- | --- | --- |
| Power bench | 1.37, 1.61, −7.35 | 1.37, 1.18, −9.5 | Drawer fronts and shadows behind spanners |
| Brake disc | 2.42, 1.61, −8.57 | 1.73, 1, −9.45 | Lip, vents and holes |
| Service tools | 3.12, 0.78, 2.39 | 2.984, 0.09, 1.342 | Hose contact and couplings |
| Oil | 2.61, 1.61, 5.51 | 0.11, 0.56, −0.3 | Repeat 0.46 m either side for moving glints |
| Paint | −7.13, 1.61, −2.49 | −9.19, 1.18, −2.64 | Gun silhouette and samples |
| Keys | 6.83, 1.61, −7.96 | 6.795, 1.278, −9.404 | Numbered tags over the jacket |
| Dispenser | −0.185, 1.61, 8.42 | 0.114, 1.19, 8.954 | One printed register, no caps above the labels |
| Mains | −1.382, 0.78, 8.791 | −1.025, 0.254, 9.836 | Low lead turning into the wall plug |
| Quay | 3.672, 1.61, 13.91 | 1.62, 0.59, 13.23 | Daylight between the drum and the load |
