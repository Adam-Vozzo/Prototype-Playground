# Arcana: how the worlds look and how to build them

> **Superseded.** The owner tried this voxel look and turned it down: it isn't what they mean by sprite
> stacking. Kept only as a record until the new direction is agreed. Don't build new cards from it.

This replaces every earlier note about cutting pictures out of scans. Nothing comes from the scans now.
They are only references for what is on each card, where it sits and why it matters.

## The look
**A jeweller's miniature of Pamela Colman Smith's deck.** Every figure, animal, cloud and building is a
fully modelled solid, cut into very fine voxels, lit like a small stage. You can turn it all the way round.
Think carved ivory, enamel, lacquer and gold leaf. The owner's words: "polished, expensive, pristine",
"cohesive models", "proper depth". What was rejected: "janky", "cheap", "chopped together", gaps when tilted.

- **Shapes:** elegant and simplified. Long clean curves, clear silhouettes, large folds that read from afar,
  few small details but each one crisp and deliberate. Nothing lumpy, blobby or made of visible balls and sticks.
  Melt muscles and joints together with `soft`. Break up every big plain area with form, trim or pattern.
- **Colour:** two or three rich main colours per object plus gold or bone. Jewel tones, slightly muted. Take them
  from `R` in `engine/color.ts` (index 2 is the main tone). Colour on the model is flat or gently varied; light does
  the shading, so never paint shadows. No pure white or black, no neon, no random noise speckle.
- **Trim:** hems, borders, buckles, crowns, harness in real `metal` gold. That's where "expensive" comes from.
- **Faces:** calm, a little stylised, like porcelain dolls or netsuke. Head about 1/7 of the height. A modelled brow,
  nose, cheeks, lips and chin. Eyes are small painted almonds with a dark lash line, never big round cartoon eyes.
- **Meaning first:** every symbol on the card must be there and be readable. You may redraw it more beautifully.

## Scale
1 unit ≈ 1.45 cm. A grown person is **120 units** tall, a horse 110 at the withers. The card window is 208 wide,
341 tall at z = 0 (366 tall for numbered minors). Scenes scale models to fit their composition.
+x right, +y up, +z toward the viewer. A model stands on y = 0, centred on x = z = 0, and **faces +z** (animals face **+x**).

## Tools
- `engine/clay.ts` is the sculpting kit (read its header and method comments, they are the manual): `ball limb tube box lathe
  prism ring hill sheet shape`, with `soft cut tint metal gloss glow at mirror`. Paint can be a colour or a function
  of position, so patterns, stripes and embroidery are painted in the paint function. `sheet` is for cloth, wings, petals, scrolls.
- `engine/kit.ts`: `k.clay(name, { at, rot, parent, res, soft, crisp, wave, ... }, c => …)` makes a part, `k.pivot` a joint,
  `k.copy` a cheap repeat, `k.land` ground, `k.water`, `k.particles`, `k.lamp`, `k.sky`, `k.light`.
  Animation happens in `tick(r, t)`, t = 0…1, and **must close perfectly**: only whole numbers of cycles.
- A model file is `src/prototypes/arcana/models/<name>.ts`. It exports a function that adds the model to a Kit under a
  name prefix (`horse(k, 'h', opts)`), an animate function for `tick` (`rideHorse(r, 'h', t, …)`) and a `studio` scene for the turntable.
  Pure code only (it runs in a worker): no DOM, no three.js.
- Joints: hide the seam. Overlap parts well past the joint with a ball at the pivot, same colour on both sides, and give
  all parts of one creature the same `group` so no line is drawn between them. Check the extremes of every movement.
- `wave` bends a part along its length (tails, manes, plumes, capes, flags). It is the cheapest beautiful motion there is.

## Budgets
Whole card ≤ 220k faces and ≤ 1.5 s to build. A hero figure 35–55k, horse 45–60k, a prop 2–8k, background things ≤ 5k each.
The studio prints faces and milliseconds. Use `res` 1.6–2 for heroes and faces, 1–1.3 for props, 0.4–0.7 far away.
Use `cull` for sides nobody sees, and `copy` for repeats. Finer light means more faces: `soft: 3, crisp: 0` on clouds and land.

## Checking your work (required)
`node tools/arcana/studio.mjs src/prototypes/arcana/models/<name>.ts [--at x,y,z --fit w,h --views yaw:pitch,… --cell WxH --zoom 1 --cols n --motion n] --out <png>`
renders a turntable (the bench server on port 5199 is already running; don't restart it). `--motion 8` gives a strip through the loop
seen from the first view. **Look at the image with Read every time** and compare with the reference card in
`a scan of the original card` for design and with the world's best miniatures for quality.
Iterate at least five or six times: silhouette first (does it read in one second?), then proportions, then form, then trim, then motion.
Zoom in on heads and hands. Be your own harshest critic; "good for voxels" is not the bar.
Run `npx tsc --noEmit` before handing in. Don't touch files you don't own. Don't commit. The machine has 4 cores shared by several people.
