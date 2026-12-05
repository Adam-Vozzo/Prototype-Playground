# Round 2 brief: Lane T, task 2: numbers

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## PF1 (Performance, fix 1, medium): Give the sim one light source in Node and in the browser

**Why.** Node and browser hashes split within 300-600 ticks in r11, r01, r21 and r20. The soak, the event log and the determinism check therefore describe a different world from the one played, and check 5 fails. Proven cause: only the browser attaches the visible room's bake to the light field.

**Where.** light/lightfield.ts (visible() line 100, ambientOf/grateOf/poolOf 106-146, attach 217); core/game.ts:222; tools/ecosystem-world/soak.mjs, capture.mjs nodeSim() and events; scenarios.json `determinism` script. Either Node tools bake and attach the view room exactly as cut() does (the bakers run in Node: 30-55 ms a room), through one shared helper, or the senses read the coarse estimate everywhere (lead to rule). Then make the determinism script leave r00: walk r00 to r10, sit 1,800 ticks in r11 with animals in view, hash across a room change.

## PF3 (Performance, fix 3, medium): Make the bench record what CRITICS 5 asks for

**Why.** Three checks failed partly on missing captures, and the one bench that exists flatters the build: it ran at low slack with every hunter abstract (803 dynamic pixels), reports only one-second means, labels the per-frame upload as 0.00 and hard-codes particles 0.

**Where.** debug/capture.ts bench() and core/game.ts stats (ms.upload at 299-301 excludes pipeline.frame's upload; `particles: 0` at 458); tools/ecosystem-world/capture.mjs cmdBench (setup at tide 'low', line 384). Add: per-frame CPU series (median, p99, max, count over 3x median); heap bytes per frame and GC drops (launch with --enable-precise-memory-info); background ms per frame and its maximum; a scripted cut r11 (58,9) walking east into r21 with cut-frame CPU and upload bytes; boot time and long tasks; the death-skip frame. Run it at mid-flood with two Lintels in view, tide running.

## RR1 (Repo rules and interface, fix 1, medium): Show a message for a lost context and a failed bake, and stop the sim while the picture is gone

**Why.** Check 5 fails on two of three states. A lost context leaves a blank frame with live controls while the sim runs on (99 ticks in 1.6 s: the player can drown unseen). A bake that throws leaves 'Baking the first room…' on screen forever. On phones a lost context is routine (tab switch, memory pressure).

**Where.** gfx/pipeline.ts:163-167 (onLost and onRestored need a callback out; a failed restore only logs). core/game.ts:361-372 (wrap the boot in try/catch and call shell.fail), :136, :213 and :316 (catch a throwing bake after boot, stop the loop, fail once). ui/shell.ts:353-363 (fail() is terminal; add a recoverable 'picture lost, restoring…' state that pauses the loop and clears on restore, with Reload as the next step). contracts.ts Pipeline and Shell; record the change in ENGINE.md 2.4. Add the three failure stills to capture.mjs.

## RR6 (Repo rules and interface, fix 6, medium): Small phones in landscape: the picture shrinks to 160x90 and the hint is untrue

**Why.** The game is tuned for landscape, yet at 568x320 the picture is 8 % of the screen and smaller than the move pad, and at 360x640 and 375x667 turning the phone gives no bigger picture although the line says it will. With real notch insets an 844x390 phone gets 427x240.

**Where.** src/prototypes/ebblight/ui/shell.ts:226 (show the hint only when the landscape fit would be larger: compute both fits), :233-236 and GUTTER at :26 (needs the lead's ruling: a compact pad and gutter below about 700 px, one step only as R8 says, or a slimmer host bar). Add 568x320 and 667x375 to capture.mjs's phone step.

## What works and must not be broken

From the performance critic:

- Steady-state CPU is well inside the desktop budget on average: 0.28-0.34 ms per frame in r11 at four tide states with 17-19 animals (budget 0.55), 0.48-0.52 ms with two Lintels in view, and tick + cosmetic step 0.105 ms with 39 real animals. The off-screen world is cheap: stepAbstract about 10 us per call.
- Static light does not crawl: zero changed static pixels with the sim frozen in six rooms at both tides, byte-identical repeat frames, and browser-to-browser determinism down to PNG bytes (also in r11 over 7,200 ticks).
- Lazy loading is clean: the library index gained 715 bytes and no game code, the 352 KB game chunk loads only on #/ebblight, and the API, HUD and capture code are a separate 21.6 KB chunk loaded only with ?debug=1.
- The frame is lean in GL terms: two texture uploads and four draws per frame, uniform locations cached, scratch buffers made once, the creature store in typed arrays with caps enforced (40 drawn, 12 lamps, 8,000 dynamic pixels).
- Room textures are ready before they are needed: all twelve rooms were baked 0.85 s after boot here, neighbours are held ahead, and cut() itself uploads nothing; the cut frame is small in absolute terms on desktop (1.5-2.5 ms).
- Timing tools exist from the first build (stats, HUD, bench link for phones, tier governor), and the bakers and the whole sim run in Node, which is what made every measurement above possible.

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

