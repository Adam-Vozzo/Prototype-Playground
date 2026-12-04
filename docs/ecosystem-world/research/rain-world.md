# Research: how Rain World builds a living ecosystem and its look

Researcher notes for Ebblight. Scope: techniques and principles we can build ourselves. Nothing here is a
licence to copy characters, creatures, names, glyphs, layouts or art (see section 10).

## 0. How to read this file

Short on time: read 0.3, then sections 7 to 10. Sections 1 to 6 are the evidence, numbered so later
documents can cite them (for example "rain-world 1.4 item 21"). Section 8 is the only part that makes
proposals for Ebblight.

### 0.1 Evidence labels

Every claim carries a label so nobody mistakes a guess for a fact.

- **[Dnnn]** Developer statement by Joar Jakobsson (forum name JLJac) or James Therrien (jamesprimate) in
  the public Rain World development log, read from a community archive of that log. `nnn` is the archive
  page number (table in section 12). This is the main source of this file and it is a primary source.
- **[G]** Community reverse-engineering notes on GitHub (level colour encoding, tile format), read directly.
  Not a developer statement; may be wrong in detail. Use as evidence of *which technique* is used.
- **[W]** Wikipedia article, read directly.
- **[S]** Search-result text only: the page itself could not be opened. Wording may be a paraphrase.
- **[I]** My inference, my reading of why something works, or my proposal for Ebblight.

Quotes in quotation marks from [D] pages were checked against the raw archive text for the load-bearing
items (chunk physics, limb solver, shadow lookup, abstract simulation, vision, personality, cycle numbers)
and for most of the rest. A few short ones come from an automated summary of the same pages and may be off
by a word; check the archive page before repeating any quote outside this project. The devlog is a record
of work in progress from 2012 to 2017: a statement describes the build of that date, and the shipped game
may differ. Where I know the shipped game differs I say so.

### 0.2 What could and could not be fetched

Network access was restricted. These hosts failed to resolve: `rainworldmodding.miraheze.org` (the modding
wiki named in the task), `unity.com`, `gamedeveloper.com`, `blog.playstation.com`, `candlesign.github.io`,
`pkhead.github.io`, `rwmodding.github.io`, `coconote.app`. `web.archive.org` was refused. After that pattern
was clear I stopped trying new hosts. Everything from those sites is [S].

