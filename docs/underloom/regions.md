# Underloom: building a region

For whoever builds the rooms of one region. How the code works is in [engine.md](engine.md); this is what makes a room good. Your region's plan file is the design: its `rule`, `mood`, `flip` and `sees`, then an `idea` for each room. The idea is the thing a player should be able to
tell a friend. If a room is done and the idea isn't the first thing you'd say about it, it isn't done.

## In what order

1. **Walk it on paper.** List each room's doors with their sizes, heights and what they need. Decide where the eye goes on entering from *each* door, and what the hero can and can't do yet (`plan.mjs` says when people arrive and with what).
2. **Block it out, whole region, before dressing any of it.** Floors, walls, the route, the gates. Then drive the real hero through every door both ways with exactly the stitches they'd have, and again with everything. Fix heights now. Commit.
3. **Look next door.** Before dressing a room, stand in each room it joins, in your region and out of it, and match what you see. No material, lamp or loop belongs to one room only. Light gets darker with depth, and outdoors the sun is always low in the south-west.
4. **One finished room.** Take the region's best room all the way: kit pieces, light, sound, animals, words. Send `main` a picture. Then do the rest to that standard.
5. **Live things**: animals where they'd choose to be, doors, moving parts, items, readable things, events, the flip.
6. **Play it**, twice, from the region's entrance with the right stitches, driving the real hero with real input. Then stand in every room for ten seconds and look at it.

## What makes a room

- **It holds together.** Before anything else, the seven rules in [world.md](world.md) §3, "What holds it up". Build the ground, the bank, the building or the beam the room belongs to first, then the room. Open air is welcome and so is sky. Platforms in a void are the one thing the owner has told us not to make.
- **One idea, three beats**: where you can see it and nothing goes wrong; where it costs something; where it is turned round. Twelve seconds to cross once you know it.
- **A composition from each door**: something near and dark at the side, the thing the room is about in the middle distance, something pale and enormous behind. Light on where you could go. If a picture taken from the doorway isn't worth keeping, change the room.
- **Whoever comes, from wherever, with whatever.** Nobody can say in what order your region is met ([research/agency.md](research/agency.md)). Its first two rooms *from each entrance* teach its rule from nothing. Somebody who's too early sees that they are, and sees the way out. Somebody very late is quick, and finds something new.
- **A reason to go there, seen from here.** In every open room something in the distance makes a person say "what's *that*?", and it's a real place.
- **Up and down.** At least three heights in any room over 20 m. Paths cross over one another, so that you see where you'll be and where you were.
- **More than one way through** wherever the hero could take a clever route: over, under, by stealth, by animal, by moving matter about. Don't build a wall to stop somebody being clever; put something small there for them instead.
- **Three things to notice**, one of them nothing to do with you: a room was used for something, by people of a certain size, and stopped on a certain day. Things are worn where hands went.
- **The change that people will see.** Regions change after big events (`flip`), and `node tools/underloom/plan.mjs --walk` shows which rooms a player comes back through afterwards. Spend the work there. In the others the change is light, sound and who's about.
- **Three habits work everywhere** (world.md §4, "Here all along"): loose ends, standing still, knocking. Put four or so in your region with `r.habit(...)`; at least one in a room people cross often.
- **Some rooms are secrets.** 56 of the 156 aren't on the way to anything. Don't point at them; leave a clue a curious person would follow, and make the find worth it.
- **No dead air.** Every dead end has something in it. Every walk of more than eight seconds has something to do, see or be nervous about.
- **Locks are places.** Each thing that stops you looks like itself from ten metres, can be seen from the way in, and has the reward or the way on visible behind it. The same thing never stops you in one room and not in the next.
- **Shortcuts end where you'll be glad of them.** A latch opens with a noise and a view of somewhere you know.
- **Beds** are found by light and sound before they're seen: a lamp, a kettle, a lull. Nothing hunts within sight of one.
- **Falls** cost a stitch at most and put you back within ten seconds of where you slipped.
- **Shelter from the Beat** within 45 seconds everywhere on the way through, made of the place itself (under a step, in a cup, beneath a Fleece), and it reads as shelter.
- **Fair fights.** Room to see, room to move, somewhere to climb, something to use, a way out. Animals are doing something when you arrive.
- **The hero is 1.4 m tall and everything else was made for somebody much bigger.** Show it in every room: a stair tread is a wall, a teacup is a garden.

