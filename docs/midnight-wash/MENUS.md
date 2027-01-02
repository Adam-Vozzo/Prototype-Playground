# The menus

One look for every page, in `ui/kit.ts` and `ui/kit.css`. Use what's there before making anything new; if a page needs
something new, put it in the kit so the next page has it too.

## Three materials

- **Ink is where you are.** Night-blue ink laid over one side of the picture (left; from the bottom on glass held
  upright), with cream words on it: the page's name, its menu, its settings, its numbers. `inked(cls, panel, rest)`.
- **Paper is what you can have.** Cards, on or beside the ink: your car, a part, a price. `card()`, `offer()`.
  Cream, 11 px corners, one shadow. No torn edges, no tape, no tilt. `offer()` stands upright when there's room to compare
  a few (rewards, the rest area) and lies down as a row (`is-row`) in a long list (upgrades).
- **Red is the one thing to press next.** A single pull of red paint a page. In a menu it travels with the focus.
  Everything else is a line of the menu, a plate with a hairline (`button` slip or bare) or a card.

The picture behind is part of the page. Never cover it all, and never dim it evenly to hide it: on the title, in the
garage and in a rest area it's the best thing on the glass.

## Cars

Never a drawing of a car on a page. Yours is the real one: in the scene behind (garage, rest area, title), or a photograph
taken that moment with `d.shot(w, h)` in an `el('mw-shot', …)`, so its dents, paint and fitted parts are what you have.
Anybody else's, and cars you haven't got, are portraits painted by the same engine: `portrait(car, paint, width)` and
`rivalPortrait(id, width)` in `ui/portraits.ts`, with `{ shade: true }` for one you haven't met. After changing a car, a
paint or the painter, repaint them with `node scripts/midnight-wash/portraits.mjs`.
The small car in the corner while driving is a gauge, and stays a drawing.

## Rules

- Words: page names in `heading()` (34 px, 27 on short glass, a red line under). Names of things in the brush face,
  everything else in the pencil face. Five sizes, `--f1` to `--f5`; nothing under 12 px. Sentence case, no full stop
  on a label. One name for a thing everywhere: Street cred, Charms, Money, Condition (how whole the car is),
  Toughness (how much it can take), Progress, Boost, Part, Rest area, Garage, Race, Boss race, Delivery, Police, Quiet road.
- Every line of a menu has a Lucide icon and a word. At most five lines.
- Cream on ink, ink on paper. Gold (`--gold`) is for street cred, prices and what's chosen. Green (`--sea`) better, red
  (`--red-deep`) worse, always with an arrow or a sign as well.
- Parts sit on a wash in the colour of where they go (`TINT`), the same wherever they turn up.
- A chosen card has a gold ring; so has a focused one. A pressed one sinks to 97%. A mouse lifts it 4 px.
- Pages come in once, 260 ms or so, ink from its side and cards dealt after it. Nothing loops except a cue to scroll, and a list of changes too long for its card
  (`changes()` in ui/swap.ts), which goes down, waits and comes back. With reduced motion it's shown whole.
- Money, street cred and charms are always written the same way: `price()` for what a thing costs, `stat()` for what you have.
- Colours and graphics are one grid of the same card, a picture of the car in each. A tag is what it still costs; no tag, it's yours.
- One press takes or buys a card, always. Never a second press or a held finger to see the rest of it.
- A card says what a number is for: a set by name ("Completes your Slides set"), what an old part sells for on a line of its own. No coloured dots.
- Anything shown as a picture only (the parts along the top) says what it is when pointed at, tapped or focused, wherever you have time to read.
- Targets 44 px or more. Check 820x577 (insets 84 right, 34 bottom), 844x390, 667x375, 390x844, 320x568, 1280x720.
