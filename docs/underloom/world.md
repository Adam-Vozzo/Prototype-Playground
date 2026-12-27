# Underloom: the world

The design of the full game. The rooms, doors, items and events themselves are data in `src/prototypes/underloom/world/plan/*.ts`: each region file opens with
its rule, history, mood and flip, and every room has its idea in a sentence. Read your region's file as closely as this one. `node tools/underloom/plan.mjs`
plays the plan; run it after any change. Research behind the numbers: `docs/underloom/research/`. How rooms are built: [engine.md](engine.md).

## 1. The idea in one breath

You are leftover thread that somebody could not bear to waste. The world is a cloth on a stopped loom; four old officials stopped it, because a finished
cloth is cut. The thing that kills you every ten minutes is the loom trying to finish. Everyone you like is woven into it, and you are not.

**What it is about:** things end, and whether that is a tragedy depends on who gets a say. Nobody in it is evil. Mr Snell is right, and so are the people who stopped him.

## 2. What happened (the player learns this in about this order)

1. The Beat presses the same unfinished row over and over. The cloth is wearing through. A dropped stitch is climbing towards Selvage. *(hour 0-1)*
2. The stitch did not drop. It was cut. *(the Run, any time from hour 2)*
3. The Toll is not a threat. The Provost rings it so that people have time to hide. It was all they could do. *(Harness)*
4. A finished cloth is cut off, rolled up and put away, with everybody in it. The four Hands of the loom saw the last card coming and each put in a **stay**:
   the Dyer let the fires down, the Provost forbade the strings, the Treadler drowned the pedals, the Reader stopped reading. *(any order, from hour 3; some people will have freed one before they know what it is)*
5. The one cutting stays is **Mr Snell, the Finisher**, whose job this is, and who has waited eleven generations with great patience. *(met in four regions first)*
6. The long even hills on the southern horizon, that you have been looking at since you first came out into the light, are **the other cloths**. Finished, rolled, laid side by side, and grassed over. *(nobody says it; the Roll makes it plain, and a brave wanderer can work it out in hour three)*
7. There is no card for Ravel. They were made by Mother Oakum from the *thrums*, the ends left when the last cloth was cut. Belonging to no pattern is why
   they can Unpick. *(the Blanks, then the Roll)*
8. All four stays are out, and the loom still has not moved, because Ravel has been holding the dropped stitch since the Run: the saffron thread round the
   left wrist, visible on the model from `#caught` on. The fifth stay is you. *(the Core)*
9. You let go. The loom takes one step. The sun moves by a hand, and beside every shadow in the world there is a strip of ground that has never been faded. You go up to the Reed to decide.

**Settled while writing** (shown, or answered if asked; the ones marked · are never said aloud):
- Snell cut the stitch, and says so if asked. One row was wearing through under everybody; one clean cut climbing towards the town would make the Hands let go. He hadn't reckoned on you.
- You pull the stays in good faith: after `#caught`, or after the first Hand if you get to one sooner ("something let go. I felt it in the floor. Where *were* you?"), Quillon works out that the loom is stuck in four places and beats one row because of it. Free them and the Beat stops. Each Hand then tells you what that means. You have been doing Snell's work.
- Each Hand punishes itself for a harm that didn't happen, and the proof lies in its own region: Murrey's street all walked out (a note on the blue door, `dye.tidemark`); the Provost's bell saved Elsie, the dog and the Hoopers (a complaint stuffed in a bell, `harness.stopped`); the Treadler's
  families left by the wheel and one flower lived (`treadles.lowroad`); the Reader let people off and hid it from itself (`cards.misfile`). Bringing the proof back is what forgiving is. You can also say no.
