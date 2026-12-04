# Ebblight: creatures

The food chain, every species, the player, populations and the moments that prove the world is alive.
Visual rules come from `ART_BIBLE.md` (palette names such as K1, E3, C2 are its ramps). The model sheet
is `refs/ref-5-creatures@4x.png`, painted by `tools/ecosystem-world/concept/ref5_creatures.py`; the
locked silhouettes are in `eblib.py` section 12, and two new ones (Turnkey, Caisson) are in the ref-5
script until the lead moves them into `eblib.py`.

Units: 1x pixels at 320x180 (a tile is 5 px), seconds, and ticks at 60 Hz. "px/s" is screen pixels per
second. All numbers are first tuning values: the builders change them only by measured play, and log it
in `ROUNDS.md`.

## 0. Rules every animal obeys

1. **Hardware rhyme.** Each species has converged on a piece of waterworks kit and, still, could pass
   for it. The player learns to tell the animal from the kit by one detail per species.
2. **One closed K1 mass, 1 px threads, one organ row, one translucent part** (0.35 of what is behind).
   No outline, no texture, no paired eyes. Below the tide line every animal is flat K1 (wet rule).
3. **Glow is behaviour and hue is role.** Grazers carry stored food light: E3 with an E4 core inside an
   ink ring. Hunters carry carmine pits (C2 with a C1 neighbour), at most 16 C2 px each (48 on the
   Shutter); carmine never casts light. Only the player is amber.
4. **Two layers per animal** (`techniques.md` 2.1): a sim body of 1 to 3 chunks that the AI, collisions
   and saving see, and a cosmetic rig drawn only in the visible room, which never writes back.
5. **Senses decide how you hide.** Each hunter has a different sense, so each needs a different answer:
   the Turnkey sees light, the Lintel sees silhouettes against light, the Shutter feels movement in water.
6. **Commit and hold.** Every strike has a wind-up the player can read: pits brighten for 6 ticks and
   flash twice (2 x 4 ticks), then the strike. Hunters hold at least 0.4 s between commits.
7. **Each species follows a water band.** Tide legality per body type (section 4.4) is what moves the
   food chain on the clock: no scripted spawns, no triggers.
8. **Death feeds light.** A body that dies uneaten becomes a *light-fall* (section 1.3): its stored light
   leaks for 90 s and seeds new growth. Nothing glowing is wasted.

### 0.1 The shared sense model

Every observer keeps an awareness level per remembered target (`techniques.md` 3.4):
`a += (stimulus - leak) * dt`, with thresholds 0.3 (turn toward), 0.7 (investigate), 1.0 (pursue).

`sight = (glow + light_at(target)) * size * (0.4 + 0.6 * moving) * cone(angle) / (1 + (d / d0)^2)`,
zeroed if the tile line of sight is blocked; across the water surface x 0.5.
`glow` is the target's own emission (player: `0.1 + 0.9 * g`); `light_at` comes from the 64x36 CPU light
grid. Each species sets `d0`, its cone, its leak and which terms it uses. Ghost memory: 1 ghost for
Floats, Studs and the Caisson, 2 for the Lintel and the Shutter, 3 for the Turnkey; ghosts move at 0.7 of
the target's last speed.

Sounds are events `{x, y, loudness}`: footstep 0.1, sneak 0, landing from over 10 px 0.4, a stud pried
0.3, a splash 0.6, the player's swim burst 0.5, a strike 0.8. Through a wall x 0.5, across the surface
x 0.25.

## 1. The food chain

### 1.1 Diagram

```
 level 4   SHUTTER ------------+---------------+----------------+
              | eats            |               |                |
              v                 v               v                v
 level 3   LINTEL --------+   (player)       (Float)      (drowned Turnkey, Lintel in deep water)
              | eats      |
              v           v
 level 2   PLAYER       TURNKEY          the Lintel also takes Turnkeys that roll under it
              | eats      | eats
              v           v
 level 1   FLOAT, STUD   STUD, player, stranded Float      CAISSON (neutral giant)
              | eat                                            | eats the drowned beds
              v                                                v
 level 0   GROWTH: seam-glow, rivet-buttons, bead-strings <----+
              ^
              +---- LIGHT-FALL: every body that dies uneaten leaks light and seeds growth
```

Arrows point from eater to eaten; names in brackets are prey already shown on another level. The
player also eats growth directly (bead tips, rivet-buttons, light-falls). Five levels:

| Level | Who | Eats |
| --- | --- | --- |
| 0, light | Growth: seam-glow, rivet-buttons, bead-strings; light-falls | (regrows; seeded by carcasses) |
| 1, grazers | Float, Stud, Caisson | growth |
| 2, middle | Player, Turnkey | growth and grazers (the Turnkey also eats the player) |
| 3, hunters | Lintel | Floats, the player, Turnkeys that roll under it |
| 4, apex | Shutter | Floats, the player, Lintels caught by the flood, drowned Turnkeys |

The player sits at level 2: it eats growth and grazers, and three of the six species can kill it
(Turnkey, Lintel, Shutter).

### 1.2 Relationship matrix

Rows are the observer, columns the target. One-way: a row says what the observer does about the column.
Letters: **E** eats, **F** fears (flees), **U** uneasy (keeps distance), **C** competes (same food,
avoids sharing a site), **I** ignores, **L** lured (drawn to its light). The number is intensity 0 to 9,
the byte the AI table stores (x 28). Context filters apply each decision: hunger scales E, a full mouth
cancels E, the target's glow and the light on it scale everything (unseen = not in the table).

| observer \ target | Growth | Float | Stud | Player | Turnkey | Lintel | Shutter | Caisson |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Float** | E7 | C2 (pack) | I | L3, F6 when it moves under | F7 | F8 | F9 | I |
| **Stud** | E8 | I | C3 | L2, F5 on shade | F8 | I | I | U2 (clamps as it passes) |
| **Caisson** | E9 | I | I | I | I | I | U2 | - |
| **Player** | E4 | E6 | E7 | - | F8 | F9 | F9 | I (shelter) |
| **Turnkey** | I | E5 (stranded only) | E8 | E7 | U4 (rival, spaced 60 px) | F7 | F9 | U3 |
| **Lintel** | I | E8 | I | E8 | E3 | U5 (spaced one arch) | F8 | U4 |
| **Shutter** | I | E7 | I | E9 | E5 (drowned) | E6 (in water over 45 px) | U6 (rival) | F3 (yields) |

Competition pairs that shape behaviour: Float and the player compete for bead tips; Stud and the
Caisson for drowned beds (studs lose and move up the walls); Turnkey and Lintel for the player at low
tide; Shutters avoid each other (one per sump).

### 1.3 The growth and the light-fall (level 0)

The three flora forms are the art bible's (section 8): seam-glow, rivet-buttons, bead-strings. For the
ecosystem each colony is a **feeding site** with a biomass `b` 0..1:

