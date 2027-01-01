# After-hours roadside stops

A driver sees these places from the left lane, pulls into the lit aisle, then turns the camera over the bonnet for a close view. A mirror or a return journey exposes the back and the far end. Each stop needs a different silhouette, a human-scale detail beside the coupe and a reason for a light to be on at two in the morning.

## Reference and section

At [Fukuoka's night carts](https://www.visit-kyushu.com/en/blogs/yatai-fukuoka-sitting-counter-history/) the working surface turns a corner. Folding stools line the open side and the kitchen equipment takes the back. In the [photograph of the counter](https://kyushu.letsgojp.com/archives/835795/) a ribbed lantern hangs below the rafter, ahead of the split curtain and well above the diners. The [Hakodate market](https://www.hakodate.travel/en/photo-library/eats/) informs the different shelf heights at Salt Market. The [Sagamihara machines](https://dailyportalz.jp/kiji/udon-and-soba-jihanki) have deep service cases and recessed delivery hatches. The [Mukaishima landing](https://commons.wikimedia.org/wiki/File:Onomichi_Station_Pier_of_Mukaishima_Ferry.jpg) suggests an open rail crossing against the enclosed ticket cabin. A [fishing shop](https://www.osaka.com/thingstodo/the-three-ws-of-fishing-in-osaka-how-to-navigate-a-jdm-tackle-shop/) needs tall rod racks as well as small boxed stock.

The [observation viewer](https://toweropticalco.com/our-products/) sits inside a yoke. At eye level the [paired oculars](https://arnoldzwicky.org/2017/09/17/tower-viewers/), pivot caps and focus control interrupt a broad curved face. The yoke turns on a narrow post with a wide shoe. Leave a clear gap under the head for tilt. Every mark, layout and colour in the game is drawn for Lowbeam. Reference photos stay outside the bundle.

```
PLAN       approach A →             stop B                   exit C →
−15.55  ┌──────── rail ──────────────┬─────────────── rail ──────────┐
        │          lamp       stock  │ kitchen      stock     lamp   │
        │ name      ┏━━━┓      └─────┴─ counter ─────────┘     bench │
        │           ┗━━━┛          o  o  o  o  o                     │
−11.72  └── chamfer ───────────────────────────────────── chamfer ───┘
 −9.20       A ─────────────→      [   coupe   ]  ↘              C
 −6.40                                   B ↖

SECTION   outer rail           human ~1.75 m      lamp edge     driver
                  ╭── pitched zinc cap ──────╮
                  │  rack    brace     ╲    ╲│
                  │          slats    ║║║   ( )   2.05 m clear
            ┌─┐   │    ○               bowl
            │ │   │   /│╲      ╔═══════╤══╗      0.95 m worktop
            │ │   │    │       ║      ═╧══       0.50 m seat
            └─┴───┴───┴─┴──────╨─────┴───┴──┐    0.16 m deck
      ──────────────────────────────────────┴───────────── ◉ ──────
       −15.55    −15       −14      −13       −11.72     −9.2 m

ROAD ELEVATION                  END                REAR
         ╱═════════════════╲     ╱───╲            ┏━━╥━━━━╥━━━┓
     ( ) │ ▾ ▾ ▾ ▾ ▾ ▾ ▾ ▾ │( ) ║╲  ( )          ┃ ▤║    ║ ▥ ┃
         │ pots    ∪   ∪   │     ║╲  ║           ┃  ║    ║   ┃
         ╞═════════════════╡     ╚═══╡ ╒         ┃  ║    ║   ┃
         ╧ ╨  ╨  ╨  ╨  ╨  ╧         ╧ ╧         ┗━━╨━━━━╨━━━┛

LOOKOUT PLAN     lamp    map     viewer → water     compass    bench
                 ╬───────▤─────────╥─────────────────⊙─────────╥───
                                   ○  ○  eyepieces
LOOKOUT FRONT                   PROFILE                   BACK
      ◄╦══╭───╮══╦►            lens ━╲_  eye             ╭─┬─╮
       ╚╮ │○ ○│ ╭╝                    ╲━                 │◉│◉│
         ╲╰─┬─╯╱                      │                  ╰─┴─╯
           ╰╥╯                         ║                    ║
           ╨                          ╨                    ╨
```

At the nearest approach the camera can see the underside of the canopy and the back of the sign. Keep all heavy fitting points on the deck, including lamp bases, awning legs, bench sockets and viewer shoes. The lane stays open. A standing visitor's eye is roughly 1.55 m above the boards. A cup is about 85 mm across.

Use the existing NIGHT OWL station kit for the clipped cases, closed print panels, curved pipe and one indexed draw per site. Its station-specific lighting places emitters over the pumps, so these stops need their own lighting tied to the actual counter and rail heights. The surface team owns the carriageway and driving lights.

## Physical placement

The nine builds occupy both roads. Local X runs with traffic, Y is up from the top board and Z faces the driver. The deck origin is 13.635 m left of each road centreline and 160 mm above its surface. The island is 19.88 m long and 3.34 m deep. The lower edge extends into the pavement so that the corners stay planted over small changes in grade. The deck and the fittings stay in the interval −15.55 to −11.72 m. The stop lane at −9.2 m remains clear. The road surface owns the parking marks and lamps reflected in the asphalt.

Each pair shares its vertex and index buffers, finish, lighting and printed atlas. Each physical platform has a separate draw range. The first part of the index buffer is the structure visible from a distance. Bolts, cans, fruit, bottles, hooks and other small parts follow it. A second draw at Furnace Works carries the vapour between the stockpot and the hood. It uses the existing simulation clock. All other fittings are static. The compass north point uses the platform's world orientation, so it points to the same north on both roads.

The lettering atlas also holds nine small contact maps. The build projects the lowest triangles of the actual geometry onto the platform, darkens the areas where fittings touch the boards and softens the result. The shader samples that image only on the deck near the camera. It places separate pools of light at the counter and the two pier lamps.

| Quality | Full detail to | Structure to |
| --- | ---: | ---: |
| Fast | 61 m | 366 m |
| High | 92 m | 502 m |
| Ultra | 134 m | 633 m |

## Camera index

The third view on each venue is the opposite carriageway. The distances below are local road stations rounded to the nearest metre. The source of every exact eye, target and vertical field of view is `roadsideViews()` in `tools/three-nights/lowbeam/asset-library/survey.js`. It reads the primary and return stations from `freeway/service-sites.ts` so that they follow alignment changes.

| Gallery | Place | Link and station | Return link and station | Detail |
| --- | --- | ---: | ---: | --- |
| PA-03 | Furnace Works | 3 · 420 m | 57 · 364 m | Ramen bowls, condiment shelf and stockpot |
| PA-05 | Signal Ridge | 6 · 1560 m | 60 · 1389 m | Signal mast and pennants |
| PA-06 | Salt Market | 8 · 1250 m | 62 · 1347 m | Tiered produce display |
| PA-09 | Beacon Hill | 15 · 425 m | 69 · 458 m | Pilot light and cage |
| PA-10 | Tern Point | 17 · 1650 m | 71 · 3639 m | Drinks, selection buttons and coin return |
| PA-11 | Lantern Strait | 21 · 2075 m | 75 · 2517 m | Lanterns and timber brackets |
| PA-14 | Ferry Landing | 27 · 1090 m | 81 · 723 m | Ticket window and timetable |
| PA-18 | Tidal Flats | 32 · 3500 m | 86 · 2274 m | Bird hide, shelf and bench |
| PA-20 | Zinc Quay | 16 · 2260 m | 70 · 2650 m | Reels and rod cradle |

`PA-21` shows both ends of the binocular viewer at Beacon Hill. `PA-22` is the compass at Lantern Strait. `PA-23` and `PA-24` cover Signal Ridge's panorama chart, bench and lamp. `PA-25` faces the blade sign on the approach to Furnace Works. All of these views support orbit, zoom and a saved feedback camera in the [asset library](asset-library.md).

## Verification

The first installed check used Furnace Works alone from the approach, counter, return edge, back, under the eave and from a passing car's height. The side views showed the stockpot below the hood and steam clear of the sign. The review then covered all nine stops on each road, their close details and the view from the parking aisle. Open `lowbeam.local/waysides/furnace/sheet.jpg` and `lowbeam.local/waysides/complete/sheet.jpg` on the original review machine for those contact sheets.

The D3D11 check projected each vertex onto the graded road, correcting distance along the curve before measuring lateral clearance. The observed limits were −15.377 to −11.870 m, with a maximum longitudinal offset of 10.192 m. At each quality level the check moved the camera across both draw thresholds. Removing one platform made the presence check fail. Restoring it recovered all 18 instances and disposal released all 18 geometries. The two instances per district shared their position and index buffers.

Those sheets document the inspection pass. The ticket office subsequently gained an open sash and counter equipment, the tackle shop sign moved in front of the fascia, and the lookout nameplates moved to the bench backs. The affected fittings remain inside the unchanged deck outline. For current views use the gallery's `--stills PA` command.
