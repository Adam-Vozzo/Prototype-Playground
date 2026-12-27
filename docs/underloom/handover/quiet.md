# Quiet stretches and living things on the main road

Counted on 28 December 2026 at dcbcec9f, in the new order of the road (the Reader and Unpick straight after the Toll). This page only says what is there. What to do about it is not decided here.

## In short

- **Two thirds of the running time there is nobody about.** 1724 s of running, 1124 s of it with nobody in sight who is doing something.
- **The longest quiet stretches are 80, 71, 65, 61, 53 and 51 s.** The worst place is the Cards: canyon and index are empty and the road goes through them twice (65 s in, 71 s out). The longest single one is from the Crank Hall up to the presser.
- **Until 4bf3f28a a good part of the animals was missing.** Whatever stood in a room more than 5 m below the hero's own fell out of the world while the room was being made. 238 fell on one run along the road, in 48 rooms; now it is 1. Met on the road: 165 before, 269 now.
- **Thirteen rooms of the road were empty when one first came in, and are not now:** thrums.longdrop, thrums.landing, treadles.drygallery, drifts.field, drifts.fold, moth.hem, moth.firstfold, moth.garden, dye.mixing, dye.boiler, treadles.firstsump, treadles.chapel, reed.batten.
- **The same mistake is still there for loose things** (crates, jars, lint). See "Loose things" below. Not mended.

## How it was counted, and what that is worth

`tools/underloom/life-road.mjs`: the real game in Node, without pictures. The hero is moved along the thread's own line, in by the road's own door, 142 steps in 89 rooms. "Before" is the same code with the old rule for falling switched back on.

- The seconds are for running at 6 m/s without stopping. Nobody plays like that, so **real quiet stretches are longer**. Climbing, swimming and looking about are not in it.
- "Met" means within sight (22 m indoors, 40 m in the open) and doing something. People count as well as animals.
- Fights and riddles are not measured. They end a quiet stretch.
- The hero is moved, not played: nobody is fought or fled from. "Mind the hero" says who took notice.
- Counted once each way. Animals wander, so a number can differ by one or two from run to run.
- Kinds that are in the plan but that nobody has made yet (the swarms, such as deckle and punch in cards.lacestair) are not there and not counted.
- A room that is made again is counted again under "Lost on the way in", so that column can be higher than the number living there.

## Set down only once

- **Animals of the plan** come back by themselves after 8 minutes awake or a sleep. But the number still alive is written into the save, so one that fell was written down as gone until then.
- **Set down by the room itself, in no count:** the sixth Fleece (drifts.walk), the Beadle of the hushing, the tatters of moth.market and the larder, Small Bight in thrums, the sleeping shears in creel, the nib, chorister and fleece of the town, the nib in thrums. In this run the six tatters of moth.market were lost this way (beside the road).
- **Staged meetings** are in two rooms only: cards.holes (linkman, on the road) and cards.yard (shuttlejaw and shears, beside it). They are made again until the hero has seen them end, so none was used up unseen. The linkman was on cue before and after.
- I found no staged meeting that was noted as played because its animal fell. The bosses were not looked at for this.

## Weak spots of this page

- **Frame time with pictures was not measured.** The five fullest rooms have two to nineteen times as many animals alive as before (neighbouring rooms included). The slowest steps have become dearer in thrums.ropewalk (7.6 to 13.6 ms) and drifts.mill (7.8 to 13.4 ms), and that is without drawing anything. The machine was shared, so read these as rough.
- One glim still falls in treadles.drygallery. Cause unknown.
- creel.threadbridge (shears) and harness.court (beadles) show fewer than planned. Cause not looked into.

## Loose things that vanish the same way

`sim/goods/body.ts:186` (6 m) and `sim/goods/pickup.ts:100` (4 m) still compare with the floor of the **hero's** room, as `creature.ts` did. A loose thing in a much lower room is gone before one gets there. 68 on this run; the list is at the end of the tables. The mend would be the same as in 4bf3f28a.

## The tables

### Room by room