- Regrowth `b += 0.004 * b * (1 - b) * dt + 0.0002 * dt` (logistic with a floor, so an eaten-out site
  recovers in about 4 tides). Under water the rate is x 1.5; above the high-water crust it is 0.
- `b` drives the site's emitter-group gain (`gain = 0.25 + 0.75 * b`) and how many bead pixels show.
  A grazed site is visibly darker. Grazed discs (r 6 to 9 px) are dark until `b` passes 0.6.
- Grazing draws `b` down: Stud 0.002/s, Float 0.003/s (bead tips only), Caisson 0.02/s (a stripe), the
  player 0.01 per bite.
- **Light-fall.** An animal that dies uneaten leaks its stored light for 90 s as a patch of E1/E2
  pixels on its body (at most 24 px, one gut lamp r 8 at gain 0.4). Studs within 80 px are lured to it
  (L6). When the patch fades, a new feeding site is created there at `b = 0.15` if the spot is on a
  joint, rivet or lip; otherwise nothing grows. This is how new colonies appear and how the map
  slowly changes between outings.

## 2. Species

Six animals. Four are locked by the art bible and drawn by `eblib.py` (Float, Stud, Lintel, Shutter); two
are new here (Turnkey, Caisson) and drawn by `ref5_creatures.py`. Sizes are measured on the model sheet.

| Species | Role | Hardware | Size (px) | Rows | Organ |
| --- | --- | --- | --- | --- | --- |
| Float | tiny flocking grazer of the line | cistern ball float | 19 x 10 (hull 7 x 6) | all, on the line | E3/E4 gut window |
| Stud | wall-crawling grazer | slotted bolt head | 5 x 5 (side 6 x 4) | all | E3/E4 slot |
| Turnkey | mid-size hunter | five-spoke hand-wheel / impeller | 16 x 17 | top and middle; bottom at low tide | 5 C2 pits on the spoke tips |
| Lintel | tall wading stalker | sluice gate in its frame | 49 x 98 (span 36-40) | follows 6-45 px water | 5 C2 pits on the soffit |
| Shutter | deep ambush predator riding the tide | roller shutter | 15 x 150-200 | bottom; middle at high tide | C2 slits on the outside of bends |
| Caisson | huge slow neutral giant | diving bell / caisson | 66 x 42 (settled 73 x 35) | bottom only | 4 portholes, E2-E4 |

Originality check, done against `research/rain-world.md` section 10 and the art bible section 11: none
is a reptile, a rodent on a rope, a fly swarm, a centipede, a jet fish, a long-legged running bird, a
tentacled mass, a leech, an eel with a coloured head or any Animal Well animal. The Turnkey is a wheel,
not a spider or a star: swept spokes inside a near-round closed rim, pits on the rim and never clustered
on the hub. (A first draft with straight spokes and a sagging rim read as a five-pointed star in a circle
on the model sheet; it was redrawn.)

---

### 2.1 Float (tiny flocking grazer of the line)

**Silhouette and size.** 19 x 10 px riding the line: a dark dome 7 px wide rising 5 px above the line,
a gut window (E3, 3 x 2, E4 core 2 x 1) in the dome under a 1 px V3 rim, a keel 5 px deep under the
line, and two 1 px outrigger legs to pads that rest on the surface 9 px either side. A seedling is
3 x 2 px (dome only). `eblib.floater()`.

**Rig.**
- Sim body: 1 chunk, r 3, mass 0.3, buoyant: its y is the line height at its x.
- Hull: a stamped bit pattern (never computed: 7 px circles look wrong).
- Outriggers: 2 legs of 2 bones (3 px + 3 px), two-bone IK to pads planted on the line row.
- Keel: a pendulum spring (second-order follower f 1.5 Hz, z 0.3) that tilts opposite to acceleration,
  0 to 1 px at the tip.
- Gut core: offset `lean` -1..1 px with velocity, so the light sloshes.

**Movement controller.**
- Bob: hull height follows the line through a follower f 2.5 Hz, z 0.35, r 0 (lags waves by about 3
  ticks).
- Dart: 6 px in 4 ticks (peak 90 px/s), then hold 0.5 to 1.5 s (seeded per individual). Mean cruising
  speed 5 px/s. Flee: 3 darts 0.25 s apart.
- Pads skate: a pad steps when it is over 4 px from its home (hip + 5 px out), alternating, 4 ticks per
  step; each plant writes a T2 ripple ring.
- Flocking along the line (1D boids, `techniques.md` 3.6), 6 nearest neighbours within 40 px:
  separation 10 px (hard 8), alignment of dart direction 0.5, cohesion to raft centre within 60 px 0.3,
  food (bead tips within 30 px) 0.8 x hunger, light gradient 0.6 x hunger, flee 2.0. Rafts of 3 to 9.
- It cannot leave the line, dive or climb. It drifts across room edges with the water.

