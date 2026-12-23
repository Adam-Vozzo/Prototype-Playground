# Building a card

Read `STYLE.md` first, then the three finished cards it names (`src/prototypes/arcana/cards/scenes/swords-12.ts`, `major-09.ts`, `swords-02.ts`) and `swords-11.ts` for acting,
then the header comments of `engine/clay.ts`, `engine/kit.ts` and `models/people.ts`.

One scene file per card: `src/prototypes/arcana/cards/scenes/<id>.ts`, default export `defineScene({ loop, build, tick, audio })`. It is picked up by its name.

## Method, per card
1. **Read a scan of the card** at full size, then crop and enlarge the parts that matter: face, hands, props, background. Write down for yourself the
   motifs that carry the meaning, the 5–7 colours, and positions in units (picture = 208 wide, y up from 0). Then the line in `docs/arcana/DIRECTION.md`.
2. **Block it in**: sky, ground, horizon, figures with `POSE`/`PLACE` constants and `reach`/`spot`/`level`, main props. Review. Fix the composition until a thumbnail of your card
   and a thumbnail of the scan match: same crop, same horizon, same size and place of the figure, same direction of gaze, same gesture.
3. **Silhouettes and colour**, then motifs, then the world beyond the frame (above, below, left, right, behind), then the acting, then the sound.
4. **Zoom in** on the faces and hands at 2× or more. Look at both tilts for gaps, floating things, things poking through each other.
5. `npx tsc --noEmit` clean for your file, the bench (see STYLE.md) without a seam warning, budgets met (≤ 250k triangles, most cards need 60–140k; build ≤ 4 s).

## Mistakes already made, so you don't have to
- Horizon too high: far land must lie low (see "The horizon" in STYLE.md). Compare with the scan's horizon every round.
- The face hidden by hair, hood, arm or prop, or turned away more than on the scan. The face is what people look at first: it must be seen and read.
- Props floating beside the hand. Use `reach`, `spot` and `level`; never nudge angles by eye.
- A blade, wand or coin seen edge-on. Turn it about its own shaft until its broad side faces the viewer.
- Lamps bleaching the figure; rays thinner than a cell that vanish; painted edges with ragged pixels (use a separate part instead of paint, or a higher `res`).
- Skin or legs poking through cloth in the action's extreme pose: check that moment too, not only t = 0.
- Thin things that vanish: a box, prism or tube thinner than about one cell (1 / `res`) leaves no trace and no warning. Raise `res`, or use `c.sheet`, `kite`, `tri`.
- Slow stones: floors, steps, platforms and plain walls belong in `c.slab(corner, corner, [nx, ny, nz], paint)`: flat squares, sharp edges, next to no build time. A big rock rarely needs more than
  `res` 0.4–0.5.
- Busy ground. Two or three bands of colour and a few tufts are enough. Big calm areas are what makes it look expensive.
- Same face on everyone. Vary age, hair, skin, brow, build and beard as the scan shows. Women and men should be told apart by build and dress, not by caricature.
- Empty top half on a tall phone: put clouds, branches, a moon, birds, a vault up there if the picture allows it.
- Feet not on the ground, or no shadow under them.
