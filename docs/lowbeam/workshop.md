# North Quay · Bay 06

The coupe is parked just inside Shiohama's old freight depot. The night crew has left a jack by the loading lane, an impact wrench connected to the air line and a lamp turned towards the lift points. The office clock reads 02:04. A half-raised shutter opens onto the wet quay.

## Integration

[The workshop module](../../src/prototypes/lowbeam/workshop/index.ts) owns the room, practical lights, environment map and one planar reflection. The game owns the renderer, a dedicated Three scene, the car, the inspection camera, the interface and the HDR film pass.

```ts
async function openBay(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const { prepareWorkshop, createWorkshop } = await import('./workshop/index.ts')
  await prepareWorkshop()
  return createWorkshop(renderer, scene)
}
```

- Load on first entry. Concurrent calls to `prepareWorkshop()` share the same promise. A failed decode can be retried. Vite resolves the five WebP imports through `?url`. All asynchronous work stays inside functions.
- Place the car at the origin, tyres on Y = 0 and nose facing −Z. The inspection target is about 0.79 m above the pad. The default test eye is (4, 1.7, 5.8) m. The menu uses a shifted projection so the car remains clear of the left panel or the portrait controls.
- Each frame, update the vehicle and camera first. Call `bay.update(dt, camera)` with seconds, then draw the same scene and camera through the game's linear HDR pass. The mirror uses the camera's current projection, including view offsets. It restores the renderer's previous target, cube face and mip.
- The game may swap vehicles between frames. The floor selects the contact patch using the visible car root. The Aster is the default. `Kogane Ibis M36` uses a second baked patch. `Kogane Tobi 16T` scales that same indirect shadow to the shorter, narrower chassis. Its four contact shadows, headlamp spill and tail glow use the actual hatch dimensions. A renamed or nested root requires a matching selector.
- Keep the room for quick re-entry. Call `bay.dispose()` when releasing the showroom. It removes workshop objects and GPU resources, leaves the car alone and restores the scene's prior background and environment when still owned by the workshop. CPU image data remains cached for the module's lifetime.

## Picture

The supplied underground parking photographs informed the cool light on worn concrete, column protection and drain construction. The four supplied stills informed the low ceiling, compressed workshop silhouettes, local task lighting and lived-in crew room. Geometry, lettering, illustrations and surface fields were authored for this location. Reference images stay outside the game.