**Senses.**
- Shadow: reads `S(x)` at its column and 12 px either side; a drop over 35% within 0.2 s is a startle.
- Line vibration: ripple events within 24 px (legs breaking the line, drips, splashes).
- Light: phototaxis toward emitters within 40 px (food and the player's glow alike); it cannot tell
  them apart.
- Pressure from below: anything moving over 12 px/s within 10 px under it.
- No sight cone, no hearing in air.

**Needs.** Hunger (full to empty in 300 s), fear (half-life 4 s), rest (at slack water), spawn
(reserve over 0.8 at high slack).

**Behaviours (utility; current behaviour +0.1, minimum hold 0.5 s).**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Raft | 0.3 | default drift with the flock |
| Graze | hunger^2 x tip within 30 px | on: a bead-string tip touches the line within 30 px; nibbles 1 bead per 3 s; off: tip gone |
| Seek light | 0.6 x hunger x light gradient | on: an emitter within 40 px brighter than its site; this is how the player lures it |
| Startle | logistic(fear, 0.4) | on: shadow, vibration, pressure; 3 darts away, gut shut 2 s |
| Sink | fear > 0.6 and no free water to dart into | floods its hull: rides 2 px low, gut shut, outriggers folded, until fear < 0.2 |
| Doze | slack water +-15 s and fear < 0.1 | the raft closes into a ring with pads touching, guts dim to E2 |
| Spawn | high slack, reserve > 0.8, raft of 4 or more | releases 1 or 2 seedlings that drift for one tide, then grow |

**Tide.** Always on the line, so the tide carries it. Low tide: concentrated in the middle row's sheets
and the bottom row's pools; closed pools strand rafts (easy prey for the Turnkey, Lintel and player).
High tide: lifted into the middle row, grazing curtains that now reach the line there, over the
Shutter's back.

**Glow.** E3 window with E4 core, gut lamp r 8, gain `0.3 + 0.7 * reserve`. Brighter for 3 s after a
bite. E2 when dozing. K1 (shut) when startled or sunk. Never flashes.

**Death and eaters.** Lintel (leaf strike), Shutter (from below: the float vanishes, the line rings),
Turnkey (stranded at pool edges), player (from below). Starves after 60 s at zero reserve: it rolls on
its side, gut dark, and becomes a light-fall.

**Off-screen.** A count and a mean reserve per water node per room. Rafts drift node to node with the
tide level; feeding draws the bead-string stock at the node; predation is one roll per tick weighted by
the hunters present.

**Three alive details.**
1. The outriggers take a step whenever the line ripples, leaving pairs of T2 rings: a raft is always
   faintly busy.
2. After every dart the keel swings and the dome tilts 1 px; the gut light slops a pixel behind.
3. When a bead tip drops to the line nearby, the whole raft leans toward it at once (alignment) before
   anyone darts.

---

### 2.2 Stud (small wall-crawling grazer)

**Silhouette and size.** Seen on the back wall: a 5 x 5 boss, K3 lit edge, K0 shaded edge, an E3 slot
with an E4 core across it, like a slotted screw. Shut: one more bolt. Side view on a floor: 6 x 4, dome
with a flank window and two feet. `eblib.stud()`. Bud: 3 x 3.

**Rig.** Sim body 1 chunk r 2, mass 0.1. Shell stamped (3 poses: open, shut, side). Four 1 px leg
stubs, visible only in side view (two drawn). Slot: a spring 0..2 px wide (follower f 6 Hz, z 0.8).

**Movement controller.** Creeps on any surface, any angle, wet or dry, in whole-pixel hops: 1 px every
0.33 s (3 px/s), 2 px/s under water. Diagonal-pair gait in side view. Clamp: shell flush, slot shut,
held 2 to 10 s. Knocked off (a failed pry, a Caisson's skirt): falls as a rag doll and rights itself in
1 s. It cannot cross gaps over 1 px; it walks round them along the solid.

**Senses.** Shade: light at its pixel drops over 30% within 0.15 s, clamp. Vibration through the same
solid within 20 px (footsteps, a Turnkey's tips), clamp. Light: creeps up a light gradient within 30 px
if the light changes slowly (under 10% per second); a sudden brightening is a shade event in reverse
and also clamps it.

**Needs.** Hunger (empties in 360 s), fear, rest (sleeps in side pose in dens and deep joints when the
room's food light is under 0.1), bud (reserve over 0.9).

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Graze | hunger^2 x site b | sits in growth, eats a disc r 6-9 over about 40 s, moves to the disc's edge |
| Creep to food | hunger x (1 - d / 60) | nearest site along the surface within 60 px |
| Wet band | +0.25 to graze | growth uncovered by a falling line is tender: studs follow the line down a wall |
| Light-creep | 0.4 x hunger x gradient | slow lure toward a steady glow (the player can farm it) |
| Clamp | logistic(fear, 0.3) | shade, vibration, sudden light; held 2-10 s |
| Shelter | rest > 0.8 | to the nearest den or deep joint, side pose, slot a dark slit |
| Bud | reserve > 0.9, b > 0.6, room under cap | leaves a 3 x 3 bud beside it that grows to 5 x 5 in one tide |

**Tide.** Amphibious, it stays put: the line passing over it is a 2 s clamp. It follows the falling
line down to graze the wet band. Below the line it is a K1 boss with its slot.

**Glow.** E3 slot with E4 core when open; gut lamp r 7 only while grazing (they share the room's cap of
12 small lamps, nearest the player first). Shut: no emitter. Asleep: a dark slit.

**Death and eaters.** Turnkey (pries one every 20 s when hunting), player (pry 1.2 s). Starved: the shell
stays on the wall as a dead bolt and leaks a small light-fall (8 px).

**Off-screen.** A count per wall feeding site, with budding and grazing applied to that site's stock.

**Three alive details.**
1. A wave of slots blinking shut along a wall as something passes in front of a light: the player
   sees a hunter's path in the studs before it sees the hunter.
2. Every 1 px hop narrows the slot for 2 ticks, so a creeping stud flickers in time with its steps.
3. Two studs meeting at the edge of one disc both clamp, then turn away: a tiny standoff.

---

### 2.3 Turnkey (mid-size hunter)

**Silhouette and size.** A five-spoke hand-wheel 16 x 17 px. Hub: a 5 x 5 K1 boss with a 1 px K0 axle
hole (no eyes). Spokes: swept like an impeller's vanes (each turns 0.62 rad from hub to tip), 2 px thick
to r 5, then 1 px threads to the tips at r 8. Rim: a translucent web (0.35) between the tips, edged by a
near-round 1 px thread that sags 0.7 px between tips, so the outline is a wheel, never a star. Organ row: one
carmine pit at each spoke tip ("knuckle"), C2 with a C1 neighbour toward the hub: 5 C2 px. Clamped on a
wall with its pits shut it is a hand-wheel among hand-wheels; the waterworks' wheels have four spokes,
the Turnkey has five, and they are swept. That is the tell.

**Rig.**
- Sim body: 1 chunk at the hub, r 8, mass 2.0, plus a rotation angle.
- Spokes: 5 limbs of 2 bones (inner 5 px, outer 4 px), two-bone IK bending in the sweep direction. In roll mode the tip targets are
  rigid rim points at `angle + k * 72 degrees`; in walk and clamp mode the tips plant on sampled holds
  (`techniques.md` 2.6: home snapped to the surface, step when 0.6 of reach away).
- Rim web: a polygon through the 5 tips, drawn translucent; its edge thread is a 1 px path.
- Hub: a second-order follower (f 4 Hz, z 0.5) on the chunk, so it lags and settles after each turn.

**Movement controller.**
- **Prowl (cartwheel walk).** Rigid wheel; it pivots on its lowest tip and tips over one spoke
  (72 degrees) in 0.35 s, then holds 0.6 s. Chord 10 px per step: 10 px/s. Silent. On any surface.
- **Roll.** Free rolling (`angle' = v / 8.5`), accelerating at 160 px/s^2 to 90 px/s on floors and walls,
  60 px/s upside down on a ceiling. It cannot steer through a convex corner of 90 degrees or more: it
  stops, re-grips and holds 0.4 s. Concave corners roll through at half speed. Gaps up to 12 px are
  jumped at over 60 px/s; otherwise it falls, bounces twice and is stunned 0.6 s.
- **Stamina.** At most 4 s of rolling, then a spin-down and a 6 s clamp. The player outruns it by
  surviving 4 s, by corners and by gaps.
- **Strike (close the wheel).** Target within 14 px along the surface: it stops 0.3 s, pits brighten
  for 6 ticks and flash twice, then it flings 20 px at 150 px/s, spokes folding forward and the rim web
  closing round the target in 8 ticks. A miss lands it sprawled for 1.0 s.
- **Water.** Never enters water over 4 px deep. Knocked in, it sinks, rolls along the bed at 10 px/s
  and climbs out.

**Senses.** It sees light only: `sight` with `d0` 50 px, no cone (radial, all round), moving term on.
A still target whose own glow is under 0.1 (for the player: `g` under 0.1, an ember, not the emission
`0.1 + 0.9 * g` of section 0.1) and whose `light_at` is under 0.1 has stimulus 0: it is invisible to the
Turnkey even in plain view. Clamped, it feels vibration through the solid it grips within 40 px:
landings are loud to it, sneaking is not. Leak 0.25/s (it forgets fast).

**Needs.** Hunger (empties in 240 s), stamina (above), rest (a lair under a hand-wheel or in a valve
bay; never a player den: the 10 px bore is too small), fear (water, the Lintel's frame).

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Mimic | 0.5 x (1 - 0.5 x hunger^2) | default: clamped among hardware near a stud site, pits dark |
| Pry studs | hunger x open studs within 40 px | prowls to a stud, pries 1.5 s, the stud's light vanishes into the hub |
| Investigate | awareness 0.7-1.0 | prowls toward the ghost; pits light C1 |
| Hunt | hunger x awareness >= 1 x target lit | rolls after the target; drops when awareness < 0.3 or stamina is out |
| Fish | low tide, stranded floats at a pool edge | clamps at the edge and reaches one spoke over the water |
| Escape tide | tide urgency (water within 10 px of its path to dry ground) | rolls uphill to dry ground |
| Rest | stamina < 0.2 or rest > 0.8 | clamp; spokes splay |

**Tide.** Dry only: middle and top rows. Low tide: it comes down into the bottom row's bared floors to
pry studs and fish stranded Floats. High tide: pushed up, so the dry upper works get crowded with
Turnkeys exactly when the player is pushed up too.

**Glow.** 5 C2 pits, 5 C1 beside them (10 px of its 16). Dark while mimicking. C1 while investigating.
While rolling the pits trace a turning circle: a carmine wheel crossing the dark. Wind-up: brighten 6
ticks, flash twice. After eating, C1 for 2 s. It casts no light.

**Death and eaters.** The Lintel (when it rolls through a Lintel's frame at low tide), drowning in a
rising tide, then the Shutter. Starved after 90 s at full hunger: it clamps for good; the dead wheel stays
on the wall and leaks a light-fall from the studs inside it.

**Off-screen.** An individual record (node, hunger, stamina, ghosts). At a wall node with studs it eats
one per 20 s of abstract time; an encounter roll with the player's node uses the player's glow.

**Three alive details.**
1. Clamped, one spoke at a time re-grips every 4 s or so: a tip lifts 1 px and resets. Real hand-wheels
   never do.
2. When a stud's slot opens within 30 px, the nearest spoke tip turns toward it a tick before the hub
   moves.
3. After a roll it spins down with a visible wobble (two partial turns, the hub lagging), then clamps.

---

### 2.4 Lintel (tall wading stalker)

**Silhouette and size.** 49 x 98 px standing (the art bible's "about 55 x 100"). A ribbed beam 36 to 42
px hip to hip, 5 px deep at the hips
and cambered 4 px more at mid-span, notched every seventh of the span like plates; a boss at each hip;
two near-vertical stilts with knee bosses and 7 x 2 foot pads; under the beam a toothed leaf of 6 tines
with a translucent web and a scalloped hem thread; 5 carmine pits along the soffit. It stands inside an
arch as one more doorway. `eblib.lintel()`.

**Rig.**
- Sim body: 2 chunks (the hips), r 4, mass 6 each, bonded at the span with stiffness 0.9.
- Legs: two-bone IK, thigh 44 px (2.8 to 2.0 px thick), shin 46 px (1.8 to 1.3 px), nearly straight
  standing (knees 4 to 5 px out, hips 86 px over the feet). Knees never splay wide: a wide crouch reads
  as a spider.
- Leaf: 6 verlet ropes of 4 points hanging from the soffit, stiff (0.8), rest length `12 + 34 * drop`;
  the web is the polygon between neighbouring ropes; the hem is a 1 px path.
- Pits: fixed points along the soffit.

**Movement controller.**
- Wade: one stilt at a time. Lift 3 px, swing 22 px over 0.45 s, plant, hold 0.5 s; then the hip over the
  planted foot carries the beam forward (it tilts 2 to 4 degrees). Mean 18 to 22 px/s.
- Duck: knees bend to pass arches; minimum height 70 px.
- Stalk: half speed, 0.8 s holds, leaf furled (drop 0). It places itself so the prey's predicted path
  passes between its feet.
- Strike: pits brighten 6 ticks and flash twice; the leaf swings 6 px toward the prey over 10 ticks
  (pendulum), then the gate drops: the beam sinks up to 20 px (knees out to 8-10 px) while the leaf
  drops (drop 0 to 1 in 6 ticks, 46 px). Reach: 66 px under the standing soffit, which is the line and
  the top 10 px of water when it stands in 20 to 45 px of water. Pinned prey is lifted over 2 s and
  eaten at the soffit. Recovery 1.5 s.

**Senses.** Sight from the soffit pits, looking down: cone +-40 degrees from vertical, `d0` 90 px. It
sees silhouettes: add a backlight term `contrast(target, light behind it)`, strong over lit water and pale
far halls, so a dark animal crossing a bright opening is seen even at zero glow. Glow and moving terms
on. Hearing: splashes within 100 px (it turns the leaf toward them). It never looks up or sideways past
40 degrees.

**Needs.** Hunger (empties in 480 s), fear (the Shutter, deep water), rest (sleeps standing, at high
slack, in a top-row arch), tide.

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Frame | 0.45 | default: stands in 20-45 px of water in an arch or over a channel, leaf furled, pits C1 |
| Stalk | awareness 0.7-1.0 x hunger | repositions so the target passes between its feet |
| Strike | target under the span, awareness >= 1 | the strike above; at least 0.4 s since the last commit |
| Eat | after a catch | 2 s, leaf lifts, catch vanishes at the soffit |
| Wade on | no prey seen for 40 s | to the next shallow pool on its tide-band route |
| Retreat | depth at its feet > 45 px, or the Shutter sensed | walks to shallower ground, upward; overrides everything but Eat |
| Sleep | high slack, rest > 0.7 | in a top-row arch; pits dark |

**Tide.** It follows the shallow band: it walks in water 6 to 45 px deep and hunts only where it is 20 to
45 px deep (its leaf cannot reach a dry floor: on dry ground the player can pass under it). Low tide: the bottom row's bared beds and
stranded pools, and the middle row's sheets. High tide: the top row's troughs and header tanks and the
middle row's edges. A rising tide drives a visible procession of Lintels up the stair shafts; one that
lingers to finish a stalk is the Shutter's.

**Glow.** 5 C2 pits with C1 under each (10 px). Standing: C1 only. Awareness over 0.7: C2. Wind-up:
brighten and flash twice. Asleep: dark. No light cast.

**Death and eaters.** The Shutter, when the Lintel stands in water over 45 px deep: it takes a leg and
pulls the whole frame under. Starved (3 min at full hunger): it folds into the water; the beam lies across
the pool for one tide (a bridge the player can use) and leaks a large light-fall (24 px).

**Off-screen.** Individual on shallow-band nodes; each tide level change re-plans its route. At a pool
node with Floats: one catch per 60 s of abstract time.

**Three alive details.**
1. The leaf sways in the draught even when the Lintel is still, and a tine tip touching the line writes a
   T2 ring now and then.
2. As a raft passes under, one pit brightens per Float in view, then dims: it is counting.
3. Between steps the beam settles 1 px onto the planted leg; on a splash it swings the leaf toward the
   sound before it moves at all.

---

### 2.5 Shutter (deep-water ambush predator that rides the tide)

**Silhouette and size.** A ribbon of overlapping plates, 15 px thick and 150 to 200 px long (adult 198),
28 plates at 7 px pitch; blunt head with one vertical slot (C1), three barbels 9 to 13 px; two tail
threads 16 and 22 px. Carmine leaks from the plate gaps on the outside of each bend; straight and still,
it is dark. `eblib.shutter()`.

**Rig.**
- Sim body: 3 chunks (head r 7 mass 8, mid r 7 mass 10, tail r 4 mass 4); the head is driven.
- Spine: a follow-the-leader chain of 29 points at 7 px, turn clamp 28 degrees per joint; the radius
  profile is `shutter()`'s (head ramps in over the first 5%, the back half tapers 72%).
- Barbels and tail threads: verlet ropes of 3 points.
- Slits: per plate, opened by local curvature (`eblib.shutter` maps |curvature| to slit length).

**Movement controller.** Squeeze then glide every 1.2 s: the squeeze (0.35 s) raises the spine wave's
amplitude and the slits flash on each bend; the glide (0.85 s) is straight and dark. Cruising 40 px/s,
hunting 70 px/s; strike lunge 140 px/s for 0.35 s, the head and first 6 plates straightening, then a
forced 1.2 s glide. Minimum turn radius 20 px. Needs water at least 20 px deep and openings at least
20 px (4 tiles) wide: the 3-tile penstock shaft and 2-tile throats stop it, the 4-tile Heart flap does
not (`WORLD.md` 1.2, 1.4, 1.5). Its head can level 6 px
under the line; only the barbels break it, lifting the line into T2 dashes over the head.

**Senses.** Blind. Pressure: any body moving over 12 px/s in water within 48 px of the head or 24 px of
any plate is detected at once (awareness 1); the player's swim burst doubles the radius. Line sense: with
its head 10 px or less under the line, its barbels feel ripple events within 60 px. Hearing: splashes
within 120 px. Light: none at all. Still water hides everything.

**Needs.** Hunger (empties in 600 s), rest (coiled in a sump at low tide), tide.

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Lie still | 0.5 | default ambush: straight along a bed or level under the line, dark |
| Patrol | hunger > 0.4 | glides a circuit of water nodes |
| Investigate | pressure, ripple or splash | turns and glides to the ghost |
| Strike | target within 24 px of the head | the lunge; then the forced glide |
| Swallow | after a catch | a bulge travels down the plates over 2 s, opening slits in a moving pulse |
| Sump | low tide | coils in the bottom row's deepest sump, slits dark, barbels on the line |
| Rise | tide rising and depth legal above | follows the water up into the middle row, about one room per minute |
| Yield | Caisson within 30 px | detours round it |

**Tide.** Low: confined to the bottom row's sumps (each at least 20 px deep at lowest ebb). High: rides
up into the middle row through flooded stairs and culverts; hunts Floats from below and Lintels that
stayed. It is the flood's arrival: the warnings are the art bible's (the line lifts, the vault dims under
its column shadow, the surface breaks).

**Glow.** C2 slits on the outside of bends, at most 48 C2 px; C1 slot. Dark when straight and still. A
swallowing bulge sends a pulse of slits from head to tail. No light cast.

**Death and eaters.** None in normal play. Stranded at the lowest ebb in a sump that leaks dry (a rare
room event, section 5), it thrashes with every slit flashing and, if not freed by the returning tide in
60 s, dies: the biggest light-fall in the game, which seeds a whole cistern.

**Off-screen.** Individual on water nodes legal at the current tide level. Encounter rolls with Lintels
in middle-row nodes at high tide and with Float counts.

**Three alive details.**
1. The barbels trail and touch the line; each touch is a T2 ring travelling with the head.
2. When it squeezes, the plate gaps open in a ripple from head to tail: it breathes in light.
3. Lying still under a raft, it lifts its head 1 px toward each Float shadow passing over it.

---

### 2.6 Caisson (huge slow neutral giant)

**Silhouette and size.** A walking diving bell, 66 x 42 px walking, 73 x 35 settled (skirt splayed). A
bell, not a dome: near-vertical flanks that flare to a lip 64 px wide, rounded shoulders, a flat crown
24 px up with a 5 x 3 lifting lug, plate seams that notch the crown and flanks (rhyming with the
Lintel's back), a 1 px waist lip; under it a 6 px skirt of translucent membrane with a wavy hem thread;
under the skirt 10 pillar legs, 2 px thick. Organ row: 4 portholes scattered over the flank at different
heights and sizes (2 x 2, 3 x 2, 2 x 2, 1 x 1), each an ink ring: two E3 (one with an E4 core), two E2
(the breathing pair). Never four equal lights in a row: that reads as indicator lamps, or as a vehicle.
Settled, the legs knuckle out under the lip and the skirt drapes between them; that is what keeps a
resting bell reading as an animal and not a bunker. It is the only animal at the colossal scale, and
it is ink: it reads as a vault or a gasholder until it moves.

**Rig.**
- Sim body: 3 chunks in a row, r 10, mass 40 each, stiff bonds. Nothing moves it.
- Legs: 10 two-bone limbs (7 px + 7 px), knees forward on the leading five, back on the trailing five.
- Skirt: 12 verlet points hanging from the rim, damped (it trails in water, drags in air).
- Air pocket: under the dome, a level water line of its own (W5; T1 only where the player's organ lights
  it). 8 px of air at high tide.

**Movement controller.** Wave gait: one leg lifts at a time, front to back on each side, phase step 0.1;
lift 2 px, swing 6 px over 0.8 s. Speed 4 px/s; a room takes it 80 s. Reversing takes 6 s (it stops,
re-plants all legs). Ride height on a spring (f 0.5 Hz, z 0.7): the dome dips 1 px with each plant. It
passes room edges only through openings 45 px tall or more (the bottom row's arcades).

**Senses.** Almost none. It feels the tide's depth and the biomass under its skirt. Touched, it shivers
(the skirt ripples) and walks on.

**Needs.** Hunger (it eats all the time on a bed), tide.

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Graze-walk | 0.6 x bed b under it | rasps the bed as it walks, leaving a bare stripe 30 px wide |
| Travel | bed b < 0.3 | to the next bottom-row bed with b over 0.5 |
| Settle | low tide and in air | lowers the bell to 8 px over the floor in 4 s, legs knuckle out under the lip, skirt drapes; rests 60 s |
| Exhale | the falling line passes its crown | vents the air pocket: bubbles from two crown vents, T2 rings on the line |
| Hold air | rising line covers the rim | keeps its pocket; walks on submerged |

**Tide.** Bottom row only. Low tide: settles on bared beds and grazes them down. High tide: walks the
drowned floor with its pocket of air, a slow procession of lit windows in the dark tank; the Shutter
yields to it.

**Glow.** 4 portholes, two E3 (one with an E4 core) and two E2; 2 gut lamps (r 10), gain from recent
food. The E2 pair pulse with its breath (6 s period, E2 to E3 and back). Settled and fasting: all E2.
No two lit windows side by side at one height near the crown: with a Stud riding there, that reads as a
pair of eyes.

**Death and eaters.** None in play. Nothing eats it. It is the slowest clock in the map: it crosses the
bottom row in about two tides.

**Off-screen.** One individual on bottom-row bed nodes; a pass draws 0.3 of a bed's biomass.

**Three alive details.**
1. The skirt hem ripples in a wave from front to back with its steps.
2. When a Shutter passes it lowers 2 px and its portholes dim for 4 s; the Shutter turns away.
3. Rivet-buttons grow on its plates and studs ride its dome, grazing as it walks: the glow wears the
   building, and the Caisson is part of the building.

**The player and the Caisson.** Under water the player can swim up under the skirt into the air pocket.
Inside it the Shutter cannot feel the player (the bell blocks pressure) and nothing can reach it. The
Caisson goes where it goes: it is a slow, moving shelter, not a vehicle.

---

## 3. The player

### 3.1 Silhouette and anatomy

A low, soft, long-tailed amphibian, 20 x 6 px standing (`eblib.PLAYER_STAND`), 20 x 5 lying, 14 x 6
curled asleep. Belly near the ground, blunt head as deep as the body, gill plumes swept back from the
head, a tail that tapers from the body's depth and lies low, legs as 1 px stubs, one eye pixel (B4), and
the throat sac under the chin: the luminous organ. Body B1 (warm ink, never black), a B3 rim on back,
gills and tail tip wherever the backdrop is dark. No ears, no raised thin tail: never a cat, dog or rat.

**Rig.**
- Sim body: 2 chunks, head and hip, r 2.5, mass 0.6 each, bond 9 px.
- Spine: follow-the-leader chain of 8 points at 2.5 px from snout to tail tip, turn clamp 35 degrees;
  thickness profile 6, 6, 6, 5, 4, 3, 2, 1 px. The tail's last 3 points are a verlet rope (it drags,
  it floats up under water).
- Legs: 4 stubs, two-bone IK (1.5 px + 1.5 px), diagonal-pair gait, step 4 ticks, lift 1 px; never more
  than 1 px of daylight under the belly.
- Gill plumes: 2 ropes of 3 points, 1 px, follower f 3 Hz, z 0.3. The translucent part (0.35) in water.
- Sac: a spring-radius part; its size follows glow through a follower f 2 Hz, z 0.6, r 1.2 (it swells a
  little past the target, then settles).

### 3.2 Glow and stored light

Glow `g` runs 0.05 (ember, never fully out) to 1. Lamp radius `16 + 40 * g` px (18 to 56).

| g | Sac | Pixels |
| --- | --- | --- |
| 0.05-0.15 | ember | 1 px O1 |
| 0.15-0.55 | half | 2 x 2 O1, 1 px O2 core |
| 0.55-1.0 | full | 4 x 3 O1, 2 x 2 O2 core (12 px; organ cap 16) |

Light is food, literally: the player stores what it eats as **reserve** `R` 0..1, and glowing spends it.
- Drain `dR/dt = -(0.0015 + 0.006 * g^2)` per second: full glow empties a full reserve in about 130 s,
  resting glow (0.35) in about 450 s, an ember in about 11 minutes.
- Glow cap `0.2 + 0.8 * min(1, R / 0.3)`: a starving animal cannot shine.
- Food: bead tip +0.03, rivet-button +0.05 (a swollen 4 x 4 one +0.08), light-fall bite +0.02 (6 bites),
  stud +0.18, Float +0.30.
- Hunger shows on the body, never in a meter: the sac's resting size between inputs is `R`.
- Sleeping in a den needs `R >= 0.4` (what sleep does is `WORLD.md`'s rule).

### 3.3 Move set and tuning

| Move | Numbers |
| --- | --- |
| Run | 56 px/s; accel to full in 0.12 s, stop in 0.08 s |
| Sneak | 20 px/s, body 1 px lower (20 x 5), silent (loudness 0); pad under half deflection or Shift |
| Jump | apex 14 px (2.8 tiles), gravity 520 px/s^2, take-off 121 px/s; release early: vertical speed x 0.5 (min 6 px); air speed 50 px/s, air control 0.6; coyote 6 ticks, buffer 6 ticks |
| Fall | terminal 200 px/s; over 60 px: stunned 1 s and loud (0.4); over 120 px: stunned 2.5 s. Soft body: falls never kill |
| Climb | brick, ashlar and rough stone only (not iron plate, copper or limescale): up 18 px/s, down 24 px/s, sideways 14 px/s; grip 6 s, then slides 6 px/s; wall jump 10 px up, 16 px out |
| Crawl | 1-tile (5 px) slots and the dens' 10 px bores, lying pose, 12 px/s. No hunter fits |
| Swim | surface 26 px/s, under water 32 px/s; burst (jump in water) 60 px/s for 0.25 s, cooldown 0.6 s, a pressure pulse the Shutter feels at double range; idle buoyancy rises 4 px/s; leap out of the surface 10 px. Gills: no breath limit |
| Eat | hold Eat with food within 3 px of the snout: 0.5 s for growth (one bite, a 2 px grazed nick); pry a stud 1.2 s (it clamps; loudness 0.3); catch a Float from below within a 0.3 s window after touching its keel |
| Brighten | hold Glow up: g rises 1.2 per s (to the cap) |
| Dim | hold Glow down: g falls 2.0 per s; double-tap: snap to ember in 0.15 s |
| Flash | press Glow up twice within 0.3 s: g to 1 for 0.3 s, costs 0.15 R; it dazzles a Turnkey that has just closed on the player (0.4 s window): it lets go and is stunned 1 s. Not a weapon: it hurts nothing and works on nothing else |
| Hide | stay still in darkness (`light_at` under 0.1) at ember: zero to the Turnkey; out of every lit backdrop: zero to the Lintel; still in water: zero to the Shutter; in a 1-tile slot, a den or the Caisson's bell: unreachable |

Glow stays where it was set when no glow key is held.

### 3.4 Controls

**Keyboard.**

| Action | Keys |
| --- | --- |
| Move, climb, swim | Arrow keys or WASD |
| Sneak | hold Shift while moving |
| Jump, swim burst | Space or Z |
| Eat / grab | X or J |
| Glow up (hold), flash (double press) | C or K |
| Glow down (hold), ember (double press) | V or L |
| Pause | Escape or P |

**Phone touch pad** (DOM controls outside the canvas where the viewport allows, K and S colours only,
built to `DESIGN.md`: targets 40 px or more, `--tap-lg` on coarse pointers, 8 px gaps, safe-area
insets, `touch-action: none` on the pad only, visible text labels):
- Left thumb: an analog move pad, 120 px across. Under half deflection is sneak; the pad shows its
  deflection ring so the player can feel the threshold.
- Right thumb: three labelled buttons in an arc, 56 px: **Jump** (largest, lowest), **Eat**, and a glow
  rocker of two stacked 48 px buttons labelled **Glow +** and **Glow -** (double tap for flash and ember).
- Every button has pressed, focus and held states (DESIGN.md section 5); Glow + and Glow - show the
  current glow as a fill level inside the rocker, the only glow read outside the sac.
- Pause sits top right, 40 px, labelled.

### 3.5 How the player eats, hides and dies

- **Eats.** Growth by the bite (bead tips at the line, rivet-buttons, light-falls); grazers as meals:
  a stud pried off a wall, a Float taken from below the line. The usual hunt: dim, creep close, then
  brighten slowly to lure a raft or a stud toward you, then take one. The lure works on hunters too.
- **Hides.** By species: from the Turnkey, go dark and still (it sees only light); from the Lintel,
  never swim or wade under its span across lit water (it sees silhouettes against light), go round it
  on dry ground, where its leaf cannot reach; from the Shutter, stop swimming (it feels movement). Absolute safety: 1-tile slots, dens,
  the Caisson's bell.
- **Dies.** Pinned by the Lintel's leaf and lifted (2 s, the sac fading); closed in a Turnkey's wheel
  (escapable only by a flash in the first 0.4 s); swallowed by the Shutter (the sac's light is seen once,
  travelling down the plates). Starvation: at `R = 0` glow is capped at an ember, run x 0.75, no
  climbing; after 180 s at zero it lies down and the ember goes out. Death leaves a light-fall where
  the player was: the world eats you too.

## 4. Populations and stability

### 4.1 Per room type (real room caps: 40 drawn creatures, 12 small lamps, 8,000 dynamic px)

| Room type | Floats | Studs | Turnkey | Lintel | Shutter | Caisson |
| --- | --- | --- | --- | --- | --- | --- |
| Top row, dry upper works | 0-3 (header tanks) | 6-10 | 0-1 (0-2 at high tide) | 0 (0-1 at high tide, in troughs) | 0 | 0 |
| Middle row, tidal galleries | 3-8 low / 4-10 high | 6-12 | 0-1 low / 1 high | 1 low / 0 high | 0 low / 0-1 high | 0 |
| Bottom row, drowned cisterns | 2-6 (pools) low / 0-3 high | 8-14 | 0-1 low / 0 high | 0-1 low / 0 high | 1 (its sump) | 0-1 |
| Den (inside a room) | 0 | 0-2 asleep | 0 | 0 | 0 | 0 |

Map totals at the start of a run: 40 Floats, 100 Studs, 3 Turnkeys, 3 Lintels, 2 Shutters, 1 Caisson.
Never more than 2 hunters (Turnkey, Lintel, Shutter) real in one room; a third waits at the exit node.

### 4.2 Rules that keep it stable

Restock and clamp by rule (`rain-world.md` 8.6 item 26); do not hope a food web balances.

1. **Food.** Every feeding site regrows logistically with a floor (1.3). Grazers that find their site
   under 0.2 move to the next known site; hunters starving in a room leave it.
2. **Breeding.** Studs bud (reserve over 0.9, site over 0.6, room under its cap). Floats spawn
   seedlings at high slack (raft of 4 or more, reserve over 0.8); a seedling drifts for one tide and
   is full grown by the end of the next (two tides in all, as in 2.1).
   Hunters and the Caisson never breed in play: each has a home lair, and a dead hunter is replaced
   from its lair after 2 tides, never in view.
3. **Starvation.** Grazers: 60 s (Float), 120 s (Stud) at zero reserve. Turnkey 90 s, Lintel 180 s at full
   hunger. Every starved body is a light-fall: starvation turns into new food.
4. **Clamps.** Floats 20 to 60, Studs 60 to 140, Turnkeys 2 to 4, Lintels 2 to 4, Shutters 2, Caisson 1.
   Under the minimum, the species' lair releases one at the next slack water; over the maximum, nothing
   breeds and the oldest grazers stop eating.
5. **Migration with the tide.** Each species has a legal water band. When the tide level crosses a
   step (quantised to 6 levels per cycle for off-screen rooms), each animal re-plans to the nearest
   legal node:

| Species | Legal | Moves |
| --- | --- | --- |
| Float | on the line | carried; stranded in closed pools at low tide |
| Stud | any surface | stays; follows the falling line down |
| Turnkey | dry, water under 4 px | up at flood, down at ebb |
| Lintel | water 6-45 px deep at its feet (hunts in 20-45) | up at flood, down at ebb, always in the shallows |
| Shutter | water at least 20 px deep | up into the middle row at flood, back to its sump at ebb |
| Caisson | bottom row, any depth | settles at low tide, walks at high |

6. **Pressure valve.** If the player has eaten more than 30% of a room's grazers in one tide, that
   room's hunters get +0.2 to Investigate: an over-farmed room becomes dangerous, not empty.

## 5. Ten moments that prove the world is alive

Each happens without the player causing it, in rooms built to make it likely, never scripted.

1. **The curtain eaten short.** At low tide a raft of Floats sits under a bead curtain; as the line
   falls, the curtain's eaten ends hang higher over each Float.
2. **The doorway drops.** A raft drifts between a Lintel's feet; its pits brighten one by one, flash
   twice, the leaf swings and drops; one gut light goes out and the rest scatter in 6 px darts.
3. **The procession.** At rising tide two Lintels walk out of a gallery one stilt at a time, up the
   stair shaft, ahead of the line; minutes later carmine slits come up the same route under the water.
4. **The wave of slots.** On a dim wall, studs blink shut in sequence along a line: something is
   passing in front of the light. Then a five-spoke "hand-wheel" a few tiles away turns.
5. **The prying.** A Turnkey prowls one spoke at a time to an open stud, holds, and the stud's green
   light disappears into the hub; the pits flush C1 for two seconds.
6. **Too long in the shallows.** A Lintel lingering over a stalk at flood is taken by a leg: the frame
   tilts, slides into the water, the line breaks into T2 dashes over a pulse of slits.
7. **The light-fall.** A starved Float rolls on its side; its body leaks light; studs converge on it
   from across the wall; next outing, a small new colony grows there.
8. **The lit ship.** At high tide, a row of portholes crosses a black drowned cistern at 4 px/s; a
   Shutter's slits turn aside around it; studs ride on its dome.
9. **Slack water.** At the top of the tide the Floats close into rings and doze, guts dimmed; then each
   ring releases one or two seedlings that drift off on the turning water.
10. **Stranded.** At low tide a closed pool in the bottom row holds a raft that cannot leave; a Turnkey
    rolls down to its edge, clamps, and reaches one spoke over the water.

## 6. The model sheet

![ref-5](refs/ref-5-creatures@4x.png)

`refs/ref-5-creatures@4x.png`, painted by `tools/ecosystem-world/concept/ref5_creatures.py` (numpy and
PIL only, the same nine stages and `eblib` calls as the room frames). Every species and the player, to
scale, two poses each, on a K0 ground, in the art bible's palette (33 colours on screen). It is four
small lit scenes rather than a lineup, because a K1 animal is only visible against light (dry rule) or
lit water (wet rule):

| Panel | Light | Shows |
| --- | --- | --- |
| P1, gallery at low tide (x 2-106) | grate shaft on dressed stone, a blind arch | Lintel standing furled (pits C1, idle) and Lintel an instant before the leaf lands (beam dropped 14 px, pits C2); Float riding with its gut open, Float sunk and shut under the falling leaf |
| P2, plate wall (x 108-212, y 2-90) | rivet-button food light on an iron plate; the player's amber on true brick | Stud open in the disc it grazed, Stud shut (one more bolt), Stud walking in side view; Turnkey clamped beside a real four-spoke hand-wheel, Turnkey rolling at the player with its pits lit; the player standing at glow 0.72 |
| P3, dry cistern at low tide (x 214-318, y 2-90) | roof well into a pale far arch; seam-glow beds | Caisson settled in a 2 px sheet, legs knuckled out, skirt draped, a Stud riding its crown; the bed grazed bare behind it |
| P4, flooded cistern at high tide (x 108-318, y 92-178) | far halls' baked tank light under a dark lid | Caisson walking the drowned floor; the player swimming at an ember over it; Shutter straight and still under the line (dark, the line lifted over its head), Shutter squeezing (slits lit on the outside of each bend) |

What it locks: the two new silhouettes (Turnkey: swept spokes, near-round rim, pits on the rim;
Caisson: a bell with a lug, scattered portholes, knuckled legs when settled); the relative scale of all
seven (measured: player 20 x 6, Stud 5 x 5, Float 19 x 10, Turnkey 16 x 17, Lintel 49 x 98, Caisson
66 x 42 walking and 73 x 35 settled, Shutters 104 and 133 px of visible body); awareness shown on pits
(C1 idle, C2 committed); straight and still means a dark Shutter. Each animal passes the greyscale test
(`--crops DIR` writes `r5-grey.png`): the weakest is the squeezing Shutter low in the tank, which its slits
carry. Measured: 55% of pixels below L* 12, 35% in L* 18-50, 2.8% above 50, 0.8% above 70. The sheet
does not fit the per-room budgets, which it is not meant to: 50 C2 pixels across its hunters (the
script prints the count), and two Shutters, two Caissons and two players in one frame.

Found while painting, and fixed in the design above: straight Turnkey spokes read as a five-pointed
star; evenly spaced Caisson portholes read as indicator lamps; a domed Caisson read as a hill and a
settled one as a bunker; a Lintel cannot reach the line from standing height without its strike drop.

## 7. Open points for the lead

- The art bible's section 8 lists four creatures; Turnkey and Caisson need adding there, with their
  carmine budget (Turnkey 5 C2) and the Caisson's portholes as a grazer gut (E2-E4 inside ink rings),
  and their painters moved from `ref5_creatures.py` into `eblib.py` section 12.
- The art bible's Lintel strike ("the leaf swings, then drops") gains the beam drop of section 2.4;
  without it the leaf cannot reach the line from the height ref-1 locks.
- Light-fall pixels are E1/E2 on a dead body: the art bible allows E only in flora and grazer guts.
  Proposal: a light-fall counts as flora while it lasts.
- The Caisson's air pocket has its own short water line (W5, T1 under the player's light): it is a
  second line in the frame. Proposal: allowed because it is a real water surface, and it never moves.
- What sleeping in a den does to the tide and the run (save, skip, carry-over) belongs to `WORLD.md`.
  It is not written there yet (`WORLD.md` 7.1 item 1).

### 7.1 Found by the completeness check (round 0), still open

1. **What food is worth to an animal.** Hunger empties on a clock for every species and grazing
   draws biomass, but nothing says how much hunger a bite or a catch restores, for any animal but
   the player. If a stud grazed all the time at 0.002/s, 100 studs would take 0.2 of a site per
   second from the map. A site regrows 0.0012 per second at its best (b = 0.5), so about 150 sites
   (the four gridded rooms average 12) would only just keep up, and the floats eat on top of that.
   The ecosystem builder needs these numbers, or the soak test sets them.
2. **The knock.** `WORLD.md` 2.4 and 6 have studs shut and lintels turn at the priming knock, ten
   seconds before the water. No species here listens for the knock or the beat (`WORLD.md` 7.1
   item 7).
3. **Where a Lintel may walk.** Its legal band is water 6 to 45 px deep, but it climbs the dry
   landings of the spillway and roosts on r30's floor. Say that the band is where it rests and
   hunts, and that it may cross dry ground between waters, or change the rooms. The bottom row is
   15 px deep at most at low tide, under its hunting band of 20 to 45 (`WORLD.md` 7.1 item 5).
4. **The leaf must stay a gate.** Six swaying verlet ropes that swing toward a splash and lift
   prey to the soffit will read, once they move, as tentacles under a long-legged body: the nearest
   thing on `research/rain-world.md` section 10's list (the tentacled mass on long legs). Keep the
   tines rigid on one hinge, so the whole leaf swings as one plate and drops, and never reaches.
5. **Studs and the bore.** Studs shelter in dens, but the bore is open to the player only
   (`WORLD.md` 4.2, `ENGINE.md` `TILE_ID.BORE`). One of the two has to give.
6. **Tells at 1x.** Five swept spokes against four straight ones on a 16 px wheel, and slats
   against a smooth tube on the Shutter (in ref-2 at 1x it reads as an eel first), are both close
   to the limit of the pixel grid. Check them on a phone before the hunters are built; the
   Turnkey's re-grip (detail 1) may have to carry its tell.
7. **The player is not a lizard.** A low four-legged long-tailed animal with one bright spot at the
   head end is two steps from the brief's "lizards with coloured heads". Keep the sac under the
   chin and on the ground line, the head blunt, the gill plumes visible, and the body soft.
8. **The Caisson's role** (a neutral giant the player shelters under to cross danger) is close to
   Rain World's neutral giant that the player rides. The silhouette is ours; decide whether the
   role is far enough, with the two new species, when the lead rules on the first point of this
   section.
