# Arcana: how the card worlds look, and how to build them

The owner has approved this look. `cards/scenes/swords-12.ts` (Knight of Swords) is the reference for
everything, and `major-09.ts` (The Hermit) and `swords-02.ts` (seated, sea, arms placed by hand) show quiet cards built from `people.ts`: open all three, read them, and hold your card against them. A new card must look like the next page
of the same book.

## What the owner said (binding)
- "I actually really liked the style of the sprite stacking." → pixel art with real depth.
- "Take a look at the game Sable... use that as a bit of art direction and animation direction too."
- "Make sure you don't project Sable's like environment onto all the cards as well. Like, it looks like you're kind of putting him in the Sable Desert, which is not the idea."
- "I think his face looks like kind of silly, so you should fix that. Make sure his armor and stuff matches the visual language of the Knight of Swords and all the other cards when they are put in. Right now he looks a little bubbly and funny."
- "Keep the motifs, but try to use like Sable's level of detail."
- Earlier: "polished and expensive and pristine"; cohesive models with proper depth; never "janky", "cheap", "chopped together"; not "voxely".
- "They have a lot of meaning embedded in them, in all the little details."

**So: the card gives you the place, the people, the clothes, the colours, the symbols and the composition.
Sable gives you only the way of drawing: flat colour, hard light, thin lines, few marks, held poses.**

## The look in ten rules
1. **Match the card at a glance.** Same crop, same horizon height, same size and place of the figure, same sky
   colour, same gesture. Someone who owns the deck must name it in one second from a thumbnail. Compare with the scan on
   every single iteration: this is the mistake everyone makes. (The Knight first had twice the ground the card has, and read as a desert.)
