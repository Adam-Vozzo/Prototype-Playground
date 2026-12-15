# Ebblight: creatures

The food chain, every species, the player, populations and the moments that prove the world is alive.
Visual rules come from `ART_BIBLE.md` (palette names such as K1, E3, C2 are its ramps). The model sheet
is `refs/ref-5-creatures@4x.png`, painted by `tools/ecosystem-world/concept/ref5_creatures.py`; the
locked silhouettes are in `eblib.py` section 12. The Turnkey and the Caisson are accepted into the
art bible as painted on ref-5 (`RULINGS.md` R7); their painters are in the ref-5 script and move into
`eblib.py` when those species are built (R13). Where this file and `RULINGS.md` disagree, the rulings win; they are cited
below as R1 to R14.

**Motion lives in `MOTION.md`** (R14). Every animal's key poses, tick counts and the twelve
principles' table are there, and where a motion number here and `MOTION.md` differ, `MOTION.md`
wins. This file keeps behaviour, senses, needs, numbers of the ecosystem and what each animal is;
for how it moves it points to `MOTION.md` 3.1 (player), 3.2 (Float), 3.3 (Stud), 3.4 (Lintel) and
5 (the animals to come). Flesh deforms, iron does not (R14): soft bodies squash and stretch; plates,
combs, bolts and beams never change shape. Round 2 brought this file in line with what is built
(`species/*.ts`, `player/*.ts`) and with R12 and R13.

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
6. **Commit and hold.** Every strike has a wind-up the player can read, in light or water first: an
   attack's tell lasts 18 to 30 ticks (R12, R14; the Lintel's is 28, `MOTION.md` 3.4), and alarm
   never shortens it. A hunter does not strike again soon: the Lintel never within 8 s of its last
   strike (R13).
7. **Each species follows a water band.** Tide legality per body type (section 4.2 item 5) is what
   moves the food chain on the clock: no scripted spawns, no triggers.
8. **Death feeds light.** A body that dies uneaten becomes a *light-fall* (section 1.3): its stored light
   leaks for 90 s and seeds new growth. Nothing glowing is wasted.
9. **The tide warns through animals** (R6). Every species listens to the clock's events, the priming
   knock, the beats and the turn to ebb (section 0.2), so the traffic comes before the water.
10. **Nothing is ridden or grabbed** (R7). No animal carries the player, and the player never holds
    or carries an animal: eating a Stud or a Float consumes it on the spot.

### 0.1 The shared sense model

Every observer keeps an awareness level per remembered target (`techniques.md` 3.4):
`a += (stimulus - leak) * dt`, with thresholds 0.3 (turn toward), 0.7 (investigate), 1.0 (pursue).

`sight = (glow + light_at(target)) * size * (0.4 + 0.6 * moving) * cone(angle) / (1 + (d / d0)^2)`,
zeroed if the tile line of sight is blocked; across the water surface x 0.5.
`glow` is the target's own emission (player: `0.1 + 0.9 * g`); `light_at` comes from the 64x36 CPU light
grid. Each species sets `d0`, its cone, its leak and which terms it uses. Ghost memory: 1 ghost for
Floats, Studs and the Caisson, 2 for the Lintel and the Shutter, 3 for the Turnkey; ghosts move at 0.7 of
the target's last speed.

Sounds are events `{x, y, loudness}`: footstep 0.1, sneak 0, landing from over 10 px 0.4, a Stud pried
0.3, a splash 0.6, the player's swim burst 0.5, a strike 0.8. Through a wall x 0.5, across the surface
x 0.25. **Hearing loses nothing** (R13): every sound in range in a tick reaches every listener in
range. Each species keeps an ear (`kit/senses.ts` `makeEar`, `listen` called from `update()` every
tick, which keeps the loudest sound since the last sense); `sense()` reads it and clears it, so a
splash is heard whatever tick it lands on.

**Senses and distance tests** (R13). A sense goes through light, line of sight, sound or the water,
and a dark, still or hidden target can beat it. Where an animal reacts to something only because it
is near, that is a **distance test**, and it is named so here: the Float's pressure from a hunter's
stilts (moving in the water within 24 px) and from the player moving in the water under it (within
10 px under it), and the Lintel's fear of the Shutter (a Shutter in water over 45 px within 80 px of
the beam; the Shutter is not in play yet). Everything else in section 2 is a sense. The Stud has no
distance test: what it fears reaches it only through shade and vibration.

### 0.2 The tide warns through animals (R6)

The clock emits the priming knock (two thuds at t 35, ten seconds before the flood), a beat for
every stroke of the Heart during the flood and high slack, and the turn to ebb (t 180). Every
species answers them, so a player who watches the animals is warned before the line moves.