The [Afterlight lighting and materials write-up](https://developers.openai.com/blog/building-afterlight-with-astra) informed the combination of baked light with live highlights and surface wear. [The same geometry](../../src/prototypes/lowbeam/workshop/hall.ts) feeds both the light baker and the runtime batches. The baker traces area sources, shadows, diffuse bounces and short-range occlusion, including a parked shell for each body. A fourth-root encoding keeps faint reflected light in an eight-bit lossless atlas. Every chart uses pixel-centred UVs and bilinear filtering with mipmaps disabled.

Two local lights, a weak hemisphere fill and a prefiltered HDR cubemap illuminate the actual paint. The cubemap is filtered offline by Three r187. Additional broad strips in that capture give narrow fluorescent tubes enough area to survive filtering. The [probe decoder](../../src/prototypes/lowbeam/workshop/environment.ts) reconstructs the complete half-float mip chain on demand.

The floor reflects the live car and scene at half drawing-buffer resolution, capped at 920 pixels along the long edge. Surface roughness, wet patches, the cast-iron channels and small rain waves break up the reflection. The air, extractor fans, rain and harbour lights move. On narrow landscape layouts the camera can move outside the room. A camera-side cutaway and a gradual increase in headroom protect the view while the original lighting stays in place.

## Boundaries

The lightmaps and reflection probe assume this fixed room and a centred, stationary vehicle. The wheel contacts follow the stock wheelbase. Steering, a different wing, animated fan blades and small moving details use the static indirect solution. The floor reflection follows the rendered car and its current materials. A new vehicle silhouette or a relocated workbench warrants a new bake.

## Local authoring

The working files in `lowbeam.local/workshop/` are offline tools and reference captures. The shipped assets are under [workshop](../../src/prototypes/lowbeam/workshop/). The authoring machine uses the existing Node, Python, NumPy, Pillow, NVIDIA driver, CUDA 12.5 and Windows fonts. Only Three r187 and the five generated WebP assets are required at runtime.

Run authoring passes sequentially from the repository root. The private browser scripts expect the existing Vite instance at `http://127.0.0.1:5273/`. They launch muted headless Chromium with ANGLE D3D11. The local limiter keeps them within the shared machine budget.

```powershell
$env:OPENBLAS_NUM_THREADS = '1'
$env:OMP_NUM_THREADS = '1'
./three-nights.local/limit.exe 4 python lowbeam.local/workshop/texture.py
./three-nights.local/limit.exe 4 python lowbeam.local/workshop/ink.py
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/vehicle.mjs
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/vehicle.mjs ibis
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/pack.mjs
./three-nights.local/limit.exe 4 python lowbeam.local/workshop/bake.py final
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/probe.mjs
./three-nights.local/limit.exe 4 python lowbeam.local/workshop/prefilter.py
```

Regenerate the scalar fields or lettering only when their source changes. Refresh the two vehicle casters when the car geometry changes. Geometry, chart density or emitter changes require packing, baking and refreshing the filtered probe together. `bake.py quick` is the short iteration pass. The final pass samples up to 64 direct rays per source, then integrates four diffuse bounces with 128, 128, 128 and 256 rays per shaded texel. The result includes a separate receiver under the Ibis.

The final 2048 × 866 lightmap uses 1,711,798 texels, about 96.5% of the available space. The packer checks for overlapping charts, out-of-bounds coordinates and non-finite data. Keep the half-texel rounding tolerance in the model, as a single changed chart can shift the placement of many later charts across engines.

The eight largest signs retain 512 × 256 pixels each. Smaller labels use 256 × 128. The complete 1024 × 1792 atlas takes about 9.3 MiB as RGBA8 with mipmaps. The apron stores paint, wear and moisture in separate channels. The substrate stores aggregate, pores and roughness. Those two textures are scalar fields and must stay outside sRGB conversion.

## Verification

The local tests use the game's cars and film pass. The [desktop](../../lowbeam.local/workshop/parts-final/proof.png) and [portrait](../../lowbeam.local/workshop/parts-portrait/proof.png) inspection sheets use the game's upgrade animation, with the exhaust, front wheel and intake seen in that order. The Aster is on top and the Ibis is below it. All twelve frames completed without WebGL errors.

The [photo mode sheet](../../lowbeam.local/workshop/photos-final/proof.png) uses the game's separate photo camera. Four of the six views include camera roll, two also shift the projection, and all use depth of field. The [measured depth](../../lowbeam.local/workshop/photos-final/photos.json) at the centre of the wheel frame is 3.055 m for a nominal 3.06 m focus distance. The normal garage view still rendered after leaving the lens.

An [empty-scene check](../../lowbeam.local/workshop/optics-check.json) reproduced ANGLE warning X3595 in the game's depth-of-field disk shader. A local trial with `textureLod(packet,p,0.)` in place of `texture2D(packet,p)` removed the warning. The trial affected only that diagnostic page. The photos above use the game's original optics.

- An opaque silhouette test compared the full room with an isolated car at 256 × 144. The [Aster](../../lowbeam.local/workshop/orbit-aster.json) and [Ibis](../../lowbeam.local/workshop/orbit-ibis.json) each kept every visible car pixel at 60 poses. These cover twelve directions, the 4.5–8.5 m orbit range and two extended tablet views out to 16.93 m. This checks for room obstructions within the frame. It does not measure how much of the car a zoomed camera crops.
- The [filtered cubemap comparison](../../lowbeam.local/workshop/probe-final/compare.json) covered four camera positions. The offline probe and the live Three capture differed by at most one display level per colour channel.
- In [three disposal cycles](../../lowbeam.local/workshop/lifecycle-final.json) the renderer returned to its baseline of 20 geometries, 15 textures and eight shader programs. These are the harness's other resources. A deliberately failed reflection restored the previous render target and made the floor visible again.
- The [real garage session](../../lowbeam.local/workshop/game-final/play.json) covered [desktop](../../lowbeam.local/workshop/game-final/02-enter.png), [tablet](../../lowbeam.local/workshop/game-final/view-900x768.png) and [portrait](../../lowbeam.local/workshop/game-final/view-390x844.png) browser sizes. The [custom setup](../../lowbeam.local/workshop/game-final/03-custom.png) retained its paint, rims, wing and graphics after returning to the road and reopening the menu. First entry took 4.07 s and re-entry took 20 ms under the CPU cap. These times include the game's work between clicking Garage and displaying the tuning screen.
- The [Aster](../../lowbeam.local/workshop/aster-final/proof.png), [Ibis](../../lowbeam.local/workshop/ibis-final/proof.png) and [room details](../../lowbeam.local/workshop/details-final/proof.png) sheets use the workshop harness, without the menu. The five runtime WebP files total 2,708,804 bytes. The room has eight meshes, 68,270 triangles and 5,085,460 bytes of vertex and index data.
- The [preparation check](../../lowbeam.local/workshop/prepare-final.json) forced a failed image decode. Both simultaneous callers received the failure. The retry decoded each image once, and a subsequent call reused the cache.
- The [GPU timing run](../../lowbeam.local/workshop/timing-verify.json) used an RTX 4090 with Chromium's ANGLE D3D11 backend. At 1440 × 810 and quality 2, nine warm samples gave a median of 3.05 ms for the room, live Aster, reflection and HDR film pass together. The mirror pass measured separately took 0.95 ms. The full frame used 55 draw calls and 277,270 triangles including both views and post-processing. An [earlier run](../../lowbeam.local/workshop/timing-final.json) measured 2.50 ms for the full frame on the same shared machine.

The workshop passes the scoped strict TypeScript check with unused locals and parameters enabled. These are desktop Chromium measurements. The portrait cases check the layout and lighting within a smaller browser viewport. No handheld performance measurements were taken.

To repeat the checks on the same development setup, run the commands below one at a time. The first test is scoped to this module. The final two compare the stored lighting with a live capture and measure GPU cost after warm-up.

```powershell
./three-nights.local/limit.exe 4 node node_modules/typescript/bin/tsc --project lowbeam.local/workshop/tsconfig.json --noEmit
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/prepare.mjs prepare-check
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/play.mjs game-check final
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/parts.mjs parts-check
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/photos.mjs photos-check
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/orbit.mjs orbit-aster-check coupe
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/orbit.mjs orbit-ibis-check ibis
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/life.mjs lifecycle-check
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/compare.mjs probe-check
./three-nights.local/limit.exe 4 node lowbeam.local/workshop/bench.mjs timing-check
```
