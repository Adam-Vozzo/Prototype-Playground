# Planning and growing a game

Start by writing the moment you hope someone will tell a friend about. Then build
the smallest thing that could make it happen twice, with a different result the
second time. For a story or a discovery that only works once, build the lead-up
and the consequence.

| Where you are | What to do | What to leave for the next person |
| --- | --- | --- |
| [1. An idea](#1-plan-the-experience) | Pick the experience, the loop and the riskiest assumption. | A [one-page plan](docs/game-design/plan.md) and a test that could change your mind. |
| [2. A first build](#2-build-the-first-playable) | Make one situation playable, readable and easy to retry. | A route, controls, a repeatable starting state and a short capture. |
| [Building a model](#before-modelling-a-player-facing-object) | Choose a reference, plan the joints and inspect the first installed example. | The least forgiving angle, the fix and the same view after correction. |
| [3. A game that runs](#3-watch-someone-play) | Watch someone try, then change one cause of a problem. | What happened, what you changed and what still needs testing. |
| [4. A promising game](#4-expand-with-purpose) | Try a variation, then make a representative section to final quality. | A decision to extend, revise, cut or finish. |
| [Another agent is taking over](#5-hand-off-to-an-agent) | Give them a player problem, limits and a way to judge the result. | A [brief they can run](#prompts-to-copy) and one current record of decisions. |

Use the parts that help. A one-screen toy can finish at step 3. For an existing
game, read its own brief and latest handover, then play the current build before
changing the plan. Keep its commitments and cuts. [DESIGN.md](DESIGN.md) governs
the interface. [GAMEFEEL.md](https://github.com/Adam-Vozzo/Prototype-Playground/blob/main/GAMEFEEL.md)
covers the play surface. The [research notes](docs/game-design/research.md)
explain where the advice comes from and where it can fail.

## 1. Plan the experience

### Start with a player in a particular place

Write one sentence in their voice. Include the device, the situation and what
they'll learn to do. A useful sentence lets you turn down a feature.

> On the train, with one thumb, I can fold a flying letter thin enough to slip
> through a brass slot, then open it just in time to ride the warm air home.

**Foldpost** is a worked example throughout this guide. It's a design sketch.
There is no build or playtest data behind it.

![Three proposed Foldpost moments. A paper bird approaches a brass slot, folds flat inside it, then spreads its wings in rising air on the way to a lit window.](docs/game-design/foldpost.svg)

Choose two or three principles that settle real disagreements. Write down what
each costs. In Foldpost, **the player can see the next move** rules out a close
camera that hides the updraft. **Paper feels light** favours a flutter after
release, but the wings must open on input. **A delivery feels personal** buys
one small silhouette taking the letter at the window before we spend time on
a distance counter.

For a team, agree which principle wins a conflict. Here, seeing the gap beats
a beautiful crop. Ask which parts of the idea come from the owner, which are
inferences and which are yours to try.

### Draw one loop, then change it

Write out a turn in ordinary words. Include what the player knows **before**
acting and what becomes possible **after**. This applies the
[mechanics, dynamics and aesthetics framework and Daniel Cook's loops](docs/game-design/research.md#experience-and-choice).

| Moment | Foldpost |
| --- | --- |
| Read | The letter flies right on its own. The slot is too low for open wings. Ribbons rise just beyond it. |
| Predict | Folding will fit, but a folded letter sinks and can't catch the air. |
| Act | Hold to tuck. Release as the tail clears the brass. |
| Resolve | Release early and a wing clips brass. Stay folded too long and the letter falls below the rising air. Open over the vent and climb. |
| Learn and act again | A crease on the struck edge or a trail below the vent explains the miss. Retry immediately. On the next roof the slot is longer. Can you still judge where to open? |

**Play the second turn on paper.** Change one visible condition. What would
make a sensible person act differently? If one move always wins, try a cost or
a counterexample. If either move seems equally arbitrary, reveal a clue. If the
game tests execution, name the skill that improves even when the plan stays the
same. Failure should teach something the player can use.

Trace the longer arc too. What changes over a room, a session, and a return
visit, if there is one? Decide where someone can stop satisfied, what persists
and what a restart erases. Give a reward a job. A shortcut lets the player apply
knowledge. A new ability changes an old route. A thank-you in a window can be
the whole payoff.

| If the pleasure is… | Try this proof of the loop |
| --- | --- |
| Timing or mastery | In [Paddle Bounce](src/prototypes/paddle-bounce/index.ts), early and late earn the same points but suggest opposite corrections. Can the player adjust on the next bounce? |
| Strategy | Offer an immediate gain and a safer position. Change the next visible threat. Can a player explain when they'd give up the gain? |
| Exploration or story | A clue gives a reason to revisit a place. An earlier kindness opens a new way to ask for help. What can the player now infer or do? |
| Creative play | In [Glass Garden](src/prototypes/glass-garden/meta.ts), wiping reveals a detail. Watch whether someone chooses a new patch to uncover or a different viewpoint without a score. |
| Cooperation | Give each person a useful signal or action. Watch a handoff and a mistake. Can both contribute and recover, or does one person make every decision? |

### Choose the cheapest test that could disprove the idea

Rank unknowns by **how much of the design breaks if we're wrong** and **how
little evidence we have**. Choose one. Set a time or scope limit, name what
you'll fake, and say what result would make you stop. [Prototype case studies](docs/game-design/research.md#what-to-prototype)
show why the best test may use very different levels of detail.

| Uncertainty | First experiment | What would make you reconsider? |
| --- | --- | --- |
| Is the choice interesting? | Play a few paper turns with costs and outcomes visible. | The same move wins even when the situation reverses. |
| Can people feel the timing? | Real input, real screen size, simple collision shapes and instant reset. | Players predict the right moment but can't reliably express it. |
| Is the place worth exploring? | One composed arrival, an enticing landmark and a way to reach it. | A pretty view earns a glance, then nobody forms a destination. |
| Will the mystery hold together? | Walk the clues as cards or linked text in more than one order. | A missed clue blocks every path, or the answer arrives before the question. |
| Will it run? | The busiest plausible scene on a target device, with cheap stand-ins for everything else. | Meeting the frame budget removes the cue the game depends on. |

For Foldpost, build one slot, a vent and a window. Can someone distinguish an
early release from a late one and deliberately correct it? Lengthen the slot
with the vent still just beyond its exit. First verify that both are passable
and the same timed input can't clear both. Then watch whether the player
adjusts the release to the visible edge. Ask what they watched for on the
second attempt. Defer weather, upgrades, routes and collectibles.

**Ready to build** when another person can describe the first input, its
consequence, the next decision, the intended feeling, the largest doubt and
what is out of scope. Put those answers in the [plan](docs/game-design/plan.md).
A few lines per section are plenty.

## 2. Build the first playable

### Make the whole attempt work

1. Start on a safe, legible situation. Let the player try the main action
   without penalty, see its consequence, then meet a reason to use it.
2. Build one honest challenge, a success, a plausible mistake and a way back.
   For a toy, make a change, inspect the result, then alter or undo it.
   Keep essential cues even in the roughest version.
3. Make retry return to the same useful decision. Include a way to repeat the
   setup exactly. Expose a seed, preset or small test fixture where helpful.
   Put the few tunable values together with units.
4. Run the full attempt with temporary art. Then give **one** representative
   moment its intended look, sound and motion. If the pleasure depends on
   those qualities, prototype them alongside the rules from the start.
5. Remove prompts for a fresh variation. Look for transfer. If players need
   help, add the smallest useful cue where they get stuck, then test again.
   [Teaching and pacing evidence](docs/game-design/research.md#teaching-and-pacing) favours testing this in context.

### Direct the picture and sound

Pick a specific image you want someone to remember. Collect a few references
from games and from outside games. For each, record the source, the quality to
borrow and what you'll do differently. Keep track of the origin and permissions
of assets you actually ship. Translate mood words into instructions someone
else can draw, animate and hear.

| Decision | Foldpost direction | Review it in play |
| --- | --- | --- |
| Composition | A pale paper bird against blue roofs. Near-black shutters frame a narrow slit. The window sits high in open sky. | At phone size, where does the eye land first, second and third? Can you see the air before deciding? |
| Shape, value and colour | Sharp paper folds, heavy squared brass lips, curved wind ribbons. Save the brightest warm patch for the recipient. | Shrink a frame, remove colour, then check the busiest background. Look for a lost wingtip or a roof that looks solid. |
| Materials and motion | Stiff hinges on the fold, a loose paper tip on release. Only moving air lifts the ribbons. | Inspect the frames before, at and after contact. Do the silhouette and collision agree? Does anything slide or snap without a cause? |
| Sound and space | A dry crease under the thumb, a metal tick on a clip, breath on lift. Quiet the street under the paper. | Listen through repeated attempts, then mute. Can you tell the two misses apart either way? |
| Payoff | The frame opens out. A hand takes the letter and the window goes dark. | Does the change tell the end of this delivery? Can a returning player move on promptly? |

Sketch the invitation, the moment of greatest demand and the release side by
side. Change the light, density, scale or silence across them. Hold the meaning
of important cues steady. Compare a real capture from the player's camera with
the sketch. If it's clear but forgettable, improve the subject, pose, material
or staging. If it's striking but misleading, quiet competing detail first.

[Ebblight's art bible](docs/ecosystem-world/ART_BIBLE.md) fixes how water,
light and materials behave while allowing room layouts to change. Its
[round log](docs/ecosystem-world/ROUNDS.md) records a creature head that
disappeared despite passing measured checks. Save one approved frame and say
what it fixes and what may vary. See [art direction and clarity](docs/game-design/research.md#art-direction-and-clarity).

### Before modelling a player-facing object

The builder owns the first quality decision. Do this **before writing mesh
code**, including for background objects a player can reach by a shortcut.

1. Trace the approach in both directions. List the distinct objects and the
   joints between them, including what a player sees after turning around.
   Assign one builder responsibility for the whole junction, even when
   separate files or people supply its parts. Pick a real built example
   and the closest view the player can get. Identify
   who uses it, what moves and what stays fixed. Name one detail in the
   reference that would change the silhouette or depth at that distance.
2. Check the existing kit for a suitable assembly. Extend it for a different
   size, mounting or orientation. A new location alone does not justify a
   simplified copy. Record the decision in the game plan or next to the
   shared construction code.
3. Lay out a section through the object at human scale. Give the support,
   working parts and clearance actual dimensions. Locate the contacts at
   both ends. Work outward from the supporting structure. On a door, place
   the opening, jambs, threshold and hinge axis first. Reserve the swing and
   the latch position. Fit the glass within the leaf, then carry the hand
   grip back to solid material on either side. Paint cannot provide depth.
4. Match materials to construction. One continuous pour shares a finish.
   A change needs a physical reason such as a repair, drainage, exposure,
   gasket or different stock. Give visible wear a cause. Omit details
   whose use or attachment you cannot explain.
5. Define a camera and a fit check for each distinct assembly. Build one
   instance in context. At native resolution, move past the joint, look
   along its edge, under it and back from its far end. Hide route colours
   and ask whether the construction still explains the shape. Solve gaps, collisions,
   scaling and mismatched finishes **before** repeating it. If the kit
   cannot fit the shortest or mirrored placement, change that placement
   or omit the object. Keep unfinished stand-ins out of ordinary play.

Record the weakest view, what changed and the result from that same camera.
For procedural work, put fit checks in the builder or its placement tests.
Include a test that fails when the required part or camera goes missing.
If the camera misses its subject, fix the camera before accepting the model.
An independent review should look for mistakes the builder missed.

### Check the views a player can reach

Play the route, then stop and look around. Get as close as the controls allow.
Look up, over edges, behind obstacles and back along the route. Inspect stills
at full size and move slowly past each join. Some faults only flicker in motion.

**Reject models that only work as symbols.** Pick a photograph of a built
example and compare it at the same scale and angle as the nearest player
view. Before repeating the asset, inspect one complete assembly in its
actual surroundings. Hide route paint and ornaments or inspect a neutral
material pass. What supports it, what moves, and what would a person touch?
Follow a cable around its drum to the anchor. Check hinge clearance, the lip
of a basin, the feet of a chair and the thickness of its seat. If the shape
only makes sense because a familiar mark is stuck on it, rebuild the
assembly or cut it. Keep intentional wayfinding legible.

**Review the joint as a design decision.** Carry a beam to its bearing,
a downpipe to its outlet and an arch into its pier. Trace the load down from
the roof. Sizes, returns, recesses and materials should explain how the parts
meet. Two meshes touching can still look wrong. Inspect the result from
below and from both sides in hard sun and shade. Give an empty facade real
depth, access and usable space behind the windows. Ask why the plants,
wear and repairs are there. A clock, coloured ribs or extra bolts cannot
resolve a missing room or an unsupported slab.

**Walk every passage both ways.** Inventory reachable entrances, dead ends,
bridges and side routes from the generated layout. At each end look back,
then approach the wall and look along it. A different door, mounting or
reverse face deserves its own views even when another version on the same
route passed. Include both handednesses and the shortest landing. Derive
camera positions from the current placement and fail the capture run when a
required endpoint is missing. Check the intended subject actually fills the
frame and is unobscured. Re-aim and repeat any miss. Inspect the player’s
point of contact and follow how a force would reach the structure. A bar
needs a grip, clearance and anchored ends. A line on glass fails this test.

**Record coverage before calling the art reviewed.** For each repeated
family, capture an approach, a close view and its least flattering reverse,
edge or underside. Give a reviewer an unmarked route and have them turn
away from the objective and find a problem the chosen cameras missed.
Compare the worst instance to the reference. Record its seed, camera,
fault, fix and matched recheck. Check a second placement and the most
constrained generated instance. Add the failed pose to the next run and
automate the cause when measurable, such as minimum room depth, supported
spans, edge clearance or curve resolution. If it cannot fit, choose a
different layout or omit it. Track visual findings separately from test
results. Screenshots awaiting inspection are still unreviewed.

| Where to look | What to check |
| --- | --- |
| Along a rail or pipe | Round profiles stay smooth in silhouette and highlight. Posts and bends fit the rail. Trace both ends to a cap, outlet or connection. Find the brackets that hold it up. |
| At a window or doorway | Follow the sill, jambs and lintel around a single opening. Look obliquely along the wall. Check the depth of the reveal, glass response and the view behind the pane. Make sure a column never slices through a frame. |
| Under a fixture or moving prop | Find the socket, bracket or cable that carries its weight. Match each pool of light to a source. Walk under the lamp and check nearby beams for bright spots. Watch fabric turn or fold through a full cycle and check both faces against the sky. |
| Across a join | Pan past an arch meeting a column. Watch for overlapping faces that flicker (z-fighting), gaps, floating trim and markings that split or change shade halfway across. |
| Against a wall, then along it | Check for blurry grain, stretched textures and diagonal bands on plain paint. In physically based rendering, compare surface normals, roughness and reflections on concrete, paint and metal in sun and shade. |
| Over a ledge | Follow the building down to its foundations. Look for unsupported spans, blank pillars, missing contact shadows and unlit undersides. |
| Across the horizon | Turn away from the main path. Look for repeated façades, rooflines and props. Check that foreground, middle distance and skyline read as separate layers from the side and from above. |
| Entering and leaving shelter | Compare the same material in direct light, under an overhang and beside a wall. Check for crushed shadows, flat light, clipped highlights, unexplained glow and moving shadow boundaries. Can you read the route in all three views? |
| At ground level | Check that turf follows the slope without hovering. Look straight down for repeated plant grids, bare strips and leaves cutting through planter rims. Look up through the canopy. Can you pick out branches and gaps between leaves, or does the crown become a solid, spiky mass? |
| Above water and at its edge | Check moving reflections, highlights, shadows and the waterline around supports. Follow a fall from its source, then view it side-on. Look for depth, streams breaking apart and spray or foam where they land. |

**Play the same spots.** Try landing on a side roof, brushing a rail, crossing
a terrain seam and standing up under a low ceiling. Do solid surfaces support
or stop you where they appear to? Check the camera for clipping. Compare a
cautious approach with a fast one. Can you see the next move in time to steer
or brake? Compare the displayed speed with distance covered in a timed run.
Hold and repeat a slide. Listen for grating loops, abrupt cuts and
sounds that continue after contact ends.

For generated layouts, repeat across several seeds, including the sharpest
turn and its mirror. Trace the inside and outside of the bend. Inspect the
underside from the next building. Test the join at both ends and wherever
either edge changes direction. Try cutting across, turning back, climbing
onto the higher route and retrying there. A prompt for a different route
can make a valid shortcut look like a mistake.

**Compare another pass.** Match a reference at player height, then pick the
weakest view of the build. Name the visible difference, change one thing
and capture the same view again. Keep the change only if it improves the
problem without hiding a landing or a control cue. Save the seed, viewpoint
and inputs for a fault. Retest it in motion and on a fresh layout. Repeat
with the next weakest view. Include a side route and a close-up in the
record alongside the opening view.

### Tune the action in the hand

Record a short attempt at normal speed. Step through a miss. Find the first
point where the game disagrees with the player's intent. The
[game feel research](docs/game-design/research.md#game-feel-and-feedback)
suggests three useful questions.

1. **Can I predict the motion?** Tune start, stop, turn, contact and recovery
   with embellishments off. Check small corrections, full commitment and
   rapid reversal. In a board game, trace selection, preview, commit, resolution
   order and when you can act again.
2. **Can I do what I meant?** Acknowledge input on the first frame, even when
   the action takes time. Define when a choice locks in, how to cancel and
   which early inputs carry over. Test both sides of a timing boundary and
   an intentional non-action. Count accidental triggers as well as saved
   near misses. [Pixel Room](src/prototypes/pixel-room/actors.ts) remembers a
   jump pressed just before landing and allows one just after leaving a ledge.
3. **Can I tell what I did?** Tie visible change, sound and optional haptics to
   the same event. Distinguish a tap, a decisive hit and a rare finish.
   Compare restrained, intended and exaggerated versions in the *same*
   situation. Keep state legible with extra effects off. A flourish that
   masks the next decision has used up the player's time.

**Check the last moment a player can change their mind.** At full speed on
the narrowest screen, pause there. Is the relevant target visible, including
under a thumb? Reverse direction and approach from an edge. If the vent enters
view too late, try moving the camera before widening the timing window.

For a quick estimate, divide the visible distance to the decision by approach
speed. At 240 world units per second, 72 visible units give 0.30 seconds.
Losing 36 units to a crop halves that time. This assumes constant speed.
Measure actual play when speed changes. Use the calculation to compare layouts.

### Build it here

For a new prototype, follow [Adding a prototype](README.md#adding-a-prototype).
Use your own slug and title. Skip scaffolding for a game that already exists.

```sh
npm run new my-game "My Game"
npm run dev
```

- Open `#/my-game` on the dev server. Keep `meta.ts` tiny with type imports
  only. Put game dependencies in the lazy `index.ts` tree. Use the generated
  `useStyles(css, signal)` and prefixed classes. Respect the
  [mount contract](src/types.ts). Leave for the library and return twice.
  Check for duplicate input, timers, audio, animation loops and GPU resources.
- Use elapsed time, pause when hidden, bound catch-up and clear held inputs on
  blur or cancellation. For sensitive physics, [Pixel Room](src/prototypes/pixel-room/index.ts)
  shows fixed steps and consuming a press once. [Soft Cube's replay test](scripts/test-soft-cube.mjs)
  compares contacts at 30, 60 and 120 Hz. Check real responsiveness separately.
- Start [audio](src/lib/audio.ts) from a gesture. Give sensors a fallback.
  Respect reduced motion in the scene as well as the UI. Try keyboard, touch,
  mute and a less dexterous input method. Supply another way to perceive each
  critical cue. Check overlapping effects for flashes. See the
  [accessibility checks](docs/game-design/research.md#access-and-comfort).
- Run the relevant game tests and `npm run build`. Check the main bundle for
  new game code. Run [DESIGN.md §11](DESIGN.md#11-review-checklist) and the
  game-feel checklist. Test the busiest scene against the repo's 60 fps phone
  goal. Record the device, frame spikes and any untested conditions. Follow
  the README's card instructions when the look changes.

**First playable review** — Can someone enter, try, understand the consequence
and try differently without the builder operating the game? Save an ordinary
attempt and a miss, with the route, input and starting state. A functioning
build is enough to *start* that review.

## 3. Watch someone play

Choose a question before inviting a player. A newcomer can reveal what the
opening teaches. An experienced player can uncover a dominant strategy. For
a shared-screen game, observe real partners. Include people who use the input
and access options you're testing. Ask before recording and keep notes anonymous.

1. **Give a goal without the solution.** “Get this letter to the lit window.”
   If discovery of the goal is the question, simply let them start. Stay quiet
   through timing-sensitive play. If you help, record when and why.
2. **Write down actions and context.** Where did they look or stop? What did
   they do after the miss? What did they choose when free to stop? Save the
   build, device and relevant moment. Separate exact words from your inference.
3. **Ask afterwards.** “What were you trying to do there?” “What did you
   expect?” “What would you try next?” Then try a different arrangement.
   Completion with coaching and independent transfer are different results.
4. **Decide what to change.** Reproduce the issue. List another possible cause
   and choose the smallest change that distinguishes them. Compare the same
   setup before and after, then check an unfamiliar case. Keep, revise or
   revert. Write why.

| Observation | Competing explanations | Test next |
| --- | --- | --- |
| Never tries the main action | No clear invitation, or input isn't reaching the game | Check the input trace, then try a safe opening that responds to the first touch. |
| Says “I let go” but clips brass | Input delay, misleading silhouette or early release | Step through input, pose and collision together. Test a release one tick either side. |
| Wins but repeats one tactic | A dominant move, or alternate outcomes look identical | Change one cost in a preset. Ask what trade-off they saw. |
| Stops after success | Satisfied, unsure where to go, or tired of repetition | Ask what made this a stopping point. Watch a return visit if that matters. |
| Loves the view but gets lost | A landmark attracts attention away from the route | Move the landmark to a meaningful fork and watch another first approach. |

**Illustrative Foldpost round.** Suppose a player releases late twice and says
they thought the ribbons were smoke. The trace shows the wings opened on the
release frame. Try air that lifts loose paper scraps before the letter arrives.
Keep flight, layout and camera fixed. Give fresh players one version each and
compare their first unaided attempts. Do they anticipate lift? Then change
the slot length to check transfer. If they open over the vent but still fall,
investigate lift and approach height. If they still call it smoke, the visual
question is open. No result is assumed.

A replay can prove a route is possible. A capture can show a cue was obscured.
An agent can flag a confusing transition. Only a player can report how that
attempt felt to them. If nobody is available, run the checks you can, mark
**human playtest pending** and leave a precise task for the next session.
[Playtest methods and limits](docs/game-design/research.md#playtesting-and-balance)

## 4. Expand with purpose

**Choose the next move from the evidence.**

- **Repair** when the intended action is hard to express or its outcome hard
  to read. Retest before adding another system.
- **Deepen** when the action works but repeats the same decision. Try changing
  arrangement, timing, information or cost using existing rules.
- **Expand** when the variation changes how people play and preserves what they
  valued in the original. Make one strong example before commissioning a set.
- **Cut, pivot or finish** when the idea fails its test, a cheaper rule gives
  the same experience, or the arc already ends well. Preserve the useful
  discovery and record what would justify reopening the decision.

### Plan a sequence

Write a short row for each beat — what the player expects, what changes, what
they do and where the pressure lets up. Alternate learning with using what
they know. Give a discovery time to register. Check the actual interval between
demands from play footage, including cleanup and travel.

In Foldpost, first show loose paper riding warm air. Let the player catch a
wide vent in open sky. Add a slot just before the vent. Later, put the vent
*before* the slot so the player must choose how much height to gain before
tucking. Finish at a quiet window. This sequence changes the order of familiar
actions. Try it before inventing another control.

For a new rule, name two old situations it changes, one strategy it might erase,
how you'll teach it and what you'll cut to pay for it. For a one-off scene,
name the payoff that justifies its cost. For a campaign, compress a beginning,
middle and end into a short playthrough before multiplying levels.

### Check the whole game

- **Balance.** Try cautious, aggressive, repetitive and exploit-seeking play.
  Track choices per opportunity, the alternatives and the player's prior experience.
  Check lucky starts, bad starts, runaway advantages and ways back from a
  mistake. A rare choice can be exactly right in a rare situation.
- **Progression.** Trace where resources enter and leave, what the strongest
  reward encourages and what becomes trivial. If the best tactic is tedious,
  revisit the incentive. If progress is knowledge, test a missed clue and
  out-of-order discovery. If progress persists, check save, return and reset.
- **Production.** Make a representative section at intended quality, including
  art, sound, controls, onboarding, recovery and target hardware. This is the
  vertical slice. Make a second unit with the same tools. Use its actual effort
  plus integration, testing and revision time to decide how much to build.
  [Why measure the second one?](docs/game-design/research.md#what-to-prototype)
- **Finish.** Play from a clean start through a real ending or natural stopping
  point, then return. Compare against the original promise, the approved look
  and the previous build. Keep a list of unresolved issues and explicit cuts.
  If the game has reached its intended scope, say so.

### Decide whether the next round is worth it

Review the same short stretch as a team. For each question, point to a
specific moment or mark it untested. A beautiful frame can't excuse a lost
input. A clean run can't tell you whether a place is memorable.

| Question | Evidence worth bringing |
| --- | --- |
| Does it look and sound like this particular game? | The approved reference beside an ordinary view and a busy one, plus a clip with sound. Name one detail to protect. |
| Does the main action feel as intended? | An attempt, a near miss and a recovery on the target device. Compare the input trace with the player's account. |
| Is there a reason to take the next action? | A change of tactic, a deliberate repeat for mastery, a self-set goal or a new question after a reveal. |
| Who still struggles, and why? | The earliest barrier, the input or setting in use, any help given and whether the alternative preserved the challenge. |
| What earned its place? | One improvement over the previous version, one regression or uncertainty and the smallest next test. |

## 5. Hand off to an agent

Keep the current plan in one place, for example `docs/<slug>/plan.md`. Update
the game's existing handover if it has one. Preserve owner decisions, mark
hypotheses, and link the latest build, evidence and unresolved questions.
Keep old rejected ideas with a one-line reason so they don't return by accident.

Assign one person or agent to integrate and play the result. For parallel work,
agree on the same starting state, event names, units and file ownership first.
Include [the construction steps](#before-modelling-a-player-facing-object)
and the game's existing kit in each art or environment assignment. Ask the
builder to point out what carries the load and how the player approaches it.
Have an independent reviewer try the ordinary route before reading the
builder's explanation. A review should identify a moment, its consequence and
a way to reproduce it. Resolve disagreements against the player's goal and
the evidence. Record what remains a matter of taste.

### Prompts to copy

**Plan a game**

```text
Read the repo guides and any owner notes for [game]. Plan only.
Describe the intended player moment and two successive turns or story beats.
Propose two ways to test the biggest doubt. Pick the cheaper credible one.
Use the one-page plan. Include the look, sound, input, failure, recovery,
scope cuts and the observation that would change your recommendation.
Identify assumptions separately from owner decisions.
```

**Build or extend an environment asset**

```text
Read the game's plan and GAMEPLAN.md §2, including the construction steps.
Own [site] through its connections to [adjacent work]. List both approaches,
distinct assemblies, reference, closest camera and kit part to extend.
Describe the section, moving clearance and fastenings before modelling.
Build one in place. Inspect both ends at full size and move past the joint.
Fix the weakest view and repeat it before generating more instances.
Return that comparison, the least forgiving placement, contact or clearance
checks and any unresolved issues. Identify the shared construction code.
```

**Build the first playable**

```text
Read [plan]. Build only [situation] to answer [question] on [device].
Preserve [constraints]. Defer [cuts]. Make the attempt repeatable.
Apply the construction steps in §2 before modelling reachable scenery.
Show the input, consequence, miss and retry. Compare against [reference].
Run the repo checks. Return the route, controls, test setup, captures,
what you verified and the first question for a new player.
```

**Fix a problem**

```text
Play [route and setup] first. At [moment], [observed behaviour] conflicts
with [intention]. Reproduce it and consider another explanation.
Try [bounded change] in [files]. Preserve [behaviour and visual decisions].
Compare before and after on [same case], then try [new case] and [regression].
Keep, revise or revert based on [criterion]. Update [handover] with evidence,
what remains untested and the next decision. Do not invent player reactions.
```

**Expand a game that works**

```text
Keep [proven pleasure] and the original [situation] as a comparison.
Build one variation using [existing rule]. Change [visible condition] so
the player has a reason to [new tactic, expression or discovery].
Try both versions. Check [old strategy] and [regression]. Stop after one
variation. Report what changed in play, what it cost and whether to extend,
revise or cut it. Mark anything that still needs a human playtest.
```

**Review independently**

```text
Start at [route] with [device/input] and try [neutral task] before reading
the proposed solution. Describe the first point of uncertainty, the busiest
moment and the recovery. Then compare with [plan and reference]. Give the
most important issue, its repro, supporting evidence and a counterexample.
Inspect one recurring prop at arm’s length, one joint from below and one
building edge-on. Trace each to its support. Include an unplanned camera
angle and the weakest repeated instance with coordinates for a recheck.
Say what the change improved, what got worse and what only a player can judge.
```
