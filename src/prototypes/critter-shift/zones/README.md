# Critter Shift zone art

The six original 1672 × 941 landscapes were generated with the built-in Imagegen tool, then encoded locally as WebP with FFmpeg at quality 92. [The scenery renderer](../scenery.ts) positions the artwork and draws the animated details on a transparent canvas. Each scene has its own phone crop to keep its landmarks visible. Turning off Motion or enabling reduced motion leaves a still scene.

| Zone and saved file | Animated details |
| --- | --- |
| [Dewdrop Dock](dock.webp) | Drifting fireflies, light on the lake, lanterns and chimney smoke |
| [Petal Path](petal.webp) | Tumbling petals and butterflies |
| [Raindrop Port](port.webp) | Sweeping lighthouse beam, diagonal rain and splashes |
| [Honeyhill Town](honey.webp) | Turning windmill sails, drifting pollen and smoke |
| [Snowbell Pass](snow.webp) | Layered snowfall, warm windows and a smoking chimney |
| [Aurora Peak](aurora.webp) | Moving northern lights, twinkling ice and shooting stars |

## Generation prompts

Each prompt consists of the following shared opening, a space and the zone paragraph.

> Generate one full-bleed WIDE 16:9 horizontal pixel-art background for an original cozy kid-friendly creature puzzle game. A gorgeous hand-placed 16-bit RPG environment, utterly charming, clean discrete pixel clusters, large square pixel steps like 400×225 art scaled up nearest-neighbor, limited jewel tones, bold clean silhouettes and atmospheric depth. No people, animals, lettering, signage, borders, UI, tiles, characters, logos, watermark or captions. No collage or multiple panels. Not a realistic painting. A straight-on landscape seen from a low viewpoint. The middle 45 percent will be hidden by a game board, so put the memorable objects in the outer left and right quarters. Make the central area open, spacious and quiet. Keep the upper 15% beautiful, legible, darker and free of bright highlights, distant atmospheric middle ground around the midpoint, near foreground frames the very bottom with dark richly coloured pixels. Do not draw any game board or interface. Weather, critters and moving effects are added by code later.

### [Dewdrop Dock](dock.webp)

> Dewdrop Dock, a sleepy lakeside fishing hamlet just before dawn. Dark midnight blue at zenith to mellow lilac and a ribbon of pink-peach at the low horizon, misty layered indigo hills and lush pine silhouettes. Very calm teal blue water with reflections over the whole lower half. A warmly lit blue-tiled boathouse on wooden stilts at far right, amber lanterns, fishing nets on posts. A rustic little wooden pier enters from the left edge and reaches toward the lake, a moored red rowboat with rope, tiny yellow lily blooms and lily pads and rich near-black reeds at the lower corners. A magical sense of morning stillness.

### [Petal Path](petal.webp)

> Petal Path in a spring orchard, a curved warm cream stone stepping path leads through a sea of pink cherry blossom trees on rolling green hills. A majestic gnarled dark purple tree with cloudlike canopies of pink, coral and rose blossoms arches over the path from the top left, a mossy dark wooden fence runs on the right past a vermilion arch bridge over a bright mint brook. Blue distant hills and pure periwinkle sky with soft block clouds through the center. Warm gentle spring sunshine with pools of light in the grass. Frame both sides and upper corners with dense pink flowering foliage, tiny flowers and petals on the verge. No falling particles.

### [Raindrop Port](port.webp)

> Raindrop Port, a sheltered old seaport on a rainy late afternoon. Deep inky blue grey storm clouds in the top half with a little warm lemon glow at the distant horizon, choppy steel blue water in lower 40%. A tall charming red and white striped lighthouse with one tiny lit golden lamp room on a black rock outcrop on far left, tall enough for the lamp to be against the sky. Stacked slate-roofed white fishermen's houses with amber glowing windows cling to high rocks on the far right. A couple of small moored sailboats tied to wet bollards. Dark wet rocks with little tidepools in the lower corners. A bright turquoise line of breaking waves. Cozy inviting harbor lights in a storm. No rain streaks or beams, they will be animated.

### [Honeyhill Town](honey.webp)

> Honeyhill Town, a golden countryside at late summer golden hour. Dark teal blue and melon sky with sweeping peach clouds, rolling golden striped hills and a small fairytale hillside village cluster of half-timber ochre cottages with red tiled roofs and small chimneys on the far LEFT quarter, a single picturesque tower windmill in the outer right quarter with four wooden sails. Big golden sunflowers and hedgerows in the near lower corners. Beautiful terraced wheat fields, a winding trail to the cottages, slate-blue distant hills, the countryside glows with golden orange light. No water or sea, no sun disk.

A second Imagegen edit of the first Honeyhill image left the hub exposed so the game could turn the sails around it.

> Remove only the four wooden sails (crossing windmill blades) from the windmill in the upper right, leaving a tiny wooden axle hub at the same center location. Carefully fill the area formerly covered with matching sunset clouds, sky, red roof and stone windmill tower. This is a videogame background, we will programmatically add four animated rotating sails. Preserve the exact composition, tower position, all other objects, colors, pixel art, framing and same 16:9 landscape proportions. Do not remove the windmill building! Do not add anything. No text.

### [Snowbell Pass](snow.webp)

> Snowbell Pass. A quiet high alpine cedar forest in deep fresh snow at soft lavender sunset. Huge tall snowy fir trees framing both edges, a tiny inviting wooden A-frame ski chalet with golden glowing windows and firewood on the far left, little stacked stones, a snowman in a red scarf and winter berry shrubs in the lower right. A smooth winding snowy trail crosses the soft blue violet drifts and leads to powder-blue mountain ranges in the distance, a rose-orange strip at the horizon under a moody dark mauve winter sky. Heavy pale ice-blue snow on the layered branches. No visible falling snow, no stars, no aurora.

### [Aurora Peak](aurora.webp)

> Aurora Peak. Magical summit at midnight, extraordinarily dark indigo violet night sky fills the entire upper half, scattered tiny pinprick stars. A soaring fantasy crystalline palace with many blue glowing spires on a high snow-covered cliff at the far right quarter, far left a tall glowing turquoise crystal outcrop with purple facets. Vast high-altitude view over jagged blue peaks and a misty layer of clouds below. A delicate narrow rope bridge between cliffs, purple snow shelves with smaller cyan and lilac crystal clusters and sparkling ice at the bottom. Extraordinary majesty. Keep the sky very dark, open, clear and empty, we will animate the northern lights in code. No moon, no aurora or light beams in this picture.