| Step | Room | For | Seconds | Living there | Met at something | of them mind the hero | Quiet s |
|---|---|---|---|---|---|---|---|
| 1 | selvage.town | tacking | 11 | 3 nib; oakum, quillon, threes, hob | 1 quillon, 1 hob, 3 nib | 3 | 1 |
| 2 | selvage.undercroft | tacking | 12 | - | 3 nib | 3 | 12 |
| 3 | thrums.ropewalk | tacking | 37 | 4 nib, 2 snips; threes | 4 nib, 2 snips | 5 | 3 |
| 4 | thrums.fringe | tacking | 13 | 4 nib, 1 heddle | 5 nib, 1 heddle | 4 | 2 |
| 5 | drifts.lintgate | tacking | 7 | 3 nib | 3 nib | 3 | 2 |
| 6 | drifts.field | tacking | 16 | 3 nib, 5 fleece | **nobody** |  | 16 |
| 7 | drifts.fold | tacking | 7 | 2 fleece; wray | 1 wray, 1 fleece | 1 | 5 |
| 8 | drifts.fold | ladder | 0 | 2 fleece; wray | 1 wray |  | 0 |
| 9 | drifts.field | ladder | 16 | 3 nib, 5 fleece | 1 nib |  | 13 |
| 10 | drifts.lintgate | ladder | 7 | 3 nib | 3 nib | 3 | 3 |
| 11 | thrums.fringe | ladder | 14 | 4 nib, 1 heddle | 6 nib, 1 heddle | 6 | 2 |
| 12 | thrums.ropewalk | ladder | 10 | 4 nib, 2 snips; threes | 1 nib, 1 snips | 1 | 10 |
| 13 | thrums.westfray | ladder | 9 | 2 snips, 1 tangle | 2 snips, 1 tangle | 3 | 1 |
| 14 | moth.hem | ladder | 7 | 1 nib, 1 linkman | 1 nib, 1 linkman | 1 | 4 |
| 15 | moth.firstfold | ladder | 15 | 1 linkman, 2 moth | 1 linkman, 1 moth | 1 | 7 |
| 16 | moth.garden | ladder | 8 | 4 tatter | 4 tatter | 1 | 1 |
| 17 | moth.casemakers | ladder | 8 | - | **nobody** |  | 8 |
| 18 | moth.casemakers | dowager | 10 | - | **nobody** |  | 10 |
| 19 | moth.silkshaft | dowager | 32 | 3 moth | 2 moth | 2 | 30 |
| 20 | moth.moonroom | dowager | 6 | 6 moth | 3 moth | 3 | 2 |
| 21 | moth.lantern | dowager | 5 | 5 moth | 3 moth | 2 | 3 |
| 22 | moth.firstfold | dowager | 12 | 1 linkman, 2 moth | 2 moth | 2 | 6 |
| 23 | moth.hem | dowager | 11 | 1 nib, 1 linkman | 1 nib, 1 linkman | 1 | 3 |
| 24 | thrums.westfray | dowager | 9 | 2 snips, 1 tangle | 1 snips |  | 7 |
| 25 | thrums.ropewalk | dowager | 23 | 4 nib, 2 snips; threes | 4 nib |  | 20 |
| 26 | selvage.undercroft | dowager | 5 | - | **nobody** |  | 4 |
| 27 | creel.lowracks | dowager | 23 | 3 nib, 1 snips; threes | 3 nib, 1 snips | 2 | 3 |
| 28 | creel.turning | dowager | 17 | 1 snips | 1 snips | 1 | 13 |
| 29 | creel.spindles | dowager | 21 | 3 nib | **nobody** |  | 21 |
| 30 | creel.highracks | dowager | 19 | 3 snips; pim | 1 snips | 1 | 8 |
| 31 | creel.washing | dowager | 9 | 6 snips, 1 shears | 6 snips, 1 shears | 3 | 0 |
| 32 | creel.threadbridge | dowager | 23 | - | 5 snips, 1 shears | 3 | 12 |
| 33 | creel.dowager | dowager | | *fight or riddle* | | | |
| 34 | creel.dowager | catch | 4 | - | **nobody** |  | 4 |
| 35 | creel.run | catch | 3 | - | **nobody** |  | 3 |
| 36 | creel.run | bell | 9 | - | **nobody** |  | 9 |
| 37 | creel.hoist | bell | 32 | - | **nobody** |  | 32 |
| 38 | selvage.town | bell | 32 | 3 nib; oakum, threes, quillon, hob | 1 quillon, 1 hob, 2 nib |  | 23 |
| 39 | selvage.mooring | bell | 38 | - | **nobody** |  | 38 |
| 40 | harness.moorhead | bell | 5 | 2 snips | **nobody** |  | 5 |
| 41 | harness.narthex | bell | 9 | 2 verger; threes | 1 threes |  | 7 |
| 42 | harness.vergers | bell | 13 | 4 verger | 2 verger |  | 8 |
| 43 | harness.bellmaker | bell | 3 | - | **nobody** |  | 3 |
| 44 | harness.bellmaker | tuned | 3 | - | **nobody** |  | 3 |
| 45 | harness.updraft | tuned | 6 | 2 snips, 3 chorister | 2 snips, 1 chorister | 3 | 0 |
| 46 | harness.tuning | tuned | | *fight or riddle* | | | |
| 47 | harness.tuning | provost | 6 | 1 beadle, 2 chorister | 2 chorister, 1 beadle | 2 | 2 |
| 48 | harness.penitents | provost | 10 | 1 beadle, 2 verger | 1 beadle, 2 verger | 1 | 5 |
| 49 | harness.court | provost | | *fight or riddle* | | | |
| 50 | harness.court | reader | 5 | -; hob, provost | 1 provost |  | 3 |
| 51 | harness.cardlock | reader | 4 | - | **nobody** |  | 4 |
| 52 | cards.ear | reader | 7 | 1 chorister | 1 chorister | 1 | 6 |
| 53 | cards.canyon | reader | 35 | - | **nobody** |  | 35 |
| 54 | cards.index | reader | 22 | -; threes | **nobody** |  | 22 |
| 55 | cards.holes | reader | 13 | 1 linkman | 1 linkman | 1 | 5 |
| 56 | cards.lacestair | reader | 3 | - | **nobody** |  | 3 |
| 57 | cards.blanks | reader | 6 | - | **nobody** |  | 5 |
| 58 | cards.reading | reader | | *fight or riddle* | | | |
| 59 | cards.reading | unpick | 8 | -; quillon, reader | 1 quillon, 1 reader |  | 5 |
| 60 | cards.lastcard | unpick | 4 | - | **nobody** |  | 4 |
| 61 | cards.lastcard | pumps | 8 | - | **nobody** |  | 8 |
| 62 | cards.index | pumps | 20 | -; threes | **nobody** |  | 20 |
| 63 | cards.canyon | pumps | 34 | - | **nobody** |  | 34 |
| 64 | cards.ear | pumps | 12 | 1 chorister | 1 chorister | 1 | 9 |
| 65 | harness.cardlock | pumps | 4 | - | **nobody** |  | 3 |
| 66 | harness.crownstair | pumps | 10 | 2 snips, 1 kite; pim | 1 kite, 1 snips | 1 | 3 |
| 67 | harness.moorhead | pumps | 11 | 2 snips | 1 kite, 2 snips | 2 | 7 |
| 68 | selvage.mooring | pumps | 24 | - | 1 kite, 1 snips | 2 | 21 |
| 69 | selvage.town | pumps | 18 | 3 chorister, 3 nib; oakum, threes | 3 chorister, 1 nib | 2 | 12 |
| 70 | selvage.undercroft | pumps | 12 | - | **nobody** |  | 12 |
| 71 | thrums.ropewalk | pumps | 37 | 4 nib, 2 snips; threes | 3 nib, 1 snips | 2 | 19 |
| 72 | thrums.fringe | pumps | 13 | 1 heddle, 4 nib | 1 heddle, 4 nib | 4 | 1 |
| 73 | drifts.lintgate | pumps | 7 | 3 nib | 3 nib | 3 | 2 |
| 74 | drifts.field | pumps | 17 | 3 nib, 6 fleece | 2 nib, 9 fleece | 3 | 3 |
| 75 | drifts.walk | pumps | 23 | 7 fleece, 1 ermine | 6 fleece, 1 ermine | 6 | 5 |
| 76 | drifts.mill | pumps | 16 | 3 nib, 2 teasel | 2 nib, 2 teasel |  | 12 |
| 77 | drifts.vent | pumps | 10 | 3 nib, 2 fleece, 1 ermine; threes | 1 threes, 3 nib, 2 fleece, 1 ermine | 3 | 6 |
| 78 | dye.ventfoot | pumps | 3 | 3 nib, 2 mordant | 3 nib, 1 mordant | 2 | 0 |
| 79 | dye.mixing | pumps | 25 | 3 mordant; threes | 3 mordant | 2 | 15 |
| 80 | dye.woad | pumps | | *fight or riddle* | | | |
| 81 | dye.woad | wick | 9 | 1 shuttlejaw, 2 mordant, 4 glim | 1 shuttlejaw, 1 mordant | 2 | 2 |
| 82 | dye.steamlift | wick | 19 | 4 scald | 4 scald |  | 5 |
| 83 | dye.boiler | wick | 4 | 2 scald | 2 scald |  | 1 |
| 84 | dye.boiler | dyer | 14 | 2 scald | 2 scald, 1 madder |  | 6 |
| 85 | dye.prentice | dyer | 5 | -; madder | 1 madder |  | 0 |
| 86 | dye.mixing | dyer | 11 | 3 mordant; threes | 3 mordant | 2 | 3 |
| 87 | dye.madder | dyer | 5 | 3 mordant, 1 scald | 3 mordant, 1 scald | 1 | 0 |
| 88 | dye.waxworks | dyer | 8 | 3 moth | **nobody** |  | 8 |
| 89 | dye.redroom | dyer | | *fight or riddle* | | | |
| 90 | dye.redroom | plumb | 13 | -; murrey | 1 murrey |  | 10 |
| 91 | dye.waxworks | plumb | 16 | 3 moth | 3 moth |  | 13 |
| 92 | thrums.pipe | plumb | 8 | 1 mordant | 1 mordant | 1 | 3 |
| 93 | thrums.longdrop | plumb | 17 | 2 snips, 2 tangle | 1 mordant | 1 | 16 |
| 94 | thrums.landing | plumb | 6 | 6 glim | 2 glim | 1 | 5 |
| 95 | treadles.drygallery | plumb | 20 | 4 glim; threes | 2 glim | 2 | 16 |
| 96 | treadles.windlass | plumb | 19 | 3 nib, 1 shuttlejaw | 3 nib, 1 shuttlejaw | 4 | 4 |
| 97 | treadles.divingbell | plumb | 3 | - | **nobody** |  | 3 |
| 98 | treadles.divingbell | left | 5 | - | 1 glim |  | 4 |
| 99 | treadles.firstsump | left | 11 | 8 glim | 7 glim | 7 | 1 |
| 100 | treadles.crankhall | left | 9 | 10 glim | 3 glim | 2 | 6 |
| 101 | treadles.left | left | 3 | - | **nobody** |  | 3 |
| 102 | treadles.left | left | 3 | - | **nobody** |  | 3 |
| 103 | treadles.left | right | 12 | - | **nobody** |  | 12 |
| 104 | treadles.crankhall | right | 9 | 10 glim | 1 glim | 1 | 7 |
| 105 | treadles.right | right | 12 | 4 glim | **nobody** |  | 12 |
| 106 | treadles.right | treadler | 6 | 4 glim | **nobody** |  | 6 |
| 107 | treadles.crankhall | treadler | 18 | 10 glim | 6 glim | 6 | 8 |
| 108 | treadles.chapel | treadler | 7 | 6 glim; snell | 2 glim | 2 | 2 |
| 109 | treadles.foot | treadler | | *fight or riddle* | | | |
| 110 | treadles.foot | truth | 0 | -; treadler | **nobody** |  | 0 |
| 111 | treadles.chapel | truth | 8 | 6 glim | 4 glim | 2 | 5 |
| 112 | treadles.crankhall | truth | 19 | 11 glim | 8 glim | 7 | 5 |
| 113 | treadles.right | truth | 19 | 3 glim | **nobody** |  | 19 |
| 114 | treadles.underbeam | truth | 19 | - | **nobody** |  | 19 |
| 115 | roll.galleries | truth | 21 | - | **nobody** |  | 21 |
| 116 | roll.presser | truth | 30 | 1 linkman | 1 linkman | 1 | 22 |
| 117 | roll.before | truth | 23 | -; threes | 1 threes |  | 21 |
| 118 | roll.names | truth | 13 | - | **nobody** |  | 13 |
| 119 | roll.names | row | 1 | - | **nobody** |  | 1 |
| 120 | roll.office | row | 3 | -; snell | 1 snell |  | 1 |
| 121 | roll.core | row | 11 | - | **nobody** |  | 11 |
| 122 | roll.core | finisher | 10 | - | **nobody** |  | 10 |
| 123 | roll.stairs | finisher | 32 | - | **nobody** |  | 32 |
| 124 | selvage.cellar | finisher | 4 | - | **nobody** |  | 4 |
| 125 | selvage.town | finisher | 29 | 3 chorister, 3 nib; oakum, threes, madder | 1 threes, 1 madder, 3 chorister, 3 nib | 6 | 10 |
| 126 | selvage.mooring | finisher | 38 | - | 1 snips |  | 36 |
| 127 | harness.moorhead | finisher | 16 | 1 snips | 1 snips | 1 | 6 |
| 128 | harness.crownstair | finisher | 22 | 3 snips | 3 snips, 1 filament | 1 | 13 |
| 129 | crown.eaves | finisher | 13 | 1 kite | 1 kite |  | 3 |
| 130 | crown.loft | finisher | 2 | -; pim | **nobody** |  | 2 |
| 131 | crown.arch | finisher | 14 | 2 snips, 2 kite; threes | 4 kite, 1 filament, 1 shears | 3 | 2 |
| 132 | crown.field | finisher | 11 | 4 kite, 1 shears | 2 kite, 1 shears | 1 | 4 |
| 133 | crown.roost | finisher | 9 | - | **nobody** |  | 9 |
| 134 | crown.swordarm | finisher | 8 | - | **nobody** |  | 8 |
| 135 | reed.armfoot | finisher | 5 | - | **nobody** |  | 5 |
| 136 | reed.dents | finisher | 22 | 3 filament | 3 filament | 3 | 11 |
| 137 | reed.batten | finisher | 28 | 1 shuttlejaw, 1 kite | 1 shuttlejaw, 1 kite | 2 | 10 |
| 138 | reed.rowend | finisher | 29 | -; threes, madder, oakum | 1 shuttlejaw, 1 threes, 1 madder, 1 oakum | 1 | 9 |
| 139 | reed.shed | finisher | 9 | - | **nobody** |  | 9 |
| 140 | reed.fell | finisher | | *fight or riddle* | | | |
| 141 | reed.fell | end | 5 | -; snell | 1 snell |  | 1 |
| 142 | reed.hook | end | 3 | - | **nobody** |  | 3 |

