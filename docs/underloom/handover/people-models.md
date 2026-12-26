# The people's bodies

**What this is.** `people/figure.ts`, `models/*.glb`, one folder each in `tools/underloom/` (`paint.py`, `build.py`), shared parts in `tools/underloom/folk/`. Who they are and what they say: [story.md](story.md) and [../cast.md](../cast.md).

**Where it stands.** All are in, each under 250 kB. Variants: Pim stuck and happy, Madder in four colours, Snell undressing in order, the Three as two or four, Hob as Provost, Oakum's second bowl. Every person, look and act ran in the game without an error; in black at 48 pixels nine people are nine shapes; in the rooms where they stand, faces read against the sky (pale ones burned out in the low sun; there's a cure for that in the skin, and the hero uses it too).

**Mr Snell** wears a second layer, `people/snell-body.ts`, modelled in the game over his own bones; see bosses.md. Changing `Snell/build.py` in head, hands, legs or shirt shows nothing any more; coat, hat, gloves and tape still come from there.

**Gaps.** Farthing had two rounds of pictures, not three. Seen on sheets only, never in their rooms: Pim stuck, Madder's second and third looks, Snell undressing (since filmed at the Fell, 27 December). Not made: Oakum on the bench (nothing uses it), the Three's disguises for their stall. In a test, Pim didn't appear in `crown.loft` nor Quillon in `cards.reading`: perhaps the story's conditions weren't met, nobody has looked. In the town Madder stood behind a chest-high box, and a second purple hat floated over Farthing on the Three (`changes.live.ts`, `hat()`): see [selvage.md](selvage.md) for whether that is mended.

**How to work on it.** `.claude/skills/character-models/SKILL.md` first, then `node tools/underloom/folk/sheet.mjs`. Blender is a Python module: tools/underloom/README.md.
