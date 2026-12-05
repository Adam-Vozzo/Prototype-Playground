# Research: Disney's twelve principles for Ebblight's rigs

For R14 and `CRITICS.md` 2.9. Thomas and Johnston, *The Illusion of Life* (1981), read for procedural
rigs at 320 x 180 and 60 ticks a second, flesh against iron, one animal under the player's hand.

## 0. How to read this file

- **[S]**: from a source searched today (section 14). **[K]**: the writer's own craft knowledge; its
  numbers are proposals for this game. R-numbers: `RULINGS.md`. Round 1: `rounds/round-1-critics.md`.
- 1 tick = 16.7 ms. "Spacing" = distance a point moves between two ticks. "Drawn area" = pixels the
  rasteriser sets for one body.

### 0.1 Three facts of this medium that bend every principle [K]

1. **One pixel is the quantum.** A change under 0.5 px rounds away; a 0.3 px settle is nothing; a
   0.5 px wobble across a rounding edge is a 1 px flicker. Every designed offset is 0, or 1 px or more
   held long enough to see.
2. **Slow motion becomes stair steps.** 0.1 px per tick steps once every 10 ticks. An ease tail under
   about 0.25 px/tick reads as a hold, then a jerk. Eases here are short; the tail is a hold or a 1 px
   settle.
3. **Fine time, coarse space.** Timing is exact to 17 ms, but a 6 px body cannot show a 10-step ease.
   Put subtlety in time (holds, delays of 2 to 6 ticks) and spend space (1 to 3 px) on key poses.

**Two kinds of body.** Lasseter (1987) says movement shows how rigid an object is, parts of different
materials should respond differently, and "an object need not deform in order to squash and stretch":
his hinged lamp folds and extends instead [S]. That is R14's "flesh deforms, iron does not". For iron,
the principles move to the joints, the guides, the light and the water [K].

## 1. Squash and stretch

- **Original.** A body changes shape under force (flat on impact, long in fast motion) while its
  volume stays the same; this shows what it is made of. Lasseter calls constant volume the key rule
  [S].
- **Here.** Flesh only: the player's spine, a Float's dome and gut, sacs, plumes. In 2D keep drawn
  area: lengthen by s, thin by 1/s [K]. On a 6 px body only whole pixels count: 1 px is 17 %, 2 px is
  33 %. Pixel-art practice works in 1 to 3 px shifts, widens a squash as it flattens, and keeps it to
  a few frames so it is over before collision matters [S]. Squash on contact, stretch on speed.
- **Measure.** Area chart per tick. Pass: area within 15 % of rest every tick; length or height
  changes 1 px or more at the event, visible 3 to 6 ticks; rigid parts' area constant to the pixel
  [K].
- **Fails** [K]. (a) Verlet links that lengthen under load: rubber, area grows. Clamp link length; put
  stretch in the pose, not the solver. (b) Scaling about the centre lifts the feet; squash about the
  contact. (c) A rigid part that changes size (round 1: Lintel tines grew with the drop). (d) 0.4 px
  squash: nothing or flicker.
