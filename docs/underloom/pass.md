# The pass: model, texture, light and view of every room

29 December 2026. The owner: "do a full model, texture, vista pass of all the rooms. You focused heavily on the early game and have left a lot of areas in a lower fidelity state in later areas." They are right. Since 27 December the Thrums, the Creel and the Treadles each had 27 to 29 changes to their rooms; the Roll had 1, the Reed 2, the Drifts 3, the Dyeworks and the Cards 7, the Crown 8, Mothwood 9.

[bar.md](bar.md) says how good. This page says how one gets there, from what worked in the early rooms. "Kept" on an old verdict page means kept from being rebuilt. It doesn't mean finished.

## In this order
1. **Look first, unposed.** `album.mjs` from every door, `stations.mjs` along the way one walks and wherever somebody can climb and look back. Write down the worst three things of each room before touching anything. Keep these pictures: they are the "before".
2. **Shape.** Name what the room is the inside of, or the gap between. If one can count four walls, a floor and a lid, that comes first, and no paint will save it. One great object nobody could mistake for another place's. Tight before wide. Ways that have been walked stay.
3. **What carries it.** Follow every weight down to something that visibly stands. Nothing hangs from nothing, nothing ends inside something else, no square hole without the thickness of its wall. [shapes/joinery.md](shapes/joinery.md): stand there, find the one meeting that breaks the spell, mend that one.
4. **Light.** One source with a direction, seen or guessed. `r.daylight()` where there is any gap to the south or west; otherwise one lamp three times as strong as the rest. Three clear groups of dark, middle and bright; the bright lies on the way on, or on the great object. Light is baked into corners, so a big face it should end on needs a `cell`.
5. **Texture.** See below.
6. **The view out and the way over the shoulder.** Three depths. What is far is a real place of ours, in the haze, and joined to the ground. Look from every place one can reach, the high ones too.
7. **Small things**, last: what somebody left there, what wear has done, one thing that moves.
8. **Walk it again**, and look again from the same spots. Side by side with the "before". If it isn't plainly better at 160 pixels in grey, it isn't better.

## Modelling
- **Made by somebody small, out of what lay about**: thread, bobbins, buttons, cards, cloth, brass, bone, timber. Every piece had a job in the works before it was a floor or a wall. No boards on strings.
- **The hero is 1.08 m and jumps low.** Doors, steps, rails, chairs and tools are to that measure. The loom's own parts are enormous. Nothing in between by accident: a thing is either somebody's or the loom's.
- **Silhouette before surface.** Break the straight line: sag, lean, a missing board, a worn edge, a fold. Sawn ends don't line up. Repeated things differ in height, turn and age. But leave big calm shapes calm; clutter everywhere is another kind of flat.
- **Round is round** where one stands beside it: enough sides for its size, a rounded edge where cloth or lint folds. Thickness on every sheet one can see the edge of.
- **What one sees is what one stands on.** Cloth bears or lets through as it looks. No invisible walls where a rail, a fold or a drop would say it.
- Shared parts are in `world/kits/`. A better piece in the region's own kit lifts all its rooms at once: do that before mending the same thing nine times.

## Texture
- **32 to 48 texels a metre in the world, everywhere**, beside each other the same. People 120 to 150. Hard pixels near, soft far.
- **Soft is the world**: one family of colour to a view, low contrast in the sheet, so that shape and light do the talking. **Loud is an event**: one strong cloth in a view, where the way goes or something is to be found.
- **A sheet says what it is made of and which way it runs**: grain along the board, weave along the cloth, end grain on a cut, seams where somebody would sew. No sheet stretched round a corner; no stone on a bobbin.
- **No repeat one can count.** Break it with a second sheet, wear, a patch, damp from below, soot above a lamp. Anything bigger than a house front has at least two materials.
- **Wear where there is use**: pale where feet and hands go, dark in corners, rust below iron.
- Yellow is the scarf, warm white the lamps, red danger.

## Views
- Nothing far may look like a box, end in the air, show its cut edge, flicker, or change while one looks. Far things keep the same outline as when one is there.
- Fog and depth of colour do the distance: darks go first, then lights. Never a hard line between two hazes.
- Something small and lit beside something huge, or nobody feels the size.

## Never
The list at the end of bar.md §1. One of these spoils the best picture, so they come first.

## Checks, before one says "ready to look at"
`room.mjs <region> --brief`, `loose.mjs`, `pink.mjs`, `ground.mjs`, `normals.mjs` for the rooms touched; every door to every other walked by the real hero (`checks/through.js`) if a shape changed; `types.mjs`; budgets in room.mjs green. `world/vistas/stand.ts` is made anew by the lead alone, after merging: say which rooms changed shape.

## Rhythm
Two rooms first, the worst one and the region's arrival, with before and after side by side. Then stop and show the lead. After a yes, phrases of three or four rooms, a stop after each. The one who built a room never signs it off.
