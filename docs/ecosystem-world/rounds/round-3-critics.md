# Round 3: the critics' verdicts

Six critics judged the round-3 capture set (`captures/round-3/`) against `CRITICS.md`. Art direction and creature motion ran on Fable; the other four on Opus. A failed check caps a score at 6; two or more cap it at 4.

| Critic | Round 2 | Round 3 | Checks passed | Checks failed |
| --- | --- | --- | --- | --- |
| Art direction | 4 | 4 | 11 | 2 |
| Creature motion | 4 | 4 | 6 | 3 |
| Ecosystem behaviour | 4 | 4 | 4 | 3 |
| World design | 6 | 7 | 7 | 0 |
| Performance | 4 | 4 | 3 | 4 |
| Repo rules and interface | 6 | 6 | 6 | 1 |

## Art direction: 4 / 10

### Checks

- **Pass: 1. Line** Round 2's fail is fixed. I recounted the line row in every still with a line: each water column is T1, W5 (the legal unlit line) or a body in the engine's body mask. r11-high: T1 in 204 of 260 columns (round 2: 28), the other 56 are eight Float hulls of 7 px; the grating rail no longer sits on the line row. r21-high 189 of 210 (21 body). ember-r11-high and strip-r11-4-t157 the same. rubric.txt (re-run by me with measure.py, identical output): 0 columns missing, line at least 45 L* over the pixel beneath, T on no other row, longest thin bright run 1 px, 14 pocket-line checks pass.
- **Pass: 2. Two rules** Recounted against each still's water mask and per-column line, deep and tank stills included: 0 W px outside water in 83 stills; 2 pale px below a line in the whole set (the same single pixel in r12-mid and r12-high); 2 B px deeper than the mirror rows; V3/V4 more than 3 px from an emitter and below the mirror rows: 77 px across the whole set. Under water the player is flat K1 (51-58 px) with the sac lit in a W4/W5 halo. Flooded machines keep their drawing in dark steps (gate, penstocks, disc, volute, crosshead, pump heart, weir, bar screen all nameable at 1x in the high stills). Under-water colonies are now beads on a dark joint, no longer solid V3 tablets.
- **Pass: 3. Value** The integrator's count is right: my own run of measure.py over the folder gives 83 of 83 stills passing, 0 failed checks, byte-identical to rubric.txt. Compares: r11 62.6/30.1/2.84, r12 66.3/32.2/1.27, r20 56.8/27.0/3.95, r00 88.8/8.6/0.86 (den row, whole frame), r02 65.3/22.7/1.69. Margins are thin and a small change will tip them: r11-mid 2.99 % above L* 50 (limit 3), ember-r11-high 25.1 % middle (floor 25), strip-r02-2-t67 17.4 % (floor 17), r02-low 22.8 and ember-r02-low 22.4 (floor 22), ember-r30-high 22.5, r32-high/mid 79.0 % dark, and emitters at 0.51-0.52 % in four stills (floor 0.5).
- **Pass: 4. Palette** 0 stray colours in 83 stills, 35 on screen at most, E runs 5 px at most, organ 12 px at most, carmine 5 C2 px (Lintel). Pool borders: the amber/food speckle fields are gone. With one detector on both rounds (B px 4-adjacent to V/E px, 11 x 11 window): r10-low 767 border px in a 40 x 40 patch in round 2, now 374 px in patches no larger than 11 x 17, most of it beaded seams crossing the amber; r30-low 1183 px in 90 x 59, now 161 px in 29 x 25 at (88,92), where the band of B1/V checker along the dome's arc is 6-8 px wide (R16's limit is 9) and the rest is a bead row at y 103 and the drum's mesh; r31-low, r12-low and r02-low have no patch over the references' own maximum (52 per window in ref-1 and ref-2). Den sub-palette: D3 in r30 (x 257-312, y 7-47) holds 1 A px (round 2: 162).
- **Pass: 5. Player** Round 2's three faults are fixed. Rim: 24 B3 px on the body in all 16 dry lights-off stills and 11 px where it lies half in a sheet (round 2: 0 in 24). Dark backdrops at full glow: r12-low 24 B3 px, r31-low 98 % of the 2 px ring is 25 L* or more from the body, r01-low 91 %. Ember under water: the halo is now about 12 px and 74-78 % of the ring is 25 L* or more from the K1 body in ember-r01/r02/r10/r11/r21/r22/r31/r32-high (ember-r12-high 59 %). No still stages the player inside another animal. Weakest still, passing on the rim clause only: ember-r32-low at (105,158), K1 body half in the sheet on W2/W3/K2 (20 % of the ring at 25 L*), 11 px of B3 rim and one O pixel among nine Floats; r32-low is the same at full glow (31 %).
- **Pass: 6. Lights off** All 24 lights-off stills opened: each reads as a building in greyscale, with S1 (A2 in the upper works) cut lines, K0 solids with the K2 hatch, coursed unlit wall, the far arcades in steps and the machine nameable (r20-low-lightsoff is the best picture of that room in the set: wheel, shaft wedge, gauge quadrant). Flooded lights-off stills keep the tank bands and the machines' drawing. The player's rim shows. One thing counted under check 10: the den valves are red-brown B linework with every light off (r00, r21, r30).
- **Pass: 7. Scale** Every non-den room has a machine of 90 px or more; r12's volute casing is now about 95 px (x 15-110, y 75-160; 83 in round 2) with ribs, a bolt circle and its mains. Far halls in two steps or more in every room; r10's tank now shows far bays in its water. Not failing: colonnades in air are still one arcade tier over flat grey bands (largest flat squares r12-low K3 28 px at (145,87), r21-low K3 31 px at (210,109), r32-low K2 30 px at (29,112), r01-low K2 29 px); r32-high has a flat W2 field 51 x 51 px at (30,114).
- **FAIL: 8. Food** Round 2's reason for failing is fixed: with a detector for bloomed heads (E3/E4, or 4 px with two E2) in a row at 5-7.5 px, round 2 has 16 triples and round 3 has 0 (references 0); the stiles in r01 (x 176), r32 (x 222), r21 (x 204) and r10 (y 92) now alternate a bloom with an unbloomed 2 px bead. E runs 5 px at most; amounts sit by the references (r11 304 E px against ref-1's 263, r12 flood 330 against 318, r02 242 against 238, r20 256 against 282). It fails on 'gaps and bites' and R16 'food reads as eaten': no grazed disc is in any of the 83 stills (the README says so; soak.txt has biomass at 100 % at the staging moment and r11's lowest site at 0.63-0.70 across 20 tides, never under 0.6). Open slots in the 36 room stills: 4 (r11-low, r32-low, r12-high, r22-high), none sitting in a dark disc; ref-1 shows three feeding Studs in the holes they ate, ref-6 three. The gate's curtain is six strings, none visibly eaten short over the Floats at x 129 and 155. Beaded seams are barely nearer: in r11's gate box 66 blobs, 23 of 4 px or more, 42 single beads (round 2: 62 / 24 / 38; ref-1: 118 / 12 / 91).
- **Pass: 9. Creatures** No paired lit slots in any still. The Lintel (r11-low, r31-low, r30-high, r30 lights-off) is one beam on two stilts with five pits and a webbed rigid comb, feet in the water; it reads as a gate in greyscale. Floats read as ball floats with a gut window and outriggers. Weak points, not failing the rubric's wording: (a) Float rows. r01-high has 10 Floats at x 21-284 with gaps of 26-37 px and no open stretch; r01-low 8 (largest gap 48); r32-low 9 in three rafts (R16 allows two); the ref-2 compare has 8 at x 17-233 where ref-2 has 3; strip-r11 t104 to t118 has 7-9 with gaps of 26-48. At 1x these are a string of lamps on the line, which R16 names a fault, though R16's own capacity (pool width / 30, 'a full pool still rafts') produces it. (b) Clamped Studs above the crust at high tide are 5 px K3 rings; in r11-high four stand in a 2 x 2 block at x 193-203, y 23-43, 10 px apart, dim enough not to read as eyes.
- **FAIL: 10. Light** The rubric says 'no B outside the player's pool' and the bible that no B pixel lies outside the amber's ownership. The den valves are now drawn in B whatever owns the pixel. r30 at all three tides: 172 B px (136 B1, 36 B2) at x 289-304, y 15-44 in an unlit den, 165 px from the player at (126,143), whose pool radius is 56. ember-r21-low: 149 B px at x 112-124, y 15-44 beyond an 18 px pool. ember-r00-low and -high: 195-197 px at x 58-77, y 65-103. With every light off the valve is still B: r00-low-lightsoff 319 B1 + 56 B2 px, r21 and r30 lights-off 166 + 36 each. At 1x it is a red-brown figure glowing in a dark alcove. This is round 2's fix 4 overshooting: inside the pool it is right (D1's valve box holds 59 K2 and 0 K3 where round 2 had 191 K3 and 51 K2; D2 8 K2 against 190 cool px; the bore leak at (48,33) is gone, 0 B px west of x 62 against 189). The rest of the check holds: 0 B beyond the lamp's radius in every other still, lamp and food pools cut at the line, no pool on a far hall, flicker 0 % frozen and 0.0079 % at most live. Not failing, but the eye's largest complaint: food light in air is still fields in r20 (gauge loft x 28-86, y 53-82: 43 % V3-V5 from 30 E px; west wall x 65-120, y 88-130: 43 % V3-V5 from 21 E px and no E1 seam beads).
- **Pass: 11. Motion** flicker-rNN-run1 (time frozen): 0 changed static pixels over 60 frames in r00, r02, r11 and r20. Live runs: 0.0079 % at most (r02, limit 0.05), 0.0045 % r11, 0.0025 % r20, 0 r00. No tile repeat seen in wall or water in any still or in the strips. Hold timings and tells are the motion critic's to measure.
- **Pass: 12. Originality** Nothing written in any frame, nothing from section 11's never lists. r20's master gauge is now a quadrant with ticks and one pointer (x 28-86, y 53-82), not a clock face. To watch: the den valve at D2 and D3 scale, drawn in B on a dark wall, reads as a small idol on a plinth (r30 x 289-304, y 15-44); fixing check 10 removes most of that.
- **Pass: RULINGS R11 in every still** Player: sac under the chin, B1 body with a B3 rim above the line, flat K1 under it. Lintel: a rigid comb with the web filled to the hem, never strands. Dry-room bead-strings: r10 2, r20 3, r30 3, all beaded with a hot tip under a drawn leak, none leafy or curtained. Shutter, Turnkey and Caisson are not in the round.

### Fixes, most important first

