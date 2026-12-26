# The Creel: handover

## What this is
The Creel (15 rooms, racks and bobbins), built, dressed and mostly walkable. Plan: `src/prototypes/underloom/world/plan/creel.ts`.
Code: `world/regions/creel/` (`low.ts`, `high.ts`, `west.ts` shapes, `sites.ts` shared numbers, `index.ts` live). Walker: `tools/underloom/ways/creel.js`; check: `tools/underloom/checks/creel.js`.

## Where it stands
`room.mjs creel`: nothing wrong ("look at" notes remain; the missing-way ones are things `ways/creel.js` covers).
Full walk with `running+catch` (all 15 rooms), then the fixes below re-walked one leg at a time.

| Room | Goes | Does not, and why |
| --- | --- | --- |
| beltfoot | both ways | |
| lowracks | every pair | cr-1>cr-2 is flaky: the walker misses the third rolling bobbin and passes on a second run. cr-lint-1 reported out of reach (whole-game walk; not looked into) |
| counting | both ways | cr-13 latched until opened from the High Racks (meant) |
| turning | both ways (with tacking or ladder) | |
| spindles | cr-6>cr-5 fixed and walked; cr-5>cr-6 passed in the builder's last run | cr-notion-bobbin reported out of reach (not looked into) |
| crabshelf | nothing to walk without bias | with bias, cr-4<>cr-14 does not go: the builder's long fall in `ways/creel.js` ends on a shelf at y 10.9 instead of 5.9. Unfixed |
| highracks | every pair, chute included | |
| windgap | wind>7, wind>15, 7<>15; climb now reaches the top shelves (36.9) | cr-7/cr-15 > cr-wind: the ring holds, but the throw off it passes under the window sill and the hero lands at the bottom. cr-page-gap not reached |
| washing | both ways | cr-pin-wash: "there is no floor" at it (30.8, 0, 9.3). Real fault, unfixed |
| threadbridge | both ways | |
| dowager | both ways | fight not retested by me (boss owner) |
| run | 11<>12 | cr-behind>cr-11 with everything learnt: "stands on nothing" at 6.3,60,6. cr-behind>cr-12 not rechecked |
| hoist | both ways | |
| reacher | one door, needs bias | unreachable while crabshelf's fall fails |
| flue | 15>16, harness>15, harness>16 | up to cr-harness with bell: "gave up" / "tried six times". cr-16>cr-15 not rechecked |

## What I was in the middle of
1. Window sill (`high.ts` windgap, mark `ring` at 4.6, sill+6.4, 7.7; sill is y 32, deck from x 9.6). Thrown from the shelf at (-10.7, 36.9, 2.3) the hero leaves the swing near (7, 37, 8) and drops almost straight. Something may stop him (post at x 7.4, the boarding at z 5.86), or the throw is too weak. Trace it frame by frame; then either widen the sill deck westwards a metre or two, or move the ring. A ring 1 m nearer the shelves did worse.
2. Crabshelf's bias fall (needed for the Last Reacher).
3. The washing pin's floor, then flue up to the Harness.
4. Items with all stitches: lint, bobbin notion, gap page, gap lint.

## How to work on it
    node tools/underloom/room.mjs creel --brief
    node tools/underloom/shot.mjs --room creel.lowracks --script tools/underloom/checks/through.js --query "rooms=creel&knows=running+catch&budget=420"
About 150 s once it starts; the browser queue can add many minutes. `rooms=creel.windgap,creel.flue` does only those.
For one leg, a script with `drive()`, `d.start(room, door)`, `d.walk(to, from)` answers far quicker.

## Learnt the hard way
- The walker's own hop from the edge of a shelf fails where a run-up makes it easily (Wind Gap's side shelves). Give it points, not `walk()`.
- The line reaches 17 m: the Wind Gap ring is about 16.4 m from the only comfortable throw.
- Spindle tops can be stood on (y 15); a thread ride that ends at a spindle's middle can send the walker up it. Stop short (`thread(a, b, null, 1.9)`).
- The browser bundles the working tree: somebody else's half-saved file stops every run.

## Against the bar (worst first)
From the builder's last pictures and geometry, not from a fresh look.
1. Very dark, one brown value: at thumbnail size most rooms can't be read, and the way on is not led by light.
2. Rooms are tall boxes lined with the same racks; Low Racks, High Racks and Counting look alike.
3. The Wind Gap climb is shelves stuck to a blank wall, nothing to see but boards: platforms, not things.
4. Window sill, washing pin and Reacher are promised and cannot be had.
5. Pleasure: the Low Racks' length with lamps down it, and the rolling bobbin roads.
No room has a score in `docs/underloom/score/`.
