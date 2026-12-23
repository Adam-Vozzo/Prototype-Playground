# Building a batch of cards

You are building card worlds for a premium tarot app. Read `docs/arcana/STYLE.md` completely first, then the three finished cards it names
(`src/prototypes/arcana/cards/scenes/swords-12.ts`, `major-09.ts`, `swords-02.ts`) and `swords-11.ts` for acting, then the header comments of `engine/clay.ts`, `engine/kit.ts` and
`models/people.ts`. Look at the finished cards' sheets in `$S/shots/` (`swords-12.png`, `major-09.png`, `swords-02.png`, `swords-11.png`) with Read, so you know the bar.

One scene file per card: `src/prototypes/arcana/cards/scenes/<id>.ts`, default export `defineScene({ loop, build, tick, audio })`. It is picked up by its name.

## Method, per card
1. **Read the scan** at full size (`$S/ref/png/<id>.png`), then crop and enlarge the parts that matter: face, hands, props, background. Write down for yourself the
   motifs that carry the meaning, the 5–7 colours, and positions in units (picture = 208 wide, y up from 0). Then the line in `docs/arcana/DIRECTION.md`.
2. **Block it in**: sky, ground, horizon, figures with `POSE`/`PLACE` constants and `reach`/`spot`/`level`, main props. Review. Fix the composition until a thumbnail of your card
   and a thumbnail of the scan match: same crop, same horizon, same size and place of the figure, same direction of gaze, same gesture.
3. **Silhouettes and colour**, then motifs, then the world beyond the frame (above, below, left, right, behind), then the acting, then the sound.
4. **Zoom in** on the faces and hands at 2× or more. Look at both tilts for gaps, floating things, things poking through each other.
5. `npx tsc --noEmit` clean for your file, `$S/go.sh <id> --only world` without a seam warning, budgets met (≤ 250k triangles, most cards need 60–140k; build ≤ 4 s).

## Mistakes already made, so you don't have to
- Horizon too high: far land must lie low (see "The horizon" in STYLE.md). Compare with the scan's horizon every round.
- The face hidden by hair, hood, arm or prop, or turned away more than on the scan. The face is what people look at first: it must be seen and read.
- Props floating beside the hand. Use `reach`, `spot` and `level`; never nudge angles by eye.
- A blade, wand or coin seen edge-on. Turn it about its own shaft until its broad side faces the viewer.
- Lamps bleaching the figure; rays thinner than a cell that vanish; painted edges with ragged pixels (use a separate part instead of paint, or a higher `res`).
- Skin or legs poking through cloth in the action's extreme pose: check that moment too, not only t = 0.
- Thin things that vanish: a box, prism or tube thinner than about one cell (1 / `res`) leaves no trace and no warning. Raise `res`, or use `c.sheet`, `kite`, `tri`.
- Slow stones: floors, steps, platforms and plain walls belong in `c.slab(corner, corner, [nx, ny, nz], paint)`: flat squares, sharp edges, next to no build time. A big rock rarely needs more than
  `res` 0.4–0.5. `node $S/partms.mjs <id>` lists the slowest parts of a card.
- Busy ground. Two or three bands of colour and a few tufts are enough. Big calm areas are what makes it look expensive.
- Same face on everyone. Vary age, hair, skin, brow, build and beard as the scan shows. Women and men should be told apart by build and dress, not by caricature.
- Empty top half on a tall phone: put clouds, branches, a moon, birds, a vault up there if the picture allows it.
- Feet not on the ground, or no shadow under them.

## Working together
- You own only your own scene files and your folder in the scratchpad (`$S/<your folder>/`). `people.ts`, `engine/` and the finished cards belong to the lead; the other `models/`
  files are being extended by library agents, and their functions may still improve while you work: use what is exported, read the options in the source.
- Missing something in a shared file? Build around it in your scene, or, if it truly blocks you, send `main` a short message with exactly what you need, and go on with the next card.
- Wrong or ugly result from a shared function? Tell `main` in your report with a picture. Don't edit it.
- Renders are queued for everyone (four cores): one at a time each, no loops over many renders, no extra servers. Don't stop servers or browsers. Don't commit or push.

## Reporting
Make a board of your cards with `$S/venv/bin/python $S/board.py $S/<your folder>/board.png <id> <id> …` (scan, card, later moment, tilt, two phone views), look at it yourself, and fix what
you'd be embarrassed by. Then end your turn with a short report: the board's path, one line per card (what the action is, triangles, build time, what you are least happy with), and
problems in shared code. The lead reviews and sends feedback; you iterate until it's approved, then get your next cards.