Fetched in full: `raw.githubusercontent.com` and `github.com` (the devlog archive's source repository, the
Rained level editor's format notes, a region-loader readme), `gist.github.com` (two community gists) and
`en.wikipedia.org`.

Not obtained at all:

1. The GDC talk "The Rain World Animation Process" (video). I have one sentence of it via a search result
   and, better, Jakobsson's own written "short version" of the talk's core from the devlog (1.4 below).
2. The modding wiki's pages on creature AI, abstract creatures, the world file and palettes. I have search
   snippets of a few and the developers' own descriptions of the same systems, which are older but richer.
3. The game's code. Nothing in this file comes from decompiled source.

If a later agent gets wider network access: watch the GDC talk and read the modding wiki's "Behavior",
"World File Format" and palette pages, then correct this file.

### 0.3 One correction to our own brief

The phrase "the animation is the simulation" is ours. I did not find it in any source. What the developers
actually say is more useful and nearly the opposite: the body is a small physics object that the AI drags
along a path, and legs and skin are added afterwards to make that motion look earned. Jakobsson: "I work
backwards... it's all fake" (1.3 item 15) and "not as procedural as you might think" (1.6 item 41). What
*is* simulated honestly is the handful of body points, and that is why hits, falls and collisions look
right. Section 1 describes the real construction.

---

## 1. Procedural animation

### 1.1 The body is a handful of physics points

1. A creature is 2 to 10 "chunks", each with a position, "and sometimes hundreds of cosmetic little details
   each with a position and velocity". "My animations are basically only positions, no image swapping."
   [D072, 21 Oct 2015]
2. Chunks move by plain Newtonian integration and collide with terrain and with each other. Connections
   between chunks are internal bonds that keep the body together. [D026, 22 Mar 2014]
3. The whole of the creature physics is two small routines, which Jakobsson posted as a tutorial
   [D058, 27 Apr 2015]:
   - Chunk update, once per tick: `pos += vel; vel *= friction; vel.y -= gravity;` then collide.
     His demonstration values were friction 0.98 and gravity 0.8 per tick. Those are tutorial numbers at
     his scale (20 px tiles), not shipped constants.
   - Bond between chunks A and B with a wanted distance: measure the error `wanted - current`, then move
     both chunks along the line between them to remove it, and add the same correction to their
     velocities. Split the correction by mass: `massFac = A.mass / (A.mass + B.mass)`; A gets
     `(1 - massFac)`, B gets `massFac`. Multiply by an elasticity factor (he used 0.8) for softness.
   - "Everything in my game is just variations and elaborations on this theme!"
4. Variations he lists in the same post: a one-sided version (only push apart when overlapping) is the
   collision between chunks; a chain of bonds is a tail or tentacle; one creature grabbing another is a
   temporary bond; locking one end to a fixed point gives a pendulum.
5. Mass ratio decides who drags whom. With masses 1000 and 2 the heavy chunk barely moves: "This is why it
   takes 700 leeches to drown a vulture". [D058]
6. Terrain collision is custom: "strictly tile based for terrain and radius/trigonometry based for
   creatures". No physics library. [D027, 29 Mar 2014]
7. The player animal is two chunks held at a fixed distance, which lets it tumble and rotate [S: Unity
   blog]. The first large predator has three body chunks; its speed is averaged across them. [D035]
8. Logic runs at a fixed 40 ticks per second. Graphics are interpolated between ticks at whatever frame
   rate the machine manages. [D072, 22 Oct 2015; D038]

### 1.2 Two layers: the game object and the cosmetic module

9. Every creature has a gameplay body (the chunks) and a separate graphics module. The graphics module owns
   tails, paws, heads, feathers, skin. It follows the chunks and never pulls back on them. It can be thrown
   away when the creature is off camera and the creature behaves identically. [D029, 12 to 13 May 2014;
   D058]
10. The camera owns the sprites, not the object: objects "just exist" and a camera that happens to be in
    the room asks them to draw. Rooms are simulated whether or not a camera is there. [D026, 22 Mar 2014]
11. Graphics modules update after all game objects, so a part glued to another object does not lag one
    frame behind at speed. [D040, 16 Oct 2014]
12. Cosmetic parts use cheaper physics than bodies: small nodes that are just pushed out of solid tiles in
    a sensible direction. It relies on node spacing being smaller than a tile so a node cannot end up on
    the far side of a wall. "It's just cosmetics." [D029]
13. The first tail: "4 little balls of physics and 13 triangles drawing a shape on top of them". Stiffness
    falls from root to tip. [D029, 15 May 2014]
14. The developer's one-sentence description of the look: points in space connected at set distances, with
    "a paper doll" built from separate parts drawn on top. [S: Game Developer summary of the GDC talk]

### 1.3 The body is driven, the legs are told to keep up

15. "None of them actually 'move with their legs' in an actual sense, rather they are just pulled along and
    then made to look like they're affected by the legs with smoke and mirrors." [D069, 1 Sep 2015]
    The method in his own words, and the clearest statement of it anywhere [D070, 28 Sep 2015]: "it's not
    a ragdoll, so it doesn't need to find balance... I work backwards - I start out with a pretty typical
    'game' movement, a thing that just swishes through the air following the A*. Then I put legs on it,
    then I make the legs seek contact with the ground. Then I make it so that when the legs are not in
    contact with the ground, the body is affected by a bit of gravity. Basically I start out with a
    movement that has nothing to do with physical correctness but which works, and then I add cosmetic
    details that makes it appear more physically correct. But it's all fake."
16. The switch between "animal in control" and "rag doll" is a counter. Each tick, if any body chunk is in
    terrain that this species can legally stand on, a counter ticks up; if none is, it resets to 0. Above a
    threshold (10 ticks in the first version, tuned per breed) the body is "in total control": chunk
    velocities are damped every tick and gravity is ignored, so the body "floats" along its path. Below the
    threshold it is an ordinary physical body that falls and can be thrown around. [D035, 13 Aug 2014]
17. The consequence he points out: hit a climbing predator and it loses footing, drops as a rag doll, then
    visibly "tries to re-adjust and find new footing". Nobody animated that. [D035]
18. Dead, stunned or unconscious is the same body with the behaviour method not called: it lies limp and
    the limbs relax. [D036, 26 Aug 2014] Limbs have their own health and go limp when hurt. [D035]

### 1.4 How limbs find footholds

This is what the GDC talk was about. Jakobsson's written short version [D080, 21 Mar 2016]:

19. Each limb tracks three points.
    - **Ideal grab position**: where the limb would like to hold if any point in space were valid. It sits
      ahead of the body along the direction of travel, because "you want to get your limbs in front of you,
      in order to pull yourself forward".
    - **Temporary grab position**: the best valid point found so far.
    - **Current grab position**: where the limb is actually holding or heading.
20. A scoring function rates any position: not on a surface means minus infinity; on a surface, the closer
    to the ideal position the higher.
21. Each tick the limb tests one random position. If it scores higher than the temporary position, the
    temporary position moves there. So "the outcome in a specific frame can only be a) not moving or b)
    moving to a better position", and over several ticks the temporary point drifts to the best reachable
    hold. One sample per tick, no search.
22. The cycle: put current on top of temporary, the limb goes there, the body moves on, and when the hold
    is too far behind the body the limb lets go and jumps to the temporary point, which has moved ahead in
    the meantime. "A cycle of grab, pull forward, release."

Refinements from the four-legged predator [D036, Aug to Sep 2014]:

23. A released limb first swings forward to catch up with the body and only then looks for a hold.
    Stopping to search made the animal look dragged.
24. While lifted, the limb searches every tick, so it converges as the body advances.
25. If the chosen hold turns out to be out of reach, a counter runs; after 15 ticks it searches again and
    accepts only holds strictly within reach. Without this, all four feet could stretch for holds and the
    animal stalled.
26. The limb that has held its grip longest is the next to let go. This stops all limbs releasing together.
27. Limbs are paired front and hind; each aims for the opposite phase of its partner.
28. Long steps matter. Short steps made the animal look less menacing. A limb should let go only when it is
    "positively too far behind". And: "if the legs are too smooth the lizard will just look like it's
    floating with the legs tapping along under it. Some unevenness to the grabbing cycles is not really a
    bad thing."
29. Feet work per pixel, the path works per tile, so the path cannot be used directly to aim feet.

Other limb types:

30. Player arms in the air: a few probes are placed at randomised positions in front of the body each tick;
    an arm moves toward any terrain a probe finds. Flailing only starts after airtime and speed pass a
    threshold, so a normal jump stays clean. [D030, 29 May 2014]
31. Tall walker: the body ray-traces downward to find grip positions; elbows are solved with "a simple
    inverse kinematic formula"; the legs drawn on top are "only somewhat true" to the physics.
    [D066, 28 Jul 2015]
32. Two-legged runner: "lots of raytracing, giving potential feet positions scores and comparing them".
    The legs are "just 2D vectors with no weight"; "it's not a ragdoll, so it doesn't need to find
    balance". [D070, 18 and 28 Sep 2015]
33. Long tentacles that must not cut through walls: a tentacle exists twice. A coarse one lives in tile
    space and can never be inside terrain. A smooth one lives in float space, and each of its segments has
    a "buddy" on the coarse one. If a smooth segment cannot see its buddy it walks back through the buddy's
    recent positions (about 60 ticks of history) to the first one it can see. [D048, 19 Jan 2015]
34. A many-armed creature assigns each arm a job, in priority order locomotion, hunting, examining. Enough
    arms must stay on locomotion or it falls. Arms are "sort of autonomous" and report hints to the main
    AI. [D069, 3 to 4 Sep 2015]

### 1.5 Small signs of life layered on top

35. A "looker" module chooses which visible creature is most interesting and turns the head toward it. It
    is cosmetic only. [D046, 26 Dec 2014]
36. Breathing: a slight contraction around the chest. The tail has subtle idle movement. Both stop when the
    animal is dead or knocked out. [D038, 25 Sep 2014]
37. The accent-coloured head blinks. Blink shape is a sine raised to a power that rises with an
    "excitement" value from the AI: calm animals are dark about half the time, excited ones flash briefly.
    In game it is "less a blink and more of a pulse". [D036; D053]
38. Small reactions are added "to give them more 'soul' and make them feel less like robots - stuff like a
    very slight vibration through the body upon hearing a sound". [D076] An animal that has spotted the
    player shakes its head, emits bubbles, speeds up and opens its mouth. No exclamation mark: many small
    cues together are meant to tell an experienced player their stealth state. [D063]
39. The upper body of the player sways on a 3-pixel-wide sine while moving. [D029]
40. Each individual stores only a random seed and regenerates its looks from it whenever it is put on
    screen. Size and colour come from a bell-curve-like generator. [D082, 8 Apr 2016; D052]

### 1.6 What it costs and where it is hand-made

41. "It's actually not as procedural as you might think, because it's not just a magic formula that makes
    everything look cool. Instead it's heaps and heaps of special cases, hand crafted 'animations' that are
    made more or less frame by frame, but not by drawing sprite sheets but by deciding what force should
    affect what body part at what time." The gain is not time saved: it is that "combinations of animations
    and smooth transitions between them can exist". [D029, 21 May 2014]
42. "Animating creatures really is the big time sink." [D045] A new creature is "at least a week-long
    project". [D059] One large one took about 2.5 weeks. [D068]
43. "This is procedural animation, every creature is always clumsy as hell! I've kind of tried to make a
    world and creature designs that can roll with it though - like if things are a bit weird and uncanny it
    feels sort of correct, mood wise, that the creatures are clumsy and jerky." [D049] The motion reads as
    "more desperate and fumbling rather than cool and cartoony". [D072] And why the animals are invented:
    "If I were to animate a human looking figure like this I wouldn't get away with it for 2 seconds, but
    as no-one knows what these creatures are supposed to move like their sloppy scrambling might pass for
    correct." [D070]

### 1.7 Why it reads as alive

44. [W] The developers saw unplanned behaviour come out of it, for example predators that look frustrated
    when they miss.
45. [D060] Jakobsson's definition of what he is doing: "the creation of body movements that are deeply tied
    to AI and environmental context".
46. [D032] "The contrast between the fluid creatures and the static environments is somewhat visually
    interesting."
47. [I] My reading of the mechanism:
    - There are no loops to recognise. Every step lands on the actual terrain, so no two steps repeat.
    - Mistakes are physical. A missed hold, a slip, a collision in a narrow pipe are all the same system
      that produces walking, so failure looks like the animal failing, not like a bug.
    - What you see is the state. Limp means dead or stunned. Fast pulse means excited. Head turned means it
      has noticed something. The player learns to read bodies because bodies do not lie.
    - Intent comes before motion. The AI picks a path, the body is pulled along it, the limbs scramble to
      justify it. That order is what makes an animal look like it wants something.
    - The world does not move, so everything that moves is alive.

---

## 2. Creature AI

### 2.1 What the AI is for

1. Three goals, in the developer's words: challenge, flavour and "trickability". The last is "the holy
   grail": "you want the AI to be smart enough so that the player can trick it and get satisfaction out of
   having outsmarted it". An enemy that walks at you on sight "isn't smart enough to be tricked". It must
   "come up with a simple plan and carry it through, so that you can have anticipated that simple plan".
   [D034, 1 Aug 2014]
2. Commitment: "flickering between behaviors should really be avoided... The creature needs to commit to
   an action in order for the player to be able to see what it's up to." [D034]
3. Predictable where it matters, loose where it does not: hunting and fleeing are consistent; idle
   behaviour is slower and more random so the animal does not read as a machine. [D034]
4. "Decision making, not problem solving": the AI weighs a few possible actions of different desirability.
   It does not plan. [D034]
5. No HUD for creature state. Communicate by animation and sound only. [D034; D063]
6. From the first post in 2012: enemies should be "smart enough to be outwitted", and "a food chain of
   three is the smallest possible where one unit can be both hunting and hunted". [D001]
7. "RW creature[s] don't know what they can't know." Even a relationship is computed from the creature's
   internal picture of the other, which may be out of date. [D056, 11 Apr 2015]

### 2.2 Architecture: a coordinator and plug-in modules

8. A base AI class holds modules. The species class mostly coordinates: "My prey tracker says there's some
   juicy prey over there! Path finder, find a path to there!" [D046, 26 Dec 2014; D049]
9. Modules named in the devlog: path finder, tracker (2.5), threat tracker, prey tracker, rain tracker,
   utility comparer, obstacle tracker, noise tracker, relationship tracker, mission tracker (a task that
   can go dormant and resume), looker, den finder. [D035, D037, D046, D052, D056, D063]
10. A species uses only what it needs. The big flying predator started with path finder, utility comparer
    and prey tracker only: it has nothing to fear. [D049] A blind species got hearing by "just turning on
    the hearing module, yay modular AI!" [D069] Swarmers and parasites have almost no AI: a few rules and
    some flocking. [D044]
11. The split he wanted: technical work lives in modules, "creative choices" live in the species class,
    which is a few lines that set character such as cowardice or brute force. [D037]

### 2.3 Choosing what to do: utility with a bias to keep going

12. Each module reports a utility from 0 to 1 for its behaviour. The comparer multiplies each by a weight,
    adds "a conservative bias" toward the behaviour already running, and picks the highest.
    [D038, 23 Sep 2014; D049, 28 Jan 2015] The same bias is put on destinations: "it's almost always better
    to stick to a plan for a little bit than to change your mind every frame and end up vibrating on the
    spot". [D076]
13. Worked example: threat 0.3 beats prey 0.7 because self-preservation is weighted higher. [D037]
14. Threat tracker output is a threat level 0 to 1. Prey tracker output is an estimate of the chance of
    catching the most attractive prey in the next few moments. [D037]
15. Fear decays slowly; it does not drop the moment the threat is out of reach. Open problem he noted: a
    small threat very close can max fear out. [D038]
16. The cycle is one more utility: fear of the coming rain rises on a curve over time. He wanted it to use
    distance to the den, not only time. [D039, 13 Oct 2014]
17. Proposed and partly built: an "annoyance" value between individuals. Bumps, blocked paths and
    competition over prey raise it; when it wins the comparison the animals posture and hiss at each other
    rather than fight to the death. [D040; D052]

### 2.4 Relationships between species: a table of one-way links

18. "A relationship is a one-way link between one Creature Template and another, consisting of a type
    enumerator and a float signifying intensity." First types: Ignore, Eat, Afraid. Listed as possible:
    AggressiveRivalry, Annoyed, Symbiotic, KillForFun, Cautious, Territorial. "These are the threads that
    will hold this food web together." [D037, 22 Sep 2014] The shipped API lists Afraid, Eats, Ignores,
    Attacks, Pack and Uncomfortable among others, intensity 0 to 1. [S: rwmodding API, modding wiki]
19. Templates inherit. Declare a rule on a family, then override for one member. [D037]
20. "Any creature can eat any creature - it's just one line of code in the relationship declarations
    away." [D039]
21. Intensity is behaviour. A weak "eat" link means: hunts it if there is nothing better to do and gives up
    soon. A weak "afraid" link gives a lukewarm flee. [D038]
22. Rivalry intensity is set per ordered pair in a plain list of declarations. Posted values: 0.4 and 0.8
    toward an animal's own breed for two different breeds, 0.15 to 0.25 between breeds. [D052]
23. Interactions grow with the square of the species count, so each must be a few lines of data. Species
    with custom code "do not scale this way". [D055, 3 Apr 2015]
24. Hunting and fleeing are generic and read the baked maps differently per opponent: fleeing a ground
    predator makes floors look dangerous; fleeing a flyer makes narrow spaces look safe. [D055]
25. Relationships became dynamic. A relationship tracker re-evaluates every tick and moves a creature
    between the prey and threat modules. Context filters the base value: a predator with its jaws full is
    less dangerous; a hurt animal is less scary, so the comparison can flip and the prey turns on it.
    [D056, 11 Apr 2015; D076; D039]
26. Which target to focus on: distance, size, relationship intensity, perceived scariness and whether it is
    in view. [D038]

### 2.5 Perception and memory

27. Creatures know the whole room layout and never where other creatures are. Unknown terrain was rejected:
    too costly, and exploring would look like bad path finding. [D034, 8 Aug 2014; D046]
28. The tracker "can never ask the game engine directly for info on where creatures are". [D034]
29. Ghosts. When a creature sees another, its tracker makes a "ghost" of it. While the target is visible
    the ghost sits on it. When the target is hidden the ghost keeps moving the way the target was heading,
    through tiles the target could use, at a fraction of the target's average speed (slower on purpose: a
    conservative guess near the last sighting beats a wild one). At a fork it splits; the copy heading the
    same way keeps the higher score. Ghosts are ranked by heading, distance from the last sighting and
    distance from the tracker. The hunter searches the top-ranked ghost. [D034, 31 Jul to 7 Aug 2014; D050]
30. Ghosts are not beliefs about where the target is. They are "places that would be a good idea to go when
    searching". A ghost vanishes only when the searcher is near it and can see it is empty. [D034]
