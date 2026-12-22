# Rain World environment art: art direction, regions, visual grammar

**How to read this file**

- `[IMG]` = I looked at the image. `[TXT]` = from text I read in full. `[SNIP]` = from a search-engine extract of a page I could NOT open; treat wording as approximate. `[INF]` = my inference.
- **Main primary source:** the developers' own TIGSource thread, read in full text from the public archive of all posts by JLJac (Joar Jakobsson) and jamesprimate (James Therrien), 24 Mar 2012 to 15 Apr 2019. Site: https://candlesign.github.io/Rain-World-Devlog/ ; source repo that I cloned: https://github.com/candlesign/Rain-World-Devlog ; original thread: https://forums.tigsource.com/index.php?topic=25183 (blocked here, so not checked against the original).
- **Attribution caution:** the archive prints "Quote from" headers in the same style as post headers. I checked every post quoted below. Two passages that sit under a "jamesprimate" header (12 Sep 2013, p.17; 22 Oct 2014, p.41) are Jakobsson quoting and answering, and are credited to him.
- **Images:** 54 environment images the developers posted in 2014-2016 (work in progress). They were viewed for study only and are deliberately not in this repo. Final in-game colours may differ. The hot-magenta plants and signs in many shots are probably an unassigned effect colour, not final art `[INF]`: the same magenta appears across unrelated region palettes, and the modding docs say plants and signs take their colour from the per-room effect colours.
- **Blocked hosts (not readable here):** rainworld.miraheze.org, rainworldmodding.miraheze.org, unity.com, candlesign.github.io, forums.tigsource.com, store.steampowered.com. Fetching stopped once the block was clear, so gamedeveloper.com, Kotaku, PC Gamer, RPS, Edge, PlayStation Blog, Kickstarter and YouTube pages were not opened either. Anything from them below is `[SNIP]`.

## What have the developers said about environment art and making levels?

### Takeaway
Levels are hand-composed from strict tiles, then procedurally dirtied until the tiles fuse into one image, then coloured by a per-region palette. The stated aims are "worn down machines" seen by an animal that senses purpose but cannot understand it, near-monochrome so creatures stand out, and "a visually clean image of a dirty place".

### Cited Findings

