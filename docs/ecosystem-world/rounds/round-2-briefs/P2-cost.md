# Round 2 brief: Lane P, task 2: cost

Cut from `../round-1-critics.md` for this task. Each fix is quoted in full from the critic who wrote it; a fix may span several lanes, so **do the part that falls in the files you own** and leave the rest to its owner. Where a fix and `RULINGS.md` R12 or R13 disagree, the ruling wins. Line numbers are from round 1's code and may have moved.

## From the lead, after the first eight builders reported (this wins over requests in your prompt)

Your prompt will list a request from B3 about `light/lightbake.ts`: a food-light gain that rises
more slowly with a group's pixel count. **Do not do it in this task.** It is a picture change and
the lead has put it in the art pass that follows integration (`RULINGS.md` R13, "Rulings made
during round 2"). Your stills must stay byte-identical. Do read the drowned-room header key if B4
has added it (it replaces your `// CONTRACT:` table for `DROWNED_STYLE`), provided the picture does
not change. P1 asked for `AMB_CODE` and `DROWNED_CODE` in `contracts.ts`: leave a `// CONTRACT:`
note; the integrator applies it.

## PF1 (Performance, fix 1, medium): Give the sim one light source in Node and in the browser

**Why.** Node and browser hashes split within 300-600 ticks in r11, r01, r21 and r20. The soak, the event log and the determinism check therefore describe a different world from the one played, and check 5 fails. Proven cause: only the browser attaches the visible room's bake to the light field.

**Where.** light/lightfield.ts (visible() line 100, ambientOf/grateOf/poolOf 106-146, attach 217); core/game.ts:222; tools/ecosystem-world/soak.mjs, capture.mjs nodeSim() and events; scenarios.json `determinism` script. Either Node tools bake and attach the view room exactly as cut() does (the bakers run in Node: 30-55 ms a room), through one shared helper, or the senses read the coarse estimate everywhere (lead to rule). Then make the determinism script leave r00: walk r00 to r10, sit 1,800 ticks in r11 with animals in view, hash across a room change.

## PF2 (Performance, fix 2, medium): Remove the whole-world water refill from the tick

**Why.** Every time a level crosses a tile row the tick costs 1.2-4.7 ms here against a 0.043 ms median: 161 slow ticks per tide cycle, the worst five at ebb seconds 257-262. At ENGINE's own 4x phone factor that is 5-19 ms, a dropped frame each time, and six times as often while resting (6 ticks a frame). It is also most of the 647 ms death skip.

**Where.** water/tide.ts step() 745-763 (refill condition 755-758), refillNow 616-620, model.fill 321 onward, project 576-613. Cache the fill and projection per (level row, lag rows, door version): 58 rows, built in the bake queue or at boot, so a crossing is a table swap; nav.invalidate then follows only for rooms whose bodies really changed.

## PF4 (Performance, fix 4, medium): Cap background bake slices and split the long bake steps

**Why.** For 0.85 s after boot every frame spends 12.4 ms (max 23.1) baking and the game runs at 30 fps on this desktop; CRITICS allows 4 ms. Single generator steps of 7.7-12.3 ms make any budget unenforceable; on a phone one step would be 30-50 ms.

**Where.** core/game.ts idle() 306-319 (SLICE_MS 1.8, FRAME_WORK_MS 12, budget line 309); bake/bake.ts and bake/section.ts terrain stages (r12 11.0 ms, r01 7.8, r11 7.7 per step: yield per band of rows inside the distance transform, section paint and geometry write); light/lightbake.ts steps are already 0.7-1.9 ms. Lead to rule 4 ms against ENGINE 3.2f's 12 ms.

## PF5 (Performance, fix 5, small): Keep uploads off the cut frame and reuse texture sets

**Why.** The frame the player's eye is on carries 1.15 MB of texImage2D plus 8 texture creations and 8 deletions, then again for 1-2 frames; CPU is 3.4-5.9x a normal frame here and the driver cost on a phone is unknown.

**Where.** core/game.ts idle() line 312 (skip holds on the cut frame and the two after; one texture per frame as ENGINE 3.2 says); gfx/pipeline.ts hold() 351-370, makeSet 88-98, freeSet 107-110: allocate five sets once and refill them with texSubImage2D instead of delete and create.

## PF6 (Performance, fix 6, medium): Stop allocating in the tick and the frame

**Why.** 14.4 KB per tick and 5.5 KB per render in r11, 22.7 KB per live frame, a minor GC every 0.87 s; check 3 needs a flat trace. Most of it is boxed numbers: floats passed into non-inlined closures and Math.hypot.

**Where.** fx/strings.ts draw (2,554 B per render: layer.line and layer.glow with float arguments; floor to integers at the call site); species/float.ts draw (1,312 B) and animate (528 B); species/stud.ts sense (1,243 B, includes `for (const k of [i, j])`) and abstractCount (780 B); species/float.ts abstractCount (605 B); water/tide.ts fill and findSpills; light/lightfield.ts poolOf and coarseOf; Math.hypot at 12 or more sites (use Math.sqrt); gfx/pipeline.ts lines 174, 181, 259, 284, 295, 297; eco/nav.ts 287-288 and 426 (pool the field buffers). Target: under 1 KB per frame in r11 and no GC drop in 600 frames.

## PF8 (Performance, fix 8, small): Compile and warm the shaders behind the status line

**Why.** createSim and createPipeline run synchronously inside mount before any status text, and the status line is cleared before the first frame is on screen: under SwiftShader a 1.2-1.5 s long task starts right after the line disappears. Shader sources are 36,362, 19,664 and 23,696 characters, compiled synchronously. The phone cost is unknown, but the order is wrong on any GPU.

**Where.** core/game.ts createGame 62-79 (move createPipeline into the async `ready` after a first status line) and 361-372 (draw a warm-up frame and force it with a 1x1 read before status(null)); gfx/gl.ts program() 80-103 (KHR_parallel_shader_compile where present); gfx/shaders/bloom.ts (19.7 KB for a 13-tap blur: do not include all of common.ts).

## RR1 (Repo rules and interface, fix 1, medium): Show a message for a lost context and a failed bake, and stop the sim while the picture is gone

**Why.** Check 5 fails on two of three states. A lost context leaves a blank frame with live controls while the sim runs on (99 ticks in 1.6 s: the player can drown unseen). A bake that throws leaves 'Baking the first room…' on screen forever. On phones a lost context is routine (tab switch, memory pressure).

**Where.** gfx/pipeline.ts:163-167 (onLost and onRestored need a callback out; a failed restore only logs). core/game.ts:361-372 (wrap the boot in try/catch and call shell.fail), :136, :213 and :316 (catch a throwing bake after boot, stop the loop, fail once). ui/shell.ts:353-363 (fail() is terminal; add a recoverable 'picture lost, restoring…' state that pauses the loop and clears on restore, with Reload as the next step). contracts.ts Pipeline and Shell; record the change in ENGINE.md 2.4. Add the three failure stills to capture.mjs.

## RR8 (Repo rules and interface, fix 8, small): Interface loose ends: portrait focus order, OS reduced motion, Escape in Controls, small text, listener signals

**Why.** Each is a DESIGN.md fault a careful viewer finds: Tab jumps to the bottom of the screen then back up in portrait; the Reduced motion switch can say on while the canvas still shimmers; Escape with focus inside the open Controls disclosure resumes the game instead of collapsing it (section 4); keys, pad label, hint and pad buttons are 12-13 px.

**Where.** ui/shell.ts:104 and :221-223 (put the hint row before the dock in the DOM), :268 (call shell.onSetting('reducedMotion', …) when the OS setting changes and no choice is saved), :291-302 (collapse the disclosure first, or write the exception into RULINGS), :304-309 (remember open or closed in ebblight:ui). style.css:183, :193-198, :253, :274, :390 (14 px). gfx/pipeline.ts:168-170 (take the mount signal; free listeners and GL objects when init() throws).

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