| Event | Float | Stud | Turnkey | Lintel | Shutter | Caisson |
| --- | --- | --- | --- | --- | --- | --- |
| Priming knock | the raft hushes: the guts go dark one after another along it, 0.3 s apart (`RAFT.WAVE_S`, a wave of lights going out), and the Floats drift toward the deepest water of their pool; they relight 10 s into the flood (R13; the round-1 bunch is dropped) | stops grazing; below the crust, climbs to a perch: the nearest dry node two tiles or more above the crust it can reach, a perch (any brick back-plane tile there, no food needed) or a site, at most two to a node, hopping at half its period (R16; R14 9, alarm shortens holds). One that can reach none (in the bottom row, where the crust is over the ceiling) clamps where the water finds it | rolls for high ground: dry tiles above the high line | leaves its lair and walks its route to the r30 roost (r11, r21, r31's stair, r30; R13) | stays coiled | stops grazing and stands |
| First beat | (rides the rising line) | (clamps when the line passes) | (keeps climbing) | (keeps walking; one that lingers in water over 45 px is the Shutter's) | uncoils and starts to Rise | walks |
| Turn to ebb | follows the falling line | comes back down with it to graze the wet band | comes back down within 20 s | starts down when the ebb starts and is at its lair by the start of low slack (R16; on the way home it holds 6 ticks between steps, not 18, `LINTEL.HOLD_HOME`) | returns toward its sump as the band allows | settles when the line passes its crown |

The rows are behaviours with a score of 1.0 for the stated time (knock: until the first beat; ebb:
20 s, and for the Lintel until it is home), so they override grazing and resting but not Flee, Strike or Eat.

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
| **Lintel** | I | E8 | I | E8 | E3 | U5 (no room holds two standing, R13; R16 lets one pass through a watched room past the one that lives there, not yet built: today a second waits at the link) | F8 | U4 |
| **Shutter** | I | E7 | I | E9 | E5 (drowned) | E6 (in water over 45 px) | U6 (rival) | F3 (yields) |

Competition pairs that shape behaviour: Float and the player compete for bead tips; Stud and the
Caisson for drowned beds (Studs lose and move up the walls); Turnkey and Lintel for the player at low
tide; Shutters avoid each other (one per sump: there are two sumps, R5a).

### 1.3 The growth and the light-fall (level 0)

The three flora forms are the art bible's (section 8): seam-glow, rivet-buttons, bead-strings. For the
ecosystem each colony is a **feeding site** with a biomass `b` 0..1:

- Regrowth `b += 0.004 * b * (1 - b) * dt + 0.0002 * dt` (logistic with a floor, so an eaten-out site
  recovers in about 4 tides). Under water the rate is x 1.5; above the high-water crust it is 0.
- `b` drives the site's emitter-group gain (`gain = 0.25 + 0.75 * b`) and how many bead pixels show.
  A grazed site is visibly darker. Grazed discs (r 6 to 9 px) are dark until `b` passes 0.6.
- Grazing draws `b` down: Stud 0.002/s, Float 0.003/s (bead tips only), Caisson 0.02/s (a stripe), the
  player 0.01 per bite. Round 3 (R16, "grazing must show"; `species/stud.ts` `grazeRate`): in the
  tidal and drowned rows a Stud's draw rises with the colony, 0.002/s up to 0.007/s as `b` goes from
  0.4 to 0.85 (smoothstep), so a full colony is cropped hard to the middle of its range, where a
  disc reads at 1x, and then holds; in the upper works it is 0.0018/s. Each tidal room is to have a
  site under 0.6 at some point of each tide; the 30 % floor on a room's biomass stands. What each
  bite gives back to the eater is section 4.3.
- **Where growth lives** (R2). Seam-glow grows on brick, rivet-buttons on iron (a machine's plates
  included), bead-strings from an anchor with a solid or a machine edge above it. One seam point
  grows a colony within 14 px along the joints, one rivet point lights heads within 16 px, one
  anchor hangs one string of 20 to 45 px. In tidal rooms nothing grows above the crust.
- **Light-fall.** An animal that dies uneaten leaks its stored light for 90 s as a patch of E1/E2
  pixels on its body (at most 24 px, one gut lamp r 8 at gain 0.4). Studs within 80 px are lured to it
  (L6). When the patch fades, a new feeding site is created there at `b = 0.15` if the spot is on a
  joint, rivet or lip; otherwise nothing grows. This is how new colonies appear and how the map
  slowly changes between outings.

## 2. Species

Six animals, all in the art bible's section 8 (the Turnkey and the Caisson accepted by R7). Four are
drawn by `eblib.py` (Float, Stud, Lintel, Shutter); the Turnkey and the Caisson are drawn by
`ref5_creatures.py` until their painters move into `eblib.py`, when those species are built (R13). Sizes are measured on the
model sheet. The last column is the build round in which each species arrives (R7 as changed by
R13: round 2 is a fix round with no new species; the Turnkey and the Shutter come in the first round
after the motion and ecosystem critics both score 6 or more, "N" below, and the Caisson a round
after them).

| Species | Role | Hardware | Size (px) | Rows | Organ | Round |
| --- | --- | --- | --- | --- | --- | --- |
| Float | tiny flocking grazer of the line | cistern ball float | 19 x 10 (hull 7 x 6) | all, on the line | E3/E4 gut window | 1 |
| Stud | wall-crawling grazer of the back plane | slotted bolt head | 5 x 5 (side 6 x 4) | all | E3/E4 slot | 1 |
| Turnkey | mid-size hunter | five-spoke hand-wheel / impeller | 16 x 17 | top and middle; bottom at low tide | 5 C2 pits on the spoke tips | N |
| Lintel | tall wading stalker | sluice gate in its frame | 49 x 98 (span 36-40) | dry floor, stairs, water up to 45 px | 5 C2 pits on the soffit | 1 |
| Shutter | deep ambush predator riding the tide | roller shutter | 15 x 150-200 | bottom (two sumps); middle at high tide | C2 slits on the outside of bends | N |
| Caisson | huge slow neutral giant | diving bell / caisson | 66 x 42 (settled 73 x 35) | bottom only | 4 portholes, E2-E4 | N + 1 |

Originality check, done against `research/rain-world.md` section 10 and the art bible section 11: none
is a reptile, a rodent on a rope, a fly swarm, a centipede, a jet fish, a long-legged running bird, a
tentacled mass, a leech, an eel with a coloured head or any Animal Well animal. The Turnkey is a wheel,
not a spider or a star: swept spokes inside a near-round closed rim, pits on the rim and never clustered
on the hub. (A first draft with straight spokes and a sagging rim read as a five-pointed star in a circle
on the model sheet; it was redrawn.)

The originality watch (R11; the critics check it every round, in motion as well as in stills): the
Lintel's leaf is one rigid toothed plate, never strands or tentacles; the Shutter bends only at its
plate gaps, never in a smooth eel's wave; the player's sac hangs under the chin, never on the head or
back, on a warm ink body that is never black; the Caisson is a shelter, never a mount; bead-strings
in dry rooms are at most three, below a leak, never leafy or a curtain.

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

**Movement controller.** How each move looks, tick by tick, is `MOTION.md` 3.2 (the dart is 17
ticks, the pad step 6, the knock wave 18 ticks from one gut to the next).
- Bob: hull height follows the line through a follower f 2.5 Hz, z 0.35, r 0 (lags waves by about 3
  ticks).
- Dart: up to 6 px as one move (anticipation, action, overshoot, settle; `MOTION.md` 3.2), then hold
  0.5 to 1.5 s (seeded per individual). Mean cruising speed 5 px/s. Flee: 3 darts 0.25 s apart.
- Pads skate: a pad steps when it is over 4 px from its home (hip + 5 px out), alternating, on a 2 px
  arc in 6 ticks; each plant writes a T2 ripple ring. A pad or outrigger is never drawn inside a
  solid: near a wall the pad's home folds in toward the hull (R12).
- Flocking along the line (1D boids, `techniques.md` 3.6), neighbours within 40 px: separation (R12:
  centres 26 px apart or more, `RAFT.SPACING`; a dart never ends closer), alignment of dart direction
  0.5, cohesion toward the raft within 120 px, food (bead tips within 30 px) 0.8 x hunger, light
  gradient 0.6 x hunger, flee 2.0.
- **A raft** (R13) is three or more Floats within 120 px on one line (`RAFT.MIN`, `RAFT.REACH`;
  `eco.raftAt`, bodies and counts alike). **A pool shows at most `floor(pool width / 30)` Floats**
  (`RAFT.POOL_PX`, R12); a room holds at most the sum of its pools' capacities. **Floats raft, they
  do not string** (R16): in view a pool's Floats stand in rafts of two to four at 26 px, with 60 px
  or more of open line between rafts, and a pool shows at most two rafts; an even row of lit guts
  across the frame is a fault. A full pool still rafts: where it holds more than rafts with 60 px
  gaps allow, the gap between rafts shrinks before the raft spacing does, and the surplus leaves by
  the next tide (R16). Capacity is the world's, watched or not (R16, `species/float.ts`): the
  unwatched step obeys it too, so a cut shows the census. A Float over its
  pool's capacity rides the tide out through a water link at the pool's end (behaviour "carried");
  the rest of a room's Floats stay counted off screen. One rule, watched or not.
- It cannot leave the line, dive or climb. It drifts across room edges with the water. A current
  (`water.flow`, the ebb spill) leans the dome but does not move the body (a drift sent rafts down
  r31's spill to r32, where they starved).

**Senses.**
- Shade: a moving body above it startles it only where there is light to block (the light on the
  line at its column drops, or the static light there is lit); in the dark it feels nothing.
- Line vibration: ripple events within 24 px (legs breaking the line, drips, splashes), felt every
  tick, and sounds through its ear (0.1: nothing is lost between senses).
- Light: phototaxis toward emitters within 40 px (food and the player's glow alike); it cannot tell
  them apart.
- Pressure: the player moving in the water within 10 px under it, and a hunter's stilts moving in
  the water within 24 px. Both are **distance tests** (0.1), not senses.
- No sight cone, no hearing in air.

**Needs.** Hunger (full to empty in 810 s, `FLOAT.HUNGER_S` as tuned by the soak), fear (half-life
4 s), rest (at slack water), spawn (reserve over 0.8 at high slack, in a raft).

**Behaviours (utility; current behaviour +0.1, minimum hold 0.5 s).**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Raft | 0.3 | default drift with the flock |
| Graze | hunger^2 x tip within 30 px | on: a bead-string tip touches the line within 30 px; nibbles 1 bead per 3 s; off: tip gone |
| Seek light | 0.6 x hunger x light gradient | on: an emitter within 40 px brighter than its site; this is how the player lures it |
| Startle | logistic(fear, 0.4) | on: shadow, vibration, pressure; 3 darts away, gut shut 2 s |
| Sink | fear > 0.6 and no free water to dart into | floods its hull: rides 2 px low, gut shut, outriggers folded, until fear < 0.2 |
| Doze | slack water +-15 s and fear < 0.1 | guts dim to E2, cohesion up, still at raft spacing (R12: the ring with pads touching is dropped) |
| Hush | priming knock (R6, R13) | the guts go dark one after another along the raft, 0.3 s apart, and each Float drifts toward the deepest water of its pool; they relight 10 s into the flood. Replaces round 1's bunch |
| Stranded | its water drained away | stays where it is until water returns (easy prey) |
| Carried | over its pool's capacity | rides out through a water link at the pool's end |
| Spawn | high slack, reserve > 0.8, in a raft (`eco.raftAt` 3 or more, R13) | releases 1 or 2 seedlings that drift for one tide, then grow; once per raft per cycle |

**Tide.** Always on the line, so the tide carries it. Low tide: concentrated in the middle row's sheets
and the bottom row's 15 px sheet and sill pools; closed pools strand rafts (easy prey for the Turnkey,
Lintel and player). At the knock the rafts hush and drift deep (section 0.2). Where the tide takes a
raft that cannot stay is `nav.carry`: the nearest node on open line with room for it, in this room
or through a link wet on both sides.
High tide: lifted into the middle row, grazing curtains that now reach the line there, over the
Shutter's back.

**Glow.** E3 window with E4 core, gut lamp r 8, gain `0.3 + 0.7 * reserve`. Brighter for 3 s after a
bite. E2 when dozing. K1 (shut) when startled or sunk. Never flashes.

**Death and eaters.** Lintel (leaf strike), Shutter (from below: the Float vanishes, the line rings),
Turnkey (stranded at pool edges), player (from below). Starves after 60 s at zero reserve: it rolls on
its side, gut dark, and becomes a light-fall.

**Off-screen.** A count and a mean reserve per water node per room, under the same raft rule as
bodies (R13): a node holding more than its pool's capacity (`nav.poolCap`) sends the surplus to
`nav.carry` with `eco.moveCount`; a node whose pool is dry sends all of them; with nowhere to go
they stay, stranded. Feeding draws the bead-string stock at the node; predation is a roll weighted
by the hunters present. When counts become bodies at a cut, at most `poolCap` bodies are made per
pool, `RAFT.SPACING` apart along its line; the rest stay counted.

**Three alive details.**
1. The outriggers take a step whenever the line ripples, leaving pairs of T2 rings: a raft is always
   faintly busy.
2. After every dart the keel swings and the dome tilts 1 px; the gut light slops a pixel behind.
3. When a bead tip drops to the line nearby, the whole raft leans toward it, one after another 1 to 3
   ticks apart (it reads as "at once", and no two start on one tick), before anyone darts.

---

### 2.2 Stud (small wall-crawling grazer)

**Silhouette and size.** Seen on the back wall: a 5 x 5 boss, K3 lit edge, K0 shaded edge, an E3 slot
with an E4 core across it, like a slotted screw. Shut: one more bolt. Side view where it walks along
the wall just above a floor: 6 x 4, dome with a flank window and two feet. `eblib.stud()`. Bud: 3 x 3.

**Where it lives** (R2). On the back plane, never the play plane: any non-solid tile whose back plane
(L1 wall or L2 machine) is brick or iron, 4-connected, at tile resolution. It is drawn on the wall,
behind the player and every other animal. It cannot cross an opening or a far hall (substrate none),
so an arch or a bay with a far hall behind it is a gap it walks round. A den's bore passes it (R5d):
it may sleep in a den. Under water it clamps shut where it is.

**Rig.** Sim body 1 chunk r 2, mass 0.1. Shell stamped (3 poses: open, shut, side). Four 1 px leg
stubs, visible only in side view (two drawn). Slot: a spring 0..2 px wide (follower f 6 Hz, z 0.8).

**Movement controller.** How each move looks is `MOTION.md` 3.3 (the Stud is iron: its squash is at
the slot, its arc on the fall; R14). Creeps over the back plane at any angle, wet or dry, in
whole-pixel hops: 1 px every 0.33 s, about 3 px/s (as built each Stud keeps a personal hop period of
18 to 22 ticks); under water it is clamped (R2). Diagonal-pair gait in side view. Clamp: shell
flush, slot shut, held 2 to 10 s. Knocked off (a failed pry): it is iron, so it falls without turning,
drawn in its shut side pose, thrown 20 px/s toward the pull, and lands with a 1 px bounce
(`MOTION.md` 3.3), then rights itself in 1 s on the nearest back-plane tile. It cannot cross a gap in the back plane; it walks round.

**Senses.** Shade: a body passing in front of a light within 14 px, or the light at its pixel
dropping over 30% within 0.15 s: clamp. Vibration: every sound since its last sense (its ear, 0.1)
within 20 px (footsteps, a Turnkey's tips): clamp. Light: creeps up a light gradient within 30 px if
the light changes slowly (under 10% per second); a sudden brightening is a shade event in reverse
and also clamps it. What the species table says it fears reaches it only through these, never as a
bare distance (R13).

**Slots** (R12). A slot is open only while its Stud is grazing, and at most four are open in view at
once (a hungry Stud waits, shut, for its turn); a resting or sitting Stud is shut, one more bolt.
No Stud stands 4-adjacent to another: its disc, its climb goal and the place it sits are two tiles
(10 px) or more from every other Stud, and one that finds itself closer makes room. Two open slots
on one row are never closer than 20 px, so two slots never read as a pair of eyes. No light ever
slides inside the slot (R14: that would be a pupil); its life at rest is the bite (the slot narrows
for 3 ticks every 120 to 240) and a 1 px crumb falling from it (`MOTION.md` 3.3). **A sat Stud
breathes** (R16): every 3 to 8 s (seeded, `STUD.BREATH0`-`BREATH1`, 180 to 480 ticks) a shut, sat,
dry Stud's slot cracks to a dark slit for 4 to 6 ticks and shuts. It is dark, it is one slot, and
no two Studs within 12 px crack together (`BREATH_PX`), so it is not an eye.

**Needs.** Hunger (empties in 360 s), fear, rest (sleeps in side pose in dens, through the bore, and in
deep joints when the room's food light is under 0.1), bud (reserve over 0.9).

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Graze | hunger^2 x site b | sits in growth, eats a disc r 6-9 over about 40 s, moves to the disc's edge; the only behaviour with an open slot (R12) |
| Creep to food | hunger x (1 - d / 60) | nearest site along the surface within 60 px |
| Wet band | +0.25 to graze | growth uncovered by a falling line is tender: Studs follow the line down a wall |
| Light-creep | 0.4 x hunger x gradient | slow lure toward a steady glow (the player can farm it) |
| Clamp | logistic(fear, 0.3) | shade, vibration, sudden light; held 2-10 s |
| Shelter | rest > 0.8 | to the nearest den (through its bore) or deep joint, side pose, slot a dark slit |
| Climb out | priming knock, below the crust (R6, R16) | stops grazing and climbs to a perch two tiles or more above the crust (no food needed there), hopping at half its period; comes back down in the ebb |
| Sit | fed | rests where it is, shut |
| Fallen | a failed pry | falls without turning (iron), thrown sideways, a 1 px bounce on landing, and rights itself on the nearest back-plane tile |
| Bud | reserve > 0.9, b > 0.6, room under cap, and 1.2 of grazing biomass per Stud in the room (round 3, `STUD.BUD_FOOD`: food, not only the cap, holds a room's Studs) | leaves a 3 x 3 bud beside it that grows to 5 x 5 in one tide |

**Tide.** Amphibious. At the priming knock a Stud below the crust stops grazing and climbs to a perch
two tiles or more above it (section 0.2, R16; navigation offers perches in every tidal room, and
round 1's nine of eleven climbing before the water is the mark to beat); one the water catches clamps where it is and stays shut until the line has passed.
It follows the falling line down to graze the wet band. Below the line it is a K1 boss, slot shut.

**Glow.** E3 slot with E4 core when open; gut lamp r 7 only while grazing (they share the room's cap of
12 small lamps, nearest the player first). Shut: no emitter. Asleep: a dark slit.

**Death and eaters.** Turnkey (pries one every 20 s when hunting), player (pry 1.2 s). Starved: the shell
stays on the wall as a dead bolt and leaks a small light-fall (8 px).

**Off-screen.** A count and a mean reserve per node, with the same bite values, the wet band,
light-fall lures, budding, the over-the-clamp rule and starvation. At the knock an unwatched count
goes to the nearest dry node two tiles or more above the crust in its own range, a perch or a site
first, one or two to a node (R13, R16), not to one tile, and arrives when a body's walk would have. When
counts become bodies they are spread over dry back-plane tiles two tiles apart or more.

**Three alive details.**
1. A wave of slots blinking shut along a wall as something passes in front of a light: the player
   sees a hunter's path in the Studs before it sees the hunter.
2. Every 1 px hop jolts the leading rim pixel for 2 ticks, so a creeping Stud flickers in time with
   its steps (its slot is shut while it creeps, R12).
3. Two Studs meeting at the edge of one disc both clamp, then turn away: a tiny standoff.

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
| Mimic | 0.5 x (1 - 0.5 x hunger^2) | default: clamped among hardware near a Stud site, pits dark |
| Pry Studs | hunger x open Studs within 40 px | prowls to a Stud, pries 1.5 s, the Stud's light vanishes into the hub |
| Investigate | awareness 0.7-1.0 | prowls toward the ghost; pits light C1 |
| Hunt | hunger x awareness >= 1 x target lit | rolls after the target; drops when awareness < 0.3 or stamina is out |
| Fish | low tide, stranded Floats at a pool edge | clamps at the edge and reaches one spoke over the water |
| Escape tide | priming knock, or water within 10 px of its path to dry ground | rolls for high ground: dry tiles above the high line (R6) |
| Come down | the turn to ebb | back down to its low-tide ground within 20 s (R6) |
| Rest | stamina < 0.2 or rest > 0.8 | clamp; spokes splay |

**Tide.** Dry only: middle and top rows. Low tide: it comes down into the bottom row's bared floors to
pry Studs and fish stranded Floats. At the knock it rolls for high ground; at the turn to ebb it comes
back down within 20 s (section 0.2). High tide: pushed up, so the dry upper works get crowded with
Turnkeys exactly when the player is pushed up too.

**Glow.** 5 C2 pits, 5 C1 beside them (10 px of its 16). Dark while mimicking. C1 while investigating.
While rolling the pits trace a turning circle: a carmine wheel crossing the dark. Wind-up: brighten 6
ticks, flash twice. After eating, C1 for 2 s. It casts no light.

**Death and eaters.** The Lintel (when it rolls through a Lintel's frame at low tide), drowning in a
rising tide, then the Shutter. Starved after 90 s at full hunger: it clamps for good; the dead wheel stays
on the wall and leaks a light-fall from the Studs inside it.

**Off-screen.** An individual record (node, hunger, stamina, ghosts). At a wall node with Studs it eats
one per 20 s of abstract time; an encounter roll with the player's node uses the player's glow.

**Three alive details.**
1. Clamped, one spoke at a time re-grips every 4 s or so: a tip lifts 1 px and resets. Real hand-wheels
   never do.
2. When a Stud's slot opens within 30 px, the nearest spoke tip turns toward it a tick before the hub
   moves.
3. After a roll it spins down with a visible wobble (two partial turns, the hub lagging), then clamps.

---

### 2.4 Lintel (tall wading stalker)

**Silhouette and size.** 49 x 98 px standing (the art bible's "about 55 x 100"). A ribbed beam 36 to 42
px hip to hip, 5 px deep at the hips
and cambered 4 px more at mid-span, notched every seventh of the span like plates; a boss at each hip;
two near-vertical stilts with knee bosses and 7 x 2 foot pads; under the beam one rigid toothed leaf
(six teeth, a translucent web between them and a scalloped hem thread); 5 carmine pits along the
soffit. It stands inside an arch as one more doorway. `eblib.lintel()`.

**The leaf is a gate, not a mouth** (R11). It is one rigid plate that slides down and up in the frame
as a whole. It never sways as separate strands, never reaches toward a sound and never lifts prey:
nothing about it may read as tentacles under a long-legged body. The strike is a drop; the prey is
pinned, not carried.

**Rig.**
- Sim body: 2 chunks (the hips), r 4, mass 6 each, bonded at the span with stiffness 0.9.
- Legs: two-bone IK, thigh 44 px (2.8 to 2.0 px thick), shin 46 px (1.8 to 1.3 px), nearly straight
  standing (knees 4 to 5 px out, hips 86 px over the feet). Knees never splay wide: a wide crouch reads
  as a spider.
- Leaf (R12, R14): a rigid comb of fixed size, six tines of fixed length (30 px plus a fixed
  per-tine offset) whose web is filled all the way down to the hem (translucent, 0.35 of what is
  behind), so a still reads as one plate, not bars on a thread. It is drawn as one stamp in whole
  pixels and moved only by whole-pixel translation: no tine ever changes length or moves alone. At
  rest it hangs about 30 px below the soffit, as ref-1 paints it. The stilts are its guides: the
  strike slides the whole comb straight down them 20 px (`LINTEL.SLIDE`) in 6 ticks while the beam
  sinks 22 px, and the lift slides it back up. **The comb is rigid with the beam** (R16): when the
  beam tilts the comb tilts with it, drawn by shifting whole columns (`combShear`), never by
  rotating pixels, so no wedge opens at the soffit. Its sway is the whole comb running 1 px past its
  stop along its guides and back; it never rotates against the beam. The hem stops dead on its tick
  (no creep after it; the settle is the 1 px jolt). No ropes and no per-tooth motion.
- Pits: fixed points along the soffit.

**Movement controller.** The key poses and tick counts of the walk, the strike and the lift are
`MOTION.md` 3.4; the summary here is what `species/lintel.ts` does.
- Wade: one stilt at a time, one step a second: the hip over the planted foot carries the beam
  forward 12 px (it tilts about 3 degrees), the trailing stilt swings on an arc (lift 3 px) and
  lands 12 px ahead of its hip after the beam has stopped, then a hold of 0.5 s with both pads
  planted. **Mean speed about 12 px/s** (R12), and the navigation's wader speed is the same.
- Duck: knees bend to pass arches, hips 86 px down to 59 (`DUCK_H`), and on a stair under a low
  roof to 50 for those steps (`STOOP_H`); since round 3 the duck is one smooth move of 30 ticks for
  the full 27 px (`DUCK_T`, a shorter move in proportion).
- Stalk: half speed (6 px/s), 0.8 s holds, comb at rest. It places itself so the prey's predicted
  path passes between its feet.
- Strike: it first places itself with the prey under its span (Stalk); then the tell, 28 ticks,
  light and water first (R12, R14): the pits brighten one after another, flash twice with a ring at
  each stilt on each flash, the beam rises 2 px and holds, and the plate's hem shadow darkens the
  line under it. Then the drop: the comb slides 20 px down its guides at a steady rate and stops
  dead, while the beam sinks 22 px on its knees, its sink ending with the comb's stop on tick 34
  (R16). **A strike can miss** (R15): Floats under it answer the tell and dart away on the second
  flash; those still within 10 px of the comb's middle when it lands are caught (`CAUGHT_PX`). The
  hit test runs on tick 34, when the slide is complete,
  against the full reach: 70 px under the standing soffit (sink 20 + hang 30 + slide 20), which is
  the line and the water just under it when it stands in 15 to 45 px of water; standing on a dry
  floor its teeth stop above its feet, over a player's back. Prey under the teeth is pinned where it
  is and eaten there over 2 s; then the lift (a 12-tick dip, then a steady rise) and 1.5 s of
  recovery. **It never begins a strike within 8 s of its last** (R13): commit and hold.
- Ground and stairs (R5c): its ground is dry floor, stairs and water up to 45 px deep; it never
  swims. It steps up or down at most 3 tiles (15 px) at a time, needs 20 rows of headroom standing
  and 14 ducking, and is 11 tiles wide. Iron gratings (`=`) never block its body: they are drawn in
  front of it (the galleries over the r12 and r22 sumps), and its feet plant on those of the
  spillway stair: it climbs the stairwell on the alternating landings, 3 rows a step, one stilt at a
  time. It wades through the two sumps by their 2-row steps (`WORLD.md` section 3).

**Senses.** Sight from the soffit pits, looking down: cone +-40 degrees from vertical, `d0` 90 px,
tile line of sight. It sees silhouettes: add a backlight term `contrast(target, light behind it)`,
strong over lit water and pale far halls, so a dark animal crossing a bright opening is seen even at
zero glow. Glow and moving terms on. Hearing (its ear, 0.1): splashes within 100 px: it stops
mid-step, holds, and turns its whole frame toward the sound by its next step, never the leaf alone.
It never looks up or sideways past 40 degrees. Its fear of the Shutter is a **distance test** (a
Shutter in water over 45 px within 80 px of the beam), not a sense.

**Needs.** Hunger (empties in 1,440 s, about 5.3 tides; hungry over 0.3, `LINTEL.HUNGRY`), fear (the
Shutter, deep water), rest (sleeps standing, at high slack, at the roost in r30), tide. **Its
economy** (R13): it is a patient, heavy animal: one catch sets its hunger to 0 and feeds it for two
tides (hunger takes 432 s to pass 0.3 again, so it skips the next low slack and hunts at the one
after), and it starves only after six tides without one (1,440 s to empty, then
180 s at full hunger). It hunts from its return on the ebb until the knock. A Lintel that dies in
20 tides with prey in its lair pool is a fault to find, not a number to restock.

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Frame | 0.45 | default: stands in 15-45 px of water in an arch or over a channel, leaf furled, pits C1 |
| Stalk | awareness 0.7-1.0 x hunger | repositions so the target passes between its feet |
| Strike | target under the span, awareness >= 1, hungry | the strike above; never within 8 s of its last strike (R13), 1.5 s of recovery after a lift |
| Eat | after a catch | 2 s pinned under the leaf, the catch's light going out; then the leaf lifts |
| Wade on | no prey seen for 40 s (8 s when hungry) | to the next shallow pool on its route, after the rafts when hungry, else back to its lair |
| Roost | from the priming knock until the ebb (R6, R13) | leaves its lair and walks its route to the r30 roost (`nav.roosts`), r11, r21, r31's stair, r30; where the roost cannot be reached, round 1's retreat to the highest ground of its room |
| Come down | the turn to ebb (R6, R16) | starts down when the ebb starts and walks all the way back to its lair mark (`store.home`), holding 6 ticks between steps instead of 18 (`HOLD_HOME`, 15 px/s), so it is home by the start of low slack |
| Retreat | depth at its feet > 45 px, or the Shutter within 80 px in water over 45 px deep | walks to shallower ground, upward; overrides everything but Eat |
| Sleep | high slack, rest > 0.7 | at the roost, standing; pits dark |

**Tide** (R13: the Lintel has a tide). Its ground is dry floor and stairs, iron gratings, and water
up to 45 px deep (R5c); it never swims. It wades in water 6 to 45 px deep and prefers 15 to 45,
where it frames and hunts (R5a): its leaf cannot reach a dry floor, so on dry ground the player can
pass under it. **Lairs:** one Lintel per lair, and the lairs are in the tidal row only, each in a
pool the room's Floats use at low slack: r11 (57,32), under the east arch, where it stands as one
more doorway against the far hall (ref-1); r21 (22,32); r31 (12,31). **Three lairs, three Lintels**
(R16): the director stocks one per lair whose room holds prey; a hunter of the opening stock that
finds no lair with prey waits, and each low slack a lair whose room holds a raft takes one, so the
third lair fills once r21 holds a raft at low slack (`eco/director.ts`). A Lintel hunts its own lair;
another Lintel's lair room is that one's hunting ground. None in r01 (no wader enters
it) or the drowned row (no route to the roost): bottom-row rooms are hunted only by what lives in
them. Low tide: its lair's pool and the pools a wader can reach from it (r11's basins are joined for
it). At the priming knock it leaves its pool and walks its route to the roost in r30 (r11, r21,
r31's stair, r30), stands there through the flood, asleep at high slack, and from the turn to ebb
walks back to its lair, where it is by the start of low slack (R16, section 0.2). With R15's misses
a watched Lintel strikes about once a low slack (measured in round 3: 0.75 strikes and 0.39 catches
a tide with r11 in view). The knock therefore drives a visible procession up
the stair; one that lingers in water over 45 px deep is the Shutter's. **A room never shows two
Lintels standing** (R13; the look's rule of one colossal thing per room): one body per room is real
and drawn; the unwatched world may hold any number in a room, so all three can stand at the roost
at high slack while one is drawn. R16 ("two Lintels may be in view while one is passing") lets a
Lintel on its route walk through a watched room past the one that lives there and not wait at the
link. The engine does not do that yet: a record bound for the room on screen still waits at the
link while another Lintel is shown there (`species/lintel.ts`, `eco.shows`), and with r31 held in
view a Lintel can starve there over several tides.

**Glow.** 5 C2 pits with C1 under each (10 px). Standing: C1 only. Awareness over 0.7: C2. Wind-up:
brighten and flash twice. Asleep: dark. No light cast.

**Death and eaters.** The Shutter, when the Lintel stands in water over 45 px deep: it takes a leg and
pulls the whole frame under. In 45 px or less the Shutter leaves it alone, so a Lintel may pick its
way past a Shutter coiled in its sump. Starved (180 s at full hunger, after six tides without a catch): it folds into the water; the beam lies across
the pool for one tide (a bridge the player can use) and leaks a large light-fall (24 px).

**Off-screen.** A record on the nodes of its ground (dry floor, stairs, gratings, water up to 45 px),
travelling node to node by `nav.nextHop` at 12 px/s; each tide step re-plans its route, and bodies
and records use the same goal (roost from the knock to the ebb, else its lair). The hunt and the
unwatched catch share one rate (R13): at a pool node with Floats within 60 px, while hungry, one
catch per 88 s of hungry time (`LINTEL.CATCH_S`; round 3, with the tell answered and R15's misses,
the rate measured on watched Lintels in r11: 11 catches in 968 s; round 2's 10 s was the rate before
prey darted). A record never steps into the room on screen while a Lintel is shown there: it waits
at the link (R16 asks otherwise; see Tide above).

**Three alive details.**
1. When the beam settles onto a planted leg, the whole leaf jolts 1 px with it, and a tooth touching
   the line writes a T2 ring.
2. As a raft passes under, one pit brightens per Float in view, then dims: it is counting.
3. Between steps the beam settles 1 px onto the planted leg; on a splash it freezes mid-step, holds
   half a second, then plants its next foot toward the sound.

---

### 2.5 Shutter (deep-water ambush predator that rides the tide)

**Silhouette and size.** A ribbon of overlapping plates, 15 px thick and 150 to 200 px long (adult 198),
28 plates at 7 px pitch; blunt head with one vertical slot (C1), three barbels 9 to 13 px; two tail
threads 16 and 22 px. Carmine leaks from the plate gaps on the outside of each bend; straight and still,
it is dark. `eblib.shutter()`.

**Rig.**
- Sim body: 3 chunks (head r 7 mass 8, mid r 7 mass 10, tail r 4 mass 4); the head is driven.
- Spine: a follow-the-leader chain of 29 points at 7 px, turn clamp 28 degrees per joint; the radius
  profile is `shutter()`'s (head ramps in over the first 5%, the back half tapers 72%). Each plate is
  a straight slat between two joints, 15 px deep (the body's thickness) and 7 px long: the body
  bends only at the plate gaps, never along a plate (R11).
- Barbels and tail threads: verlet ropes of 3 points.
- Slits: per plate, opened by local curvature (`eblib.shutter` maps |curvature| to slit length).

**Movement controller.** It telescopes, squeeze then glide every 1.2 s: in the squeeze (0.35 s) the
plates slide together (pitch 7 px to 5.5 px, the body a fifth shorter) and the joints behind the head
fold, the slits flashing on each bend; in the glide (0.85 s) the plates slide back out to 7 px and the
body runs straight and dark. It steers by the head choosing a path that the plates then follow joint
by joint, never by a travelling wave down the body: the silhouette is a chain of straight plates,
never a smooth eel (R11). Cruising 40 px/s,
hunting 70 px/s; strike lunge 140 px/s for 0.35 s, the head and first 6 plates straightening, then a
forced 1.2 s glide. Minimum turn radius 20 px. Needs water at least 20 px deep and openings at least
20 px (4 tiles) wide: the 3-tile penstock shaft and 2-tile throats stop it, the 4-tile Heart flap does
not (`WORLD.md` 1.2, 1.4, 1.5). Its head can level 6 px
under the line; only the barbels break it, lifting the line into T2 dashes over the head.

**Senses.** Blind. Pressure: any body moving over 12 px/s in water within 48 px of the head or 24 px of
any plate is detected at once (awareness 1); the player's swim burst doubles the radius. Line sense: with
its head 10 px or less under the line, its barbels feel ripple events within 60 px. Hearing: splashes
within 120 px. Light: none at all. Still water hides everything.

**Needs.** Hunger (empties in 600 s), rest (coiled in its sump at low tide), tide.

**Sumps** (R5a). At low tide the bottom row is a 15 px sheet over bare beds, too shallow for it. A
sump is a pit at least 6 tiles deep and 12 tiles wide that keeps 30 px of water or more at the
lowest ebb. The Shutter's low-tide homes are sumps only, one Shutter each: the Heart's pit in r22
and the volute sump in r12 (`WORLD.md` section 3).

**Behaviours.**

| Behaviour | Score | Switches on / off |
| --- | --- | --- |
| Lie still | 0.5 | default ambush: straight along a bed or level under the line, dark |
| Patrol | hunger > 0.4 | glides a circuit of water nodes |
| Investigate | pressure, ripple or splash | turns and glides to the ghost |
| Strike | target within 24 px of the head | the lunge; then the forced glide |
| Swallow | after a catch | a bulge travels down the plates over 2 s, opening slits in a moving pulse |
| Sump | low tide | coils in its sump (r22's pit or r12's volute sump), slits dark, barbels on the line |
| Rise | from the first beat (R6), while depth is legal above | uncoils and follows the water up into the middle row, about one room per minute |
| Yield | Caisson within 30 px | detours round it |

**Tide.** Low: confined to its sump (30 px or more at the lowest ebb, R5a). On the first beat it
uncoils (section 0.2). High: rides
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
- Air pocket: the bell holds air in the story (bubbles when it exhales), but in the first version it
  is not a second water surface: the inside of the bell is drawn dark, with no line of its own (R7).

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
| Exhale | the falling line passes its crown | bubbles from two crown vents, T2 rings on the line |
| Hold air | rising line covers the rim | walks on submerged, its bell dark inside |
| Stand | priming knock, until the first beat (R6) | stops grazing and stands, skirt still |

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
3. Dim rivet-buttons, drawn as part of its body, show on its plates as it walks from bed to bed: the
   glow wears the building, and the Caisson is part of the building. Studs on the wall behind it clamp
   as it passes (they live on the back plane, R2, so none rides it).

**The player and the Caisson** (R7, R11). It is a shelter by standing near or under it, never a mount.
A player standing or swimming under the skirt, inside the line of its lip, cannot be felt by the
Shutter (the bell blocks pressure) and cannot be reached by a strike. The player is never carried: the
Caisson goes where it goes at 4 px/s, and the player keeps under it only by moving along with it.

---

## 3. The player

### 3.1 Silhouette and anatomy

A low, soft, long-tailed amphibian, 20 x 6 px standing (`eblib.PLAYER_STAND`), 20 x 5 lying, 14 x 6
curled at rest. Belly near the ground, blunt head as deep as the body, gill plumes swept back from the
head, a tail that tapers from the body's depth and lies low, legs as 1 px stubs, one eye pixel (B4), and
the throat sac under the chin: the luminous organ, never on the head or the back (R11). Body B1 (warm
ink, never black), a B3 rim on back, gills and tail tip wherever the backdrop is dark. No ears, no
raised thin tail: never a cat, dog or rat, and with the sac under the chin and the head blunt, never a
lizard with a coloured head.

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
- As built (round 2, `player/rig.ts`, R12 "the player's spine rig"): the locked bit patterns of the
  model sheet are the texture, bent along the spine, so a straight spine draws them pixel for pixel.
  A take-off stretch starts on the tick of the press and a landing squash follows touchdown, both
  keeping the drawn area (`kit/motion.ts`); the feet are planted in world space and step on 2 px
  arcs; a turn foreshortens head first, tail last. Every pose, tick count and principle is
  `MOTION.md` 3.1. The rig never writes anything the sim reads: the physics trace is the same with
  the rig on and off (R14, "the player's hands come first").

**Collision bodies** (`PLAYER_BODY` in `contracts.ts`, R13). Standing, running, jumping and
swimming level the box is 14 x 6 px; low (sneak, crawl, rest, curl) 14 x 5; climbing a wall, a rung
or a chain 5 x 14. **Upright in a narrow shaft:** swimming with Up or Down held in a vertical
passage two tiles (10 px, `SHAFT_W`) wide or less, the body turns upright, 6 px wide and up to
14 px tall (`UPRIGHT_W`, `UPRIGHT_H`), and turns back as soon as no row it spans is that narrow; a
leap leaves such a shaft upright. So S1's 10 px throat passes the player and keeps large bodies
out, and a one-tile (5 px) water passage does not pass it. The rig draws the upright body as pose
`climb`. Falling and jumping use the 14 px box, so a dry two-tile hole is shut to a falling body.
The room validator's walk test takes the same constants (`WORLD.md` 4.5.8).

**Alive at rest** (R12, R14). Four details, seeded, none starting on the same tick as another, and
dropped under reduced motion: (1) the gill plumes flick 1 px every 2 to 4 s; (2) the sac swells and
settles 1 px on a 3 s breath; (3) after 5 s idle the tail tip curls up and the snout turns toward
the last sound or the nearest change of light; (4) the one eye pixel blinks, shut for 3 to 4 ticks
every 4 to 7 s. The player keeps its one eye pixel and gains no other face (R14).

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
  Stud +0.18, Float +0.30.
- Hunger shows on the body, never in a meter: the sac's resting size between inputs is `R`.
- **The player is always findable** (R16). Its rim is decided by what is behind it, not by its own
  lamp (`player/rig.ts` `decideRim`), and under water its halo of lit water is never smaller than
  12 px (`gfx/pipeline.ts` `HALO_MIN`), so even at an ember the body lies on lit water. No capture
  stages the player inside another animal.
- While resting in a den (3.3) the drain is a quarter of the above. There is no food threshold for
  resting (R4).

### 3.3 Move set and tuning

| Move | Numbers |
| --- | --- |
| Run | 56 px/s; accel to full in 0.12 s, stop in 0.08 s |
| Sneak | 20 px/s, body 1 px lower (20 x 5), silent (loudness 0); pad under half deflection or Shift |
| Jump | apex 14 px (2.8 tiles), gravity 520 px/s^2, take-off 121 px/s; release early: vertical speed x 0.5 (min 6 px); air speed 50 px/s, air control 0.6; coyote 6 ticks, buffer 6 ticks |
| Fall | terminal 200 px/s; over 60 px: stunned 1 s and loud (0.4); over 120 px: stunned 2.5 s. Soft body: falls never kill |
| Climb | dry masonry above the crust line only (brick, ashlar, rough stone; R5b): never iron, copper, limescale or any masonry below the crust, where the stain is slick. Upper-works rooms have no crust, so all their masonry is climbable; in the bottom row nothing is. Up 18 px/s, down 24 px/s, sideways 14 px/s; grip 3 s, then slides 6 px/s; wall jump 10 px up, 16 px out. Rungs and chains work everywhere |
| Crawl | 1-tile (5 px) slots and the dens' 10 px bores, lying pose, 12 px/s. No hunter fits |
| Swim | surface 26 px/s, under water 32 px/s; burst (jump in water) 60 px/s for 0.25 s, cooldown 0.6 s, a pressure pulse the Shutter feels at double range; idle buoyancy rises 4 px/s; leap out of the surface: the feet clear the line by 10 px (`PLAYER_MOVE.LEAP`) and the leap mounts a rim whose top is level with the feet (within 2 px, the line's ripple). In a shaft two tiles wide or less the body turns upright (3.1). A current carries the swimmer: `water.flow` plus any non-solid mover it is in (the ebb spill down r31's stairwell, which makes it one-way). Gills: no breath limit |
| Eat | hold Eat with food within 3 px of the snout: 0.5 s for growth (one bite, a 2 px grazed nick); pry a Stud 1.2 s (it clamps; loudness 0.3); catch a Float from below within a 0.3 s window after touching its keel |
| Brighten | hold Brighten: g rises 1.2 per s (to the cap) |
| Dim | hold Dim: g falls 2.0 per s; double-tap: snap to ember in 0.15 s |
| Flash | press Brighten twice within 0.3 s: g to 1 for 0.3 s, costs 0.15 R; it dazzles a Turnkey that has just closed on the player (0.4 s window): it lets go and is stunned 1 s. Not a weapon: it hurts nothing and works on nothing else |
| Hide | stay still in darkness (`light_at` under 0.1) at ember: zero to the Turnkey; out of every lit backdrop: zero to the Lintel; still in water: zero to the Shutter; in a 1-tile slot or a den: unreachable; under the Caisson's skirt: unfelt by the Shutter |
| Rest (R4) | in a den region (the chamber behind a bore, `WORLD.md` 4.3 rule 4), hold Down for 1 s: it lies down (pose `rest`, 20 x 5, as in ref-4) and curls up (pose `curl`, 14 x 6). While curled the reserve drains at a quarter of the normal rate and time runs six times faster: the line moves in the bore's view and on the gauge boards. Any input uncurls. Curling makes that den the wake den (`WORLD.md` 1.7). Rest is how the player waits out a tide in safety |

Glow stays where it was set when no glow key is held.

### 3.4 Controls

**Keyboard.**

| Action | Keys |
| --- | --- |
| Move, climb, swim | Arrow keys or WASD |
| Sneak | hold Shift while moving |
| Jump, swim burst | Space or Z |
| Eat | X or J |
| Brighten (hold), flash (double press) | C or K |
| Dim (hold), ember (double press) | V or L |
| Rest (in a den) | hold Down (arrow, S) for 1 s |
| Pause | Escape or P |

**Phone touch pad** (DOM controls outside the canvas, K and S colours only, built to `DESIGN.md`:
targets 40 px or more, `--tap-lg` on coarse pointers, 8 px gaps, safe-area insets,
`touch-action: none` on the pad only, visible text labels). Layout (R8):
- **Landscape** is the orientation the game is tuned for. The move pad sits left of the picture and
  the buttons right of it, both outside it; in landscape the controls never cover the frame. R8 is
  an outcome (R13): the picture is as big as the phone allows. Under 700 px wide the gutters and pad
  go compact (88 px gutters, one column of controls, every target still 40 px or more), and compact
  gutters are also used wherever they give a bigger whole-scale picture; a 667 x 375 phone at 2x
  shows 480 x 270 or more, a 568 x 320 one at 2x 320 x 180 or more. Whole device pixels per game
  pixel stays the rule.
- **Portrait:** the picture full width at the top, the pad and buttons below it, and one dismissible
  line, "Turn your phone sideways for a bigger picture.", shown only when turning would give a
  bigger picture (R13).
- Left thumb: an analog move pad, 120 px across. Under half deflection is sneak; the pad shows its
  deflection ring so the player can feel the threshold. Holding it down for 1 s in a den rests.
- Right thumb: labelled buttons in an arc, 56 px: **Jump** (largest, lowest), **Eat**, and a glow
  rocker of two stacked 48 px buttons labelled **Brighten** and **Dim** (double tap for flash and
  ember). Labels are verbs (R8).
- Every button has pressed, focus and held states (DESIGN.md section 5). The glow read-out is a
  gauge, not a filled button (R13): a level strip along the rocker's inner edge, at 3:1 contrast or
  better, with neither button face filled; it is the only glow read outside the sac.
- Pause sits top right, 40 px (48 px on coarse pointers), labelled; on fine pointers it goes under
  the picture when the gutters are too narrow for it. Buttons in the pause menu that start work
  (Restart) show the busy state (`setBusy`). On desktop the key list sits in the gutter only when it
  fits beside the largest whole scale; otherwise it is in the pause menu's Controls (R13). Escape
  closes the innermost thing first: inside the open Controls it collapses them, the next Escape
  resumes the game.

### 3.5 How the player eats, hides and dies

- **Eats.** Growth by the bite (bead tips at the line, rivet-buttons, light-falls); grazers as meals:
  a Stud pried off a wall, a Float taken from below the line. The usual hunt: dim, creep close, then
  brighten slowly to lure a raft or a Stud toward you, then take one. The lure works on hunters too.
- **Hides.** By species: from the Turnkey, go dark and still (it sees only light); from the Lintel,
  never swim or wade under its span across lit water (it sees silhouettes against light), go round it
  on dry ground, where its leaf cannot reach; from the Shutter, stop swimming (it feels movement).
  Absolute safety: 1-tile slots and dens; under the Caisson's skirt the Shutter cannot feel you.
- **Dies.** Pinned under the Lintel's leaf (2 s, the sac fading); closed in a Turnkey's wheel
  (escapable only by a flash in the first 0.4 s); swallowed by the Shutter (the sac's light is seen once,
  travelling down the plates). Starvation: at `R = 0` glow is capped at an ember, run x 0.75, no
  climbing; after 180 s at zero it lies down and the ember goes out. Death leaves a light-fall where
  the player was: the world eats you too.
- **After a death** (R4; the run is `WORLD.md` 1.7). The picture holds for 2 s on the light-fall,
  then cuts to the wake den at the next low slack: the clock jumps forward, the world is simulated
  coarsely across the gap, and the player wakes curled with reserve 0.35. Nothing else is lost or
  counted: what death costs is time.

## 4. Populations and stability

### 4.1 Per room type (real room caps: 40 drawn creatures, 12 small lamps, 8,000 dynamic px)

| Room type | Floats | Studs | Turnkey | Lintel | Shutter | Caisson |
| --- | --- | --- | --- | --- | --- | --- |
| Top row, dry upper works | 0-3 (header tanks) | 6-10 | 0-1 (0-2 at high tide) | 0 (at high tide up to 3 counted at the r30 roost, 1 drawn) | 0 | 0 |
| Middle row, tidal galleries | 3-8 low / 4-10 high, never more than the room's pools hold (`floor(width / 30)` each) | 6-12 | 0-1 low / 1 high | 1 low (r11, r21, r31: one per lair; none in r01) / 0 high | 0 low / 0-1 high | 0 |
| Bottom row, drowned cisterns | 2-6 (pools) low / 0-3 high, within the pools' capacity | 8-14 | 0-1 low / 0 high | 0 (no lair in the drowned row, R13) | 1 in r12 and r22 (its sump) | 0-1 |
| Den (inside a room) | 0 | 0-2 asleep (through the bore, R5d) | 0 | 0 | 0 | 0 |

Map totals at the start of a run: 40 Floats, 100 Studs, 3 Turnkeys, 3 Lintels, 2 Shutters, 1 Caisson.
Never more than 2 hunters (Turnkey, Lintel, Shutter) real in one room; a third waits at the exit node.
No room holds two Lintels standing (R13). R16 lets a Lintel on its route pass through a watched
room; the engine does not yet, and the second waits at the link (2.4). Floats over a room's pool
capacity ride the tide on through water links (R13), off screen as well: capacity is the world's,
watched or not (R16). The Float opening stock is 40 (`eco/director.ts` `CLAMP`); round 3's ecology
builder measured the settled level at about 48 to 50 and suggests stocking nearer it, so births
match deaths over the first 60 tides (an open point for the lead, 7).

### 4.2 Rules that keep it stable

Restock and clamp by rule (`rain-world.md` 8.6 item 26); do not hope a food web balances.

1. **Food.** Every feeding site regrows logistically with a floor (1.3). Grazers that find their site
   under 0.2 move to the next known site; hunters starving in a room leave it.
2. **Breeding.** Studs bud (reserve over 0.9, site over 0.6, room under its cap). Floats spawn
   seedlings at high slack (raft of 4 or more, reserve over 0.8); a seedling drifts for one tide and
   is full grown by the end of the next (two tides in all, as in 2.1).
   Hunters and the Caisson never breed in play: each has a home lair, and a dead hunter is replaced
   from its lair after 2 tides, never in view; the director stocks and releases a Lintel only at a
   lair no living Lintel has as home, spreads over the lairs before it weighs prey, and mixes the
   count into the seed, so no two are twins. **Floats** (R13): spawning needs a raft (three or more
   within 120 px on one line) with food; births make up for deaths over 20 tides, and the director
   never restocks Floats into a room that cannot feed them or past its pools' capacity: its
   releases are for a room emptied by a hunter, never the species' main supply.
3. **Starvation.** Grazers: 60 s (Float), 120 s (Stud) at zero reserve. Turnkey 90 s, Lintel 180 s at full
   hunger (which it reaches 1,440 s after its last catch: six tides without one, R13). Every
   starved body is a light-fall: starvation turns into new food.
4. **Clamps.** Floats 20 to 60, Studs 60 to 140, Turnkeys 2 to 4, Lintels 2 to 4, Shutters 2, Caisson 1
   (map totals; `eco/director.ts` scales them to the rooms that have grids; the Lintel has three
   lairs, so at most three). Under the minimum, the species' lair releases one at the next slack
   water; over the maximum, nothing breeds and the oldest grazers stop eating. "Inside its clamps"
   is judged at each slack, after that slack's restock (R13). **A limit on topping up** (R13): over
   20 tides the director may release at most 8 animals of any one species; a species it must refill
   more often is not stable, whatever its counts say. The soak prints releases, births and deaths
   per species.
5. **Migration with the tide.** Each species has a legal water band. When the tide level crosses a
   step (quantised to 6 levels per cycle for off-screen rooms), each animal re-plans to the nearest
   legal node:

| Species | Legal | Moves |
| --- | --- | --- |
| Float | on the line, at most `floor(pool width / 30)` to a pool | carried (`nav.carry`: over capacity or dry, to the nearest open line with room, through wet links); stranded in closed pools at low tide |
| Stud | back-plane tiles of brick or iron (R2); clamped under water | climbs to a perch two tiles or more above the crust at the knock (R16); follows the falling line down |
| Turnkey | dry, water under 4 px | up at the knock, down within 20 s of the ebb |
| Lintel | dry floor, stairs and gratings, or water up to 45 px at its feet (wades 6-45, frames and hunts in 15-45; never swims) | from its lair to the r30 roost at the knock by r11, r21 and r31's stair; from the turn to ebb back to its lair, there by the start of low slack (R13, R16) |
| Shutter | water at least 20 px deep; at low tide only its sump (R5a) | up into the middle row from the first beat, back to its sump at ebb |
| Caisson | bottom row, any depth | settles at low tide, walks at high |

6. **Pressure valve.** If the player has eaten more than 30% of a room's grazers in one tide, that
   room's hunters get +0.2 to Investigate: an over-farmed room becomes dangerous, not empty.
7. **Grazing must not out-eat regrowth** (R6). `soak.mjs --tides 20` has to show every room's biomass
   staying above 30% of its maximum, with every species inside its clamps. If it does not, the bite
   values of 4.3 are lowered, never the regrowth rate raised.

### 4.3 What food is worth (R6)

Each species has a number for what one bite or one catch restores. Hunger runs 0 (fed) to 1
(empty); a bite lowers it. The grazers' numbers are set by assignment 13 (`ENGINE.md` section 7)
from the soak run and written here; the first values below are where the soak starts. The hunters'
numbers are set in round 2 (the Lintel's; the Turnkey's and the Shutter's when they come), the
Caisson's when it comes (R13).

| Eater | Food | Restores (first value) | Set by |
| --- | --- | --- | --- |
| Stud | grazing a site | hunger -0.0135 per second of grazing, times the site's `b` (`STUD.RESTORE`; first value 0.010; 0.015 in round 2; round 3 lowers it so about a third of a room's Studs graze at low slack, R16, set by the soak, three seeds, 60 tides). Its draw on the site is `grazeRate` (1.3): 0.002 up to 0.007 b/s between `b` 0.4 and 0.85 in the tidal and drowned rows, 0.0018 in the upper works. Budding needs 1.2 of grazing biomass per Stud in the room | assignment 13; round 3 (E3) |
| Float | one bead nibbled (one per 3 s while grazing) | hunger -0.04 | assignment 13 |
| Float, Stud | a light-fall | as grazing, at the light-fall's `b` | assignment 13 |
| Caisson | grazing a bed | hunger -0.02 per second, times `b` | when it comes (R13) |
| Lintel | a Float, the player, a Turnkey | a catch sets hunger to 0 (`CATCH` in `species/lintel.ts`); with hunger emptying in 1,440 s one catch feeds it two tides (R13) | round 2 |
| Turnkey | a Stud, a stranded Float, the player | when it comes (R13) | when it comes |
| Shutter | a Float, the player, a Lintel, a drowned Turnkey | when it comes (R13) | when it comes |
| Player | everything | the reserve values of 3.2 | (set) |

With the first values a Stud eats about 30% of its time and a Float about 25%, so 100 Studs and 40
Floats draw about 0.1 of biomass per second from the map, against about 0.17 per second of regrowth
from some 140 sites at `b` = 0.5: inside the margin, before the hunters take their share.

## 5. Ten moments that prove the world is alive

Each happens without the player causing it, in rooms built to make it likely, never scripted.

1. **The curtain eaten short.** At low tide a raft of Floats sits under a bead curtain; as the line
   falls, the curtain's eaten ends hang higher over each Float.
2. **The doorway drops.** A raft drifts between a Lintel's feet; its pits brighten one by one and
   flash twice, rings spread from its stilts and its hem's shadow darkens the line; the beam sinks
   and the comb slides down its guides as one plate; one gut light goes out and the rest scatter in
   darts, keeping their spacing.
3. **The procession.** At the priming knock, before any water moves, a Lintel walks out of its pool
   one stilt at a time, through the rod shaft and up the spillway stair to the roost, and in the
   next room another is already on its way (one Lintel to a room, R13); minutes later carmine slits
   come up the flooded galleries under the water.
4. **The wave of slots.** On a dim wall, Studs blink shut in sequence along a line: something is
   passing in front of the light. Then a five-spoke "hand-wheel" a few tiles away turns.
5. **The prying.** A Turnkey prowls one spoke at a time to an open Stud, holds, and the Stud's green
   light disappears into the hub; the pits flush C1 for two seconds.
6. **Too long in the shallows.** A Lintel lingering over a stalk at flood is taken by a leg: the frame
   tilts, slides into the water, the line breaks into T2 dashes over a pulse of slits.
7. **The light-fall.** A starved Float rolls on its side; its body leaks light; Studs converge on it
   from across the wall; next outing, a small new colony grows there.
8. **The lit ship.** At high tide, scattered portholes cross a black drowned cistern at 4 px/s; a
   Shutter's slits turn aside around it; the Studs on the wall behind it clamp shut as it passes.
9. **Slack water.** At the top of the tide the rafts doze, guts dimmed, still at their spacing; then
   each raft releases one or two seedlings that drift off on the turning water.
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
| P3, dry cistern at low tide (x 214-318, y 2-90) | roof well into a pale far arch; seam-glow beds | Caisson settled in a 2 px sheet, legs knuckled out, skirt draped, a Stud riding its crown (painted before R2: in the game Studs stay on the back plane and never ride it); the bed grazed bare behind it |
| P4, flooded cistern at high tide (x 108-318, y 92-178) | far halls' baked tank light under a dark lid | Caisson walking the drowned floor; the player swimming at an ember over it; Shutter straight and still under the line (dark, the line lifted over its head), Shutter squeezing (slits lit on the outside of each bend; in motion it bends only at its plate gaps, R11) |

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
  and their painters moved from `ref5_creatures.py` into `eblib.py` section 12. Resolved: RULINGS R7
  (added to the art bible's section 8; painters move in round 2).
- The art bible's Lintel strike ("the leaf swings, then drops") gains the beam drop of section 2.4;
  without it the leaf cannot reach the line from the height ref-1 locks. Resolved: RULINGS R11 (the
  art bible's section 9 now says the beam sinks and the leaf drops as one plate).
- Light-fall pixels are E1/E2 on a dead body: the art bible allows E only in flora and grazer guts.
  Proposal: a light-fall counts as flora while it lasts.
- The Caisson's air pocket has its own short water line (W5, T1 under the player's light): it is a
  second line in the frame. Proposal: allowed because it is a real water surface, and it never moves.
  Resolved: RULINGS R7 (not a second water surface in the first version; the bell is drawn dark
  inside).
- What sleeping in a den does to the tide and the run (save, skip, carry-over) belongs to `WORLD.md`.
  It is not written there yet (`WORLD.md` 7.1 item 1). Resolved: RULINGS R4 (rest is in 3.3, the run
  in `WORLD.md` 1.7).
- **Round 3, open.** (a) The Float opening stock: 40 (`CLAMP`) against a settled level of about 48
  to 50 in round 3's soak; the ecology builder suggests stocking nearer it (4.1). (b) R16 lets a
  passing Lintel walk through a watched room; the engine still holds it at the link, where a
  Lintel waiting on a held room (r31) starves over several tides (2.4). It needs a way through, or
  a way to hunt where it waits. (c) R16 keeps capacity at pool width / 30 and asks rafts with 60 px
  between them; the lead's "a full pool still rafts" (gaps shrink first) is how the two meet.

### 7.1 Found by the completeness check (round 0), still open

1. **What food is worth to an animal.** Hunger empties on a clock for every species and grazing
   draws biomass, but nothing says how much hunger a bite or a catch restores, for any animal but
   the player. If a Stud grazed all the time at 0.002/s, 100 Studs would take 0.2 of a site per
   second from the map. A site regrows 0.0012 per second at its best (b = 0.5), so about 150 sites
   (the four gridded rooms average 12) would only just keep up, and the Floats eat on top of that.
   The ecosystem builder needs these numbers, or the soak test sets them. Resolved: RULINGS R6
   (section 4.3: first values, set by assignment 13 from the soak, which must keep every room's
   biomass above 30%).
2. **The knock.** `WORLD.md` 2.4 and 6 have Studs shut and Lintels turn at the priming knock, ten
   seconds before the water. No species here listens for the knock or the beat (`WORLD.md` 7.1
   item 7). Resolved: RULINGS R6 (section 0.2).
3. **Where a Lintel may walk.** Its legal band is water 6 to 45 px deep, but it climbs the dry
   landings of the spillway and roosts on r30's floor. Say that the band is where it rests and
   hunts, and that it may cross dry ground between waters, or change the rooms. The bottom row is
   15 px deep at most at low tide, under its hunting band of 20 to 45 (`WORLD.md` 7.1 item 5).
   Resolved: RULINGS R5 (dry floor and stairs are its ground; it prefers 15 to 45 px).
4. **The leaf must stay a gate.** Six swaying verlet ropes that swing toward a splash and lift
   prey to the soffit will read, once they move, as tentacles under a long-legged body: the nearest
   thing on `research/rain-world.md` section 10's list (the tentacled mass on long legs). Keep the
   tines rigid on one hinge, so the whole leaf swings as one plate and drops, and never reaches.
   Resolved: RULINGS R11 (one rigid plate that drops and lifts; section 2.4).
5. **Studs and the bore.** Studs shelter in dens, but the bore is open to the player only
   (`WORLD.md` 4.2, `ENGINE.md` `TILE_ID.BORE`). One of the two has to give. Resolved: RULINGS R5
   (a bore passes bodies up to 10 px: the player and Studs; `WORLD.md` 4.2 says so, and the
   contract change is listed in `ENGINE.md` 9.1 item 6 for the lead to file in `STATUS.md`).
6. **Tells at 1x.** Five swept spokes against four straight ones on a 16 px wheel, and slats
   against a smooth tube on the Shutter (in ref-2 at 1x it reads as an eel first), are both close
   to the limit of the pixel grid. Check them on a phone before the hunters are built; the
   Turnkey's re-grip (detail 1) may have to carry its tell. (Still open. R11 makes the Shutter bend
   only at its plate gaps, and R8 asks the owner to try a phone at the end of round 1; the 1x tells
   are judged then.)
7. **The player is not a lizard.** A low four-legged long-tailed animal with one bright spot at the
   head end is two steps from the brief's "lizards with coloured heads". Keep the sac under the
   chin and on the ground line, the head blunt, the gill plumes visible, and the body soft.
   Resolved: RULINGS R11 (section 3.1).
8. **The Caisson's role** (a neutral giant the player shelters under to cross danger) is close to
   Rain World's neutral giant that the player rides. The silhouette is ours; decide whether the
   role is far enough, with the two new species, when the lead rules on the first point of this
   section. Resolved: RULINGS R7 and R11 (accepted; a shelter by standing near or under it, never
   ridden).
