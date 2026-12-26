# Underloom: an outside review

25 December. One cold read of the docs, the plan, about 150 pictures (builders' and my own from the door) and enough code to judge it. "Saw" is evidence; "infer" is my reading. Picture paths are in the builders' scratch folder of this session (mine in `critic2/`), which will not outlive the machine.

## Verdict

The fiction, the cast and the animals already stand beside the games named; the world they live in does not, and no part of it has ever been played by a person. The plan would not reach the bar even if carried out perfectly, because it is twice too wide, hands out its best toys hours too late, and tries to get beauty from rules. Stop widening, cut a third, and make forty minutes that sing before anything else is touched.

## What is good and must be protected

- **The idea.** A cloth on a stopped loom; finishing it means cutting it; the green hills on the horizon are the earlier cloths, and nobody says so (`world.md` §1-2). Nobody is evil. This is as good as the premises of the games you named.
- **The writing.** "A stair that belonged to a much larger person." "It is not a door." Snell's "I am so sorry. Would you mind?" One voice across 156 room ideas, 37 pages, 13 speakers. Keep the rule "a plain fact, then an odd one".
- **People and animals as objects.** Oakum the tortoise-stove, Quillon, the Three in one coat, the Tatters (`scratchpad/people/react.png`, `fauna-d/tsheet.jpg`). These are the only assets that already pass the row test in `bar.md`. Each was made as one whole object in Blender with its own painted sheet, not assembled from a kit. Note that.
- **The hero and the interface.** Ravel reads at any distance; the HUD of pincushion, spool and stitched health is the game's style in small (`ui/s5/desk-practise.png`).
- **Selvage and the Toll Road, posed.** Sepia fog, lamps, bunting, a town across a gap (`critic2/selvage.town.png`, `architect/w2.jpg` panels 4-5). This is the look. So is the arrival in the Drifts (`critic2/drifts.field.png`).
- **The Roll's step**, "look, turn away, look again" (`score/roll.md`), and its toy town of lit windows. The one region with a mechanic of its own.
- **Honesty.** The handover pages say "stands, no more", "a box", "nobody has ever played one by hand". Keep that habit above all the tooling.

## The problems, ranked

**1. Nobody has played it.** *Saw:* `handover/bosses.md`: "Nobody has ever played one by hand"; every figure in every handover is a scripted hero. `handover/architect.md`: "No room in the game dances yet." No region has a signed picture. *Infer:* the feel of the dash, the camera in 35 m halls, whether the Beat is a thrill or a chore, the frame rate on a real graphics card: all unknown. A bot that crosses a room in 54 seconds says nothing about fun. *Remedy:* the owner plays the first 46 minutes on the desktop this week, recorded, before any other decision.

**2. The rooms are large boxes, thinly dressed.** *Saw:* 163 planned rooms average 1,471 m² of floor and 35 m of height for a hero 1.4 m tall, at 4,500 to 20,000 triangles each (`handover/cards.md`). From the door: the Heap is four patchwork walls; the Toll Road, "the first time you see how big it is", opens on a beam across the face and a bare floor (`critic2/thrums.tollroad.png`); the Crown is planks and slate to the horizon (`crown/e1.jpg`); the Cards are dark halls papered with one tile (`cards/t3.jpg`); the last room of the game is an empty plane with a hook on it (`roll/q/sheet.jpg`). The builders' own words: "a box", "platforms on strings". *Infer:* Prime's rooms are a third this size and every one has a shape. *Remedy:* halve the floor of every room kept; spend the same triangles on half the space; every room starts from one object you could draw, not from a box and a size.

**3. The best toys arrive too late.** *Saw:* the prototype hero had pin, line and glide (`design.md` §2). The plan takes them away. `wander.mjs`: dash at 0:24, then the next new verb at a median of 2:48 (Tacking), the line at 6:59, the glide at 7:18, fire at 9:39. The plan's own rule says half an hour with nothing new to do is a mistake. *Infer:* pin-as-pole plus line is this game's one mechanical signature, and most players will quit before they hold it. *Remedy:* Tacking inside the first hour, on the only road (Selvage or before); Catch by hour two. Re-run the wander and hold the longest gap under 45 minutes for the first four hours.

**4. Twice too wide for the bar.** *Saw:* 12 regions, 156 rooms, 29 species (7 are words only, one has no brain), 11 bosses, 20 errands, 113 rumours, 10 stitches, and food, thread, lint, pins, patches, spools, tempers, pockets, notions, heads, knots, lineage and reputation. 129,000 lines of game code and 125,000 words of docs in about two days. Scores exist for 6 of 12 regions; `staged` first meetings for none; the stand-still secrets in no room. *Infer:* at this bar a small team finishes 60 to 80 rooms, not 156. *Remedy:* the cuts below.

**5. No single look.** *Saw:* Selvage and the Sampler are soft, foggy, low in contrast, with depth. The Heap and Mothwood are loud repeating wallpaper (`moth/al4s.jpg`); Cards and Crown are flat and nearly unlit; each region is one hue wash. Beside Queen's Domain (`research/qd/sheet1.jpg`) ours lack ornament, a key light and a focal object. *Infer:* twelve builders each obeyed the measured checklist in `research-art.md` and produced twelve dialects. Rules describe a style; they do not make one. *Remedy:* three canon frames chosen by the owner, pinned at the top of `bar.md`; every picture is judged beside them, not against a list. One person owns every texture.

**6. Encounters are designed on paper only.** *Saw:* `bar.md` §3 is excellent. In the game no room has a staged first meeting, peaceful endings have "no record of a run", second bouts do not exist. *Remedy:* stage three by hand in the slice (Nib, small Tangle, Snarl) and play them until they are funny or frightening. Then write the rule from what worked.

**7. Most upgrades are the genre's, renamed.** Dash, pin, grapple, wall-jump, flame, glide, dive. Only the Lens, Unpick and standing still change how one *sees* a room. *Remedy:* for each stitch kept, one sentence on what a room visited before now shows that it did not; cut any stitch that has none (Bias and Small Toll are the candidates).

**8. The Beat is unproven and everywhere.** A deadly clock every twelve minutes, in halls this size, on a route the player chooses, plus hunger. *Saw:* "the Beat in any room: never seen" (`handover/cards.md`). *Remedy:* play it in the slice; if it does not make people look at the room differently, keep it for the Thrums and set pieces.

**9. The foundation is sound but only a programmer can shape a room.** *Saw:* plan as data, rooms built in workers, a walker, checks for saves, sound and UI. Good bones. But 26,000 lines of region code are the level design; a designer cannot nudge a wall. Twenty files show uncommitted changes tonight. *Remedy:* commit or discard everything before the move; give the owner a free camera and marks they can place; model the hero objects of each kept room in Blender, as the cast was.

## What to cut

- **Twelve regions to eight.** Dyeworks becomes the lower floors of the Drifts (it is already dug in under them). Cards becomes the top of the Creel (it already sits on it). Crown shrinks to three rooms above the Harness: the stair, the Roost, the Weathercock. Reed joins the Roll as its last three rooms. The four Hands and their order-free structure survive.
- **156 rooms to about 80**, each half the size. Aim at 8 to 10 hours.
- **Second bouts, lineage, reputation-with-witness, tempers, the three Crook heads; hunger too, unless question 3 says otherwise.** None is in a playable state; each multiplies testing.
- **Species to about 18**: the seven that are words only wait until a room needs one.
- **Errands 20 to 8; stitches 10 to 8.**
- **Docs.** `anatomy.md` alone is 26,000 words. Keep `world.md`, `bar.md`, the plan and the scores; archive the rest.

## The first ten things, in order

1. Commit or drop every loose change; tag the state; freeze new rooms, species and systems.
2. The owner plays Heap to Selvage by hand, on a real graphics card, recorded. Note every boredom, confusion and stutter.
3. Pick three canon frames (I would take Selvage from the berth, the Toll Road towards the town, the Drifts' field).
4. Declare the slice: Heap, Combings, Stair, Knot, Slipway, Toll Road, Selvage, and the Drifts as far as Wray. About twenty rooms. Everything else stays shut behind its doors.
5. Move Tacking into the first hour and Catch into the second in the plan; re-run the wander.
6. Rebuild the Toll Road as the golden room: come upon from the door, half the size, until it beats the old Selvage thumbnail side by side.
7. One texture owner repaints the slice to the canon frames; remove the patchwork Heap walls first, since they are the first thing anyone sees.
8. Stage and hand-play the Nib, the small Tangle and the Snarl.
9. Put the Beat, one loose end, one stand-still and one knock into the slice and play them.
10. Only then decide the big cut with the owner, and write one page that replaces `team.md` for a team of four.

## How to work from here

The crowd was good at systems, tools, text and telling the truth, and bad at anything judged by eye or hand, because nobody held the whole and nobody played. A small team should build one room at a time to the end, with one builder, one eye that did not build it, and the owner's hands on it weekly. Measure less; look and play more.

## Three questions only the owner can answer

1. **Hours or bar?** Eight hours that sing, or sixteen that stand? I do not believe both.
2. **Which picture is the game?** Point at three existing frames. Soft sepia fog, or the loud crunchy cloth of the Heap and Mothwood?
3. **Is it a survival game?** Do the Beat and hunger stay at the centre, as in Rain World, or is this an adventure in which they are weather?
