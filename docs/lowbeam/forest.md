# Nami Pass forest

The early climb runs through still, cold stands of cedar. Young trees and sasa fill the banks almost to the rail. On the return run the rising sun catches the pruned trunks and silver grass from the side. The maples turn from green through ochre to red in groups, with the strongest colour on the approach to Old Shrine.

## Seeing it from the car

Distances are metres uphill from Breakwater. On the descent, subtract the distance driven from 6,000.

| Metres | View |
| --- | --- |
| 210–416 | The left bank stays wooded. Silver grass on the outside of the bend frames the first view of the bay. |
| 1,280–1,454 | Tall, dark cedar trunks and young trees close around Cedar Steps. On the descent, look for light on the grass just before the village. |
| 1,750 and 2,050 | Two breaks on the right give a view through the trees. |
| 2,240–2,512 | Gold broadleaf groups give way to a second stand of mature cedar. |
| 2,750–3,295 | The trees draw back from Kite Bridge. At 3,020 m the caldera is visible beside the steelwork. |
| 3,305–3,650 | Cloud Forest encloses the road again. Look downhill near 3,643 m for the low sun between the crowns. |
| 4,615–4,830 | Orange and red maples overhang the verge, then clear the approach to Old Shrine. |
| 5,300–5,510 | The last deep stand catches direct morning light. The right side opens before Sunrise Point. |

## Planting and light

[The stand survey](../../src/prototypes/lowbeam/ridge/forest/stands.ts) seeds each 48 m square separately. A jittered grid thins away from the road, with gaps and taller stands following broad waves in world space. Every candidate is projected against nearby runs of the route, including the other side of a switchback. Tree feet sample the same world-space height field as the land. The nearest road height sets a lower limit on overhanging branches.

[The verge](../../src/prototypes/lowbeam/ridge/forest/plots.ts) uses overlapping bands of short grass, silver grass, ferns, sasa and saplings. A shared gust moves across the bands. The stems flex toward their tips and use the same clock on every replay. Setting motion to zero freezes the foliage and the dapple on the bark.

When adjusting the planting, measure against every nearby bend. Keep bark at least 7.5 m from the centreline and allow for grass to sway as far in as 5.6 m. Branches over the central 12 m need 6 m of headroom. The start, village, bridge, shrine and summit have an extra 32 m of clearance on each side, including around the ends of each reserved interval.

[The light survey](../../src/prototypes/lowbeam/ridge/forest/shade.ts) paints root contact and the offset crown of each tree into a 1,280 × 4,096 single-channel texture. A horizontal shear fits the winding route at one metre per texel. A temporary height map traces light from the east at two heights, so the leader can catch dawn above a shaded trunk. The shaders use the pass's shared sky, sun, wetness and fog. Light reaches the bark through a second, finer pattern projected along the dawn sun.

## Geometry and textures

Up to five instanced draws cover distant crowns and stems, close trunks, cedar boughs, maple forks and the verge. A cedar has descending tiers of needle sprays. A maple has rising forks with smaller sprays folded along their length. The near trunk tapers through nine rings with a flared foot and broken lower limbs. Half-bare twigs below the living crown share a draw with the verge.

At distance, a narrow strip reconstructs a cylindrical normal and the same bark grain. A separate cutout carries the crown. Plots are copied to the instance buffer in 64 m bands, nearest first. This lets the rear-view mirror draw just the first six bands in one call, covering the corners of its 244 m frustum.

Both WebP textures were generated for the pass. In `canopy.webp`, each 512 px cell has luminance in red, wood or seed heads in green, warmth in blue and coverage in alpha. The four rows contain cedar crowns, broadleaf crowns, branches and ground cover. The sprays were built from tapered stems, curved forks, fans of needles and individual blades. The renderer premultiplies before mip generation and limits the sampling footprint at grazing angles. In `rind.webp`, warped vertical fibres form the bark. The channels hold its value, cross-grain slope and a mottled mask used for moss and projected light.

## Integration

Await `prepareForest()` with the other pass assets. Call `createForest(scene, air)` once, then `update(view, camera)` after the main camera and atmosphere have been updated. Call `dispose()` when removing the pass. Trees are packed into 32 m plots. Padded visibility checks allow the camera to move a few metres before refreshing the instance buffers. The ranges below are upper limits. Plant detail fades at slightly different distances so whole rows never vanish together.

| Quality | Tree detail | Fine grass | Tall undergrowth |
| --- | ---: | ---: | ---: |
| Fast | 34 m | 39 m | 86 m |
| High | 48 m | 62 m | 136 m |
| Ultra | 68 m | 87 m | 191 m |

`forestShadows()` supplies the pavement bake with one world-space tuple per tall tree, ordered as x, foot height, z, crown radius and total height. `forestShade()` supplies a shared red-channel data texture. Bind it as `forestMap` and include `forestShadeGLSL` to sample `forestOcclusion(world.xz)`. Zero means clear ground and one means deep cover. The last forest instance releases the map.