### The longest stretches with nobody

1724 s of running in all, 1124 of them with nobody at anything in sight; 13 stretches of 20 s and more.

| Seconds | Step | Rooms |
|---|---|---|
| 80 | 112 | treadles.crankhall > treadles.right > treadles.underbeam > roll.galleries > roll.presser |
| 71 | 60 | cards.lastcard > cards.index > cards.canyon > cards.ear |
| 65 | 52 | cards.ear > cards.canyon > cards.index > cards.holes |
| 61 | 120 | roll.office > roll.core > roll.stairs > selvage.cellar > selvage.town |
| 53 | 38 | selvage.town > selvage.mooring > harness.moorhead |
| 51 | 34 | creel.dowager > creel.run > creel.hoist > selvage.town |
| 39 | 125 | selvage.town > selvage.mooring |
| 32 | 17 | moth.casemakers > moth.silkshaft |
| 29 | 117 | roll.before > roll.names |
| 27 | 132 | crown.field > crown.roost > crown.swordarm > reed.armfoot > reed.dents |
| 25 | 100 | treadles.crankhall > treadles.left > treadles.crankhall |
| 23 | 5 | drifts.lintgate > drifts.field > drifts.fold |
| 23 | 28 | creel.turning > creel.spindles > creel.highracks |

### Missing until 4bf3f28a

