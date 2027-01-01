# Lowbeam · Freeway city

The harbour has 30 pieces of land. Reclaimed plots have straight quay walls, fenders and paired floodlights. The northern headlands and the southern marshes slope into the water. Sea level is −8 m, with the working quays 3.5 m above it.

## Views from the road

Distances are local metres on the [freeway survey](freeway-layout.md).

| Link | Metres | What to look for |
| --- | ---: | --- |
| 0 · Quay Line | 0–620 | Market lettering and fire escapes give way to the channel viaduct and the gap between the office towers. |
| 1 · Foundry | 180–490 | The red lattice mast passes from the centre of the bend to the right of the car. |
| 2 · Glass Mile | 1,200–1,650 | The tunnel opens below a pair of chamfered towers and their glazed link bridge. |
| 15 · Beacon Hill | 295–550 | A revolving light picks out the edge of the northern headland. |
| 21 · Lantern Bridge | 600–1,100 | A gas carrier rides at anchor on the left. The terminal cranes rise over the opposite bank. |
| 27 · Ferry Road | 900–1,150 | Look left over the railing for the ferry, ticket office and work lights on the water. |
| 28, 49 · Hotel Row and Promenade | 298, 75 | The wheel grows above the hotel roofs, then sweeps past the left window. |
| 29 · Quay Line | 337–1,165 | The eastbound local climbs alongside the returning carriageway. Look right for the passing coaches. |
| 32 · Tidal Flats | 1,500–2,900 | Turbines on the offshore shoal turn beyond the cables of the crossing. |

## Building studies

At street level the two North Quay offices stand on V-shaped piers, with a recessed lobby behind the transfer beam. A 17 m roof rake and three successively narrower plant floors distinguish their crowns above the viaduct. See [Nikken Sekkei’s office studies, pp. 10–11](https://www.nikken.co.jp/ja/about/p4iusj0000001hyz-att/Journal-2012_winter.pdf#page=6) for the structural references. [JR East’s Takeshiba study](https://www.jred.co.jp/design/01_en.html) shows how terraces can step down from a tall block to the public waterfront.

The [market flats](../../src/prototypes/lowbeam/freeway/city/fronts.ts) divide their balconies with full-depth returns. Slatted guards, rainwater pipes and hanging signs sit forward of the window plane. A [shared flight](../../src/prototypes/lowbeam/freeway/city/stair.ts) scales to the height of each storey. The two 2.8 m runs pass on separate tracks and land at a door on every floor. The [Yōkōdai housing study](https://www.ur-net.go.jp/east/press/lrmhph000001l29h-att/ur2020_e1116_yokohama.pdf#page=8) informed the balcony screens.

Around the docks, sloping roofs admit light through upright clerestories. Shutter tracks, buffers and low task lights identify the loading platform, based on the [Kawagoe No. 2 warehouse](https://www.tokyo-system.co.jp/tlf/branch/kawagoe02.html). The hotel entrances use paired columns under a separate canopy. On the Promenade, the observation deck’s lights follow its outer edge and the Glass Mile bridge carries its floor on four truss bays. The painted gondola shells and dim glass took cues from [Yokohama’s night-time wheel](https://cosmoworld.jp/cosmoclock21/?lang=en).

The [three terminals](../../src/prototypes/lowbeam/freeway/city/depot.ts) share cranes and ships. Signal Ridge has a refrigerated store with rooftop compressors. A single girder carries the paired hoists at Dry Docks, informed by [Konecranes’ shipyard study](https://www.konecranes.com/equipment/shipyard-cranes/goliath-gantry-cranes). Lantern’s rail-mounted cranes straddle the container stacks, with the lifting trolley and trussed runway based on [Liebherr’s yard examples](https://www.liebherr.com/en-us/maritime-cranes/products/port-equipment/rail-mounted-gantry-cranes-4433174).

The [bulk stores](../../src/prototypes/lowbeam/freeway/city/kilns.ts) include the closed concrete bin bank at West Terminal, stepped cement silos at Kiln Cut, the exposed conveyor at East Cut and the roof-fed warehouse at Basin. [Nisshin Logistics](https://www.nisshin-nlc.com/products/silo/silo.html) shows the tightly packed quayside bins. The models are original. Reference photographs stay outside the build.

## Building and rendering

Await `prepareCity()` alongside the other freeway layers. Pass the scene and its shared pavement grain to `createCity(scene, grain)`. Update with the active eye after positioning the camera. Dispose the layer when leaving the network. The scene retains ownership of the grain. The CPU survey and atlas pixels persist for the next visit.

The [parcel survey](../../src/prototypes/lowbeam/freeway/city/parcels.ts) tests building footprints against all carriageways at 6 m stations, deducting half a sample interval from the measured clearance. Landmarks and event approaches take precedence over infill. At each garage, meet, rest stop and vista, reserve 18 m of left frontage plus a metre of clearance for 120 m on either side of the stop. The [fuel sites](../../src/prototypes/lowbeam/freeway/service-sites.ts) reserve the left 18 m for 160 m in both directions and 25 m through the central 140 m. Each setback follows the actual bend. Moving a bridge or junction warrants checking the nearby landmark and its full moving envelope.

The [city grid](../../src/prototypes/lowbeam/freeway/city/blocks.ts) groups the survey in 128 m cells. Five instance streams select buildings, stair flights, lights, mirror streaks and foliage around the current camera. Nearby glazing projects the eye ray into each room and shades its side wall, ceiling and partition. Distant windows use the same occupancy atlas. They keep 346 m behind the car for the mirror. A second projection of the taller lots carries the distant shoreline above the fog. The water shader intersects the eye ray with each reflected lamp and breaks the highlight across the waves. This approximates a reflection without a second scene render.

The original [harbour](harbour.md), [quays](quays.md) and [forest](forest.md) supply the room lettering, working piers, coach geometry and tree studies. The local train follows wheelset positions on its own distance table. Its two consists reset inside covered sheds. The train, wheel, beacon, rotors, steam and ripples use the simulation clock so a paused photo stays still.

## Verification

The paired survey covers 108 directed links and 291.90 km. At 1 m intervals the nearest city structure at driving height was a shop sign 19.20 m from the centre of Hotel Row, link 28. All 26 fuel sites and 22 destination forecourts were clear. The narrowest margin beyond the reserved frontage was 1.66 m at Bay 06. The elevated railway now stands beyond the return carriageway and leaves an extra 2.52 m at Overlook 07.

No instance buffer grew during a sweep of 2,202 views on High and 1,524 each on Fast and Ultra. In six locations, rendering the same time twice gave identical results for a paused photo, a mirror and reduced motion. Both fresh visits returned the geometry, texture and program counts to baseline.

At 1280 × 720 on High, the city took 7–11 draw calls. Across 19 matched views on the original survey, the building changes took the mean CPU update from 0.023 to 0.030 ms. GPU timer queries on an RTX 4090 with D3D11 measured a median of 0.231 ms and a 95th percentile of 0.334 ms, up from 0.227 and 0.283 ms. A separate 25-view pass with both carriageways measured 0.019 ms mean CPU update and 0.225 / 0.307 ms GPU median and 95th percentile. These figures cover the city layer alone.
