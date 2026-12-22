# Editor UX: Rain World's level editor, its successors, and touch-first creative tools

**How to read the sources.** This environment's network blocked most sites, so evidence has three confidence levels:
- **[L] Local primary**: I read the file in full or in the cited section. Quotes are verbatim.
- **[S] Search extract**: I saw only a search engine's extract of the page, not the page. Paraphrased, never quoted. Re-check before publishing as fact.
- **[I]**: my inference or recommendation.

Local path shorthands:
- `LINGO/` = `https://github.com/SlimeCubed/drizzle : LingoSource/` ([repo](https://github.com/SlimeCubed/Drizzle)). This is the *community* fork of the official editor source: it has remappable keys the original lacked, but the same screens and default keys.
- `RAINED/` = `https://github.com/pkhead/rained : ` ([repo](https://github.com/pkhead/rained), [manual](https://pkhead.github.io/rained/en/)).
- `WIKI/` = archived Rain World modding wiki, Aug 2022 snapshot ([repo](https://github.com/Rain-World-Modding/Rain-World-Modding.github.io), folder `pages/region-development/`). It is the predecessor of the live [Miraheze wiki](https://rainworldmodding.miraheze.org/wiki/Level_Editor), which I could not open.
- `DEVLOG nnn` = fan archive of the developers' TIGSource devlog ([archive](https://candlesign.github.io/Rain-World-Devlog/Full%20devlog), page URLs are `https://candlesign.github.io/Rain-World-Devlog/Pages/nnn`).

---

## 1. How does the official editor's workflow work, and what hurts?

### Takeaway
It is a set of nine separate full-screen modes reached by number keys, used roughly in order (size, geometry, tiles, effects, light, props, cameras), then a multi-minute blind render. It produces beautiful rooms because authoring is *coarse marks plus procedural dressing*. It hurts because marks and result never appear together, there is no undo, and nearly everything is a memorised key.

### Cited findings

**Structure and order**
- Number keys jump between separate screens: 1 overview, 2 geometry, 3 tiles, 4 cameras, 5 light, 6 room size, 7 effects, 8 props, 9 environment, 0 save. [L] `LINGO/levelOverview.ls:193-245`
- The overview is a hub with buttons for each editor plus "Text Output", "Render Level" and a manual "update preview" button: the thumbnail does not refresh itself. [L] `WIKI/level-editor/Official-Level-Editor.md:17`; screenshot `WIKI/../../assets/regionDevelopment/levelEditor/editorFront.png`
- Recommended order in the community's step-by-step guide: set size, block out layer 1 geometry, test render, paint materials and tiles, render, add layer 2 (back wall), render, layer 3, effects, render, light, props, render, then set palette in the in-game dev tools. [L] `WIKI/Making-A-Region-From-The-Ground-Up.md:74-246`
- Developer Joar Jakobsson's stated model in 2012 was a pipeline: "you first create your level and then you're only able to change its appearance". Going back from tiles to geometry was added later and left invalid tiles to clean up by hand. [L] [DEVLOG 002, 16 Apr 2012](https://candlesign.github.io/Rain-World-Devlog/Pages/002); [DEVLOG 006, 30 Jul 2012](https://candlesign.github.io/Rain-World-Devlog/Pages/006)
- Depth model: 3 work layers. Layer 1 is the collidable foreground, 2 the back wall, 3 distant background. Each splits into 10 sublayers, so 30 depths; props can sit at any of the 30. [L] `RAINED/docs/en/overview.md:2-11`, `RAINED/docs/en/props.md:85`, `RAINED/docs/en/cameras.md:31`
- Camera: each has a warpable quad whose corners set pseudo-3D perspective; the fifth-closest sublayer stays rectangular and deeper ones warp more. [L] `RAINED/docs/en/cameras.md:31`

**The good part: one mark, many outcomes**
- Materials are one coloured dot per cell in the editor, but render as procedurally detailed surfaces (some texture, some edges and corners, some fully generated such as trash and small pipes). [L] `RAINED/docs/en/tiles.md:11-17`
- Effects are painted as a soft density map per effect (pink none, green strong), then drive erosion, slime, plants, wires, chains. Order matters: slime after plants gives slimy plants. [L] `RAINED/docs/en/effects.md:2,53-61`; [DEVLOG 003, 26 Apr 2012](https://candlesign.github.io/Rain-World-Devlog/Pages/003)
- Two effects do most of the look: a black interior fill and a light "slime" erosion used "in virtually every level". [L] `RAINED/docs/en/effects.md:15-17`
- The point of effects, per the developer: "to unify the tiles into one image, and to add an organic feel". [L] [DEVLOG 003](https://candlesign.github.io/Rain-World-Devlog/Pages/003)
- Light is a black-and-white shadow stencil painted over the level plus an angle and distance; it reads as shadows cast by things *behind the camera*. [L] `RAINED/docs/en/light.md:13-20`
- Rope props are physically simulated while a key is held, then frozen. [L] `RAINED/docs/en/props.md:74-75`; `LINGO/propEditor.ls:734`

**The painful part**
- **Memorised keys.** The Lingo source checks about 106 distinct named key actions across the editor; the prop editor alone checks 33. [L] my count of `checkCustomKeybind(#…)` in `LINGO/*.ls`. Examples: props are rotated with Q/E, stretched with Y/G/H/J, skewed by *holding* U/I/O/P per corner, depth-changed by right click. `LINGO/propEditor.ls:213-281, 692-700`; `WIKI/level-editor/Prop-Editor.md:10-32`
- **Same key, different meaning per screen.** E = set default material (tiles), rotate (light, props), pick up camera, switch list (effects). [L] `LINGO/tileEditor.ls:187`, `lightEditor.ls:108`, `cameraEditor.ls:167`, `effectsEditor.ls:109`. View panning needs the numpad with NumLock on. `WIKI/level-editor/Official-Level-Editor.md:30-37`
- **No undo.** The wiki warns "***there is no undo button***", only reload from the last save; the source has no occurrence of "undo". Clear-all is a three-key chord. [L] `WIKI/level-editor/Tile-Editor.md:29`; `LINGO/tileEditor.ls:191`
- **You cannot see what you are making.** "the only way to know what a tile actually looks like is to render the level"; the wiki suggests rendering your own test sheets first. [L] `WIKI/level-editor/Tile-Editor.md:43`. The effects screen shows pink/green squares, not plants (`assets/regionDevelopment/levelEditor/effectEditor.png`).
- **Slow render.** About 7 minutes in 2012, about 10 minutes in 2013. [L] [DEVLOG 002](https://candlesign.github.io/Rain-World-Devlog/Pages/002), [003](https://candlesign.github.io/Rain-World-Devlog/Pages/003), [014](https://candlesign.github.io/Rain-World-Devlog/Pages/014). The UI appears to freeze first. `WIKI/Making-A-Region-From-The-Ground-Up.md:100`. Each effect slows it further, so mistakes get costlier to fix the later you find them. `:200`
- **Speed changes quality.** When one light pass fell from 7 minutes to 15 seconds Jakobsson wrote that faster regeneration "will make the levels better, because it'll feel worth it to regenerate a level even because of smaller flaws". [L] [DEVLOG 004, 7 Jun 2012](https://candlesign.github.io/Rain-World-Devlog/Pages/004)
- **Seeds without control.** The prop editor was built so a designer could place plants, cogs and chains by hand "instead of trying to make the randomization of the Effect Editor hit the right spot by changing the seed over and over". [L] [DEVLOG 047, 11 Jan 2015](https://candlesign.github.io/Rain-World-Devlog/Pages/047)
- **Crash traps**: rendering with no cameras, pressing Space in an empty effects list, tiles left outside a resized room. [L] `WIKI/level-editor/Official-Level-Editor.md:179-192`
- **Judgements.** Wiki: "extremely user unfriendly" (`Official-Level-Editor.md:181`). Jakobsson: "a jumbled mess of horrible UI" ([DEVLOG 057, 16 Apr 2015](https://candlesign.github.io/Rain-World-Devlog/Pages/057)); building the effects UI was "user interface hell" ([003](https://candlesign.github.io/Rain-World-Devlog/Pages/003)). Level designer James Therrien: "*insanely* complex and unintuitive" ([083, 17 May 2016](https://candlesign.github.io/Rain-World-Devlog/Pages/083)) and "horrible tedium and instability" ([093, 26 May 2017](https://candlesign.github.io/Rain-World-Devlog/Pages/093)). [L]

### Inferences
- [I] The thing to copy is the *grammar*: coarse mass, material, painted density of weathering, a few hero props, one light. The thing to throw away is the *staging*: modes, order, blind render.
- [I] The seed complaint is the most useful finding for our app. A global reroll is not control. People need "keep this, change that" plus the ability to place the hero object themselves.

### Gaps
- Could not open the live Miraheze pages, or the Kaeporo/Sacretis videos. The wiki snapshot is from 2022.
- An official *Watcher* editor build was released 21 Nov 2025 [S] ([Steam news](https://store.steampowered.com/news/app/312520/view/610928706380105289)). I found no account of how its UI differs.

---

## 2. What did the successors fix, and what is still hard?

### Takeaway
Successors fixed safety (undo), visibility (see any layer in any mode, real tile graphics) and repetition (autotiles, prefabs, copy/paste). They kept the seven modes, hold-key modifiers and the separate render, so they are better *expert* tools, not beginner tools.

### Cited findings
- **Landscape.** The live wiki calls Rained the most popular by far; Henry's Leditor and RWE+ are listed as no longer maintained; the Community Edition fork gets new features first but is less friendly. [S] [Lediting](https://rainworldmodding.miraheze.org/wiki/Lediting), [Utilities](https://rainworldmodding.miraheze.org/wiki/Utilities_and_Tools). RWE+ repo archived Jan 2026. [S] [RWE+](https://github.com/timofey260/RWE-Plus)
- **Drizzle** ports the renderer to C#. Stated goals: "make renders faster" and "have a better interface". [L] `https://github.com/SlimeCubed/drizzle : README.md:3`. Rained embeds it with a live render preview. `RAINED/docs/en/rendering.md:12-23`
- **Rained's own feature list** leads with "Ease of use", "Undo/redo everything", a "Re-envisioned prop editor", and jokes that "Pressing escape does not crash the program". [L] `RAINED/README.md:16-24`
- **RWE+** added clickable buttons, zoom, any data visible in any editor, previews, undo, clipboard, favourites and search. [L] `RWE-Plus/README.md`, `files/tips.txt`. It still ships about 300 hotkey entries (my count of `files/hotkeys/hotkeys.json`).
- **Direct manipulation of props**: Rained replaced the key-driven prop editor with select, drag, corner scale and rotate handle, "akin to transform tools in other software like Photoshop". [L] `RAINED/docs/en/brief.md:11-14`
- **Autotiles**: drag a *path* or a *rectangle* and the tool chooses straight, corner, junction and cap pieces. [L] `RAINED/docs/en/tiles.md:119-135`
- **"Force geometry"**: hold G and a tile brings the walls it needs with it, instead of refusing to place. [L] `RAINED/docs/en/tiles.md:75`
- **Effect prefabs**: save and reload a named stack of effects with settings. [L] `RAINED/docs/en/effects.md:19-51`
- **Light on a ring**: drag the sun around a circle instead of J/L/I/K. [L] `RAINED/docs/en/light.md:9`
- **Radial menu** for mode switching. [L] `RAINED/docs/en/overview.md:84`
- **Water by dragging** the surface directly in the level. [L] `RAINED/docs/en/env.md:14-17`

**Still hard**
- Seven modes remain. [L] `RAINED/docs/en/overview.md:71-84`
- Preview still differs from result: tile preview "is inaccurate in regards to geometry rendering", the shadow projection is "not entirely accurate", and the real tile graphics are off by default for performance. [L] `RAINED/docs/en/tiles.md:105-117`, `light.md:20`
- Placement can still simply fail: a tile over the wrong geometry turns red and will not place unless you know the F or G modifier. [L] `RAINED/docs/en/tiles.md:64-75`
- Wrong-depth selection is a known annoyance; Rained offers double-click to choose from a list of overlapping props, and a layer filter. [L] `RAINED/docs/en/props.md:23-34`
- Rained's to-do list still includes autosave, undo for level resize, and favourites. [L] `RAINED/TODO.txt` ("Do Sometime", v2.4.0). No "autosave" appears in `src/Rained/*.cs`.
- Leditor lists incomplete undo in props and broken undo for large continuous brushes. [L] `Leditor/Known Issues.txt` ([repo](https://github.com/HenryMarkle/Leditor))
- Set-up needs a desktop, an asset download, and render threads of a little under 1 GB RAM each. [L] `RAINED/docs/en/asset-management.md:2-4`, `rendering.md:45`

### Inferences
- [I] Three successor ideas transfer straight to touch: *path/rect autotiling* (a finger drag is already a path), *force geometry* (never refuse, adapt the world instead), and *drag the sun*.
- [I] Continuous-brush undo is a known trap. Treat one touch-down to touch-up as exactly one undo step.
- [I] "Node views" in the brief most likely means Rained's **Node Indices** overlay for doors and dens (`user-interface.md:83`), which is game logic and irrelevant to us.

### Gaps
- Steam and Reddit threads could not be opened, so user complaints about Rained itself come from its own issue notes, not from a survey of users.

---

## 3. How long does a good room take, and how steep is the curve?

### Takeaway
An expert (the game's own level designer) estimated about three single-screen rooms a day. I found no reliable figure for hobby modders.

### Cited findings
- Therrien, July 2015: "i can probably do 3 solid single-screen rooms in a day", or about two 8-screen rooms, because conceptual effort is roughly the same regardless of size. [L] [DEVLOG 064, 3 Jul 2015](https://candlesign.github.io/Rain-World-Devlog/Pages/064)
- He started after "a brief (2 hour) crash-course" from the tool's author. [L] [DEVLOG 038, 1 Oct 2014](https://candlesign.github.io/Rain-World-Devlog/Pages/038). A second session on "more intricate workings" came about a month later. [DEVLOG 042](https://candlesign.github.io/Rain-World-Devlog/Pages/042)
- Wiki on learning: features and hotkeys are "difficult and quirky to work with at first" but powerful with time. [L] `WIKI/Making-A-Region-From-The-Ground-Up.md:7`
- The live wiki advises trying each sub-editor and making a few throwaway test rooms first. [S] [Lediting](https://rainworldmodding.miraheze.org/wiki/Lediting)

### Inferences
- [I] Three a day means roughly 2 to 3 hours per finished single-screen room for the game's own level designer, assuming a normal working day. Our target of a scene worth sharing in under 5 minutes is therefore a 30x or greater compression, which only works if the generator supplies dressing, light and framing by default.
- [I] Effort is conceptual, not proportional to area. So spend the UI on *composition decisions* (mass, gap, focal point, light) and automate everything proportional to area.

### Gaps
- No modder hours-per-room figure found in several searches. Do not state one.

---

## 4. Which touch-first tools have outstanding UX, and why?

### Takeaway
The best ones share one idea: very few inputs, and a world that answers each input with more than was asked, in context, immediately. Complexity lives in the response, not in the controls.

### Cited findings

| Tool | Pattern to take | Why it works | Source |
| --- | --- | --- | --- |
| **Townscaper** | Only add, remove, pick colour. Neighbours decide whether a block becomes an arch, spire, garden or stairs | Stålberg credits a simple interaction model and a clear division of labour between person and algorithm; no score, because scoring moves attention from the world to the counter | [S] [PC Gamer interview](https://www.pcgamer.com/townscapers-developer-on-how-its-radically-casual-design-is-inspiring-a-new-wave-of-low-stress-builders-to-adapt-the-blueprint/), [Game Developer](https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making); behaviour also at [Wikipedia](https://en.wikipedia.org/wiki/Townscaper) (opened) |
| **Tiny Glade** | Draw a path through a wall and a door appears; widen the path and it becomes an archway | Each combination is a small discovery, reviewers describe it as quietly collaborative. Counter-evidence: the PC Gamer review found it often restrictive because you cannot place your own door | [S] [GamingOnLinux](https://www.gamingonlinux.com/2024/06/tiny-glade-is-a-gorgeous-castle-doodling-game-thats-real-clever-to-relax-with/), [PC Gamer review](https://www.pcgamer.com/games/city-builder/tiny-glade-review/), [PC Gamer discoveries](https://www.pcgamer.com/games/city-builder/tiny-glade-wont-stop-delighting-me-with-new-discoveries/) |
| **Dorfromantik** | Polish the single most repeated action hardest | The team's stated rule: the interaction done most must feel as satisfying as possible; avoid cluttered UI | [S] [Game Developer](https://www.gamedeveloper.com/business/sparking-joy-through-tile-placement-in-idyllic-village-builder-i-dorfromantik-i-) |
| **Silk** | One drag, mirrored and evolving light threads | Beautiful from the first stroke with little effort | [S] [Creative Bloq](https://www.creativebloq.com/art/weave-beautiful-patterns-light-awesome-tool-2132002), [Google Experiments](https://experiments.withgoogle.com/silk) |
| **Sandspiel** | Flat row of named materials, drag to pour, visible undo, posts forkable by link | The goal was something interesting to play with that supports "sharing and forking". Undo is pushed once per touch-down and shown as a button | [L] [repo](https://github.com/MaxBittker/sandspiel) `README.md`, `js/paint.js`, `js/components/ui.js:525-535`; [S] [making-of](https://maxbittker.com/making-sandspiel/) |
| **Orb.Farm** | Add ingredients, then leave it running | Payoff is a stable world you revisit | [S] [Orb.Farm info](https://orb.farm/info/) |
| **Super Mario Maker** | Turn a keyboard-and-mouse dev tool into a touch toy; shake an object to change its kind | Nintendo said moving to touch lowered the hurdle, and drew on Mario Paint's fun in playing with the software itself | [S] [Nintendo World Report](http://www.nintendoworldreport.com/interview/37850/interview-with-takashi-tezuka-on-yoshis-woolly-world-mario-maker), [Game Informer](https://gameinformer.com/b/features/archive/2015/09/07/mario-maker-39-s-makers-on-the-added-super-prefix-mario-paint-and-littlebigplanet.aspx) |
| **Incredibox** | Drag an icon onto a character; it joins in time with the rest | Every choice is already harmonised, so nothing sounds wrong | [S] [Wikipedia](https://en.wikipedia.org/wiki/Incredibox) |
| **Toca Boca World** | Digital toys: everything can be picked up and moved, no goals | Framed by its makers as toys, not games | [S] [Crossplay interview](https://www.crossplay.news/p/toca-boca-gender-norms-and-the-rise) |
| **Terraria mobile** | Offset loupe on hold, plus a short delay before the action fires | Finger hid the blocks. The designer found an offset view of the area under the finger mattered more than magnification | [S] [Making of Terraria mobile, part 3](https://medium.com/@watsonwelch/the-making-of-terraria-mobile-part-3-crafting-a-new-ui-4fb84708c767) |
| **dotpict / Picotap** | Move a cursor away from the finger, press a separate dot button | Finger never covers the pixel; costs a second hand or step | [S] [dotpict listing](https://saasdiscovery.com/dotpict/), [Picotap](https://picotap.app/) |
| **Procreate / Resprite** | Two-finger tap undo, three-finger tap redo, two-finger pan and zoom, quick pinch to fit | De facto standard on touch art apps | [S] [Procreate gestures](https://help.procreate.com/procreate/handbook/interface-gestures/gestures), [Pocket gestures](https://help.procreate.com/pocket/handbook/interface-gestures/gestures), [Resprite quick start](https://resprite.fengeon.com/docs/quick-start) |
| **Monument Valley Panoramic** | Portrait game widened by painting more world, not by cropping | Same scene, different frame | [S] [VGC](https://www.videogameschronicle.com/news/monument-valley-panoramic-collection-pc/) |
| **Dreams (caution)** | Deep, charming, tutorial-led | At least one reviewer reported a steep curve and many hours of learning before making anything | [S] [UnGeek](https://www.ungeek.ph/2020/03/is-dreams-for-the-ps4-worth-getting-if-you-dont-like-making-games/), [Hardcore Gamer](https://hardcoregamer.com/reviews/review-dreams/368452/); the extract did not say which review made which point. [Digital Trends](https://www.digitaltrends.com/gaming/dreams-review/) was gentler |

**Research on this kind of tool**
- *Casual creators* (Compton and Mateas 2015) are tools where enjoying the process outranks productivity or fine control. Named patterns include instant feedback, no blank canvas, limiting actions, entertaining evaluations, **mutant shopping** (browse suggested variants), **chorus line** (many variants shown side by side so differences stand out), **modifying the meaningful** (change big things, not tiny parameters), and saving and sharing or hosted communities. [S] [Paper](https://computationalcreativity.net/iccc2015/proceedings/10_2Compton.pdf); secondary [AIIDE paper](https://ojs.aaai.org/index.php/AIIDE/article/download/36836/38974/40913)
- A 2020 survey of commercial apps sorts them into one-touch creativity, vague creation and mutant shopping. [S] [Petrovskaya et al.](https://eprints.whiterose.ac.uk/id/eprint/160760/1/iccc_final.pdf)
- *10,000 bowls of oatmeal*: outputs can be mathematically unique yet look the same. Aim at least for perceptual *differentiation*, ideally uniqueness. [S] [Compton, "So you want to build a generator"](https://galaxykate0.tumblr.com/post/139774965871/so-you-want-to-build-a-generator)
- *Tanagra*: fix some geometry and the system regenerates the rest around it, fast enough to feel responsive. [S] [ACM](https://dl.acm.org/doi/pdf/10.1145/1822348.1822376), [PCG book chapter](https://antoniosliapis.com/articles/pcgbook_mixedinit.php)
- *Sentient Sketchbook*: work on a low-resolution sketch while the tool shows real-time alternatives to it. The abstraction itself is credited with reducing fatigue. [S] [PCG book chapter 11](https://www.pcgbook.com/chapter11.pdf)
- *Danesh*: a slider's value is only understandable when you can see the *range* of outputs it produces. [S] [Danesh paper](https://research.gold.ac.uk/18951/1/Cook_PCG2016.pdf)

### Inferences
- [I] The Rain World editor and Townscaper sit at opposite ends of one axis: both map coarse cells to rich art, but Townscaper removed the wait and the choices. Our app is that middle point: Townscaper's response with Rain World's layered depth and decay.
- [I] Tiny Glade's criticism matters: automation with no override becomes a cage. Every automatic result needs a way to keep, swap or remove it.

### Gaps
- No usable source on Wilderless or Alchemy. Bad North's generator was non-interactive by its author's account [S] ([Stålberg on X](https://x.com/OskSta/status/1164446843373281280?lang=en)), so it has little to teach about interaction.
- I could not find a verbatim source for "the tool collaborates" as a Stålberg quote. **Do not attribute it to him.**

---

## 5. Touch problems: gestures, occlusion, depth picking, one hand

### Takeaway
One finger makes, two fingers move, one visible Undo. Show an offset loupe only when the target is small. Expose three or four depth bands, never thirty.

### Cited findings
- **Occlusion.** *Shift* (CHI 2007) shows an offset copy of what the finger hides, but only over small targets; users had far lower error on small targets than with bare touch. [S] [Vogel and Baudisch](https://www.patrickbaudisch.com/publications/2007-Vogel-CHI07-Shift.pdf). Terraria mobile reached the same answer in practice (above).
- **Depth access.** *Tumbler* pulls overlapping objects apart into a 3D stack; *Splatter* spreads them out in 2D. Splatter suited quick selection, Tumbler suited reordering, and Tumbler's usability fell above 10 layers. [S] [Ramos et al. 2006](https://www.dgp.toronto.edu/~bonzo/docs/Tumble+SplatAVI06.pdf)
- **Grip.** Hoober's 2013 field study: 49% one-handed, 36% cradled, 15% two-handed; people change grip often. Secondary sources disagree on the sample behind the percentages. [S] [Smashing Magazine](https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/)
- **Bottom sheets.** Usually non-modal when small and modal when expanded; a downward swipe can be captured by the wrong thing, so always include a visible close control. [S] [NN/g](https://www.nngroup.com/articles/bottom-sheet/)
- **Radial menus.** Faster than linear lists once learned, but linear suits menus people must search. [S] [Kurtenbach and Buxton](https://www.billbuxton.com/MMUserLearn.html)
- **Accessibility rules.** WCAG 2.2: dragging needs a single-pointer alternative unless essential (2.5.7); multipoint and path gestures need a simple alternative (2.5.1); targets at least 24 x 24 CSS px (2.5.8). [S] [2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **This repo's own rule** is stricter: 40 px default, 44 to 48 px for frequent controls, visible labels, controls 8 px from edges, one disclosure open at a time. [L] `DESIGN.md` §2 to §5
- **Haptics.** `navigator.vibrate` works in Chrome Android, is absent in iOS Safari, and does nothing in Firefox Android. [L] [MDN compat data](https://www.npmjs.com/package/@mdn/browser-compat-data) v8.1.14. The iOS switch-input trick stopped working from script in iOS 26.5 and now needs a real tap on the control. [S] [flarum issue](https://github.com/flarum/framework/issues/4694), [ios-haptics](https://github.com/tijnjh/ios-haptics)
- **Full screen and rotation.** `requestFullscreen` is iPad-only on iOS, and `screen.orientation.lock` is unsupported on iOS Safari. [L] MDN compat data v8.1.14

### Inferences
- [I] 30 sublayers is three times Tumbler's limit. Three drawable bands plus an automatic far background keeps us well inside it.
- [I] Because orientation cannot be locked on iPhone, the scene must be a world with a movable frame, not a fixed landscape canvas. Portrait must be first class.
- [I] A radial menu is a poor primary control here: labels collide with the finger, and new users must search. A labelled bottom dock wins. A small contextual cluster near a selected object is fine.
- [I] Haptics can only ever be a bonus. Every tick needs a visible twin.

### Gaps
- No study found on scrub-to-pick-depth on phones specifically. Prototype and test it.
- Safari's `getCoalescedEvents` arrived in iOS 18.2 (MDN compat data), so older phones may give coarser strokes; interpolate between points.

---

## 6. Making a procedural tool feel controllable

### Takeaway
Control comes from *stability* (nothing I did not touch changes), *scope* (reroll only here), *keeping* (lock what I like), and *meaningful words* (Overgrown, not density 0.63).

### Cited findings
- **Lock and reroll.** Coolors: press to generate, lock the columns you like, press again and only the rest change. [S] [Coolors help](https://coolors-help.zendesk.com/hc/en-us/articles/360010581980-Generate-a-palette). Tanagra is the same idea for levels.
- **Small choice sets.** Interactive evolution research treats user fatigue as the main limit; suggested fixes include small candidate sets and making browsing optional. [S] [Wikipedia: interactive evolutionary computation](https://en.wikipedia.org/wiki/Interactive_evolutionary_computation), [Quiroz et al.](https://www.cse.unr.edu/~dascalus/CEC2007_Quiroz.pdf)
- **Response times.** About 0.1 s feels like direct manipulation, 1 s keeps flow, 10 s loses attention. [S] [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- **Seed-only control failed Rain World's own team** (DEVLOG 047, section 1).
- **Cheap regeneration raises quality** (DEVLOG 004, section 1).

### Inferences
- [I] **Positional seeds are a UX requirement.** Derive each random choice from (cell, depth, local seed), never from a running sequence, or one new block will reshuffle the entire scene and destroy trust.
- [I] Progressive refinement ladder: ghost under the finger in the same frame; lit silhouette within 100 ms; edge detail, drips and plants settle within 1 s as a small assembling animation; full-quality shadow and depth haze when idle. Input is never blocked.
- [I] Semantic sliders should show their range: a tiny thumbnail at each end, live preview while dragging.

### Gaps
- No controlled study comparing local with global reroll was found.

---

## 7. Sharing and export on phones (as of December 2026)

### Takeaway
PNG, MP4 loop and a self-contained link are all feasible from a static web page on iOS and Android. True animated wallpaper on iPhone is not something a web page can deliver directly.

### Cited findings
Support below is from [MDN browser compat data](https://www.npmjs.com/package/@mdn/browser-compat-data) v8.1.14, dated 17 Dec 2026, read locally [L].

| Capability | iOS Safari | Chrome Android | Firefox Android |
| --- | --- | --- | --- |
| `canvas.captureStream` | 11 | 51 | 43 |
| `MediaRecorder` | 14 | 47 | 25 |
| `VideoEncoder` (WebCodecs) | 16.4 | 94 | no |
| `AudioEncoder` | 26 | 94 | no |
| `navigator.share` with files | 14 | 76 | no |
| `CompressionStream` | 16.4 | 80 | 113 |
| `OffscreenCanvas` with WebGL2 | 17 | 69 | 105 |
| WebGPU (`navigator.gpu`) | 26 | 121 | no |
| `showSaveFilePicker` | no | 132 | no |

- Safari's MediaRecorder originally produced MP4 with H.264 and AAC [S] ([WebKit](https://webkit.org/blog/11353/mediarecorder-api/)); Safari 18.4 added WebM. [S] [WebKit 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/). Ask for MP4 first and feature-detect.
- Mediabunny (npm 1.66.8, Dec 2026) writes MP4 and WebM in the browser and is tree-shakable with no dependencies. [L] package README ([repo](https://github.com/Vanilagy/mediabunny)). `gifenc` 1.0.3 is a small JS GIF encoder. [L] npm metadata
- iPhone wallpapers accept a Live Photo, not a video file, so a converter app is needed. Some Android phones, such as Samsung Galaxy, set video from the gallery; Pixel reportedly needs an app. [S] [epiclivewallpaper guide](https://epiclivewallpaper.com/how-to-set-live-wallpaper)
- Townscaper towns are shareable as a short text string and by link; OBJ export cannot be re-imported. [S] [Steam thread](https://steamcommunity.com/app/1291340/discussions/0/2573194192005167989/)

### Inferences
- [I] Prefer **deterministic frame-by-frame encoding** (WebCodecs plus a muxer) over live recording. It gives a perfect loop, never drops frames on a slow phone, and is independent of screen refresh. Fall back to MediaRecorder where `VideoEncoder` is missing (Firefox Android).
- [I] The scene is a seed plus a stroke list, so a compressed URL fragment can hold it. That gives remixable links with no server or account.
- [I] Offer "Wallpaper" as a correctly cropped still, plus "Loop video" separately. Do not promise "live wallpaper" on iPhone.
- [I] Upscale by whole numbers only, or pixel art blurs after social-app compression.

### Gaps
- Not verified on devices: `captureStream` smoothness on iOS, maximum practical URL length in messaging apps, whether shared MP4 saves straight to Photos. Test on real phones.

---

## Recommended interaction model

**Everything in this section is my recommendation**, built on the evidence above. Numbers marked † are starting values to tune on real phones.

### The promise
*You draw the bones. The world grows itself. Nothing you didn't touch ever changes.*

### The first 10 seconds
1. No menu, title or tutorial. The app opens on a finished, moving scene: haze, drips, a swaying cable, a flickering lamp, layers sliding gently.
2. **Build** is already selected. One caption: "Drag to build". A faint finger trail demonstrates once, then stops.
3. The first drag drops a solid mass that lights itself at once. Within a second its edges wear, moss settles on top, something hangs beneath it.
4. Success test: a first-time user makes a visible change they like within 10 seconds without reading more than three words.

### The first minute
- Five labelled tools are visible. Drawing near existing mass triggers context rules, and the person starts noticing them:
  - two masses with a gap: a cable or walkway spans it
  - an overhang: drips and roots
  - an enclosed pocket: darkness and a small lamp
  - a long horizontal: a pipe run with joints
  - a lit ledge: grass; a ledge at the water line: reeds
- They tap **Back** on the depth control, the scene briefly fans apart, and they draw a distant tower.
- They tap **Again** and see dressing change while their shapes stay put.

### The first 10 minutes
- Drag the sun, raise the water, push *Overgrown* up.
- Tap a lamp and **Keep** it. Tap an ugly pipe and **Remove** it.
- Place two or three hero props by hand.
- Switch to **Look**, watch it, then share a loop or link.

### The five tools (bottom dock, icon plus text label, 48 px or larger)

| Tool | One finger does | Replaces in the original | Options (one small non-modal tray) |
| --- | --- | --- | --- |
| **Build** | Drag adds mass; tap adds one chunk | Geometry, tiles, materials, autotiles | 6 to 8 materials as live swatches; brush size: small, medium, large |
| **Carve** | Drag removes mass; tap punches a window or hole | Air tools, destruction props | Clean or Broken edge |
| **Grow** | Drag paints *where* and *how much*; pausing builds up density | Effects editor | Moss, vines, roots, rust, drips, wires |
| **Place** | Tap drops a prop; drag between two points hangs a rope, pipe or chain that really swings and settles | Prop editor | About 24 to start: lamps, fans, signs, pipes, chains |
| **Mood** | Drag on the scene moves the sun; drag the water line to raise or lower it | Light, environment, palette | Overgrown, Ruined, Wet, Foggy; time of day; rain; palette |

Always present outside the dock: **Undo** and **Redo** (visible buttons), **Again**, **Look**, **Share**.

### Exact gestures

| Input | Result |
| --- | --- |
| One finger, Make mode | Use the current tool. Ghost shows immediately; it commits after 8 px† of travel or 120 ms† with no second finger |
| Second finger lands before commit | Cancel the stroke cleanly and move the camera instead |
| Two-finger drag and pinch | Pan and zoom together |
| Two-finger tap | Undo (a shortcut for the button, never the only way) |
| Quick pinch in | Fit the whole scene |
| Press and hold 350 ms† | Pick up what is under the finger: its material, depth and tool. Shows a name chip |
| Tap an object in Place | Select it: Keep, Swap, Nearer, Farther, Remove |
| One finger, Look mode | Look around: layers slide in parallax. All controls fade; tap to return |

- One touch-down to touch-up is one undo step.
- **Loupe:** only when a chunk is smaller than about 24 px† on screen. An offset circle above the finger, flipping sides near edges, magnified only slightly.
- No edge swipes, no required three-finger gestures, no shake, no double-tap meanings.
- Look mode is also how one-handed users pan with a single thumb.

### How depth is exposed
- A labelled control on the thumb side (mirrored by a left-hand setting), inset at least 8 px: **Front, Middle, Back**. *Far* (sky, distant silhouettes) is automatic and set by Mood.
- **Tap** a band to select it. **Drag** along the control to scrub: the scene tilts and fans into separated sheets, the active sheet at full colour; let go and it folds back.
- While editing Middle or Back, nearer sheets become faint outlines so they never hide the finger's work.
- The ten sublayers inside each band are chosen automatically. "Nearer" and "Farther" on a selected prop are the only manual nudge.
- New marks go to the active band only. Hold-to-pick switches bands for you, which removes most need to use the control.

### Hidden by default
Grid, sublayer numbers, seed values, effect order, full prop library, camera perspective, export settings, palette editing. All sit behind one labelled **More**. Seeds appear only as a copyable code in Share.

### How generation and hand-editing coexist
Store a **recipe**, not pixels: scene seed, ordered strokes, painted densities, placed props, kept items, removal marks, mood values. Pixels are always re-derived.

1. **Your marks are law.** Mass, holes and placed props never move because of a reroll, slider or new stroke.
2. **Dressing is derived** from position-based seeds, so a local change has local effects.
3. **Keep** turns a generated item into yours.
4. **Remove** leaves an invisible "not here" mark, so it does not grow back.
5. **Never refuse.** If a prop needs a wall, make a bracket or a wall. Adapt the world, do not show red.
6. **Again** rerolls dressing in a scope: *Here* (last stroke, default), *This depth*, *Everywhere*. Holding it, or tapping "Show 4", opens four live thumbnails of this scene; tap to preview, tap Use to accept. Browsing is optional and undoable.
7. **Sliders set the baseline; Grow adds or removes locally on top.** Moving a slider never wipes painting.

### States and feedback
- Refinement: ghost same frame, lit silhouette under 100 ms, dressing under 1 s, best-quality light when idle. Never a Render button.
- Every tool shows its live effect in the scene, plus a pressed state. Android adds a light tick; iPhone gets a brighter visual pop instead.
- Undo names what it undid ("Undid Grow: vines").
- Autosave after every stroke; reopen exactly where they left off. A quiet "Saved" appears once, not each time.
- Clear and New are undoable, so no confirmation dialogs.
- Export shows real progress with Cancel, and keeps the scene moving behind it.
- If frame rate drops, thin particles and haze first, never input or stroke detail.

### Orientation and framing
- The world is wider than the screen, about two to three portrait screens. Portrait shows a tall slice you pan; landscape shows more of the same world.
- Framing is a Share decision with live crops: Phone wallpaper, Square, Wide.

### Share
Picture (PNG, whole-number scale), Loop (MP4, 4 to 8 s, seamless), Link (opens the living scene, with **Remix**), Layers (one transparent PNG per band, under More). Use the system share sheet, with download as fallback.

### Accessibility
- Every drag has a tap route: tap chunks to build, tap a band, tap two points to hang a rope, plus and minus beside sliders.
- 48 px main targets, 40 px minimum elsewhere, visible text labels.
- Reduced motion: scene opens still, no parallax tilt, fan-out becomes a cross-fade. A visible **Pause** for ambient motion at all times.
- Depth and selection use outline and label, never colour alone.
- Lightning and flicker off under reduced motion, capped otherwise.
- Sound off until asked, with its own control. Left-hand layout setting. Screen reader announces tool, depth and undo results.

### 10 anti-patterns to avoid

| # | Avoid | Why |
| --- | --- | --- |
| 1 | A Render button or blind preview | The original's biggest cost; fast regeneration improved the work (DEVLOG 004) |
| 2 | A mode per data type, used in sequence | Nine screens, and going back broke things (DEVLOG 006) |
| 3 | An empty canvas at start | Breaks "no blank canvas"; gives the generator nothing to respond to |
| 4 | "Randomise all" as the main control | Rain World's own team built a whole extra editor to escape seed hunting (DEVLOG 047) |
| 5 | Refusing placement or showing red | The successors still do it; needs hidden modifier keys to escape |
| 6 | Exposing 30 depths or a layers panel with eye icons | Usability falls above about 10 layers; the panel is desktop thinking |
| 7 | Gesture-only features | Fails WCAG 2.5.1 and 2.5.7, and nobody discovers them |
| 8 | Any edit that reshuffles untouched areas | Destroys trust in one stroke |
| 9 | Endless variety that all looks the same | The oatmeal problem. Make each material and region change silhouette, not just noise |
| 10 | Automation with no override, or scores and unlocks | Tiny Glade's main criticism; Stålberg's reason for no scoring |

### Checks to write into the build prompt
- A new user makes something they would keep within 60 seconds, unaided.
- Adding one chunk changes no pixel of dressing more than about 4 chunks† away (haze and light excepted). Automate this as a test.
- Kept items survive 50 rerolls and every slider extreme.
- Starting a two-finger pinch 100 times leaves zero stray marks.
- Four variants of one scene are told apart at thumbnail size.
- Works at 360 px wide, one-handed, sound off, reduced motion on.
- Original art, names and vocabulary throughout. Borrow the grammar, not Rain World's assets, creatures, effect names or region identities.

### Gaps in this recommendation
- The fan-out depth scrub is the least proven idea here. Test it first against plain three-button bands; keep the buttons either way.
- WCAG 2.2.2 (pause, stop, hide) supports the Pause control but I could not retrieve its text, so I rely on general knowledge there.
- Thresholds marked † come from judgement, not studies.