1. **Draw the den valve by who owns the pixel** (small). Check 10 fails on this alone. The valve is B1/B2 linework with no amber on it: 172 B px in r30 at every tide 165 px from the player, 149 in ember-r21-low, about 195 in ember-r00, and 222-375 B px in the lights-off stills of r00, r21 and r30. It reads as a red figure glowing in a dark alcove. *Where:* src/prototypes/ebblight bake/machines/gate-valve.ts (the exact B inks written whatever the light) and gfx/palette.ts AMBER_IRON: K0/K1 with a K2 or K3 rim where amber does not own the pixel, K0/K1/B1 with B2 highlight only inside the pool. Rooms r00 (D1), r21 (D2), r30 (D3). Add 'B beyond the lamp radius' to measure.py so it cannot come back.
2. **Make food read as eaten, and capture it** (medium). Check 8 fails on 'bites' and R16. No grazed disc is in any of 83 stills; the set is staged at cycle 1 with biomass at 100 %, and r11's lowest site never goes under 0.63 in a 20-tide soak. Four open slots in 36 room stills, none in a dark disc; ref-1 and ref-6 each show three grazers in the holes they ate. The gate's six strings are not eaten short over the Floats. *Where:* species/stud.ts and the grazing rates (a site under 0.6 in every tidal room each tide), bake/flora.ts (a grazed disc of r 6-9 px goes dark at 1x; string length cut above a Float), tools/ecosystem-world/scenarios.json (stage the ref-1 and ref-6 compares and one still per tidal room at a moment with a Stud feeding in its disc). Rooms r11, r02, r01, r21, r31.
3. **Turn r20's green fields into pools** (medium). r20 passes the table and R16's number (V family 10.8 % against ref-3's 8.1 %, 1.33 times) but not the eye: V3-V5 is 4.2 % of the frame against 1.8 %, in two boxes lit edge to edge by a handful of emitters. The lights-off still of r20 is a better picture than the lit one. It is the room furthest from its reference. *Where:* light/lightbake.ts (V4 only near a head, V2 beyond 40 px, a pool that falls off inside the wall rather than filling it) and world/rooms/r20.room '*' points: gauge loft x 28-86, y 53-82; west wall x 65-120, y 88-130; seep strip x 108-125. Same rule for r02's disc crown (V4 19.9 % of the disc box against ref-6's 9.0 %, unchanged since round 2), r12-low's pier x 120-145, y 90-140 and r22-low's side panels.
4. **Cap the Floats in view** (small). Rafts work where a pool is half empty (r11-low, r12-low) and fail where it is full: r01-high 10 Floats with gaps of 26-37 px, r01-low 8, r32-low 9 in three rafts, the ref-2 compare 8 where ref-2 paints 3, strip-r11's rising panels 7-9. At 1x that is a string of lamps along pillar 1. *Where:* eco/population.ts raftPlace and species/float.ts: at most two rafts and about five Floats in view per pool, the rest counted off screen or below the line; needs the lead to lower R12's pool width / 30. Rooms r01, r32, r11, r12, r31.
5. **Finish the far halls in air** (medium). Round 2's fix 8, not done (README item 9). Colonnades at low tide are one arcade tier over flat grey bands where ref-6 has two tiers, and they are what keeps passing rooms plain. *Where:* bake/farhalls.ts (kind=colonnade: a second tier or piers to the floor). r12-low K3 band at (145,87), r21-low K3 at (210,109), r32-low K2 at (29,112), r01-low K2 at (10,109); r10's west far hall (x 10-65, y 15-93) is still an arch in a flat frame; r32-high's flat W2 field 51 x 51 px at (30,114) wants a pier or a far bay.
6. **Beads on seams, fewer lamps** (small). The lamp columns are broken up, but growth is still lamps more than beaded seams: r11's gate box has 23 blobs of 4 px or more and 42 single beads against ref-1's 12 and 91; the curtain is six strings where ref-1 has about twenty in ragged clumps. *Where:* bake/flora.ts: more E1 seam beads between heads, fewer 4 x 4 blooms, string count and length by hash in clumps. Rooms r11 (gate leaf and lip), r01 (penstock plates), r32 (screen), r22 (pump heart).
7. **Buy margin on the value table** (small). 83 of 83 pass, several by a hair, so the next light change will fail them again: r11-mid 2.99 % above L* 50 (limit 3), ember-r11-high 25.1 % middle (floor 25), strip-r02 t67 17.4 % (floor 17), r02-low 22.8 %, ember-r02-low 22.4 %, ember-r30-high 22.5 %, emitters at 0.51-0.52 % in four ember stills. *Where:* world/world.layout (hall-e11 steps), world/rooms/r02.room and r30.room (far bay or lit sheet), a few more emitter pixels in r20, r12, r31 and r02 so the ember floor has 0.1 point of room.
8. **Small readability faults** (small). Each is one glance at 1x. The ember player in r32's sheet is found by an 11 px rim only; four clamped Studs form a 2 x 2 block of rings; r31's amber pool lands only on iron and reads as red blotches. *Where:* ember-r32-low at (105,158): keep the halo or a pool for a body half in a sheet (player/rig.ts, gfx/shaders/composite.ts). r11-high x 193-203, y 23-43: perches three tiles apart (species/stud.ts isPerch). r31-low x 100-135, y 95-140: B2 flats on the weir's ironwork with no brick behind (palette AMBER_IRON, or a brick back wall in r31.room).

### What works and must not be broken

- A flood is lit water between dark shapes in every tidal and drowned room, and map-high reads as a flooded building. r12 at flood has ref-2's composition and numbers (66.3/32.2/1.27 against 66/29/1.4; W 36.0 % of the frame against 33.1 %), with the larger volute, its strings and the suction main.
- The line is whole at high slack: r11-high shows T1 in 204 of 260 columns and breaks only at Float hulls; r21-high 189 of 210.
- Every light stops at the line: 0 W above a line, 2 pale px and 2 deep B px below one in 83 stills; under-water colonies are beads on a dark joint; pools dim as their colony drowns (strip-r02 t59 to t78, strip-r11).
- The player is found: B3 rim in every dry lights-off still, a 12 px halo of lit water under the line at ember.
- Ownership borders are lines again: r10's 40 x 40 px speckle and r30's 90 x 59 are gone; D3 has no ash in it; the bore no longer leaks light.
- Inside the pool the dens are right: r00 beside ref-4 is the nearest compare in the set (88.8/8.6/0.86 against 88/7.7/0.8), a dome on brick with a dark warm valve stack; D2's chamber now has a wall for the pool to fall off on.
- No lamp columns: 0 runs of three bloomed heads at the rivet pitch (round 2: 16).
- Every room is a building with the lights off: 24 of 24, with twelve distinct machines. r20-low-lightsoff, r02 flooded and r10's six ash shafts over the banded tank are the best pictures in the set.
- Palette and steadiness: 0 stray colours, 35 on screen at most, E runs 5 px at most, 0 changed pixels frozen and 0.0079 % at most live.
- r20's gauge is a quadrant with one pointer; the Lintel stands in its arch as one more doorway; perched Studs above the crust at high tide tell the tide.

### Worse than round 2

- B outside the player's pool. Round 2 had 0 B px beyond the lamp's radius in 60 stills. Now the den valves are B with no light on them: r30-low/mid/high 172 px at x 289-304, y 15-44; ember-r21-low 149 px; ember-r00 195-197 px; lights-off r00 375 px, r21 and r30 202 px each. It came in with the fix for round 2's K2/K3-in-the-pool fault.
- Float rows are longer where pools are full: r01-high has 10 in view (round 2: 9), the ref-2 compare 8 (round 2: 6), r32-low 9 (round 2: 7). The rafts are there, but three rafts of three at 60 px gaps across 320 px still read as an even row.
- Margins on the value table are thinner than a pass count of 83 of 83 suggests: nine stills stand within a point (or 0.02 % of emitters) of a limit, r11-mid at 2.99 % against 3 after the east hall was dimmed to get it there.

### Notes for the lead

Score 4: two checks fail (8 and 10), against six in round 2, and two cap the score at 4. Both are narrow. Check 10 is one painter writing B inks without asking who owns the pixel (small). Check 8 is the absence of any bite in the set; if the lead rules that 'food reads as eaten' belongs to the ecosystem critic alone, art has one failed check and I would score it 6. With both fixed and nothing else changed I would score 7: correct, with r20, the Float rows and the far halls keeping it from 8. Coordinates are 1x pixels. My scripts and sheets are in /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic3/art/ (lib.py holds the detectors). I changed nothing in the repository.

THE INTEGRATOR'S COUNT. Confirmed: measure.py over captures/round-3 gives 83 of 83 stills, 0 failed checks, identical to rubric.txt; --refcheck output (measure-vs-eblib.txt) agrees on every reference. What the tool still does not measure: B outside the lamp radius (would have caught the valves), Float spacing, bloom runs, border speckle, the player's rim, V3-V5 share.

ROUND 2'S EIGHT FIXES.
1. Line over gratings: done (r11-high 204 of 260 T, was 28; the measure no longer hides grate columns).
2. Player rim and ember: done (24 B3 px in 16 lights-off stills; ember halo ring 74-78 % at 25 L*). ember-r32-low is marginal.
3. One owner per pixel: done (r10 767 border px to 374 with no patch over 11 x 17; r30 1183 to 161 in its largest patch; D3 A px 162 to 1).
4. Den valves and bore leak: the leak is done (189 B px to 0); the valve is done inside the pool (D1 242 cool px to 59 K2, D2 190 to 8) and broken outside it (check 10).
5. Lamp columns and beaded seams: columns done (16 bloom triples to 0); under-water tablets done; beads not done (r11 42 singles against ref-1's 91); strings not eaten short.
6. Value table gaps: done (83 of 83), on the re-derived table and with thin margins.
7. Food wash in air: partly. r20 V family 16.7 % to 10.8 % (ref-3 8.1 %) but V3-V5 4.2 % against 1.8 %; r11's gate box V3-V5 30.2 % to 22.6 % (ref-1 15.5 %); r02's disc unchanged (V4 19.9 % against 9.0 %).
8. Far halls and Float rows: partly. r10's tank has far bays and r11-low/r12-low raft well; colonnades still one tier over flat bands; full pools are still rows.

WHAT STOPS EACH COMPARED ROOM FROM HANGING BESIDE ITS FRAME.
r11 beside ref-1 (the closest of the lit rooms; 62.6/30.1/2.84 against 60/33/2.8): the leaf is still a brighter, flatter slab (V3-V5 22.6 % of the gate box against 15.5 %); 23 lamps and 42 beads against 12 and 91; six straight strings against about twenty in clumps eaten short; shut Studs as black discs and one open slot with no eaten disc, where ref-1 has three grazers in their holes. The Lintel, the arch, the amber cut by the pier and the sill all match.
r12 at flood beside ref-2: composition, bands and volute are there. Eight Floats in two rafts across x 17-233 where ref-2 has three; the roof well throws no wedge into the water; the lid shows little coursed wall; no hunter (the Shutter is not in the game). This is the second-nearest compare.
r20 beside ref-3: the furthest. Two flat green boxes (loft and west wall) and a green column where ref-3 has two sparse beaded trickles; the amber pool is half the size (B 3.6 % against 6.6 %) and lands on a strip of floor; K 55.6 % against 60.3 %. The shaft wedge, wheel and far arches are right, and the quadrant gauge is a good idea lost in its green box.
r00 beside ref-4: hangs beside it at full glow. At ember and with lights off the valve glows red on its own (check 10).
r02 beside ref-6 (65.3/22.7/1.69 against 67/24/1.4): the disc is lit to its crown (V4 19.9 % against 9.0 %); the top band over the arcade is a flat dark strip where ref-6 has a dressed lintel course; the amber is a quarter dome cut at x 85; no Floats in the channels and one open slot against three of each; no seam-glow up the piers' arrises.
Tide strips: strip-r02 beside ref-7 now matches panel for panel in structure (pools going out, far bays lighting as the line climbs), the player staying in one place where ref-7 moves it; strip-r11 reads well but its rising panels carry 7-9 Floats.

DARK CAVE OR BLACK WATER WITH DOTS? Neither, in any room at any tide. The darkest are r32-high (79.0 % under L* 12: a lit tank on the left third, an ink tower, the screen as about 60 lights on a dark drawing), r22-high (76.6 %) and r02-mid (76.1 %); each keeps lit far bays and its machine's drawing.

FOR THE LEAD TO RULE ON.
1. Whose check is 'food reads as eaten'? I failed art check 8 on it because the rubric says 'gaps and bites' and R16 made it look. The capture set is staged at cycle 1 with biomass at 100 %, so it cannot show a bite whatever the engine does later; either stage the art stills at a later cycle or rule it out of the art rubric.
2. Float capacity contradicts itself: pool width / 30 gives ten in r01, which cannot be 'at most two rafts of two to four with 60 px between'. I suggest a cap in view of about five per pool.
3. r20: R16's test (V family within half again of the reference) passes at 1.33 while the room still fails the eye. A test on V3-V5 (4.2 % against 1.8 %) or 'no food-lit rectangle over 40 px lit edge to edge' would say what the eye says.
4. measure.py should count B beyond the lamp's radius and B in lights-off stills; both are zero in every reference.
5. Clamped Studs drawn as rings at 10 px spacing (r11-high, a 2 x 2 block): accepted as hardware, or three tiles apart?

## Creature motion: 4 / 10

### Checks

- **FAIL: 1. Silhouette (reads at 1x, in greyscale, in every frame of its sheet)** Narrow fail on two official sheets; round 2's Stud failure is fixed. (a) sheet-float-sink.png: from cell 8 to cell 24 (17 of 24) the shut, folded Float is a 6-7 px dark lump half outside the crop's right edge and beside the foreground pipe; it cannot be told from masonry (README fault 5 concedes the crop). (b) sheet-stud-fall.png: the two thrown Studs land under r22's line at about y 141 and from cell 21 to cell 40 (20 of 40) no Stud pixel can be found in colour or greyscale; the landing, the bounce and the 60 ticks on its side are not readable. Fixed and passing: sheet-stud-graze (r11 gate, 40 cells: dark 5 px boss, lit slot, no Lintel in the crop) and sheet-stud-clamp (r11, rust brick: boss and slot in 30 of 30 cells). Weak but passing, unchanged from round 2: sheet-float-wall and sheet-float-doze (west pool, unlit wall): gut and dark hull read, the outriggers do not in greyscale at 1x; the V3 rim claimed in MOTION 3.2 row 11 shows as dark green on dark. sheet-player-eat-pry: the pried Stud sits 3-4 px inside the player's head and sac outline, so the pair reads as one lump. sheet-lintel-duck: the Lintel is cut by the left crop edge in cells 1-15 of 30.
- **Pass: 2. Contact** Lintel: lintel-step 7 of 7 keys; pad plants t41 (t42), beam drops 1 px onto the planted leg t42 (t43); in lintel-tell-strike.json both pads stay at (268.5, 164.5) and (306.5, 164.5) on every tick while the beam sinks 22 px. Player: my per-tick capture pmove (r10, 400 ticks: run, two jumps, turn, sneak) has 0 player pixels in or under the floor row y 115 on 400 of 400 ticks (round 2: 5 ticks with 1-4 px). Sneak stride 16 ticks on its key (player-sneak 1/1). Float pads: not re-measured; nothing in the sheets shows a slide.
- **Pass: 3. Weight and timing** Lintel step cycle 59 ticks (60), carry ends t35, pad down t41, both pads planted about 33 ticks; strike hem on screen 107, 111, 116, 123, 130, 139, 150 then still (lintel-tell-strike.json act1.y). Float dart 16 ticks with holds of 70 and 64 ticks in r01. Stud 1 px every 21 ticks. The player's constant run and sneak are physics (R14).
- **Pass: 4. Late parts** Player run-stop 6 of 6: body t5, head t8, gills t13, tail t20; tail starts t3 and is 2 px behind at t9. Float: keel starts t4, at rest t34; trailing pad steps t7. Lintel: pad lands 6 ticks after the beam stops; the comb runs 1 px past and back on the strike (150 to 149 two ticks after the stop) and on the lift (t41). The comb now tilts with the beam by whole columns (sheet-lintel-walk cells 21-24: no wedge at the soffit).
- **Pass: 5. Tells** Lintel: pits change first (3 ticks before the tool's t0), gate starts to rise t7, risen 2 px and held t16, drop ends t33: about 0.6 s of warning; in sheet-lintel-strike the Float under the span goes dark and darts in cells 10-14 before the comb moves in cell 15. Float bolt: sheet-float-startle cell 6: gut dark on the splash, body moves 6 ticks later, darts 15 ticks apart. Stud clamp: WIDE flare t0-2, NARROW t3, SHUT t4 on both clamp sheets. Caveat: the crosshead's pre-beat warning cannot be seen at the sheet's scale (sheet-crosshead-stroke s-1 against s0).
- **FAIL: 6. Alive at rest (an alive detail within 5 s)** Fails on the Float in a raft, and the sat Stud's sign has no official capture. (a) Official sheet-float-raft.png (24 cells, 96 ticks): 0 changed pixels on the Float's body above the line in 23 of 23 intervals; every change is on the line row y 24 or in the water below. README fault 6 concedes that r11's rafts make no dart in 300 ticks. My per-tick capture r11rest (r11, cycle 0 t 20, 600 ticks, dynamic layer): raft Float #6 at x 285 changes 2 px on tick 120 and then nothing for 480 ticks (8 s); dozing Float #4 is still for 285 ticks, #5 for 232. CREATURES 2.1 says a raft is always faintly busy; round 2 measured a dart about every second. (b) Sat Stud: R16's breath is built (my capture: a 3 px crack held 4-6 ticks on all 10 sat Studs), but no official sheet or principles sheet shows a sat Stud, so by R16 it is not evidence. In my capture 8 of 10 first cracks come after 5 s (324-469 ticks). Passing: player (breath every 90 ticks, flicks at 98, 248, 372, 611, blinks at 253 and 503, tail curl from tick 194); Lintel (longest still run 83 ticks).
- **FAIL: 7. No glitches** One new teleport, on official numbers. principles/stud-fall.json: Stud #5 lies at (201, 141) from tick 5576 to 5635, then on tick 5636 is at (223, 138): 22 px sideways and 3 px up in one tick, with the stamp changing from side to face (area 16 to 21). Cause: species/stud.ts lines 713-718 snap a righted Stud to the nearest nav anchor when its tile is not passable. The sheet stops before it happens (it ends near tick 5616). Round 2's three player faults are all fixed in my per-tick captures: gill pixel (265,138) changes 8 times in 660 idle ticks, all scheduled flicks (round 2: about 65); 0 px in the floor row on 400 of 400 ticks; the eye is missing only on ticks 253-255 of pmove, one 3-tick blink (round 2: drop-outs on landing, fall and turn). No fault found on the Lintel or Float.
- **Pass: 8. Originality in motion (R11)** Lintel: the comb is one plate with a filled web that drops as a whole (sheet-lintel-strike cells 15-17); the catch is pinned at the line and its light goes out there (sheet-lintel-strike-eat-lift cells 6-22); nothing sways or reaches. Player: sac under the chin in run, jump, bite, pry and swim sheets. Stud: no light moves in the slot. Watch: the NARROW stamp is a single lit pixel in a round dark boss inside a V ring (sheet-stud-graze cells 9-12); it does not move, so it passes, but one more step makes it an eye.
- **Pass: 9. The twelve principles (no row at 0)** No row scores 0. Round 2's only 0 (Stud row 7, arcs) is now 2: the fall is thrown, x 213 to 201 across a 78 px drop in 36 ticks (designed 37). Rows at 2: player 5 of 12, Float 5 of 12, Stud 7 of 12, Lintel 7 of 12. Official timing tables: 81 of 95 keys over 25 actions. The four tables are printed in the notes. Three-word test, written before opening MOTION section 3: player 2 of 3, Float 1 of 3, Stud 2 of 3, Lintel 3 of 3.

### Fixes, most important first

1. **Rafts that stand still: give a resting Float its life back** (medium). Fails check 6 and is the one thing clearly worse than round 2. A raft Float in r11 changes 0 px for 8 s; the Float no longer reads as buoyant or sociable (row 12 fell to 1 of 3 words). *Where:* src/prototypes/ebblight/species/float.ts (raft and doze behaviour: a seeded pad re-plant with its ring, the 1 px bob and keel swing every 2-4 s per Float, never two of a raft on one tick); eco/population.ts raftPlace (r01's two rafts of four spread to an even row within 2 s of a cut). Check with sheet-float-raft over 300 ticks or more.
2. **Stud righting teleport** (small). Fails check 7: a fallen Stud jumps 22 px in one tick when it rights itself (stud-fall.json, tick 5636). *Where:* src/prototypes/ebblight/species/stud.ts lines 713-718: creep or hop to the nearest anchor instead of setting x and y, or choose the landing spot at the throw so it lands on a passable tile. Extend sheet-stud-fall past the righting (it ends 20 ticks short).
3. **Capture the sat Stud's breath officially** (small). R16's life sign is built but is in no official sheet, so check 6 cannot count it. R16 allows 3-8 s between cracks while check 6 asks for 5 s; 8 of 10 first cracks came after 5 s. *Where:* tools/ecosystem-world/scenarios.json: add sheet-stud-sit (r11 low slack, 10 s, sampled so a 4-6 tick crack is caught) and a stud-sit principles sheet with the wave-order and two-Stud traces rows 3 and 4 still lack. species/stud.ts: first crack within 5 s if the lead keeps check 6's figure.
4. **Sheets that hide their animal: sink and fall** (small). Fails check 1. The sinking Float is cut by the crop in 17 of 24 cells; the fallen Stud is invisible in 20 of 40 cells, so its bounce and rest are unread. *Where:* scenarios.json: sheet-float-sink (centre the crop on the Float's end position, away from the pipe); sheet-stud-fall (stage over a lit dry floor, or give a Stud lying under the line a readable edge in species/stud.ts). Also sheet-lintel-duck's crop (Lintel cut in cells 1-15).
5. **Float: outriggers on unlit walls, pads not mirrored, the sink's rise** (medium). Round 2's fix 4 is only partly done. On the west pool's wall the outriggers still do not read in greyscale; float-dart's twin log has the pads as mirror images on 8 ticks with 0 px difference standing; the sink has no 1 px rise (1 of 3 keys) and its outriggers fold 2 ticks early. *Where:* src/prototypes/ebblight/species/float.ts: draw (a rim on the outriggers where the backdrop is under L* 24, as on the dome), rest pad offsets, sink envelope (ant 4 ticks up).
6. **Lintel: knees at the pin and lift, and the tell's two misses** (small). Row 11 stays at 1: knees are mirror images for 18 ticks in the tell-strike and 129 ticks in the lift (0.5 px apart), and match for 7 ticks in the duck. The pits change 3 ticks early and the first knee stops 2 ticks early (5 of 7 keys). *Where:* src/prototypes/ebblight/species/lintel.ts: keep the 1.25 px knee offset through the pin and lift holds, as the step already does; tell start and knee stop ticks.
7. **Player: timing misses and the pry's staging** (medium). Rows 1, 4, 9 and 11 stay at 1. Idle snout turn not measured (was 2 of 2); bite release t33 (t30); burst back at t24 (t27) with 1 px of stretch against 2; turn's tail on t8 (t12); area leaves 15 % in the pry (54 px against 65) and the burst (16.4 %). In the pry the Stud is drawn inside the head's outline. *Where:* src/prototypes/ebblight/player/rig.ts (eatPose, burst hold and settle, tailKeys, squash area in the pry); player.ts or stud.ts for where a pried Stud stands against the snout (1 px of daylight, or the Stud drawn in front with its rim).
8. **Tooling: keys that fail on a range, and rows with no sheet** (small). Three official FAILs are the tool's, not the animal's: the dart's hold (70 against a designed range of 30-90), the startle's 'body after the gut, t1 or later' (measured t6), the duck's rise (t9 inside t0-12). Still missing: float-pad-step, stud-clamp-wave, the buffered crouch, the glow. *Where:* tools/ecosystem-world/capture.mjs (range keys), scenarios.json (the missing principles sheets).

### What works and must not be broken

- Lintel walk, tell, strike, pin, eat and lift: step 7 of 7 keys, lift 4 of 4; the hem now stops dead (150, then 1 px back, no creep) and the comb tilts with the beam with no wedge. Still the best motion in the build; my three words matched all three of MOTION's.
- Player rig over untouched physics: run 7 of 7, stop 6 of 6, jump 6 of 6, climb, swim, curl and pry all on their ticks; take-off on the press tick, apex t13, landing t27.
- Player cleanliness: 0 px under the floor in 400 ticks, no gill ringing in 660 idle ticks, the eye lost only in a scheduled blink, twin runs at 4 ticks or fewer in run and jump.
- Player life at rest: breath every 90 ticks, gill flicks, 3-4 tick blinks, tail curl after 5 s, none starting on the same tick.
- New feeding poses: bite (1 px back t0, 2 px reach on t6) and pry (tugs on t8, t32, t56 exactly).
- Stud on the gate: boss and slot read in every cell of the graze and clamp sheets; bite with a crumb; WIDE, NARROW, SHUT, slit on t0, t3, t4, t5; shell 21 px on every tick of hop, graze and clamp.
- Stud fall on a real arc (12 px sideways over 78 px), with the neighbour let go later so two never fall in step.
- Float startle: gut dark first, three darts 15 ticks apart, reads clearly against the far hall. Float dart in r01: back and down, peak on t6, overshoot t9, keel lag.
- The principles tooling: per-part area, drawn pad tracking, mirror images in the twin log, no appeal word printed. It found the Stud teleport.

### Worse than round 2

- Float life at rest. Round 2: a dart about every second. Now sheet-float-raft has 0 body pixels changed in 96 ticks and in my 600-tick capture raft Float #6 is still for 480 ticks. Cause: rafts placed at a cut hold their places.
- Float table: 5 rows at 2 against 8 in round 2. Partly real (still rafts, the sink's missing rise, appeal 1 of 3 words), partly stricter tools (area 15.9 % with outriggers counted, pad mirror ticks now logged).
- Player idle: the snout turn is 'not seen' in the official table (round 2: 2 of 2). Pixels at the snout do change at the right time in my capture, so this may be the tracked head point rather than the rig.
- A new one-tick teleport: a righted Stud snaps 22 px to its nav anchor (the fall is new this round).
- Lintel tell: 5 of 7 keys against 5 of 5 in round 2 (two keys were added; the pits now lead by 3 ticks).

### Notes for the lead

SCORE 4. Three checks fail (1, 6, 7), each narrowly, so the cap is 4; six pass, including check 9 with no row at 0. All three failures are small and local: two capture crops, still rafts, one snap in stud.ts. Fix those and every check passes on what is built.

METHOD. I read the 33 contact sheets and the 25 principles timing tables and JSON, and made per-tick captures from a scratch build of the current source (final and dynamic views with creature data). Where a finding rests on my own capture rather than the official set I say so; under R16 only the official set counts, so check 6's Float failure is stated on the official sheet and the README first. Scratch files: /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic3/motion/pt/ (pmove, pidle, r11rest, r11free) and /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic3/motion/view/. Nothing in the repository was changed. Not re-measured this round: Float pads at the kerb and the Lintel on r31's stair (round 2 found 0 px in solids; the sheets show no change).

ROUND 2'S EIGHT FIXES
1. Stud readable, a real fall, sheets that show it: done, except that the fall sheet loses the Stud after landing and the righting teleports.
2. Player feeding and burst poses: done (bite, pry, burst built with sheets); burst stretch is 1 px against 2 and two keys miss. The buffered crouch and glow still have no capture.
3. Player's three glitches: done, all three.
4. Float outline, sink, pads, knock wave: partly. Sink is on lit water but cropped and keeps 1 of 3 keys; outriggers still unread on unlit walls; pads still mirror on 8 ticks; wave spacing now 20 ticks (18) but the dip lasts 12 (6).
5. Lintel stops and timing: mostly done. Hem stops dead; duck lowest on t42; step 7 of 7. Knees still mirror at the pin and lift; one knee stops 2 ticks early.
6. Capture set: mostly done. Startle, come-down, idle crop, graze and clamp now show their action; sink and fall do not fully; pad-step and clamp-wave sheets are still missing.
7. Sat Stud life sign: built, not captured officially.
8. Sneak footfalls, eased curl, Built columns: done (stride 16 on its key; curl in six 1 px steps; columns filled).

THREE WORDS, written before opening MOTION section 3: player nimble, supple, wary (quick and soft match; 2 of 3). Float skittish, lamp-like, delicate (1 of 3). Stud wary, slow, armoured (2 of 3). Lintel heavy, patient, sudden (3 of 3).

CHECK 9 TABLES (0 absent or opposite, 1 present with a number missed, 2 every number met)

PLAYER: 5 rows at 2
1 Squash and stretch: 1. Jump box tallest t1, lowest on L0 (t28); area 58-66. Burst length 20 to 21 px (designed +2), back by t24 (t27).
2 Anticipation: 1. 0 ticks of delay; head down on t0 of the run; bite head back t0; pry tugs t8, t32, t56. Buffered crouch: no capture.
3 Staging: 2. Key poses differ from rest by 17-39 px; alive details start on different ticks (flick 248, blink 253).
4 Pose to pose: 1. Run 7/7, stop 6/6, jump 6/6, climb 2/2, swim 2/2, curl 3/3, pry 3/3, sneak 1/1; turn 4/5, idle 1/2, bite 2/3, burst 1/2.
5 Follow-through: 2. Stops on t5, t8, t13, t20; tail starts t3.
6 Slow in and out: 1. Curl now six 1 px steps at gaps 4, 3, 2, 3, 4 ticks; the end steps run at 50 % of the peak rate (rule: under 40 %).
7 Arcs: 2. Feet lift in the run; tail tip lowest t4 of the jump; stroke arc on t4.
8 Secondary: 1. Breath and flicks at rest. The bite's gill flick and the burst's gills are not keys in any official table.
9 Timing: 1. Physics keys all pass. Bite release t33 (t30), burst t24 (t27), turn's tail t8 (t12).
10 Exaggeration: 2. Bite reach 2 px, pry pull 2 px, landing squash on L0.
11 Solid drawing: 1. Twin runs 4 or fewer; 0 px under the floor. Area: pry 54-71 px against 65 (-17 %), burst change 16.4 %, turn 15.2 %.
12 Appeal: 2.

FLOAT: 5 rows at 2
1: 1. Stretch and squash stamps present; drawn area 37-44 px, change 15.9 % (limit 15).
2: 1. Dart: 1 px back on t0. Sink: the 1 px rise is not seen.
3: 1. Gut first on the startle; wave 20 ticks to the neighbour. In the startle, Floats #6 and #4 start a move on one tick once and match for 7 ticks.
4: 1. Dart 7/9 (the hold key fails on a range it is inside), sink 1/3, wave 2/3, startle 1/2.
5: 2. Keel starts t4, rests t34; trailing pad t7.
6: 2. Peak spacing t6, settled t16.
7: 2. The drawn pad lifts 2 px (on t6, designed t9: the miss is scored in row 9).
8: 2. Rings at plants; hull dips on its dark tick.
9: 1. Dart 16 (17), darts 15 apart, wave 20 (18). Dip held 12 (6); pad lift 3 ticks early; outriggers fold 2 early.
10: 2. 1 px dip, overshoot, whole stamps.
11: 1. Pads mirror images on 8 ticks, 0 px difference standing; r01's rafts spread to an even row.
12: 1. One word of three.

STUD: 7 rows at 2
1: 2. Shell 21 px on every tick of hop, graze and clamp; slot box constant. Hop slot: does not apply (R15).
2: 2. WIDE t0-2 before NARROW t3, SHUT t4. Hop: does not apply.
3: 1. Changes in the slot row. Clamp on the gate: last change t12 (t7). Wave order: no sheet.
4: 1. Hop 2/2, graze 2/2, fall 2/2, clamp 5/5 (r31), 4/5 (gate). Two Studs' traces: no sheet.
5: 1. Rim jolt on t2. A second part stopping on another tick: not shown.
6: 1. Hop 1 px in one tick. Bite reopens t4 (t3); the spring trace is not charted.
7: 2. Thrown from t0, 12 px sideways over 78 px, lands t36 (t37).
8: 2. Crumb on the bite's first tick; rim jolt with each hop.
9: 1. Hop period 21, 21, 21; creep 2.86 px/s. Gate clamp settle t12.
10: 2. Flare, slit, whole stamps.
11: 2. Neighbours #11 and #14: 0 same-tick starts; the shaken neighbour falls later.
12: 2.

LINTEL: 7 rows at 2
1: 1. Sink 22 px (77 to 99); 1 px settle. Comb area 968-1005 px in the step and 968-997 in the strike, not constant to the pixel.
2: 2. Beam back on t0 of the step; tell 28; lift dip t11; duck rises first.
3: 2. Pits first; gate rise t7; pads fixed through the tell.
4: 1. Step 7/7, lift 4/4, tell-strike 5/7, duck 1/2.
5: 1. Pad lands 6 ticks after the beam; comb 1 px past and back. Stops: beam t33, knees t35 and t38 (designed t37, t39).
6: 2. Carry eased (passing t23); hem eases in and stops in one tick; duck lowest t42.
7: 2. Pad on an arc; comb straight on its guides.
8: 2. Rings, drips after the lift, hem shadow.
9: 1. Step 59 (60). Pits 3 ticks early; knee 2 early; duck rise t9 (t6).
10: 2. Tell 28, rise 2 px, 1 px jolts.
11: 1. Step: knees 1.25 px apart, 0 mirror ticks. Tell-strike: 0.5 px, mirror run 18. Lift: mirror run 129. Duck: matching run 7.
12: 2.

FOR THE LEAD TO RULE
1. Sat Stud timing: R16 allows 3-8 s between cracks, check 6 asks for a sign within 5 s. Which figure holds?
2. A Stud lying under the line is flat dark and invisible. Should it get a readable edge, or should a thrown Stud never land in water?
3. The pried Stud overlaps the player's head by 3-4 px. R16 bars captures that stage the player inside another animal; the pry does it by design.
4. Float appeal: 'buoyant' and 'sociable' cannot be read from the sheets while rafts stand still. Treat as part of fix 1 or change the words.
5. The Float's area is measured with outriggers (15.9 %); MOTION's rule is written for the dome (26-28 px). Which does row 1 score?

## Ecosystem behaviour: 4 / 10

### Checks

- **Pass: 3.1 Runs without the player** soak.txt (seed 1, god mode, curled in D1 from tick 61, nothing through skipTo): over 20 tides 20 Floats eaten (r11 6, r21 5, r31 9), 17 Studs starved (r01 5, r32 5, r12 2, r21 2, r22 2, r31 1), 20 Stud buds, 28 Float births, 976 migrations (444 Float row crossings, 112 Lintel walks), 20 light-falls, 6 sprouts. Every tide line logs grazing in every room (e.g. tide 1: r11 3.746 b, r12 4.073 b) and node moves. My soaks of seeds 2, 4, 5, 9 (20 tides) and seed 6 (60 tides) show the same. events.log now sums grazing and catches for every room, but still covers only 4 tides (its header says so).
- **FAIL: 3.2 Food chain visible** Catches and light-falls pass: 17-22 Floats eaten per 20 tides on 5 seeds, all by Lintels; deaths leave light-falls ('light-fall r01 at 246,224 8 px' one tick before 'death stud in r01 by starvation'). Grazing fails R16's bar ('each tidal room has a site under 0.6 at some point of each tide'): r11 has a site under 0.6 in 13 of 19 tides on seed 1, 13/19 seed 2, 7/19 seed 4, 12/19 seed 5, 7/19 seed 9; r01 in 11 of 19 on seed 1 (tides 12-18 and 20 never under 0.6, lowest 0.61-0.68). r11's lowest site per tide is 0.53-0.70. Lowest room biomass on any seed 65.7 % (r22), r11 never under 80 %. The README's known fault 8 confirms no grazed disc reads in any still (no tidal site under 0.6 in cycle 1 in r11 or r02). Studs grazing at low slack: 0 of 10 in timelapse-r11 at t 0 and t 23, 2 of 10 in r02, 1 of 9 in overlay-senses-r31 against R16's 'about a third'.
- **Pass: 3.3 Stable** soak PASS on seeds 1, 2, 3 (README) and my 2, 4, 5, 9 (20 tides) and 6 (60 tides): Float releases 0 everywhere; Lintel releases 0 or 1 (the 'replacement after two tides' on seeds 2, 4, 9), far under R13's 8. Floats 37-52 (37-57 over 60 tides, clamp 20-60), Studs 98-110, Lintels 2-3. Lowest room biomass 65.7 % (r22, seed 6). Same hashes on the repeat. Passes on the letter, but a Lintel starves unwatched in r30 on 3 of 5 seeds (2 at 87 min, 4 at 73 min, 9 at 59 min), which R13 calls 'a fault to find, not a number to restock'.
- **FAIL: 3.4 The tide moves everyone** timelapse-r11.json (the official time-lapse, from the seed, no spawn): Lintel #1 stalks to 240,122 at t 23, then stands at 246,122 from t 45 to t 248 in roost/retreat/down and never leaves r11; at high slack it is drawn submerged in the flooded east arch (timelapse-r11@2x frames 6-9). My probe k4.mjs (r11 held, seed 1) shows it at 246,122 for three whole tides; seed 2 holds it at 176,115 through c3 and c4 floods. moments.txt's r11 procession is only part a ('walked 6 px'): the same 240 -> 246 shuffle. Studs: unwatched they reach perches (soak: 565 of 573 climb; my p2.mjs: r11 Studs on perch rows 8 and 4 at every high slack). Watched, knock-r11 counts 8 of 10 above crust row 10 at line-in and knock-r31 7 of 9, both under round 1's 9 of 11 (82 %), and the count is 'row < crust': by R16's perch (two tiles above the crust, anchors at y 43 and 23) only 1 of 10 (r11) and 4 of 9 (r31) are there; 7 of 10 r11 Studs sit at y 49 at high slack with the line through their shells (timelapse-r11@2x frame 7, x 54-220). Floats pass: hush at the knock, ride the line y 140 -> 80 -> 49 -> 59 -> 133 -> 140.
- **Pass: 3.5 Senses are honest** overlay-senses-r11/r31 now read the Lintel's own memory of the player (round 2's fix 6). Hungry Lintel, Floats away: lit moving player 1.50 (struck at 126 ticks in r11, 144 in r31); dark still under water 0.00 (r11) and 0.22 (r31, consistent with CREATURES 0.1's x 0.5 across the surface), no strike. Dark still on the lit line 0.69 / 0.83 is the silhouette term (light_at the target), as the formula says. Floats and Studs show 0 sightings of an absent player; Float tell-reading is gated on the Lintel's second flash (float.ts 650-657, lintel.ts tellOver 645). Turnkey case cannot be judged (no Turnkey), as in round 2.
- **FAIL: 3.6 Off-screen is believable** enter-r11 entering is clean (15 counted, 15 bodies, 0 after the cut), but the return reads 3 Floats counted and 4 Float bodies. My n1.mjs (seed 1, a fresh sim cut to each of r01, r11, r21, r31, r02, r12, r22, r32 every 45 s over two tides): 13 of 96 cuts leave Floats counted unseen in the room on screen, against R16 ('nothing is counted unseen in the room on screen'): r32 at flood t 90 0 bodies and 8 counted, r32 at high/ebb 0 and 4, r02 at low 0 and 5, r12 at low 4 and 4, r01 8 and 2. k1.mjs: unwatched r11 never over capacity (round 2: 83 of 162 samples) but r01 29, r02 13 (5 Floats in a room whose capacity at step 0 is 0), r12 13. Watched and unwatched disagree on Lintels and Floats: with r31 held, Lintels #1 and #2 stay as real bodies at r30 174,150 and 161,127 for four tides (m1.mjs) and starve (#2 at tick 99995, #1 at 101956, #3 at 182106); with r11 held its Lintel starves at tick 111112 and is never replaced, while unwatched seed 1 loses none in 20 tides. Watched r11 Floats starve 2-3 per 6 tides (k3.mjs, seeds 1-3); unwatched, 0 to 2 starve in 20-60 tides.
- **Pass: 3.7 Witnessable moments (at least three unprompted)** moments.txt, three tides each in r11 and r31 from the seed: moment 3 whole in r31 (Lintel #2 walks 5 px 49 ticks after the knock, leaves r31 for r30 at tick 6988; moments-r31-m3a-t6129); moment 9 whole in both rooms (3 Floats doze at high slack, seedling at tick 12060); moment 1 (2 Floats under bead-string tips for 5 s, moments-r11-m1-t4501@4x shows them at about 129,137 and 155,137). Partial: moment 2 (catch at 230,140 but '0 of the raft darting', so R15's dart on the second flash was not seen), moment 10 (one Float stranded in r11 at the ebb, not a raft in a bottom-row pool), moment 7 part a only. Three whole moments against a bar of three.

### Fixes, most important first

1. **Unstick the watched Lintel: it must leave at the knock and be home by low slack whatever it was doing** (medium). In the official timelapse-r11 the r11 Lintel stands at 246,122 from the knock to the next low slack and is drawn under water at high tide. Held on r11 it stays three tides, then starves at tick 111112 and r11 has no hunter for the rest of the run. Held on r31, two Lintels stand still near the r31/r30 link for four tides and three starve in 12 tides. The integrator's 'passing Lintel' fix does not hold. This is the procession, the predator and R13's tide in the room the player actually watches. *Where:* species/lintel.ts sense() goals 455-525 (ROOST picked from a stalk position: roostNode/hopToward return the current node and it never advances; the 'blocked' give-up and RETREAT fallback), enter()/leave() 1604-1660; eco/population.ts lintelPassing and the rule that keeps a body real outside the view; reproduce with k4.mjs/m1.mjs (r11 seeds 1 and 2, r31 seed 1). Add a capture check: the Lintel leaves the room before the line enters the tidal row, not 'moved 2 px'.
2. **Lintels must not starve at the roost unwatched** (medium). A Lintel starves in r30 on seeds 2, 4 and 9 (59-87 min) and the director replaces it. R13 says a Lintel that dies in 20 tides is a fault to find. Lintels still have no births, so the hunters are a fixed stock that the director tops up. *Where:* species/lintel.ts abstractStep 1663-1730 (hunger at the roost, abstract catch rate in r21 against its Floats); eco/director.ts 'replacement after two tides'; soak per-Lintel hunger at each low slack
3. **Make the cut obey capacity everywhere: no Floats counted unseen in the room on screen** (medium). 13 of 96 test cuts leave Floats counted unseen in the room on screen: r32 with 0 bodies and 8 counted at flood, r02 with 0 and 5 at low, r12 with 4 and 4. R16 forbids it, and the enter-r11 return shows 4 bodies against 3 counted. Unwatched r02 holds 5 Floats where its capacity is 0 at low tide. *Where:* species/float.ts abstractCount (apply nav.floatCap at every step, including step 0 and a fully drowned room with no line, carrying the surplus through water links); eco/population.ts realise ('what finds no place stays counted', about line 322) and stepRoom 127; opening stock placement (r01 10/8, r02 5/0, r12 8/4 in the first tide)
4. **Watched Studs climb to real perches, and the knock check measures R16's perch** (medium). Unwatched Studs reach perch rows 8 and 4. Watched Studs stop at y 49, one tile above the crust, so at high slack 7 of 10 r11 Studs sit with the line through their shells. By R16's two-tile perch, only 1 of 10 (r11) and 4 of 9 (r31) are there when the line enters, against round 1's 9 of 11. The capture counts 'row < crust', so it reports 8 of 10. *Where:* species/stud.ts climbGoal/isPerch (the real body's goal anchor: perch anchors are y 43 and 23 in r11, but bodies settle at y 49); tools/ecosystem-world/capture.mjs 1884 (above = row <= crust - 2) and soak.mjs's matching column
5. **Make grazing show in every tidal room every tide, and a third of Studs grazing at low slack** (medium). R16: each tidal room has a site under 0.6 in each tide. r11 manages it in only 7-13 of 19 tides across 5 seeds and r01 in 11 of 19 on seed 1. No still shows a grazed disc. Studs grazing at low slack are 0-2 of 10 against R16's third. Growth is still not what limits the grazers: Studs sit at 98-110 under room caps. *Where:* species/stud.ts graze scoring at low slack and the hold on 'sit'; BITE/HUNGER constants; eco/growth.ts regrowth in r11 and r01; check with soak's 'tides with a site under 0.6' line
6. **Find why watched Floats starve in r11** (medium). With r11 held, 2-3 Floats starve per 6 tides on seeds 1-3 (k3.mjs: #3 and #5 at tick 56424 on seed 1). Unwatched, 0-2 starve in 20-60 tides. Watched and abstract Floats must share one economy (R13). *Where:* species/float.ts real graze/nibble against abstractCount's food rule; strings in r11's west basin; the rafts that 'stand still for 300 ticks' (README known fault 6)
7. **Bring the watched strike rate to about one a low slack** (medium). R15/R16: a watched Lintel strikes about once a low slack and catches about half the time. Watched over 6 tides: r11 gets 5, 3 and 5 strikes (several on the ebb), r31 gets 0, 3 and 4, r21 gets 2, with about 1-2 catches. Moment 2's dart of the raft was never seen. *Where:* species/lintel.ts HUNGRY threshold and wadeNode toward the lair pool; float.ts tell reaction 650-657; measure with k3.mjs on 3 seeds
8. **Make the captures catch these faults** (small). knock-r11 reported the Lintel 'moved at 83 ticks' for a 6 px shuffle, and moment 3 counted the same shuffle. events.log still covers 4 tides. No capture holds a room for several tides, so the starving watched Lintels went unseen. *Where:* tools/ecosystem-world/capture.mjs knock (Lintel out of the room before the line enters), moments (procession needs part b per room), a held-room soak option in soak.mjs (--view r11 / r31: Lintel deaths, strikes, Float starvations); events.log over 20 tides

### What works and must not be broken

- Unwatched Studs climb at the knock: 565 of 573 (99 %) above the crust when the line enters on seed 1, 562-582 on seeds 2, 4, 5 and 9, 1681 of 1687 over 60 tides; they stand on real perch nodes (rows 8 and 4) at every high slack. Round 2 had 0 of 9-12 in r21.
- Float economy is a population: 0 releases on 6 seeds, births 26-30 against deaths 17-22 per 20 tides (79/66 over 60), 441-452 row crossings, almost no starvation unwatched. Do not reintroduce restocking.
- Third lair filled: a Lintel is placed at r21 node 179 at the first low slack on every seed; three Lintels roost in r30 at every high slack from tide 2 on; catches split across r11, r21 and r31 (6/5/8 on seed 1).
- Unwatched r11 never goes over Float capacity (0 of 162 samples, round 2: 83), and entering r11 shows 15 bodies for 15 counted with nothing appearing after the cut. The return puts Floats back in rafts with 0 px displacement.
- The r32 node thrash and starvation are gone: r32 moves 14-39 a tide (was 1257-1397) and starvations are spread over rooms.
- The honesty capture now reads the Lintel's own memory of the player: lit and moving 1.50 with a strike, dark and still under water 0.00/0.22 with none. Hearing and sight stay honest.
- Logs tell the truth: per-room catches, per-tide sites under 0.6, lowest site, Studs below the crust at knock/flood/line/high, deaths by cause and room, and moves by link and reason.
- Deterministic and clean: same hashes on the repeat on every seed, no NaN, every room above 65 % biomass.

### Worse than round 2

- The watched r11 Lintel no longer leaves at the knock. Round 2: it walked 82 ticks after the knock and roosted in r30 at 19 of 19 high slacks. Now timelapse-r11 shows it at 246,122 from t 45 to t 248, under water at high tide; held three tides (k4.mjs seed 1) it never moves. Moment 3 in r11 is only the 6 px part a.
- Lintels die. Round 2: 0 Lintel deaths in 60 tides with 0 releases. Now unwatched seeds 2, 4 and 9 each lose one at the r30 roost (one release each). Holding r11 kills its Lintel at tick 111112 with no replacement. Holding r31 kills three in 12 tides (two replaced).

### Notes for the lead

On round 1's question, is it still an ecosystem? Partly. Floats are a real population that breeds, rides the tide and is eaten, with no director releases. Lintels are still a fixed stock: no births, and they die only by starvation, now 1 in 20 tides on 3 of 5 seeds, while the director's 'replacement after two tides' tops them up. Studs and growth are a base that barely moves. Studs stay at 98-110 under room caps, die only by starvation (6-17 in 20 tides), cross rows 1-3 times, and no capture shows a grazed colony. The loop works unwatched, but the room the player watches now breaks it: its Lintel freezes and starves.

For the lead to rule on:
(a) The knock measure. capture.mjs and the soak count a Stud as 'above the crust' at row < crust, while R16 defines a perch as two tiles or more above it. Which counts for 3.4? By R16's definition, watched r11 is 1 of 10.
(b) Is the director's 'replacement after two tides' for a starved Lintel a release R13 allows (it counts toward the 8), or should a starving hunter be treated as a fault, never restocked?
(c) Floats drift upward: 40 at the opening, 48 after 20 tides, 57 at the top over 60 tides (clamp 60). Does R13's 'births make up for deaths' mean roughly equal? Seed 6 is 79 births to 66 deaths.
(d) The task says the README ends with a lead's addendum, but updates/round-3/README.md (223 lines) has none. I judged without it.
(e) Studs have no predator until the Turnkey, so 'a hunter's catch removes a grazer' rests on Floats alone. Fine for now?

Evidence is in /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic3/ecosystem/:
- soak2.txt, soak4.txt, soak5.txt, soak9.txt and soak6-60.txt.
- Probes: k4.mjs (Lintel route with a room held; run as 'k4.mjs 5 1' for r11 seed 1, '7 1' for r31), m1.mjs (held room over 12 tides: Lintel hunger and deaths), k3.mjs (watched strikes and catches), n1.mjs (Floats counted unseen after a cut), k1.mjs (unwatched capacity), p1.mjs (perch anchors), p2.mjs (unwatched Stud rows at high slack), tl11-high-crop.png (Studs on the high line).
- Run each with node --import /home/user/Prototype-Playground/tools/ecosystem-world/lib/ts-loader.mjs FILE.

## World design: 7 / 10

### Checks

- **Pass: 1. Valid: the validator reports no errors for every room that has a grid** I re-ran validate-rooms.mjs: 'OK: no errors', exit 0. With --strict it also exits 0, so there are still no E4 stand-in warnings. The world line reads 12 rooms, 16 room links, 1 component, cycle rank 5, 1 door, 3 dens, 3 secrets. The only note is the expected one: clack22 is a door inside a room. My output matches captures/round-3/validate.txt byte for byte.
- **Pass: 2. Connected as designed: links, loops, the one-sided flap, dens and secrets where WORLD.md section 1 puts them; every exit lines up** walk.txt: 94 of 94 legs arrive. Every link was crossed both ways at low and high tide. r21->r22 is shut by design. All 3 dens and all 3 secrets pass, the flap is pushed open from below, and 6 of 6 exit-to-exit routes pass on the released clock. My own real-input legs (outA, outF, outR in my scratch folder):
- The flap. From r21 at (38,30), holding Down only sinks to (39.4,35.4) and the flap stays shut. From r22 at (39,26) with no god mode, holding Up climbs into r21 by t 13.3 and stands at (43.9,27.4). The opened well drains and the plate stands up in r21 (flap-cmp.png).
- The rungs. r32 (43,32) to r30 (43.5,12.5) on the x 43 rungs at low tide.
- At low tide, r12 W to r22 to r32 by hopping right.
- At high tide, r22 E to r12 by swimming left.
- Edges. Map seam crops show the r00|r10 culvert floor at y 115 on both sides and the r20|r30 deck at rows 17-18 on both sides. The shafts at r00|r01 (x 40-42) and r01|r02 (x 4-6) keep their rungs across the seam.
Room files match WORLD 1.5. D2's chamber is now x 15-28 (70 px) with its bore at (13-14, 8-9). The S1 throat is x 8-9. The chest is at x 46-53.
- **Pass: 3. Continuous: architecture that crosses an edge arrives in the next room at the same place and size** Checked on 3x and 4x seam crops of map-low and map-high (vseams-*.png, hs-*.png, arch-low.png).
- The east arch is still one span. In map-low its rings run from map x ~555 to ~690 across the r11|r21 seam at x 640 with no break or pier.
- The pump rod's dashed pair crosses r20|r21 and r21|r22 at x 30-31.
- The rising main crosses r12|r11 as one dashed line at px 10-20. The volute's second line (round 2: px 21-34) is gone: r12.room's main is now rows 0-3 and the discharge tapers into it.
- The stairwell landings and the x 43 rungs continue through r30|r31|r32.
- The spillway light still steps down the stairwell: mean L* over x 164-215, y 30-150 is 37.6 in r30, 23.4 in r31 and 17.6 in r32. It lands on r32's line: L* 22.4 under the column against 12.3 elsewhere.
- Water lines meet. Middle row: one line at y 10 at high tide and at y 28 across r11, r21 and r31 at low tide (r01 has its own sill pool, by design). Bottom row: above the frame at high tide.
Residual: the drop and the stair change from pink ash brick to grey stone exactly at the r20|r21 and r30|r31 seams. This is the per-room light kind R13 allows.
- **Pass: 4. The tide changes the map: each tide-gated route in WORLD.md 2.3 opens and closes at the stated times, readable from the room** All on the released clock.
- The clack. From inside the chest at t 33, Right is blocked at x 51.5 by t 38.7. r22-t30 shows the open 8x10 px doorway with its plate swung out; r22-t40 shows it shut (clack.png).
- The spill. From r32 (38,14) at t 190, holding Up or climbing the x 43 rungs, the player is carried to the bed (33.4) within 3 s. At t 216 it swims up into r31. Idling in r31 at (34,22) at t 195, it is carried into r32 within 1 s. That matches 2.3's 180-214.
- The crosshead. It lifts the rider from 25.3 to 13.2 and now carries it down again on the downstroke (25.3-25.6 at the bottom, then up again, every beat t 100-105). WORLD 2.3 and r21 now describe it as built and carrying both ways.
- S1. WORLD 2.3 and 1.5 now give 'about 87-230' as the engine's window (R16). I measured entry from about t 86.5: a start at t 84 is in the bell (9,9) at t 87. The last start that gets in is t 226. Starts at t 228, 230 and 236 stop at 11.5-11.9.
Readable in a still:
- r31-t195 shows a lit cascade down every landing: 3,614 px differ from r31-high in x 140-220, y 100-180. It also shows a V draw-down at the crest (552 px).
- r32-t195 shows the cascade down the full column and a churn on the bed.
- r20-flywheel-turn and r20-mid show the spokes turned (931 px differ from r20-low).
- r21-crosshead-prebeat shows the deck raised.
Faults that do not fail the check:
- The window closes about 2 s before the document's 230.
- The flap's open state has no still in the official set. My own capture shows it reads: the well drains and the plate stands up.
- The crest draw-down is small at 1x.
- **Pass: 5. Each room has a job: role, one dominant light and machine evident in the still without notes** Every room's three stills show its job and its own machine (montages mont-*.png).
- r00: den, a lit amber chamber.
- r10: vista, a louvred tank 180 px wide under ash louvres, with a lit far arch.
- r20: hub, the flywheel in an ash hall.
- r30: den D3 and the roost. The mesh drum is there and the Lintel roosts at high tide. Its dominant light is now ruled the ash shaft (R16) and WORLD r30 says so: column L* 37.6 against the drum's 19.4.
- r01: feeding ground, three penstock leaves.
- r11: hub, the gate with the Lintel framed in the east arch.
- r21: gauntlet and den D2. The crosshead's girders are there and the line is the brightest band.
- r31: gauntlet, the weir gate on a trestle beside the stairwell column.
- r02: feeding ground, the large disc.
- r12: feeding ground, the larger volute (about 92 px) with crown strings.
- r22: sump with S3, the pump casing between valve-box columns.
- r32: vista with S1, the bar screen with outfall haze.
All seven former stand-ins are painted: header-tank, drum-screen, penstock-gates, weir-gate, pump-heart, bar-screen and crosshead. No two rooms share a plate.
- **Pass: 6. Scale and composition: outside dens one machine 90 px or more across, far halls, tall air; no corridor of platforms** Machine sizes:
- r10 tank 180 px
- r20 flywheel 135
- r01 gates about 205
- r11 gate 100
- r21 crosshead 90 x 180
- r31 weir gate 100
- r02 disc 115
- r12 volute about 105 box (21 tiles)
- r22 heart 160
- r32 screen 90
Far halls are in r01, r11 (the arch span), r21 (now three depths), r12, r02, r22, r32, r30's west bay and r10's arch. Tall air holds everywhere, and no room is a platform corridor.
Faults that do not fail the check:
- r31's east third (x 220-319, y 50-179) is still 94.1 % at L* 12 or below (83.7 % on one value, L* 2), identical in r31-low, -mid, -high and -t195. The only change is a dashed hidden-line culvert outline.
- r21's east hall now spreads over three values (16/23/4 at 32.5/32.3/13.8 % at low tide; the top two are 64.8 % against round 2's 83.5 % on two values).
- **Pass: 7. Playable: a scripted run crosses the rooms at low and high tide without a soft lock; never trapped by rising water** walk.txt: 94 of 94, including six exit-to-exit routes on the released clock. Among them: r11 W to E at low tide (795 ticks) and E to W at high tide (1005), r21 W to S through the flap, r22 W to E, r31 N to S on the ebb, and r02 E to W.
My legs without god mode:
- r32 to r30 by the rungs.
- r12 to r22 to r32 at low tide, and r22 to r12 at high tide.
- The flap from below.
- An r02 bed player at t 50, swimming up through the flood (from (30,26) at t 70 it reaches 12.2 by t 80).
- r02 channel x 20-23: climbed down the x 22 rungs, stepped left to (20.5,33.2) and climbed back out to 28.4.
- The S1 bell: a player in it at the ebb drops out of the throat into open water at t 229. It does not trap.
- A player shut in S3 is shut in by design.
One artefact to note: __eb.go('r02',20,33) places a body that cannot move in any direction, even at t 75 under water. It cannot be reached by real input (the walk-in and swim-down legs never reach that pose), so I do not count it as a soft lock. It is a debug-placement fault that could mislead the walk tool.

### Fixes, most important first

1. **Open or furnish r31's dead east third** (medium). It is the one large composition fault left, and it has not changed in three rounds. x 220-319, y 50-179 is 94.1 % at L* 12 or below (83.7 % on L* 2) at every tide. Round 3 added only a dashed hidden-line culvert, so a third of the gauntlet's frame still reads as void beside a stair column. *Where:* src/prototypes/ebblight/world/rooms/r31.room: the east tower x 44-63, rows 10-35. Open it as a bay or far hall under the existing lit bay (rows 2-9), or as a lit conduit section. WORLD.md r31 to match.
2. **Put the flap's open and shut states and the S1 boundaries in the official capture set** (small). R16 says the flap has a form a still shows, but no official still shows the flap open. Only my own capture shows it reads (the drained well and the raised plate). Round 2's fix 1 also asked for S1 legs at the window's edges, and the walk still has one S1 leg, at high tide. *Where:* tools/ecosystem-world/capture.mjs and scenarios.json: add r21-flap-open (after the walk's flap leg), and add released-clock S1 legs at t 84 and t 228-232.
3. **Make S1's stated close match the engine** (small). WORLD 2.3 and 1.5 say 'about 87-230'. Released-clock legs enter from t 84-86 but fail from a t 228 start (the last start that gets in is t 226). A document 2 s off is the drift R16 says fails the check next time. *Where:* docs/ecosystem-world/WORLD.md 1.5, 2.3 (S1 row) and r32; or r32.room's throat or pocket.
4. **Fix WORLD.md's self-contradiction on the passing Lintel** (small). r30's section says a Lintel bound beyond the room walks through it (built in round 3). r21's species paragraph says 'the engine still shows one at a time and makes the other wait at the link'. Under R16, a document that contradicts the engine fails its check. *Where:* docs/ecosystem-world/WORLD.md r21 'Species' (the line that cites r30 above); the integrator's sweep.
5. **Make the ebb spill's crest draw-down read at 1x** (small). The cascade on the landings reads clearly in r31-t195, but the draw-down at the weir crest (x 22-27) changes only 552 px and looks like a 1-2 px V under the line. The README lists it as small. It is the sign that tells a swimmer at the crest the pool is being pulled east. *Where:* src/prototypes/ebblight/world/movers.ts drawDrawDown (SPILL.DRAW_X0 22 to CREST_X 24); r31.
6. **Make debug go() refuse or settle a body placed where a real body cannot stand** (small). go('r02',20,33) leaves a player that cannot move left beyond 19.6, right, up, hop or swim, at any tide. A walk leg started there would report a false soft lock, or hide a real one. *Where:* src/prototypes/ebblight/debug/api.ts go() and player/player.ts placeBox.
7. **Give r10's and r21's far bays ref-6's second tier** (medium). The README (known fault 9) records it as not done. r21's east hall improved from two values to three, but it is still mostly flat slabs (64.8 % on two values) where the hub's neighbour should show depth. *Where:* r10.room and r21.room farhall props; bake/farhalls.ts.

### What works and must not be broken

- Tile geometry is exact and has held for two rounds. The validator passes strict with no warnings; there are 16 linked pairs in one component (cycle rank 5); 94 of 94 walk legs arrive, including six exit-to-exit routes on the released clock. The new D2 wall, the larger r12 volute and the r31 culvert moved no border tile.
- The four clock-driven routes really gate the map:
- The clack shuts on the player inside.
- The spill makes the stairwell one-way from t 180 to 214 and releases on time.
- The crosshead now carries its rider down as well as up, every beat.
- The flap opens only from below and then stays open as rungs.
- The spill now has a still form: a lit cascade over every landing in r31-t195 and r32-t195, plainly different from the high-tide still.
- The r20 flywheel turns per beat (r20-flywheel-turn and r20-mid), so the upper works show the tide.
- The east arch is one span across r11|r21 with one far hall. The rising main is now one pipe (the volute's discharge tapers into it). The spillway light steps r30 37.6, r31 23.4, r32 17.6 L* and lands on r32's line (22.4 against 12.3).
- Every room has its own painted machine of 90 px or more, and all seven former stand-ins are drawn. r12's larger volute with crown strings and r22's casing give those rooms their jobs at 1x.
- WORLD.md now matches the engine on S1 (within 2 s), the crosshead, the flywheel and r30's ash light.

### Worse than round 2

Nothing.

### Notes for the lead

Score 7: all seven checks pass. Round 2 failed one (check 4), and that failure is closed: the crosshead documents are updated and it carries the rider down, the spill reads in a still, and S1's window is corrected to the engine's. It is a 7 and not an 8 because the frame still has a plain dead area (r31's east third) and the timed routes are small at 1x.

Round 2's fixes:
1. **S1 window: mostly done.** WORLD says 87-230 per R16. The engine closes about t 228. The asked-for boundary legs were not added to walk.legs.
2. **Crosshead documents and downstroke carry: done.** WORLD 2.3 and r21 are updated, and my leg shows the rider carried down to 25.3-25.6 and up again each beat.
3. **Spill readable in a still: done.** The cascade is clear; the crest draw-down is small.
4. **r31's east third: partly done.** Only a hidden-line culvert was added; the area is 94.1 % at L* 12 or below and unchanged across tides.
5. **r30's light: done by ruling.** R16 made the ash shaft dominant and WORLD r30 is corrected.
6. **Flywheel per beat: done.**
7. **r21 east arcade depth: done in part.** It has three depths and haze=lit; the top two values cover 64.8 % (was 83.5 %).
8. **Volute discharge joined to the main: done.**

Nothing I measured got worse.

**For the lead to rule on:**
1. Is the flap's open state required in the official set? R16 names it, but check 4 covers only the 2.3 table and the flap is not clock-gated. I did not fail check 4 for its absence.
2. WORLD 2.3's times are for a 45 s slack, but the slack is drawn at 45 plus or minus 10 per cycle: cycle 1 of seed 1 starts its flood at about t 40.7 (r20-flywheel-turn: phase 1 at t 40.8). Should 2.3 say its times shift with the drawn slack, and should timed stills give the knock tick rather than a nominal t?
3. Two seconds of drift on S1's close against an 'about' in the document: I passed it. Rule whether 'about' covers it.
4. __eb.go can create bodies that real input cannot (r02 channel x 20-21, row 33). The walk tool should start legs from poses the engine reaches.

All my evidence is in scratch only; the repository is untouched. In /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic3/world/:
- Montages and crops: mont-*.png, vseams-*.png, hs-*.png, arch-low.png, clack.png, r31spill.png, r32spill.png, fly.png, flap-cmp.png.
- Legs and outputs: legs*.json, outS1.txt, outA.txt, outF.txt, outR.txt, outT.txt.
- Runner and probes: run.mjs (round 1's runner pointed at the build in /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/dist-critic3-world), probe.mjs, probe2.mjs.

## Performance: 4 / 10

### Checks

- **Pass: 5.1 Build: npm run build passes; main index-*.js holds only the meta record and lazy route entry; the Ebblight chunk loads only on its route; debug code is its own chunk** `npx tsc --noEmit` exits 0. `npx vite build --outDir .../dist-critic3-performance --emptyOutDir` is clean. Main index-9JwdsJ48.js is 10.30 kB (unchanged since round 1). Its only Ebblight content is the meta.ts record (title, description, icon) and `"./prototypes/ebblight/index.ts":()=>d(()=>import(`./ebblight-DAgywirD.js`))`. ebblight-DAgywirD.js is 564.59 kB (206.54 kB gzip). api-Ol3sX7Y_.js (46.69 kB) is reached only through a dynamic `import('./api-Ol3sX7Y_.js')` behind the debug flag; nothing imports it statically. lint-sim: 58 Node-marked files clean, owners respected in 81. Sizes against round 2: the game chunk is 513,514 -> 564,592 B (+9.95 %, just under the 10 % line) and the debug chunk 42,666 -> 46,692 B (+9.4 %).
- **FAIL: 5.2 Frame budget: bench CPU per frame inside ENGINE 3.3's desktop figure (0.55 ms) in all three states; no slow frame (over 3x the median or 2 ms, R16)** bench.txt sums of 1 s means: low 0.840, flood 0.950, ebb 0.830 ms against 0.55, so all three states are over. Medians are 0.8 / 0.9 / 0.8. Slow frames by R16's line: low 6 of 600 (worst 8.2 ms), flood 1 (3.6 ms), ebb 4 (14.0 ms). Draw means are 0.272 / 0.259 / 0.144 ms against ENGINE's 0.18 line; tick means are 0.332 / 0.447 / 0.424 ms. Per-species draw against R16's budgets: Lintel 116-125 us a call (budget 30), player 47-55 (10), Float 6.1-7.1 (5); only the Stud (0.5-1.2) is within. My same-session A/B (fixes, notes) puts round 3's build over 0.55 as well. Headless SwiftShader: these compare rounds and are not phone numbers.
- **FAIL: 5.3 No per-frame allocation (bench heap trace flat)** bench.txt heap growth: low 33,522 B, flood 35,239 B, ebb 9,336 B a frame; rebake 122,672 B. R16's target is 1 KB, and the low and flood states are over round 1's 22.7 KB line, which R16 says not to cross. My Node heap sampling (r11, seed 1, a Lintel striking, same session, round 3 tree against round 2's 37bb8a9 tree): flood 28.4-30.7 KB against 25.1 KB; low slack 35.6 KB against 32.5 KB. Top sites now: species/lintel.ts draw (:1266) 3.1 KB at flood and 7.1 KB at low; fx/strings.ts step (:188) 3.2 KB; species/float.ts sense (:289) 1.9 KB; water/tide.ts surfaceY (:1287) 1.3 KB; float animate 1.2 KB; float update 1.0 KB; player/rig.ts animate 1.0 KB; fx/particles.ts animate 0.4-2.1 KB; stud abstractCount and update 1.7 KB each at low; light/lightfield.ts at 0.8 KB; tide depth 0.7 KB (new); world/movers.ts step 0.6 KB.
- **Pass: 5.4 Steady light: flicker on static light is zero over 60 frames; with time frozen, two frames are identical** flicker-r00/r02/r11/r20-run1.json (frozen): changedStatic is 0 over all 59 frame pairs (56,490 / 53,400 / 49,500 / 51,720 static pixels). Live run2: r02 is the worst at 4 pixels of 50,697 (0.0079 %), then r11 0.0045 % and r20 0.0025 %, with r00 at 0, all under the 0.05 % limit. determinism.txt: the final PNGs are identical across two pages. Limit of the evidence, as before: four rooms, low tide only.
- **Pass: 5.5 Deterministic: the same seed and inputs give the same state hash in Node and the browser, through three or more rooms with animals** determinism.txt: seed 1, 8,850 ticks; page A = page B = Node on all 153 hashes. Rooms with animals in view: r10 {stud 8}, r11 {lintel 1, float 4, stud 9}, r21 {lintel 1, stud 10} and r01 {float 8, stud 9}, plus r00. VIEW_BAKE is true. 'The attached bake is the visible room's at every checkpoint: page yes, node yes.'
- **FAIL: 5.6 Room change: the cut uploads nothing and takes no longer than a normal frame (R16: 3x the median or 2 ms); background baking never stalls a frame for more than 4 ms** Uploads pass: 0 room bytes on the cut frame and the two after it in all 3 runs. Length fails: the cut frames are 5.70 / 3.50 / 2.80 ms against R16 lines of 2.4-3.0 ms (steady medians 0.8-1.0), so all three are over. In my same session the first cut was 7.6 and 8.7 ms (parts: settle 1.9 / 3.9, strings 0.9 / 1.0, tick 1.2 / 1.3), with later cuts at 2.2-3.3. Background also fails: the rebake state's worst background frame is 6.8 ms against R13's 4 (142 of 600 rAF frames over the slow line). R13's 2 ms cap per bake step is not met either. In Node, bakesteps.mjs over 3,492 steps gives a cold max of 14-23 ms (70-112 steps over 2 ms) and a warm max of 2.8-12 ms (5-13 over 2 ms); round 2's tree in the same session gives 14 ms cold and 1.9-5.8 ms warm.
- **FAIL: 5.7 No regression: nothing is worse than last round by more than 10 % without a stated reason** rounds.txt flags 23 figures. Most CPU flags are machine drift, now shown: in my same-session A/B (capture.mjs bench --ab, round 3's build A against round 2's build 1965ad4 B, order A B A), round 2's own build runs at medians 0.8 / 1.0 / 0.8 ms today against its recorded 0.6 / 0.7 / 0.4. The rAF medians are equal (low 0.9 and 0.8 against 0.8; flood 1.0 and 0.9 against 1.0; ebb 0.7 and 0.8 against 0.8). Real regressions remain, with no stated reason: (a) heap, +13 % recorded and +10 to +22 % in same-session Node sampling; (b) the tick, +27 to +45 us a frame in Node at low and flood (147 -> 173 and 132 -> 177 us; Lintel sense 29 -> 51 us a call, Stud update 0.5 -> 1.1 us, abstractCount +3-4 us), with more slow frames at low in the A/B (13 and 18 against 9); (c) the low-slack start tick, 3.2-3.4 -> 8.1-9.1 ms (Node, every cycle; see fixes); (d) the first cut, 3.4-4.3 -> 5.7-8.7 ms in the same session; (e) shader compile at boot, 1.32-1.41 -> 1.64 s in the same session (+16 to +24 %). The death skip's 5.3 -> 13.5 ms has a stated reason (the bench now stages the longest skip), and in the same session it is 13.8 / 14.9 ms on round 2's build against 12.8 / 14.0 on round 3's.

### Fixes, most important first

1. **Bring the Lintel and the player down to their R16 draw budgets, measured in play** (large). R16 blocks any new animal until the Lintel is at 30 us. The Lintel's draw did come down: in Node, in play, 190 -> 70-77 us a call, and the flood draw went 0.36 -> 0.25-0.28 ms in the same session. It is still 2.5-4x over: 107-137 us in the browser bench, 70-77 in Node in play, and 48 in P3's still scene, which is the figure ENGINE 3.3 quotes. The player has not moved in play (37.9 against 38.5 us in Node; 45-57 us in the bench) against a budget of 10. Together they are about 0.17 ms of the 0.18 ms draw line on their own. *Where:* species/lintel.ts draw (the six rimBox passes, each rescanning its box; the 14 capsules; the ~1,900 px blit; clipLegs); kit/raster.ts rimBox and clearTones; player/rig.ts sampleSpine and drawSpine (cache the sheet per pose, as ENGINE 3.3 already names). Judge it by the bench's per-species figure in play, not by a still scene.
2. **Stop the tick from re-routing at the low slack and on abstract Lintel steps** (medium). In Node, seed 1, view held on r11, the tick at t 0 of every low slack costs 8.1-9.1 ms (round 2's tree: 3.2-3.4). Its profile is director.tick -> release -> nav.route -> bfs/local (47 %). R16's waiting opening-stock hunter retries a release, and so a full nav route, at every low slack (eco/director.ts:447); on seed 1 it never succeeds. Separately, the Lintel's abstractStep route (species/lintel.ts:1663 -> nav.route -> bfs) makes 3.5-4.9 ms ticks at t 31-37 every cycle. These are the slow frames in the low state (worst 8.2 ms). At ENGINE's 4x for a phone they are 15-35 ms frames. *Where:* eco/director.ts release and the waiting[] retry (test for a lair with prey cheaply before routing, or cache the route per lair until nav.version changes); eco/nav.ts route/bfs/local (memoise per room pair and goal); species/lintel.ts abstractStep.
3. **Get the heap trace flat: target 1 KB, and back under 22.7 KB first** (large). 5.3 has failed three rounds running, and the figure is above R16's 'line not to cross': 33.5 / 35.2 KB a frame at low and flood in the bench, and 28-36 KB in same-session Node sampling against round 2's 25-32. On a phone every minor GC is a pause inside a 16.6 ms frame. *Where:* Node heap sampling, round 3, B a frame: species/lintel.ts draw :1266 (3.1 KB at flood, 7.1 KB at low); fx/strings.ts step :188 (3.2 KB); species/float.ts sense :289 (1.9 KB), animate :785 (1.2 KB), update :616 (1.0 KB), abstractCount (0.5 KB); species/stud.ts abstractCount :1057 and update :657 (1.7 KB each at low); water/tide.ts surfaceY :1287 (1.3 KB) and depth :1318 (0.7 KB, new); player/rig.ts animate :469 and drawSpine :1023 (1.0 and 0.8 KB); fx/particles.ts animate :246 (0.4-2.1 KB); light/lightfield.ts at :326 (0.8 KB); world/movers.ts step :541 (0.6 KB). Use the P3 probe allocframe.mjs to check each site.
4. **Make the death skip fit R16's 4 ms a frame** (medium). The bench now stages the longest skip honestly: 14,392 coarse ticks over 120 frames, worst frame 13.5 ms, with 86 of 139 rAF frames over 4 ms. Round 2's build gives the same 13.8-14.9 ms in the same session, so this is not a regression; it simply has never met the budget. At about 0.11 ms a coarse tick, 4 ms allows about 36 ticks a frame, which would need a 6.7 s hold, not 2 s. *Where:* core/sim.ts skip (lines 191-208: skipTarget, holdLeft = DEATH_HOLD - deadTicks) and skipTick. Either make the coarse skip cheaper (advance growth and abstract counts by the whole phase in closed form, not tick by tick) or spread it beyond DEATH_HOLD, behind the fade. The second choice is a design call for the lead.
5. **Make the first cut cost no more than R16's line** (medium). The cut frames in the record are 5.7 / 3.5 / 2.8 ms against lines of 2.4-3.0. In the same session the first cut of a page was 7.6-8.7 ms (round 2's build: 3.4-4.3). Its parts: the 20 cosmetic settle steps took 1.9-3.9 ms (cold rigs in the new room), the ropes 0.9-1.2 ms, and the tick that moved the view 1.2-1.7 ms. Later cuts are 2.2-3.3 ms, which is still at or over the line. *Where:* core/game.ts cut() (SETTLE_STEPS = 20 run whole on the cut frame; STRING_SETTLE_NOW = 50); fx/strings.ts enterSpread; the view-change tick (population retarget, making animals real). Settle the held neighbours' rigs and ropes in the background queue before the player reaches the edge, and warm each species' animate once at boot.
6. **Keep background baking inside 4 ms a frame and 2 ms a step** (medium). The rebake state's worst background frame is 6.8 ms (round 2: 3.3; P3's own run: 4.0), and R13's 2 ms cap per bake step is still broken in Node: a cold max of 14-23 ms with 70-112 steps over 2 ms, and a warm max of 2.8-12 ms. A rebake happens while the player is already in play after boot or a reseed (11 of 12 rooms baked 5.5 s after ready). *Where:* core/game.ts background() and its step estimator ('a decaying maximum', game.ts:168 and 528: one step may start on a fresh budget and overrun it); core/bakery.ts; the long stages in light/lightbake.ts (poolMap, blurFieldSteps). Split them so no step can exceed 2 ms, or measure the step's size before running it.
7. **Cut the tick's growth back, and keep the bench state honest about it** (medium). Draw went down this round, but the tick went up: in Node, 147 -> 173 us at flood and 132 -> 177 us at low. The causes are Lintel sense (29 -> 51 us a call), Stud update (0.5 -> 1.1 us a call x10), the Stud and Float abstractCount (+3-4 us each) and the passing Lintel's abstractStep. The bench's tick mean, 0.33-0.45 ms, is twice ENGINE 3.3's 0.21 ms for its sim lines, with 16-22 animals against the budget's 40. *Where:* species/lintel.ts sense; species/stud.ts update and abstractCount; species/float.ts abstractCount; eco/population.ts lintelPassing and stepAbstract. Profile with the drawcost.mjs probe on the round 2 and round 3 trees side by side.
8. **Judge rounds by a same-session A/B, not by records from different days** (small). rounds.txt flagged 23 figures. Most of the CPU flags are drift: round 2's own build runs 0.2-0.4 ms slower today than its record. That drift hides the regressions that are real (heap, the tick, the first cut, shader compile 1.32-1.41 -> 1.64 s). There are two smaller faults. The cut's time is added to ms.background (core/game.ts cut(): `ms.background += cpuMs`), so it is counted in the background figures. The per-species timer wraps each draw with rest arguments and apply, which adds overhead and allocation to what it measures. *Where:* tools/ecosystem-world/capture.mjs: make `all` run `bench --ab` against the previous round's build and write rounds.txt from that. Add deterministic Node figures (sampled allocation a frame, per-component us) to rounds.txt. Report the cut apart from background in core/game.ts; in debug/capture.ts profileDraws, time fixed-arity calls.

### What works and must not be broken

- Determinism holds: 153 hashes equal across two pages and Node through r00, r10, r11, r21 and r01 with animals in view, with the view room's bake attached in both.
- Lazy loading is clean: main index-*.js is still 10,303 B with only the meta record and the lazy route; the game chunk loads only on #/ebblight; the 46.7 KB debug chunk is a dynamic import behind the debug flag. tsc and lint-sim are clean.
- Cuts upload no room bytes (0 B on the cut frame and the two after it, every run), and a hold is now spread: the largest single-frame upload while rooms rebake is 464,640 B, against round 2's 1,386,240 (round 2 fix 7 done).
- The pipeline's R15 tank-origin pass is cached: cols are reused while the room, water version and geometry are unchanged (gfx/pipeline.ts:457-470; round 2 fix 2 done).
- The Lintel's draw is much cheaper: 190 -> 70-77 us a call in Node in play, and flood draw 0.36 -> 0.25-0.28 ms in the same browser session. Do not undo this while fixing the look.
- Static light is steady: 0 changed static pixels frozen in four rooms; live at most 0.0079 %.
- The bench now tells the truth and can be attributed: the death skip is staged at its longest (t 21), cut parts are recorded, per-species draw is timed in the real loop, the 0.1 ms timer step is stated, the staging cut is labelled, and `bench --ab` runs two builds in one session. That is what settled the CPU question this round.
- Boot's longest task in play is 62-71 ms (round 1: 1,200 ms); the water refill stays out of the tick.

### Worse than round 2

- Heap a frame: recorded 29.8 -> 33.5 KB at low (+13 %) and 25.9 -> 35.2 KB at flood (+36 %). Same-session Node sampling: flood 25.1 -> 28.4-30.7 KB, low 32.5 -> 35.6 KB. The Lintel's draw alone is 3.1-7.1 KB.
- The low-slack start tick: 3.2-3.4 -> 8.1-9.1 ms every cycle (Node, seed 1, view r11). Cause: the director's waiting-hunter release retries nav.route at every low slack (eco/director.ts:447).
- The tick a frame: +27 to +45 us in Node at low and flood (Lintel sense 29 -> 51 us a call; Stud update doubled; abstractCount +3-4 us). In the same-session A/B, slow frames at low were 13 and 18 against round 2's 9.
- The first cut of a session: 3.4-4.3 -> 5.7-8.7 ms in the same session (cosmetic settle 1.9-3.9 ms). The recorded cut median is 2.7 -> 3.5 ms.
- Shader compile at boot: 1.32-1.41 -> 1.64 s in the same session (+16 to +24 %).
- Background worst frame while rooms rebake: 3.3 -> 6.8 ms in the record (P3's run gave 4.0; noisy, but over R13's 4 either way).
- Live flicker: 0.0045 -> 0.0079 % (still 6x under the limit). The game chunk is +9.95 % and the debug chunk +9.4 %, each just under the flag.

### Notes for the lead

Score 4: checks 5.2, 5.3, 5.6 and 5.7 fail, which caps the score at 4. The same four failed in round 2. 5.1, 5.4 and 5.5 pass.

Round 2's fixes:
- Fix 1 (Lintel draw): partly done. 190 -> 70-77 us in Node in play; 107-137 us in the browser; budget 30.
- Fix 2 (tank-origin cache): done.
- Fix 3 (heap): not done, and worse.
- Fix 4 (cut): partly done. Parts are split and the ropes are spread, but the cut is still over R16's line, and the first cut is worse.
- Fix 5 (bench truth): done.
- Fix 6 (long ticks and bake steps): not done. The slack-start tick is worse, and bake steps over 2 ms remain.
- Fix 7 (spread a hold): done.

The integrator's question, settled: both are true, and they do not conflict. The recorded CPU means rose (0.65 / 0.76 / 0.45 -> 0.84 / 0.95 / 0.83 ms) because this machine is slower today. My A/B ran round 3's build against round 2's (the same 513,514 B bundle as the I4 B build), order A B A per state. Round 2's own build gave medians of 0.8 / 1.0 / 0.8 ms against its recorded 0.6 / 0.7 / 0.4. The two builds' rAF medians are equal within 0.1 ms in every state, and round 3's draw is cheaper (flood 0.25-0.28 against 0.36 ms). Under the equal medians, the work moved: draw went down and the tick went up (Node, same session: total 420 -> 360 us at flood, 470 -> 404 at low, 486 -> 328 at the ebb; tick 147 -> 173 and 132 -> 177 us). So 'no slowdown' holds for the median frame. It does not hold for the slow frames: low-state slow frames were 13 and 18 against 9, from the 8-9 ms slack tick and the 3.5-4.9 ms route ticks. Neither build is anywhere near 0.55 ms.

The integrator's three over-limit items are confirmed:
- Draw budgets: Lintel 116-125 us, player 47-55, Float 6-7, in the bench.
- Heap: 33.5 / 35.2 KB a frame.
- Death skip: 13.5 ms against 4. This is not a regression: round 2's build gives 13.8-14.9 ms on the same staging.

For the lead to rule:
1. Which draw figure counts for R16's budgets. ENGINE 3.3's table quotes P3's still-scene Node figure (Lintel 48 us). Node in play gives 70-77 us, and the browser bench in play 107-137 us. I judged by the bench, as CRITICS 5 names it. ENGINE 3.3 should say which, and should not quote the most flattering figure as 'round 3'.
2. CRITICS 5.7 across days. I suggest 'worse than last round' be judged on a same-session A/B against the previous round's build, plus deterministic Node figures. Records from different days drift by 30-100 % on this shared machine.
3. The death skip. At about 0.11 ms a coarse tick and a 2 s hold, the 4 ms budget cannot be met by spreading alone. Rule a longer hold behind the fade, or require an analytic skip.
4. The waiting opening-stock hunter (R16, EB5) never finds a lair on seed 1, and it retries a full nav route at every low slack. Decide whether it should give up after N slacks.
5. The cut's CPU is added to Stats background (core/game.ts cut()), so background figures include cuts. Rule whether the bench must report them apart.

Headless caveat: every figure here is Chromium on SwiftShader with a desktop x86 CPU, with another critic running on the machine at the same time. The figures compare builds and rounds; they are not phone numbers. GPU sync is already 18.5-21.9 ms median headless, which says nothing about a phone GPU.

What cannot be known until the owner opens #/ebblight?debug=1&bench=600 on a real phone:
- GPU time of the four passes.
- Shader compile and link time (1.64 s headless).
- The driver cost of the 234 KB upload every frame and of the 465 KB hold frames.
- How long a minor GC pauses at 30-35 KB a frame.
- Whether the 8-9 ms slack tick, the 3.5-4.9 ms route ticks, the 13.5 ms skip frames and 6.8 ms bake frames drop frames at ENGINE's estimated 4x.
- Heat over five minutes.
No phone number exists, so none counts.

Scratch files are in /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic3/performance/:
- ab1.log and ab1/: the same-session browser A/B.
- cutab.txt and cut-dist-*/: the cut, boot and death skip on both builds.
- nodeab.txt: Node per-component costs on both trees.
- allocab.txt: Node allocation on both trees.
- spike.mjs: profiles one tick; it is how the slack tick was traced to the director's route.
- ticktime3.mjs, bakesteps.mjs, drawcost.mjs, allocframe.mjs: probes copied from P3's.
The build is in /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/dist-critic3-performance. Nothing in the repository was changed.

## Repo rules and interface: 6 / 10

### Checks

- **Pass: 6.1 House rules (meta.ts type-only, ?inline + useStyles, eb- prefix, Lucide only, every listener takes signal, mount's cleanup frees everything incl. WebGL and window.__eb)** meta.ts:1 imports only `type PrototypeMeta`, hidden: true at :11. index.ts:9 `import css from './style.css?inline'` + useStyles(css, signal). New CSS (.eb-menu-body, .eb-menu-more, .eb-menu-more-cue, .has-more) is all eb- prefixed. Icons only from 'lucide' (ui/shell.ts:25 adds ChevronDown; debug/hud.ts:7); the only non-ASCII in UI strings is typographic (’ …). Every addEventListener takes {signal} except the pipeline's two context listeners (gfx/pipeline.ts:320-321), removed in dispose (:804-805) and on the init throw path (:324-325), and the pipeline itself follows the mount signal (:820-822). The new ResizeObserver (shell.ts:432) is disconnected on abort (:461). Runtime probe on my own build (scratch critic3/repo/probe4.txt): 3 normal + 6 rapid mount/unmount cycles, with and without ?debug=1, including leaving with the menu open: listeners back to the home baseline, 0 style tags, 0 eb nodes, 0 canvases, 0 dialogs, 0 rAF/s (48 mounted, 123 with debug), window.__eb undefined, all 9 WebGL2 contexts isContextLost() true, no console errors.
- **Pass: 6.2 DESIGN.md section 11, item by item, at 390x844, 844x390, 1280x800 (and 320 wide)** (1) phone.txt: 0 targets under 40 px and 0 under 24 px at 390x844@3, 844x390@3, 844x390 with 47/21/47 insets, 667x375@2, 568x320@2, 320x568@2, 1280x800, in play, menu and Controls. (2) 320 wide: phone-320x568-controls.png nothing clipped or overlapping; 0 off screen in the menu. (3)-(4) Only icon-only control is the hint's X (aria-label Dismiss); all icons Lucide via icon(). (5) Toggles: role=switch, radio group, disclosure with aria-expanded. (6) States: focus outline solid 2px on every stop (probe7b); Quality tick on the selected option only (phone-844x390-menu.png, Auto). Restart/Reload use setBusy. (7) Restart narrates ('Restarting: flooding the world back to its first tide…'). (8) touch-action only on the pad. (9) safe-area env() on stage, menu (max-height 100dvh minus insets) and HUD; the notched capture keeps 0 game targets in the unsafe bands. (10) the new cue uses var(--dur-2)/--ease-out and has a reduced-motion override (style.css:519). (11) OS reduced-motion change flips the switch (probe7b, identical to round 2). (12) Tab order portrait: Back, Dismiss y241, Pause y237, Brighten y647, Dim, Eat, Jump; desktop: Back, Pause, Debug HUD; menu: Resume, Restart, Controls, Quality, Reduced motion; Escape 1 collapses Controls and returns focus to it, Escape 2 resumes. (13) Error states all exist with a next step (6.5). New this round: the 'More below' scroll cue (aria-hidden, pointer-events none) shows at 844x390, 568x320 and 320x568 Controls while content is below the fold.
- **Pass: 6.3 Phone layout follows R8/R13 in both orientations; controls never cover the picture in landscape** phone.txt: 0 targets over the picture in every state at every size. 667x375@2: 480x270 (R13 wants >=480x270), gutters 94/93. 568x320@2: 320x180 (wants >=320x180), one column in the right gutter (phone-568x320-play.png: Pause, Brighten/Dim rocker, Eat, Jump; Move pad left). 844x390@3: 533x300, 49 % of the screen; with 0/47/21/47 insets still 533x300 inside the safe area (round 1 measured 427x240 on a notched 844x390), Pause/rocker/Eat/Jump at about x703-779 CSS, inside the 797 px safe edge. Portrait 390x844: picture on top, the hint row 'Turn your phone sideways for a bigger picture.' with Dismiss and Pause, pad low (R16 keeps it low). The hint shows only where turning helps (390x844 -> 320 to 533 px: shown; 320x568 -> 320 to 320: not shown). 1280x800: 960x540 with the key list in the left gutter.
- **Pass: 6.4 Nothing in the frame but the game (ART_BIBLE 10)** map-low.png and map-high.png (all twelve rooms) and the seven phone play stills show no text, numerals, icons or meters on the canvas. The glow read-out is the DOM gauge strip on the rocker's inner edge (phone-844x390-inset play: the strip at x~2125 device px), outside the frame. Failure panels hide the canvas (fail-*.png show the panel on K1, no picture behind). Debug HUD closed by default; opened at 844x390 it is 360x277 at (8,105), scrolls, and does not cover Pause (probe8, same as round 2).
- **Pass: 6.5 Failure states: no WebGL2, lost context, failed restore, failed bake each show a plain message with a next step** failures.txt and failures/*.png at 844x390 and 1280x800. No WebGL2: 'The picture can’t be drawn / This browser cannot run WebGL2, which Ebblight needs. / Reloading won’t change this. Try another browser, or turn on hardware acceleration…' (its own line now, R16). Lost: 'The picture is gone for a moment / Restoring it…', 0 sim ticks in 1.5 s. Restored: panel hidden, 91 ticks in 1.5 s. Not restored: 'The picture couldn’t be brought back … close other tabs or apps and reload again', 0 ticks. Bake: 'The world could not be built … Reload to try again', 0 ticks, 1 logged error. A fifth cause, FAIL.CRASH (contracts.ts:803), now has its own copy (shell.ts:551). Nit: the no-WebGL2 panel's only button is Reload while its text says reloading won't change this (fail-844x390-no-webgl2.png).
- **Pass: 6.6 Module boundaries: ENGINE.md 1 imports, lint-sim passes (owners and globals), no STUB(foundation) where the round should have finished** `node tools/ecosystem-world/lint-sim.mjs`: '58 Node-marked files clean; owners respected in 81 files', exit 0. `tsc --noEmit` exit 0. Only STUB(foundation) is ui/audio.ts:1, which waits until after the fix rounds (R16, STATUS table). No `// CONTRACT:` comment left. My build: home loads index.html, index-9JwdsJ48.js (10.30 kB, holds only the meta record and the lazy import of ebblight-*.js) and index-*.css; #/ebblight adds ebblight-DAgywirD.js (564.59 kB); ?debug=1 adds api-Ol3sX7Y_.js (46.69 kB) through the only dynamic import in the game chunk. The game chunk's one `__eb` reference is `delete window.__eb` in dispose. Hidden state: not on the home page, search 'ebblight' gives 'Nothing matches that search.', hovering every card fetches nothing, #/ebblight opens. Shared files (src/lib, README.md, CLAUDE.md, DESIGN.md, index.ts, meta.ts) untouched in the diff.
- **FAIL: 6.7 Docs match: STATUS.md, ROUNDS.md (round 2), README entry, design documents; contract changes recorded** Right: STATUS.md's contract table is now true against the tree (the five open rows checked: StringsFx on Game, per-species Stats, PlayerView box (movers.ts:486/501 still infers from the head chunk), LightField.back, BodyPose release tick; round 3's applied changes sdGrad, holdStep, Stats.cut.parts, 'perch' are listed); the HUD sentence and the captures/ row are fixed. ROUNDS.md's round-2 entry matches round-2-critics.md (scores 4/4/4/6/4/6, failed counts 6/13, 3/9, 2/7, 1/7, 4/7, 1/7). updates/round-3 is 456 KB (under 3 MB), captures/ untracked (0 files in git). README has no entry, as STATUS says listing needs. Wrong: design documents contradict the build. (a) CREATURES.md says the passing Lintel is not built in four places: :142 ('not yet built: today a second waits at the link'), :590-593 ('The engine does not do that yet … a Lintel can starve there'), :932-933 ('the engine does not yet, and the second waits at the link'), :1088-1090 (listed as open). The integrator built it (eco/population.ts:45 lintelPassing, :523; species/lintel.ts abstractStep; STATUS lists it as applied). These lines were written this round by U3 and went stale at integration: the same failure as round 2, moved from STATUS to CREATURES. (b) ENGINE.md 4's food-light row (:598) says 'the share is round 3's to build', but gfx/airshare.ts (new this round) builds it; and gfx/airshare.ts has no row in ENGINE.md 1's module map (the map that sets owners and the Node column). (c) ENGINE.md 3.3's new draw-budget table gives the Lintel 48 us and the player 27 us for round 3, while the official bench.txt:14/32/51 gives 116-125 us and 47-55 us 'in the real loop'; the doc does not say which number R16's budget is judged on. R16: a document that contradicts the engine fails the check it belongs to.

### Fixes, most important first

1. **Sweep CREATURES.md and ENGINE.md against the integrated build, and widen the integrator's sweep to every design document** (small). This is the only failed check, and it caps the score at 6. The documents say a feature that was built is missing (the passing Lintel) and that the air share is still to build. A round-4 planner reading them would schedule finished work or wrongly assume a Lintel starves at the link. R16 asks the integrator to sweep only WORLD.md and STATUS; the stale lines this time are in the files that rule leaves out. *Where:* docs/ecosystem-world/CREATURES.md:142, :590-593, :932-933, :1088-1090 (say R16's pass-through is built: eco/population.ts lintelPassing, species/lintel.ts abstractStep); ENGINE.md:598 (the air share is built in gfx/airshare.ts); ENGINE.md section 1 module map (add a gfx/airshare.ts row with its owner and Node mark); ENGINE.md 3.3 draw table (say which measurement R16's budget uses and give the bench's 116-125 us / 47-55 us beside the Node figures); RULINGS/STATUS process line: the integrator sweeps every design document it touches.
2. **Give the no-WebGL2 panel a button that matches its words** (small). The panel says 'Reloading won’t change this', and its only button, the primary one, is Reload. DESIGN.md 5 asks the UI to say what it is doing; here the action and the copy disagree. A player with WebGL2 turned off presses the only button and gets the same panel. *Where:* src/prototypes/ebblight/ui/shell.ts failCopy and the fail panel's button (~:540-563): for no WebGL2, make 'Back to library' the action, or label the button 'Check again' and keep Reload for the other causes.
3. **Run the bench link on a real phone (R8) and record the numbers** (small). Every phone figure is still emulated at a device pixel ratio in headless Chromium. Real safe-area insets, the browser toolbar's height, touch latency and 90/120 Hz behaviour are untested, and two rulings (drawing between ticks, the 90 Hz case) wait on this. STATUS still says 'Phone numbers: none yet' after three rounds. *Where:* The owner's link #/ebblight?debug=1&bench=600; results in STATUS.md 'The game on the web'.
4. **Keep the host's 'Back to library' link out of a notch's unsafe band** (small). The notched 844x390 capture finds the host page's 94x40 'Back to library' link inside the left inset band. It is the one control on the game's screen that a notch can cover. The game itself is clean, but the player sees one screen. *Where:* Shared host shell (src/main.ts or its header CSS), not the game: padding-left: env(safe-area-inset-left) on the header bar. Shared code, so it needs the lead's ruling and a check of the other prototypes.
5. **Record each round's merge commit by hash in ROUNDS.md** (small). R13 asks ROUNDS.md to record the commit and the one command that regenerates each round's capture set. Rounds 1 and 2 say 'at the round's merge commit' with no hash (they are c058a83 and b05f690), so regenerating the set means hunting through history. *Where:* docs/ecosystem-world/ROUNDS.md:104-105 and :207; the same line in the round-3 entry the lead writes.
6. **Align ENGINE.md 3.5's 'nobody writes its own' with the no-WebGL2 cause** (small). ENGINE.md 3.5 says the causes are FAIL in contracts.ts and nobody writes its own, and its table then says the no-WebGL2 panel shows 'the pipeline's own cause'. The no-WebGL2 cause string is not in FAIL. It is a small contract inconsistency of exactly the kind 6.7 checks. *Where:* src/prototypes/ebblight/contracts.ts FAIL (add NO_WEBGL2) or docs/ecosystem-world/ENGINE.md 3.5 (state the exception).

### What works and must not be broken

- Cleanup is complete, re-measured on my round-3 build: listeners, styles, DOM, rAF, the new ResizeObserver, window.__eb and every WebGL2 context are freed over 9 mount/unmount cycles, with and without debug, including leaving with the pause menu open (scratch critic3/repo/probe4.txt).
- Chunking: the main index-*.js is still 10.30 kB and holds only meta plus the lazy import. The game loads only on #/ebblight and the debug api (46.69 kB) only with ?debug=1. Hidden state works: not listed, not searchable, not prefetched, reachable by URL.
- R16's interface rulings are built: the no-WebGL2 and failed-restore panels have their own next-step lines; a 'More below' fade and chevron on the menu's bottom edge shows only while content is below the fold (568x320, 844x390, Controls at 320x568), is aria-hidden and lets taps through.
- The notched 844x390 capture now exists: with 0/47/21/47 insets the picture stays 533x300 inside the safe area and no game target sits in an unsafe band (round 1 measured 427x240).
- No target under 40 px at seven sizes in play, menu and Controls; nothing over the picture; R13's 480x270 at 667x375@2 and 320x180 at 568x320@2 held.
- Five failure causes (no WebGL2, lost, restored, not restored, bake, plus FAIL.CRASH in play), each with a cause, a next step and a busy Reload; a lost context stops the sim (0 ticks) and a restore resumes it (91 ticks in 1.5 s).
- STATUS.md's contract table is true against the tree for the first time in three rounds, and it carries the rule that the integrator sweeps it.
- lint-sim checks owners and globals on 81 files and passes; tsc is clean; ui/audio.ts is the only stub, as recorded.

### Worse than round 2

- Nothing at the interface is worse than round 2: phone.txt, failures.txt, probe7b and probe8 match or improve on round 2's figures.
- The docs failure has moved rather than gone: round 2's stale table was in STATUS.md (now right), and this round's stale text is in CREATURES.md (four lines saying the built passing Lintel is not built) and ENGINE.md (air share 'to build'; gfx/airshare.ts missing from the module map). Same cause: text written by a docs builder before integration was not swept after it.
- Game chunk 514 -> 564.6 kB (performance critic's call; the main chunk is unchanged).

### Notes for the lead

Score 6. One check fails (6.7, docs), which caps the score at 6. If the lead reads 6.7 narrowly (STATUS, ROUNDS, README only), all seven checks pass on evidence and the score would be 7. I failed it because R16 says a document that contradicts the engine fails the check it belongs to, my brief names the design documents, and CREATURES.md states in four places that a feature the integrator built is not built.

Round 2's five fixes:
1. STATUS contract table: done. Every open row is true against the tree, the applied list is right, and the HUD sentence and the captures/ row are fixed.
2. No-WebGL2 next-step line: done (shell.ts:563, its own copy). New nit: the panel's only button is Reload, which the copy says will not help.
3. Real-phone bench run: not done. STATUS still says 'Phone numbers: none yet'.
4. Notched-inset phone captures: done (phone-844x390-inset0-47-21-47-*.png, phone.txt). They measure 533x300 inside the safe area, with 0 game targets in the bands.
5. Menu scroll cue: done (style.css .eb-menu-more*, shell.ts syncMore). It is visible in the 568x320, 844x390 and 320x568-Controls stills and has a reduced-motion override.

For the lead:
(1) Widen R16's sweep rule. The integrator should sweep every design document that a builder in the pass edited (CREATURES.md, ENGINE.md, MOTION.md), not only WORLD.md and STATUS.md. The integrator's README defers CREATURES.md and MOTION.md to 'the lead's sweep'. If that sweep happens before ROUNDS.md is written, say so, and the next critic can judge after it.
(2) Rule which draw-cost figure R16's per-species budget is judged on. ENGINE.md 3.3 gives a Node, scene-still number (Lintel 48 us). bench.txt gives the real loop (116-125 us). They differ by 2.5x.
(3) The host's 'Back to library' link sits in the notch band (the known item 10 in the README). It is shared code outside the game, so rule whether a game round may touch it.
(4) The updates README mentions a 'lead's addendum at its end'. There is none in docs/ecosystem-world/updates/round-3/README.md as committed (it ends at 'Known to be wrong' item 10).

Probes, re-run read-only on my build (/tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/dist-critic3-repo):
- probe4.txt (cleanup, chunks, hidden state)
- probe7b.txt (tab order, Escape, OS reduced motion)
- probe8.txt (HUD on a phone)

All three are in /tmp/claude-0/-home-user-Prototype-Playground/4e9f0d16-ee8d-521f-aa5b-2344de917964/scratchpad/critic3/repo/.
