# Round 3 brief: P3-cost, cost

**You own**: every file under `src/prototypes/ebblight/` except `debug/**` and `ui/**`. (Paths without a folder are under `src/prototypes/ebblight/`.)

**Read first**: `RULINGS.md` R14, R15 (with all its follow-ups) and R16 (with "After the references were repainted") in full; then your critics' sections in `rounds/round-2-critics.md` if you need the evidence behind a fix; then the code you own.

## From the lead (this wins over the critics' wording below)

- **Limits** (R16): a slow frame is one over 3 times the median or 2 ms, whichever is larger, and the same line is the limit for the frame of a cut; the death skip's budget is 4 ms a frame; heap per frame has a target of 1 KB and round 1's 22.7 KB as the line not to cross (round 2: 29.8 KB at low slack, 104 KB while rooms rebake).
- **Each species has a draw budget** (write it into `ENGINE.md` 3.3: you may edit that section): 30 microseconds a Lintel, 5 a grazer, 10 the player.
- This task changes cost, not behaviour or the picture: frozen stills of r11, r02, r12 and r20 at low and high tide are byte-identical before and after, and the soak's hashes for seed 1 do not move. The other builders have finished; you run beside the tools builder only.

## The critics' fixes that fall to you

Quoted in full from round 2's verdicts. A fix may span several builders: do the part that falls in the files you own. Line numbers are from round 2's code and may have moved.

### PF3 (Performance, fix 3, large): Get the heap trace flat: target under 1 KB a frame

**Why.** CRITICS 5.3 fails for the second round, and it is worse than round 1 (29.8 KB a frame at low against 22.7), with GC drops a second doubled in the polish pass. On a phone each minor GC is a pause inside a 16.6 ms frame, and the 5 frames over 3x the median at low line up with the 9 GC drops in 11.7 s.

**Where.** Node heap sampling, B a frame with a Lintel in view: fx/strings.ts step (3,284: boxed floats in the rope step); species/lintel.ts draw (2,989); water/tide.ts surfaceY (2,930, up from 2,176); species/float.ts sense (1,082), update (592), abstractCount (742), animate (417); species/stud.ts update (995); player/rig.ts animate (949) and drawSpine (657); water/surface.ts computeS (828) and step (574); world/movers.ts step (625, new); fx/particles.ts animate (326, new). Floor to integers at the call sites, hoist closures, and keep Math.hypot out of per-tick paths (eco/growth.ts, eco/abstract.ts:266, world/movers.ts:623, player/player.ts:460, core/game.ts:224).

### PF4 (Performance, fix 4, medium): Make a cut cost no more than a frame

**Why.** The cut frame is 4.5x the steady median (2.7 ms against 0.6) and rose 69 % in the polish pass. CRITICS 5.6 asks for no longer than a normal frame. In Node most of it is fixed cost: strings.enterRoom 1.6 to 2.3 ms (SETTLE rope steps for every string of the room), the first tick after the view change about 2.5 ms, and 20 cosmetic settle steps 0.5 ms. At ENGINE's 4x phone factor that is a 10 to 20 ms frame on every room change.

**Where.** core/game.ts cut() (SETTLE_STEPS 20, strings.enterRoom, particles.enterRoom), fx/strings.ts enter() (the SETTLE loop at line 114), and the sim's first tick after setView. Settle the neighbours' ropes in the background queue while the room is held, then swap them in at the cut, or spread the settle over the CUT_QUIET frames. Add a per-part split to Stats.cut so the next regression shows its cause.

### PF6 (Performance, fix 6, medium): Remove the remaining long ticks and bake steps

**Why.** The water refill is out of the tick (round 1: 161 ticks over 1 ms a cycle; now 33). A tick of 3.5 to 4.3 ms still recurs every cycle at low slack, t 27 to 39 (cycles 1 to 3, Node, view r11), and the first low slack's restock takes 8.1 ms. Bake steps over R13's 2 ms remain: warm max 3.4 to 4.5 ms, and cold (JIT) up to 12.1 ms during the rebake after boot or a reseed, which happens while the player is already in play ('11 of 12 rooms baked 5.5 s after ready'). Boot's longest task in play rose 56 -> 77 ms, over the 50 ms long-task line.

**Where.** Profile ticks 6043, 6209, 22001, 37445 and 37483 (seed 1, view r11) with the round-1 script ticktime.mjs; eco/director restock; core/bakery.ts and the bake stages behind the 3.4 ms step (the room printed as r10 in my bakesteps.mjs run), lightbake poolMap and blurFieldSteps.

### PF7 (Performance, fix 7, small): Spread a room hold over frames as ENGINE 3.2 says

**Why.** In the rebake state one frame uploads 1,386,240 B (a full 1.15 MB hold plus the dynamic layer) on 3 frames. ENGINE 3.2 describes a hold as seven texSubImage2D calls spread one a frame. Desktop CPU hides it; a phone driver's cost for 1.15 MB in one frame is unknown.

**Where.** core/game.ts background() (holdRoom); gfx/pipeline.ts hold(): one texture of the set per frame, outside the quiet frames.

## What works and must not be broken

From the performance critic:

- Determinism is fixed and must stay: 153 hashes equal across two pages and Node through r00, r10, r11, r21 and r01 with animals in view. The view room's bake is attached in Node exactly as in the browser (VIEW_BAKE), and the final PNGs are identical.
- Lazy loading is clean: main index-*.js is still 10,303 B with only the meta record and the lazy route; the game chunk loads only on #/ebblight; the 42.7 KB debug chunk is a dynamic import behind the debug flag. lint-sim is clean, and no globalThis or window global is read in the sim.
- Room changes upload no room textures: 0 B on the cut frame and the two after it in every run, against round 1's 1.15 MB plus 8 texture creations and 8 deletions.
- Background work is bounded: worst frame 0.1 ms in play and 3.3 ms during a full rebake (round 1: 23.1 ms and 30 fps for 0.85 s).
- The death skip is spread over the hold: worst frame 5.3 ms in the capture and 9.1 ms in my mid-cycle rerun, against round 1's single 647 ms frame.
- Boot compiles and warms behind the status line: the longest task in play is 56 to 77 ms (round 1: 1,200 ms).
- The water refill is out of the tick: 33 ticks over 1 ms a cycle against 161 to 190; the fill runs as a spread job (water/tide.ts run).
- Static light is steady: 0 % changed static pixels frozen in four rooms, and live 0.0045 % at worst.
- The bench now records what CRITICS 5 asks: three states plus a rebake, per-frame CPU series, heap and GC, background, upload bytes from a GL counter, the cut, boot and the death skip, plus rounds.txt round against round with flags. That is what made the A/B above possible.

