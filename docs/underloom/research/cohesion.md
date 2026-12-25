# How separate rooms are made to read as one solid place

Metroid Prime and Dark Souls, looked at for one question: why does neither ever look like platforms hanging in a sky? Written for whoever builds `frame.ts`, `vistas.ts` and the regions.

**What this rests on.** First-hand: the position and size of every room in Prime (the [Randovania](https://github.com/randovania/randovania) data, measured by script), [Falcon Zero's maps](https://metroid.retropixel.net/games/mprime/maps.php) and
eighteen large pictures of the two games; interviews with [LeRoy Strauss](https://shinesparkers.net/interviews/leroy-strauss/) (he built Prime's rooms) and [Kynan Pearson](https://www.nme.com/news/metroid-prime-2-dev-talks-about-construction-of-series-level-design-3094370) (Prime 2);
the [Dark Souls design interview](https://darksouls.wiki.fextralife.com/Dark+Souls+1+-+Design+Works+Interview); transcripts of both owner's videos and of [chalkbound](https://www.youtube.com/watch?v=LUipZ9C3H58) and
[illusory wall](https://www.youtube.com/watch?v=sr0ayFx4tBY). **Not seen:** the drawn maps inside the two videos (YouTube asked for a human check before frames could be taken), the Reddit thread, and the Fandom and StrategyWiki room pages. Added since: [Zoid Kirsch](https://metroiddatabase.com/?p=20734), one of Prime's programmers, on doors, halls and elevators, and [Miyazaki to Edge](https://www.gamebanshee.com/kwpxf) on borders.

## Read this first

The first version of this page took the owner's note about "random platforms floating in the sky" to mean "indoors". It didn't: "I didn't mean everywhere had to be indoors under a roof… I just mean places need to feel grounded in the world." So habit 2 and rule 2 below have been put right. What our two teachers do is not *roofs*, it's *ground*:
*Tallon Overworld*, *Phendrana's shorelines*, *Firelink* and *Darkroot* are all out of doors with plenty of sky, and none of them floats, because the ground goes on to a cliff, a wall or water, and what's below the horizon is always some place.

## The short answer

They don't decorate rooms until they match. They build one solid thing and cut rooms out of it. Four habits do most of the work, and all four can be checked by a script or a screenshot:

1. **Rooms touch.** There is no "between".
2. **Ground first.** You are on something that goes on: a bank, a wall-top, a yard, a building. Outdoors has sides too.
3. **Change takes a walk.** A border is a stretch of road with its own shape, not a door.
4. **Low things are never sky.** Look down and there is a floor, a roof, water or a wall going down.

## Nine things they do

**1. What holds the floor up is in the picture.** *Blighttown*: board walks on posts, always fixed to a great stone pier or the earth wall of the pit; its artist began from the water-wheel lift and grew the rest outward from it. *Anor Londo*: you walk on the flying buttresses, so the thing that bears the cathedral
is the road. *Undead Burg*: the walkways are the tops of walls about five metres thick, with a coping stone and courses of brick, and roofs with dormers *below* the parapet. Strauss's sketches for Prime draw the column, bracket and beam before the panel between them.
→ **Rule: every floor has a visible thickness (at least 0.6 m where its edge shows) and touches a wall, post, beam or cable that itself reaches the room's own wall, floor or roof. No plate shows a thin edge or a bare underside.**

**2. Enclosed, with holes.** In the eighteen pictures almost every view has wall on two or more sides, and sky fills none to a quarter of it. *Ruined halls (Chozo)*: walls both sides, the roof broken so that you see more ruin through the break. *Lava Lake (Magmoor)*: rock all round. *Firelink*: a bowl, with a retaining wall, a cliff, and aqueduct arches
across the top. Even the open rooms are courtyards, not decks.
→ **Rule: in a picture from each door and from the middle, there is never bare background below the horizon: land, water, roofs, trees or walls, at true positions. Above it, sky is as welcome as the place deserves in rooms the plan calls open; a closed room shows none except through a real hole.** (Paint the background bright pink and count what's below the horizon: it should be nothing.) *This
used to say "at most a quarter of any view". That's a fair description of the eighteen pictures, not something to build by.*

**3. The shape follows a use.** *Sen's Fortress*: the stairs are worn hollow where the boulders roll. *Phendrana's research yards*: pipes cross the floor because the labs need feeding. *The Depths* is the Burg's sewer, so it's under it, and its waste runs out into Blighttown. *New Londo* was drawn from Mont-Saint-Michel because a real place carries more information
than an invented one.
→ **Rule: for each room say in one line what was made, kept or carried here, which way it came in and which way it left. Two things in the room must show it, and one must be worn by it.**

**4. A border is a walk.** Prime puts a bent hall, then a lift room, then another bent hall between regions: measured, the lift room is always about 40 m across and the hall next to it is typically 74 m long, some over 100. *Shoreline Entrance* (114 m) is snow before you reach the snow. *Burning Trail* (178 m) is Magmoor before Magmoor has a real room.
Strauss built a snow hall before he built the Shorelines. Miyazaki told Edge that if you jump between places you see the contrast but "don't feel the change gradually happening", so they walk you through it: Burg, lower Burg, sewer, muck, pit, each a little lower and darker.
→ **Rule: between the last room that is all ours and the first that is all theirs there are at least 40 m or 10 seconds of walking where materials, light and sound mix, and no straight line of sight end to end.**

**5. One thing, several rooms.** *The crashed frigate* in Tallon is a wreck in the open, then the corridor you swim through, its reactor, its cargo hold, and comes out by the great tree: more than a dozen rooms on the map are one object. *Seath's tower* is seen from the Burg, the Parish, Sen's and Anor Londo, smaller or larger. *Sen's roof* and the *Parish bell tower* see one another.
→ **Rule: each region has one big object that passes through at least four of its rooms, at the same world position in each. If A shows B, then B shows A.**

**6. Far places are really there.** From Firelink's cliff you see the swamp's pillars and the top of the Great Hollow's tree; from the swamp you see Firelink's lift shaft. They're low-detail copies at true positions: players proved it by dropping bloodstains and finding the glow from the other end. Some are cheated (Seath's tower is nudged and shrunk to sit well in the frame) and the direction still holds.
→ **Rule: views are the real rooms' outsides, within ten degrees of the true bearing. Nothing painted that can't be walked to, unless it's outside the world altogether.**

**7. Something is below you, and you'll go there.** The bell tower and the swamp bell are 67 m apart on the ground and 310 m apart in height; the world was stacked on purpose so that you'd "want to jump down". From the Burg's bridge you see the lower Burg, the forest, the valley and its bridge. In Prime's Mines two rooms in three have another above or below, and the lifts
between the three levels line up. (The rest of Prime is much flatter: none in the Ruins. It gets away with it by being enclosed.)
→ **Rule: wherever you can fall or look down, name the room or the thing you'd see. Mist may soften it; it may not replace it.**

**8. Doors belong to the building.** In Prime **every pair of joined rooms touches exactly** (275 rooms, no gap as big as a millimetre). Doors, lift rooms and save rooms are standard parts used everywhere, so a door is always a thing the place owns, set in a frame and a wall with thickness. Pearson: rooms could be rearranged, but had to "cohesively fit
together" in real space.
→ **Rule: doors sit in walls at least 1 m thick, and what crosses the wall (pipe, beam, cable, drain) comes out the other side at the same height and size.**

**9. Same stuff, same hands, same light.** Strauss's first step in any room was to look at the rooms joined to it and match them, from a pool of textures every artist put into. The Depths and the Burg had one lead artist for the same reason. High places in Dark Souls are bright and low ones dark, one step at a time on the way down. Outside fights it has almost no music, so Firelink's song, heard as the lift comes down,
is the sound of home; under the owner's video people still name hearing it from the lift as the moment they fell for the game. **Prime couldn't do this:** each region's sounds were loaded in the elevator, so nothing of one is ever heard in the next. We have no such limit, and it is the cheapest way to beat it.
→ **Rule: before dressing a room, stand in each neighbour. No material, lamp or loop is used in one room only. Light gets darker with depth. The loudest steady sound of a place is heard in the room before it.**

## Where our own answer falls short

[world.md](../world.md) §3, "What holds it up", is right about the main thing: one building, one machine, and it says what bears each region. That is more than Prime has. These are the gaps:

| Ours | Theirs | What to do |
| --- | --- | --- |
| "Rooms are enclosed unless there's a reason" | Outdoors and indoors take turns; outdoors has sides, and ground that goes on | Done: the world is a valley now, not a hall. [world.md](../world.md) §3 |
| "Borders leak" in the last **ten metres** | 40 m of lift room and about 75 m of hall, each side | Of our 26 ways between regions, 19 are one door in one wall (the rest are lifts and falls). Give the rooms on both sides of each a shared 40 m |
| "No sky below the Crown" | Sky wherever you come out of doors | Withdrawn. The sky is everywhere, and stopped; only the Crown has weather |
| "At least three real places at true positions" | True within a nudge, and both ways | Checked by script: Measured against where the rooms now stand, six of the plan's `sees` lines point the wrong way (listed below). The Roll never looks back at Mothwood, nor the Drifts at the Thrums |
| Nothing on edges and undersides | Thick, coped, coursed | Rule 1. This alone would have saved our first picture |
| Nothing on wear or on goods passing through | Worn steps, pipes, drains | Rule 3 |
| Posts are the only thing shared by rooms | A wreck through a dozen rooms | Name one object for each region: the shuttle's hull for Selvage, a chain of cards, a drive belt, a drain |
| Nothing about who looks next door | It was the first step | Rule 9 in [regions.md](../regions.md), before "One finished room" |

What we already have and they'd envy: 191 of our 197 doors join rooms that touch (the six that don't are lifts and long drops), and nearly half our rooms have another within 40 m underneath, against a quarter or less in most of Prime. The skeleton is solid. It's the skin that's missing, and in our pictures so far the walls are there but blank: no holes to see through, no signs of use, and white nothing over the top of them in the Drifts.

**Views to correct** (from the middle of one room to the middle of the other; north is -z):

- *treadles.underbeam*, "the Roll, south": it is overhead, 30 m up, to the north-east.
- *treadles.drygallery*, "the Long Drop, a green star, straight up": its shaft stands 64 m east and 42 m south, and its foot is lower than this floor. It is beside you, not over you.
- *drifts.vent*, "the red light of the Dyeworks, straight down": 102 m west, 102 m north, and only 40 m down.
- *selvage.undercroft*, "the plumb-bob, straight down": 40 m west, 50 m south, 64 m down.
- *moth.hole*, "something pale and rolled, south": it is east, and a little lower.
- *cards.index*, "the Harness's windows, south and down": south, yes, but 60 m up.

**If only three things are done:** nothing but solid stuff below the horizon (2), thick floors that touch what bears them (1), and forty metres of border (4).
