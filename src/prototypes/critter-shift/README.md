# Critter Shift

Swipe the board to bring two critters with the same number together. They merge into one critter worth twice as much on the board. Each new arrival has a 90% chance of being a 2 and a 10% chance of being a 4, even at Aurora Peak. Fill the star bar to flip the board and travel to the next stop.

## Play

Open **Critter Shift** in Prototype Playground at `#/critter-shift`. Run `npm run dev` at the repository root for the local library.

- Choose **Play Adventure** for unlimited moves or **Play Challenge** for a move limit. The first visit includes two practice swipes. Follow the hand to match a pair, then try a match with a gold badge. **How to play** repeats the lesson without changing your saved board.
- On the **World map**, tap an unlocked stop and choose **Go!** or **Continue**. **Farthest** jumps to the newest stop. Tap the zone name above the board to return to the map. The title screen remembers the last board played in each mode.
- Swipe, drag or use the arrow keys or WASD. Turn on direction buttons under **Settings → Arrows**.
- Each match gives one XP to the species you paired and one XP to the species you made. Watch the XP bar below the board fill. XP carries across stops and modes.
- A pair of level 1 Spriggles earns one star. Each evolution **triples** that species’ pair reward in every direction. A level 12 Spriggle pair earns 177,147 stars.
- Open **Critters** or tap a critter on the board. The highlighted **Now** portrait shows its current form. Swipe right on the portraits to revisit every earlier form and its star reward per pair. You can also drag, scroll, use the side buttons or focus the row and press the arrow keys, Home or End. You get a peek at the next form until you reach level 12. Browsing leaves your critter and its XP unchanged.
- Merge a critter wearing a gold badge to earn the stars on the badge. At the first five stops, badges belong to marked squares. At Aurora Peak, new arrivals carry badges until the next match. Tap the symbol beside the meter to see the zone rule and last match’s rewards.
- **Challenge** gives 205 moves to earn 2,500 stars at Dewdrop Dock and 475 moves to earn 62,000,000 stars at Aurora Peak. Blocked swipes cost nothing.
- When the board fills with no possible match, **Make room** keeps the eight biggest tiles and any remaining Challenge moves. It costs up to 2% of the zone goal, rounded up. The price appears before you pay. On a cleared board, only stars above the goal can be spent.
- The winning match starts a short celebration. The board then flips into the next zone in the same mode. Both boards save before the celebration and one swipe can carry into the next board. At Aurora Peak or when revisiting a completed board, you can keep playing. Turning Motion off makes the swap instant.
- **Settings** or **Esc** opens scores, sound, music, motion and restart options. Restarting replaces only this zone’s board in this mode. The game respects the system’s reduced motion setting.

## Saved games

The browser storage key stays `critter-shift/v1`. The [journal](journal.ts) now writes version 4. The library and offline file may have separate saves. If storage is blocked, progress lasts for the life of the open page.

- A fresh zone always opens with a match available in every direction. If you return to another zone where the board was stuck, two tiles switch places to make a pair. No stars or moves are spent. In the rare case that all 16 tiles differ, the smallest tile leaves. Travelling to an expired Challenge starts a fresh attempt. **Continue** on the title screen resumes the saved game exactly, even on a loss.
- Versions 2 and 3 keep discoveries, unlocked stops, settings, records and boards in both modes. Partly filled star meters keep their share of the new goal, rounded down. Completed boards keep every star above the old goal. Version 2 also scales remaining Challenge moves and converts XP to the version 3 scale. Version 3 XP carries over directly. The new thresholds determine each form.
- Saves from before the world map keep the board and unlocked places. Goal progress converts to stars, and the old points record is stored separately.
- Older saves keep high tiles already on the board. A queued arrival above 4 becomes a 2. The game recalculates fixed badges for the new squares and drops the old color overrides.

## Build and test

From the repository root with Node 22.18+ and installed project dependencies, run

```sh
node --test scripts/test-critter-shift*.mjs
npm run build
node scripts/build-critter-shift.mjs
```

Open `critter-shift.local/Critter-Shift.html` directly for a portable copy with the fonts, images and audio embedded. The output directory is ignored by Git.