31. Costs and caps: 15 ghosts in the demo; "3 or 4 ghosts would be just fine"; a creature with little
    interest tracks one or none. The last ghost is never deleted, so there is always a hypothesis, which
    weakens on a 1/x-style curve that "never actually reaches 0". The reason is architectural: the tracker
    must always be able to offer "some small chance of finding any given creature and a coordinate to
    start looking", so that giving up is a decision made by the decision-making part, never by a module.
    [D034; D035]
32. Stupidity is a design tool. One breed only stores the last seen position; others run the full
    algorithm. A dumb breed predicts the target using its own movement limits, so when the target climbs
    where it cannot, it looks confused. [D038; D034]
33. The same tracker was first written in 2012 as: visual contact, memory, no idea; plus "a little
    'simulation' of where you might've gone". [D001]
34. Vision, first version: a cone (around 180 degrees, per breed), an optional distance cap and a line of
    sight test. All or nothing. [D038; D062]
35. Vision, second version, "a soft visibility calculation for any position" [D064, 29 Jun 2015]:
    - falls off with distance;
    - forward-centred: worse to the sides, which gives a bubble-shaped cone;
    - movement-dependent: a moving target is seen from further. Settable per species, up to "virtually
      blind unless you move";
    - camouflage is a multiplier on range. Crouching is 50%, and also makes movement nearly silent;
    - two water penalties per species: eye or target under water, and eye and target on opposite sides of
      the surface;
    - the expensive line of sight test runs last, only if nothing else has already said no.
36. He planned every hiding condition as a float that combines: camouflage, muddy water, darkness. [D062]
37. Hearing. A noise is attributed to the nearest creature the listener already remembers in the room, and
    the listener moves its belief about that creature to the noise. This can be wrong: an animal that fled
    a flyer and has not seen you will take your noise for the flyer and flee from you. A noise with no
    known source triggers "go check that out". A barely audible noise has its perceived position displaced
    randomly. Hearing is otherwise deterministic so the player can rely on it. [D063, 15 to 16 Jun 2015]
38. Senses define species. One is blind and hunts by hearing and by touch along its arms. One sees only
    moving targets and hears only while standing still, so it moves in a stop-and-listen rhythm.
    [D069; D072]
39. Only the player sees through walls. This is deliberate: it is the player's one advantage over animals
    that are faster and stronger. [D038, 2 Oct 2014; D001]

### 2.6 Fleeing and threat maps

40. A threat map gives each tile a danger value from the believed positions of threats, with different
    severities per threat, plus a bonus for dead-end tiles. [D037, 18 Sep 2014]
41. Destination by sampling, not search: each tick take one candidate (about half the time a pre-baked
    "hub" spot, otherwise random) and keep it if it is less dangerous than the current destination. [D037]
42. The path finder adds exponentially rising cost on dangerous tiles, so routes bend widely around the
    threat. [D037]
43. Cornered: about one second of panic, moving to the least dangerous neighbouring tile. [D037]
44. A fleeing animal may leave the room by an exit with no threat near it. Threat fades the longer the
    threat has been unseen, until it is forgotten. [D037]
45. The purpose of fleeing is to show an animal trying to escape; it is "more fun" when the non-player
    animal gets caught. [D037]
46. Fleeing is the hardest behaviour. Running directly away leads into corners; path-to-nearest-exit can
    lead into the pursuer; several pursuers cause flicker. [D036; D059]

### 2.7 Individuals

47. Three independent base stats per individual: Sympathy, Energy, Bravery. Three derived: Nervous (high
    energy, low bravery), Aggression (high energy and bravery, low sympathy), Dominance (from energy,
    bravery and aggression). Derived stats get a small random window so off-types occur.
    [D075, 5 Jan 2016]
48. Effects: nervous individuals cannot sit still and keep looking around; brave ones explore, nervous ones
    stay near the group; dominance nudges body size and ornament size. The link from looks to character is
    kept weak on purpose: "I didn't want a super obvious disney thing". [D075]
49. Proposed split: physical traits belong to the breed, only character varies per individual, so
    individuality does not "drown the breed traits". [D035]
50. Memory of the player is kept per individual, per regional community and globally. Bad reputation
    drifts back to neutral over cycles; good reputation stays. It doubles as soft difficulty: "soft on the
    softies and hard on the tough ones". [D081, 3 Apr 2016] It is stored on the persistent creature record,
    not in the AI object, so it survives unloading. [D060]
51. Group hunters: the leader is visibly marked, sightings are shared, the group approaches by two separate
    paths. Hurt the leader and coordination falls apart. [D069; D090] In another species one member points
    at a threat and the others must then see it themselves; no data is handed over. [D076]

### 2.8 Path finding per body type

52. Tiles are classed by what kind of mover can be there, in a hierarchy: floor, corridor, pole, wall,
    ceiling. A species template holds which classes it may use and how. [D031, 9 Jun 2014; D032]
53. One shared path finder; each species supplies the "is this move legal" test and extra preferences, such
    as one predator's dislike of reversing (it uses four directional cells per tile; others use one).
    [D032]
54. Search runs from the goal back to the start as a flood fill spread over several ticks. A new search
    starts while the animal follows the old one, and it switches to the newest by a generation number.
    [D033; D050]
55. If the goal is unreachable the finder heads for the closest reachable point, with a tunable blend
    between "nearest legal tile" and "nearest to the goal". [D033]
56. Extra connection types added per species: diagonal steps, drops, a 2-and-1 knight-like reach across
    gaps. [D044; D045] Flyers path only through tiles at least one tile from terrain. [D050]
57. Baked per room when the level is first loaded, stored back into the level file: a distance map from
    every exit for every movement type, a dead-end map, an accessibility map (reachable *and* possible to
    return from), a terrain-proximity map for flyers and wide bodies, and visibility counts per tile
    (predators perch where they see a lot; sneaky animals prefer where little is seen).
    [D037; D032; D049, 30 Jan 2015]
58. Distance between any two tiles is estimated for free from the exit maps: the largest difference across
    maps is a lower bound on travel distance. Mixed with straight-line distance at one third weight. [D037]
59. Because the maps are baked, terrain had to be static. They chose that knowingly. [D044, 8 Dec 2014]
60. Getting unstuck: failed moves raise that tile's cost and the search restarts [D035]. A rolling list of
    recent positions detects being stuck, then escalates: release posture forces, shrink collision, finally
    wiggle. [D075]
61. The species AI is asked to score each tile the finder considers, using threat, fear of rain, anger.
    Path and mood are coupled. [D046; D050]

### 2.9 Dens and idling

62. Every creature spawns in a den, which is an unmarked pipe entrance. [D053] It keeps a home den; if it
    has none it searches the world map for the nearest; if none is reachable it is "stranded", and the idea
    was that stranded animals panic when the rain comes. [D039]
63. Reasons to go home: rain is near, it is hurt, it has caught something to stow. A hunter that caught the
    player carries it through the rooms to its den and comes out later. [D034; D042; D050]
64. Inside a den a creature is in the room's coordinates but cannot be touched. [D042]
65. Idle preferences are per species: open floors for one, tight spaces for another, high walls for a
    third. [D038] Idle wandering keeps a short list of recent spots (10) and avoids them, which makes a
    group sweep slowly across a big room. [D075]

---

## 3. The abstract world simulation

### 3.1 Intent

1. The earlier game "only simulated the visible level"; the rebuild "simulates every room independently of
   the camera". [D026, 22 Mar 2014]
2. Abstract space is "a sort of gross simplification of the game... intended to create the experience that
   the entire world is up and running at the same time". "I want you to be able to follow a creature and
   see it go about its day." [D057, 20 Apr 2015]
3. "We don't have a single enemy that is spawned on some trigger when you enter an area - they all move
   about as independent agents throughout the world, and the combination of creatures that you might come
   upon when entering a room is completely up to the RNG working through the creatures' AI behaviors."
   Rooms are static so the player can learn the map; what happens in them should be new each time.
   [D073, 13 Dec 2015]
4. It is not an honest ecology and does not try to be: "we're not aiming to make a proper simulation of an
   ecosystem" [D052]; "it's more important to me to keep the world active and looking like a balanced
   system rather than it actually being one". [D055]
5. The overall aim, late in development: a game to "inhabit rather than 'win'", whose world feels
   "unending, self-consistent and 'believable'", at "some imaginary midpoint between the intention / art of
   a hand-crafted experience and the scope of a procedurally generated world". [D086, 17 Oct 2016]

### 3.2 Data model

6. The world holds one abstract room per room. An abstract room knows its name and its connections and
   points to a loaded room only while one exists. [D032, 13 Jun 2014]
7. Nodes: "not one per room, but one per exit". Later also dens, hives and sky entry points, with node
   lists that differ by creature type. [D032; D049]
8. A "connectivity mapper" runs when a room is first loaded and records, per movement type, the path length
   and cost between every pair of exits, or -1 if impossible. [D033, 7 Jul 2014]
9. An abstract creature is its own small class kept in a list on the abstract room. It holds a position in
   node space, "an array of coordinates in node space" as its path, a timer, and what it carries. [D033;
   D034]
10. Every object has a unique integer ID. "One object exists in one place, and one place only." Items moved
   from their spawn point go on a global "misplaced" list so they are where you left them. [D040; D044]

### 3.3 Running it

11. Movement: a creature waits in a node until its timer covers the travel time to the next node, then
    moves. [D033, 16 Jul 2014]
12. Interaction is statistics: two creatures in the same node are reduced to, for example, "4% risk of
    eating per tick while they occupy the same node". [D034, 24 Jul 2014]
13. Each room stores when it was last updated and hands creatures the elapsed time. Rooms are not all
    updated in the same tick. The stated goal: the abstract world must "function even at a very low or
    irregular update rate", finer near the player. [D039, 12 Oct 2014]
14. Only whole-world actions run in abstract mode: travelling between rooms, going home for rain, going
    home hurt, storing food, hunting along a route. [D034]
15. Swarm animals are not individuals off screen. They are "saved as just numbers, per node in each room"
    and some are made real when the player looks. [D038, 1 Oct 2014]
16. Creatures carry creatures and items through abstract space. [D039]
17. Abstract roaming only picks nodes it can also get back from. [D033]
18. It must stay light: "hundreds of them should be able to run in the background". [D033] Later estimate:
    individuals "in the thousands". [D057] One idea for keeping it light: a single pass that walks the
    abstract creatures and hands them "fake events" such as "hearing prey", which flips a mode from idle to
    searching; when the creature is loaded, real events in the room replace the fake ones.
    [D033, 21 Jul 2014]

### 3.4 Two brains

19. "Similarly to how the human brain has its inner part, the reptile brain, and the surrounding cortex...
    in the simple, abstracted world the creatures will make simple, abstracted decisions. When the
    environment is realized at tile level, the AI should get a more powerful component as well."
    [D033, 18 Jul 2014]
20. The destination lives in the simple brain, so it survives when the room is unloaded and the complex
    brain is thrown away. [D033]
