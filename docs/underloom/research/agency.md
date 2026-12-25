# Whose route is it?

What [The World Design of Hollow Knight](https://www.youtube.com/watch?v=7ITtPPE-pXE) (Game Maker's Toolkit, *Boss Keys*, 39:46) teaches about letting the player choose the way, and what it changed in Underloom. The owner sent it with this note:
"The route through the game is dictated by the player's own curiosity and sense of adventure." Times are minutes and seconds in the video. Read from its whole transcript; the drawn maps in it haven't been looked at. Its
sequel, [the essay on *Silksong*](https://gmtk.substack.com/p/the-world-design-of-hollow-knight), has been read in full as well and is marked **S**.

## What the video says

1. **A guided start, then the hand lets go.** The first hours of *Hollow Knight* are close to a line: a blast, a dash, a wall climb, each just past the last. Then "this is the point where they let go" (6:28). With the wall climb, seven places open at once (7:21-8:09). The makers planned a plain
   line first and let it "break apart, branch out and wind around itself as the world grew" (8:09).
2. **When there's something everywhere, nobody has to be led.** "If there are loads of different things to find all over the map, the player will likely stumble upon something important, no matter which direction they take" (8:55).
3. **Two real uses for each new thing, not one.** Most games in this family give a new ability one lock that matters and ten that don't; miss the one and you're stuck. Here the dash leads on in two places (13:40-14:32). Two instead of one "dramatically increases your chances".
4. **Many ways into the places that matter.** Four into the eastern City, four into the Resting Grounds with four different abilities, two into the Peak (10:30-15:25). Every place but one touches at least two others (27:29). That's how the most important room in the game needs no arrow: you find it by
   "accident", and it feels like yours (15:25).
5. **A gate can be a warning instead of a wall.** A pitch-dark room at the very start can be walked through by anyone brave or rich enough (11:16-12:06). It turns most people round and stops nobody.
6. **Locking the door behind you is a bluff.** The City shuts its gates on you as if there were one way on. There are four (9:44-12:06).
7. **A taste of the next place.** One room in each place wears its neighbour's leaves or crystals, so that you remember it when you can go there (4:49).
8. **Name the goal, never the road.** Three masks are drawn on an empty map "floating in an unhelpful sea of black" (16:19). It says what, and roughly where, and nothing about how. The makers avoid signposts for the sake of "players who, through initially being lost, find their own ways and begin to learn the layout of the kingdom on a
   much more personal level" (15:25).
9. **Things found out of order on purpose.** "We wanted players to feel like their journey through the kingdom was their own, and part of that was removing barriers or opening paths to allow acquiring items or powers 'out of order'" (19:33). They placed animals to bounce off so that clever people could skip things (18:39).
10. **Most of it is optional, and that is what makes it a world.** Over 30 bosses, of which you meet 10 to 15 (22:43). "Just having it there, out of sight from most players, makes the world more truly alive" (21:58). The reward behind it has to be worth it (25:04).
11. **Others are on their own adventures.** Cloth, Quirrel and Tiso turn up where they like. "Less like the game revolves entirely around the player" (25:55). One can be missed for good, and that's allowed (26:42).
12. **If two places touch, join them.** "When Deepnest grew tall enough that the top of it was brushing against the bottom of the Queen's Gardens, we added a connection between them" (28:20).
13. **One way at first, both ways after.** Hard the first time, quick for ever after (28:20-29:55).
14. **A blank map, then a sketch, then a drawing** (31:34-33:59). A new place should be frightening because you don't know how big it is.

**What he doesn't like**, and we shouldn't copy: dropping your money where you died, which drags you back to the thing that killed you when the game would like you to go elsewhere (25:04, and again in **S**). A true ending with a single hidden way in, that he needed a walkthrough for (36:28). Changes to an old place that only make it slower to
cross (30:40). And what the freedom costs: the pleasure of a knot coming undone one lock at a time is mostly gone (37:18).

**What *Silksong* adds (S):** tight and loose by turns, "like a concertina", so that it never stays on one note. An ability you can reach by two roads doubles the chance of finding it by wandering. Its first act is hard for a plain reason, that there's nothing to find that would help. And all the optional things are what makes
each person's game their own.

## Where our plan stood, and where it stands now

`node tools/underloom/plan/wander.mjs` sends 300 players through the plan. Each goes where they fancy: near things are likelier, nothing is certain, and half the secrets get noticed. They don't die, get lost or listen to anyone, so it measures the *plan*, not people.

| | Before | After |
| --- | --- | --- |
| Different orders the twelve places were first entered in | 64 | 207 |
| Different orders the ten stitches were found in | 56 | 248 |
| Places with something new in reach, 1:00 to 2:00 | 1 or 2 | 3 to 5 |
| The same, 3:00 to 12:00 | 2 to 5 | 5 or 6 |
| The first big place after the town | the Drifts, always | Creel 67%, Mothwood 13%, Drifts 11%, Treadles 8% |
| Anybody stuck for good | never | never |

What was done, most of it by asking less of a door:

- **From the town at 0:46, four ways to go instead of one**: the lit road to the Drifts, the rag bridges to Mothwood, a bobbin hoist up to the lower Creel, and loose boards over a hole that lets you down to the edge of the drowned Treadles, in the dark, long before you should be there.
- **Either of the first two stitches opens the rest.** Tacking (Drifts) or Ladder (Mothwood), whichever you happen on. Each opens the upper Creel, the Dyeworks and more; Ladder alone climbs to the Harness.
- **Five new doors where places already touched**: the warm wall between the Drifts' drums and the Dyeworks; an open window from the Creel's wind gap into the Harness; the well under the still heddle, which reaches the Catch Stitch without fighting the Dowager; the bobbin hoist; the hole in the Weights.
- **Fights that were walls are fights.** You can finish without the Carder, the Dowager, the Kite, Tinea or the Pike. The four Hands come in any order; the Reader no longer waits for the Provost.
- **The dark instead of a lock** on the Treadles' plank door.
- **A look at the end, early.** Once Dam Tinea wakes, her children eat through the last of the cloth round a sewn door, and the first half of the Roll can be walked in hour three by somebody who has no idea what they're looking at.

**Kept narrow on purpose:** the first 46 minutes, and everything after the loom moves. Tight, loose, tight.

## Rules for whoever builds or writes

1. **Never write "now that you've…" unless the game has checked.** Lines depend on what has happened, not on how far along somebody should be. Every person needs something to say to someone who comes "too early", and is a little impressed.
2. **No region is first.** Each has to teach its own rule from nothing, gently, in its first two rooms, whichever way you came in.
3. **Two uses at least for each new stitch within sight of where you got it**, in different directions, and one of them back the way you came.
4. **Where you're early, it looks like *later***: dark, deep, loud, and with a way out in plain view. It isn't shut.
5. **Rooms on a border wear something of the neighbour's** ([world.md](../world.md) §3, rule 5). That's the only signpost most places get.
6. **If two rooms of different places touch and it makes sense, ask for a door.** `node tools/underloom/plan/touch.mjs` lists them.
7. **Put good things off the road.** A find is a scene, a person, an animal doing something, a verb, or a view. Lint is not a find.
8. **Rooms change so that they're quicker and stranger to cross, never slower.**
