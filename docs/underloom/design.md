# Underloom: design bible

A third-person 3D platformer and immersive sim. You are small, the building is enormous, and the animals have their own business.
Research: [research-systems.md](research-systems.md) (mechanics, numbers) and [research-art.md](research-art.md) (style rules, palettes, do-not-copy list).

**Where the ideas come from.** Rain World: prey and predators that don't care about you, thrown spears that
become poles. Metroid Prime: lock-on, a lens that reads the world, gates you learn to open, named rooms. Silksong: a quick hero who heals and attacks
from one pool of thread, bounces off what they strike, and takes odd jobs from a board. Style: Ringwyrm's low-poly forms, painted grime and one-colour
fog. The lilt: Straftat's slabs that are ten times too big, Silksong's lace and arcs, Qud's exact and strange sentences, Risk of Rain 2's items you wear.

## 1. The place

A city-machine hangs inside a loom too large to see whole. Its lower storeys have drowned. Threads are road, power and scripture. At night,
while everybody sleeps, the reed comes down and beats the weave flat. (It used to do so by day too, with bells before it and a run for cover, and the hero
went hungry. The owner had both taken out: [owner.md](owner.md) 14.)

- **Selvage** (hub, `selvage`): the finished edge of the cloth, the one place that doesn't fray. A market town built on a stopped shuttle the size of
  a street, moored against one enormous still heddle. Sepia, stoves, laundry, low bells.
- **The testing floor** (`sampler`; not part of the game, and nothing in it leads there): a row of calibration slabs under violet haze, each of which
  tests one stitch, and the bare arena for bosses. For whoever works on the game: `#/underloom?area=sampler`.
- **The Shaft**: the wild. Not built yet; glimpsed through a gate in Selvage as green fog.

## 2. The hero: Ravel

*Ravel* means both to tangle and to untangle. 1.4 m to the top of the hat. A slight, pale figure in a bell-diver's oilcloth smock, wearing a **cracked
verdigris bell** as a hood-hat, tipped back, its clapper hanging at the nape. Ink-dark ragged hair to the jaw. Pale face, blank pale eyes, tired
smudges. A long **mustard scarf in two tails** (the one bright thing; always reads against the floor), dark smock with pockets where notions are
pinned, bandaged forearms, striped stockings, heavy boots. Carries **the Crook**: a brass crochet hook as long as they are, with a spool of thread at
the heel. Must not resemble Hornet: no horns, no mask, no red cloak, no needle.

**Verbs**

| Verb | Key / pad | What it does |
| --- | --- | --- |
| Jump | Space / A | Coyote time, buffer, short hops. Off walls, poles, ledges. Hold while falling to **glide** under the bell hat. |
| Dash | Shift / B | Tap to dash (one in the air, refreshed by ground, wall, pole, pogo). Hold to sprint. With crouch: slide. Slide-jump goes far. |
| Strike | Click / X | Three-hit combo with the Crook. In the air, looking down or holding crouch: **plunge**, which bounces off creatures, bells, drums and pins. Hitting things earns thread. |
| Pin | Hold right-click / LT, release or strike | Throw one of three long **pins**. In soft surfaces (cloth, cork, wood, earth) it sticks and is a pole: stand, hang, swing, bounce. In flesh it hurts. It conducts. Press **line** at a stuck pin to be pulled to it, or hold use near it to take it back. All pins come back when you rest. |
| Line | E / RB | Fire thread at an anchor ring, pin, cable or creature. Hold to swing; tap to zip. Light things come to you, heavy things take you to them. Costs 1 thread, refunded on a hit. |
| Lens | Q / LB | Hold up the lens: the world drains of colour, scannable things light up by tone. Keep one centred to read it. Creature cards teach real relations and mark weak spots. |
| Mend | Hold R / D-pad up | Spend 6 thread to sew up 3 health, standing still for 1.1 s. |
| Use | F / Y | Talk, take, carry, eat, ring, sleep. Carried things are thrown with strike. |
| Lock | Tab / R3 | Face and circle one target. |
| Crouch | C / L3 | Quiet, small, hides in shade and gauze. |