## Numbers

Standing jump 2.2 m up, 4.5 m across running, 7 m sprinting; ledge grab adds 1.3 m; wall jump 1.8 m (which walls, how high and how they are marked: [design.md](design.md) §8); dash 2.8 m; line 17 m. Build to 85% of these on main ways and 100% only for secrets. Steps up to 0.4 m are walked. Doors are 2.6 x 3. Leave 3 m of headroom where the camera has to follow. Hard limits: 60,000
triangles, 16 draws, 12 moving solids, 14 animals. Most rooms want half of that.

Every page item has a `room` line in `story/pages.ts`: what must be true in the room where it is found. Every person comes from `person(r, id, r.mark(id))` in `story/index.ts`, whose header also
explains `scene`, `hand` (the four Hands' words round their fights) and `ending`. The plan's `stands` lists the marks your shape must have for them: `person` puts them there only when the story says so, so the spot has to look right empty too. Sounds are played by name even if they don't exist yet; tell `audio`.

## Done means

- `plan.mjs --space` and `room.mjs <region>` are clean, and a check in `tools/underloom/checks/<region>.js` drives the real hero door to door along the main way with the right stitches, takes every item, sets every event, and dies and comes back once. In parts under 90 seconds.
- No seam you can see through, no floor that flickers, no thread of light under a wall, no place you can fall out of or get stuck in (try to: push into every corner).
- 60 frames a second worth of cost: the room check's budget lines are green.
- Two pictures per room looked at critically at the game's own camera, and the weak ones redone.
- The page the owner follows has the region's best four pictures.

## Learned building the Thrums

What eighteen rooms taught, most of it the slow way. The code is in `world/regions/thrums/`; `bits.ts` and `dress.ts` are worth stealing from.

- **All rooms standing before any is dressed.** With every room plain, one walk from end to end finds what eighteen finished pictures hide: a door you can't reach, a drop that takes you nowhere, two rooms that are the same room.
- **Ask of each room what it is packed with.** Shut rooms looked alike until each had one stuff for walls (rag bales, straw, quay stone, rope, tar, hemp, iron) and a palette whose `ground` is that stuff's own colour, because indoors `ground` is what the walls throw back. One stuff, one colour, one big thing. A second idea made every one of them worse.
- **Fog indoors is darker than the wall in front of it, and starts late.** 30 to 340 m here. Pale fog at 15 m turns any room into the same room.
- **Tear a hole on the side of the sun.** `torn()` in `dress.ts` cuts the wall, lets the outside and the day in, hangs loose ends in it and leaves a mark for a bar of light. The sun is in the south west and low, so holes in the north and east light nothing. Put it where the ray ends on the thing the room is about, and look up which doors that wall has first.
- **A thing hung beats a thing standing.** Cables from beam to beam with cloth, cords and lamps under them make a wood out of a corridor for 6,000 triangles, and nobody walks into it.
- **Edges 0.6 m thick, with something lashed under them.** `planks()` and `shelf()` do it. A thin floor seen from below is a card, whatever is painted on it. `pink.mjs` finds them.
- **At a crossroads, put some of the far end at the mouth of each road.** Rings before the Weights, white cloth before the Drifts, each with a lamp and a now-and-then sound of its own colour. It has to be 10 m tall to be seen across a shaft of 48. No signposts were needed.
- **Shelves for people: 2.2 m up, at most 1.6 m across.** The hero can do more, and a person does it on the third try, which is twice too many.
- **Cords through a floor are a cage.** Things hung from above end at the underside of whatever passes over them, not at the ceiling.
- **Sixteen textures go quickly.** `frame()` takes two, lamps one, a teacup two. Use the wall's own stuff again for what hangs from the ceiling and frames the hole.
- **Light a room for what it is like to stand in it, at the game's own camera.** The quick picture of `room.mjs` is right about shape and far too kind about darkness.
