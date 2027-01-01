# Reading a service plate at night

At West Terminal the driver needs to recognise the pump, read the distance
and move left before the apron opens. At Overlook 07 the car must be in the
access lane before the first column. The through lanes stay open beside it.

## Fit study

Use the [expressway sign study](freeway-signs.md) and its Metropolitan
Expressway reference for the association between an arrow and its destination.
The critical views are SG-08 at West Terminal, SG-05 at Overlook 07 and the
left lane approaching Market Slip. The old West Terminal print put the W
beside the end of the hose. In the driving view the gap disappeared.

```text
Looking ahead                             Section from the road
        2.370 m                           driver → face   strap   post
  ┌──────────────────────┐                          ┌─┐     ┌───┐  ║
  │    West Terminal     │                          │ ├─────┴───┴──╢
  │                      │ 1.164 m                  │ │            ║
  │  ↖     400 m    pump │                          │ ├────────────╢
  └──────────────────────┘                          └─┘            ║
                                                  91 mm            ║
  1.04 m hood camera →     fence     lower edge ≥ 4.07 m           ║
  ────────────────────────────┴───────────────────────────────saddle
```

Keep the folded cassette, straps, post, saddle and bearing from the
[sign kit](../../src/prototypes/lowbeam/freeway/signs/steel.ts). Only the
front takes print. From behind, the driver sees the straps and plain metal.
Check the full name against the rim and the service mark at the closest
camera, then inspect both lanes at 25, 37.5 and 50 m on both carriageways.

## What the arrow means

Read the rising left arrow with the distance. It points to the access lane
ahead. The printed distance runs to the centre of the stop. Start moving
over when the left edge of the deck widens.

* At Night Owl the taper begins 160 m before the pump. Follow the aisle
  beside the island and stop near road x = −9.2 m.
* At [Bay 06](workshop-road.md) and [Overlook 07](overlook-road.md) the
  taper starts 116 m before the centre. Line up at x = −10.55 m and drive
  in through the end of the building, 20.5 m before the centre. For Bay 06
  finish the merge onto Quay Line first, then pull left and slow for the
  shutter. Overlook 07 has an open entrance. The roof over the car marks
  the workshop and the three rays mark the meet.
* The cup and mountain mark open [wayside stops](waysides.md). Pull into
  the left aisle and stop beside the stand or lookout to register a visit.

Both [carriageways](../../src/prototypes/lowbeam/freeway/layout/paired.ts)
measure left from the driver's point of view. Each has its own
[aprons](../../src/prototypes/lowbeam/freeway/service-sites.ts) and
[entry checks](../../src/prototypes/lowbeam/freeway/visit.ts). A return
journey therefore uses the same arrow. The survey supplies the distance
for each approach, including the feeder roads before the Quay Line merge.

## Comparing the views

The first fitting put the full name above the arrow, range and service
mark. At SG-08 the W cleared the hose, but at Zinc Quay the y came within
one atlas pixel of the cup's steam. The final print reserves more space
under letters with tails. A smaller unit keeps the distance clear of the
pump. The workshop symbol now shows the car inside the opening between
two posts.

Use the [asset library cameras](../../tools/three-nights/lowbeam/asset-library/survey.js)
for the two close views. For Market Slip put the hood camera in the left
lane of link 37, 24 m before the post, with a 68° vertical field of view.
The driving comparison uses the Aster driver's eye, 65° at 1920 × 1080,
and lane centres at ±2.4 m. Compare the original and revised print at
25, 37.5 and 50 m without zooming. Each crop retains the native pixel
scale, sign material, wet deck, lamps, fence and film response. The
comparison omits traffic, windscreen, camera motion and interface.

The [survey](../../src/prototypes/lowbeam/freeway/signs/plan.ts) places
21 service boards in each direction. Six stops have no board on their
approach. Outbound these are Signal Ridge, the Lantern Strait lookout
and Tidal Flats. On the return they are Furnace Works, Market Slip and
Ferry Rise. The Lantern Strait pumps have boards on both sides.

The 252 paired views covered every installed service notice. At 25 m
the whole plate occupied 39–41 pixels vertically. At 37.5 m that fell
to 26–28 pixels, and at 50 m to 20–21 pixels. At the far end the fence
partly covered Market Slip from the left lane, and a pole crossed the
Lantern Strait lookout on the return. Check those two approaches at
speed on a phone before judging how early a driver can read the name.

The [artwork](../../src/prototypes/lowbeam/freeway/signs/plates.ts) still
uses 35 service designs on the same 2048 × 3022 sheet. The comparison
checked all 801 installations, 23,998 components, 234 artwork keys and
their texture coordinates. All 199 other designs matched the previous
print pixel for pixel, both with Japanese lettering and with the port
silhouettes forced on. The sheet generator yielded 25 times in each run.
