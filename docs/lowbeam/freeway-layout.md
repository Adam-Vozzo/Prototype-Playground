# Lowbeam freeway survey

Leave North Quay in the left lane, pick Market Slip at the mill and follow the cut back to the launch straight. Next time, stay right at the mill. About 715 m later, the westbound road divides again, this time between the kiln tunnel and the high road around West Terminal.

The 145.97 km [survey](../../src/prototypes/lowbeam/freeway/layout/survey.ts) describes an original harbour. The supplied map informed the mix of districts, long coastal drives and opportunities to cut across town. The road plan, names, coordinates and junctions were drawn for Lowbeam. All lengths below count directed centreline metres, including ramps. Each link appears once in the network total. The road centrelines span 13.35 km east to west and 10.48 km north to south.

## Driving the network

The start of link 0 is at `(0, 22, 620)`, looking north along −Z. The channel viaduct crosses overhead 322 m after launch. The first choice is at 620 m. Left leads to Foundry Row and right to Glass Mile. Advance signs give the two branches different badges. Pick a lane at each split. The sequences below skip merges and end on return to the starting link.

| Drive | First link | Choices in order | Distance |
| --- | --- | --- | --- |
| Early return through Market Slip | 0 | L L | 8.37 km |
| Kiln Cut and Old Customs | 0 | L R L L | 11.88 km |
| Signal Ridge and Salt Market | 0 | L R R R L | 16.12 km |
| Dry Docks and the hotel front | 0 | R R R L | 16.51 km |
| Cape Zinc and the inlet bridge | 15 | L L | 11.81 km |
| Dock Basin and Island Tunnel | 18 | R R R | 15.10 km |

The west coast has industrial blocks on the inside and Signal Ridge over the water. In the north, Cape Zinc descends into cover, emerges beside Zinc Quay and rises onto a bridge. Its western exit descends to the terminal. The inner exit swings across the inlet to Beacon Hill. East of the docks, Lantern Bridge is the high point at y = 55 m. The long southern road doubles back through tidal flats with a choice of marsh tunnel, canal road or the Customs flyover.

| Sightline | Link and local metres | What to look for |
| --- | --- | --- |
| Across the launch straight | X5 Channel Spur, 25 at 1,607 m | North Quay below the long eastbound straight |
| Above Old Customs | S8 Customs Cut, 35 at 3,474 and 3,528 m | Both leaves of the split passing underneath |
| Through the inner harbour | J3 Crown Ramp, 51 at 682 and 1,740 m | A low pass under X5, then a climb over Glass Mile before the tight turn |
| Out of the docklands | E3 Lantern Bridge, 21 at 1,040 m | The crest and descent along the outer shore |
| Through the north | N4 Cape Zinc, 16 at 555–1,700 and 2,740–3,640 m | The tunnel gives way to open road and the bridge |
| Across the southern causeway | S9 Ferry Rise, 42 at 624 m | Outer Bar beneath the returning traffic |

## How the roads meet

[Layout](../../src/prototypes/lowbeam/freeway/layout/index.ts) exports `links`, `startLink` and the `Link` type. IDs are the indices into the survey. Append new roads to keep map progress and GPS anchors stable. Each named junction stores its XZ position, clockwise bearing from east and elevation. Roads that share a junction use the same tuple. The side on an endpoint determines adjacency order, even when a branch curves back round later.

The shared deck has a half-width of 4.8 m. At a split the two outgoing centres are −2.4 and +2.4 m along the shared right vector. Their one-lane decks touch on the centre stripe. A car travelling from the full deck to a branch subtracts the chosen centre offset from its lateral coordinate. Add it when merging. Keep the car's heading relative to the road through the seam. Both tangents and the road plane agree there.

| Distance along a branch from its narrow end | Road shape |
| --- | --- |
| 0–16 m | Straight, level and side by side |
| 60 m | The two inside edges are 1.429 m apart at the barrier nose |
| 86 m | Each half-deck can start changing grade and widening |
| 190 m | Both are 9.6 m wide with at least 19 m between the inside edges |

[Alignment](../../src/prototypes/lowbeam/freeway/layout/alignment.ts) rounds the surveyed tangent intersections with circular arcs and Euler spiral transitions. The curvature increases and decreases continuously. Short intervening straights limit available radius while the paired 620 m lead arcs stay fixed. Elevations interpolate between local high and low points using cubic smoothsteps. The sampler inverts the grade correction so motion stays in road metres on a slope.

The source keeps one record per line, bend or vertical interval. Sampling looks up the relevant intervals directly. There is no array of per-metre frames at import. Calls to `at` and `tangent` accept a vector to reuse. `frame` returns independent vectors and follows the orientation of the original Lowbeam route. Distances outside an edge stop at its endpoints. The caller determines which adjacent road is visible ahead or behind.

The timers, steering, map, structures and selected path are separate consumers. A projected crossing alone gives no turn. An exit exists only where the graph splits.

## Verification