Health is 5 **stitches**. Thread 0 to 9. Sleep is free and mends everything; a bun or Oakum's soup mends one.

## 3. The animals (`fauna/`)

Relations are one table, and the hero is only another row in it. Nothing in a brain may mention the player except through that table.

| Species | Size | Silhouette in five words | Life |
| --- | --- | --- | --- |
| **Nib** | 0.35 m | thimble on two worried feet | Lint-grazing prey. Herds, hops, squeaks, hides in burrows and under Heddles. Worth 1 pip. Can be carried alive; warms to you if fed. |
| **Shuttlejaw** | 2.4 m long | long boat that splits open | The predator. Low, six-legged, head like a weaving shuttle that opens lengthwise. Climbs walls. Stalks, lunges, bites and *drags prey to its den*. Territorial with other Shuttlejaws. Weak spot: the pale palate, only when open. Hates light and sparks. |
| **Snips** | 1 m span | bat made of scissors | Hangs from ledges like washing. Dives, and **cuts lines** and gauze. Steals shiny things (pins, notions on the floor). Mobs Shuttlejaws. |
| **Heddle** | 6 m tall | harp walking on four stilts | Gentle giant. Its ribcage is strung with threads that sound as it walks. Combs lint from high places and drops it, which feeds Nibs. You can line onto it and ride. Doesn't attack; steps on things. |
| **Beadle** | 2.3 m | bell with arms too long | Bell-headed parish officer of nothing. Patrols, rings its own head to call help, slams with a snuffer pole. Armoured in front; its bell cracks. Enforces quiet: it goes for whoever makes noise, whoever that is. |

Every individual has a name, a temperament and a history sentence, made when it spawns, and the lens reports its real current mood and target.

## 4. The people (`people/`)

- **Mother Oakum**, keeper of the shelter at Selvage. A vast tortoise-woman whose shell is a stove with a kettle on top; the kettle steams. Food, sleep, comfort, terrible stories.
- **Quillon Tace**, lens-grinder and archivist. A stick-insect in a coat of paper slips with five spectacles on. Keeps the logbook, pays for scans.
- **The Ha'penny Three**: three Nibs in one long coat, insisting they are one merchant. Sells notions for lint.
- **Sexton Hob**, keeper of the gate. A retired Beadle with a cracked bell, now very quiet and kind. Opens the way to the Sampler.

Prose: a plain fact, then an odd one. Exact words, dry jokes, no lists of adjectives, no lore dumps. Never use Qud's own idioms.

## 5. Rules of matter (`sim/`)

Everything has `matter` (wet, heat, charge, snared) and `traits`. One function applies an element to a thing; no pairwise scripts.

| | wet | burning | charged | snared |
| --- | --- | --- | --- | --- |
| **meets water** | – | goes out, makes steam (blocks sight) | spreads across the whole puddle | – |
| **meets fire** | dries | spreads to flammable neighbours | – | thread burns through, frees it |
| **meets charge** | conducts to everything touching | – | arcs to the nearest metal, pins included | thread carries it |

Creatures obey the same rules: a burning Shuttlejaw runs for water; Nibs flee fire; a wet Beadle is a lightning rod. Props: oil jar, water jar, spark
bulb, crate, brazier, gauze curtain, hanging lamp (cut it down), drum, bell, bobbin (rolls), lint tuft (food for Nibs, burns fast).

**Noise** is a real thing with a radius. **Shade** and gauze hide you. Throw a bobbin to send a Beadle the wrong way.

**Notions** are small sewing goods you find, buy or earn. They stack, and every one is *worn*: pinned to the smock, scarf or hat.

