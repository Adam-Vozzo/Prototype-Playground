# Animals

**What this is.** All the wild things: how they think, sense, move and get on with one another, and the species themselves. The shared half is `src/prototypes/underloom/fauna/{creature,brain,senses,relations,around,nav,society,warden,staging}.ts`; each species is one file beside them, with a rig in `fauna/rigs/`, words in `fauna/breeds/`, a model in `models/` and its sources in `tools/underloom/<Name>/`. Who eats and fears whom: `fauna/web.ts`. How many live where: `life` in `world/plan/*.ts`, and `world/life.ts` for what becomes of them.

## Where it stands

Every species has words, relations and a place in the plan. "Check" is `tools/underloom/checks/<species>.js`, in an empty pen. A room that asks for a species without a brain leaves it out and says nothing.

| | Species | Stands |
| --- | --- | --- |
| In, checked in a pen | nib, shuttlejaw, snips, heddle, beadle (`ecology.js`), tangle, fleece, teasel, shears, moth, chorister, linkman, tatter, scald, glim, kite, verger, kermes, filament, ermine, mordant | in `fauna/fauna.ts`. Punch is written and switched off there |
| Also tried in real rooms, blind | ermine: ermineden, whiteout, walk, vent. mordant: see below | the others: `animals-air.md` (Shears, Moth, Chorister, Scald, Kermes, Glim, Kite, Filament) and `animals-new.md` (Verger, Punch). Tatter and Linkman: `moth.md` for their rooms |
| Model and rig, no brain | quill (5 rooms in the Creel) | `rigs/quill.ts`, `models/Quill.glb` |
| Words only | eel (8 rooms, seven of them in the Treadles), pike (crankhall, pikepool), spinner (drygallery, spindles), deckle (canyon, lacestair, yard), grub (4 in the Mothwood), rubbing (3 in the Roll), bristletail (3) | nothing in the game yet. The last three: `animals-new.md` |

- **Mordant**: `checks/mordant.js` ok: 0.8 s of warning, a stitch a shot (one or two in 14 s of standing in front of it), nothing at all if you walk on; dipped it changes, rinsed it is harmless and goes to be dyed again; a burst Kermes 15 m off brings it. Seen working in ventfoot, madder, weld and woad (blind, `meet.js`: they wander, warn, spit, run a shock through their own wet). Mixing and tidemark: seen wandering and eating only. Kermeswall, sluicehead, thrums.pipe: not tried. Nobody has looked at one in the light of the Dyeworks yet, only on the pose sheet.
- **Ermine**: feels steps through lint, comes and asks when you stand still, bites what runs (0.63 s of warning, one stitch), ashamed on a bare floor. `checks/ermine.js` ok. The ridge it pushes up is the room's own floor, lifted (`fauna/ruck.ts`): it takes the floor's triangles, colour and light, and runs out to nothing. Films show the ridge and the peep well; the bite and the shame have never been looked at in a real room.
- **Tangle**: hangs, takes, holds; lets go for a flame or a struggle. `checks/tangle.js` ok. In 7 rooms, tried in none of them.
- **Staged first visits**: `fauna/staging.ts`, described in `docs/underloom/engine.md`. `checks/staged.js` ok, and one tried in dye.weld (a Mordant asleep at `den` that looks up at four metres). No room has a `staged` yet: the architect's scores (`docs/underloom/score/`) say what they should be.
- **Teasel**: `checks/teasel.js` fails in two places: it no longer gets a lift on a Fleece within a minute (it did when it was made). The same in every commit back to 7b4caac, so it is older than the last day's changes to the shared files. Cause not looked for; begin with who shoves whom off a back, `shove()` in society.ts.
- Run again after the last change to the shared files, 25 December 23:50: ermine, tangle, mordant, staged ok; `ecology.js` lives through its twelve minutes. The other checks were not run again.
- Untested in the game: swimming with a current (`stroking` in creature.ts), `beached`, `drawn`, `shuns` in brain.ts. They were written for the Eel.

## What I was in the middle of