- · The mistake in the first cloth is Oakum: the child ran out of room and put the house on the tortoise. She has been through every cutting, picking up the ends.
- · The lodger under Selvage who counts everyone in is the ninth thrum, who had the hat before you.
- Farthing went because it was one coat for three. The Three deny it because they're ashamed.
- Snell's bench is in `dye.dryingloft`; his umbrella is in `treadles.chapel`, under water, keeping the water off.
- The tie-off isn't hidden. At the last row you see the corners nobody is holding, and can walk back through the shed to Selvage and fetch them. Wray stays once you've brought her sixth Fleece down; Pim once he's off the Crown.

**Every page has a `room` line** in `story/pages.ts` saying what must be true in the room it's found in. Build it so.

**Endings** (in `reed.hook`): **Hold** it: Ravel becomes the last stay, a bell on a thread over the square; nothing ends, or grows up. **Finish** it: Snell cuts, kindly; the
cloth is rolled; in the sweepings something with a bell on its head sits up. **Tie off** (needs Farthing home, all four Hands forgiven, and Pim, Madder and Wray in Selvage): everyone
holds an end, Ravel ties the edge, the whole cloth is taken down *uncut* and hung out of doors. First wind. First weather in Selvage. Credits over washing on a line.

**Opening:** ten seconds of dark and a bell; then a town drawn on undyed linen, in white mist: Selvage, which nobody has coloured in yet and which nobody names. One key, no explanation, and half a minute to a minute of flying from bell to bell, four tunes of them, each answered by one great low bell, after which the mist gives up a little more of the town: down its street under the washing, through the eye of the great heddle, back between the spokes of the great wheel with the whole town in it, home over the toll arch to the square, where it always ends. Whoever stands about is picked up by the thread; whoever falls under the town or flies out of it is taken by the white and given back before the next bell; and after 48 seconds the last bells ring by themselves. The only colours are Ravel's scarf, the thread and the bells, and there is somebody in grey, very small at the far end of the square, before the gate. The thread is snipped off, the drawing comes undone with it, line by line, and there is the dark. The tall figure with folded
hands says "I am so sorry. Would you mind?" You wake in the Heap with nothing but a Nib trying your boot on. In town Oakum asks who cut you, and that is how he gets a name.

