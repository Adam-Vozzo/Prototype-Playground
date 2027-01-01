# Nami Pass terrain

At Breakwater, the first bend drops away to a sliver of water. The inside bank closes in through Cedar Steps. The cliff opens at Kite Bridge, where the light comes through the inlet from the east. Beyond Cloud Forest the uphill side changes at the switchbacks. The straight at Sunrise Point brings the water back into view.

The pass has an original plan and profile. The alternating open crests and deep folds in [these West Izu views](https://yamap.com/activities/1166254/article) informed the spacing of the ridges. The irregular joints and broken shoreline on [this Jōgasaki walk](https://note.com/origo_hike/n/nd2c1ccbcda35) informed the rock shapes. All terrain, rock geometry and surface maps are generated in the game.

## Reading the route

Distances run uphill in metres. Left and right follow the uphill driver, including during the return trip. Sea level is Y = 0 and the bay lies to the east, along positive X.

| Station | Land beside the road |
| --- | --- |
| −160–130 | Both sides follow the start straight out to 24 m. |
| 216–416 | The right side drops at 6.5 m from the centreline. The cut fans out towards the bay. |
| 600–1,170 | A shelf follows the grade on the left at Mill Village. |
| 1,750 and 2,050 | The gullies open to the right before The Bluff. |
| 2,880–3,192 | The road crosses a tidal gorge. The channel bends inland, the mouth widens eastward and both abutments sit on rock. |
| 4,950–5,100 | The left shelf carries Old Shrine. |
| 5,690–5,940 | The right side falls away beyond 6.5 m. On the left the summit shelf starts at 5,770 m. |
| 5,970–6,140 | Both sides have room for the finish apron. |

## Height and geometry

[ground(x, z)](../../src/prototypes/lowbeam/ridge/land/height.ts) takes **world** coordinates and returns the elevation in metres. It works before preparation, including when the forest and the sunlight survey start first. For a route offset, get the point with `ridge.at(s, offset, 0)`, then query its X and Z. The height describes the continuous ground, including the bed under the bridge. The visible triangles interpolate samples of that surface. Loose blocks, projecting ledges, pavement, buildings and water have their own surfaces.

Near the road, a spatial index finds the closest stretch. Two corrections using the tangent, slope and curvature resolve its station even on an inside hairpin. The ground meets the shoulder 14 cm below grade. The road mesh covers the opening between the two banks. [The crossfalls](../../src/prototypes/lowbeam/ridge/land/relief.ts) control the rise of each cut and the fall of the outer bank. Farther out, neighbouring turns influence the same grid. This lets one hillside support several traverses. Warped ridges, drainage and a series of coastal profiles carry the folds down to the sea.

[The mesh](../../src/prototypes/lowbeam/ridge/land/terrain.ts) uses 128 m patches with cell sizes from 1 m at the shoulder to 64 m inland. A finer neighbour splits the adjoining edge in half. Both levels use the same vertices at the patch boundary and share the normals of the fine surface. The bridge has extra detail down to the water. [Rock bodies](../../src/prototypes/lowbeam/ridge/land/rocks.ts) follow the cuts, the contours of the gorge and the outer shoreline. Their buried feet widen into the slope and their caps follow the local dip. Small stones sink into the bank at the end of their draw range.

## Colour and light

[Three repeating 512 × 512 maps](../../src/prototypes/lowbeam/ridge/land/grain.ts) carry stone fractures, ground litter and broad changes in cover. The first two encode surface slopes in red and green, derived across the wrap seam. [The shader](../../src/prototypes/lowbeam/ridge/land/finish.ts) projects the stone on three axes, so the grain carries around vertical faces. Damp streaks, mineral colour, moss and a darker splash zone break up the projections. Wetness changes both diffuse colour and highlights.

A [four-metre elevation grid](../../src/prototypes/lowbeam/ridge/land/surface.ts) records the slope of the eastern skyline and the fraction of open sky at each vertex. The moving sun crosses this skyline with a soft edge. The ambient term retains at least 40% access before canopy shade. The optional forest mask attenuates ambient light by up to 56% and direct light by up to 92%. The surface writes linear HDR colour through the shared ridge fog for [film](../../src/prototypes/lowbeam/film.ts).

## Integration

Await [prepareLand()](../../src/prototypes/lowbeam/ridge/land/index.ts) alongside the other pass assets. Generation yields between short batches and caches its result. Call `createLand(scene, air, trees?)` once per scene. The optional `trees` object supplies a borrowed `map` and a GLSL string defining `float forestOcclusion(vec2 xz)`. Update the air and main camera, then call `land.update(view, camera)` once. Call `land.dispose()` to detach both meshes and release their GPU resources. Cached CPU data survives for the next race. The forest owns its shade map.

High and Ultra reuse the main selection for the [rear glass](../../src/prototypes/lowbeam/cockpit/rearview.ts). Keep all patches within 265 m, subject to each rock group's range. The mirror's far plane sits at 244 m, but its corners reach 336.3 m from the eye. Out to 338 m the selector therefore keeps patches outside the main camera's field of view unless terrain hides them.

[Visibility](../../src/prototypes/lowbeam/ridge/land/sight.ts) uses the lowest elevation found across both mesh resolutions in each 16 m square. Road holes and water cannot hide another patch. A patch leaves the draw list only if it lies outside the view and mirror allowance, exceeds its rock range or an entire intervening cross section rises at least 2 m above every sightline to its bounds. [The renderer](../../src/prototypes/lowbeam/ridge/land/render.ts) combines the surviving index ranges in one draw for the ground and one for rock. It updates the index buffers only when the selection changes.

## Route checks

The terrain has 162,390 shared vertices after removing unused samples under the road and sea. The two meshes together use about 13.1 MiB of vertex and draw-index buffers. The three texture mip chains add 4 MiB.

The clearance sweep sampled the rendered triangles every 12.5 cm along the full 6,400 m alignment, including both aprons. At both mesh resolutions the highest surface under the 9.6 m road stayed more than 13 cm below grade. Both shoulders had continuous coverage out to 5.45 m, apart from the open span. An edge check found no internal cracks or inverted triangles at either resolution or with neighbouring patches switching detail. The nearest sampled rock was 5.96 m from the centreline.

In Chromium, 42 main-camera views matched the same frames drawn with terrain occlusion disabled, pixel for pixel. All 66 rear buffers also matched a control that drew every patch within range. Include the descent at 2,890 m in mirror checks. The edge of the glass can see across the gorge there.