| id | Name | Per stack | Worn as |
| --- | --- | --- | --- |
| `thimble` | Bent Thimble | Plunge bounces higher, does +2 | thimble on the clapper |
| `button` | Moth Button | Glide falls slower | big horn button on the chest |
| `eyelet` | Widow's Eyelet | Pins carry a charge | brass ring on the shoulder |
| `bodkin` | Spare Bodkin | +1 pin | long pin through the hat |
| `bobbin` | Fat Bobbin | +2 thread | bobbin on the belt |
| `felt` | Felt Soles | Quieter steps, softer landings | grey spats |
| `wax` | Cake of Beeswax | Dash goes further and sheds wet and fire | amber block on the hip |
| `chalk` | Tailor's Chalk | One more jump in the air | chalk triangle, leaves dust |
| `pinch` | Pinch of Snuff | Every third strike sparks | tin at the collar |
| `button-eye` | Second Button Eye | The Lens reads faster and further | button sewn on the hat |
| `fate` | Thread of Fate | With the Lens up, a thread runs ahead to something that could be done next ([how](handover/fate.md)) | round the handle of the Lens (no model yet) |

**Commissions** are odd jobs from Selvage's board: *A live Nib, unharmed* (Oakum), *Three readings* (Quillon, pays the Thread of Fate), *Ring the five bells* (Hob), *Sleep one Beat in the
Sampler* (the Three). Each pays lint and a notion, and changes something you can see in Selvage.

## 6. Screen, sound, feel

- Empty centre. Two small instruments in the lower corners: left stitches, right thread and pins. Words are bone; live thread is saffron.
- One bone-white arc per strike, hit-stop, a white flash on what was hit. Saffron always means *thread you can use*. Glowing red always means *about to hurt you*.
- A blob shadow is always under the hero: it's the jump guide.
- Sound is synthesised: bells, plucked thread, reed chatter, felt thumps. Bells are how the world talks.

## 7. Who owns what

Edit only your own files. To need something elsewhere, message the owner or add an *optional* field to `game/types.ts`.

| Owner | Files (under `src/prototypes/underloom/`) |
| --- | --- |
| coordinator | `game/*`, `index.ts`, `meta.ts`, `areas/index.ts`, `areas/mason.ts`, README |
| player | `player/player.ts`, `player/camera.ts`, `player/*.ts` except hero files |
| hero | `player/hero.ts`, `player/hero/*`, `models/Ravel.glb`, `/tools/underloom/Ravel/` |
| fauna | `fauna/rigs/*`, `models/{Nib,Shuttlejaw,Snips,Heddle}.glb`, `/tools/underloom/<Name>/` |
| people | `people/*`, `fauna/rigs/beadle.ts`, `models/{Beadle,Oakum,Quillon,Threes,Hob}.glb`, `/tools/underloom/<Name>/` |
| ecology | `fauna/*.ts` (not rigs) |
| systems | `sim/*` |
| hub | `areas/selvage.ts`, `areas/selvage/*` |
| opening | `areas/dream/*` |
| testing floor | `areas/sampler.ts`, `areas/sampler/*` |
| look | `look/*`, `areas/palettes.ts` |
| ui | `ui/*`, `style.css` |
| audio | `audio/*` |

## 8. Jump metrics (build levels to these)

With the starting tuning a standing jump rises 2.2 m; a running jump clears 4.5 m, a sprint jump 7 m. Wall jump gains about 1.8 m. Dash 2.8 m. Line reaches
17 m. Ledge grab adds 1.3 m to any jump. Doors are at least 2.4 m tall, halls 3 m, so the camera fits. Steps up to 0.4 m are walked over.

**Walls (Ladder Stitch): if it shines it doesn't hold; everything else does, and a way up says so by its shape: two rough walls close together, with light and somewhere to be at the top.** The remains of an old undyed lacing hang on some of them (`laced()` in `player/holds.ts`), whole only where the stitch is learnt; the owner found that bright marks teach people to look for marks. Two walls up to 5 m apart (2.4 is best; at 7 it no longer works) or an inside corner go up without end; one wall alone goes up 5 m from the
floor, hands on the edge included. To stop a climb, make the wall `'glass'` and let it look it (glaze, ice, wet, polish), or let the top lean out by 0.6 m.

**On the Bias**, from a fall of 5, 10, 20, 40 m: up 3.6, 6.7, 12.5, 21 m, or across to the same height 7, 13, 24, 41 m on the slant (45°, which is what the stick gives); with the hat opened at the top 10, 20, 40, 70 m. From a plain jump: 1.2 m more up, or 3.3 m across. Build to 85%.