21. The two disagreed in practice: the complex brain sent an animal home for the rain, then the simple
    brain "spit it out in the world again". Rule that fixed it: the simple brain asks whether a complex
    brain is running and, if so, defers to it. [D044, 1 Dec 2014]

### 3.5 Crossing between abstract and real

22. Four cases, all handled: entering a real room, being in a room when it becomes real, leaving a real
    room, being in a room when it is unloaded. [D034, 25 Jul 2014]
23. Becoming real: the creature is placed along the route it was travelling, at a distance matching the
    time it has been in the node. If it was unloaded mid-room it saved its tile. Creatures do not appear in
    the middle of a room that was abstract; they come in by the exits. [D034]
24. Becoming abstract: it saves a Manhattan distance to its nearest exit and cannot leave that node until
    that much time has passed, so an animal half a screen from a door cannot pop through it next tick.
    If it was outside walkable terrain it is marked stuck. [D034, 30 Jul 2014]
25. On entering a real room an animal needs a path at once. A "quick path" to the right exit is made
    immediately and the real search replaces it within a few tiles. [D033]
26. When a route is planned by the full path finder and the room is then unloaded, the abstract creature
    just keeps that route: "I don't see the reason why a path should be calculated twice." [D034]
27. Crossing a region boundary, the AI object is destroyed and rebuilt; only the persistent record (social
    memory) carries over. [D060, 12 May 2015]
28. The seed of all this is from 2013, before any abstract world existed: a small animal that fled through
    an exit was "put in stasis" and saved in the next room; when the player followed, it was loaded "in a
    position that has roamed around the level a little bit, the number of steps determined by the amount of
    time since [it] was last seen". [D020, 15 Dec 2013] That cheap trick alone already reads as a life
    going on off screen.

### 3.6 Steering the population without scripting it

29. Hunters migrate on purpose: a den room maps a route to a nearby feeding room; the hunter can catch and
    stow prey entirely in abstract space; it goes back out "if the rain timer permits". The routes are
    visible to a player who watches. [D055, 2 to 3 Apr 2015; D056]
30. Restocking: when a hunter stows a prey animal, a new one appears in some other active feeding room.
    [D055]
31. An attraction tool lets the level designer say per room and per breed: attracted, avoid, or forbidden.
    Larger rooms are more likely hang-outs. It "is more about manipulating probabilities": an animal still
    roams and may hunt seven rooms from its spawn. Forbid is used sparingly, to keep a huge creature out of
    tiny connecting corridors. [D080, 20 Mar 2016]
32. Room geography and dens are arranged "in such a way that certain set piece-like outcomes are likely to
    occur". Example given: the first meeting with a new predator is a chase along a long bridge, achieved
    only by putting the predators' access to the player's ground far enough away that the player sees them
    coming and has a running start. "It won't work perfectly, and sometimes not at all, but when it does it
    has a similar effect as scripting." [D059]
33. Scripting creatures was refused even for the tutorial: it risks "wooden acting". [D078]
34. Do not expect it to balance itself. Asked whether populations would self-regulate "like in nature":
    programmed systems "always do the opposite, ie get stuck in a self-enforcing loop and fly out on a
    tangent". Forcing stability with "dampers and clampers" means "you're not really running a simulation
    either way". So there is no nutrition web: it "would just not be possible to keep it stable, and the
    effort would be humongous with really no payout in terms of player experience... we're aiming to create
    an experience rather than an accurate simulation". [D052, 27 Feb to 2 Mar 2015]
35. Spawns are listed per den in a per-region world file. Some dens have a "lineage": when the player kills
    the occupant there is a chance the den comes back with a tougher species. [S: Rain World wiki, Lineage
    System] Stated design intent: "If you kill weaker creatures, it opens up their ecological niche to
    other more dangerous creatures." [D068, 27 Aug 2015]
36. Cost centres they measured: off-screen path finding and loading rooms from disk. [D050]

---

## 4. The cycle and shelters

### 4.1 What the cycle is

1. "The rain is actually a timer and a game over screen, there's no way to get around that." [D045]
   It is "oblivion incarnate": nothing survives it. [W] "Creatures need to hide in a hole when the rain
   comes" is a rule of the world, not just of the player. [D038]
2. Length over the years:
   - old build: every 2 minutes [D045];
   - Jakobsson, March 2016: "cycles are generally pretty short (MAX 7 minutes or so, generally shorter)"
     [D080];
   - Therrien, the same week: "semi-randomized (on a bell curve i think?) between 600-800 seconds"
     [D081]. These two do not agree; both are quoted as written;
   - shipped game, per the wiki: the timer is shown as pips of 30 seconds, minimum 13 pips (6.5 minutes),
     maximum 26 pips (13 minutes), plus about 20 hidden seconds. [S: Rain World wiki, Rain]
3. Fixed or random was argued: fixed teaches, random keeps the player tense. Result: a fuzzy band around a
   per-region length. [D061, 23 May 2015]
4. Short cycles were liked because they cut the game into "little bite sized sections" and because the
   game "will always feature unfair random deaths": dense saves are damage control. [D081, 21 Mar 2016]
5. "We want the player to always have a clear goal rather than several minutes to just linger around."
   Exploring and watching happen on the way to food, not instead of it. [D081]
6. Intent: "a constant unpredictable looming threat, forcing you to scurry from shelter to shelter". [D081]

### 4.2 How the end of a cycle is announced

7. Every room palette has a darkened "rain is coming" twin and the screen fades toward it. Everything that
   takes its colour from the palette fades too, creatures included. [D042, 27 Oct 2014; D061]
8. Clouds grow; cloud shadows move. [D040; D042]
9. Rumble and screen shake come first. One variant has a "calm before the storm": everything goes still and
   quiet, then single heavy drops, then the wall of water. [D061, 25 May 2015]
10. Rain strength is a continuum. Heavy rain pushes the player down and makes jumping and climbing hard. A
    roof protects completely. Low rooms flood instead. [D061; D060]
11. Creatures heading for their dens are the most natural warning. The route system was built with this in
    mind: "it would be kind of cool to suddenly notice a lot of traffic of creatures through your room as
    they are all scurrying back to their respective dens". [D033, 16 Jul 2014]
12. Sound is a HUD inside the fiction: it hints at "what creatures are nearby, how close the rain is".
    [D066]
13. Shipped game: background darkens in the last minute, vibrations start about 30 seconds before the end,
    the timer flashes up once half the cycle is gone. [S: wiki]
14. The end looks different by place: flooding underground, wind and rain in high places. [D045]

### 4.3 Shelters, food and saving

15. A shelter is a small sealed room. Sleeping there saves the game and ends the cycle. [W; D055]
16. To sleep, enough food must have been eaten: about 4 items, and up to 3 more carry over to the next
    cycle. Carry-over makes players stockpile, which raises the stakes of dying. [D081]
17. Food runs out locally. A nest that is fed on is depleted next cycle, possibly for good. A large food
    source goes stale for 7 to 10 cycles. This pushes the player further out each time. [D047; D083]
18. Prey should feel like prey: it cannot be eaten in the middle of a fight. [D045]
19. Shelters and food are placed with the cycle length in mind. Most regions have a shelter and an easy
    feeding room close to each region gate. [D081; D059]
20. Dying loses the cycle. A separate counter goes up one per cycle survived and down one per death; region
    gates need a minimum. It works as a difficulty smoother: "you're only let into the next region when
    you're able to handle the one you're in". Regions are tuned so a player cannot get trapped. [D080]
21. Progression is knowledge, not upgrades: the player "slowly learning how to interpret and maneuver the
    signs and signals". [D063] A returning player has "pretty much full run of the map". [D068]

### 4.4 What the cycle does for the design [I]

22. It is a clock everyone shares. Every animal has the same deadline, so behaviour across the whole map
    changes in step and the player can read the time from the animals.
23. It turns a large map into outings of a few minutes with a clear success test: fed and under cover.
24. It makes the map elastic. A route that is safe with four minutes left is not safe with one.
25. It resets the board. Each outing starts from dens with a freshly shuffled set of encounters.
26. It is the spectacle. The most dramatic image in the game arrives on a schedule and is always a threat.

---

## 5. World structure

1. Hierarchy: "world -> region -> sub-region -> room". Each region is "a little open-world metroidvania"
   with its own materials, mechanics, fauna and palette. [D045, 11 to 13 Dec 2014]
2. Size at the end of development: 12 regions, roughly 1,400 screens. [D078; D079] First region: 36 rooms.
   [D045] Mid-development: 270 rooms, 359 screens. [D060]
3. A room is a grid of 20 px tiles. Early rooms were exactly one screen, 52 x 40 tiles. [D026] Later a room
   can span several screens with a fixed camera per screen that snaps. First region average: about 1.2
   screens per room. [D030; D031; D064]
4. Why the camera never scrolls: each screen is a separately rendered perspective picture and two such
   pictures do not match at the seam. "The perspectives are not compatible." [D055, 25 Mar 2015]
5. Two kinds of room on purpose: "dense rooms designed for things to happen in" and "transition rooms that
   give an impression of movement through the world". Time spent in a dense single screen is often longer
   than in the 4 or 5 screen room before it, and it takes as much design effort. [D064, 3 Jul 2015]
6. Rooms connect through pipe openings. A traveller in a pipe leaves the room entirely and is shown as dots
   moving along the pipe. Creatures use the same pipes at the same speed and come out of the same end, so
   taking a pipe makes you "suddenly very predictable". [D027; D061; D003]
7. Pipes inside one room are shortcuts. The developer calls them "a huge, weird exception" to the physical
   world and chose to embrace that. [D042]
8. Other node types on the same network: dens; linked holes inside one room that an ambusher pops between;
   a "sky" layer that lets flyers cross between rooms above the screen; private tunnels for one species.
   [S: wiki; D049; D075]
9. The pipe mouth flashes the colour of a creature about to come out. [S: PC Gamer tips]
10. Regions meet at gates that work as airlocks: one use per cycle per gate, about 40 seconds to cycle, the
    door shuts behind you. The stated aim is to make entering a new region "a little bit nervous".
    Technically the gate also hides the palette change and the loading. [D059, 11 May 2015; D057]
11. Layout rules stated by the level designer:
    - "Everything should be slightly too big for you to comfortably climb up." [D046]
    - "Every path generally leads somewhere." Feeding rooms "aren't locations at the end of a spoke, but
      nodes in a much larger network". [D057; D045]
    - The animal moves through the in-between spaces of a ruin, "like a rat in the subway". [D076]
    - Rooms are shaped for the species meant to use them: big open spaces for one predator, mazes for a
      pack hunter, a three-tile-wide gap as a rule for where a large flyer can go. [D070; D047]
    - Several routes through every room and to every destination. [D070; D057]
    - Animals on the move are wayfinding: "the creature migrations... give you a sense of general
      direction". With that and no keys, he doubted a map was needed at all. [D057] The idea goes back to
      2012: no map, so on entering a pass-through room "you'll see a fly [disappearing] into one of the
      exits leading to another room", toward wherever the prey is currently gathering. [D006]
    - Off-screen death pits were disliked; later regions use pits with bottoms and another way round.
      [D067; D083]
    - Tunnels near screen edges get slanted walls so a creature stays visible. [D070]
