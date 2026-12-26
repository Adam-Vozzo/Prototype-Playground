# Handover: the Crown

## What this is
The top of the loom and what is left of the mill's roof: ten rooms, the only weather in the game, the Old Kite, and the leap into the town. Everything in it is walkable, all ten rooms have been judged, and the eleven mends of the outside eye ([score/crown-verdict.md](../score/crown-verdict.md)) are done. The region is closed: whoever comes back here comes for one of the points at the bottom.
Paths under `src/prototypes/underloom/world/regions/crown/`: `cellar.ts`, `roost.ts`, `swordarm.ts`, `walk.ts` (the Lightning Walk), `loft.ts` (the Kite Loft), `field.ts` (the Slate Field), `eaves.ts` (the Eaves), `post.ts` (the King Post), `spout.ts` (Gutter Run), `cock.ts` (the Weathercock), `turns.ts` (bent ways, round floors, a rope to hold, a doorway of logs, scaled sheets: for whoever wants a room without squares), `hole.ts` and `high.ts` (only the lists of rooms), `roof.ts` (masts, decks, porches, rods: shared), `storm.ts` (the clock, the gusts, live copper, the Kite's tail),
`index.ts` (what lives and happens), `palette.ts` (storm light). Also `world/plan/crown.ts`, `tools/underloom/checks/crown.js`, `tools/underloom/ways/crown.js`, and the score, [score/crown.md](../score/crown.md): the ideas are there, the three pictures first.

## Where it stands
**All ten build and are inside their budgets** (`room.mjs crown`: nothing wrong).
**The mill's roof** over and round it is framed, from the plate on the walls to the ridge (`crown()` in `world/vistas/regions.ts`): ties, queen posts, trimmers with iron shoes, rafters, boards at every edge, a floor and posts under the Field and the Roost. Nothing of it enters a room. What a new piece rests on is asked there first.
**The Field's break** (8.2 m) could not be crossed with the bell alone, in either direction: a jump and a glide from the level come in 1.1 m too low. ("Held by a screen" in the check's report was only the curtain after the fall.) Since 27 December one leaps from the back of a sleeper, 2.6 m up, on either side, and it is walked both ways with bell and with catch.
**Walked by the real hero** (`checks/crown.js`): 26 crossings, each to within 4.5 m of its door, with the least one can arrive with; 25 of them again with the storm gone. From outside to the Roost: Crown Stair with bell and ladder 54 s, the long climb (ha-19) with catch and ladder 105 s, storm door with bell 30 s. From the storm door over the Weathercock into the town 84 s, the fall included.
Once, with `#kite` set, the bot fell past `kr-stair` in the Harness's tower; on three runs in the storm it didn't. Not looked into.
**Lightning, measured:** open lead 1 or 2 hits in 30 s; beside a rod or a live mast none; beside a headless mast 1 in 15 s, and none once a pin is stuck in it; copper 2 in 6 s; loft none. "On wood" also took one, but that was the sixth stroke, which hits anywhere in the open.
**The Old Kite** (`arenas.js`, who=kite): standing still loses after 23 s, a careful bot wins at the first try (numbers below); it leaves On the Bias, both ways out open, nobody fights on coming back. It sleeps until one is 15 m from it, keeps in front of the camera, and begins nothing behind one's back (without a lock it was in the picture for 0 to 44 % of its warnings, now for 82 to 100 % of bolt, pass and trail in the first part; later bolts still only 19 to 56 %; the stoop comes from straight above and is told by its shadow, and since the last gate by a white ring that closes on that shadow and is shut when it lands, in the same words as the bolt's).
From which side, and that it is the Kite, one knows without seeing it (`Cast` in `bosses/kite.ts`): its own shadow, with wings and a tail with bows on, is always under it, goes black at the first of the warning and runs over the slates into the ring; the tail lies along the way it came, and stays there. Only the stoop has a cry, from where the Kite is. Coming from straight behind, the shadow enters the picture after a third of the warning; before that there are only the ring and the cry.
**Hits a careful bot takes** (bell and running, 5 stitches, 27 December, twelve fights with twelve seeds): none. Twelve wins, 52 to 89 s. One that only runs up and strikes dies in the first part after 20 to 23 s, in four of four: 8 of its 20 stitches to bolts, 5 to stoops, 4 to passes, 3 to trails.
Before that it had won 7 of 8, and only the third of three in `arenas.js`, and that was neither the fight nor the bot's judgement: the Kite's back, which is there to be walked on, was solid during the low pass as well. Who ducked was lifted 0.6 m into the blow and taken along over the rim: every hit of its won fights was a pass. The back is now away during pass and trail. And after a fall the curtain blocked the keys by the clock on the wall, which for a bot is the rest of the fight; `bot.ts` waits for it now. The other fights' numbers from before that are worth less wherever somebody fell.

