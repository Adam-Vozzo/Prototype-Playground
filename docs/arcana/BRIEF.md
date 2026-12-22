# Arcana: the brief everyone works from

A tarot pull that feels like opening an expensive foil pack, then falling into the card.

**Flow.** Choose pack size (1–4) and deck (full 78 / major arcana) → run a finger along the tops of a
long rack of packs, they ripple and tick under it → stop on one, pull it up and out → it flies to
the middle and *lands* → drag across the top to tear the foil → draw the cards out one by one →
turn each over (some are reversed) → look at a card: drag to tilt it and see real depth, read or hide
its meaning → tap it and the frame rushes past you into that card's living world, full screen, with
sound → come back out.

**Two materials, on purpose.**
1. *Outside the cards* is dark, high-resolution and quiet: a midnight planetarium. Ink-blue black,
   aged gold line-work like an engraved star atlas, bone white, one accent of oxidised verdigris.
   Real constellations drawn in fine gold lines. No purple-pink "AI galaxy" gradients.
2. *Inside the cards* is a jeweller's miniature of Pamela Colman Smith's deck: fully modelled solids in
   very fine voxels, lit like a small stage, one shared style for all 78. See `STYLE.md`.

**The motifs must survive, the drawing may change (owner's rule).** Every symbol on the 1909 card has a
meaning, so each one is present and readable, in a composition that still says "that card" at a glance.
How it is modelled, coloured and lit is ours, and should be finer than the print. The owner rejected cut-out
scan layers as "janky" and "chopped together"; the bar is "polished, expensive, pristine".
The children in The Sun and Judgement wear a simple cloth.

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

**Testing here.** There is no GPU: Chromium + Playwright are preinstalled (`require('playwright')`)
and WebGL runs on SwiftShader, slowly. The machine has 4 cores shared by several agents: use
390×844 at deviceScaleFactor 1, one browser at a time, close it when done, and never `pkill` browsers
or servers you did not start. Start your own Vite dev server on your own port with
`npx vite --port <port> --strictPort`. Temporary files go in your scratchpad folder, not the repo.
Do not commit or push; the lead does that. Only edit files you own.