2. **Every motif present and readable**, but redrawn as simply as it can be. If a symbol is too small to
   read at card size, make it bigger or fewer (the Knight's surcoat has three birds, not twenty).
3. **Big flat planes.** A shape gets its form from a few broad facets and two tones, not from bumps. Prefer
   `plate`, `profile`, `prism` and `facet`ed sheets to balls and soft blobs. Hard folds, crisp corners, long tapering curves.
4. **One or two marks per shape, then stop.** Three dark flutes make a shoulder plate. If it looks busy, delete.
5. **Two flat tones.** The engine lights everything lit / shaded with a hard edge. Never paint shading, gradients, texture or noise.
   Painted patches are fine when they are *things* (a stripe, a patch of grass, a pattern).
6. **Nothing cute.** No round eyes, button noses, big heads, chubby hands or smiles drawn as curves. Faces are adult, calm or stern, made
   of a few planes with a dark stroke for the brow, a slit for the eye, a short stroke for the mouth. Use `models/people.ts`.
7. **Colour from the card**, slightly richer and cleaner: 5–7 main colours per scene, big areas calm, one strong accent. Shadows go to
   plum/indigo by themselves. No pure black or white, no neon, no brown mud.
8. **Real depth.** Everything is a solid in space with nothing missing behind it: it is seen from ±28° as a card, and from
   ±40° inside. Stage things at clearly different depths (something near, the figure, a middle ground, a far ground, sky). One thing may break
   the frame (`pop: true`), if it stands in front of the card plane in every pose.
9. **The world goes on.** On a tall phone people see far above and below the card's picture, and they can look around. Fill it with more of the same place,
   never an edge, a floating slab or an empty void.
10. **Tidy.** No speckle, stray pixels, z-fighting, gaps at joints, floating or intersecting things, or lines in the middle of a surface.

## Animation
- `k.hold(n)` with about 8 drawings a second (loop 6 s → 48) and `held(t, n)` for people, animals and cloth. World, camera, water, clouds
  and dust move on smooth `t`. That contrast is the style.
- **One main action per card** that embodies its meaning, with a wind-up, a fast part and a long hold (`keys()`). Then two or three quiet
  secondary motions (cloth, breath, leaves). Then stillness. Calm cards are calm: slow, heavy, few moves.
- Poses first: every held drawing should be a good drawing. Big arcs, clear silhouettes. Overlap: head after chest, cloth after body.
- The loop closes perfectly: only whole numbers of cycles in `tick`, `wave.cycles`, scroll `laps`. Loops are 6–12 s.
- The first moment (t = 0) and most of the loop keep the pose printed on the card.
- Nothing flashes more than three times a second.

## Scale and frame
1 unit ≈ 1.45 cm: a grown person is **120 units**, a horse 110 at the withers. Scenes scale models to fit their composition (the Knight's horse is ×1.42).
+x right, +y up, +z toward the viewer. The card window is **208 wide at z = 0, y from 0 to 341** (366 for the numbered minors 2–10, which have no title). The
card's eye is 760 units in front, at the window's middle. Models stand on y = 0 and face **+z**; animals face **+x**.
**Lay the card out in numbers before you model.** Measure the scan: its picture is 208 units wide, so units per scan pixel = 208 / picture width. Write down
where the head, hands, feet, horizon and main symbols are (x from −104 to 104, y from 0 at the bottom), then place things there. A figure that fills the card is scale 2.4–2.6.
**The horizon.** The eye sits at the window's middle, so far things drift toward y ≈ 170 as they recede. For a low horizon the far land must lie lower and lower: to show at height
`h` from depth `z`, put it at y = 170 − (170 − h) × (760 − z) / 760. (Peaks 330 back that should show at 40: y = −16.)
`k.tilt(0–8)` tips the scene toward the viewer: 0–2 for a low heroic horizon, more to show ground. `k.world({ eye, at, fit, yaw, pitch })` is the camera inside: `fit` is what must stay on screen,
`k.low(60)` is the lowest the eye may go when the card is tipped back, so nobody sees under the ground. Raise it when the ground in front is higher than y = 0 (a bank, a quay); set it to −400 for pictures in the air. Look at every card tipped both ways, `c:0:0:-34` and `c:0:0:34`, and sideways at 34°: that is as far as the hand can turn it.
so choose it for a phone (tall and narrow) first and check wide after.

## Tools (their header comments are the manual; read them)
- `engine/clay.ts` sculpting · `engine/kit.ts` scenes, light, land, water, particles, trails, animation helpers · `engine/color.ts` colour and loopable noise.
- `models/`: `people.ts` (everyone who isn't in plate armour), `knight.ts` (plate armour), `horse.ts`, `beasts.ts`, `nature.ts` (clouds, land forms, plants),
  `places.ts` (architecture, furniture, boats), `regalia.ts` (suit emblems, crowns, instruments, flags). **Use them; don't re-model what exists.** Need a variant? Add an option to the
  model if it is yours, or ask its owner (say who needs what in your report). Something only your card has goes in your scene file.
- **Hands and props:** never guess. `reach(pose, place, 'handR', [x, y, z], { grip })` returns the pose with that hand exactly there, gripping a shaft that runs in the `grip` direction (see `swords-02.ts`); feet too. `level(name, pose, opts, 'handR')` gives parent, place and rotation for something that hangs or stands upright in a fist; `spot(pose, opts, 'handL', …)` tells you
  where a hand is in the scene, so a staff can run through it down to the ground. Keep `POSE` and `PLACE` as constants and pass them to both.
- **Eyes:** `face: { gaze: true }`, then `look(r, name, -1 | 0 | 1)` (or `idle(…, { gaze })`) every frame: to their right, ahead, to their left. A glance acts more than a turn of the head.
- **Pleats:** `pleats: 9–14` on a hanging `skirt`, `8–12` on a `cloak`: crisp folds, each a broad lit face and a narrow one turned away, about 5k triangles for a robe. Without it cloth keeps its loose folds.
- **Knuckles** are drawn on the back of every fist by themselves; don't add your own.
- **Acting:** solve the pose again for every drawing in `tick` with `reach` and show it with `strike(r, name, POSE, now)`. `swords-11.ts` does it with two hands on one sword.
- **Sound:** `layers` are the place, `events` what happens in it. An event with `every: seconds` comes now and then, somewhere around you; one with `at: 0.42` or
  `at: [0.1, 0.6]` (0–1 of the loop) is one clean hit when the picture gets there. Every blow, step, landing or call we **see** gets an `at`. For that there are also `hoof`, `stride`
  (one gallop stride, `pace` = its seconds), `hammer`, `knock` (wood on wood), `thud`, `chain` (iron links let go), `heart` (one lub-dub). A `whoosh` is loudest about 0.4 s after its `at`. Types are listed in `contracts.ts`.
- Paint and shapes are functions of position, so patterns, borders and symbols are painted crisply with `poly()` outlines.
- `turn: 0.25–0.45` on cloth makes it fall into shade sooner, which draws its folds. `shade: 0.4–0.7` on far or pale things keeps their shadows light.
- `ink: 'soft'` outlines a thing in its own colour (clouds, foam); `ink: false` for light and glows. Anything thinner than 1.5 cells of its `res` disappears.
- Lamps: keep them local (radius about the size of the thing they light, power ≤ 0.6), or they bleach the whole figure.
- Light: one clear sun from the upper left or right. `tones`: day, gold, dusk, storm, night, hall. Lamps light in flat rings.
- Distance: `fog` washes far land toward the sky. `land` for all ground; clay for things standing on it.

## Budgets
≤ 250k triangles for the whole card (the bench prints them; the Knight has 234k, including 20 trees and tufts), build ≤ 4 s on this machine. Flat faces are
nearly free since the mesher merges them; curved, wavy or finely painted ones cost. `res`: 1.6–2.6 for heads and hands, 1–1.6 for
bodies, 0.5–1 for props, 0.25–0.5 for sheets, clouds and far things. Use `k.copy` for repeats, `k.again` for a whole sub-tree (`tree.leaves` comes out as `tree2.leaves`; a child whose name doesn't start with the model's comes out as `tree2/leaves`), and `back: false` for things nobody can walk around.

## Checking your work
The bench server runs on port 5199. Don't restart it. `S=/tmp/claude-0/s/716536962901/scratchpad`
- **A card:** `$S/rev.sh <id> [t0 t1 t2 t3]` → `$S/shots/<id>.png`, about 6 s: the original scan, the card at four moments, two tilts, the phone world, looking left and right, the wide
  world and a close-up. Look at it with Read **every time**. Exact frames: `node $S/peek.mjs <id> <out prefix> spec…` (`c:t[:yaw:pitch]` card, `w:W:H:t[:lookx:looky]` world).
- **A model:** `$S/st.sh src/prototypes/arcana/models/<file>.ts --name <exported studio> --at x,y,z --fit w,h --views yaw:pitch,… --cell 460x460 --zoom 2 [--motion 8] --out $S/shots/<name>.png`.
- **The loop:** `$S/go.sh <id> --only world` prints a warning if the seam jumps.
- **The scan, full size:** `$S/ref/png/<id>.png`. Crop and enlarge it to see what is really there (`$S/venv/bin/python` has Pillow).
- `npx tsc --noEmit` must be clean for your files.

Expect 6–10 rounds per card: composition against the scan first, then silhouettes, then colour, then motifs, then motion, then the world beyond the frame. Zoom in on faces and hands.
Be your own harshest critic. The question is never "is it done" but "would someone pay for this deck because of this card".

## House rules
Pure code in models and scenes (they run in a worker): no DOM, no three.js. Compact, readable TypeScript in the style of the files around you, with short comments that say why.
Only touch files you own. Don't commit or push. Temporary files go in your own folder in the scratchpad. Four cores are shared by everyone: one render at a time each, the scripts queue for you. Never stop
servers or browsers you didn't start. Everybody on the cards is dressed, in simple draped cloth where the 1909 drawing has them unclothed (Lovers, Devil, Star, Sun, Judgement, World).