- **Eaves**: remade on 26 December after picture 1: gully, tear, King Post, bright copper to the upper door and the tie beam to the lower; stair on empty windows; the gust with ribbons over a gap of 3.8 m at the top. All twelve ways between its doors walked with only running. Judged: yes. Since then gold country under the tear, and windows behind the lofts.
- **Loft**: bed, stove, 400 names, Pim, crossing one's name off after the top (the last never tried by hand). Remade on 27 December as an upturned boat with a yellow kite in it. The great rafter of `world/frame.ts` runs through it; it has a skin of its own in here, thick in the middle. (`Mason.bar` used to draw its faces inside out. That is put right; nothing of ours had been turned to make up for it.)
- **Gutters**: remade on 27 December: a beast of green copper whose back is the three live runs, tail round the mast, and one slides out of its mouth. The runs lie where they lay. Up on the east one walks over its mate, asleep (`mate` in spout.ts).
- **Walk**: a gust out (south half) and a side wind (north half). Remade on 27 December: a blue umbrella on the fourth mast, hung gangways out, half stages in the lee back, and from the Post's landing one can drop to the Eaves'. The vane's mark moved 1.9 m east, to be seen past the last mast.
- **King Post**: remade on 27 December: one round tree, split and laced with red rope, a spiral of steps, a gangway that bends, a grating with light under the warm air. Hub, bed, trader, warm air to the top, Kites as lifts (the Kites' part follows fauna-c's description; I have not ridden one here).
- **Field**: remade on 27 December: a hill (`hill(x, z)` in field.ts says how high) with pink sleepers on it, which are scenery, two of them at the break. The real Kites, the chick (stand still by it for 1.6 s, or ring near it: sets `kite:chick`). A pale string runs from the ring round the reel end of the eastern sleeper to the Roost's door.
- **Roost**: a nest as wide as a square; straw, so that the dark bird and the rings can be read on it. Rain stands round it and closes in when the Kite wakes (`wallOfRain` in storm.ts). In a fight the wind goes inwards above the rim, or one is thrown over it and can't get back in time. From everywhere else in the region its back is seen asleep under the tail (`sleeper` in storm.ts, larger than life). The quiet answer: a held Toll with the Bosun's Thimble. A plain one makes the sleeper stir and says what was missing; a call from any distance wakes it first, and then comes the whole farewell. Tried asleep and awake.
- **Sword-Arm**: one line. A gangway hung from the arm by strings, a branch down to the landing of `re-arm`, and at the far end one goes up on to the arm and back along it to a bed and a lamp. Walked to the bed and back with the bell. Whoever wakes there looks north, down on the nest. The arm doesn't nod.
- **Weathercock**: climbed in 45 s with bell, catch, ladder and bias; the hen, 31 pairs of boots, the leap. Remade on 27 December as a ship's mast. The rings and what they pull one to are where they were: look at a pull's whole line before moving anything (a yard or an edge in it, and the line doesn't hold).
- **Cellar**: a round vault with one bottle in it as big as a house. One sees its far side only (faces turned inwards), which is what makes it glass. Steps go round it to the cork, where the one that never struck stands, in blue glass one can't walk into. A ring makes the bottles hum, then discharge after 1.5 s: lying under the cradle costs nothing, standing about costs one stitch (both tried).
- **The iron bird** on the Walk: with the bell 14 of 14, without it 2 of 14, on purpose. From there a gangway goes home that asks for nothing; before that, nobody got away against the wind.
- **After `#kite`**: storm, gusts and tail go, long sun, Kites low; also in rooms that stood ready while the fight was won next door. Walked again, all 26.

## What I was in the middle of
Turning rooms that stand into rooms that lead. I had just changed the light. The region was grey on grey; the thought is that **the cloud sits on the Crown only, and under its edge the whole valley still lies in its gold afternoon**, so masts stand black against somebody else's sun. That is `crown.storm`: one try, one sheet of pictures, better than before, judged by nobody.
It is still too light overhead and too brown towards the sun; the plan wants slate and clean white. To undo it: `palette: 'crown'` in the plan. The next hour would have been:
1. Picture 2, the King Post from the storm door: done, but for a figure on the stair.
2. Picture 1, the Eaves: done. The order of the rest is in the score, under "What stands".
3. **Picture 3, the plank**: what each place in the valley is known by from above. The far view is `world/vistas/*`.
4. The Roost silent and dry until the Kite wakes: done. 5. The Cellar, and ribbons that warn of a gust: done.

## How to work on it
- Look, through the game's own camera: `node tools/underloom/eye.mjs --out out/a.jpg --tour "crown.arch:kr-storm|door; crown.eaves:kr-stair|door|-10,0,18>-50,8,30"` (about a minute, plus the queue). `--events "#kite"` for afterwards.
- Build check, no browser, seconds: `node tools/underloom/room.mjs crown --brief`. After a plan change `node tools/underloom/plan.mjs` must say OK.
- Walk it: `node tools/underloom/shot.mjs --room crown.eaves --script tools/underloom/checks/crown.js --query "part=walks,roads,storm&budget=130&tell=1"` (one to two minutes). `only=walk,field`, `road=0..3`, `events=%23kite`.
- The fight: `node tools/underloom/shot.mjs --room crown.roost --script tools/underloom/checks/arenas.js --query "who=kite&tries=3"`.

## Learnt the hard way
- On the Bias gives back 60% of a fall and never the height one jumped from: the far side must be lower (18 m across wants 10 to 15 m down). Glide from a jump: 9 to 10 m on the level, 8 in a side wind.
- A written way (`ways/crown.js`) that ends in a door's name counts as arrived without going there. My first "all passed" was wrong because of it; the check now walks the rest and measures the distance.
- `d.start` resets the stitches: set them after it. A sprint needs 4 m of run-up before the edge, or the bot dashes off it.
- A region's own palette may not have the name of a shared one: the shared one wins.
- The camera saw no further than 900 m until the last gate, and cut the land off along a ruler (`game.ts`). Hills to the west and north: `west` in `world/land.ts`.
- The tail is drawn by whichever room the hero is in, at the Roost's place in the world (`ROOST` in storm.ts): move the room, move that.
- Doors, items, events and `places.ts` belong to the lead. The kits in `world/kits/crown.ts` flicker where two pieces share a plane: inset, don't align.
- Sounds called `boss.<id>.<name>` (`say()` in fight.ts) do not exist in the bank, for any boss. The Kite plays `kite.tell`, `kite.alert` and `kite.flap` itself instead.
- The fields in the west (`fields()` in `world/vistas/ground.ts`) are measured in fields, not metres: `deep(u, v)` says how close they lie there.
- The far stand-ins of the six remade open rooms are fresh (27 December). After a change of big shapes: `tools/underloom/anatomy/far.mjs crown.arch`.
- The gold valley is `clear` and `low` in the palette; `clearFrom` keeps the blue haze on the mill's own masts and walls, which go brown without it.

## Against the bar, worst first
1. The stoop from straight behind: for the first third of the warning only the ring and the cry tell of it. Nobody has heard the cry in the game yet; stereo says left or right, not behind.
2. South from the Sword-Arm the valley is pale; north, over the nest and the town, it is what one came for.
3. From the plank one sees the town's gate, a lit gable between lanterns (`beacon()` in `world/vistas/town.ts`), and little else of the town: the mill's ridge beam lies over the rest of it. It is 30 dots wide. Once the storm has gone it is faint.
4. Whoever steps off the Weathercock at 58 m and misses the hoop has the whole climb to do again.
5. The Sword-Arm doesn't nod.
6. Nobody but a bot has played any of it.