12. The world is not laid out on one consistent 2D plane; some connections are "VERY not 2D". The in-game
    map uses 2 or 3 layers per region to cope. [D057; D073]
13. The map is a route-planning aid that fills in as you explore. They did not want players "playing the
    map". [D073]
14. Building pipeline: the level designer makes collision geometry; the artist dresses it with tiles; an
    effects pass and a light pass are painted; cameras are placed; the editor renders one image per screen.
    The editor is a set of separate sub-editors (overview, geometry, tiles, effects, later light, cameras
    and props) over one saved project. [D006; D038; D003; D030]
15. Level data is small: about 0.5 MB of image and about the same of geometry with baked AI maps per
    screen. [D057]
16. A region's rooms, connections, room tags and per-den spawns live in one text file per region. A
    connection line looks like `ROOM : NEIGHBOUR, NEIGHBOUR, NEIGHBOUR`. [G: Custom-Regions readme;
    S: modding wiki]

---

## 6. Rendering and art direction

### 6.1 Levels are a baked picture of a shallow voxel space

1. "The level editor creates 30 bitmaps, each representing a layer in the z-dimension and then bakes them
   together into a composite which saves the depth value of each pixel... the final image you view could be
   thought of as a still projection of a crude little voxel space." [D068, 21 Aug 2015]
2. Collision geometry lives on three work layers; each covers ten depth slices (0 to 10, 10 to 20, 20 to
   30). Decorative props can sit at any depth from 0 to 30. [D057, 18 Apr 2015]
3. Each slice is drawn slightly smaller than the one in front, toward a vanishing point, so the sides of
   objects show. "A standard tile is 10 sprites on top of each other." [D028; D031]
4. Perspective was kept on purpose. An oblique projection was tried and rejected: "you only get either the
   lit or the shaded sides of each surface, which makes the image look flatter... it looks more technical
   and video-gamey rather than the wonky and slightly unsettling perspective". [D055]
5. The viewing angle is chosen per place to say something. High up, the picture looks down on things: it
   shows the surfaces you can land on and sets an "I'm on some tall precarious thing surrounded by a big
   fall" mood. Low down, "everything is facing upwards to show scale: 'now things are towering above me'".
   "A subtle thing, but a totally essential aspect of the rain world look." Angles are kept fairly
   consistent per region. [D067, 30 Jul 2015]
6. Tiles are authored as stacks of flat-colour layers, which is why a new asset is slow: "I can't just draw
   them, I have to figure the three dimensional shape out, lay it out as layers". [D068] In the tile
   source images three pure colours mean highlight, front face and under side, and two more mean "effect
   colour A or B here". [G: tile notes]
7. Tiles are drawn with a top-left highlight. For light from the right the editor flips the whole level,
   renders, and flips it back. [D003]
8. An effects pass then works on the whole image, not per tile: erosion, slime, rust, plants, painted with
   a brush and a strength gradient, order-dependent. Purpose: "to unify the tiles into one image, and to
   add an organic feel". [D003, 26 Apr 2012; D031]
9. Sunlight is painted by hand as a light and shadow mask with an angle, and baked: each pixel stores
   whether it is in sun. [D003; D028; D030]
10. A limit of the format he names: everything is drawn "between the foreground and the background", so
   nothing can lie flat on a horizontal surface. No puddles; water has to drip from ceilings instead.
   [D015, 19 Aug 2013]
11. The level is "basically just a still image". He wanted levels "very still and quiet, for artistic
    reasons" and the frame time spent on creatures. Motion in the environment is cheap: drips, and a slow
    fade of the sunlight as if clouds pass. His reasoning for the one slow movement: "If everything was
    static you'd assume it was because of technical limitations... but if there's one element of movement
    the other stuff look more still in comparison." [D003, 25 Apr 2012] Two years later: the static
    environment "started out as a technical limitation, but later became a point of the artistic
    expression". [D032]

### 6.2 What one pixel of a level stores

12. Each pixel of the rendered screen stores, not a colour, but: which of 3 tones, the depth 0 to 29,
    whether it is sunlit, which effect colour applies, and how much of it. [D028, 6 May 2014]
13. Encoding as documented by modders [G: level colour key]: red = `(sunlit ? 90 : 0) + tone * 30 + depth`
    with depth 1 to 30 and tone 0 to 2; green selects effect colour A or B (and carries a few flags); blue
    is the effect amount 0 to 255.
14. "Each layer texture has only a few colors, to indicate what color to grab from a palette." [D028]

### 6.3 Palette

15. The palette is a tiny texture (32 x 8 px in 2014) that the shader indexes by tone, sun or shade, and
    depth. [D042; D028; G] Because depth is one axis of the lookup, distance haze and colour shift with
    depth are authored in the palette, not computed. [I, from the structure]
16. A room has two effect colours, capped at two "because it's stylish". [D003]
17. Fading: a second palette is blended in by copying pixels into the small palette texture, so no shader
    changes. A fade can start in the middle of another. Sprites that use the palette's black follow along.
    Straight colour blends between unlike palettes look "desaturated and boring", so cross-fades are used
    sparingly. [D042]
18. Later the fade became two-dimensional: lit sub-palette to shaded sub-palette as the rain nears, and
    room to room. Palette choice is inherited from region templates and overridden per room; rooms are
    tagged indoor or outdoor. Small differences mattered to them: "The 1% lighting blend difference between
    rooms matters to me!" [D061; D070]

### 6.4 One shader, driven by depth

19. "The saved depth value of each pixel is used for basically every shader effect that looks good in the
    game, that's like the one magic trick." [D068]
20. Order of drawing: sprites first on a black background. Then the level picture, which reads back what
    has been drawn. Where a level pixel is deeper than the plane the creatures live on (6 of 30) and a
    sprite is present, the level pixel is made transparent: it "punches a hole". Shallower level pixels
    always cover. So creatures stand *inside* the picture: in front of the back wall, behind the nearest
    foreground. [D054, 17 to 19 Mar 2015]
21. Shadows cast by creatures onto the scenery are one texture read: "1. Check the pixel and get its info,
    which is color info but also depth. 2. Use the depth to check for where in the grab texture to look for
    objects that shadow this pixel. The greater the depth, the more up/left we check." A sprite found there
    means the pixel uses its shade tone. "I'm actually not raymarching." [D028, 7 May 2014; D039]
22. Only pixels the bake marked as sunlit are tested, which saves work. [D028] Where the idea came from: in
    the first engine the 30 slices were baked into two pictures, the nearest 5 in front of the sprites and
    the other 25 behind. The plan for the rebuild was to keep depth and let sprites shade the scene:
    "Stuff that is further back in the depth map is shadowed by things that are further to the left/up,
    making the shadows play over the objects... without having to bother about the static elements that
    are the same each frame." [D023, 27 Jan 2014]
23. Why bother: the shadow "helps you understand what you're looking at as a volume". [D029]
24. There are no normals. Where the light shader wants a tilted surface it compares a pixel's depth with a
    neighbour's. [D054]
25. A special sprite colour marks "cast a shadow but do not draw". A big flyer above the screen is drawn
    one screen lower in that colour, so its shadow crosses the room before it arrives. [D046; D049]
26. Because everything depends on the level being one texture, the scenery is "completely static" and
    there is no parallax. Keeping 30 moving layers was tried and dropped. [D039; D055; D067]

### 6.5 Dark rooms and light sources

27. Darkness was treated as a major mechanic, potentially bigger than water. [D054] The player emits no
    light. Without a light "you'll be able to see the contour of your own character... and you'll see the
    walls and whatever is in the foreground layer as well because these things will overlap the contour of
    the player character". Early dark rooms are hard to get through without a light but easy to get back
    out of. [D053, 16 Mar 2015]
28. Light sources are radial lights in the same big shader. Falloff tried: `(1 - r)^0.3`, judged too steep;
    exponents near 1 gave an ugly bright spike at the centre. [D053]
29. The readability problem, stated exactly: normally "dark = close, light = far away... you can look at a
    room and assume that the dark parts are terrain you'll collide with, and the light parts are backdrop".
    A light inside the room breaks that. His fix: darken whatever is in front of the light so it looks
    back-lit, giving "a dark-light-dark gradient". It "is admittedly not quite as clear", and "it gets way
    worse the more little details there are, and the less solid the tiles". His answer for dark regions:
    "big, chunky blocks" with raised patterns on them for light and shadow to play over. [D059, 30 Apr 2015]
30. Relief under a local light is done with depth comparisons, not rays [D059, 1 May 2015]:
    - Highlight: "ask a pixel one or two steps closer to the light source from the pixel being processed
      whether it's at a larger depth, and if so makes a highlight". An edge that faces the light lights up.
    - "Lowlight": the same test inverted. A neighbour nearer the viewer on the light's side puts a small,
      short contact shadow on this pixel. It does not scale with distance.
    - Ordinary long shadows are then switched off on surfaces close to the caster so the two do not fight.
    - The reason: with long shadows only, a raised pattern on a deep wall looked like "a free floating
      grate in front of the wall". A ray-traced attempt needed about 12 texture reads per pass "and looked
      proper awful". The depth-compare version costs 4 or 5 reads and still handles "50-100 light
      sources".
31. Bounce light is faked by placing extra lights where sunlight lands. Some take their colour from the
    surface they sit on; some fade with the sun; some are "flat": a plain radial gradient drawn on top.
    "Quite happy with how the bounce-off light brings out the depth in the room." [D062, 9 Jun 2015]
32. Bloom comes only from sky-coloured pixels. It only adds light. Sprites in front of the sky cut into it.
    A two-pass blur could not be used because only some pixels may emit. He kept it cheap on purpose.
    [D055, 26 Mar 2015]
33. Coloured growths looked wrong in the dark, so a plant was made with no colour of its own that depends
    on moving lights. [D060]
34. A glowing prey animal doubles as a lamp when carried. It dims when it gathers itself to bolt. Dead, it
    keeps glowing "for some two minutes" and fades. As a hunter it just waits for prey to drift into its
    light. [D058; D059]
35. Things noticed about dark regions: a reader found a dark room lit by glowing animals "a lot more cozy
    and peaceful" than expected, and the developer agreed it is a mix of creepy things and sleeping glowing
    animals [D060]; "nobody will see all the nice architecture" [D060]; dark areas are "way better in-game
    than on screen shots" [D060]; a screenshot shows little but "a white blob" [D059]. He refused to light
    the rooms or scatter glowing reference points, because mapping the room "one piece at a time" is "a
    nice mystery exploration situation". [D060]
