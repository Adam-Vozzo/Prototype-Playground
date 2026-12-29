# For everybody who helps: read this first

You have a checkout of your own, made from the lead's branch `underloom-scale`. Your task text says what is yours. This page holds for all.

**Read:** [HANDOVER.md](HANDOVER.md) (top half), [owner.md](owner.md) (the last ten entries, their words outrank everything), [bar.md](bar.md), [backlog.md](backlog.md), [team.md](team.md), then your region's or system's page in [handover/](handover/) and `score/`. For rooms also [pass.md](pass.md).

**What it's for.** The owner is a designer who plays in Firefox and looks at pictures. They were bored by going back, by fights that dragged and by empty stretches; lost whenever anybody spoke; they remember Mr Snell and their growing freedom. One arc: begin small, be cared for, grow able, feel guilt, end free.

**Fixed.** No new rooms, animals or systems. No new dependencies. Names of rooms, events, items, flags and moves stay: saves hold them. Nobody can get stuck: `node tools/underloom/plan.mjs` must say OK. Plain British English in what anybody says: the fact first, the oddness after ([plain.md](plain.md)). Icons are Lucide. Interface work follows `DESIGN.md`, anything one plays with `GAMEFEEL.md`. No names of AI models in code, comments or docs.

**Only your own files.** Others work beside you in other checkouts, and it all has to go together. Need a line in somebody else's file? Make the smallest change there is and name it in your report. Never touch `world/vistas/stand.ts`: the lead makes it anew.

**The machine is the owner's desk, and they are sitting at it.** This is not a wish:
- Set `UNDERLOOM_BROWSERS=3` and run the game only through the tools in `tools/underloom/` (they queue, are mute, have no window and keep to half the processor). Never open a browser, a dev server window or Firefox by hand. Nothing may be heard, seen or take the mouse.
- One run at a time from you. Ask everything in one run. What Node can answer goes to Node.
- Types: `node tools/underloom/types.mjs`. The whole build only once, at the end.
- Stop what you started, by its own number, and nothing else. Never kill by name.
- If `node_modules` is missing: `npm ci` in your own checkout, nothing else.
- Delete nothing outside your own `out/`. No resets, rebases, stashes, force, `-A`. Never push, never open a pull request.

**Commit** small, by file name, each one compiling, ending with the line `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

**Report**, in under forty lines, at the end of each turn:
1. The commit (full number) and the branch.
2. What a player notices now, in plain words.
3. Pictures: one sheet, before left and after right, from the game's own camera, as an absolute path.
4. What you measured or walked, with the result. A check that failed is told as failed.
5. What is still weak or not done, honestly. Nobody minds a gap that is named.
6. Files touched outside your own, and rooms whose shape changed.

Then stop. The lead looks at the pictures and writes back. Don't start helpers of your own.
