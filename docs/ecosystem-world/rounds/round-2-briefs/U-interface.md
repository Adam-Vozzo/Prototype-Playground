# Round 2 brief: Lane U: interface

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## RR1 (Repo rules and interface, fix 1, medium): Show a message for a lost context and a failed bake, and stop the sim while the picture is gone

**Why.** Check 5 fails on two of three states. A lost context leaves a blank frame with live controls while the sim runs on (99 ticks in 1.6 s: the player can drown unseen). A bake that throws leaves 'Baking the first room…' on screen forever. On phones a lost context is routine (tab switch, memory pressure).

**Where.** gfx/pipeline.ts:163-167 (onLost and onRestored need a callback out; a failed restore only logs). core/game.ts:361-372 (wrap the boot in try/catch and call shell.fail), :136, :213 and :316 (catch a throwing bake after boot, stop the loop, fail once). ui/shell.ts:353-363 (fail() is terminal; add a recoverable 'picture lost, restoring…' state that pauses the loop and clears on restore, with Reload as the next step). contracts.ts Pipeline and Shell; record the change in ENGINE.md 2.4. Add the three failure stills to capture.mjs.

## RR2 (Repo rules and interface, fix 2, small): Quality control: check shows on all four options and Low overflows at 320 px

**Why.** Check 2 fails. The selected cue is meaningless (four ticks, reads as multi-select) and at 320 px wide the last label crosses the control's border by 4.2 px.

**Where.** src/prototypes/ebblight/style.css:394 (`.eb-seg-check { display: none }` loses to src/shell/shell.css:58 `svg.icon { display: block }`; raise it to `.eb-seg-opt .eb-seg-check` or `svg.eb-seg-check`). With the icon hidden on unselected options the row fits 320 px; verify with style.css:378's four-column grid and add a 320x568 menu-open step to the capture audit.

## RR5 (Repo rules and interface, fix 5, small): Make the bench link usable on a phone in landscape

**Why.** R8 ends the round by asking the owner to open the bench link on a phone. At 844x390 the auto-opened HUD panel is 360x522 px in a 390 px viewport: the results table is below the fold and cannot be scrolled to, the Copy row ends at y 375 (off-screen once a real browser toolbar is there), and the panel covers the move pad and over half the picture. In portrait it covers Pause and the hint row.

**Where.** src/prototypes/ebblight/debug/hud.css:5-18 and :43-56 (give the panel max-height: calc(100dvh - top - inset), overflow auto, overscroll-behavior contain; put Run bench and Copy first; keep it off Pause). debug/hud.ts:42-47, :119-122.

## RR6 (Repo rules and interface, fix 6, medium): Small phones in landscape: the picture shrinks to 160x90 and the hint is untrue

**Why.** The game is tuned for landscape, yet at 568x320 the picture is 8 % of the screen and smaller than the move pad, and at 360x640 and 375x667 turning the phone gives no bigger picture although the line says it will. With real notch insets an 844x390 phone gets 427x240.

**Where.** src/prototypes/ebblight/ui/shell.ts:226 (show the hint only when the landscape fit would be larger: compute both fits), :233-236 and GUTTER at :26 (needs the lead's ruling: a compact pad and gutter below about 700 px, one step only as R8 says, or a slimmer host bar). Add 568x320 and 667x375 to capture.mjs's phone step.

## RR7 (Repo rules and interface, fix 7, small): Glow rocker fill reads as 'Dim is selected' and is 1.61:1; control borders are under 3:1

**Why.** At glow 0.5 the lower button is filled and the upper is not, which looks like a selected segment on two action buttons (DESIGN.md section 3). The fill is S1 on K1, 1.61:1, so the one glow read-out is barely visible. S2 borders (buttons, pad outline, dashed sneak ring, rocker, segmented control) are 2.08-2.45:1 where section 9 asks 3:1.

**Where.** src/prototypes/ebblight/style.css:281-318 (.eb-rocker, .eb-rocker-fill: draw the level as a gauge strip or a level line in S3/S4 rather than a face fill), :123, :214, :229, :288, :378 (borders S2 to S3, which is 3.40-4.00:1).

## RR8 (Repo rules and interface, fix 8, small): Interface loose ends: portrait focus order, OS reduced motion, Escape in Controls, small text, listener signals

**Why.** Each is a DESIGN.md fault a careful viewer finds: Tab jumps to the bottom of the screen then back up in portrait; the Reduced motion switch can say on while the canvas still shimmers; Escape with focus inside the open Controls disclosure resumes the game instead of collapsing it (section 4); keys, pad label, hint and pad buttons are 12-13 px.

**Where.** ui/shell.ts:104 and :221-223 (put the hint row before the dock in the DOM), :268 (call shell.onSetting('reducedMotion', …) when the OS setting changes and no choice is saved), :291-302 (collapse the disclosure first, or write the exception into RULINGS), :304-309 (remember open or closed in ebblight:ui). style.css:183, :193-198, :253, :274, :390 (14 px). gfx/pipeline.ts:168-170 (take the mount signal; free listeners and GL objects when init() throws).

## What works and must not be broken

From the repo rules and interface critic:

- Cleanup is complete and measured, not assumed: after unmount every window and document listener, the style tags, all DOM, every rAF loop and window.__eb are gone and every WebGL2 context is lost, across 9 mount/unmount cycles with and without ?debug=1 and when leaving mid-boot or with the pause menu open. Do not change game.dispose, the signal wiring or pipeline.dispose's loseContext.
- Chunking is right: the home page loads only the 10.30 kB index; the 351.90 kB game chunk loads only on #/ebblight; the 21.56 kB debug chunk (API, HUD, overlay, capture) loads only with ?debug=1; meta.ts is the only eager file.
- The hidden state works: not listed, not found by search, never prefetched, reachable by URL, and the flag's purpose is written in ENGINE.md:62.
- No touch target under 40 px in 13 viewports from 320x568 to 1920x1080, in play, with the pause menu open and with Controls expanded; Pause grows to 48 px on coarse pointers.
- The landscape invariant holds everywhere tested, including with simulated notch insets: nothing ever overlaps the frame, the picture is always a whole number of device pixels per game pixel, and controls stay inside the safe area.
- Nothing is drawn in the frame: no text, numerals, icons or meters in any of the 24 room stills; gauge boards are ticks only.
- The no-WebGL2 panel is a model failure state: plain title, the cause, a next step and a Reload button with a busy state. Context restore already works silently from the CPU bakes.
- Feedback is good where it exists: Restart goes busy and narrates on the click; boot narrates three named steps; the move pad relabels itself Sneak inside the ring, two thumbs work at once, and everything releases on blur and pause.
- House style is consistent: K and S colours only, Lucide only, every class prefixed, all UI motion on the shared tokens, reduced motion honoured by OS setting and by an in-game switch.
- lint-sim, tsc and the build are green, and only the round-2 stub (ui/audio.ts) remains.

