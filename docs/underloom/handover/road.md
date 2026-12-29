# The road: how far a hero walking by itself gets

## The last stitch, 29 December

After the Core the thread goes to the Old Kite and its feather before Mr Snell. The route still crosses 103 doors from Quillon to the Hook, visits 89 different rooms and makes 15 return visits. Allow 26 min 39 s for the walking alone if you count the plan's seconds for each room left. The fight and the lesson come on top.

The brass key goes past overhead in the Slate Field. In the Roost follow the string across the straw until the Kite wakes. The Sword-Arm opens when you take the feather. Jump again in the air to reach the hundred lint under the red bow. The bow then flies out towards the Sword-Arm. `checks/crown.js` with `part=bias` tries both jumps. `node tools/underloom/plan/fate.mjs` also checks the way on from old saves on the far side of the seal.

## From the Last Card to Woad, 29 December

After Unpick the thread takes four doors to the pumps, down from nineteen. They are `ca-17`, `ca-waste`, `dy-1` and `dy-5`. Counting each return to a room on the thread's whole road, including the starting room on its first visit, gives 15 returns, down from 28. These counts come from the stages in `tools/underloom/plan/fate-stages.mjs`.

Walk straight through the seam and let go at the lip. The tin carries the hero 228 m down to Vent Foot in about 24 seconds. For lint, steer through the brass buttons. Steer left onto the green strip at the first landing for the old flap to the High Racks. The bucket there still goes up. At the bottom the lit door leads to Mixing and the lift goes back to the Vent. Run `checks/cards.js` with `only=slide` for the hands-off ride.

## What this is

A test hero plays the whole game on foot, room after room, in the order the plan's typical player would, with exactly what they have by then: `tools/underloom/checks/road.js`, with `drive.js` (hands, feet and looking for a way), `knacks.js` (between walls, up webs, from ring to ring, off an edge with the hat open) and `ways/<region>.js` (ways written down because it can't think of them). Bosses, scenes and errands count as done as soon as it is there: **this proves rooms and doors, not fights, talk or fun.**

## Where it stands (25 December, commit bce325d)

**It gets from the first bed to the last room.** 426 steps, 144 of the 156 rooms, none missing, none complaining. **254 of 272 ways through rooms walked, 54 minutes on foot; 81 of 113 things picked up** (253 in the last whole run; the climb from the mooring to the Harness was mended after it and walked by itself). After a failure it is set down behind the door and goes on. So these are the places where a person might be stuck too, or where only the walker is. Nobody has yet gone through them by hand.

Ways it could not go. *Room* means I think the room is at fault, *walker* that a person probably manages, *?* that I don't know.

| Room | Way | What happens | |
| --- | --- | --- | --- |
| selvage.town | cr-hoist, or se-stove, to se-mooring | finds nothing it can stand on nearer than -15.6, 24.9, -44.6: how does one get up to the mooring from the streets? It is the way from the town to the Harness: **look here first** | ? |
| selvage.mooring | ha-moor to cr-behind | stands on something the check doesn't take for floor, at 9.9, 66, 1 | walker |
| treadles.firstsump | tr-5 to tr-4 | under water, after the lead: nothing to stand on above -4.9, 17.2, -9.4 | ? |
| treadles.windlass | tr-3 to tr-1 | swims in the doorway and doesn't get through | room |
| thrums.landing | tr-door to th-20 | hangs on the wall below the latch, can't reach it (-18.3, 26, 1.3) | ? |
| cards.blanks | ca-12 to ca-11 | jumps at the door and slips off the step before it | ? |
| creel.run | cr-behind to cr-11 | as at the mooring, at 6.2, 60, 6 | walker |
| creel.lowracks | cr-3 to cr-thrums | the door is at the foot of an iron chute that is open only at the top, 17 m up, by the rings beside it. The way written down is older than the chute and stops at its grating | walker |
| drifts.drums | dr-7 to dr-8 | stands still at 0.3, 8, 10.9, 4.7 m short. By itself, fresh, the same way goes: something that has happened by then changes the room | room |
| drifts.pickerhall | dr-9 to dr-10 | pins thrown up the wall, and not from the last one to the top | walker |
| dye.kermeswall | dy-7 to dy-8 | slides down the wall under the latch | ? |
| dye.mixing | dy-1 to dy-5 | the door is 24 m straight below, and it doesn't let itself drop there | walker |
| dye.boiler | dy-10 to dy-11 | misses a jump up to 2.9 m, at -15.2, 0, -8.9: the first step of the climb is too high, or too narrow | room |
| dye.madder | dy-3 to dy-12 | runs up against the wax in the doorway, which it doesn't know how to melt (Wick). Never tried by hand | walker |
| drifts.vent | dy-vent to dr-14 | tries to go up a 21 m shaft wall by wall, and falls out of it at 4 m | ? |
| harness.crownstair | ha-19 to kr-stair | comes in at the bottom, and the way written down begins at 24 m, where ha-18 comes in. The climb below that is not written: up the outside, with hat and wind | walker |
| reed.rowend | re-3 to re-4 | clings beside the door, one room before the end | ? |