The directed graph has 54 links, 18 splits and 18 merges. Every link can reach every other link. Enumerating simple circuits by their lowest link ID gives 112 distinct circuits, of which 78 pass the launch. The longest uninterrupted stretch between choices is 9.89 km, from Beacon Hill through Tern Point to Lantern Strait. From launch, a tour of 73.72 km without repeating a link takes the exits `R L L R L R L R R L L L R R L L`.

The road lies between y = 7 and 55 m. Water is at y = −8 m. The sharpest bend is on J3, about 189 m in radius. J1, J2 and J3 carry all the sub-220 m bends, about 0.6% of the total length. The steepest grade is 5.04%. Eight tunnel intervals total 7.68 km and ten bridge intervals total 9.875 km.

The first pass exposed a height difference between adjacent lanes ahead of the median. The shared 86 m level section removed the step. A later driver-eye check caught a crest on Cape Zinc and a guardrail cutting across the Channel Spur approach. Flattening the first crest and leaving a longer straight on the second approach opened both views.

The sign plan places both 500 m and 100 m boards at all 18 splits. The bridge plan identifies all 15 openings, with clear pier locations and at least 20 m from the reserved opening to a bridge foundation station. These checks cover planned positions. The final meshes need a drive-through to confirm the result in play.

The private harness in `lowbeam.local/layout/` runs against the release files with Node 24. Run from the release checkout, using the host's shared CPU guard.

```powershell
$guard = Join-Path $HOME 'documents/github/Prototype-Playground/three-nights.local/gentle.exe'
& $guard 2 node lowbeam.local/layout/check.mjs 1 26
& $guard 2 node lowbeam.local/layout/furniture.mjs
& $guard 2 powershell -NoProfile -File lowbeam.local/layout/draw.ps1 badge
& $guard 2 powershell -NoProfile -File lowbeam.local/layout/draw.ps1 heights
& $guard 2 node node_modules/typescript/bin/tsc --ignoreConfig --noEmit --allowImportingTsExtensions --strict --noUnusedLocals --noUnusedParameters --verbatimModuleSyntax --isolatedModules --module esnext --moduleResolution bundler --target es2022 --skipLibCheck src/prototypes/lowbeam/freeway/layout/index.ts
```

- Sample every metre. Compare tangents, signed yaw change, distance, offset points and frame orientation. Check both ends of every link, including out-of-bounds calls.
- Walk outwards from each split and backwards from each merge at 0.25 m intervals. Translate the lateral offset at the seam, check both outside edges and verify the two branches diverge in the same order as the graph.
- Search neighbouring road segments in XZ for conflicts. At all 15 overpasses solve the two road curves again for every pair of lateral offsets from −6.5 to +6.5 m in 0.25 m increments. The smallest of these 42,135 separations is 20.34 m, between Customs Cut and Market Slip. This measures deck surface to deck surface, before subtracting the underside structure.
- Check routes to all 21 GPS places from each link's start, midpoint and end. All 3,402 routes must follow directed edges, reach the requested station and have the reported total distance. Reserve 18 m either side of toll and sprint markers.
- Check the divider 60 m beyond each split from both lane centres, 100, 150, 200 and 250 m before the split. The test uses a 1.22 m eye and a point 0.85 m above the road. This is a geometric sightline test. Traffic, glare and signs still need a human check in the integrated build.

On a first drive, try to find the short return from Foundry Row without GPS, then pass the same exit and pick Kiln Cut at speed. On the east side, try to spot the channel road above the launch and recognise the same crossing from the upper deck. Check that the tight Crown Ramp and the hotel bend offer enough warning in the rain.

### Independent graph check

With Node 24, the project dependencies and the shared guard, this also works without the private harness. Run from the project root. The two traversals check that every link can both reach the start and be reached from it.

```powershell
$probe = @'
import assert from 'node:assert/strict'
import { links, startLink } from './src/prototypes/lowbeam/freeway/layout/index.ts'
for (const direction of ['next', 'prev']) {
  const seen = new Set([startLink])
  for (const id of seen) for (const neighbour of links[id][direction]) seen.add(neighbour)
  assert.equal(seen.size, links.length)
  for (const trunk of links) {
    const arms = trunk[direction]
    assert([1, 2].includes(arms.length))
    if (arms.length === 1) continue
    const split = direction === 'next'
    const end = split ? trunk.length : 0
    if (split) assert.notEqual(links[arms[0]].code, links[arms[1]].code)
    arms.forEach((id, i) => {
      const branch = links[id], s = split ? 0 : branch.length
      assert.equal(branch.half(s), 2.4)
      assert(trunk.at(end, i ? 2.4 : -2.4).distanceTo(branch.at(s)) < 1e-8)
      assert(trunk.tangent(end).distanceTo(branch.tangent(s)) < 1e-8)
    })
  }
}
console.log(links.length, 'links,', links.reduce((sum, l) => sum + l.length, 0), 'metres')
'@
& $guard 2 node --input-type=module --eval $probe
```