1. **Give the staging to every first meeting.** The bar (§3) wants each kind seen before it sees you, busy with its own life. That is `staged` in the plan of the room where one meets it first, two or three lines each. Start with those nobody can miss: Nibs in the Heap, Snips on the Toll Road, the Ermine in the Drifts taking a Nib from the far side of the hall, a Mordant climbing out of one vat red and into the next one blue (`does: [{ to: 'vat-red', for: 3 }, { to: 'vat-blue', for: 3 }]`: it changes colour by itself). What I'd still add if the scores ask for it: a part that starts when another has ended, and a thing in its mouth to begin with.
2. **Eel**, because eight rooms are waiting and the water in the Treadles is only scenery without it. The idea: 2.4 m, wound with copper wire. It hangs in the current, nose upstream, and goes for what splashes. The charge runs from tail to head for 0.8 s, then `discharge(game, at, 1, c)`, once; after that it is spent for a while and drifts. Loud answer: throw something in, let it spend itself on that. Quiet one: wade without splashing, or be out of the wet when it goes. On land it is a scarf (`beached`). Use `Spine` (`rigs/spine.ts`), `Nature.swims`, and `around.shore/drift/current`.
3. **Pike**: 9 m, one to a water. Everything goes quiet before you see it (Glims already go out for it), it passes slowly, comes back faster, and lunges with 0.6 s of open mouth; get out of the water. The body exists: `him()` in `bosses/pike-body.ts`, for the fight; it is made a little at a time, so it has to be waited for. Share it, don't build another. It eats Eels, which is the third way out.
4. Quill's brain, then Spinner and Deckle.

## How to make one, step by step

About two hours each, most of it looking. Copy the Ermine: it has everything.

1. `tools/underloom/<Name>/paint.py` paints a 256 px atlas, `build.py` makes the GLB (both on `fauna_kit.py`; Blender as a Python module, see `tools/underloom/README.md`; two seconds). Under 6000 triangles, about 120 kB. Know it by its shadow: look at the outline before you paint.
2. `fauna/rigs/<species>.ts`, a `RigMaker` on `rigs/kit.ts`: `pose.set({...})` per act. It only draws; it never moves the animal. Wire it in `rigs/index.ts` with `late(...)`.
3. Look at the poses, side by side, without loading the game (15 s):
   `node tools/underloom/fauna-sheet.mjs out/m.png '{"species":"mordant","size":400,"cols":3,"cells":[{"act":"idle","turn":50,"up":16,"far":1.75,"aim":[0,0.14,-0.2],"t":2},{"act":"windup","turn":50,"up":16,"far":1.75,"t":0.55,"dur":0.6,"before":[["idle",1]]},{"act":"dead","t":2}]}'`
4. `fauna/<species>.ts`: a `Nature` with numbers and `mind(c)`, a list of behaviours. Each says five times a second how much it is wanted (0..1); the most wanted runs. Shared ones are in `brain.ts`. Wire it in `fauna/fauna.ts`. Words go in `fauna/breeds/<species>.ts`.
5. `tools/underloom/checks/<species>.js`: warns, hunts, flees, eats, sleeps, dies, leaves nothing behind, under 0.35 ms a step.
   `node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/ermine.js` (15 s, longer if others are waiting)
6. In its real rooms, five seconds each: `node tools/underloom/shot.mjs --room dye.madder --script tools/underloom/meet.js --query "sp=mordant"`. Several in one go: `node tools/underloom/many.mjs`.
7. Look at it: `node tools/underloom/film.mjs <script> out.jpg` with `Film` from `pen.ts`. Then the checklist in `GAMEFEEL.md`.

## Learnt the hard way

- Nothing is drawn in a blind run, so `matrixWorld` is stale: ask `c.mouth(v)`, never `c.rig.mouth.matrixWorld`.
- `c.go()` asks the map every 0.3 s and `c.halt()` throws the path away. Calling `halt()` before `go()` each frame means it never moves (twice). For the last metres after something that runs use `c.chase()`.
- Sounds that a species makes are called `<species>.<what>`. Those called and perhaps not made yet: ermine `swim burst tell alert hurt death idle`, mordant `spit spark slick rinse tell alert hurt death`, eel `charge shock`, pike `pass lunge`.
- Animal blows on animals count eight times (`WILD` in creature.ts). Write damage in stitches.
- An animal's own sense goes in `c.feels`, right after its eyes; what it finds goes in with `senses.felt()`. `c.rapt = 7` makes it miss the hero further off than that.
- A Kermes takes no harm but `beat`; it pops a breath later and makes a noise of kind `smell`, 30 m wide. Eating one means `strike(e, 'beat', 99)` first.
- `world/regions/dye/soak.ts` says what somebody is standing in (`standsIn`); it lives in the Dyeworks' own chunk, so the Mordant fetches it only once it is there.
- Only the hero's own code decides what hurts the hero: animals call `strike`, `discharge`, `puddle`, `splash`. No species mentions the player's moves.

## Against the bar, worst first

1. Nobody is staged. Every animal is simply there when the door opens.
2. No animal has "a reason in one sentence" for each room it lives in, except in the architect's notes; many rooms got their numbers from the plan's sums.
3. The Treadles' water has nothing in it that swims.
4. Tells are 0.45 to 0.8 s, chosen by eye. None of them falls on the pulse of the music.
5. My three have been photographed too little in the light of their own rooms: Tangle and Mordant not at all.