| Room | Lost on the way in | First come to: there before | there now |
|---|---|---|---|
| thrums.longdrop | 3 snips, 1 tangle | - | 2 snips, 2 tangle |
| thrums.landing | 6 glim | - | 6 glim |
| treadles.drygallery | 8 glim | - | 4 glim |
| thrums.weights (beside the road) | 1 heddle |  |  |
| thrums.ropewalk | 4 nib, 3 snips | 4 nib, 2 snips | 4 nib, 2 snips |
| thrums.warrens (beside the road) | 8 nib, 1 shuttlejaw |  |  |
| thrums.jawrun (beside the road) | 3 nib |  |  |
| thrums.fringe | 5 nib | 4 nib, 1 heddle | 4 nib, 1 heddle |
| drifts.field | 5 nib, 7 fleece | - | 3 nib, 5 fleece |
| drifts.walk | 37 fleece, 1 ermine | 6 fleece | 7 fleece, 1 ermine |
| drifts.fold | 2 fleece | - | 2 fleece |
| drifts.ermineden (beside the road) | 1 ermine |  |  |
| moth.hem | 1 nib, 1 linkman | - | 1 nib, 1 linkman |
| moth.firstfold | 1 linkman, 2 moth | - | 1 linkman, 2 moth |
| moth.garden | 4 tatter | - | 4 tatter |
| moth.gully (beside the road) | 2 nib, 3 linkman |  |  |
| moth.rootdrop (beside the road) | 2 tangle, 4 glim |  |  |
| moth.market (beside the road) | 6 tatter |  |  |
| moth.silkshaft | 3 moth | 3 moth | 3 moth |
| moth.lantern | 3 moth | 2 moth | 5 moth |
| creel.lowracks | 3 nib, 1 snips | 3 nib, 1 snips | 3 nib, 1 snips |
| creel.flue (beside the road) | 2 moth |  |  |
| selvage.town | 9 nib, 6 chorister | 3 nib | 3 nib |
| harness.narthex | 1 verger | 1 verger | 2 verger |
| harness.updraft | 3 chorister, 2 snips | 1 snips, 1 chorister | 2 snips, 3 chorister |
| harness.vergers | 4 verger | 4 verger | 4 verger |
| harness.stopped (beside the road) | 2 chorister, 2 moth |  |  |
| harness.tuning | 1 beadle, 2 chorister | 1 beadle, 2 chorister | 1 beadle, 2 chorister |
| harness.penitents | 1 beadle, 2 verger | 1 beadle, 2 verger | 1 beadle, 2 verger |
| harness.crownstair | 1 kite, 2 snips | 2 snips | 2 snips, 1 kite |
| harness.moorhead | 3 snips | 2 snips | 2 snips |
| cards.holes | 1 linkman | 1 linkman | 1 linkman |
| creel.highracks | 2 snips | 3 snips | 3 snips |
| drifts.mill | 2 nib, 2 teasel | 1 nib | 3 nib, 2 teasel |
| dye.mixing | 3 mordant, 2 kermes | - | 3 mordant |
| dye.steamlift | 3 scald | 2 scald | 4 scald |
| dye.boiler | 2 scald | - | 2 scald |
| treadles.windlass | 1 nib, 1 shuttlejaw | 2 nib | 3 nib, 1 shuttlejaw |
| treadles.firstsump | 8 glim | - | 8 glim |
| treadles.crankhall | 10 glim | 5 glim | 10 glim |
| treadles.chapel | 7 glim | - | 6 glim |
| treadles.right | 4 glim | 4 glim | 4 glim |
| crown.walk (beside the road) | 2 filament, 1 kite |  |  |
| crown.arch | 2 snips, 2 kite | 1 kite | 2 snips, 2 kite |
| crown.eaves | 1 kite, 1 filament | 1 kite | 1 kite |
| crown.gutters (beside the road) | 2 filament |  |  |
| reed.dents | 2 filament | 1 filament | 3 filament |
| reed.batten | 1 shuttlejaw, 1 kite | - | 1 shuttlejaw, 1 kite |

