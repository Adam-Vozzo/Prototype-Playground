# Lowbeam coachwork at night

Call `hero.reverseLamps(active)` with the selected reverse gear, including at rest. Clear it on leaving reverse and on parked, rooftop and workshop views. The default is off. `hero.update` controls braking independently, so either call order works. The white filament uses spare alpha in the opaque rear lens sheet. Its intensity changes through a uniform without redrawing the sheet.

| Car | Reverse chamber | Approximate local centre in metres (X, Y, Z) |
| --- | --- | --- |
| Aster 26R | Inner clear strip below each red pair | ±0.378, 0.628, 2.194 |
| Ibis M36 | Two silver slots either side of the script, clear of the stop inserts | ±0.249, 0.676 and 0.715, 2.050 |
| Tobi 16T | Bottom of each stack, with a dimmer return around the wing | ±0.657, 0.553, 1.738 |

The [coachwork reference notes](cars.md) cover the fluted glass, recessed projector and hatchback studies. The [section drawings](../../lowbeam.local/coachwork-night/aster-test/drawing.png) locate the inserts on the original Kogane bodies. All optics are drawn locally. The headlamp covers share the rain on the window glass. The lower red reflectors use the non-emissive trim batch.

The lacquer and glass use the positions and colours of the three existing freeway lights. Each reflected ray meets a short crosswise mast lamp or a long pair of tunnel tubes. This approximates the local fixture on the road heading at the car. The workshop and Night Owl retain their own ceiling layouts. Bead normals use the same signed encoding in all three channels. When distant beads occupy less than a pixel, the shortened average normal broadens the clear coat highlight.

## Repeat the views

Open the [private comparison](../../lowbeam.local/coachwork-night/compare.html) locally. Drag the divider, use **J** and **K** for views and **1** through **3** for cars. These fixed-light studies precede the final refinements listed below. The captures and review tools stay outside the game.

Use factory colours, street aero, 16∶9 at 1280 × 720, High, wetness 0.92, motion off and the clock at 5 s. Start on Market Slip, link 37, at 1,255 m with X = −2.4 m. Freeze the simulation. In chase, compare forward, reverse, brake plus reverse and brake only. Move to 1,261.25 m to shift the light units by half their spacing.

| Location | Photo view | Yaw, pitch in radians | Range, focal length |
| --- | --- | --- | --- |
| Tunnel | Tail | 0.72, 0.124 | 6.33 m, 42 mm |
| Tunnel | Nose | 2.42, 0.12 | 6.35 m, 42 mm |
| Night Owl, 930 m, X = −10 m | Tail | 0.84, 0.14 | 6.55 m, 41 mm |
| Night Owl, 930 m, X = −10 m | Nose | 2.38, 0.134 | 6.55 m, 41 mm |

For the Ibis seat, open the door fully and hide the driver. Use local eye → target coordinates. CP-13-1 uses (0.914, 0.958, 0.099) → (0.335, 0.797, −0.195) at 66°. CR-17-2 uses (1.33, 1.19, 0.28) → (0.29, 0.77, −0.49) at 58°. The front cloth continues over both corners before meeting the dark rear shell.

For CR-02, CR-12 and CR-22, set the shutter to zero. With the nose along −Z, the arrows at the crown point left in the left outside view and right in the right outside view. Viewed from above, the centre of the V leads on both sides. A locked rear pair keeps its sharp tread.

## Review measurements

The [fixed-light run](../../lowbeam.local/coachwork-night/phase02/report.json) used Chromium, ANGLE D3D11 and an RTX 4090. These are single-car draws at 960 × 540 with driver, centred chase, 46 m/s and no film passes. The original and revised cars shared a scene. Material, texture and geometry counts stayed constant. GPU timings varied too much to infer a frame-rate change.

| Car | Draw calls | Original triangles | Review triangles |
| --- | ---: | ---: | ---: |
| Aster | 18 | 56,901 | 57,317 |
| Ibis | 18 | 61,434 | 62,642 |
| Tobi | 17 | 49,777 | 50,553 |

The 107 captures produced no WebGL errors. Reverse cleared exactly on each car and the white contribution was unchanged under braking. The report’s three spill flags used a 768 × 368 target with a 16∶9 camera. Correcting the recorded horizontal bounds by (16/9) × (368/768) places every changed pixel inside the expected chambers. All 12 cushion and backrest shells had paired perimeter edges, up from 72 unmatched segments per shell in the control. The renderer released all tracked geometries, textures and programs.

The final coupe bumper channels, smaller Ibis cover grids and peak highlight adjustment followed those captures. The release check still needs to verify those changes, the gear hookup in the world and the TypeScript build. The [original freeway frames](../../lowbeam.local/coachwork-night/freeway-before/report.json) record the camera settings for that comparison.