Things it could not reach:

- **There, but no floor under them, or not there at all: probably the room.** creel.washing `cr-pin-wash`, harness.nave `ha-patch-nave`, thrums.westfray `th-patch-rag`, roll.rubbings `ro-notion-partner`, harness.stopped `ha-page-stopped`, dye.waxworks `dy-notion-wax`, selvage.cellar `se-pocket-cellar`, creel.crabshelf `head-gaff`. Some may come out of a fight, a talk or something one breaks.
- **`tacking` (drifts.fold), a stitch the game needs:** it is given in talk, and the hero doesn't talk. Play this one by hand.
- **No way found, high up mostly:** creel.spindles `cr-notion-bobbin`, selvage.town `se-spool-kettle` (it hangs 24 m above the steam that should carry one), selvage.mooring `se-page-mooring`, harness.choir `ha-spool-choir`, harness.updraft `ha-lint-2`, harness.penitents `ha-notion-chalk`, harness.gallery `ha-temper-window`, crown.weathercock `kr-patch-cock`, moth.firstfold `mo-lint-1`, cards.index `ca-patch-index`, cards.yard `ca-notion-tape`, cards.holes `ca-spool-holes`, drifts.field `dr-lint-1`, dye.weld `dy-notion-soap`, dye.kermeswall `dy-patch-wall`, dye.dryingloft `dy-lint-1`.
- **The walker's own fault:** moth.market `mo-pin-market` (three swaps, beginning with a mushroom it doesn't have); crown.walk (its way file asks for a point 20 m up).

## What I was in the middle of

Making the last 18 ways go, in the order they matter to somebody playing: the town up to the mooring, `tacking`, the four in the Dyeworks, the Crown stair, then the rest. At each: first `way.js` with `tell=1`, then stand there yourself (`#/underloom?room=dye.mixing&door=dy-1&debug=1`). If you get through, write the way down in `ways/<region>.js`. If you don't, the room is wrong, and that is what the road is for.

## How to work on it

```bash
node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/road.js --keep road.json --visits 30 --lines 300 > road.txt
```

About ten minutes on a quiet machine. The last list in `road.txt` counts. After mending something, the same with `--query again=1`: from the beginning, but walking only what it couldn't. `--query seed=3` is somebody more curious, in another order; never run to its end. One way or thing by itself, a minute:

```bash
node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/way.js --query "do=dye.mixing:dy-1:dy-5,harness.choir::ha-spool-choir&knows=running+ladder+plumb+catch+bell&tell=1"
```

Every door to every other in a region, whatever the plan says about the order: `checks/through.js --query "rooms=dye&part=1/4&knows=running+catch"`.

## Learnt the hard way

- A scene holds the hero still, and then every room after it "fails". `drive.js` now skips scenes and talks, and says at each failure what has hold of it.
- After any change to `drive.js`: `node --check --input-type=module - < tools/underloom/drive.js`. A slip there stops everybody's checks at once.
- The plan lifts a latch in passing and doesn't say so; `road.js` allows for it. "It is latched" is therefore worth looking at.
- "Tried six times" while the place in the line is the door it came in by means that it never moved: held, or standing in something.
