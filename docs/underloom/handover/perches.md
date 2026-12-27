# Above the ordinary way

27 December. All 156 placed rooms, assuming Tacking and Catch. The first survey found 2,768 candidate ledges and 5,840 possible pin footholds. The flooded Crank Hall had no dry start. With the water lowered I found one ledge and no exit. Coordinates are local metres (x, height, z). Throw counts start at doors, beds, spawns and the ordinary routes to items.

Since the first survey the Storm Door, Index and the crossing from the Canyon to the Ear have been built out. See [Cards](cards.md). The new survey found no exits from the Index or Ear. In the open Canyon seven perches lead to the rail, an open drop or the crossing. Replay the climb and the dash with the command below. The remaining leads start with the Dripping Stair and the last fold in the Roll.

## First survey, in order

1. **Over a wall and into another room.** In `cards.canyon` the survey found two throws to the western stacks. I replayed the second from (-32.19, 43.28, 11.82). Ravel stood at (-35, 52, 5.7). In a separate test from that rim a southwest jump, then a dash five frames later, landed in the Ear at (-41.9, 36.6, 13.1) in Canyon coordinates, above the door. A plain jump fell short and triggered rescue. Keep the valley view and either give the shortcut a proper landing or finish the outside of the stacks.
2. **Above a lid or a wall, then a fall and rescue.** In `cards.index`, throw from (12.21, 32, 9.42) to (-4.23, 38.91, 10.22). Ravel landed on the ring at 39.08. From the eaves at 39.36, jumping and dashing north or southwest towards Misfiled triggered rescue. South led to the lintel at (-11, 37, 24.36), still in the Index. I could not repeat the predicted crossings into Misfiled or the Press. Keep the shaft open and give the ring a proper edge. The Dripping Stair (`thrums.stair`, already in other hands) has a real landing at (8.66, 39.65, -5.43) above the paper roof. Dashing east off it triggered rescue, as did going south from the last fold in `roll.outer` (-24.2, 31, 7.8). Check `moth.rootdrop` next. Four throws suggest a way out northwest at 77.9. The cloth stops at 78 and the light at 79.4 carries nothing.
3. **Seeing through a shaft.** In `thrums.ropewalk` look down towards the bob from (-5, 1.3, -13.4) and from a pin above it. Check the water and lights below in motion. There was just one bare line of sight each in `creel.flue` (southeast from -10.3, 5.9, -0.3), `roll.core` (northwest from -3.7, 17.9, 13.7) and the open Drying Loft (southeast from -17.8, 14, 2.6).
4. **Seeing a distant building too near, or a wall from behind.** Begin with the Laced Stair (west from 12.6, 9.5, -3.8), Chute (south at 37 m) and the Dowager’s Perch (south towards the Hoist Head). Then the two Racks, Washing and Thread Bridge. Look along the exposed edges from the first high ledge. Keep long views and give any exposed cut ends thickness and support.
5. **Leave the open drops and check the sills last.** Town and Undercroft, Drifts, the open Creel, Crown and Reed are made to be looked out of. A fall followed by rescue is normal there. In `moth.garden`, `moth.silkshaft`, `moth.rootdrop`, `roll.outer`, `roll.galleries` and `roll.stairs`, the short landings just outside the plan are beside doorways. Check against the built thresholds before filling them. The high exit in `roll.stairs` takes eight throws and was blocked in the survey with the neighbour present.

Leave with the other builders the Ropewalk, Snips’ Gallery, Combings, Dripping Stair, Mooring, Hoist Head, Run, Crown Stair, King Post, Storm Cellar, the dream and the town views. No closed-room escape showed up in the Gallery, Combings, Hoist Head, Run or Storm Cellar. The Mooring, Crown Stair and King Post are open. The dream uses flight.

## How to check

```
node tools/underloom/perches.mjs cards.stormdoor
node tools/underloom/walk-node.mjs --room cards.canyon --door ca-1 --script tools/underloom/checks/perches.js
node tools/underloom/perches.mjs --all --json out/perches.json
node tools/underloom/perches.mjs treadles --flags "#treadler"
node tools/underloom/walk-node.mjs --room cards.stormdoor --script tools/underloom/checks/perches.js --query "try=roof"
```

One room prints every perch. A region or the whole game prints examples. Follow `parent` back to the numbered seeds in the JSON. `from`, `hit` and `at` feed the replay in `checks/perches.js`. For views, yaw zero is south, 90 east. A gap records the launch, crossing, end and the alternative with the neighbour awake. A view records the feet, direction and aperture. `back` means only the reverse of a face showed up. `void` means no drawn surface. `close` means a stand-in less than 17 m beyond the opening.

These are leads. The survey samples static surfaces at 40 cm, traces the first pin strike and tests the pull, clearance and a sprint jump with the game’s solids. Each destination assumes a clear run-up and the full sprint speed at take-off. It can miss narrow footholds, moving starts, swings and trick releases. It assumes the ordinary ways work. Rivals for aim, moving scenery, changing water and the rooms actually awake can change the result. At water level the survey assumes a swimmer can reach a dry lip.
