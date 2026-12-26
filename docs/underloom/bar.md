# The bar

The owner, 25 December: "Nothing should really feel 'good enough'. Our bar should be excellence in achieving our aspirational aesthetic and dramaturgy. The game should be able to stand alongside games like Queen's Domain and Metroid Prime. Our vistas should inspire awe and never look janky or betray the art style. Enemies and routes should feel intentionally designed, so the player is always being led in a dance with the designer, in both quiet and high action moments."

This page outranks every other plan for how good something has to be. A room goes through three states, and only the last one is finished:

1. **It stands.** It loads, it can be walked, nothing is broken.
2. **It dances.** It has a score (below), and playing it feels like the score says.
3. **It sings.** Somebody who didn't make it has looked at it through the game's own camera, played it, and had nothing left to ask for.

Never write "done" for the first two. Fewer rooms that sing are worth more than many that stand: say so if a room should be cut, or joined to its neighbour.

## 1. The picture

**The look, chosen by the owner on 26 December from [side by sides](score/look/side-by-side.jpg): "Soft, with loud accents."** Judge every picture beside the left column of that sheet, not against a list. Those are their words; what follows is how the last lead reads them, to be corrected by the first frames you show them:

- **Soft is the world.** The town's way: quiet sheets, one family of colour to a view, haze with depth in it, warm lamps. Walls, ground, roofs and everything far are soft, in every region.
- **Loud is an event.** Strong patchwork, stripes and full colour only on what is made of cloth and deserves a look: a wall of the Heap, banners and awnings, somebody's coat, a great creature, a feast day, a corner of Mothwood. One such thing in a view, never on the far country, and never beside another.
- **A loud thing says "look here"**, so it stands where the way goes, or where there's something to find. If it would be as good in grey, it isn't an accent, it's noise.
- **Yellow is the scarf, warm white the lamps, red danger.** Loud cloth keeps clear of these three where they are needed to read a room.
- **Soft isn't brown porridge.** It needs a real source of light in every room and three clear groups of dark, middle and bright. Most roofed rooms are missing the first: `r.daylight()`.

**Three composed pictures for every region**: the arrival, the heart, the look back. Each belongs to a spot on the route and to the game's own camera behind the hero. A view that needs a special camera doesn't count.

What a composed picture has:
- **One great object**, which nobody could mistake for another place's, and which you will later stand on, in or under.
- **Three depths**: something near that frames, a middle that the way runs through, a far that is truly far. What is far is a real place of ours.
- **Scale you can feel**: a lit window, a person, a stair, a boot, next to the thing that dwarfs them.
- **One light with a direction**, three clear groups of dark, middle and bright, and one accent colour, spent in one place. Shrunk to 160 pixels wide and made grey, it still reads.
- **The way on is in it**, by line, light or movement, never by a sign. So is one thing you want and can't get to yet.
- **It is come upon.** Tight before wide, dark before light, a corner before a view. The hero walks out into it; they don't spawn in it.

**No boxes.** If you can count four walls, a floor and a lid from the door, the room isn't composed yet. Rooms are the insides of things, or the gaps between things: bent, stepped, leaning, cut open, overgrown, let down into one another. A ceiling is as much a place as a floor.

**No platforms.** Everything one stands on is something first: a shelf, a crane, a roof, a pew, a root. It has a job, and one can see what bears it. Boards on strings in the middle of a hall are platforms, however good the string.

**Never, anywhere:** flicker; seams, gaps or bare background; things that hang from nothing or stand in one another; stretched or visibly repeating texture, or texels of another size than next door's; anything larger than a house front left bare; a glow without a lamp; the far view changing while you look at it; the camera in a wall; a hero one has to look for. One of these spoils the best picture, so they are looked for first.

## 2. The dance

The designer leads. The player should feel free at every step, and find afterwards that every step was met. So every room has a **score**, written before it is dressed, six lines in `docs/underloom/score/<region>.md`:

- **Enter**: what one sees in the first two seconds, standing still in the door.
- **Question**: what it makes one want or wonder.
- **Steps**: what one does, in order, and in what rhythm (quick, quick, slow).
- **Turn**: the moment it changes: something moves, opens, wakes, is seen from the other side.
- **Rest**: where one breathes, and what the quiet gives to whoever stays.
- **Leave**: the pull onward, and what the room looks like over one's shoulder, now that one knows it.

A room without a turn is a passage: keep it short, make it the breath before the next, and say so in the score.

**Phrases.** Four to six rooms make a phrase: an invitation, a development, a twist, a height, a rest. No two loud rooms in a row, no two quiet ones that are quiet in the same way. Because the player chooses the order, a phrase has to work from either end; the score says what it is like the other way round.

**Coming back** is a new dance: with a new stitch the same room has another line through it, faster and higher, visible the first time and unreachable.

## 3. Who one meets

An encounter is an animal, a place, and something in that place which matters to both. If the animal could be moved to another room without anybody noticing, it isn't one yet.
- **A reason in one sentence**: "this Teasel is here so that one learns that they lose interest behind felt."
- **The first of a kind is seen before it sees you**, busy with its own life, from somewhere safe. The second asks for what the first taught. The third comes together with something: another animal, a machine, the height, the dark.
- **One can read it**: every threat has a shape and a sound before it has an effect, on the Beat, and long enough for somebody who meets it cold. The answer has been possible before it is necessary.
- **The ground is part of the step**: where it comes from, where you'd fall back to, what is worth climbing, where it won't follow, what you could set off.
- **There is a loud answer and a quiet one**, and they are both fun.
- **It has a curve**: it doesn't go on once the idea is used up.
- **Staged once, then alive.** The first visit is staged: who is where, doing what, when the door opens. After that the living world has them, and the haunts and foods are placed so that it tends to make good scenes by itself.

## 4. Quiet

A quiet room is made with the same care as a fight, or it is only an empty one. One sound that belongs to it. One small living thing that minds you being there. One thing to do with one's hands for no reward. A place to sit with the best view in the house. Then nothing else.

## 5. Signing off

1. The builder plays it with the real hero and takes four pictures through the game's camera, unposed: enter, turn, rest, leave. They write down themselves what is weakest, and mend that first.
2. `look` judges the pictures and `architect` the score and the walk. Neither may have built the room. The answer is yes, or exactly what to change. "Fine", "works" and "good enough" are not answers.
3. The test for a picture: put it in a row with Metroid Prime, Queen's Domain and Ringwyrm at the same size. If one would skip ours, it goes back.
4. Only the coordinator tells the owner that something is finished, and only with both names on it.

Everything is kept while it gets better: change what is there rather than beginning again, and never break a way that has been walked. Performance is part of the picture: a view that stutters isn't awe.