- **Iron.** Never changes shape. Its squash is a joint: knees fold, the beam sinks 1 to 2 px on its
  stilts, a slot narrows (after Lasseter's lamp) [K]. **Player.** Stretch on the press tick, squash on
  the landing tick; neither touches the collision box (R14).

## 2. Anticipation

- **Original.** A small move the opposite way before the main action (crouch before a jump). It
  prepares the audience so the action reads, and shows effort.
- **Here.** Two opposite jobs. On an animal's attack it is the tell, the player's warning: longer is
  fairer. On the player it is a cost: wind-up before a jump makes input feel late. Game animators name
  this tension: designers want little anticipation, animators more, and enemy telegraphs are where
  length is wanted [S]. A games remedy: change pose on the press tick so input is answered at once
  [S].
- **Measure.** Spacing chart along the action's axis: displacement goes the wrong way first. Count
  ticks from the first wrong-way pixel to the first right-way pixel. R14 floors: 3 ticks small animal,
  12 big, up to 30 for an attack. For a tell also count changed pixels (round 1's Lintel: 14 px in
  22 ticks, failed).
- **Fails** [K]. (a) None: a simulated body that moves the tick its target moves has no intent. (b)
  Any on the player's input path. (c) A tell that is a tiny light while the body is still. (d) One
  length for every move, big or small.
- **Spring trick** [K]. A second-order follower with a negative response term starts the wrong way
  first; `kit/spring.ts follower(f, z, r)` has that term (t3ssel8r's form; his notes say r moves the
  system's zero [S]). Free small anticipation for loose parts. Not a tell: a tell is a designed pose.
- **Iron.** Mechanical: a latch lifts, the beam rises 2 px (R12), a wheel backs a quarter spoke, water
  rings. **Player.** No delay. The crouch shows on landing and while a jump is buffered (R14).

## 3. Staging

- **Original.** One idea at a time, unmistakable: the clearest pose, the readable silhouette, the rest
  quiet.
- **Here.** No camera, so staging is silhouette, contrast and quiet. The acting part is the strongest
  moving contrast near it; the rest of the body freezes during a tell; the tell shows in light or
  water first (R14). An action that does not change the outline at 1x in greyscale did not happen [K].
- **Measure.** Onion skin at 1x, greyscale. Pass: the key pose's outline differs from rest by 2 px or
  more where it is not inside another dark mass; during a tell, pixels changed outside the acting part
  are under 20 % of those inside it [K].
- **Fails** [K]. Everything moving a little at once (springs everywhere); action against ink of the
  same value; two animals acting on the same tick in the same area.
- **Iron.** One big prepared action, nothing else moving. **Player.** Never hidden by its own details
  or by props (round 1: rungs drawn over the climbing body).

## 4. Straight ahead and pose to pose

- **Original.** Draw frame after frame in order (fluid, drifts) or key poses first and fill between
  (planned). Most work mixes them.
- **Here.** Simulation is straight ahead; key poses are pose to pose. A rig needs both: named key
  poses with tick counts the controller drives toward, simulation for what lies between and hangs off
  [K]. Rosen's GDC 2014 talk is reported to get fluid procedural motion from very few key poses [S].
- **Measure.** Contact sheet: each named key pose found on its tick (within 15 %), matching the model
  sheet. Two cycles of one action never match pixel for pixel (seeded jitter) [K].
- **Fails** [K]. Physics only: no readable pose anywhere, so no character (ragdoll, jelly). Keys only,
  linear blends, nothing simulated: a puppet.
- **Iron.** Mostly pose to pose (up, down, open, shut). **Player.** Input picks the key, simulation
  fills; every key reachable within 1 to 2 ticks from any state [K].

## 5. Follow-through and overlapping action

- **Original.** When the body stops, loose parts carry on and come back; parts start and stop at
  different times. Nothing stops all at once.
- **Here.** Tails, plumes, sacs, ropes, outriggers: chains or second-order followers, tuned by
  frequency and damping [K]. Game animators layer secondary motion over the main action [S].
- **Measure.** Spacing chart, body and loose part together. Pass: the part starts 2 to 6 ticks after
  the body, passes rest by 1 px or more, settles in 10 to 30 ticks; one body's parts stop on 3 or more
  different ticks [K].
- **Fails** [K]. (a) Overdamped: lags, never passes rest; reads dragged. (b) Underdamped: jiggles;
  reads floaty or jelly. Damping ratio about 0.4 to 0.7 for flesh. (c) Overshoot under 0.5 px. (d) One
  spring for every part, so all settle on one tick.
- **Iron.** No wobbling plate. Follow-through is at joints and in hung things: the swinging stilt
  lands 3 to 6 ticks after the beam stops (round 1, passed), a counterweight bounces once, drips fall
  after the comb lifts. One 1 px overshoot, then rest: a jolt, not a wobble [K]. **Player.** Never
  blocks input; games return control before follow-through ends [S].

## 6. Slow in and slow out

- **Original.** Motion starts and stops slowly: more drawings near the keys, fewer in the middle.
- **Here.** Flesh: spacing rises and falls. Driven iron (comb on guides, rack door): constant spacing,
  ends are a jolt and a settle (R14). Eases are short (fact 0.1.2): a 12 px smoothstep over 24 ticks
  peaks at 0.75 px/tick, and its first and last 3 ticks each move under 0.25 px [K].
- **Measure.** Spacing chart. Flesh passes if the peak tick is in the middle third and the first and
  last ticks are under 40 % of peak. Driven iron passes if the middle is constant to 10 % and the stop
  reaches 0 within 1 to 2 ticks, then rebounds 1 px [K].
- **Fails** [K]. (a) Floaty over-easing: long smoothstep tails on everything; no weight, all syrup.
  (b) Linear flesh. (c) Eased iron that should stop dead. (d) Smoothing the player's position.
- **Player.** Physics owns translation (run reaches 56 px/s in 6 ticks). Only pose layers ease.

## 7. Arcs

- **Original.** Living things move on curved paths; straight paths look mechanical.
- **Here.** Feet, heads, tail tips, thrown bodies on arcs; only hardware on guides is straight (R14).
  Two-bone IK gives arcs for free if the swing target lifts mid-swing [K].
- **Measure.** Onion skin of one point. Pass: a swinging foot lifts 2 px or more mid-swing (R14); a
  dart leaves its chord by 1 px or more; the tail tip's path is not the body's path shifted [K].
- **Fails** [K]. Linear foot target (slide, then pop); IK knee flipping sides (1-tick pop); arcs that
  round to straight.
- **Iron.** Straight on guides, and the contrast is the language; spokes turn on a true circle.
  **Player.** The jump is a parabola already; head leads it, tail trails it.

## 8. Secondary action

- **Original.** A smaller action that supports the main one without competing.
- **Here.** Rings where feet break the line, the sac's breath on a walk, drips after the comb lifts
  (R14); life at rest (R12: plumes, sac, tail curl).
- **Measure.** Each main action has at least one; its pixel count and peak brightness are below the
  main action's [K].
- **Fails** [K]. Brighter than the action (round 1: open Stud slots brighter than food); on a fixed
  timer, beating like a metronome.
- **Iron.** Its secondaries are the world's: water, drips, light. **Player.** Never hide the outline.

## 9. Timing

- **Original.** The number of drawings sets speed, and so weight, mood and meaning.
- **Here.** Weight is tick counts (R14); big is slow. Round 1: Stud hops 1 px every 20 ticks; Float
  darts 6 px in about 6 ticks, holds 52 to 80; Lintel carries its beam 12 px in 24 ticks, holds 36.
  Holds carry as much as moves [K].
- **Measure.** Timing table: ticks per phase within 15 % of `MOTION.md`. Alarm may shorten holds,
  never an attack's anticipation (R14).
- **Fails** [K]. One rhythm for everything; holds cut so nothing reads; a heavy part on a spring as
  quick as a light one; timing tied to frame rate instead of ticks.
- **Iron.** Long holds, short moves, sharp stops. **Player.** Physics fixes it (apex 14.08 px in 27
  ticks); its timing lives in poses (a 4-tick landing squash, a 2 to 3 tick tail lag).

## 10. Exaggeration

- **Original.** Push poses and actions past realism so the idea reads, true to the character.
- **Here.** A realistic squash at 1x is 0.3 px: nothing. A 2 px squash on a 6 px body is right (R14).
  Exaggerate time too: a 30-tick tell is longer than a real animal would give [K].
- **Measure.** Every pose change that matters is 1 px or more at 1x and reads in greyscale (R14).
- **Fails** [K]. Correct but invisible; rubber everywhere; exaggerated iron shape (breaks R11).
  **Iron:** exaggerate effects (rings, jolts, light), never shape. **Player:** pose, never collision.

## 11. Solid drawing

- **Original.** Weight, volume and balance; no twins (both limbs doing the same thing at once).
- **Here.** Same area and silhouette in every pose; mass over the feet that carry it; no twins in one
  body, no neighbours in step (R14); planted feet never slide; no stray pixels on turning parts.
- **Measure.** Area chart (as 1). A loaded foot moves 0 px. Twins: compare left and right limb angles
  and neighbours' gait phases per tick; pass if none match for more than 4 ticks running. Isolated
  1 px islands on a turning part: 0 [K].
- **Fails** [K]. Same seed and rate for every individual; IK legs in equal phase; a body tipping past
  its support with no reaction; thin parts that break into dots at some angles.
- **Iron.** Volume is free; balance is not: a beam is level only over two planted stilts.

## 12. Appeal

- **Original.** A character we want to watch: clear design, readable personality. Villains too.
- **Here.** From behaviour and the hardware rhyme, never a face (R14): the others done in one animal's
  own way. A Float's bob and dart is not the Lintel's hold and jolt.
- **Measure.** A critic who has not read `MOTION.md` gives three words per animal from its principles
  sheet; pass if 2 of 3 match `MOTION.md` [K]. **Fails** [K]: same springs on every animal; noise
  taken for life; so much life that nothing rests.

## 13. How the principles combine [K]

- **Weight** (what it is, how heavy): timing, slow in and out, squash and stretch, follow-through,
  solid drawing. Wrong here, nothing else helps.
- **Intent** (what it will do): anticipation, staging, key poses, exaggeration. These make a hunter
  readable and a tell fair.
- **Appeal** (why we watch): arcs, overlap, secondary action, appeal.
- **Order to add them to a rig**, checking each before the next:

1. Key poses with tick counts (4, 9): contact sheet.
2. Spacing between them: eases for flesh, constant plus jolt for iron (6): spacing chart.
3. Contact: planted feet, weight over support (11).
4. Squash and stretch on flesh (1): area chart.
5. Anticipation for every state change; the tell for attacks (2, 3).
6. Arcs on feet, head, tail (7).
7. Follow-through and overlap (5): stop ticks differ.
8. Secondary action and life at rest (8).
9. Exaggerate whatever did not reach 1 px (10); then judge appeal (12).

This order matters because later layers hide earlier faults: springs smear a bad key pose into a
floaty one, and the fault then looks like a damping problem. **For the player** physics is step 0 and
is never touched; poses lay over it on the input tick (stretch, landing squash, buffered crouch), then
follow-through, then life at rest. Any principle that would delay response is dropped for the player.

**What a capture must contain** [K]. Per animal per action (R14's principles sheet): onion skin of
consecutive ticks at 1x (2, 3, 7, 11); spacing chart per tracked point, body and one loose part at
least (2, 5, 6); drawn-area chart split flesh and iron (1, 11); timing table (4, 9); greyscale still
of each key pose (3, 10, 12). Rigs expose these points: body centre, each foot, head, tail tip.

## 14. Sources

Read today: **search result summaries only**. Every page fetch was blocked by this session's network,
so no full text was read. Check [S] statements against the originals before quoting them.

- John Lasseter, "Principles of Traditional Animation Applied to 3D Computer Animation", SIGGRAPH 1987
  (copies at courses.cs.washington.edu, evl.uic.edu). Constant volume; motion shows rigidity;
  materials respond differently; "need not deform"; the lamp.
- "The 12 principles of animation in video games", gamedeveloper.com, adapted from Jonathan Cooper,
  *Game Anim: Video Game Animation Explained*. Anticipation contested between designers and animators;
  longer for enemy telegraphs; secondary motion as a blended layer.
- Christopher Totten, "12 principles for game animation", gamedeveloper.com. Principles bend for
  responsive control and collision.
- "6 mistakes that'll drain the juice out of your game", gamedeveloper.com (author not shown). Jump
  wind-up feels less responsive; snap stance on the press; return control before follow-through.
- "Why 90-year-old animation theory still matters for pixel art", sprite-ai.art guides; a Godot forum
  thread on pixel-perfect rendering. 1 to 3 px shifts; squash widens to keep area; brief squash;
  scaled low-res sprites look wrong.
- David Rosen, "Animation Bootcamp: An Indie Approach to Procedural Animation", GDC 2014 (GDC Vault
  listing). Few key poses, procedural blending.
- t3ssel8r, "Procedural Animation Video Notes" (Patreon), and a Godot gist of the same system.
  Frequency, damping, response; r moves the system's zero.

**Own knowledge, no source read today:** the original meanings (Thomas and Johnston not opened);
section 0.1; every measure and threshold not quoted from R14; every "Fails" list; damping 0.4 to 0.7;
negative response as anticipation; the iron variants; section 13. No other citation is claimed.
