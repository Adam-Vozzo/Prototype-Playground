# Light on the working quay

From Lantern Bridge, look past the lifting trolley to the painted feet of the quay cranes. The work lights should pick out separate patches of paving. Turn around and the shadows should still point away from the same lamps. The closed shutters at Basin and the steps off North Quay should read by the light on the metal, with the strips themselves the brightest objects.

## Section study

The [yard gantries](https://www.liebherr.com/en-us/maritime-cranes/products/port-equipment/rail-mounted-gantry-cranes-4433174) carry their weight through bogies running on narrow rails. The [Kawagoe warehouse](https://www.tokyo-system.co.jp/tlf/branch/kawagoe02.html) has deep shade under its cantilever and short shadows inside the shutter guides. Keep the opening clear for trucks. The [bin bank](https://www.nisshin-nlc.com/products/silo/silo.html) has a dark lane under the elevated gallery. These are visual references only.

```
Lantern, metres in the pier frame       CT-75 looks from the inland corner
    z 0   quay edge, ship beyond           reverse from the water
     -7   rail and quay crane bogies       knee lights at +17.7
    -38   second rail
    -49   paired mast heads at +30.36
    -54   yard crane rail                  arc lights just inboard
    -63   first stack, 10 m deep
    -77   second stack                     suspended spreader above the gap
    -91   third stack
   -105   last stack
   -118   yard crane rail
   -136   apron edge                       CT-75, eye (113, 58.5, -140)

Basin, through an open lane             North Quay escape, one storey
    +6.16  awning soffit                    +5.49  lamp shield
    +5.86  sodium, 2.79 m out               +5.41  lens over door
           shutter and side guides          +3.20  landing, 2.98 m deep
     0     yard, look back under lip        +1.60  half landing on opposite side
```

All heights above the local pavement. The city places the old harbour kit 6 m higher, giving both the same pavement height of −4.5 m. Work in the original local coordinates so rotating the pier preserves the light paths. Reuse the harbour Block faces and the instanced market stair.

## Light paths

The useful test from [Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra) is to turn off the floor return with the camera and exposure held still. The lit concrete should stay bright. Look for the difference on metal facing the floor.

* [Pier](../../src/prototypes/lowbeam/freeway/city/depot-light.ts) observes the terminal's existing lamp and box calls. The top of the quay shares indexed vertices at the edges of the stacks and bogies. Sky light fades at the bearings. Each downward work light falls off with distance and angle, and a segment to the source tests the heights and overhangs of the intervening boxes. The ship and flashing marks keep their own lighting.
* A vertical face samples the paving just outside it. That sample includes the local sky, direct light and the colour of the concrete. The short path back to the painted face has its own visibility and angle tests. The return is capped at 9.2% of that patch before accounting for paint and height. This is a single diffuse approximation, baked into linear vertex colour when the city is prepared.
* Both sides of [Basin](../../src/prototypes/lowbeam/freeway/city/kilns.ts) and the Signal Ridge cold store share a [roller door](../../src/prototypes/lowbeam/freeway/city/loading.ts). On alternate bays the tube under the canopy lights the slats and apron. The light on the lower slats includes a small return from outside the guides. The hopper bank has one raised lane with darker concrete behind the cones and at the leg plates.
* The [escape stair](../../src/prototypes/lowbeam/freeway/city/stair.ts) samples three points on the lens above the exit. The return comes from the painted landing. The same geometry serves every storey.

The optional fifth argument to [depot](../../src/prototypes/lowbeam/freeway/city/depot.ts) separates the four cables, trolley, spreader and load on each yard crane. With no argument they remain in the terminal batch. Two 23 cm steel runners seat the 97 cm housing directly under the lower chords, clear of the diagonal braces. The sockets travel with the spreader. The moving parts cast no baked shadows. The lighting adds no per-frame updates, textures or draws.

## Camera checks

Use the [asset library](asset-library.md) coordinates. CT-53 looks from (−2204, 0, −1241) to (−2221, −1, −1240) at 39°. CT-49 view 2 moves to (−2206, 1, −1241) and looks at (−2221, 0, −1240) at 42°. These two cameras face the [street frontage](../../src/prototypes/lowbeam/freeway/city/fronts.ts). Check the separate terminal kit at CT-75 and CT-73, the hopper lane at CT-76 and both sides of the stair at CT-12.

The first matched pass used 960 × 540 on High, exposure 0.85, bloom 0.71, film grain time and motion held at zero. CT-75 showed a cooler pool on the inland rail and warm pools on the quay. Both versions used 14 draws including the film pass, with the hoists in the static batch. Disabling only the return changed the brightest affected channel by 6/255 in CT-75 and 8/255 at the near bogie. The pavement colours stayed identical. The three piers, Basin and the stair retained their original bounds.

For an installed close-up at the current street layout, look from (−2254.73, 0, −1244.15) to (−2271.73, −1, −1243.15) at 39°. On the next gallery pass check the Signal Ridge shutters, the joints between slat sections and the paired wheel housings. Those changes followed the first matched pass.