36. Water in the dark was "just a black blob" until it got a surface reflection and an underwater light
    shader. [D062] Below the waterline is kept very dark for a cross-section look. [D045]

### 6.6 How creatures are drawn

37. "Creatures are flat": hand-drawn 1-bit sprites that are rotated and stretched in code, plus flat
    triangle meshes for tails, tongues, necks and tentacles. A few parts have pre-drawn rotation frames.
    [D063, 22 Jun 2015; D076, 8 Jan 2016]
38. A long body is "a circle at each body segment with stretchable quads connecting them", with extra
    circles between to smooth the curve. A head is five sprites: eyes, skull, upper teeth, lower teeth,
    jaw. [D036]
39. "Most creatures are black." [D061] The art style "is heavily dependent on flat color surfaces"; no
    patterns on small animals "or the pixels will become jumbled". [D056]
40. One part carries one saturated colour that identifies the breed and pulses with mood. Fancier ideas
    were pulled back: tail gradients "probably have to go" because they fight the pulsing head. Feet got
    less colour. The far-side pair of legs is drawn darker to cut noise. [D036, 5 to 10 Sep 2014]
41. "The ideal would be that they'd be possible to tell apart without color." A reader proposed a test and
    he took it up: place the breeds at random in greyscale and see whether they can still be identified.
    Where two breeds' main colours are close, give them secondary colours that lean warm for one and cold
    for the other. [D052; D053]
42. No partial transparency: "Don't really do semi-transparency, it's an art style thing." A fade is a
    stepped gradient or a dither between two colours. [D049; D067]
43. Black parts take the palette's black, so creatures darken and tint with the room. [D042]
44. Silhouette is broken up with tufts, spines and scales rather than by changing limb thickness, because
    it reads more. [D074]
45. The player animal is the opposite value from everything else, and its outline is protected: "its
    silhouette is kind of iconic", it is "the character you look at 90% of the time", so no status effects
    that distort it. [D054] The same rule was applied to logo and UI: "the thing people care about in Rain
    World is THE SLUGCAT... Everything else should serve to support that, rather than fight for visual
    space." [D066, said about packaging and UI, not about level art]
46. Pixel scaling is never used; the fluid look "is tied to everything being per-pixel". [D045]

### 6.7 Colour, value, mood

47. "Rain World has been a rather monochrome place, and it will continue to be so." [D056]
48. The stated restriction: "single color flat surfaces but with occasional gradients in the surfaces -
    never between two 'mundane' colors (black, brown, whatever the level geometry is), but between a
    'mundane' color and an 'effect' color (neon colors such as pink)". [D036, 7 Sep 2014]
49. The washed-out look was found by accident and kept: "the colors of a place tormented by decades of
    heavy rain". [D003]
50. Reading a room: dark shapes joined to the room border are solid; light grey is background. The amount
    of contrast is a palette setting. [D058]
51. A fog shader adds depth "while at the same time keeping the color count". Holding the colour count
    down to keep a pixel look was "a battle that's slowly and surely lost" as shaders piled up, and they
    admit "we have lost a certain quality that the older, more lo-fi look had". [D063; D042; D066]
52. Tone: "The mood we're going for is 'grim cartoon', with the slugcat being more 'cartoon' and most other
    stuff being more 'grim'." [D066] "I'm not making a horror game." [D003] The contrast they wanted is
    "soft and hard in the literal, physical sense": "a soft-bodied animal kind of character with a blank
    expression on its face" in a hard world. Not "cute but violent". [D010]
53. The ruin is deliberately not explained. Fake scripts give "that uneasy sense of *almost*
    understanding". Architecture is kept vague, "dreamlike", with as few signs of its builders as possible.
    [D022; D076]
54. Machines and animals blur: "No-one really knows how much insect and how much machine these things
    really are." [D072]
55. Sound does the job of a HUD and of music: layers of threat music stack as danger rises. [D085]

### 6.8 Water and rain

56. The water surface is a 1D row of 100 points; each point's next height comes from its neighbours, with
    damping 0.99 and a clamp of plus or minus 40 px. A sine is added on top for waves. "Expect to spend at
    least a day tuning." [D052; D063]
57. Underwater pixels get a horizontal distortion that grows toward the surface. Only the nearest depth
    slice draws in front of water. [D047; D045]
58. A room has one water level. The shader gets it as a single number. [D042]
59. Water and AI: wet tiles are simply illegal for species that avoid water; each species has a water
    relationship (air only, surface, amphibious, aquatic); each abstract node needs a "submerged" flag or
    unloading and reloading a room could put fish on land. [D042, 10 Nov 2014]
60. There is no fluid simulation. A waterfall is "just a square with a shader". [D060]
61. Rain is masked by a low-resolution map of which tiles are under cover, smoothed by texture filtering.
    [D060]

### 6.9 Why the look works [I]

62. Three value bands, strictly kept. Bright far background, mid receding architecture, near-black
    playable surface. Black animals join the dark band and read as shapes against the light. One white
    animal is the player. One small saturated accent per predator is the only strong colour, so the eye
    goes to the thing that can kill you.
63. Depth is authored, not rendered. Tone from the tile, haze from the palette's depth axis, volume from
    the cast shadow. Three cheap cues that agree with each other.
64. The cast shadow is what joins sprite and background. A moving sprite on a baked picture normally floats
    on top. A shadow that lands further away on deeper surfaces places the animal at a specific depth.
65. Flat fill makes contour the only carrier of animation, and contour survives at small sizes.
66. Detail and motion are split: the world is dense, noisy and still; the animals are plain and moving.
    The eye separates them without help.
67. Unifying passes (erosion, plants, palette, one light direction) run over the finished image. Tiles stop
    reading as tiles.
68. One palette operation moves the whole scene, animals included, toward the end of the cycle. Time
    passing is visible in every pixel.
69. Their own evidence that the scheme is fragile in the dark (item 29) matters to us more than any of the
    above, because Ebblight is dark everywhere.

### 6.10 The consistency rule behind all of it

70. Jakobsson's stated philosophy for a fictional world: realism is not the test, "in-world consistency" is.
    "Make simple, understandable rules. Stick to the rules. When it's necessary to make an exception":
    promote it to a rule (if it is everywhere and consistent it stops being odd), or demote and hide it, or
    "clump exceptions. Many exceptions in one 'weirdness zone' is less jarring than having them
    everywhere." [D038, 2 Oct 2014]
71. His examples of rules that every creature obeys: a gameplay rule (none can see through walls), a rule
    of the fiction (all must hide in a hole when the rain comes) and an aesthetic rule (creatures are made
    of "several moving parts but few, flat colors"). The player animal is "an exception cluster": it alone sees
    through walls. And everything on screen is either plainly a thing that is there in the world or plainly
    an overlay that is not; nothing fades or pops in between. [D038]

---

## 7. What all of this adds up to [I]

1. Every system answers the same question: can the player watch an animal and work out what it wants?
2. The animals are autonomous but shallow. Each has a home, a diet, a few fears, a clock and limited
   senses. Depth comes from many of them overlapping in a small room.
3. Honesty about limits is the source of play. Animals cannot see through walls, lose track, guess, get
   stuck, slip. The player wins by exploiting exactly those limits.
4. The simulation is tuned to look balanced, not to be balanced, and the designer keeps a hand on
   probabilities, never on scripts.
5. The technique is cheap everywhere: two short physics routines, one random sample per limb per tick, one
   texture read for a shadow, a percentage per tick for an off-screen kill. The expense is in the hundreds
   of hand-tuned special cases per species.

---

## 8. Translating to Ebblight [I]

Proposals only, against our fixed numbers (320 x 180, 64 x 36 tiles of 5 px, 12 rooms, tide cycle of 4 to 5
minutes, WebGL2, the pixel-room pipeline). Design agents decide.

### 8.1 Scale check

1. Their screen is about 68 x 38 tiles of 20 px (inferred from a 1366 x 768 screen texture mentioned in
   D078). Ours is 64 x 36 tiles of 5 px. Same room complexity in tiles, one sixteenth of the pixels.
   - Their layout grammar in tiles (corridor widths, gap sizes, room shapes per species) carries over.
   - Their per-tile detail does not. A 5 px tile cannot carry a 30-slice object. Our depth and detail must
     come from structures several tiles wide and from the bake's noise and lighting.
2. Their player animal is roughly one tile wide (my estimate from having seen the game; not sourced). Ours
   would be about 5 px wide. Limbs are single pixels. Whatever we draw must read as a silhouette of a dozen
   pixels plus one glowing organ.

### 8.2 Bodies and motion

3. Fixed simulation tick with interpolated drawing. They use 40 per second. All constants in ticks.
4. Implement exactly two primitives first: chunk update and mass-weighted distance bond with elasticity
   (1.1 item 3). Everything else is built from them: chain for tails and eels, one-sided bond for
   collisions, temporary bond for bites and carrying.
5. Give every species a body plan as data: chunk count, radii, masses, bond lengths, elasticity. Mass ratio
   is the rule for who drags whom, including the player being carried off.
6. Implement the footing counter (1.3 item 16) as the single switch between "driven" and "rag doll". Tide
   currents, falls and hits should all work by breaking footing, not by special states.
7. One limb solver for all species: ideal point, temporary point, current point, one random sample per limb
   per tick (1.4). We can sample inside the limb's reach instead of the whole room to converge faster.
   Keep: longest-held grip releases first, paired limbs in opposite phase, long steps, some unevenness.
8. Keep a strict split: gameplay chunks versus a cosmetic module that never feeds back and is skipped when
   the creature is not on screen.
9. Budget hand-tuning time per species. Their figure is a week or more each. Our first version should have
   few species, done properly.

### 8.3 Senses built on light

10. Their soft visibility model (2.5 item 35) is the right shape for "everything that glows can be seen".
    Proposed terms: distance falloff, forward-centred cone, target movement, target's own glow level,
    ambient light on the target, water surface penalty, line of sight last. Player glow becomes the
    camouflage multiplier they applied to crouching.
11. Species should differ mainly by senses: one that sees only glow, one that sees only movement, one that
    hears, one that feels along its arms. That gives the player different ways to be safe from each.
12. Ghost tracker with 1 ghost for simple species and 3 or 4 for clever ones. Ghost speed below the
    target's. Dimming the organ and changing direction behind cover then works as a real trick.
13. Noise attribution to the nearest remembered creature gives misdirection for free.

### 8.4 Decisions

14. Utility comparer with modules reporting 0 to 1 and a bias toward the current behaviour. Start with:
    hunger, threat, tide, rest. Species character is the weights.
