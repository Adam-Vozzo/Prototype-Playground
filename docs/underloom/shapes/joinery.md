# Where two things touch

A place looks cobbled together where one thing simply stops inside another. The Eaves' landing in the Lightning Walk did, and was put right as an example (27 December).

![Before: hoops, posts and boards run into one another](joinery-before.jpg)
![After: the same spot, built by somebody](joinery-after.jpg)

**Ask these where you stand, with the picture in front of you.**

1. **What carries it?** Follow the weight down until you reach something that visibly stands. Here: boards, bearers, tie, sole, two shores, the loom's ridge beam. If you can't name the next piece, that is the one missing. Look from below too.
2. **How does each meet the next?** Somebody had to do it, with what lay about: a socket and wedges, a plate, a strap, a stone under a beam's end, lead over a joint. A post doesn't go through a board. It stands on something, or beside the floor against a bearer's end.
3. **What have rain, feet and years done there?** Dark in the corner, pale where one walks, sawn ends that don't line up.
4. **What does an opening go through?** It needs the thickness of its wall, something over it that bears on both sides, and a sill.
5. **And the far things in the same picture?** The "square hole" over the landing was a missing piece of wall in the room next door. The pale house was a neighbour's far likeness with a rail across its windows and nothing at its corners. Find out whose it is before you mend it.

**Then take away.** Three hoops became two pairs of heavy bent trees; two posts in the middle of the edge went for good. If a piece has no reason to be there, a fine foot won't give it one.

**Leave it alone** where nobody comes near, where the air takes it, where a crossing is meant to be odd (a thing thrown, fallen, grown), or where the mend would be louder than the fault. A strap on every joint is as false as none. Don't go through a room with a list: stand in it, find the one meeting that breaks the spell, and mend that one.

**The parts** are in `src/prototypes/underloom/world/kits/joinery.ts`: `boards`, `dark`, `socket`, `outrigger`, `strap`, `pocket`, `shore`. `regions/crown/landing.ts` shows them together. What bears whole floors is in `kits/bearers.ts`. They need no new paint or shader. Boards cost most: 10 triangles a board and 2 more for every 0.6 m of its length. In a wide floor give single boards to the part one walks on, or make them wider.
