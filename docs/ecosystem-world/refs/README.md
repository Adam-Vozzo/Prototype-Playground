# Ebblight reference frames

Five room frames, painted by code at 320 x 180: one per biome, and a second for the drowned row at
low tide (ref-6). They are locked: every engine capture is judged beside the frame of its own biome
and tide, by the rubric in `../ART_BIBLE.md` section 13. A sixth picture, the tide strip (ref-7),
locks how the water changes between those tides. The `@4x` files are nearest-neighbour enlargements
for looking at; measurements are taken on the 1x files. The longer note beside each image
(`ref-N-*.md`) lists every measured position.

| Frame | Biome and tide | Script | Colours | Below L* 12 | L* 18-50 | Above 50 | Emitters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ref-1-gallery-lowtide` | tidal gallery, low tide | `ref1_gallery.py` | 34 | 60.3% | 32.6% | 2.8% | 0.69% |
| `ref-2-cistern-hightide` | drowned cistern, flood | `ref2_cistern.py` | 34 | 66.0% | 29.1% | 1.4% | 0.80% |
| `ref-3-pumphall` | dry upper works | `ref3_pumphall.py` | 32 | 57.7% | 23.5% | 2.8% | 0.59% |
| `ref-4-den` | den, tidal gallery at high tide outside | `ref4_den.py` | 28 | 88.2% | 7.7% | 0.8% | 0.11% |
| `ref-6-beds-lowtide` | drowned row, low tide | `ref6_beds.py` | 28 | 66.6% | 24.0% | 1.4% | 0.51% |

`palette.png` is the 39-colour palette, one ramp per row. `ref-5-creatures` is the creature model
sheet: it belongs to `../CREATURES.md`, is painted by `ref5_creatures.py` with the same library, and
is not one of the room frames. `ref-7-tide-strip` is five panels of ref-6's room, painted by
`ref7_tidestrip.py`; its numbers are in its own section below. The creature sheet's flood strip
(x 108-318, y 92-178) was painted again under R15 in round 3 (R16): no pool under the water (the
224 px of V1 and V2 round the bead-strings and the Caisson's gut lamps are gone), each bead with
its V2 halo (`eblib.wet_food_r16`, the engine's `floraNear`), no bloom on wet pixels, and the
player under water twice, a flat K1 body with its sac lit lying on its halo of lit water
(`eblib.organ_halo_wet`, radius 6 + 10 x glow, never under 12 px): at an ember (sac one O1 pixel,
halo 12 px) with its sac at (181, 114), and at full glow (halo 16 px) with its sac at (210, 123),
the painted target for R16's "the player is always findable". The sheet's other three panels are
unchanged to the pixel. It is saved as palette PNGs.

The engine room each frame is compared with (RULINGS R1, R16; `tools/ecosystem-world/scenarios.json`
`compares`): ref-1 r11 at low tide, ref-2 r12 at flood, ref-3 r20, ref-4 r00 (the den room, measured
whole frame on the den row; dens inside larger rooms, D2 and D3, are judged by eye), ref-6 r02 at
low tide. Ref-7's panels are compared with r02's tide strip.

Everything below a water line, in every frame, is painted by one function, `eblib.wet_water()`
(`../ART_BIBLE.md` section 6). Ref-1, ref-3 and ref-6 show it as a sheet, ref-2 and ref-4 as a tank,
ref-7 on the way from one to the other. And in every frame every light stops at the line (RULINGS
R15; ref-1, ref-2, ref-4, ref-6 and ref-7 were repainted to it in round 3): above the line light
lands as pools, cut at the line; below it nothing is lit, an emitter is its own pixels plus a 1 px
halo of lit water, a colony tints only its own solid within 3 px, a flooded machine keeps its
drawing in K1, V1 and V2, and no far layer takes any light (`eblib.py`, the block beside
`wet_water`). Four things follow from the ruling and are painted the same way everywhere:

- **A pool dims with its colony's share in air.** Each colony's pool keeps the shape it was baked
  with and takes the share of its emitters still above the line as a gain (`eblib.air_share`,
  `dry_pool`). It never changes shape with the tide, so the engine needs no second bake: one gain
  per emitter group. A covered colony has no pool.
- **A flood's middle values are far water.** Under the line the back wall and the near piers are
  ink with faint courses; the far bays hold the tank's bands. A room flooded past its soffit keeps
  them: the tank's own light counts its depth from the lid (`wet_water(lid=)`), as the engine's
  does, while the line's skin dies with the real depth.
- **The mirror stays, in the hue of what it mirrors.** It is a reflection, not light landing: the
  amber's dashes are B1 to B3, food's are V, a grate's are S, and unlit masonry mirrors on the
  water's own ramp. No dash turns verdigris unless food lit what it mirrors.
- **The value table has a row for each picture** (`eblib.VALUE_TABLE`): ref-2's lit tank keeps the
  flood row; a drowned room whose far halls are in K, flooded with its line in the frame, is
  measured on `flood6` (ref-7 panels 3 and 4); its full flood on `deep` (panel 5).

## What all the room frames share

A capture that misses any of these is off-model whatever its biome.

- Play-plane solids are a section: K0 with a K2 hatch every 8 px, a cut line (S1; A2 in the upper
  works) that takes the colour of the light beside it, dashed K3 hidden lines for pipes that run on
  inside the masonry. Unlit wall keeps its courses in K2/K3 with K1 joints. Solids keep their hatch
  under water (ref-1 and ref-3 were locked with a plain K0 bed strip under theirs; that strip is
  accepted as painted and a hatched one in a capture is not a fault).
- One organ lamp, radius `16 + 40 x glow`, four bands and a hot core, cut by the solids round it.
  Brick colour (B) exists only where that lamp owns the pixel. Food light is verdigris only. Grate
  light is stone below, ash in the upper works.
- Every water line is one row: T1 where lit, W5 where not, W1 beneath. Emitters (E, O, T, C) are
  written at their exact colour after the grade.
- The player is 20 px long, warm ink with an O1/O2 sac, and is the only warm thing in the frame.
- Nothing is written in the frame; gauge boards carry ticks only.

## ref-1-gallery-lowtide

![ref-1](ref-1-gallery-lowtide@4x.png)

Locks the dry rule and every tidal room at low tide; it is the standard the other frames were held
to. Tall dark air over a 25 px sheet of water: the line at y 140, the limescale crust at high water
(y 50) crossing wall, machine and far halls, with the stain, mineral rings and a tick-only gauge
between them. Three lights that each own their pixels: the player's amber at full glow (radius 56,
cut by the pier and the sill, showing true brick, verdigris pipe and limescale), food light (the
gate's pool held inside its bay, capped at V5) and cold grate light in three flat stone steps from
one barred slot. Far halls are four flat steps to an S5 haze. The machine is a 100 x 135 px sluice
gate lit only by what grows on it. Flora climbs the uprights from the lip, beads the seams, hangs
as a curtain eaten short above each float and stops at the crust. Animals: the player on the
culvert sill, studs in the discs they grazed, floats on the line, and the lintel standing in the
arch as one more doorway, black against the pale hall, with five carmine pits.

## ref-2-cistern-hightide

![ref-2](ref-2-cistern-hightide@4x.png)

Locks the wet rule and every flooded room: a lit tank under a dark lid. The line is at y 38, T1 over
lit water, W5 over the Shutter's back, lifted 3 px into T2 dashes over its head. Below it the water
is flat W bands with ripple-dashed edges (a W5 skin, W4 to y 86, W3 to y 115, W2 below), and
everything behind the water is a step of that band: far colonnades two and one steps down, near
piers ink with faint courses. The roof well is the room's only light from
outside: three stone steps on the lid wall and one flat wedge in the water. The machine is a volute
pump 92 px across with its rising and suction mains, drawn under the water in the darkest steps of
its wet ramp (V1 plate; V2 rims, ribs, flanges and bolt heads; K1 cut lines), with crisp
rivet-buttons and beaded seams thick near the bed; each emitter has a 1 px halo of lit water and no
pool (R15), and nothing but emitters passes L* 50 under the line. Bead-strings float upward. The
Shutter is 198 px long and 15 thick, flat K1, its plate gaps notching the outside of each bend with 43 carmine pixels in them. The player stands on
the walkway in a pool cut flat by the lid above and the slab below (glow 0.55, radius 38). No
crust, no wet band, no foreground.

## ref-3-pumphall

![ref-3](ref-3-pumphall@4x.png)

Locks the dry upper works, and how a room with no tide still belongs: `LUT_ASH`, warm ash where the
lower rows have cold stone. Water only stands (a wheel pit, its line at y 153 across 130 columns,
16 px of banded water, no crust, stain or wet band). One barred slot throws a leaning shaft in three flat ash
steps; the machine's shadow on the wall is one offset read; mist is a one-step lift of the two
nearest far steps; dust shows only inside the shaft. Two round bays 80 px wide with far halls in
four flat ash steps, one lane unlit. The machine is a 130 px flywheel: ash where the shaft crosses
it, ink against the lit bay, K3 on K2 against the wall. Every lit pixel sits on its owner's ramp
(the script prints the count: none stray). Food starts at two leaking pipe joints and follows the
water: three trickles of seam-glow 75 px down the spandrel, a fringe of threads from the arch
soffit, rivet-buttons down the wheel's rim, never a round patch and never a lattice of beaded
courses. Animals: the player at the lip of the step (radius 56, cut by the slab, the step and the
pit wall), studs on rim, spandrel and floor, a float on the standing line. Foreground: one loop of
hoist chain in flat K0, 0.6% of the frame.

## ref-4-den

![ref-4](ref-4-den@4x.png)

Locks the den and how safety reads: a dry valve chamber (100 x 75 px, with a 55 x 20 px nook) cut
into section masonry that fills most of the frame (88% of pixels are below L* 12). No food, line, grate or water inside: the
player's lamp on true brick is the whole picture, the same lamp as everywhere at full glow, its
pool cut by the floor and the soffit's lip and rising as a dome on the back wall. Amber-owned
pixels snap to K0, K1 and B only, so nothing cool sits inside the pool. The machine is a gate
valve in an arched recess, black iron: a dark stack against the lit brick with a 3 px cast shadow
on its far side, its yoke and hand-wheel K3 on K2 above the pool. The mouth is the 10 px copper
bore drawn in section (V2 flanges 6 x 24 px, V1 inside), the one surface that holds verdigris with
no light on it. Outside is a tidal gallery at high tide: the line 13 px under the bore's sill, the
tank lit by ref-2's recipe, and the Shutter's head levelled under the line 14 px from the mouth,
flat K1 against lit water; two bead-strings float up off the bed, each bead with a 1 px halo of
lit water and no pool (R15). Animals: the player at rest (lying, 20 x 5, sac 3 x 2), a stud asleep
under the lip, a float on the line. Warm, small and still inside; cold, open and moving outside.

## ref-6-beds-lowtide

![ref-6](ref-6-beds-lowtide@4x.png)

Locks the drowned row at low tide (r02 Low Beds, R3), and how a room with no grate stays a
building: bare feeding beds under dark air, lit by food alone, never a dark cave. The architecture
carries the frame before any light does. Every solid is a section: the 35 px soffit, the west wall
and its ledge, four beds and the floor, with hidden lines for a culvert, the rising main, a drain
and the suction main. Bed B is iron, and iron in section is cross-hatched. The back wall keeps its
K2/K3 courses with every light off; because the whole room is stained, its baked ambient is higher
than a gallery's (0.20 to 0.23, against ref-1's 0.07 to 0.17). Two ashlar piers stand under a
dressed lintel course, a tick-only gauge board hangs on the east pier, and the crown pocket's vault
ring is cut into the soffit. Between the piers and in the east bay the wall is open on a two-tier
arcade in three flat dark steps (K1, K2, K3, the nearest darkest): unlit far halls are an opening,
never a blank wall. The far bays cross 203 of the frame's 320 px and one stands behind the disc
(R12), over a brick sill 35 px high (from y 135) where the beds' colonies grow. They were opened
in round 3: under R15 they are what this room's flood is made of (ref-7). No crust:
the room lies below high water, stained throughout, with mineral rings and a 10 px wet band still
drying above a 15 px sheet (line y 155, `wet_water` at tau 0). The machine is a sluice-valve disc
115 px across, fallen and half-buried behind beds B and C. It is a plain plate, never a wheel: a
cast rim with its bolt circle, a bronze seat ring, a stiffening ring, a boss and a sheared stem
nut, in flat iron steps. The rivet-buttons on its lower half light it from below and its crown
falls to unlit iron; no food-lit highlight passes V5. There are three food pools (the disc's
field, seam-glow up the piers' arrises and the wall over a channel, bead-strings lying along the
beds and draping to the water) and the Floats' guts, every one cut at the line: the sheet takes
none, and a colony the sheet has part covered lights with the share of it still in air (R15). No
far bay takes any of it. The one warm thing is the player's full-glow amber on true brick and
ashlar: the player stands on bed A west of the pier, where its light has a wall to land on, and
the pool is cut by the pier's east arris, the bed and the line and runs on along the sill.
Animals: the player on bed A, Studs in the dark discs they grazed on the disc and shut on its
crown and on the east pier, a Float in each of the three channels between the beds.

## ref-7-tide-strip

![ref-7](ref-7-tide-strip@4x.png)

Locks how the one wet rule moves as the line moves: ref-6's room at five heights, low tide to full
flood, five 320 x 180 panels with 4 px ink gutters. All five are painted by ref-6's `render()`, and
panel 1 is ref-6 pixel for pixel. It is not a room frame: round captures show the engine's r02 at
the same five lines and are compared with it panel by panel.

| Panel | Line | Column | tau | What it shows | Value row | Below L* 12 | L* 18-50 | Above 50 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | y 155 | 15 px | 0 | the sheet (ref-6) | low | 66.6% | 24.0% | 1.4% |
| 2 | y 138 | 32 px | 0.45 | the tank half in | low | 65.9% | 25.2% | 1.1% |
| 3 | y 113 | 57 px | 1 | a tank to the ledge | flood6 | 70.4% | 20.6% | 1.6% |
| 4 | y 68 | 102 px | 1 | the ledge under water | flood6 | 75.2% | 20.5% | 1.3% |
| 5 | in r01, 165 px over the soffit | 300 px | 1 | deep flood | deep | 83.4% | 14.2% | 1.2% |

What to look for is that no panel has a look the others lack. At every height the water is flat
bands with ripple-dashed edges. In panel 2 the tank light has reached W3 in the east bay and the
layers behind the water have taken their steps from the bed up to about mid-column, as level
edges; nothing is stippled. In panels 3 and 4 the far arcade stands in lit water as stepped
silhouettes between the dark piers and behind the disc, the sill and the west wall are ink with
faint courses, and the disc is drawn in K1, V1 and V2 with its rivet-buttons crisp on it: a dark
plate against lit water. Their middle values are that far water and nothing else, which is why
they have a row of their own (`flood6`): with dark air over the line and far halls in K, a
drowned room cannot reach ref-2's middle band without a wash. The pools go out as the water
climbs (R15): the disc's field lights its face above the line in panels 1 and 2, leaves a dim rim
round its two tongues in panel 3 and is gone from panel 4, and each pool only dims, it never
changes shape. In panel 5 the line is r01's, far overhead: its skin is gone, and the tank's own light counts from the lid,
so the far bays keep their bands (W4 under the soffit to y 83, W3 to y 112, W2 below) behind a
dark disc, and only the crown pocket keeps 25 px of air and a line. That panel is judged on the
value table's deep-flood row, not on ref-2's.

Read right to left the strip is the ebb. The wet band stands 16 px above the falling line in
panels 2 to 4, has half dried to 10 px at low slack, and is absent at flood. The line goes from
W5 with T1 over the pools and guts in air to T1 over the lit tank. Bead-strings lie along the beds
in air, trail flat under a shallow surface and stand up in deep water. Studs clamp shut where the water
reaches them and Floats ride the line. The player's lamp is cut at the line and its mirror under
the line is brick-coloured dashes; under water the player is a flat K1 silhouette with the sac
lit. Every panel passes the measured rubric on its own row.

## How to regenerate

Needs Python 3 with numpy and Pillow, nothing else. No image is read; every pixel comes from the
scripts in `tools/ecosystem-world/concept/`.

```
cd tools/ecosystem-world/concept
python3 ref1_gallery.py      # writes refs/ref-1-gallery-lowtide.png and @4x.png
python3 ref2_cistern.py
python3 ref3_pumphall.py
python3 ref4_den.py
python3 ref6_beds.py
python3 ref7_tidestrip.py    # five panels of ref6_beds.render(); prints the rubric for each
python3 eblib.py             # palette.png, palette@4x.png, and prints each ramp with its L*
```

- Each script prints the frame's numbers and the measured rubric. A frame is accepted only when the
  last line reads `ALL MEASURED CHECKS PASS` and the image has been looked at: the rubric's other
  checks need eyes.
- The painters are deterministic (hash noise, no random state): an unchanged script gives a
  byte-identical file.
- `--lights-off --crops DIR` writes the frame with food and lamps zeroed, in colour and in grey,
  into `DIR` (rubric check 6) and leaves `refs/` alone. `--crops DIR` on a normal run adds 6x to 8x
  close-ups in `DIR`.
- `eblib.py` is shared. After any change to it, repaint every frame, the tide strip and the
  creature sheet (`python3 ref5_creatures.py`), look at each, and update the numbers here, in the
  per-frame notes and in `../ART_BIBLE.md` section 12. Ref-1 to ref-5 should come out
  byte-identical unless the change was meant to reach them: they did when the wet rule became one
  function, and again when its layer steps were changed.
- `ref7_tidestrip.py` imports `ref6_beds.py`: a change to ref-6's room repaints both.
- Never edit a PNG by hand. To change a frame, change its script; to change a rule, change
  `../ART_BIBLE.md` first.