15. Relationship table as data: one-way, type plus intensity, inherited by family, filtered each tick by
    context (hunger, injury, the target's glow, jaws full).
16. Three base stats per individual seeded from its ID, derived stats with a random window, weak link to
    looks.
17. Replace their rain module with a tide module: urgency from the time until this animal's current ground
    becomes illegal for its body type and from the distance to its refuge. They wanted distance in theirs
    and did not have it.

### 8.5 Tide against baked maps

18. They chose static terrain because AI maps are baked (2.8 item 59). Our water moves. Proposal: quantise
    the tide into a few levels and bake per body type per level: legality, exit-to-exit cost, refuge
    distance. Switch tables as the tide crosses a level; animals re-plan on the switch.
19. Give each species a water relationship as they did: air only, surface, amphibious, aquatic.
20. Use their "stranded" idea as a feature: when no refuge is reachable at the new level the animal panics.
    Low tide strands deep hunters in pools; high tide strands grazers on ledges. That is the food chain
    turning over on a clock.
21. Each abstract node carries a submerged flag per tide level.

### 8.6 Abstract simulation for 12 rooms

22. Nodes: every room exit, every den, every feeding site. Per body type and tide level: a cost between
    every pair of nodes in a room, or impassable.
23. Abstract creature record: species, seed, node, route in node space, timer, hunger, carried item, home
    den, memory of the player.
24. Tick abstract rooms a few times per second with elapsed time, staggered. Encounters are a probability
    per tick from the relationship intensity. Small grazers can be counts per node.
25. Realise the current room fully. On crossing an edge, place arrivals along their routes by elapsed time
    and never in open view; they come in by exits and dens.
26. Glow growths are a stock per feeding site that grazers draw down and that regrows. When one site is
    eaten out, favour another. Looks balanced beats is balanced: restock and clamp populations by rule
    rather than hoping a food web settles. Their experience says it will not.
27. Designer controls are probabilities per room per species: attract, avoid, forbid. No scripts.
28. Keep a debug overlay of the abstract world from day one. They did.

### 8.7 The Ebb as the cycle

29. Functions to reproduce (4.4): shared clock, short outings with a clear goal, elastic map, reset,
    scheduled spectacle.
30. Announce it the way they do, in the world: whole-scene palette shift, sound, animals moving to refuge
    as visible traffic, a quiet moment before the turn.
31. Their old build ran a 2 minute cycle; they later preferred longer with some randomness. Our 4 to 5
    minutes sits between. Consider a small random band.
32. Food before rest, with a small carry-over, and feeding sites that deplete, so each outing reaches
    further.

### 8.8 Rendering

33. Our G-buffer already has what their one magic trick needs: depth into the wall per pixel.
34. Creature shadow on scenery as a single read: for a lit pixel, look in the creature mask at an offset
    along the direction to the light, scaled by that pixel's depth. Our lights are local lamps, so the
    direction varies per lamp. This is far cheaper than marching and is what makes a sprite sit in a baked
    scene.
35. Put creatures at a fixed depth plane inside the scene. Nearer foreground (pipes, gratings, hanging
    growth) covers them. That gives hiding places and depth at once.
36. Lamp relief from depth alone (6.5 item 30): for each lamp, compare a pixel's depth with the pixel one
    or two steps toward the lamp. Deeper neighbour: highlight. Nearer neighbour: small contact shadow. Two
    reads per lamp, no march. It is the cheapest way to make brick courses, rivets and pipe flanges catch
    a moving light, and it complements the marched terrain shadows we already have.
37. Palette lookup with depth as an axis, per room, plus one global blend toward a "flood" twin of each
    room palette. Hand-make the twin; do not rely on a straight blend.
38. Take their dark-room findings as rules:
    - solid versus background must stay readable without relying on "dark means solid";
    - anything between the viewer and a light is darkened so it reads as back-lit;
    - prefer big chunky masses with raised relief over fine detail near lights;
    - the player's outline is always visible, lit or not, and foreground shapes show as cut-outs where
      they cross it;
    - judge darkness in motion; a still screenshot under-sells it, and critics comparing screenshots must
      know that.
39. Moving lights are analytic radial lamps with stepped falloff, as in our pipeline and as in theirs.
    Their fake bounce (extra lamps where strong light lands, tinted by the surface) is a cheap complement
    to our baked static glow.
40. Bloom from emitters only, additive only, cut by anything in front.
41. Creatures: flat near-black body from the room palette, one emissive organ whose colour is the species
    and whose pulse is the mood. No partial transparency; dither instead. Check every species in greyscale
    and as a pure silhouette.
42. Glow as a consumable light: a dead glower fades over a couple of minutes; a glower dims when it is
    about to bolt.
43. Water surface as a 1D row of points with neighbour averaging and damping; distortion below the surface;
    darker below the line.
44. Keep the world still, with one slow movement so the stillness reads as intended. Spend the rest of the
    motion on animals and water.

---

## 9. What we should take

Principles and techniques only.

1. Creature bodies as a few physics points with mass-weighted distance bonds; no stored animation frames.
2. A fixed simulation tick with interpolated drawing.
3. A hard split between the gameplay body and a cosmetic layer drawn on top that never feeds back.
4. Work backwards: a plain game movement along the path first, then limbs that seek contact, then gravity
   when contact is lost. The body is pulled by the AI; the limbs justify the motion afterwards.
5. Invent animals nobody has seen move, and a world strange enough that clumsy, jerky motion fits.
6. A footing counter that switches a body between "in control" and "rag doll", so slips, hits and falls
   need no special animation.
7. Limb placement by scoring candidate holds and improving by one random sample per tick; release the
   longest-held grip; opposite-phase pairs; long, slightly uneven steps.
8. Dead, stunned and hurt are the same body with behaviour switched off or limbs limp.
9. Small readable signs of state on the body: where it looks, how fast it pulses, a shiver on hearing.
10. Individuals generated from a seed, with a few personality numbers that bias behaviour and, weakly, looks.
11. AI built for trickability: simple plans, visible commitment, predictable when hunting, loose when idle.
12. Modular AI: a thin species coordinator over shared modules; a species uses only the modules it needs.
13. Utility scores from 0 to 1 with a bias toward the current behaviour.
14. A data table of one-way relationships between species with a type and an intensity, inherited by
    family and filtered by context every tick.
15. Creatures know the map and never know where others are; they act on sightings, sounds and guesses.
16. Ghost tracking of unseen targets, with fewer ghosts for stupider species.
17. Soft visibility built from combinable factors, with line of sight tested last.
18. Hearing that can be attributed to the wrong animal.
19. Species defined by their senses and their body's reach, so each needs a different answer.
20. Threat maps, sampled destinations and a short panic state for fleeing.
21. Path finding per body type on one shared grid; baked per-exit distance, dead-end and accessibility
    maps; goal-to-start searches spread over ticks.
22. Dens as homes: spawn there, return for the cycle, when hurt, to stow food.
23. A persistent world in two resolutions: full simulation where the player is, timers and probabilities
    elsewhere, with careful rules for crossing between the two.
24. Nodes per exit, not per room; baked costs between nodes per body type.
25. Swarm animals as counts when off screen.
26. No triggered spawns and no scripted creatures. The designer adjusts probabilities per room and species.
27. Aim for a world that looks balanced; restock and clamp by rule rather than simulate nutrition.
28. A shared cycle that structures every outing, announced in the world by colour, sound and animal
    traffic, never by an alarm.
29. Rest that needs food, with a small carry-over; food that runs out locally.
30. Progression by learning the world's signals.
31. Dense single-screen rooms for encounters; rooms shaped for the species meant to use them; several
    routes; everything a little too big for the player.
32. Travel links that creatures use too, and that announce what is coming through.
33. Scenery baked once with a depth value per pixel, and that depth driving every dynamic effect.
34. Creature shadows on scenery by a single depth-scaled lookup.
35. Creatures placed at a depth plane inside the scene so foreground covers them. Edge highlights and
    contact shadows under local lights from a depth comparison one or two pixels toward the light.
36. Palette lookup indexed by tone and depth; whole-scene palette blends for the cycle.
37. Whole-image unifying passes after tiling: erosion, growth, grime.
38. Strict value bands; flat, mostly dark creatures; one accent colour that carries species and mood;
    species distinguishable in greyscale.
39. No partial transparency; stepped gradients and dither.
40. A still world and moving animals.
41. Lights as analytic radial sources; fake bounce with extra lights; bloom from emitters only.
42. Back-lit darkening and chunky relief to keep dark rooms readable.
43. No HUD for creature state; sound carries what a HUD would.
44. Deliberate ambiguity about the ruin: never explain the builders.
45. A short list of world rules that every creature obeys (one for play, one for the fiction, one for the
    look), with the exceptions gathered in the player.
46. Encounters shaped by geography and den placement so that good scenes are likely, never guaranteed.

## 10. What we must not take

Some entries name things from the shipped game that sections 1 to 6 do not cover (story terms, a few
creatures and interactions). Those come from general knowledge of the game, not from the sources above.
Over-inclusion is harmless in this list.

1. **The player character**: a small white soft-bodied animal with long ears and a tail, its name, its
   silhouette, its hand-on-pole poses, its family of "pups".
2. **The creature roster and designs**: the family of wall-climbing reptiles colour-coded by head with
   pulsing head plates, tongues, spit or antennae; the masked giant flyer with tusks and feathered arms;
   the swarm of small bat-like flies and their hives; the cicada-like fliers that can be held to glide; the
   glowing hanging rodent on a rope; the jet-propelled fish; the walrus-like tall deer with antlers; the
   blind tentacled mass on long legs; the long-legged running birds; the electric centipedes; the sonic snail;
   the leeches; the garbage worm; the grappling tube worm; the spear-carrying antlered scavengers and their
   outposts, squads and trading; the worm grass; the pole-mimic plant. None of these shapes, move sets or
   signature tricks.
3. **Names and words**: "Rain World", "slugcat", every creature name, every region and sub-region name,
   "karma", "cycle" as their term of art, "shelter" doors as they present them, "iterator", pearls,
   "echoes", character names of their story.
4. **Glyphs and UI**: the karma symbols and the gate symbols; the shelter symbol; the row of food circles
   with a divider; the rain timer as a ring of dots; the pipe markings of three lines, dots and arrows;
   their invented scripts and graffiti; their map presentation as the animal's memory.
5. **Signature set pieces as a package**: lethal rain ending every cycle, sealed hibernation capsules that
   close and save, gates that need a karma level and work as water-powered airlocks. We have a tide,
   not rain. Our dens, saving and route locks must be our own designs.
6. **Layouts**: any room, region or world layout, the industrial-suburb-to-superstructure sequence, the
   specific set-piece rooms. Our map is drawn from scratch for the waterworks.
7. **Art**: their tiles, props, palettes, tile source images, level renders, creature sprites, the tilted
   30-slice perspective look as a recognisable signature, their graffiti and signage, their illustrated
   menu art. No image from the game is to be downloaded, traced, sampled for colour or used as a texture.
8. **Sound and music**: any audio, the threat-layer tracks, creature calls.
9. **Code and data**: nothing from the game's assemblies, the modding community's decompiled code, or the
   level editor's source. The short tutorial snippet in the devlog is described above in words; write ours
   fresh.
10. **Story and lore**: the cosmology, the cause of the rain, the builders, the ending.
11. **Specific signature interactions**: carrying a mask to scare predators, spearing a wall to make a
    pole, riding a held flier for a long jump, a predator's head deflecting spears. Find our own from our
    own premise: light, tide, water, darkness.

Also avoid by our own brief: lizards with coloured heads in any form. The principle "one accent colour
carries species and mood" stays; the accent must be a luminous organ of our own design on bodies that are
not reptiles.

---

## 11. Open questions and things not verified

1. The GDC talk itself was not watched. Section 1.4 rests on the developer's written summary of it.
2. Real chunk radii, masses, friction and gravity values in the shipped game: unknown.
3. The exact palette image layout in the shipped game: only the 2014 size and the modders' description of
   rows.
4. Whether the shipped game still tests one random foothold per limb per tick: the description is from
   March 2016, a year before release.
5. Shipped cycle, food and reputation numbers are from wiki search snippets, not from pages I could open.
6. The modding wiki's account of abstract creatures was not read. Section 3 is the developers' description
   from 2014 to 2016; class and field names in the shipped game may differ.
7. How many rooms around the player are kept fully simulated in the shipped game: one devlog test mentions
   "five realized rooms", no rule was found.

---

## 12. Sources

### 12.1 Development log archive (primary)

Original thread: "Project Rain World" on the TIGSource forums, 2012 to 2017, by Joar Jakobsson (JLJac) and
James Therrien (jamesprimate). Read from the community archive by candlesign:

- Site: https://candlesign.github.io/Rain-World-Devlog/ (did not resolve from here)
- Repository actually read: https://github.com/candlesign/Rain-World-Devlog
- Page `nnn` was fetched as
  `https://raw.githubusercontent.com/candlesign/Rain-World-Devlog/main/Pages/nnn.html`
  and is published as `https://candlesign.github.io/Rain-World-Devlog/Pages/nnn`.

| Code | Dates covered | Used for |
|---|---|---|
| D001 | 24 Mar to 6 Apr 2012 | first design, perception states, food chain of three |
| D003 | 23 Apr to 4 May 2012 | level editor: effects, light, two effect colours, shortcuts |
| D006 | 27 Jul to 29 Aug 2012 | editor structure, early world layout |
| D010 | 7 Nov to 17 Dec 2012 | "soft and hard", characters built from parts |
| D015 | 30 Jul to 22 Aug 2013 | drawing limits of the level image |
| D020 | 9 Dec 2013 to 4 Jan 2014 | exit distance maps, off-screen time skip |
| D022 | 10 to 17 Jan 2014 | fake scripts, "almost understanding" |
| D023 | 17 Jan to 7 Feb 2014 | 30 layers, first dynamic shadow idea |
| D026 | 2 to 26 Mar 2014 | chunks and bonds, camera-owned sprites, all rooms simulated |
| D027 | 27 Mar to 2 May 2014 | custom collision, pipes detach from rooms |
| D028 | 2 to 8 May 2014 | per-pixel level encoding, shadow lookup |
| D029 | 8 to 23 May 2014 | cosmetic module, tail, "not as procedural as you might think" |
| D030 | 26 May to 5 Jun 2014 | arm probes, cameras per screen |
| D031 | 5 to 11 Jun 2014 | baked perspective, tile classes for movers |
| D032 | 11 Jun to 3 Jul 2014 | creature templates, abstract rooms, node per exit |
| D033 | 4 to 21 Jul 2014 | connectivity mapper, abstract creatures, two brains |
| D034 | 24 Jul to 8 Aug 2014 | abstract statistics, AI goals, tracker and ghosts |
| D035 | 8 to 22 Aug 2014 | footing counter, breeds as data, obstacle tracker |
| D036 | 25 Aug to 10 Sep 2014 | limbs, head, body mesh, colour restraint |
| D037 | 10 to 22 Sep 2014 | baked maps, threat map, relationships, modules |
| D038 | 23 Sep to 4 Oct 2014 | utility, field of view, idle, swarm counts |
| D039 | 4 to 13 Oct 2014 | dens, abstract update timing, rain utility, static world |
| D040 | 14 to 22 Oct 2014 | IDs, graphics update order, water start |
| D042 | 27 Oct to 12 Nov 2014 | palette fade, water and AI, pipe visuals |
| D044 | 26 Nov to 10 Dec 2014 | abstract versus realised conflict, item permanence |
| D045 | 11 to 24 Dec 2014 | world hierarchy, rain as timer, per-pixel art |
| D046 | 24 to 30 Dec 2014 | AI plug-ins, looker, layout rules, shadow-only sprites |
| D047 | 5 to 17 Jan 2015 | voxel volume, food depletion |
| D048 | 17 to 23 Jan 2015 | two-layer tentacles |
| D049 | 25 Jan to 4 Feb 2015 | AI base class, visibility maps, sky nodes, no transparency |
| D050 | 4 to 12 Feb 2015 | threat map, ghosts, off-screen cost |
| D052 | 25 Feb to 3 Mar 2015 | rivalry, "not a proper simulation", water surface |
| D053 | 4 to 16 Mar 2015 | dens as spawn points, darkness, light falloff |
| D054 | 17 to 24 Mar 2015 | the single big shader, depth plane of sprites |
| D055 | 24 Mar to 6 Apr 2015 | perspective, dynamic relationships, migration, bloom |
| D056 | 6 to 15 Apr 2015 | flat colour, relationship tracker |
| D057 | 15 to 23 Apr 2015 | purpose of abstract space, gates, prop depths |
| D058 | 23 to 29 Apr 2015 | chunk and bond code, glowing prey as lamp |
| D059 | 29 Apr to 11 May 2015 | dark-room readability, gates, den placement |
| D060 | 12 to 22 May 2015 | region crossing, dark regions, rain mask |
| D061 | 22 May to 2 Jun 2015 | rain stages, palette system, "most creatures are black" |
| D062 | 3 to 11 Jun 2015 | bounce light, vision as floats |
| D063 | 13 to 22 Jun 2015 | hearing, spotted signals, sprite construction, fog |
| D064 | 23 Jun to 4 Jul 2015 | soft vision, room types |
| D066 | 15 to 28 Jul 2015 | tall walker legs, "grim cartoon", noise reduction |
| D067 | 28 Jul to 13 Aug 2015 | perspective rules, dither, pits |
| D068 | 13 to 27 Aug 2015 | 30 bitmaps, depth as the one trick, ecological niche |
| D069 | 27 Aug to 10 Sep 2015 | "smoke and mirrors", blind hunter, pack hunters |
| D070 | 10 to 30 Sep 2015 | foot scoring by ray traces, rooms per species |
| D072 | 20 Oct to 1 Nov 2015 | 2 to 10 chunks, 40 ticks, movement-only vision |
| D073 | 2 Nov to 14 Dec 2015 | independent agents, map |
| D074 | 14 to 29 Dec 2015 | silhouette break-up |
| D075 | 30 Dec 2015 to 8 Jan 2016 | personality stats, stuck handling |
| D076 | 8 to 19 Jan 2016 | pointing, flat creatures, ruin as dream |
| D078 | 25 to 31 Jan 2016 | no scripting, room count |
| D079 | 31 Jan to 28 Feb 2016 | screen count, scoring candidates |
| D080 | 29 Feb to 21 Mar 2016 | limb solver, attraction tool, karma, cycle length |
| D081 | 21 Mar to 8 Apr 2016 | cycle numbers, food, reputation |
| D082 | 8 to 28 Apr 2016 | seeds, squads |
| D083 | 28 Apr to 26 May 2016 | food items, one screen one room |
| D085 | 31 Jul to 14 Oct 2016 | threat music, playtest lessons |
| D086 | 17 Oct to 19 Dec 2016 | design intent |
| D090 | 29 Mar to 2 Apr 2017 | pack leader |

### 12.2 Community technical notes (read directly)

- Level colour encoding key (red, green, blue channel meanings):
  https://gist.github.com/EtiTheSpirit/97dfdc63f667e19acb6314dc8c1e2d18
- Custom tile notes (tile image format, colour meanings):
  https://gist.github.com/EtiTheSpirit/7513dbd4ac84afea746abf7625320894
- Rained level editor, level format notes:
  https://github.com/pkhead/rained and
  https://raw.githubusercontent.com/pkhead/rained/main/level-format-docs.txt
- Custom Regions Support readme (region files, connection line syntax):
  https://github.com/Garrakx/Custom-Regions

### 12.3 Read directly, secondary

- Wikipedia, "Rain World": https://en.wikipedia.org/wiki/Rain_World

### 12.4 Search-result text only (pages not opened)

- GDC talk, "The Rain World Animation Process", Jakobsson and Therrien:
  https://www.youtube.com/watch?v=sVntwsrjNe4
- Game Developer, "Video: Animating Rain World and its many squishy, stretchy creatures":
  https://www.gamedeveloper.com/art/video-animating-i-rain-world-i-and-its-many-squishy-stretchy-creatures
- Game Developer, "Crafting the complex, chaotic ecosystem of Rain World":
  https://www.gamedeveloper.com/design/crafting-the-complex-chaotic-ecosystem-of-i-rain-world-i-
- Unity blog, "Exploring procedural design in Rain World: The Watcher":
  https://unity.com/blog/exploring-procedural-design-rain-world
- PlayStation Blog, "Rain World: Surviving in a Living Ecosystem":
  https://blog.playstation.com/2017/01/16/rain-world-surviving-in-a-living-ecosystem/
- Rain World Modding wiki, "Behavior": https://rainworldmodding.miraheze.org/wiki/Behavior
- Rain World Modding wiki, "The Architecture of Rain World":
  https://rainworldmodding.miraheze.org/wiki/The_Architecture_of_Rain_World
- Rain World Modding wiki, "Level Editor": https://rainworldmodding.miraheze.org/wiki/Level_Editor
- Rain World wiki, "Rain": https://rainworld.miraheze.org/wiki/Rain
- Rain World wiki, "Lineage System": https://rainworld.miraheze.org/wiki/Lineage_System
- Modding API reference, relationship types:
  https://rwmodding.github.io/api/Global.CreatureTemplate.Relationship.Type.html
- PC Gamer, Downpour survival tips: https://www.pcgamer.com/rain-world-downpour-survival-tips
- IGDA "Dev on Air" with Joar Jakobsson (listed by Wikipedia, not watched):
  https://www.youtube.com/watch?v=vlMTnuGGNxM
