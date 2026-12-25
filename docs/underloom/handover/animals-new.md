# Handover: the five missing animals (verger, punch, grub, bristletail, rubbing)

## What this is
Verger is in the game. Punch is written but switched off. Grub, Bristletail and Rubbing are not started (rooms list them; placeholder words only, voices already exist in `audio/bank`).
Files, per species under `src/prototypes/underloom/`: `fauna/<s>.ts` (brain), `fauna/rigs/<s>.ts`, `fauna/breeds/<s>.ts`, `models/<S>.glb`; `tools/underloom/<S>/{paint,build}.py`, `tools/underloom/checks/<s>.js`. Switched on in `fauna/fauna.ts` and `fauna/rigs/index.ts`.

## Where it stands
Verger: works, `checks/verger.js` in `harness.vergers` passes (failed: nothing). Four go one way round; deaf; first one is met from behind, polishing its lamp. Felt is tested and true in the room: crouched on the west runner shows 0.10, not seen; standing on the same spot 0.46, seen. Beside the beam 0.42, not seen; in it 0.45, seen. Seen, it raps, and a Beadle (spawned by the check) is told and turns against you. Lamp can be borrowed from behind and is got back. Also lives in narthex, nave, choir and others by the plan: not looked at there.
Punch: off. 1456 tris, 99 kB. Seen in `cards.press`: they stamp on the library's clock (lid rides up to 2.7 m, carries whoever stands on it), never notice you, a pin jams one. Broken or unproven:
- In the Press some fall through the floor and die (y 5.5 m under it). Likely cause, not proven: the room's stamp movers come down on them. Fix idea: keep their haunts off the stamp beds, or `c.ignoring` each stamp mover, or make stamps go non-solid over a Punch as they do over the hero (`world/regions/cards/machines.ts`).
- The throw at the stamp now uses `player.launch` and has not been run since. The knock for standing against one passed. "In step" failed only because of the dead ones; alive ones matched.
- No pictures looked at; the model has only been built.

## What I was in the middle of
1. Punch: fix the falling, run `checks/punch.js`, take pictures, switch on (two lines). Then give each room a reason: Press = read the card and ride to the gallery; Index = one to ride to the first shelf; Lace stair and Chain = one in the way.
2. Verger: play `architect`'s score for the Vergers' Walk when `docs/underloom/score/harness.md` has it. A loud answer is not designed properly yet: hit it from behind (x1.6) works, nothing more. Tried only by script, not with real stick input.
3. Grub (0.6-1.4 case-worm, Mothwood `moth.*`): house = a list of parts bolted to a case joint from what lies about (buttons, bone, pins stuck in the hero's kit); armour = count of parts, a hit knocks one off; "leave it something" = a dropped prop it walks to, crawls out bare (vulnerable, funny) and rebuilds. `world/regions/moth/things.ts:205` has a stand-in climbing Grub to replace; `kept: ['grub']` in the plan.
4. Bristletail (`roll.*`, `treadles`): silverfish, segmented `Chain` body, flees any lamp (use `society.glare`, `shy: true`), eats a little tidy bite-shaped hole in what it stands on, can be lured to a sewn door's red threads and opens it (ask the region builder for the door hook). Eats Rubbings (web.ts has it).
5. Rubbing (`roll.*`): flat cloth person that moves only while outside the camera's view (test the camera frustum, not the hero's yaw), frozen by the Lens (`player.lens`); wants you to join the dance, not to hurt. Read `whoever` in `world/regions/roll/`.

## How to work on it
- Types: `npx tsc --noEmit` (about 30 s cold).
- Model: `python3 tools/underloom/Punch/paint.py && <blender python> tools/underloom/Punch/build.py` (`bpy` as a pip module; a venv, not the Blender app).
- Check: `node tools/underloom/shot.mjs --room harness.vergers --script tools/underloom/checks/verger.js` (1-2 min alone; much longer when others queue for browsers). `--eyes` plus `Film` from `tools/underloom/pen.ts` gives pictures: return `film.sheet(3)` and decode the data URL.
- Raw model: `node tools/underloom/fauna-sheet.mjs out.png '{"model":"/src/prototypes/underloom/models/Punch.glb","cells":[{"turn":35},{"turn":90,"black":true}],"cols":2}'`.

## Learnt the hard way
- `c.each` does not run while an animal is stunned: hang anything that must follow (the borrowed lamp) on `rig.update`.
- Filter a room's animals by `e.home.containsPoint(where the hero started)`; neighbour rooms' animals are in `g.things.all` too.
- `walk` haunts given to a creature can be unreachable; calling `halt()` every frame on 'lost' stops any path ever arriving.
- A rider is only thrown by `player.launch`; setting `vel.y` is overwritten.
- Creature movers: others do not `ignoring` them, so a lid can press on a neighbour.
- `fauna/{creature,brain,senses,relations}.ts` were fauna-a's; `web.ts` the coordinator's. The Verger needs neither changed.

## Against the bar
- Punch: not in the game at all; no encounter.
- Three species do not exist.
- Verger: no staged score yet; first sight is only "polishing with its back to you" until you have been near 7 s; no loud answer worth the name; no one has judged it but its maker.
- Verger's light fan is a flat decal; its halo and lamp were judged from one sheet in one room.
- "Dark" for a Verger means outside its own beam (its lamp lights you, so room darkness hardly counts). Say so or change the words in the plan.
