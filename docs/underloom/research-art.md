# Underloom: art direction research

Studied 24 December 2026. **[M]** = measured by us from compressed 960 px trailer stills (HUD cropped; expect about ±5 per channel). **[E]** = our estimate or decision. **[S]** = read only as a search excerpt, because the page itself was blocked in this session. `L` is luma, 0 to 255. Reference stills stay out of the repo.

Main evidence: the [Ringwyrm teaser](https://www.youtube.com/watch?v=204fBMmjb5g) and [Steam page](https://store.steampowered.com/app/4982940/Ringwyrm/), which lists Scumhead as developer and publisher and 2027 as the release. We found no published poly counts, texture sizes or first-hand art interview; Bluesky was blocked.

## 1. Ringwyrm style rules

Screenshot any scene and test it against this list.

**Colour and value**
- [ ] One hue family owns the frame: sky, fog and lit surfaces sit within about 30° of hue [E].
- [ ] Median saturation outdoors is 0.10 to 0.31, with one near-grey scene at 0.04 [M]. Pixels with saturation above 0.5 and L above 40 fill under 3% of the frame [M].
- [ ] Foggy exteriors lift their blacks: 2nd percentile L 27 to 55, median 63 to 148, 98th percentile 171 to 235 [M].
- [ ] Interiors and black-sky scenes are the opposite: median L 1 to 29, lit by small emissive points (`#d7ae7c` candles, `#f9fac6` lamps) [M]. Pick one regime per space.
- [ ] Shadows are a dark version of the zone hue (`#2b281d`, `#2f2f24`, `#3c3832`), never neutral grey [M].

**Fog and sky**
- [ ] Fog colour equals the sky at the horizon. Green field: horizon `#a2bc9e`, fog cluster `#a3bb9a` [M].
- [ ] Sky darkens and shifts hue upward: `#799a79` at the top to `#a8c09c` at the horizon [M].
- [ ] Distance raises value and removes detail. Sepia city: mean L 55 near, 77 mid, 104 far [M].
- [ ] Clouds are soft painted smears in 2 or 3 values [M].
- [ ] Every vista has one flat, untextured mega-silhouette, 3 to 5 times taller than anything near it [E]. It is often **paler** than the sky beside it: `#d8dce7` on violet `#8e91aa`, `#c4b693` on sepia `#b6a790` [M].

**Surface**
- [ ] Nearest magnification, with mipmaps in the distance. Near rock shows hard blocks 9 to 12 px wide in a 960 px frame [M]: about 32 to 48 texels per metre, assuming a 90° view from 1 to 1.5 m [E].
- [ ] Characters get 120 to 150 texels per metre; faces are about 20 to 24 texels wide [E].
- [ ] Textures are painted-over photographic grime: streaks, seams, stains, chipped edges. Near walls have a luma standard deviation of 6 to 16 [M]. Higher reads as noise.
- [ ] No visible dither pattern or posterise filter at our resolution [M]. The banding is in the painting.
- [ ] No specular, normal maps or rim light on ordinary matter [E].

**Light and shadow**
- [ ] Shade is painted or in vertex colours: walls darken at the foot, under eaves and inside corners, over 0.5 to 1.5 m, to 45 to 60% of face value [E].
- [ ] Moving bodies get a soft oval blob shadow. Under one leaping creature it measures L 23 on ground of L 78 to 90 [M].
- [ ] Glow is a few-sided polygon plus a halo card. Lamp globes are visibly 10 to 14 sided [M].

**Form**
- [ ] Facets show on the silhouette: limbs 6 to 8 sides, heads 10 to 12, barrels 8 to 10 [E].
- [ ] Budgets [E]: hero or named character 3,000 to 5,000 triangles; common creature 800 to 2,000; prop 40 to 300; building 100 to 600. This repo's Vey has 3,978 triangles and one 256 × 256 atlas (`tools/characters/Vey/README.md`).
- [ ] Buildings are boxes with one odd overhang, dome, ring or buttress. Window holes are flat dark texture.
- [ ] Foliage is alpha-cutout cards with hard pixel edges, dark at the root. Tufts cluster at wall bases.
- [ ] Faces are nearly blank: pale, hard-fringed hair, small painted features. Hands are long. Limbs are separate rigid parts.
- [ ] Animation has held poses and quick snaps [E].

**HUD**
- [ ] Two dark, machined, pixel-drawn instruments in the bottom corners, each about 20% of frame height and 22% of width [M].
- [ ] Bone-white segmented bars and numerals carry the data. The centre stays empty.

### Checks against our own work

The Gloaming still measures median saturation 0.35 and a 95th percentile of 0.78. Ringwyrm exteriors stay under 0.31 and 0.45 [M]. Keep its texture craft, but cut saturation by about a third and make the fog do more.

## 2. Measured palettes

Eight clusters per frame, largest first [M].

| Scene | Palette |
|---|---|
| Sepia city | `#beb094` `#584e3e` `#645948` `#494031` `#9f9176` `#867a61` `#746954` `#332c21` |
| Sepia street | `#3c372a` `#2b281d` `#4f4636` `#615643` `#bcae95` `#ac9d87` `#c7b696` `#80755a` |
| Green field | `#2f2f24` `#484d3f` `#646957` `#8da686` `#77856e` `#a3bb9a` `#dceccc` `#c29f5d` |
| Green city | `#3a4436` `#444f3f` `#65745d` `#2e3529` `#505b4a` `#20231a` `#9db895` `#789578` |
| Violet farm | `#9fa1b8` `#3c3832` `#302b27` `#4f4a44` `#8f90a9` `#b1b3c7` `#645f58` `#7a746e` |
| Blue cave | `#202833` `#171d27` `#293242` `#313c4e` `#10151b` `#38445a` `#0f0f0f` `#45546d` |
| Candle hall | `#030303` `#0b0a08` `#1b130d` `#281d15` `#392c21` `#a7855f` `#d7ae7c` `#765e44` |

**Caves of Qud.** The wiki says the tile palette has [18 colours](https://wiki.cavesofqud.com/wiki/Visual_Style) [S]. Values seen in excerpts of its [colour page](https://wiki.cavesofqud.com/wiki/Modding:Colors_%26_Object_Rendering):

| Use | Hex |
|---|---|
| Ground viridian, dark grey, grey, white | `#0f3b3a` `#155352` `#b1c9c3` `#ffffff` |
| Dark red, red, dark orange, orange | `#a64a2e` `#d74200` `#f15f22` `#e99f10` |
| Brown, yellow, dark magenta | `#98875f` `#cfc041` `#b154cf` |

The remaining greens, blues, cyans and light magenta were not confirmed, so they are left out.

## 3. The lilt

### Straftat: architecture with bad intentions

[Steam](https://store.steampowered.com/app/2386720/STRAFTAT/) lists over 350 arenas and a Surreal tag. PC Gamer names [Unreal Tournament 2004, Hammer map-making and Twin Peaks](https://pcgamer.com/games/fps/my-brother-and-i-wanted-to-shoot-at-each-other-the-lemaitre-brothers-couldnt-find-a-perfect-1v1-fps-so-they-made-one-of-the-years-best-shooters-themselves) as influences [S]. In the trailer, huge concrete planes tilt over tiny playable pockets, and a whole village sits in the corner of a wedge cliff on violet water. Borrow the scale error, the raw slabs and the unexplained purpose.

- **Do:** make one structure per zone 10 times too large. Leave big calm walls. Show the route at a glance.
- **Don't:** use its photographic sharpness, or make weirdness a pile of random props.

### Silksong: line, lace and value staging

Unity's Hollow Knight case study says lighting used [soft transparent shapes](https://unity.com/case-study/hollow-knight) in place of complex 3D lighting [S]. A reviewer called Silksong ["a rainbow"](https://en.wikipedia.org/wiki/Ari_Gibson) beside its muted predecessor [S]. In the trailer, near-black ornamental foregrounds frame a glowing middle distance, and the pale-faced hero stays the clearest shape on screen. Borrow that three-plane staging, the curling ironwork and motion that ends in a clean arc.

- **Do:** put a soft light pool behind each important ledge. Use black lattice only at frame edges. Give attacks one crisp bone-white arc.
- **Don't:** ink outlines on models, or use its saturated blues and oranges at full strength.

### Caves of Qud: strange matter, exact words

PC Gamer describes prose [beyond purple](https://www.pcgamer.com/games/roguelike/caves-of-qud-review) and cites a boulder that is "older than every idea" [S]. Writer Jason Grinblat calls text ["very much the rendering engine"](https://thephrasemaker.com/2026/06/18/caves-of-quds-jason-grinblat-on-writing-a-game-like-a-wolfe-novel/) [S]. Its trailer sets small bright sprites on a ground that is 58% one viridian [M]. Borrow the two-colour object rule and the solemn description of ordinary things.

- **Do:** give each prop one main and one detail colour. Write one or two sentences: a plain fact, then an odd one. "A brass bobbin. It is still warm from a hand you have not met."
- **Don't:** stack adjectives, or use its place names, factions or salutations.

### Risk of Rain 2: legible at speed

A GameDev.tv breakdown describes [silhouetting outlines and single colours](https://gamedev.tv/articles/game-design-deep-dive-risk-of-rain-2) [S]. That is third-party, and we saw no ink outline in the trailer frames we enlarged. What reads is value: a near-black golem on lit grass, a small hero with one bright hat, pale layered hills. Borrow the dark-enemy-on-light-ground test, single glowing weak points and carried items that change the silhouette.

- **Do:** show each upgrade as a physical part on the body. Give each enemy one emissive tell. Keep it readable at 48 px tall.
- **Don't:** fill the screen with particles, or colour-code by rarity in white, green and red.

## 4. Underloom art bible (proposal)

**Premise.** A vertical city-machine hangs inside a loom too large to see whole. Its lower storeys have drowned. Warp cables run up into fog, shuttles the size of trams cross on schedules nobody set, and bells tell the people which floor is about to move. Threads are road, power and scripture.

**Shape language**
- *Loom:* long verticals, combs, heddles, eyelets, bobbins. Repeats of 5 or 7, with one missing.
- *City:* plastered boxes bolted to the frame, sagging 2 to 6° off true.
- *Bell:* the one soft, round form. It marks safety, saving and speech.
- *Fauna:* pallid, damp, thread-fed, built from the machine's leftovers.

**Materials:** oxidised copper, rusted plate, limewashed plaster, tarred timber, wet felt, bone. Rust runs down and verdigris gathers in creases. Both are painted.

**Constant signals in every zone**

| Meaning | Colour | Backup cue |
|---|---|---|
| Live thread: climb, swing, use | `#e9b44c` | Slow shimmer upward |
| Threat tell | `#d9482b` | Snap pose and rising tone |
| Safe or speech | `#e6dcc0` | Round bell shape |

### Zone palettes

| Role | Hub: warm sepia | Shaft: green fog | Test yard: violet and bone |
|---|---|---|---|
| Fog | `#beab8a` | `#8fac88` | `#a3a0b8` |
| Sky, top | `#8f7f68` | `#4f7464` | `#62607f` |
| Sky, horizon | `#c7b694` | `#a9c29b` | `#c3c0d0` |
| Key light | `#ffd9a0` | `#dcebc4` | `#f3e9dc` |
| Midtone | `#645842` | `#4b5a44` | `#6a6470` |
| Shadow | `#2b231c` | `#1f271d` | `#26222e` |
| Accent | `#2f6b5e` verdigris | `#7fe0cf` spore light | `#4a8a82` patina |
| Second accent | `#a8432b` rust | `#7a4a7c` bruised felt | `#8f2f3c` oxblood |
| Pale | `#e6dcc0` | `#dfe3c8` | `#ece4d6` |
| 50% fog distance | 60 m | 25 m | 80 m |
| `FogExp2` density | 0.0139 | 0.0333 | 0.0104 |

All values are [E], tuned to the measured ranges. The fog is slightly darker than the horizon so shapes separate; blend the bottom 10° of the sky dome to the fog colour to hide the seam. Accents together stay under 5% of the frame, a little above Ringwyrm so that play reads faster. Rust and oxblood are always matte; only a threat glows red, and no zone accent uses the thread's saffron.

- **Hub:** a market on a stopped shuttle. Awnings, laundry, low bells, one enormous still heddle behind it.
- **Shaft:** wet cables, hanging gardens of felt moss, drowned floors below. Bone-white bell lamps mark refuge.
- **Test yard:** bare calibration slabs, bone rulers, hanging targets and numbered bells. Marks every 1 m, bold every 5 m.

**Third-person adjustments.** The camera sits 4 to 6 m back, so the hero needs a clearer value than the floor: at least 40 L apart in every zone. Landing edges get a worn pale lip 6 to 10 cm wide. The blob shadow stays under the player at all heights, because it is also the jump guide.

## 5. Creature silhouettes

1. **One idea each.** Describe the outline in five words or redesign it.
2. **Black-fill test.** At 48 px tall, five people should tell all species apart.
3. **One wrong proportion.** Reach, neck, feet or load at 1.6 to 2 times natural size; the rest is plausible.
4. **Mass shows role.** Low and wide blocks; tall and thin reaches; a hanging form drops. Never contradict it.
5. **Pale body, dark joints.** Bone hide against midtone walls; black gaps show how it moves.
6. **One tell, one place.** The threat colour appears only at the part that is about to act.
7. **Rest is a pose.** Fauna eat, groom, mend and sleep. Each needs an idle outline that differs from its hunting outline.
8. **Built from the loom.** At least one part began as a comb, hook, bobbin, bell or felt.
9. **Asymmetry once.** One missing leg, tilted bell or heavier claw.

Starting ideas: a wading comb-legged grazer; a flat felt thing that hangs like washing; a bell carrier that shelters smaller animals; a long-armed mender that repairs what the player breaks.

## 6. Do not copy

- **Ringwyrm:** the names Scumhead, Schovek, Umbral Isle, Edna Gotts, Notya and Tryte; the winged, haloed girl; antlered pale humanoids; the horn-bodied fountain statue; ringed-planet lamps; crest banners; the masked HUD portrait; its fonts or dialogue frame.
- **Straftat:** the title lettering, the pale smoking bald man, the pig character, the wedge-cliff village, any map layout.
- **Hollow Knight and Silksong:** a white horned mask with black eyes, a red cloak with a needle, Pharloom, mask-shaped health, bench saves, the silk spool meter, round shaggy flea folk.
- **Caves of Qud:** sultans, dromads, chrome-and-salt idiom, "live and drink", its tiles, its full palette as a set.
- **Risk of Rain 2:** survivor designs, the stone golem, the teleporter dome, item icons, rarity colours, logo shapes.
- **Rain World and Metroid Prime:** the slugcat, its lizards, karma symbols; the power suit, visor HUD, beam names, morph ball.
- **This repo:** Vey, Marrow, Rook and the rest of the Gloaming cast belong to that story. Reuse technique, not people.
- **Everywhere:** no trailer still, texture sample or traced shape in the build. Palettes in section 2 are for comparison; ship section 4.

**Originality check:** show a stranger one untitled screenshot. If they name a specific game first, change the largest silhouette in the frame.
