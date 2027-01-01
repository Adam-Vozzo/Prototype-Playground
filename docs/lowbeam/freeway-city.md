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

## Building and rendering

Await `prepareCity()` alongside the other freeway layers. Pass the scene and its shared pavement grain to `createCity(scene, grain)`. Update with the active eye after positioning the camera. Dispose the layer when leaving the network. The scene retains ownership of the grain. The CPU survey and atlas pixels persist for the next visit.

The [parcel survey](../../src/prototypes/lowbeam/freeway/city/parcels.ts) tests building footprints against all carriageways at 6 m stations, deducting half a sample interval from the measured clearance. Landmarks and event approaches take precedence over infill. The [fuel sites](../../src/prototypes/lowbeam/freeway/service-sites.ts) reserve the left 18 m for 160 m in both directions and 25 m through the central 140 m. Each setback follows the actual bend. Moving a bridge or junction warrants checking the nearby landmark and its full moving envelope.

The [city grid](../../src/prototypes/lowbeam/freeway/city/blocks.ts) groups the survey in 128 m cells. Four instance streams select buildings, lights, mirror streaks and foliage around the current camera. They keep 346 m behind the car for the mirror. A second projection of the taller lots carries the distant shoreline above the fog. The water shader intersects the eye ray with each reflected lamp and breaks the highlight across the waves. This approximates a reflection without a second scene render.

The original [harbour](harbour.md), [quays](quays.md) and [forest](forest.md) supply the room lettering, working piers, coach geometry and tree studies. The local train follows wheelset positions on its own distance table. Its two consists reset inside covered sheds. The train, wheel, beacon, rotors, steam and ripples use the simulation clock so a paused photo stays still.

## Verification

The clearance check sampled all 54 road centrelines at 1 m intervals, including the left frontage at all 13 fuel sites. The nearest city structure at driving height was a rail component 16.46 m from the centre of link 29. No instance buffer grew during a sweep of 1,103 views on High and 764 each on Fast and Ultra. Six replay, reduced motion and mirror comparisons matched pixel for pixel. Both fresh visits returned geometry, texture and program counts to baseline.

Across 13 views at 1280 × 720 on High, the city took 7–11 draw calls. The mean CPU update was 0.020 ms. GPU timer queries on an RTX 4090 with D3D11 measured a median of 0.176 ms and a 95th percentile of 0.340 ms. These figures cover the city layer alone.
