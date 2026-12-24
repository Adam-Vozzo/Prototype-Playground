# Arcana: the brief

A tarot pull that feels like opening an expensive foil pack, then falling into the card.

**Flow.** Say how many cards (1–4) and which deck (full 78 / major arcana) → run a finger along the tops of a
long rack of packs, they ripple and tick under it → stop on one, pull it up and out → it flies to
the middle and *lands* → drag across the top to tear the foil → draw the cards out one by one →
turn each over (some are reversed) → look at a card: drag to tilt it and see real depth, read its meaning
upright or reversed (the card spins round to match) → tap it and the frame rushes past you into that card's
living world, full screen, with sound → touch anything in there to hear what it is and what it stands for →
come back out → "Finish reading" (bottom right), or touch anywhere that isn't a card, for the next pack.

**No buttons for what hands can do.** Tearing, drawing and turning have no buttons and no counters. The pack shows
the way instead: its corner starts to tear and settles back, the waiting card peeks out and sinks in again, a
face-down card rocks. Keyboards and screen readers get the same steps as invisible, labelled controls.

**A world is always the right way up.** A reversed card is turned upright once you are inside, and its line and notes
are the reversed ones. Inside, Return (bottom left) and the card with arrows (bottom right, which swaps between the two) are icons only
and half there until they are touched; the swap says "Upright" or "Reversed" for a moment after a tap.

**One thing at a time.** Going in, the world opens and draws back until it rests. Then its name settles top left, then its line comes,
then a glint on everything that can be touched.

**The card comes first.** On the table the cards stand in the middle of the screen, with a line of words halfway from them to the top.
In the hand the card gets all the height the words leave it: held upright, a phone shows one line of the meaning, and "More" opens the rest.
Where the words stand beside the card, their panel has one height for every card and both ways up; longer text scrolls.
The sound button is on the first screen only, and only half there. The sky behind it all turns, about as fast as the hand of a clock.

**The original is on the back.** Beside "Step inside", "View original artwork" spins the card round to a scan of the 1909 card from the owner's own
deck; "Flip back" turns it again. A tap on the original makes it fill the screen, with nothing left but the word "Back".
The scans are `cards/originals/<id>.webp`, 840 × 1400, and only the one asked for is loaded. Until then the back is our own foil back.

**No card is ever blank for long.** If a world is slow (5 s) or doesn't come, the scan stands in on the front until it does. Lost files are
quietly asked for twice more, again when the network or the app comes back, and whenever someone taps "Try again". The card then says why
in plain words (`flow/trouble.ts`): offline, updated while it was open, or lost on the way. Where a reload is what helps, the button says
so, and the reading is still there afterwards. Every deploy renames the card files, so `scripts/keep-assets.mjs` keeps the old ones on the
site for four days: a page that is already open goes on working.

**Sound.** Major arcana cards ring a small, quiet chime as they are drawn. Insects outdoors come by now and then and leave again: nothing buzzes
all the time.

**Notes.** Every card has about a dozen (`cards/notes/<id>.ts`): the name of a thing, and what it means upright and
reversed, tied to the model it is about. How to write and place them: [`NOTES.md`](NOTES.md).

**Two materials, on purpose.**
1. *Outside the cards* is dark, high-resolution and quiet: a midnight planetarium. Ink-blue black,
   aged gold line-work like an engraved star atlas, bone white, one accent of oxidised verdigris.
   Real constellations drawn in fine gold lines. No purple-pink "AI galaxy" gradients.
2. *Inside the cards* is pixel art with real depth: solid models drawn in two flat tones with thin lines and few
   marks, moving in held poses, set in each card's own Rider-Waite world. One shared style for all 78. See `STYLE.md`.

**The motifs must survive, the drawing may change.** Every symbol on the 1909 card has a
meaning, so each one is present and readable, in a composition that still says "that card" at a glance.
The bar is "polished, expensive, pristine".

**Palette outside:** ink `#070a14`, deep `#0d1526`, gold `#c9a35a`, pale gold `#ecd9a6`,
bone `#efe6d2`, verdigris `#5fa394`, oxblood `#7a2430`.
**Type:** IM Fell English / SC (letterpress, 17th-century) for titles and meanings; Alegreya Sans for
controls. Both self-hosted from `@fontsource/*` (OFL). Latin subset woff2 only.

**Feel.** Everything you touch has weight, resistance and a sound. Springs, not tweens, for things
held in the hand. Haptic ticks (`src/lib/haptics.ts`) at contact moments. Nothing blocks input.

**Rules.** `DESIGN.md` at the repo root applies in full (targets ≥ 40 px, Lucide icons via
`src/lib/icon.ts`, visible labels, focus, busy states, reduced motion, 320 px wide, safe areas).
Everything cleans up on unmount via `signal` or the cleanup function. No network requests at runtime
outside our own bundle.

**Testing.** `tools/arcana` renders cards, worlds and single models in a headless browser (see "Checking your work" in `STYLE.md`).
Add `?debug` to the page's address to drive the flow from a script.
