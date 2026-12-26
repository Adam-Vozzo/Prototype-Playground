# Handover: the Crown

## What this is
The top of the loom and what is left of the mill's roof: ten rooms, the only weather in the game, the Old Kite, and the leap into the town. Everything in it is walkable; nothing in it has been judged by `look` or `architect`.
Paths under `src/prototypes/underloom/world/regions/crown/`: `hole.ts` (walk, cellar), `eaves.ts` (the Eaves), `post.ts` (the King Post), `spout.ts` (Gutter Run), `cock.ts` (the Weathercock), `turns.ts` (bent ways, round floors, a rope to hold, a doorway of logs, scaled sheets: for whoever wants a room without squares), `high.ts` (loft, field, roost, swordarm), `roof.ts` (masts, decks, porches, rods: shared), `storm.ts` (the clock, the gusts, live copper, the Kite's tail),
`index.ts` (what lives and happens), `palette.ts` (storm light). Also `world/plan/crown.ts`, `tools/underloom/checks/crown.js`, `tools/underloom/ways/crown.js`, and the score, [score/crown.md](../score/crown.md): the ideas are there, the three pictures first.

## Where it stands
**All ten build and are inside their budgets** (`room.mjs crown`). One finding, not ours: a rope band of a rafter in `world/frame.ts` sticks 0.7 m out of the Eaves.
**Not walked with the bell alone since at least 27 December:** the Field's gap (kr-8 to kr-9 and back); the bot stands there "held by a screen". With catch it goes. The room wasn't touched. **Walked by the real hero** (`checks/crown.js`): 26 crossings, each to within 4.5 m of its door, with the least one can arrive with; 23 of them again with the storm gone. From outside to the Roost: Crown Stair with bell and ladder 54 s, the long climb (ha-19) with catch and ladder 105 s, storm door with bell 30 s. From the storm door over the Weathercock into the town 84 s, the fall included.
Once, with `#kite` set, the bot fell past `kr-stair` in the Harness's tower; on three runs in the storm it didn't. Not looked into.
**Lightning, measured:** open lead 1 or 2 hits in 30 s; beside a rod or a live mast none; beside a headless mast 1 in 15 s, and none once a pin is stuck in it; copper 2 in 6 s; loft none. "On wood" also took one, but that was the sixth stroke, which hits anywhere in the open.
**The Old Kite** (`arenas.js`, who=kite): standing still loses after 23 s, a careful bot wins in 51 to 57 s, it leaves On the Bias, both ways out open, nobody fights on coming back.

- **Eaves**: remade on 26 December after picture 1: gully, tear, King Post, bright copper to the upper door and the tie beam to the lower; stair on empty windows; the gust with ribbons over a gap of 3.8 m at the top. All twelve ways between its doors walked with only running. Judged: yes. Since then gold country under the tear, and windows behind the lofts.
- **Loft**: bed, stove, 400 names, Pim, crossing one's name off after the top (the last never tried by hand). A box.
- **Gutters**: remade on 27 December: a beast of green copper whose back is the three live runs, tail round the mast, and one slides out of its mouth. The runs lie where they lay. Up on the east a green roof that swings.
- **Walk**: a gust out (south half) and a side wind (north half). Works.
- **King Post**: remade on 27 December: one round tree, split and laced with red rope, a spiral of steps, a gangway that bends, a grating with light under the warm air. Hub, bed, trader, warm air to the top, Kites as lifts (the Kites' part follows fauna-c's description; I have not ridden one here).
- **Field**: sleeping Kites, the chick (stand still by it for 1.6 s, or ring near it: sets `kite:chick`). Setting it by hand: never tried.
- **Roost**: fight works. The quiet answer (a Small Toll at the chick's note) and story's scene for it, `kite(r, fight)`, are wired and untested. Both runs of the fight with that line in it were won by fighting.
- **Sword-Arm**: way through and bed work. The arm doesn't move.
- **Weathercock**: climbed in 45 s with bell, catch, ladder and bias; the hen, 31 pairs of boots, the leap. Remade on 27 December as a ship's mast. The rings and what they pull one to are where they were: look at a pull's whole line before moving anything (a yard or an edge in it, and the line doesn't hold).
- **Cellar**: a ring makes the bottles hum, then discharge after 1.5 s unless one crouches under something. Never played. A box.
- **After `#kite`**: storm, gusts and tail go, long sun, Kites low. Seen in one sheet of pictures, with the palette `crown.clear`.

## What I was in the middle of
Turning rooms that stand into rooms that lead. I had just changed the light. The region was grey on grey; the thought is that **the cloud sits on the Crown only, and under its edge the whole valley still lies in its gold afternoon**, so masts stand black against somebody else's sun. That is `crown.storm`: one try, one sheet of pictures, better than before, judged by nobody.
It is still too light overhead and too brown towards the sun; the plan wants slate and clean white. To undo it: `palette: 'crown'` in the plan. The next hour would have been:
1. Picture 2, the King Post from the storm door: done, but for a figure on the stair.
2. Picture 1, the Eaves: done. The order of the rest is in the score, under "What stands".
3. **Picture 3, the plank**: what each place in the valley is known by from above. The far view is `world/vistas/*`.
4. **The Roost silent and dry** until the Kite wakes: no rain mesh there, `weather(r, { clock: false, rain: false })`, and a ring of rain round the edge that closes in. Cheap, and the best idea in the score.
5. The Loft as the inside of a roof, the Cellar as an upturned hull. Then ribbons that warn of a gust, a second ahead of it.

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
- `sound.play('thunder')` is silent: there is no such sound in the bank. The storm and the Kite both call it.
- The tail is drawn by whichever room the hero is in, at the Roost's place in the world (`ROOST` in storm.ts): move the room, move that.
- Doors, items, events and `places.ts` belong to the lead. The kits in `world/kits/crown.ts` flicker where two pieces share a plane: inset, don't align.
- The far stand-ins of the four remade rooms are fresh (27 December). After a change of big shapes: `tools/underloom/anatomy/far.mjs crown.arch`.
- The gold valley is `clear` and `low` in the palette; `clearFrom` keeps the blue haze on the mill's own masts and walls, which go brown without it.

## Against the bar, worst first
1. The Walk, the Field, the Roost and the Sword-Arm: half of most frames is flat floor.
2. The Loft and the Cellar are boxes.
3. The valley from the top isn't readable place by place.
4. Gusts can be felt but not foreseen: no ribbons, no sound of their own. The thunder is silent.
5. The Roost has no quiet before it. The Sword-Arm doesn't nod.
6. Nobody but a bot has played any of it.
