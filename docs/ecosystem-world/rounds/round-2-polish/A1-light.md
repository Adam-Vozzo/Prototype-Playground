# Round 2 polish: A1, the light

You own `src/prototypes/ebblight/light/**`, `gfx/**`, `water/**` and `bake/materials.ts`.

Read `RULINGS.md` R15 (new, written from round 2's captures), R12 "Look", R13's "Food light does
not grow in step with food", and `ART_BIBLE.md`'s two rules and its section 13. Open, at 4x, with
the Read tool: `refs/ref-2-cistern-hightide@4x.png`, `refs/ref-7*` (the tide strip), `refs/ref-6*`,
and round 2's `captures/round-2/compare-ref2-r12.png`, `compare-ref1-r11.png`, `map-high@2x.png`
(or `map-high.png`) and `updates/round-2/I2-captures-r12-flood-round-1-and-round-2.png`.

The picture's biggest fault, in the lead's words: at flood and high tide, machines throw green
blobs over water, piers and far halls, and r12 at flood is darker and muddier than ref-2 and than
round 1. The rubric mostly passes these stills. You are fixing what the eye sees.

Deliver, in this order:

1. **R15.** Every owner's pool is cut at the line as the organ's already is. Under the line: no
   pool and no wash; an emitter is its own pixels plus a 1 px halo of lit water; a colony tints
   only its own solid within 3 px; no far layer takes any light. Above the line nothing changes.
2. **r12 at t 84 beside ref-2.** Find out why the engine's flood water is darker than ref-2's and
   than round 1's (the depth origin P1 added is the first suspect: a body whose level is above the
   visible line makes every column deep) and make the bands read as the reference paints them:
   bright top band under the line, stepped bands below, dark piers as silhouettes, the far
   colonnade as light between them. The wet rule (`eblib.wet_water`, `tank_steps`) is the spec.
3. **Food light does not grow in step with food** (R13): above the line, a group's gain and reach
   rise more slowly than its pixel count, and a string hung by a machine does not stretch or dim
   the machine's pool (`emittersOf()`), so rooms can carry 0.5 % of emitters without a wash and
   without breaking the limit above L* 70.
4. The still-water mirror in r10's header tank (round 1's AD8: dashes and the slipping wall all
   the way down). The 1 px column of lit water at x 0 in r11 at mid flood.
5. A sprouted colony's light group is solved when it is painted (`LightBaker.resolve`; the painter
   is the next builder's), so `eco.sproutsLit` is true only for a sprout that shines.

Checks: before and after stills of all 12 rooms at low, t 84 and high (`capture.mjs`, your own
`--name`), the five compare sheets, `measure.py` on all of them with pass and fail counts per
check before and after (the emitter and mid-band counts will move: say how and why; a still that
loses a check because a wash is gone is acceptable only if its reference frame scores the same
way); frozen flicker still 0 in r11, r02, r20, r00; lights-off stills still show a building; the
soak for seed 1 still passes (the sim reads baked light, so hashes will move: record them);
`npx tsc --noEmit`, lint-sim. Judge r12 at t 84 against ref-2 at 4x with your own eyes, side by
side, and say plainly what still differs.

Evidence: working files in `captures/round-2/A1-light/`; at most two images to
`updates/round-2/` named `A1-light-*.png` (before and after pairs, under 300 KB each).