**The first hour, and where people stop playing.** Not at the first boss (about 5 in 100, on Steam's own figures for *Hollow Knight* and *Dark Souls*) but on the way to the next goal after it, where those two and *Tunic* lose up to a quarter. So:
- **0:00-0:24, the Heap to the Snarl.** Something funny or beautiful within a minute. A very small Tangle before the big one. The first Toll is under a minute long, and you see it from somewhere safe.
- **0:33, Selvage.** Three people, three worries, three places you can see from where they're standing; about them and not about the world; none of them says "first". **Quillon**: a dropped stitch is climbing the cloth, up past the Creel, and somebody ought to be up there with a hook. **A cold stove
  and an empty peg**: no wool has come up the lit road from the Drifts since the wind got up. **The Ha'penny Three**, who have not lost anybody, have laid four cups; Farthing went after a light that bowed, towards Mothwood. And under the Weights there are some loose boards that nobody mentions. You may leave at once, any way you like.
- **0:46-2:00, down or up again, to the first new stitch.** Whatever is too hard for now looks like *later* from outside, is met where you can see it coming, and has a way out in plain view. Nothing new to *do* for more than half an hour is a mistake, so each of the four ways has something within
  ten minutes: Fleeces, the wind and Wray; the lamp that bows and the grubs; forty Quills in a queue and a reacher's pole; black water with lamps lit under it.

## 3. The stack

North is what has not been woven yet, south is what has. East is the mill that fed the loom, west is what was neglected. Up is dry, bright and high-pitched; down is wet, dark and low.

```
   y 300            [ CROWN ]  weather, the Weathercock (landmark: top)
     240  [ CARDS ]     |
     180      |    [ HARNESS ]        [ REED ]   hangs from the Crown, beats in front of everything
      60  [ CREEL ]     |                 |
       0      |    [ SELVAGE ]   still heddle (landmark: middle)
     -30      |     [ THRUMS ]  [ DRIFTS ] east     [ MOTHWOOD ] west
    -130                |       [ DYEWORKS ] east   [ ROLL ] south, under the Reed
    -250          [ TREADLES ]  the lamps under water (landmark: bottom)
        north <---------------------------------> south
```

### What holds it up

**One valley, one machine.** The owner's two notes, which are one note: it must never look like platforms floating in the sky, *and* it needn't be under a roof. "I just mean places need to feel grounded in the world." So: solid ground that goes on, and sky over it. A player should be able to draw this section from memory
after ten hours.

A river gorge runs north to south, some 570 m from side to side, and a loom stands in it as a mill stands over its stream. A brick mill was built round the loom. Most of that has come down: what stands is a north wall against the cliff, a stack of works on the east bank, a chimney or five, piers, arches and
trusses with ivy on them. The rest is grass, wool, trees made of linen, and water. It is late afternoon. It has been late afternoon for eleven generations.

- **The land.** *North*, a cliff, and beyond it the country that hasn't been woven yet: bleached, bare, the colour of canvas, then only white haze. *East*, terraces of brick works one above another up the bank, the Dyeworks dug in under the Drifts. *West*, a long slope of folded linen that has gone to wood. *Bottom*, a lake, where the
  Treadler let the river in. *South* the valley opens, the Roll lies across its mouth like a hill, and behind it stand the Downs: long, even, rounded hills in rows, each a little greener and softer than the last, to the horizon. Quillon has a theory about the Downs. It's wrong.
- **The loom.** Four Posts of black oak strapped with iron, from the rock of the river bed to far above the rim, and the great beams between them, let into the cliff and the works. A Post passes through or beside rooms of several regions and is always the same Post: same grain, same straps, and white numerals painted
  up it, one every ten metres, that say how high you are.
- **The Warp** is the threads: thousands of them, from the Creel in the north, over Selvage, through the Harness and the Reed, to the last row in the south. Wherever you can look up in the middle of the world you see it ruled across the sky, and it always runs north to south. It is the compass.
- **The Cloth** comes down from that last row, over the breast beam and round the Roll.
- **The sky stopped too.** One sky for everybody, warm and low in the south-west, clouds in combed rows that don't move. Things have been in the same light so long that they've faded everywhere but in the shadows. In the Crown alone there is weather. After `#row` the sun has gone on by one hand and the clouds with it.
- **Outdoors and indoors take turns.** Out: Selvage, the Drifts' fields and yards, Mothwood, the Treadles' shore and lake, the Creel's outer racks, most of the Thrums, the Crown, the Reed. In: the mill's working floors, the Dyeworks, the Harness's offices, the Cards, drains, cellars, hollow knots, the inside of the Roll. No more than three rooms of
  either without a taste of the other: a window, a hole in a wall, a yard. Coming out into the light after ten minutes of cellars is one of the best things a place can do, and so is getting in out of the wind.

| Region | What it is a part of, and what bears it | Above you | Below you |
| --- | --- | --- | --- |
| Selvage | A town built on a stopped shuttle: a wooden hull as long as a street, lying across the loom's joists in the middle of the valley like a boat on a slip, moored to one still heddle | Sky, ruled with the Warp; the Harness | Keel, mooring ropes, joists, cellars, then the Thrums |
| Thrums | The cut ends hanging under the town, a green forest upside down in the gorge. **Every cord is tied to the loom's joists or the shuttle's keel.** Roads are bundles lashed along cables slung from Post to Post and from bank to bank; halls are hollow knots, stairwells, the bays between beams. Daylight comes in from the sides, between the cords | The underside of Selvage: the hull's ribs and keel, joists, cellar floors, drains, washing, lit cracks between boards | Ends tapering away, then the lake with its lamps; the banks either side |
| Drifts | The carding mill, on the upper terraces of the east bank. Its fields are yards and factory floors under metres of settled lint, some with no roof left; its hills are buried machines | White sky, chimneys, trusses with panes missing | Ground: boards or cobbles under the wool, then the Dyeworks' warmth |
| Dyeworks | Brick vats and vaults dug into the east bank under the Drifts, with drying lofts and yards open to the gorge | Vaults, and the Drifts' floor steaming | Drains, running west into the lake |
| Treadles | The bottom of the valley, flooded: a lake with a street under it. Pedals as long as roads, on one axle between the Posts, piers and landing stages at the edge | The underside of everything, green, with sky at the sides | The river bed |
| Creel | Racks for the bobbins the Warp comes from, storey on storey up the one wall of the mill that still stands, with the cliff behind it, open to the south and the sun | The Cards | Selvage's roofs, the Drifts, the lake far down |
| Cards | The reading gallery on the clifftop, half in the rock: shelves, drawers, and the chain of cards looped over the beams | Its own roof, whole, with one corner off | The Creel, straight down between leaves |
| Harness | Offices hung from the loom's top beams by the heddle strings, directly over the town, with tall windows and a great deal of air outside them | The Crown | Selvage, between your feet |
| Crown | The top of the loom, higher than the cliffs, and what's left of the mill's roof on it | Weather. The only place that has any | Everything |
| Reed | A comb as big as a cathedral front, on two sword arms from the Crown, south of the town | Its arms | The last row |
| Roll | The finished cloth wound on its beam between the two south Posts, across the mouth of the valley | The last row, the Reed's edge like a keel | The lake's outflow, and the first of the Downs |
| Mothwood | The linen store, on the terraces of the west bank: cloth folded, stacked and forgotten until it was a hillside, and then a wood | A canopy of lace and leaves, stars of light through it | Fold under fold, down to the water |

**Seven rules for every room** (where they come from, with the rooms of *Metroid Prime* and *Dark Souls* that taught us: [research/cohesion.md](research/cohesion.md))

1. **Show what bears it, both ends of it.** No floor without a beam, cable, wall, rack or ground you can follow with your eye to something fixed. No cord that just goes up into fog. Where a floor's edge shows it is at least 0.6 m thick,
   made of something (boards on joists, brick courses, a bundle lashed round), and has an underside.
2. **It is a part of something, and the something goes on.** The inside of a bobbin, a bay between joists, the top of a beam, a yard, a bank. At its edge you can see what comes next: a slope, a wall, a roof, a road, water. Sky is welcome, as much as the place deserves; **below the horizon there is never bare background**. Outdoors has
   sides as well: a bank, a hedge of cords, the wall of the next building. From an open room you see at least three *real* places at their true positions, and somewhere you haven't been yet that you'd like to go.
3. **Something under you, always**, and a drop has a bottom you can make out: roofs, water, nets, lamps, grass.
4. **The same thing from both sides.** Doors sit in walls a metre thick or more. Pipes, cables, Posts, drains and beams that go into a wall come out in the next room in the same place, the same size. Each region has one great object that
   runs through at least four of its rooms (`frame.ts` has them), as a wreck runs through a dozen rooms of *Metroid Prime*.
5. **A border is a walk.** Between the last room that is all yours and the first that is all theirs lie at least 40 m, or ten seconds, where materials, light and sound mix, with no straight view from end to end. So the first room each side of a
   border belongs half to the neighbour. The loudest steady sound of a place is heard in the room before it.
6. **You can tell the way home**: by the Warp, the numbers on a Post, the sun (south-west, always), or Selvage itself.

7. **It shows its use.** In one line: what was made, kept or carried here, how it came in, how it left. Two things in the room show it, and one is worn by it.

**The test:** show a picture of the room to somebody who knows nothing. Can they say what holds the ground up, what is below it, and what kind of place it belongs to? If not, it isn't finished.

The land, the Frame, the Warp and the outsides of all twelve regions are real geometry at true positions, seen from every room that can see out: `world/land.ts`, `world/frame.ts` and `world/vistas.ts`, by `architect`; the light and the sky by `look`.

Three landmarks only, drawn on a layer fog doesn't eat (`world/vistas.ts`): the still heddle, the Weathercock, the drowned lamps. Every region also has one big silhouette of its own, seen
from where its plan's `sees` says, at its true bearing.

### Whose route is it?

The player's. (Where this comes from, and what was changed for it: [research/agency.md](research/agency.md).) The world has a shape, but no order:

- **Tight, loose, tight.** Forty-six minutes with one way on (Heap, Snarl, up into the light, the town). Then it opens: four ways from the town at once, and from hour two on, five or six places with something new in them at any moment. After all four Hands, tight again: the Roll, the row, the Reed.
- **No region is first.** Whichever way somebody came in, the first two rooms teach the place's own rule from nothing, gently.
- **Two ways into everything**, by different means, except the Reed. Two uses at least for each new stitch, in different directions, one of them back the way you came.
- **Dark, deep, loud and far instead of locked**, wherever that will do. Being too early is allowed. It looks like *later*, it has a way out in plain view, and there is something small down there for people who don't listen.
- **Name the goal, never the road.** Once you know there are four stays, four marks appear on a map that is otherwise blank there. Nobody draws a line to them.
- **Almost any fight can be missed**: the Carder, the Dowager, Tinea, the Pike, the Kite. Nothing tells you that you've missed one. The four Hands can't be, and come in any order.
- **People have errands of their own.** Pim, the Three, Wray and Snell are where they'd be, not where you'd need them.

## 4. How hard, how generous

- **A stitch of damage** by default. Two only for a blow shown in glowing red; none of those before the Drifts, and never from standing next to an animal that isn't attacking.
- **A bed** within 90 seconds of anywhere on known ground, and within 45 of any boss. Pins come back on every retry. Dying drops half your lint in a knot where you fell. Fetch it, or leave it: while you sleep the lodger under Selvage brings
  it to your bed, tied with a better knot than yours, and nobody ever says who did it. So nobody has to go back to what just killed them.
- **Every gate is seen before its key**, looks like what it is, and the Lens says in words what kind of thing would open it. You are stopped within two rooms of an entrance, never after a long walk.
- **One idea per room**: shown safely, then with a price, then turned round; the idea is in the plan. Three things to notice in every room, one of them not needed. No corridor without something in it.
- **Every fight has another way**: past it, over it, feed it, wait for it to leave, set something else on it. No main door is locked until everything is dead, bosses apart.
- Rooms emptied stay empty until the hero has slept, or for some minutes. Then who comes back depends on who is left next door.
- **Difficulty follows how many Hands are done**, by *who* turns up and what they do together, never by more hit points. A place's own nature does the rest: the Drifts, lower Creel and Mothwood's edge are kind, the Harness and Dyeworks less so, the Treadles, Cards and Crown not at all.
- Lint: about 120 an hour early, 200 in the middle, 320 late. Needs are free (beds, first map of each region from finding its board, the shuttle). Wants cost.
- If someone finds nothing new for 20 minutes, one of the people in Selvage has a rumour that names a place. Never sooner, never an arrow.

**Growing:** patches 16 (3 make a stitch of health, 5 to 10), spools 6 (thread 9 to 15), tempers 5 (Crook 5, 6, 7.5, 9, 11, 13 damage), pins 2 to 7, pockets 5 (notions worn 3 to 8), three heads for the Crook, 10 stitches.
A patch, spool or temper always comes with a small ceremony: you sit, and sew.

**Here all along.** Three habits work everywhere from the first minute. Nobody explains them, each is shown once in passing in the Thrums, and most people will find the second or third time that they have been walking past them for hours.
1. **Loose ends.** A saffron thread's end sticking out of something that isn't saffron. Pull it (the use key, or strike it).
2. **Standing still.** Do nothing for one whole phrase of the music where the draught moves your scarf the wrong way, and whoever was waiting for you to go comes out.
3. **Knocking.** Things that are hollow answer one note lower. Strike them twice.
About fifty in all, four or so a region, most of them a small scene, a view or a short cut, some a patch or a page, never something you need. One in five sits in a room everyone crosses many times.

**The shape of the hours.** The story in about 10 to 12, and nearly twice that to see it all, as in Tunic or Dishonored. The planning script guesses 14:30 for a curious first time; it doesn't count dying or being lost, and it may be generous about how long people look at a room.
So hours never come from walking, waiting or gathering. They come from fights worth a second dance, things that were there all along, and people who have changed when you call again.

## 5. Who lives where

Two animals almost everywhere (Nib, Snips). The rest belong somewhere. Species and counts per room are in the plan's `life`.
Nobody is a health bar with legs: each has something it wants, something it fears, something it does that you can use, and one thing worth telling a friend.

| Species | Size, body | What it is | Use it | Eats / feared by |
| --- | --- | --- | --- | --- |
| **Nib** | 0.35 hopper | Lint-grazing prey in worried herds. Coat takes the region's colour. | carry, feed, follow | lint / nearly everyone |
| **Shuttlejaw** | 2.4 crawler | The hunter of the middle storeys. | lead it into others | Nibs, you / Beadles, fire |
| **Snips** | 1.0 flier | Cuts lines, steals shiny things. | throw it something | - / Shears |
| **Heddle** | 6 strider | Harp on stilts, walks a round. | ride; hide under | dust |
| **Beadle** | 2.3 biped | Enforces quiet on everybody. | make it hear someone else | - |
| **Tangle** | 1-4 rooted | Looks like rope, a root or your own line. Holds what touches it until it tires. | feed it an enemy; it lets go of fire and wet | whatever touches it |
| **Fleece** | 3.5 quadruped | Hill of wool that walks before you notice. Warm. Stands in a ring in the Beat with the small ones inside, you included. | walk in its lee, sleep against it | lint / Ermine |
| **Teasel** | 0.8 roller | A burr with a face in it. Curls and rolls downhill at what startles it, sticks to anything woolly. | roll it at things | seeds |
| **Ermine** | 2.2 crawler | White Shuttlejaw that swims *under* lint by feel. Can't find what stands still. No good on hard floor. | stand still; lure it onto boards | Fleece calves, Nibs / hard floors, fire |
| **Quill** | 0.5-1.5 crab | Hermit in a bobbin. Always wants the next size up; will queue for it. | roll one; trade houses | crumbs / Shears |
| **Spinner** | 1.6 eight legs | Lays lines you can walk and swing on, and feels you do it. Mends what is cut. | use her web; cut it to call her | Snips, moths / fire |
| **Shears** | 2.6 flier | The Dowager's daughters. Pick up what dangles and drop it from high. | get carried | Quills, Snips |
| **Mordant** | 1.1 crawler | Newt that wears the vat it slept in: red spits fire, blue shocks, yellow slicks. Rinse one and it is embarrassed. | bring it the wrong colour | Kermes / Tangle |
| **Kermes** | 0.3 rooted | Round red mites that sit still for years. Food, dye, and a smell that calls Mordants. | throw as bait | the wall / Mordants |
| **Scald** | 1.4 drifter | Balloon of hot breath. Rises, bursts, rains. Harmless if you let it be. | ride; pop over a fire | steam |
| **Grub** | 0.6-1.4 case-worm | Builds a house from whatever is about, and that is its armour: buttons, bone, *your pins*. | leave it something to build with | cloth / Tatters farm it |
| **Moth** | 0.7 flier | Comes to any light and puts it out by loving it. Its dust sends things to sleep. | light something elsewhere | nothing; no mouth / Spinner |
| **Tatter** | 0.9 biped | Small people in rags of better cloth. Trade, farm, remember. Reputation needs a witness. | trade, hire, offend | mushrooms / Linkman |
| **Linkman** | 2.8 stalker | Something thin that carries a lamp for you, civilly, to where the others are. Never seen without its light. | follow it to where the bones are: that's where things are | Tatters, Nibs, you / a second light |
| **Verger** | 1.4 biped | Junior Beadle with a lamp. Sees, where Beadles hear. | dark and felt; borrow the lamp | - |
| **Chorister** | 0.3 flier | Round birds, one note each, desperate to sing. | startle for a note | dust / Snips |
| **Glim** | mote swarm | Fish that are mostly lamp. The shoal points away from trouble. | read the shoal | - / Eels |
| **Eel** | 2.4 swimmer | Hangs in the current like washing. Shocks what splashes. | feed the Pike; charge a pool | Glim / Pike |
| **Pike** | 9 crawler, swims | One to a water. You see what it is not eating go quiet first. | - | Eels, you |
| **Deckle** | 1.8 folded paper | Wolf made of offcuts. From the front it is an outline; side on, a line. Wet ruins it. | keep in front of it; rain | each other / water, fire |
| **Punch** | 1.0 walker | Stamps where the card says, in step with every other one. Doesn't know you are there. | read the card; ride | cards |
| **Kite** | 5 flier | Cloth ray with a string nobody is holding. Take the string. | hang on | Filaments |
| **Filament** | mote | A bit of lightning looking for somewhere to land. | earth it with a pin | - / Kites |
| **Bristletail** | 1.0 case-worm, bare | Silverfish. Eats history, slowly, tidily. Eats Rubbings too, which is terrible to see. | lead it to a sewn door's threads | cloth / light |
| **Rubbing** | 1.7 flat | A woven person. Moves only behind you. Some want to stop you; most want to be asked to dance. | the Lens holds them still | - / Bristletail |

**Every region's web has** something that grows, a grazer, a swarm, a hunter, an ambusher, a cleaner-up, and something big that ignores you. One animal can be two.
**Lineage:** where you keep killing, something worse moves in; where you spare or feed, something kinder. Quillon notices, and so do Tatters.

## 6. People

Prose rules from [design.md](design.md) §4 hold: a plain fact, then an odd one. Say less than you know. Jokes are dry and never at the expense of someone sad. Nobody explains the plot; they mention it.

| Who | Where they go | What happens to them |
| --- | --- | --- |
| **Farthing**, a Nib with a notch in the brim | leads you through the Thrums; sulks if you eat Nibs in front of them; vanishes at the Fringe; under a cup in Mothwood | the Ha'penny Three's missing fourth, which the Three deny having. Home makes them a Penny. |
| **Mother Oakum** | Selvage, always | made you. Has never said. Knows you know, after the Roll, and puts out a second bowl. |
| **Quillon Tace** | Selvage, Creel, Cards | wants to have read everything. Gets to. Stays in the Cards to read to the Reader. The loft is empty; the spectacles are left for you. |
| **Sexton Hob** | the gate, then the Harness refectory, then the Provost's court | left the office over the silence. Goes back to ring the Toll himself, better. |
| **The Ha'penny Three** | a stall in every region, in a new disguise each time, same coat | down to two in Mothwood, up to four after. |
| **Teasel Wray** | the Drifts; Selvage after `#carder` | combs, herds, says what she thinks. Will not leave without the last Fleece. |
| **Pim Latchet** | Creel, Harness, the drowned square, Crown | steeplejack, brave out loud. Always one ledge past what he can do. In the Crown he can't go up or down, and tells you why. Come back with him or don't. (he/him) |
| **Madder** | the Dyeworks; Selvage after `#dyer` | has no colour. Becomes all of them, badly, on the awnings, then properly. |
| **Mr Snell**, the Finisher | seen across a gap at the Run; Harness confessional; a bench in the Dyeworks; the Treadles, holding an umbrella; his office; the Fell | courteous, tired, exact. Never lies to you. Offers you tea and means it. |
| **The Hands**: Master Murrey, the Provost, the Treadler, the Reader | their rooms | each beaten, or talked to, or both. Forgiving them (a choice after, from something you found in their region) matters at the end. |

**Selvage changes eight times:** 1 `#arrived` a thread runs loose across the square. 2 `#carder` Wray and Fleeces on the green; wool on the railings. 3 `#caught` bunting, a repaired crack with your
stitch in it, the hoist running. 4 `#dyer` coloured awnings. 5 `#provost` singing from above at dusk; the choristers nest on the thimble roof. 6 `#treadler` the shuttle runs, and the wash floods the
square: dark stoves, boats, everyone upstairs; Pim fixes the drain if fetched. 7 `#farthing` a fourth hat on the coat. 8 `#row` the town hangs four degrees out of true, the bunting points, Quillon's and Hob's places are empty, and everyone is packing, and nobody goes.

**The shuttle** (after `#treadler`, hour 8-11): stops at Selvage, Fringe, Counting House, Mixing Floor, Moon Room, Mooring Head. You board it on foot and look out of the window. After `#row` it goes by itself,
one stop every Beat, whoever is aboard: the quickest way to see what one row changed.

**Commissions** (20, on the board; none asks for more than five of a thing; none hides a stitch): each changes something you can see, is about somebody
whose life has moved on when you come back, and goes by way of at least one room that has changed since you were there (`flip`). Never a gather job, a long way back or a wait.

## 7. Bosses

Each uses its region's rule and is beatable with that region's stitch. Tells are shape and sound before colour. Two or three phases, each a new sentence and not more of the last. Fifteen seconds from the bed to the fight, no second cutscene.
Those marked ◇ can end without killing.

Snarl · Carder · Dowager Shears ◇ · Master Murrey ◇ · Dam Tinea ◇ · the Provost ◇ · Old Pike (optional) ◇ · the Treadler ◇ · the Reader ◇ · the Old Kite ◇ · Mr Snell. What each does is in its event in the plan.
**Asked for again.** Once all four stays are out, the Dowager and the Hands have nothing left to guard. Look in on any of them and they ask, politely, whether you'd care to: same room, the bed next door,
a new idea each, for pleasure, and never pressed. The prize is a knot, worn on the smock; the last row has a use for every knot you know. It is the best fighting in the game, and nobody need see it.

Smaller set fights: Jaw Run, White Den, Washing Day, Vergers' Walk, Deckle Yard, the Long Dance, the Batten.

## 8. Looks

Style rules in [research-art.md](research-art.md). One hue family per place, fog does the work, shadows keep the hue, 32-48 texels a metre, one flat mega-silhouette per vista. The palettes are in `areas/palettes.ts`:

| | Fog / light | Accent | Shapes that belong here only |
| --- | --- | --- | --- |
| Thrums | deep green, light from above | rust | cords, tassels, plumb-bobs, teacups |
| Drifts | white to lilac | tan wool | soft banks, chimney tops, combs, coat hooks |
| Creel | amber, dust in shafts | oxblood thread | racks, bobbins, spindles, tally marks |
| Dyeworks | black, lit from the floor | red, blue, yellow | vats, gutters, hung bolts, tidemarks, brick |
| Mothwood | blue-black, small cold lights | mushroom orange | folds, lace holes, buttons, cases |
| Harness | bone and pale gold | grey felt | strings, tall windows, bells, slippers |
| Treadles | green-black to teal | lamp yellow | cranks, chocks, rivets, pews |
| Cards | sepia black, white dots | red sealing wax | card edges, drawers, punched light |
| Crown | slate and clean white | copper green | gutters, masts, slates, rope |
| Roll | warm brown, gilt | faded rose | woven figures, seams, carpet |
| Reed | iron and glare | saffron | teeth, threads, nothing else |

## 9. Sound

Every region: a bed, a small life layer, two music layers that come and go, and a hunted layer on top, driven by real pursuit. **The Drifts and the Roll have no hunted music at all.** Down is low, up is high: the same six-note
Selvage tune is hidden in every region's music at that region's pitch, and complete only in the last scene. Silence before a boss.