**Core aesthetic**
- "The tiles look technical and strict, while the effects make it look a little dirtier, and more importantly unifies it into one single image. What I want, after all, is to create images of worn down machines. I couldn't do without either the strict or the dirty." (Jakobsson, 4 Nov 2012) — [Devlog p.9](https://candlesign.github.io/Rain-World-Devlog/Pages/009)
- "I like to think of my game as a pixel art rendering of a world that is not a 'pixel art kind of world'." He uses blur, but sparingly, for the same reason. (Jakobsson, 4 Nov 2012) — [Devlog p.9](https://candlesign.github.io/Rain-World-Devlog/Pages/009)
- "obviously I want it to be an image of a dirty place, but it should be a visually clean image of a dirty place haha!" (Jakobsson, 5 Jun 2015, on graffiti/grime decals) — [Devlog p.62](https://candlesign.github.io/Rain-World-Devlog/Pages/062)
- "Rain World's art style relies on the backgrounds being sort of monochrome with the colored creatures standing out against it." (Jakobsson, 27 Mar 2015) — [Devlog p.55](https://candlesign.github.io/Rain-World-Devlog/Pages/055)
- On palettes: "I want it to appear more black-and-whitish than colored, but while maintaining some of the juicyness that a little bit of color gives it." (Jakobsson, 27 Jun 2012) — [Devlog p.5](https://candlesign.github.io/Rain-World-Devlog/Pages/005)
- Therrien calls the look a "layered diorama style environment" (17 Feb 2015) — [Devlog p.51](https://candlesign.github.io/Rain-World-Devlog/Pages/051)

**Inspirations**
- Graffiti is "one of the main influences": the "plants" are "rather graffitti ornaments than plants as we know them". The other main source is early 20th-century cartoons, which he ties to keeping "most levels almost colorless". (Jakobsson, 12 Sep 2013) — [Devlog p.17](https://candlesign.github.io/Rain-World-Devlog/Pages/017)
- "I want modern mystery, not ancient mystery. Not an old forest, but that time you wandered off and ended up behind an old power station where no-one had set foot for at least 20 years". (Jakobsson, same post, p.17; under a quote header, see caution above) — [Devlog p.17](https://candlesign.github.io/Rain-World-Devlog/Pages/017)
- BLAME! is confirmed first-hand: "Another big inspiration for me is Tsutomu Nihei's stuff, such as BLAME and Biomega" (27 Apr 2015) — [Devlog p.58](https://candlesign.github.io/Rain-World-Devlog/Pages/058); and "I personally love BLAME, yeah!" (1 Apr 2017) — [Devlog p.90](https://candlesign.github.io/Rain-World-Devlog/Pages/090)
- Seoul: feeling foreign as an exchange student there shaped the core idea of "the rat in Manhattan", a creature that survives a subway without understanding it — [Wikipedia](https://en.wikipedia.org/wiki/Rain_World) (secondary; cites interviews). A 2017 essay reads the layered backdrops as Seoul's architectural clash; that is the essayist's view `[SNIP]` — [Heterotopias](https://www.heterotopiaszine.com/2017/04/04/symbols-strata-rain-world/)
- Therrien wanted structures seen by something "slightly below human intelligence": it can tell there is a purpose but not what it is. The player then "projects meaning into the structures". Overt human signifiers were cut down on purpose. (19 Jan 2016) — [Devlog p.76](https://candlesign.github.io/Rain-World-Devlog/Pages/076)
- Same post, on vista versus mess: grand planned vistas appear sometimes, "but most of the time its a ditch filled with garbage and a pipe sticking out, or the crumbling basement of a building." — [Devlog p.76](https://candlesign.github.io/Rain-World-Devlog/Pages/076)
- A Kowloon Walled City region was planned and dropped: "couldnt get the scale and tile to work right", and it said too much about the former occupants. (Therrien, 1 Jul 2015) — [Devlog p.64](https://candlesign.github.io/Rain-World-Devlog/Pages/064)
- Downpour's lead level designer: beneath the regions "is always the idea of being a small clueless creature lost in an expanse of machinery and structures from a long-dead era" `[SNIP]` — [Game Developer](https://www.gamedeveloper.com/design/channeling-the-calm-and-the-co-op-in-rain-world-downpour)

**How the image is built, and why it is pre-rendered**
- Each screen is a voxel-like block: "Then each screen would be 1400*800*30 pixels." A normal tile is 10 sprites deep and a level holds roughly 7,000 tiles. (Jakobsson, 8 Jun 2014) — [Devlog p.31](https://candlesign.github.io/Rain-World-Devlog/Pages/031)
- It is "not the classical 'some mountains at different distances'"; effects such as erosion "are applied to the image as a whole, not to the individual tiles", specifically "to make the tiles melt together into a whole". This is why tiles are not drawn live. (Jakobsson, 9 Jun 2014) — [Devlog p.31](https://candlesign.github.io/Rain-World-Devlog/Pages/031)
- Live scrolling parallax was tried and dropped: about 30x the file size, and it threatened the dynamic shadows, all for a transition effect. (Therrien, 30 Jul 2015) — [Devlog p.67](https://candlesign.github.io/Rain-World-Devlog/Pages/067); (Jakobsson, 8 Jun 2014) — [Devlog p.31](https://candlesign.github.io/Rain-World-Devlog/Pages/031)
- Slight skew was added because everything "completely straight and square ... seemed lifeless". It is zero at the play depth (layer 5) and grows away from it, so hitboxes stay honest. (Jakobsson, 4 Nov 2012) — [Devlog p.9](https://candlesign.github.io/Rain-World-Devlog/Pages/009)
- The pseudo-3D has a "horizon", "1/3 down from the top of the screen" (Jakobsson, Oct 2014) — [Devlog p.41](https://candlesign.github.io/Rain-World-Devlog/Pages/041). Oblique projection was rejected because it shows only lit or only shaded faces, looks flatter, and loses "the wonky and slightly unsettling perspective" (Jakobsson, 25 Mar 2015) — [Devlog p.55](https://candlesign.github.io/Rain-World-Devlog/Pages/055)
- Perspective is framed per camera for mood: looking down shows walkable tops and suggests a tall, precarious spot; looking up says "now things are towering above me". Angles are kept fairly consistent per region. (Therrien, 30 Jul 2015) — [Devlog p.67](https://candlesign.github.io/Rain-World-Devlog/Pages/067)

**Step by step**
1. Geometry map (solid, air, slope). 2. "Tile" it with assets whose terrain needs fit, which guarantees that what looks solid is solid. 3. Props off-grid and rotated, "mainly in the background layers or in out-of-reach areas". (Jakobsson, 27 Mar 2015) — [Devlog p.55](https://candlesign.github.io/Rain-World-Devlog/Pages/055)
4. Effects painted as gradients; order matters (erosion before plants gives eroded walls with fresh plants; slime after plants gives dead, dripping plants). (Jakobsson, 26 Apr 2012) — [Devlog p.3](https://candlesign.github.io/Rain-World-Devlog/Pages/003)
5. Light and palette last. Therrien aims for "a distinct look and mood created just with the tiles. then joar slam dunks it with a unique color and lighting palette". (5 Jan 2015) — [Devlog p.47](https://candlesign.github.io/Rain-World-Devlog/Pages/047)
- Tiles sit in three depth groups (0-10, 10-20, 20-30); props can sit at any depth 0-30, for "a more nuanced look and expanded Three-dimensionality". (Therrien, 18 Apr 2015) — [Devlog p.57](https://candlesign.github.io/Rain-World-Devlog/Pages/057)

**Regions as systems**
- Each region gets its own tiles, its own movement flavour ("horizontal", "vertical", water, underground, maze) and its own palette. (Therrien, 13 Dec 2014) — [Devlog p.45](https://candlesign.github.io/Rain-World-Devlog/Pages/045)
- Regions were extrapolated from single strong rooms by asking "whats below it? whats to the right? what is holding it up? why is it there?" (Therrien, 26 Apr 2015) — [Devlog p.58](https://candlesign.github.io/Rain-World-Devlog/Pages/058)
- Pacing alternates "dense rooms designed for things to happen in" and "transition rooms that give an impression of movement through the world". (Therrien, 3 Jul 2015) — [Devlog p.64](https://candlesign.github.io/Rain-World-Devlog/Pages/064)
- Palette fades mark depth/height, inside/outside and region borders, and are very subtle in game. (Therrien, 7 Jun 2015) — [Devlog p.62](https://candlesign.github.io/Rain-World-Devlog/Pages/062)
- Ambience is three sound types: whole-room, left/right directional, and spot sounds on objects. Once some screens had spot sounds, screens without them felt "noticeably dull". (Therrien, 20 Feb 2016) — [Devlog p.79](https://candlesign.github.io/Rain-World-Devlog/Pages/079)

**Time**
- "i can probably do 3 solid single-screen rooms in a day"; or two 8-screen rooms, since concept effort is similar and tiling "takes longer ofc". (Therrien, 3 Jul 2015) — [Devlog p.64](https://candlesign.github.io/Rain-World-Devlog/Pages/064)
- One modular palm-like plant family took Jakobsson "an entire day" (10 Jan 2016) — [Devlog p.76](https://candlesign.github.io/Rain-World-Devlog/Pages/076)
- 1,467 screens by 20 Feb 2016 — [Devlog p.79](https://candlesign.github.io/Rain-World-Devlog/Pages/079)

**What they said went wrong**
- "I think the problem is that the tiles are too small - I get a clutter of detailed small objects rather than fewer, bigger machines." His fix: draw machine parts that can be recombined. (Jakobsson, 24 Oct 2012) — [Devlog p.9](https://candlesign.github.io/Rain-World-Devlog/Pages/009)
- Flat light was often easier to read, "because then there's only one, simple rule - darker=closer." He also removed clutter behind the climbable poles, leaving a wall "that doesn't draw too much attention". (Jakobsson, 25 Oct 2012) — [Devlog p.9](https://candlesign.github.io/Rain-World-Devlog/Pages/009)
- Large graffiti failed in rooms already "saturated ... with interesting visual elements"; it was "competing for attention with the structure, lighting, effects, depth, tile work". The answer was to build quieter rooms for it. (Therrien, 5 Jun 2015) — [Devlog p.62](https://candlesign.github.io/Rain-World-Devlog/Pages/062)
- Downpour developer commentary (Will): making every room special "is exhausting"; "Don't be afraid to just make rooms in the style of your region." `[SNIP]` — [Official wiki, Developer Commentary](https://rainworld.miraheze.org/wiki/Developer_Commentary)

### Inferences
- The recipe for a generator is ordered: structure, then tiles, then whole-image damage, then growth, then light, then a palette lookup. Damage must run on the composed scene, never per stamp.
- The palette does more work than texture. Swapping it changes place and mood while the geometry stays the same.

### Gaps
- GDC 2016 talk (https://www.youtube.com/watch?v=sVntwsrjNe4): search extracts cover only creature animation; I found nothing from it on environments and could not watch it.
- No statement found on hours for a fully finished, polished room.
- Unity blog on The Watcher: could not be opened; extracts are about creatures and effects, not level art. No environment quote is offered from it.

## What does each region look like?

### Takeaway
Every region is a different answer to four settings: sky/fog colour, one family of big shapes, one growth type, and one way the space opens (enclosed, vertical, hanging, horizontal). The underlying grammar stays the same.

### Cited Findings

Images in this table are work-in-progress devlog shots, so palettes are "as posted". Colours are pixel samples.

| Region | Palette (as posted) | Materials and shapes | Landmarks | Growth | Light and air | Depth use | Basis |
|---|---|---|---|---|---|---|---|
| Outskirts (dev name "Suburban") | Blue-grey sky #acb4bc over plum-black #190a1f; nearly monochrome | Stone blocks, brick, studded metal plates, truss beams, square boxes on poles | Row of carved totem pillars; triple barred arches with hanging bowls | Bare twisted bushes, grass tufts | Flat overcast, pale mist | Same box-on-pole motif repeated at three depths, each paler | `[IMG]` [p.42](https://candlesign.github.io/Rain-World-Devlog/Pages/042), [p.51](https://candlesign.github.io/Rain-World-Devlog/Pages/051), [p.60](https://candlesign.github.io/Rain-World-Devlog/Pages/060) |
| Drainage System | Black-brown frame, teal water, dim slate air, rust-orange chips | Ribbed giant pipes, tiled channels, grates | Row of outflow drums pouring water | Hanging roots, thin water weed | Mostly dark; air pockets are the light. Therrien: "Rusted pipes, weird greenish murky water" | Water adds a second depth system | `[IMG]` [p.44](https://candlesign.github.io/Rain-World-Devlog/Pages/044), [p.45](https://candlesign.github.io/Rain-World-Devlog/Pages/045) |
| Industrial Complex ("Heavy Industrial") | Tan sky #bcac94, sage-green mid tones, navy-black #030214; "vaguely toxic" | Capsule tanks, lattice blocks, slab towers with inlaid lines | Bank of about 12 domed cylinders with thin finials, in 3-4 depths | Low scrub, tall squiggle stalks | Hard diagonal cast shadows across the tanks | One shape repeated as a crowd receding in value | `[IMG]` [p.47](https://candlesign.github.io/Rain-World-Devlog/Pages/047) |
| Garbage Wastes | Test in cyan sky #8cdcd4 with violet-black; then the "properly poisonous looking" olive #94947c with near-black | Rubble mounds, bent beams, half-buried appliances | Crane or claw tower on huge chains; curved ribs of metal | Thin stalks from scum water | Hazy; bright sunlit trash in the middle distance | Mounds overlap like hills; brightest detail is mid-depth | `[IMG]` [p.57](https://candlesign.github.io/Rain-World-Devlog/Pages/057) |
| Shaded Citadel ("Shadow Urban") | Unlit black; the same rooms shown lit are grey-plum | Brick viaducts, big arches, ruined wall tops, bowls on poles | Arcade of brick arches | Climbing vines, hanging moss | Only a small lamp radius is visible | Depth disappears in the dark, silhouette returns only in the light pool | `[IMG]` [p.60](https://candlesign.github.io/Rain-World-Devlog/Pages/060), [p.62](https://candlesign.github.io/Rain-World-Devlog/Pages/062). Lower levels are lit only by fireflies; crypt subregion has distant green lightning `[SNIP]` [wiki](https://rainworld.miraheze.org/wiki/Shaded_Citadel) |
| Shoreline | Cold white-grey sky #c4cccc, grey-green ruins, bottle-green water | Drowned arcades, gears, leaning clawed machine arms | Colossal arms rising from open sea | Yellow-green squiggle weed as the accent | Strong fog; far shapes nearly vanish | Very wide, few objects, scale by emptiness | `[IMG]` [p.63](https://candlesign.github.io/Rain-World-Devlog/Pages/063), [p.64](https://candlesign.github.io/Rain-World-Devlog/Pages/064) |
| Chimney Canopy | Shot in default grey, and in tan #ac8464 with navy | Giant cylinders, X-braced scaffold, pipes | Chimney so wide only its edge fits on screen | Scrub on chimney tops, thin red-pink stalks | Open sky; long soft gradient around each cylinder | "tangled steeplechase" low down, "exposed, sparse platforming" high up | `[IMG]` [p.48](https://candlesign.github.io/Rain-World-Devlog/Pages/048), [p.50](https://candlesign.github.io/Rain-World-Devlog/Pages/050) |
| Sky Islands | Orange sky #ec9c6c, wine-black #3b0729; later softened to dusty pink | Data boxes, dish antennae, ornate pods, twin-pole platforms | Three identical studded boxes in a row; a mast up the middle | Curled desert-like shrubs, blue-violet spiral-frond palms | Warm bloom; Therrien: "refined, brass-hued oasis set on scaffolding high above the clouds" | Up to about 5 values of the same silhouettes | `[IMG]` [p.54](https://candlesign.github.io/Rain-World-Devlog/Pages/054), [p.55](https://candlesign.github.io/Rain-World-Devlog/Pages/055), [p.76](https://candlesign.github.io/Rain-World-Devlog/Pages/076) |
| Farm Arrays ("Linear Farms") | Teal haze #6c8c8c or #4c645c, red-black #080202 | Rail-hung harvesters, corrugated ties, crop beds | Harvesters hanging in a row, some fallen | Coiled red wire-weed, thorn vines, worm grass, bulb crops | Even teal fog, red accent | Row in front, same row faint behind | `[IMG]` [p.66](https://candlesign.github.io/Rain-World-Devlog/Pages/066), [p.67](https://candlesign.github.io/Rain-World-Devlog/Pages/067) |
| The Exterior (Wall, Underhang, Leg) | Parchment sky #b4a484 with indigo-black #0b0116; under-levels brown-black | Giant horizontal cooling rods, screws, dense pipes, huge chains | Wall fills one side; rods stick out into empty sky | Scarce: grass, hanging roots | Wall in shadow, sky bright; pink neon ring below | Strongest left/right imbalance of all shots | `[IMG]` [p.68](https://candlesign.github.io/Rain-World-Devlog/Pages/068); `[TXT]` [style guide](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Architecture-of-Rain-World.md) |
| Subterranean | Warm black #0a0906 with orange sunlit patches | Rounded dirt, buried beams | Cave roof broken open | Root threads, small red plants | "shafts of saturated light shine down, illuminating the walls" | Depth read by lamp falloff | `[IMG]` [p.71](https://candlesign.github.io/Rain-World-Devlog/Pages/071) |
| Five Pebbles | no image seen | "sterile bio-mechanical cells, humming transformer arrays, and dimly lit access shafts" | Rotating gravity chambers | none described | Clean, dim, no rain | no data | `[SNIP]` [wiki](https://rainworld.miraheze.org/wiki/Five_Pebbles_(region)) |

**Downpour** (all `[SNIP]`, no images seen)
- Pipeyard: dense pipes, drills and industrial equipment from deep underground up to the lower sky region; conduits large enough to crawl through; lower part dim and flooded — [wiki](https://rainworld.miraheze.org/wiki/Pipeyard)
- Submerged Superstructure: fallen city ruins; half-flooded tunnels below, blizzard-exposed surface above — [wiki](https://rainworld.miraheze.org/wiki/Submerged_Superstructure/pl)
- Outer Expanse: grand structures overrun by jungle, large trees, some orange-tinted plants, damp; a suspended railway in the far distance in its art — [wiki](https://rainworld.miraheze.org/wiki/Outer_Expanse), [commentary](https://rainworld.miraheze.org/wiki/Developer_Commentary)
- Metropolis: sprawling city of towers and decaying machinery, open rooftops above, dim maze below, day/night cycle — [wiki](https://rainworld.miraheze.org/wiki/Metropolis)
- Waterfront Facility: earlier Shoreline; darker grey sky, dark blue water, more intact buildings — [fan wiki](https://rain-world07.fandom.com/wiki/Waterfront_Facility)
- Undergrowth: rusted drains filled with roots, vines and dense foliage; much less water — [wiki](https://rainworld.miraheze.org/wiki/Undergrowth)
- Silent Construct: collapsed superstructure crushed onto the citadel; harsh cliff faces, jagged beams, sparse cyan flora — [wiki](https://rainworld.miraheze.org/wiki/Silent_Construct)
- The Rot: superstructure overtaken by growth, later calcified cysts — [wiki](https://rainworld.miraheze.org/wiki/The_Rot)
- Rubicon: fire-themed colours, reached through a pit at maximum karma — [wiki](https://rainworld.miraheze.org/wiki/Rubicon)

**The Watcher** (30 new regions per [wiki](https://rainworld.miraheze.org/wiki/Rain_World:_The_Watcher); only these had visual text, all `[SNIP]`)
- Coral Caves: reef-like, vibrant blue — [wiki](https://rainworld.miraheze.org/wiki/Coral_Caves)
- Signal Spires: tall communication towers, hanging platforms, bridges — [wiki](https://rainworld.miraheze.org/wiki/Signal_Spires)
- Stormy Coast: shipping containers and dock remains in constant thunderstorm — [wiki](https://rainworld.miraheze.org/wiki/Stormy_Coast)
- Aether Ridge: mountainous, salty rig, crumbling infrastructure, caverns — [wiki](https://rainworld.miraheze.org/wiki/Aether_Ridge)
- Outer Rim: barren dunes, city at one end, towers half-hidden by dust — [wiki](https://rainworld.miraheze.org/wiki/Outer_Rim)
- The Surface: snow wasteland, ice pools — [wiki](https://rainworld.miraheze.org/wiki/The_Surface)
- Migration Path: desert with weathered facilities, seabed-like ecology below — [wiki](https://rainworld.miraheze.org/wiki/Migration_Path)

### Inferences
- The darkest tone is always tinted, and its hue sits well away from the sky's: grey-blue/plum, orange/wine, tan/navy, teal/red-black, cyan/violet-black. This is measured on the posted shots; it explains why limited palettes still feel rich.
- Lighter, emptier regions (sky, coast, canopy tops) use fewer, larger shapes. Enclosed regions use pockets of light instead.

### Gaps
- No images seen for Five Pebbles, any Downpour region or any Watcher region. Exact fog colours, light and depth use for those are unknown here.
- Most of the 30 Watcher regions had no visual text in search. Names in lists also conflict between sources.

## What is the visual grammar, and can it be quantified?

### Takeaway
Typical daytime frame in the sample: about 40% near-black structure, about 25-30% mid-tone depth, about 33% pale open air; one connected mass spanning most of the frame height; two of four edges framed; under 0.5% of pixels in a contrasting accent. The avatar is about 4% of frame height.

### Cited Findings

**Measured on developer images (my measurements)**
Sample: 37 daytime screenshots from the devlog pages listed above. Unlit and water-dominated shots were left out because a tonal threshold would mean little there. "Near" = darkest 30% of the image's own tonal range; "pale" = brightest 20%.

| Measure | Median | 10th-90th percentile |
|---|---|---|
| Near-black structure, share of frame | 40% | 22-52% |
| Pale open area (sky and faint far fog) | 33% | 15-53% |
| Tallest connected near mass, share of frame height | 100% | 68-100% (35 of 37 are at least 60%) |
| Near share in the bottom third / top third | 55% / 17% | 19-92% / 3-52% |
| Frame edges at least 35% covered by near mass | 2 of 4 | 0-3.4 |
| Left/right difference in near mass | 8 points | 1-25 points (cliff-type rooms 54-72) |
| Isolated near masses with no visible near support | 1 | 0-4 |

Measured on a wider set of 50 images: accent pixels (saturated and far from the dominant hue) have a median of 0.06%, upper quartile 0.5%, maximum 3.5%. Avatar height is 3.9% of the frame (middle half 3.6-4.4%). The accent figure is rough: it misses accents close in hue to the scene and dark or faint ones, and it includes some placeholder magenta. The tallest-mass figure includes walls that frame the shot.

**One raw level file** (developer-posted depth texture, 1400x800) — [Devlog p.54](https://candlesign.github.io/Rain-World-Devlog/Pages/054)
- 23% sky, 77% solid. Of the full frame: layers 0-9 = 59%, layers 10-19 = 4%, layers 20-29 = 14%.
- Within the solids, 20% is sunlit and 80% shade. Tone split: 55% dark, 35% mid, 10% light.
- One room only, and a heavily framed one. Use as an example, not a norm.

**Text support**
- Palette files are lookups: columns are depth 1-30, rows are up-facing, neutral and down-facing surfaces, with separate sun and shade halves and separate normal and pre-rain versions — [Modding docs, palettes](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Custom-Palettes,-Tiles-and-Props.md)
- "darker=closer" as the base reading rule (Jakobsson) — [Devlog p.9](https://candlesign.github.io/Rain-World-Devlog/Pages/009)
- New art goal by Jan 2015: "a much larger impression of scale and weight to the rooms" (Therrien) — [Devlog p.47](https://candlesign.github.io/Rain-World-Devlog/Pages/047)
- "Random machines" are "'padding' around larger and more deliberate machine parts - not necessarily on large areas by themselves" (Jakobsson) — [Devlog p.68](https://candlesign.github.io/Rain-World-Devlog/Pages/068)

**Seen in the images** `[IMG]`
- **Silhouette first.** Near forms are plain dark shapes with fuzzy, chewed edges. Interior detail is a few values above black and only visible up close.
- **Negative space.** Large untouched fields of flat sky. Even crowded rooms keep one clear pocket around the route.
- **Echo in depth.** The strongest device: the same object appears near, mid and far, each step paler and slightly offset. It reads as "there are hundreds of these".
- **Fog.** Far values converge on the sky colour, so the last plane is only a whisper. Usually 3-4 clear planes plus sky.
- **Soft halo.** Large near masses carry a soft gradient at the edge, which separates them from the plane behind.
- **Shadow.** Diagonal cast shadows fall across mid-depth objects and tell you how far apart planes are.
- **Scale.** Objects larger than the frame (a chimney showing one edge) beside ledges two or three avatars wide.
- **Rhythm.** Vertical objects (poles, stacks, stalks) are crossed by few long horizontals (beams, pipes), with slack curves (cables, chains) linking them.
- **Support.** Boxes sit on poles, brackets, braces or chains. Where a near platform floats, the support is usually visible one plane back.
- **Decay order.** Clean module, then chewed edge, then missing or tilted piece, then drips, then growth on top edges, then roots from undersides.
- **Asymmetry.** Repeats are regular in spacing but one is broken, missing, taller or lit differently.
- **Climbables.** Thin, dark, straight lines against pale space. They stay readable because nothing busy sits directly behind them.

### Inferences
- Detail follows a "busy band": densest at the edges of near structure and in the middle distance, quiet in the sky and quiet inside the big dark masses. That is how the scenes are dense yet calm.
- "Rest" has two forms, pale and black. A frame normally has both.

### Gaps
- Figures come from promotional work-in-progress shots, a sample likely biased to attractive open rooms. They are not a census of the shipped game.
- "Depth planes visible" was judged by eye, not measured.

## What separates good custom levels from bad ones?

### Takeaway
Guides agree on: go beyond layer 1, never leave bare clean tiles, hide the grid with curves and props, dress structures the way that region would, and test-render often. No single guide on "good-looking levels" was found.

### Cited Findings
The modding pages below are marked by their own authors as outdated in places, but the art advice stands.
- One layer "can only give us so much detail! This level needs some DEPTH!" Paint a back wall on layer 2, then a far layer 3 — [Region from the ground up](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Making-A-Region-From-The-Ground-Up.md)
- "Slime is your friend": light to medium almost everywhere, so rooms are not "too clean". A black-edge effect forms the outer shadow, applied before the slime for messier borders — [Effect Editor](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Effect-Editor.md)
- Dirt and trash suit natural borders; concrete and large trash suit urban borders; blocky materials are harder to make look good — [Effect Editor](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Effect-Editor.md)
- A few props "break the rather straight geometry" with curved tubes and cables — [Region from the ground up](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Making-A-Region-From-The-Ground-Up.md)
- The Wall guide: attach rods with visible screws and pipes, vary their order, use signs and rubble to break uniform walls, make undersides slimier than tops, anchor chains to beams and never let one end off-screen — [Architecture guide](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/Architecture-of-Rain-World.md)
- Tilt the camera to exaggerate large structures — [Camera Editor](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Camera-Editor.md)
- Editor previews mislead; render test sheets before detailing — [Tile Editor](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io/blob/main/pages/region-development/level-editor/Tile-Editor.md)

### Inferences
Likely signs of a weak level, combining the guides with the developers' own complaints:
- Uniform small detail, no big shape. Clean straight tile edges. Empty background or one flat back wall.
- Floating platforms with no cause. Every element equally bright. Several accents competing.
- Effects at the same strength everywhere, with no gradient from intact to ruined.

### Gaps
- Steam, Reddit and YouTube tutorials were not readable here; search returned no specific critique threads.

## Are there procedural or semi-procedural attempts, or look-alikes?

### Takeaway
The official editor is itself the best precedent: hand-set structure, procedural dressing. I found no tool that generates complete Rain World-style scenes, so the requested app looks like open ground, though this was a light search.

### Cited Findings
- Procedural parts already in the original workflow:
  - Seeded tile offsets so neighbouring chains do not line up, and branching plants that grow in depth, avoid walls and never cross the play layer (3 Nov 2013) — [Devlog p.18](https://candlesign.github.io/Rain-World-Devlog/Pages/018)
  - A material with a paintable "destruction gradient", orderly at one end and chaotic at the other (5 Oct 2015) — [Devlog p.71](https://candlesign.github.io/Rain-World-Devlog/Pages/071)
- Drizzle, a C# port of the original renderer `[SNIP]` — [GitHub](https://github.com/PJB3005/Drizzle); Rained, a newer editor that uses it — [GitHub](https://github.com/pkhead/rained); RWEditor, a JavaScript/HTML remake `[SNIP]` — [GitHub](https://github.com/mevvern/RWEditor)
- Searches for a Rain World-style generator on GitHub, itch.io and Shadertoy returned only generic level generators and recreations of its creature animation.

### Inferences
- A generator should copy the division of labour: plan a few big decisions, then let seeded rules do the dressing.

### Gaps
- Licences of these tools were not checked. Do not reuse their tiles, props or palettes.

## Scene grammar: testable rules for a generator

### Takeaway
Nineteen rules. **All are recommendations**, tuned from the evidence named beside each. "Measured" means the table above. "Frame" means the visible scene at one camera position.

### Cited Findings

| # | Rule | Test | Evidence |
|---|---|---|---|
| 1 | One dominant structure, partly hidden | One connected near mass is at least 60% of frame height, and is cut by a frame edge or overlapped | Measured: 35 of 37 shots; "fewer, bigger machines" (p.9) |
| 2 | Sky/air opening of 15-50% | Pale pixels 15-50%; default 33%; enclosed biomes may go to 8% | Measured 10th-90th percentile 15-53% |
| 3 | Near-black mass of 25-50% | Darkest band 25-50% of frame | Measured 22-52% |
| 4 | Heavier below | Near share in bottom third at least 1.5x top third, unless the biome is "hanging" or "enclosed" | Measured medians 55% vs 17%; enclosed rooms reverse it |
| 5 | Frame it, but not on all sides | 1-3 edges at least 35% covered; 4 only for caves and interiors | Measured median 2 |
| 6 | Three to four readable planes plus sky | Mean brightness of neighbouring planes differs by at least 8% of range; each farther plane is closer to sky colour | Images; "darker=closer" (p.9) |
| 7 | Echo the main motif in depth | Dominant motif appears on at least 2 other planes, offset and paler | Images: Outskirts, Industrial, Sky Islands, Farm Arrays |
| 8 | Everything is held up | Every near object reaches ground, wall, pole, brace or cable; if not, a support is drawn on the next plane back. Zero unexplained floaters | Images; "what is holding it up?" (p.58) |
| 9 | Cables end on something | Both ends attach to a solid or leave the frame well past the edge; sag at least 5% of span | Wall guide on chains; images |
| 10 | Tiny viewer | Reference figure or ledge height 3.5-5% of frame; smallest standing ledge 1.5-4 figures wide | Avatar measured 3.9%. Ledge range judged by eye |
| 11 | Tinted dark, displaced hue | Darkest colour is never pure black; hue at least 45 degrees from sky hue | Sampled palettes in the region table |
| 12 | One accent, very little of it | At most 1 accent hue plus 1 small light colour; 0.1-2% of pixels; hard cap 4% | Measured median 0.06%, max 3.5%; graffiti clash (p.62) |
| 13 | Rest beside detail | At least one quiet area (pale or black) of 10% or more of the frame, unbroken | Images; "clean image of a dirty place" (p.62) |
| 14 | Climbables stay clear | Path elements (poles, ledges) contrast with what is directly behind by at least 25% of range; no busy texture there | Poles fix and "present more" note (p.9) |
| 15 | Damage is a gradient | Erosion strength varies across the scene by at least 3:1, from an intact end to a ruined end | Effect gradients (p.3); destruction gradient (p.71) |
| 16 | Fixed decay order | Pipeline is build, break, erode, drip, grow; growth only on up-facing edges, roots and drips only on down-facing edges | Effect order (p.3); undersides slimier (Wall guide) |
| 17 | Break every repeat | In any row of 3 or more modules, at least one is missing, tilted, broken or differently lit; spacing jitter 3-10% | Images; seeded offsets (p.18) |
| 18 | Skew from the play plane | Parallax and skew are zero at the play plane and grow with distance; default horizon one third from the top; look down for height, up for awe | p.9, p.41, p.67 |
| 19 | Alternate dense and open | In a multi-screen scene, no more than 2 dense screens in a row; insert a quiet transition screen | Dense/transition rooms (p.64) |

**Light add-on (recommendation):** about 20% of solid surface sunlit, 80% shade, one light direction, shadows cast on the plane behind. Evidence: one raw level file (p.54), so treat as a starting value.
**Motion and sound add-on (recommendation):** 2-4 slow loops (cable sway, plant sway, drifting cloud shadow, drips), plus one base ambience and 1-3 spot sounds tied to visible objects. Evidence: ambience design (p.79); cloud shadows quickening before rain — [Devlog p.54](https://candlesign.github.io/Rain-World-Devlog/Pages/054). Loop counts are my judgement.

### Inferences
- A simple quality gate is possible: generate several candidates, score rules 1-6, 11-13 automatically, show only the best. Rules 7-9 and 14-17 are best enforced during construction.

### Gaps
- Thresholds in rules 6, 9, 13, 14, 15 and 17 are design judgement, not measured. Tune them by eye in the app.

## Six original biome concepts

### Takeaway
Original proposals (all `[INF]`, no source). They cover calm, hush, menace, vertigo, abundance and loneliness, using settings I did not find among the game's regions above. Hex values are new starting points, not samples.

### Cited Findings
- None. This section is original design work.

### Inferences

**1. Dye Terraces: melancholy calm**
- Place: stepped hillside of stone vats, drying racks and sagging cloth lines.
- Palette: sky #d9c3c0, mid #8d7f97, dark #1d1a38, accent saffron #e2a02c (cloth and vat stains).
- Shapes: wide shallow steps, round vat rims, long horizontals of fabric. Landmark: a leaning rack tower hung with torn sheets.
- Growth: pale lichen, reed clumps in dead vats. Light: low sun through cloth, casting soft coloured shade.
- Motion and sound: cloth billow, slow drips; flapping, distant water. Space: open, horizontal, stepped.

**2. Index Canyon: claustrophobic hush**
- Place: a gorge whose walls are drawers, tubes and ledges from a vast abandoned filing system.
- Palette: air #b79a66, mid #6a5a3c, dark #10211c, accent mint lamp #8fe3b8.
- Shapes: tight grids of small drawers inside huge plain shelves; brass tube bends. Landmark: a stuck gantry ladder two screens tall.
- Growth: paper pulp turning to shelf fungus, moth clusters. Light: thin overhead slit, few lamps.
- Motion and sound: drifting paper flakes, moths; rustle, a distant pneumatic thump. Space: enclosed, vertical.

**3. Kiln Ward: heat and menace**
- Place: beehive kilns and flues, stacks of unfired pots, collapsed fire doors.
- Palette: glow #c9683a at low level only, mid #4b3a3f, dark #0e1420, accent turquoise glaze #3fc0b4.
- Shapes: domes, tapering flues, stacked cylinders. Landmark: a cracked kiln the height of the frame, ember light inside.
- Growth: ash-coloured moss, glassy drips instead of vines. Light: from below, flickering, long upward shadows.
- Motion and sound: heat shimmer, sparks; low roar, ticking ceramic. Space: enclosed pockets joined by dark gaps.

**4. Bell Ravine: vertigo and awe**
- Place: a foundry built across a deep gorge, enormous cast bells hanging from timber and iron frames.
- Palette: mist #b9c7c4, mid #6f8a86, dark #2a1420, accent raw copper #d9793b on fresh breaks.
- Shapes: flared bells, A-frames, sand moulds, long ropes. Landmark: one bell larger than the frame, only its lip visible.
- Growth: hanging ferns, rope-climbing ivy. Light: pale shaft down the centre. Camera looks down at the top, up at the bottom.
- Motion and sound: tiny pendulum sway, falling grit; long bell overtones in wind. Space: hanging, vertical; support logic is the subject.

**5. Glasshouse Drift: humid, uncanny abundance**
- Place: a field of collapsed iron glasshouses, with plants pressing outward against the panes.
- Palette: haze #d3d79a, mid #7f9464, dark #2b1230, accent coral blossom #f07a5a.
- Shapes: ribbed arches, tilted pane grids, boiler pipes. Landmark: a burst dome with one trunk through the roof.
- Growth: dominant here; broad leaves inside, runners outside. Light: caustic patches and glints from broken glass.
- Motion and sound: condensation drips, leaf tremble; insect buzz, creaking iron. Space: medium, layered through transparency.

**6. Windbreak Steppe: exposed loneliness**
- Place: a grass plain crossed by endless slatted windbreaks and seized rotor frames.
- Palette: sky #e6d9b8, mid #a39c78, dark #14302b, accent vermilion wind-sock #d8412f.
- Shapes: thin verticals, long rhythmic fences, one huge circle. Landmark: a fallen rotor ring half-buried on the horizon.
- Growth: waist-high grass, seed heads. Light: hard low sun, fast cloud shadows.
- Motion and sound: grass waves travelling in depth, drifting seeds; wind whistle through slats. Space: open, horizontal, 50% or more sky.

**Keeping it clear of the game (recommendation):** no slugcat-like white figure, no carved face-pillars, no glowing glyph signs in the game's lettering, no copied tiles or palettes, no region names. Use a neutral original scale figure.

### Gaps
- Distinctness was checked only against regions with descriptions found here. About 23 Watcher regions had no visual description, so an overlap there is possible.
