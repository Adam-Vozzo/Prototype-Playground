# Ebblight reference frames

Four frames, one per biome, painted by code at 320 x 180. They are locked: every engine capture is
judged beside the frame of its own biome, by the rubric in `../ART_BIBLE.md` section 13. The `@4x`
files are nearest-neighbour enlargements for looking at; measurements are taken on the 1x files. The
longer note beside each image (`ref-N-*.md`) lists every measured position.

| Frame | Biome and tide | Script | Colours | Below L* 12 | L* 18-50 | Above 50 | Emitters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ref-1-gallery-lowtide` | tidal gallery, low tide | `ref1_gallery.py` | 34 | 60.2% | 32.6% | 2.8% | 0.69% |
| `ref-2-cistern-hightide` | drowned cistern, flood | `ref2_cistern.py` | 34 | 66.2% | 28.9% | 1.4% | 0.80% |
| `ref-3-pumphall` | dry upper works | `ref3_pumphall.py` | 32 | 57.7% | 23.5% | 2.8% | 0.59% |
| `ref-4-den` | den, tidal gallery at high tide outside | `ref4_den.py` | 28 | 88.3% | 7.7% | 0.8% | 0.11% |

`palette.png` is the 39-colour palette, one ramp per row. `ref-5-creatures` is the creature model
sheet: it belongs to `../CREATURES.md`, is painted by `ref5_creatures.py` with the same library, and
is not one of the four room frames.

## What all four share

A capture that misses any of these is off-model whatever its biome.

- Play-plane solids are a section: K0 with a K2 hatch every 8 px, a cut line (S1; A2 in the upper
  works) that takes the colour of the light beside it, dashed K3 hidden lines for pipes that run on
  inside the masonry. Unlit wall keeps its courses in K2/K3 with K1 joints.
- One organ lamp, radius `16 + 40 x glow`, four bands and a hot core, cut by the solids round it.
  Brick colour (B) exists only where that lamp owns the pixel. Food light is verdigris only. Grate
  light is stone below, ash in the upper works.
- Every water line is one row: T1 where lit, W5 where not, W1 beneath. Emitters (E, O, T, C) are
  written at their exact colour after the grade.
- The player is 20 px long, warm ink with an O1/O2 sac, and is the only warm thing in the frame.
- Nothing is written in the frame; gauge boards carry ticks only.

## ref-1-gallery-lowtide

![ref-1](ref-1-gallery-lowtide@4x.png)

Locks the dry rule and every tidal room at low tide; it is the standard the other three were held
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
piers and the machine ink unless food lights them. The roof well is the room's only light from
outside: three stone steps on the lid wall and one flat wedge in the water. The machine is a volute
pump 92 px across with its rising and suction mains, lit by rivet-buttons and beaded seams thick
near the bed; submerged food makes three verdigris pools and nothing but emitters passes L* 50
under the line. Bead-strings float upward. The Shutter is 198 px long and 15 thick, flat K1, its
plate gaps notching the outside of each bend with 43 carmine pixels in them. The player stands on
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
flat K1 against lit water. Animals: the player at rest (lying, 20 x 5, sac 3 x 2), a stud asleep
under the lip, a float on the line. Warm, small and still inside; cold, open and moving outside.

## How to regenerate

Needs Python 3 with numpy and Pillow, nothing else. No image is read; every pixel comes from the
scripts in `tools/ecosystem-world/concept/`.

```
cd tools/ecosystem-world/concept
python3 ref1_gallery.py      # writes refs/ref-1-gallery-lowtide.png and @4x.png
python3 ref2_cistern.py
python3 ref3_pumphall.py
python3 ref4_den.py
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
- `eblib.py` is shared. After any change to it, repaint all four frames and the creature sheet
  (`python3 ref5_creatures.py`), look at each, and update the numbers here, in the per-frame notes
  and in `../ART_BIBLE.md` section 12. Ref-1 should come out byte-identical unless the change was
  meant to reach it.
- Never edit a PNG by hand. To change a frame, change its script; to change a rule, change
  `../ART_BIBLE.md` first.