For a quick tour, run `node scripts/build-critter-shift.mjs --tour` and open `critter-shift.local/Critter-Shift-Tour.html`. Tap Spriggle below the board to browse its first nine forms. Close Critters, swipe left at Snowbell Pass to see Spriggle reach level 10, then up to cross into Aurora Peak. The tour uses a temporary save that resets on reload and leaves your game untouched.

Tests cover movement, rescues, artwork, rewards across all 132 forms, migration and 60 seeded journeys. [Game design, research and balance checks](../../../docs/critter-shift-research.md) include simulated pacing, zone bonuses and XP thresholds. The engine, scoring and journal modules run independently of browser APIs.

## Artwork and audio

- [creatures.ts](creatures.ts) holds the 32-pixel hatchlings and species palettes. Every evolution uses its hatchling’s animated eyes, mouth and shading from [poses.ts](poses.ts). New features are drawn pixel by pixel in [grove.ts](grove.ts), [river.ts](river.ts), [meadow.ts](meadow.ts) and [sky.ts](sky.ts). [pixel-art.ts](pixel-art.ts) layers the drawings. [morphology.ts](morphology.ts) draws every stage and pose in the same 42-pixel square. This leaves space around the hatchling for new features, and a growing wing never makes the face smaller. The [art tests](../../../scripts/test-critter-shift-art.mjs) compare all four poses at each level to catch any drop in size. They also check that the resting form gains detail and its outline changes. [board.ts](board.ts) handles arrivals, directional movement and merge effects. The wordmark lives in [art.ts](art.ts).
- Each zone has its own [illustrated backdrop](zones/README.md) in `zones/*.webp`, animated by [scenery.ts](scenery.ts). The world map lives in [atlas.ts](atlas.ts). [frame.ts](frame.ts) draws the six pixel-art board frames to fit the screen. The original [lake backdrop](lake.png) was generated with the built-in Imagegen tool using the prompt below.
- [Moonrise](moonrise.mp3) is a 48-second original instrumental generated with Sound for this game and encoded to MP3. Effects use short Web Audio envelopes. Music starts switched off.
- The Latin subsets of Jersey 10 and Nunito are bundled locally under their [Jersey 10](jersey-LICENSE.txt) and [Nunito](nunito-LICENSE.txt) licenses. Controls use the project's Lucide helper.

<details>
<summary>Lake background prompt</summary>

A stunning full-bleed 16:9 wide landscape environmental backdrop for a cozy premium 16-bit pixel art monster collecting puzzle game. Entire screen filled with a serene magical ALPINE LAKE at blue hour. Pixel-by-pixel illustrated, discrete visible chunky square pixel clusters, stepped edges, reduced palette, confident graphic pixel shapes as if made at 480x270 and enlarged with nearest neighbor. Visually extraordinary, dreamy and tranquil.
Upper half a deep rich midnight ultramarine to periwinkle indigo dusk sky with little pinprick stars, a few cross-shaped sparkling stars, one bright pale yellow pixel crescent moon up high at x=13% y=19% on the far left, long bands of luminous purple clouds with salmon pink light on their undersides and a golden peach-pink last glow thinly on the horizon. Distant layers of jagged lavender and purple mountains receding into atmospheric mist at mid-height. Peaceful deep blue water of lake, with slender horizontal reflections of pink clouds and moonlight. Frame the far left and far right edges with layered tall dark blue spruce silhouettes on rocky, grassy banks. Bottom edge deep dark teal shrubs, pixel wildflowers, scattered golden fireflies and a few red mushrooms catching a little rim light. At the far RIGHT near x=91% y=66% one VERY small cozy pixel wood cottage with teal slate roof, chimney, golden windows and their amber reflections on the lake. Very clear silhouettes, stillness, negative space, gorgeous rich color and contrast. Center of image is simple open sky, distant mountain silhouettes, open water. Most decoration at edges as a game board will obscure the center. NO text, NO UI, no game board, no creatures or people, no watermark, no borders. No smooth modern digital painting, no blurry airbrushing, no fine noise. Wide horizontal aspect.

</details>
