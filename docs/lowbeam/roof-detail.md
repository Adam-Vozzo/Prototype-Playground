# Overlook 07 on foot

Walk between Mako and bay 07, step up to the harbour rail and turn back towards the cars. The wheel is the focal point in the distance. At arm’s length the red light on a kerb, the wear under a tyre and what someone left behind at the railing should explain what happens here at two in the morning.

The review covers OV-01 through OV-04 in the [asset library](asset-library.md). The [Quay Line entrance](overlook-road.md) is a separate place in the driving scene. This work uses the existing harbour Block kit, parking layout, apron maps and mirrored eye. There is no change to the racing route or the people who offer a run.

## Fit study

The high roads in the [Daikoku night photographs](https://www.motor1.com/news/820177/daikoku-japans-famous-car-meet/) curve behind one another on concrete piers. Here one two-way loop frames the wheel. The [Infratec parking block section](https://www.infratec.co.jp/images/contents/catalog-data/1708/22-TK-kei-RC.pdf#page=1) shows the low toe, raked face, flat crown and paired inserts. The game keeps its orange reflectors. The [Afterlight lighting study](https://developers.openai.com/blog/building-afterlight-with-astra) suggests a useful comparison. Hold the camera and exposure fixed to inspect what a lamp does to the surface beside it, then step sideways to check what changes in the reflection.

```
PLAN     +x towards the right, −z towards the wheel        metres, schematic

         Hotels            low return (z ≈ −286)
         ╭─────────────────────────────────────────╮
         │                            ◯            │
         │                          wheel (92, −240)
         ╰───╮                                ╭────╯
       ══════╪════════ main line ═════════════╪══════
             │    −32                +32      │
             │    ┌─────── B ↗ ─────────┐     │
             │    │ udon           Kei  │     │
             ╰╮   │ van  Mako   07      │    ╭╯
              ╰╮  │         A ↑  C ↖    │  ╭─╯
               ╰╮ └─────────── phone ───┘ ╭╯
                ╰────── high bend ────────╯

A  Entry, looking in             B  Near the rail, looking out
    ╲              ◯     ╱             ╲          ◯      ╱
      ╲  07       /│╲  ╱                 ╰──────────────╯
       ║    o         ║                   ╫═══════════╫   1.23
    ╭──┴──╮╱│╲ ╭──────╮                   ╟───────────╢
    ▰─────▰╱ ╲ ▰──────▰                   ╨━━━━━━━━━━━╨   0.42

C  Looking back along bay 07      Section, one fixed stop under the rear lamps
     ┌─────────────┐                       tail   ▄▄▄
     │ ▰    07   ▰ │                       rubber   ╲   crown
     └─▥─────────▥─┘                         ▓▓    ╭──────╮   0.12
      ▱▪──▪▰  ▱▪──▪▰                         ▓▓   ╱ inset ╰┐
     ────────────────                     ───┴┴───┴────────┴── 0

Rail, from the lane             Side, from the corner        Reverse
  ┌─────────────────┐              ┌┐                           ┌───────────────┐
  │ 07   NORTH QUAY │              └╫ plate and strap           ╞══╪═══════╪════╡
  └───┬─────────┬───┘               ║                           └──┬───────┬────┘
  ════╪═════════╪════               ╫ coping rail              ════╪═══════╪═════
  ━━━━┷━━━━━━━━━┷━━━━              ━┻━                         ━━━━┷━━━━━━━┷━━━━━
```

Use 1.61 m standing and 0.78 m crouched. Keep the 64 × 32 m roof’s central path clear, with the supports behind the walker limit. Place both tyres’ stops on their bay axes and check the narrow end of the courier row. Inspect the call point at the weather-line prompt, then from its side and the metre of space behind it. The fixed shelf, folded steel returns and bolted foot must support what is on them.

```
Weather line, viewed from the aisle       Side from the rail       Service side
  ┌────────────────┐   2.45 m                 ┌──────────┐         ┌───────────────┐
  │ ☎  WEATHER LINE│                          │          ╞═        │ ▥  ▥  ▥  ▥  │
  ╞════════════════╡   tube under visor       │          ╞══       │ ┌───────────┐ │
  │  ╔╗  ┌──────┐  │   1.61 m eye             │          ├┐        │ │ service   │ │
  │  ║   │ 123  │  │                          │          │╞        │ │         ▪ │ │
  │  ╚╗  └──────┘  │                          │          ├┘        │ └───────────┘ │
  │   ╰──────╯     │   hanging cord           │          │         │               │
  ├────────────────┤   shelf at 1.075 m       │          ├─╴       │ ▥  ▥  ▥  ▥  │
  └─╥────────────╥─┘                          └╥────────╥┘         └─╥───────────╥─┘
  ━━┻━━━━━━━━━━━━┻━━                          ━┻━━━━━━━━┻━         ━━┻━━━━━━━━━━━┻━━
       1.18 m                                  0.96 m
```

The front of the cabinet faces −Z. [The green public phone](https://note.com/mayfollow/n/n2450cb00339d) informed the handset, metal tether and display. Keep the shelf lip inside the 0.758 m stop distance from the centre. The reverse needs vents and access to the cable connections. The lateral view tests the depth of the hand grip and the gap under the light.

## What changed

* **Viaduct.** The old spline ended at (−54, 4.8, −119) and (61, 7.3, −111). A car crossed the gap instantly while the right deck cut across the wheel. A low chord just in front of the wheel still covered the lower cabins in section. The [closed path](../../src/prototypes/lowbeam/meet/layout.ts) now goes behind it. The mesh returns to its first cross section and both streams use the same curve through the seam. Headstock spacing changes beside the motorway and the roof. Pier bases use harbour sea level, so the highest spans no longer have the shortest columns below the roof.
* **Standing weight.** The four regulars’ standard Orcas use 0.775 m half-tracks. Rei’s GT uses 0.814 and 0.827 m. Front and rear contacts follow the [axle and track data](../../src/prototypes/lowbeam/cars/rival-gear.ts) at −1.330 and +1.295 m. The player’s bay uses the selected car’s wheelbase, track and lamp centres. The crew’s ten heels and forefeet use their posed ankle transforms, including each shoe’s angle, offset and scale. The old 12 mm lift is gone. The sound van still shades its own tyres and casts light from its rack.
* **Surface.** Tyre paths wear through the original striping. Cracks start at the slab cuts, runoff gathers at the inlets and oxide trails sit under the rail posts. The field of light from the parked cars, udon canopy and phone is computed once per vehicle selection. The same texels now light the apron and the objects on it. The reflected scene still updates with the eye. This is local diffuse spill and contact shading, without path tracing.
* **Night service.** The weather line keeps the original prompt and controls. The drink case keeps the stocked, illuminated shelves. A bilingual closure plate covers the old collection instruction and the selection keys, money slot and lower hatch are dark. The warm udon switch, steam sequence and collection light stay on their original circuit.
* **At the rail.** The Sudachi can holds down a stub for the 02:04 sailing advertised at [the old ticket window](kiosk.md). Black coffee sits within reach of the weather phone. The can wraps, ticket, keypad and equipment plates use two spare strips of the existing road sign sheet.

## Camera checks

Use the local deck axes, 1280 × 720, quality 1, wetness 0.84, exposure 0.85 and clock 5.40 s. The first three cameras come from [the roof study](../../tools/three-nights/lowbeam/roof-view.mjs). For the walking checks use a 59° vertical field of view at both 1.61 m and 0.78 m. Move the target by the same vertical amount as the eye to keep pitch fixed.

| View | Eye in metres | Look at | Vertical field |
| --- | --- | --- | --- |
| Entry | −1, 1.61, 9.75 | 0.08, 1.13, −2.67 | 59° |
| Wheel | 2.9, 1.57, −14.52 | 20.47, 7, −65 | 46° |
| East | 8.12, 1.126, 7.46 | 2.02, 1.39, 0.52 | 43° |
| Rest and wave | −1.15, 1.61, 4.71 | −2.59, 0.89, 1.67 | 59° |
| Shoes | −1.6, 0.78, 3.51 | −2.45, 0.2, 1.8 | 51° |
| Drink case, kiosk axes | 2.15, 1.61, 3 | 2.22, 1.27, 1.45 | 59° |

The first installed sample caught two faults. The flyover cleared the wheel but the crouched sightline met a guard bar at 0.99 m. The upper stays now pass above and below that opening. Some sign fronts and phone keys disappeared from an angle. The metal trays now stop at their printed faces, and the deck shader transforms into eye space before projection to preserve depth precision nearly two kilometres from the world origin.