238 animals in 48 rooms fell before; 1 do now. Met at something: 165 before, 269 now.

### Loose things that vanish the same way

- selvage.undercroft: 6 crate, 4 lint
- thrums.fringe: 4 lint
- thrums.ropewalk: 8 lint
- thrums.warrens (beside the road): 10 lint
- moth.gully (beside the road): 2 lint
- moth.market (beside the road): 1 mushroom
- creel.beltfoot (beside the road): 5 lint
- selvage.town: 6 crate, 2 oil, 3 water, 1 spark, 4 bobbin, 6 lint
- selvage.berth (beside the road): 1 crate
- dye.mixing: 3 oil, 1 water
- dye.boiler: 1 oil

### The five fullest

| Room | Alive, with the rooms next door: before | now | A step without pictures, ms (middle / 95 %): before | now |
|---|---|---|---|---|
| treadles.drygallery | 10 | 42 | 4.42 / 10.48 | 6.01 / 9.97 |
| thrums.fringe | 2 | 39 | 1.15 / 8.01 | 1.62 / 9.05 |
| thrums.westfray | 3 | 38 | 3.98 / 7.92 | 2.25 / 5.57 |
| thrums.ropewalk | 3 | 33 | 1.2 / 7.56 | 5.43 / 13.57 |
| drifts.mill | 14 | 32 | 1.11 / 7.79 | 1.35 / 13.4 |
