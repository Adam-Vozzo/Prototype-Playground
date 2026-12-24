# The notes: what every thing in a card means

Inside a card's world people can tap what they see. A short note then appears where the whisper was: the name of the thing, and one line on what it stands for.
The world can be read upright or reversed, so every note has two lines, and there is a second whisper for the reversed card.

One file per card: `src/prototypes/arcana/cards/notes/<id>.ts`. **`major-06.ts` (The Lovers) is the reference**: open it first. The types, with comments, are `Note`, `Spot` and
`CardNotes` in `contracts.ts`.

## What to note
- 6 to 12 per card: everything on Smith's card that carries meaning, and everything a curious person would tap: figure, face or gaze if it matters, what they hold, wear and
  stand on, animals, plants, sky, the way into the distance. Things that only our world has (a snail that crawls, a bird that passes) count too if you can see them well.
- The last one or two are broad: ground, sky, sea. Nearly every tap should land on something.
- People who know tarot will read these. Get the symbolism right: Waite's *Pictorial Key* and the readings of Smith's drawings that are commonly shared. Where a sign has a plain traditional meaning
  (lemniscate, pomegranate, white lily, red rose, salamander, zodiac, Hebrew letters, numbers of things), say it. Never invent an attribution or a history. If a detail has no agreed meaning, say what it does in the picture.
- Check against the scan **and** our world: count things, get colours, left and right, and what is drawn right. The note describes what the person sees on the screen.

## How to write them
- The voice of `cards/deck.ts` (read the card's own entry first; your notes must fit its upright and reversed meanings): plain, warm, specific, a little dry. Someone wise beside you, pointing.
- `name`: what you would call it: "The serpent", "His mismatched boots". At most 26 characters. No name twice on a card.
- `upright` / `reversed`: one or two short sentences, 20–105 characters, better under 90. Say what it stands for, and make it bite. The reversed line is a reading of its own (blocked, overdone, turned inward,
  late, let go), never just the opposite, and it reads the same thing in the same picture.
- `whisper`: at most 58 characters. An image in the world, not an explanation, with something slightly off. A pair with the upright `whisper` in `deck.ts`, not a copy.
- Vary how lines are built. No line of the form "not X but Y" more than once per card; no "symbolises", "represents", "reminds you", "journey", "embrace", "energy"; no predictions. British spelling, ’ “ ”, no dashes as punctuation.
- The same sign on several cards gets different words on each.

## Placing them
`spots` are ellipses that face the viewer, in scene units. **Order matters: the first note under the finger wins**, so small and near things first, broad and far ones last.
1. `node tools/arcana/notes.mjs <id> --out <folder>` draws the world on a phone (390 × 844) with a ruler in px. Look at it.
2. `node tools/arcana/notes.mjs <id> --pick "195,400 120,610"` tells you what is drawn at those px, as a spot to paste (`--t 0.5` for another moment of the loop).
   Give things that move `on: '<part>'`, as it prints it, so that the mark goes with them; for things that stand still the plain `scene` numbers are easier. Radii are in the same units: on most cards 1 unit is about 1.4 px.
3. The first spot carries the mark: put it on the middle of the thing itself (the face of a person, not the air beside them). Add more spots to cover a long or repeated thing. Cover what is seen, roughly: a little too big is better than too small.
4. Run the first command again. It draws every spot, checks lengths and overlaps through the loop, and prints what is really under each mark. Fix every line with a `!`. Then **look at both pictures**: each mark on its thing, at each
   moment, and still sensible looking left and right and on a phone on its side.
Never change a scene file for a note.
