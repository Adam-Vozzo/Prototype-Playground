# Notes for Claude

- This repo is a library of lazily-loaded prototypes. Read README.md "Adding a prototype".
- For game planning, prototyping and iteration, use [GAMEPLAN.md](GAMEPLAN.md).
  Start from the game's own plan and handover if present. Record what changed in play,
  what you verified and what still needs a human playtest.
  For environment models, follow [the builder steps](GAMEPLAN.md#before-modelling-a-player-facing-object)
  before modelling and check one installed example before repeating it.
- New prototype = `npm run new <slug>`; never import a prototype's `index.ts` from shared code
  (that would pull it into the main bundle). Only `meta.ts` is eager, and it must stay import-free
  apart from types.
- Each card shows `thumb.webp` from the prototype's folder. Add one with `node scripts/thumbs.mjs <slug>`, and
  retake it when the look changes a lot.
- Prototype CSS: `import css from './style.css?inline'` + `useStyles(css, signal)`, classes prefixed.
- **UI work follows `DESIGN.md`** (touch targets ≥ 24px, ideally 40px; visible labels over icon-only
  rows; motion tokens; reduced motion). Run its §11 checklist before merging any UI change.
- **Anything people play with follows `GAMEFEEL.md`** (a canvas, scene or toy they poke, throw, steer
  or hit). Read it before building or polishing one: fun with no effects first, then small cues stacked
  on the same frame. Run its checklist as well. DESIGN.md still covers the UI around it.
- **Icons are Lucide** (`import { X } from 'lucide'` + `icon()` from `src/lib/icon.ts`), never emoji or
  Unicode symbols in UI chrome. Emoji are only for content (chat text, `meta.ts` card icons).
- **Feedback is required** (DESIGN.md §5): every control has hover/pressed/focus/selected/busy states,
  async actions call `setBusy()` from `src/lib/feedback.ts` immediately, and the UI says what it's doing.
- **Web research uses [Patchright](https://github.com/Kaliiiiiiiiii-Vinyzu/patchright), not Playwright.**
  Same API: `const { chromium } = require('patchright')`. Install it in a scratch folder, not in
  `package.json`. In cloud sessions, launch with `{ executablePath: '/opt/pw-browsers/chromium' }`
  instead of downloading a browser. Its console events don't work, so testing and screenshotting the
  prototypes stays on Playwright.
- **Underloom is a whole game, half built.** Before touching `src/prototypes/underloom/`, read
  `docs/underloom/HANDOVER.md`: where it stands, what comes next, how good it has to be.
- Clean up everything in `mount`'s return value or via `signal`; the host mounts/unmounts on navigation.
- Verify with `npm run build` (runs `tsc --noEmit` then `vite build`) and check the chunk list:
  the main `index-*.js` should stay small.

## Workflow (owner's standing instruction)

- **Always merge changes to `main`.** Work on the session branch, open a PR, and once CI is green
  merge it into `main` yourself — don't leave PRs waiting for review.
- Merging to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`:
  https://adam-vozzo.github.io/Prototype-Playground/ (prototype links: `#/<slug>`).
