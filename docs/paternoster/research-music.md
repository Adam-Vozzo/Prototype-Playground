# Soundtrack research: breakcore + atmospheric drum & bass, synthesised in Web Audio

Subject: original adaptive score for a lo-fi night-time action game in a gigantic housing block.
Nothing here is transcribed from a recording. All step grids, chord loops and motifs are our own.

## 0. How far to trust this

- **[S]** = from a source, listed with URL. WebFetch was blocked for every host tried (web.dev, edmprod,
  orphiq, renoise, musicradar, native-instruments), so these come from **search extracts, not full
  articles**. To read the originals, those domains must be allowed in the session's network settings.
- **[M]** = measured here with a throwaway bench: `research/music-bench/` (`bench1.js` in headless
  Chromium, `kit.js` + `mix.js` in Node). It writes `break.wav` and `level0..4.wav`.
- **[K]** = general craft/spec knowledge, not confirmed by a source found today.
- **[D]** = a design decision for this game.
- **Nobody has listened to any of this.** The bench checks level, balance, timing and cost only. Tune by ear.

---

## 1. Tempo, half-time, bars, arrangement

**Tempo ranges**
- Breakcore: guides give 180-240, "usually starts at 180, storms past 220"; forum users report 150-360. [S1][S2][S3]
- D&B / atmospheric: about 160-174. Two-step is described at "around 170". [S4][S5][S6]
- Half-time = keep the ~172 grid, put the only main snare on beat 3; it then feels like 86. [S7][S8]

**Decision [D]: 172 BPM for levels 0-3, 184 for the boss.** One clock serves both a slow walk (86 feel) and
an arena (172 feel), so layers can enter on any bar with no crossfade of tempo. Step the boss up
+3 BPM per bar over 4 bars (175, 178, 181, 184). Slices are triggered one by one, so tempo is free.

| | 172 BPM | 184 BPM |
|---|---|---|
| 16th | 87.2 ms | 81.5 ms |
| beat | 348.8 ms | 326.1 ms |
| bar (4/4) | 1.395 s | 1.304 s |
| 8 bars | 11.16 s | 10.43 s |
| 32 bars | 44.65 s | 41.7 s |

**Structure facts**
- D&B skeleton: intro, breakdown, drop, counter section, 2nd breakdown, 2nd drop, alternates, outro. [S9]
- Sections are multiples of 4 bars, mostly 16 or 32. [S10]
- Jungle tends to reuse one chopped 2- or 4-bar loop per section; breakcore **rewrites the pattern as it goes**. [S2]
- Deep/atmospheric breakcore: textural intro -> focused drum maze -> breakdown void -> peak. Contrast is the genre. [S11]
- Odd metre, especially 7, is a known breakcore habit. [S12]
- Fills land every 8 or 16 bars; fill length should match the size of the change it announces. [S13]
- Same tempo with doubled rhythm reads as faster: a published game-score trick for entering a "zone mode". [S14]

**32-bar arena cell (44.65 s) [D]**

| Bars | What |
|---|---|
| 1-8 | Drop. Break pattern A/B, sub, pad low. Crash on 1. |
| 9-12 | + reese, C pattern on bar 12 |
| 13-15 | Hats thin out, ratchets rise, break high-pass 42 -> 180 Hz |
| 16 | Fill F |
| 17-24 | Drop 2: denser edits, bell motif an octave up on 17 and 21 |
| 25-28 | **Breath**: half-time D, break low-passed at 1.2 kHz, no reese, pad +4 dB |
| 29-31 | Build |
| 32 | Snare rush for 3.5 beats, then 0.5 beat of near silence |

**Explore cell (64 bars, 89 s) [D]**: 4 chords x 4 bars, four times. Bell motif in at most one of every three
8-bar phrases. 8 bars per cell with pad alone.

**Switch-ups [D]**: every 4th bar changes the last beat; every 8th changes the bar; every 16th changes the
section's slice pool or pattern set. At level 4 insert one 14-step bar every 8 bars, and one void bar
(kick on 1, then only a reversed crash) every 16.

---

## 2. Chopping the break

**What the sources say**
- Slice every 16th so each slice is a playable note [S15]; or slice on transients.
- Breakcore cuts go shorter than one hit. Distort *after* chopping and the edit edges become part of the tone. [S2][S3]
- Ghost notes: velocities ~15-35 or 35-50 of 127. Nudge ghosts a few ms, **leave the main hits alone**. [S16][S17]
- A ghost on a slice that also holds a hat works best. [S18]
- Swing: disputed. Attack lists 50% on a jungle beat, 62% on a two-step; an old MPC thread says D&B needs no swing setting because
  the feel comes from longer chops of the original break. [S19][S20]
- Two-step reference: kicks 1 and 11, snares 5 and 13. [S21]
- The known failure: over-chopping "becomes more just spastic noise rather than music". Fixes: short snappy hits, think of the
  drums as a solo. [S18]
- **BBCut (Nick Collins)** was written to simulate automatic breakbeat cutting. Its paradigm is **phrase -> block -> repeat**: cut a
  phrase into blocks, play each block as one contiguous run, optionally repeat it. Stutter chance applies to the *tail of a phrase*
  (within the last half bar), stutter speed is an integer multiple of the subdivision; also 3+3+2 cuts and geometric accelerating
  rolls. [S22][S23][S24] This is the best-grounded model for our generator.

**Ratchet table (hits per 16th) [M]**

| x | gap @172 | rate | heard as |
|---|---|---|---|
| 2 | 43.6 ms | 22.9 Hz | fast roll |
| 3 | 29.1 ms | 34.4 Hz | flutter |
| 4 | 21.8 ms | 45.9 Hz | buzz with a pitch |
| 6 | 14.5 ms | 68.8 Hz | **avoid**: sits on the roughness maximum |
| 8 | 10.9 ms | 91.7 Hz | tone; one-off zap only |

Separate events stop being countable around 15-20 Hz; roughness rises from ~15 Hz and peaks near 70 Hz. [S25][S26]

**Swing maths [K]**: late offset = (swing% - 50) x 2 x 16th / 100. 54% = 7.0 ms, 62% = 20.9 ms. Use **53-54%** on ghosts and hats only [D].

**Micro-timing [D]**: kick/snare +-1.5 ms; ghosts +4 to +8 ms late; hats +-3 ms. Step 1 of every bar exact.

### Our own step grids (16 steps; `K` kick, `k` soft kick, `S` snare, `g` ghost, `h` hat, `.` rest)

```
            1...5...9...13..
A stairwell K.g.S.Kg.kg.Sg.g    main groove
B liftshaft K..KS.gg.KgKgS.g    second snare pushed one 16th late
C stairrun  K..S..K..SggS.gK    3+3+3+3+4 accents
D blackout  K......kS..g.g..    half-time, snare on beat 3
E corridor7 K.g.S.gK.S.gg.      14 steps, 7/8 switch-up
F fill      K.S.KSg.SgSgSSSS    end of a section
V void      K...............    + reversed crash into the next 1
```
Hats fill the rests at p=0.6 (levels 2-3), 0.8 (level 4), 0.35 (level 1).

**The 2-bar "recording" we slice (different from the playback grids on purpose)**
```
bar 1 kick K.....K..k......   bar 2 kick K..K.......K....
      snr  ..g.S..g...gS.g.         snr  ..g.S.g...g..S.g
      hat  x.x.x.x.x.o.x.x.         hat  x.x.x.x.x.x.o.x.   (o = half-open)
```
Add 2 more takes: one with ride on 8ths and a crash on step 1, one "fill" take with snare 16ths.

### Grammar (generator) [D]

1. Pick a pattern for the bar from the level's set. Never the same three bars running.
2. Cut the bar into **blocks** from {16}, {8,8}, {6,6,4}, {6,4,6}, {4,4,8}, {3,3,2,3,3,2}, {2 x 8}. Higher level = shorter blocks.
3. For each block choose a **slice whose role matches** the grid at the block's first step, not used in the last 2 picks.
   **Let it run on** for the block's length: neighbouring hits, hat tails and room come with it. This is what stops it sounding like typed one-shots.
4. Re-anchor: at each `K` or `S` in the grid that the run missed, start a new slice there.
5. Edits, one roll per step, only on allowed steps:

| p at level | 1 | 2 | 3 | 4 | Allowed on |
|---|---|---|---|---|---|
| ratchet x2 | 0 | .04 | .08 | .12 | steps 7,8,11,12,14-16 |
| ratchet x3 | 0 | .01 | .04 | .07 | steps 15,16 |
| ratchet x4 | 0 | 0 | .02 | .05 | step 16, or last beat of a 4-bar group |
| block repeat (3-step loop) | 0 | .05 | .12 | .18 | last half bar of a 4-bar phrase |
| reversed slice into S | .03 | .05 | .06 | .08 | the step before a snare |
| pitch jump +3 / -5 st | 0 | .02 | .05 | .08 | ghosts and hats, never the backbeat |
| drop a kick | .05 | .10 | .12 | .12 | any but step 1 |
| hard rest, 1-2 steps | 0 | .03 | .05 | .07 | before a downbeat |

6. **Invariants:** step 1 of bars 1, 5, 9... is always a kick. At least one snare per bar on 4, 5, 9, 13 or 14. Max 3 edits per bar at level 3, 5 at level 4.
   After a bar with 4+ edits, the next is plain A. Seed per room so a fight has an identity; reseed after 16 bars.

**Snare rush (1 bar) [D]**: beats 1-2 = 8 x 1/16; beat 3 = 8 x 1/32; first half of beat 4 = 1/64 x 8; last half beat silent.
Velocity .30 -> 1.0, pitch 0 -> +7 st (playbackRate 1 -> 1.498), high-pass 150 -> 700 Hz.
General sources agree: 1/8 -> 1/16 -> 1/32, rising velocity, pitch rising towards the end. [S13]

**Accelerating roll [D][M]**: gap k = d0 x r^k. For one bar at 172: r=.90, 15 hits, first gap 176 ms, last 40 ms. d0 = bar x (1-r)/(1-r^n).

**Reversed slices**: keep a reversed copy of the break buffer; do not rely on negative `playbackRate` [K].

---

## 3. The kit, the break, the "vinyl"

### Why one rendered break beats one-shots
Render the 2-bar take offline into one buffer, with bleed, room and bus drive baked in, then slice that. The slices carry cut-off hat
tails and room, so edits sound like edits. Playback is then 2-3 buffer voices, not dozens of oscillators.
**We wrote the take, so we already know every onset and role: no transient detection.** Store `{t, role, vel}` per step.

### Voices (values at recording pitch; everything plays 1.2286x faster afterwards)

Sources: 808-type snare = two decaying oscillators (~238/476 Hz nominal, ~173/336 Hz measured on a circuit) plus filtered noise [S27][S28];
kick sweep 150 -> 48 Hz in 50 ms with ~450 ms decay, snare = 200 Hz body 50 ms + noise band-passed 1.5 kHz Q .6 180 ms [S29];
hats = six squares through 10 kHz band-pass and 7-8 kHz high-pass, closed 40 ms / open 320 ms [S29][S30];
ride is easier than crash because its spectrum is simpler [S31]. Those recipes sound like a drum machine; the values below add modes, stick and room.

`t` = decay time constant (e^-1). -30 dB arrives at 3.45 t.

| Voice | Recipe |
|---|---|
| **Kick** | sine 145->50 Hz (sweep t 16 ms), amp t 52 ms; + sine 178->118 Hz (t 10 ms), level .62, amp t 42 ms (shell knock, needed on phones); + noise BP 330 Hz Q.9 t 22 ms level .9 (skin); + noise BP 2.6 kHz t 3.5 ms level .95 (beater); tanh x1.5. |
| **Snare** | six sines 178, 272, 322, 396, 498, 604 Hz; levels 1, .32, .72, .24, .20, .12; t 50, 34, 40, 26, 20, 15 ms; all start +14% sharp, settle t 10 ms. Wires: noise HP 1.9k, +6 dB at 4.3k, LP 10.5k; envelope .65 at t 22 ms + .35 at t 95 ms, multiplied by (1 + .35 x shell) so they rattle. Stick: BP 1.9 kHz t 1.8 ms. Mix .62/1.25/.9, tanh x1.6. |
| **Ghost** | same, velocity .16-.30, +3% pitch, shell t x.6, wires HP 1.5k LP 5.2k t 30 ms, stick .15. Softer *and duller*, not just quieter. |
| **Closed hat** | .42 x six squares (263, 400, 421, 474, 587, 845 Hz, all x4.1) + .58 noise; HP 5.6k, +5 dB at 8.2k; t 20 ms. New noise every hit. |
| **Half-open** | same, t 130 ms, cut by the next hat |
| **Ride** | 26 inharmonic sines from 610 Hz, each x1.118 (+-3%), level x1.03 per step; t = .14 + 375/f s; + stick HP 3.5k t 2.5 ms; + noise HP 5k t 280 ms |
| **Crash** | noise in 3 bands: >6k t .32 s, 2-6k t .60, .45-2k t .85; 4 ms attack; + ride at .25 |

Measured balance [M]:

| | <120 | 120-400 | 400-1.5k | 1.5-5k | >5k | to -30 dB |
|---|---|---|---|---|---|---|
| kick | 83% | 16 | .4 | .1 | .1 | 206 ms |
| snare | 2 | 41 | 4 | 23 | 30 | 325 ms |
| ghost | 4 | 56 | 5 | 25 | 10 | 132 ms |
| whole break | 46 | 33 | 4 | 7 | 10 | |

The break is thin at 400 Hz-5 kHz, so EQ it on playback: **+4 dB at 1.3 kHz (Q .8), +2.5 at 3 kHz (Q .9), -3 at 60 Hz (Q .9)**.

### "Sampled off vinyl" chain (order matters)
Sources: SP-1200 = 12-bit, 26.04 kHz; its pitch-shifting adds aliasing and imaging [S32][S33]; saturate **before** bit/rate reduction [S34];
timestretch/pitch bend plus rate/bit reduction for jungle breaks [S35].

1. Write the take at **140 BPM**.
2. Room: six early taps (4.1, 7.7, 11.3, 17.1, 23.9, 31.7 ms; +-.5 falling to .2, alternating sign) + noise tail t 70 ms, LP 5k.
3. Squash the room (follower: up fast, down slowly), mix at **-14 dB**. This parallel smash is most of the "real drummer" feeling.
4. `tanh(x * 1.9)`; LP 11 kHz.
5. Resample to **26,040 Hz**, quantise to **12 bits** (10 for the dirtier boss copy).
6. Read back **nearest-neighbour at 172/140 = 1.2286x** (+3.56 semitones). Tempo change, pitch-up and aliasing in one step.
7. LP 12.5 kHz, HP 42 Hz, normalise to -1 dBFS.
8. Live, not baked: vinyl crackle (random impulses 4-8 per second, BP 1-5 kHz, -38 dB), hiss -54 dB, wow +-0.15% at 0.556 Hz (one 33 1/3 rpm turn).
   Baked crackle would repeat with every slice and give the trick away.

Cost [M]: naive JS render of the 2-bar take took **0.63 s** in Node on this machine. Allow several seconds on a phone (estimate). Do it in a
Worker while level 0, which needs no break, is already playing. The repo already does this: `src/prototypes/arcana/audio/print.worker.ts`.
`OfflineAudioContext` is not available in Workers [K], so write the kit in plain JS and transfer Float32Arrays.
Memory: 2.79 s mono at 44.1 kHz = 0.49 MB. Three takes + dirty copies + reversed copies stay under 5 MB.

---

## 4. Bass, pads, bells, harmony

### Bass
- Reese = two saws detuned in opposite directions; sources say 15-30 cents, or +-25; LP ~650 Hz (res ~14%) up to 1.5 kHz at 24 dB/oct;
  high-pass it and run a separate sub. [S36][S37][S38]
- **Detune in Hz, not cents [D][M].** Two saws +-0.36 Hz apart from pitch beat 0.717 times a second = exactly once per bar at 172, on every note.
  +-0.72 Hz = twice per bar. For comparison, +-7 cents at F#2 (92.5 Hz) beats at .75 Hz, +-25 cents at 2.7 Hz.
- **Sub**: sine at the root (46-73 Hz), 6 ms attack, 12 ms release, `tanh(1.6x)`, mono, no reverb.
- **Reese**: octave above, LP 900 Hz Q 1.1 (wobble 400-1400 with intensity), HP 110, `tanh(3.5x + .25)`, LP 2.6 kHz, HP 100.
- **808-like hit** (boss downbeats): sine from 2.2x pitch down to 1x in t 25 ms, amp t 400 ms, `tanh(4x + .3)`, choked by the next note.

**What survives a phone speaker** (level left after a 4th-order 350 Hz high-pass, 46 Hz note) [M]:
plain sine -58 dB; tanh x1.6 -45; tanh x4 with bias -29; **the reese -8**. So the reese/808 layer *is* the bass on phones; the sub is for headphones.
Sources agree: add harmonics, do not boost below 80 Hz, check in mono [S39][S40]. Reported phone roll-off varies widely (about 220-800 Hz) [S41][S42].

Rhythm: level 1 one note per bar; level 2 steps 1, 7, 11; level 3+ steps 1, 4, 8, 11, 15. Leave the snare steps clear.

### Harmony: F# minor (F# G# A B C# D E), with borrowed G and E#
Reasons [D]: roots stay in 46-73 Hz, and **A3 (220 Hz) is common to all four explore chords**, so one held note changes meaning
(b3, 5, b7, 9). Minor 9ths and maj7s are the standard atmospheric D&B colours [S43][S44].
The semitone G#3-A3 inside a soft pad gives the ache without sounding wrong.

**Explore/arena loop**: `i9 | bVImaj7(#11) | iv9 | bIImaj9`

| Chord | Bass | Pad voicing |
|---|---|---|
| i9 (F#m9) | F#1 | E3 G#3 A3 C#4 |
| bVImaj7#11 (Dmaj7#11) | D2 | F#3 G#3 A3 C#4 |
| iv9 (Bm9) | B1 | D3 F#3 A3 C#4 |
| bIImaj9 (Gmaj9) | G1 | D3 F#3 A3 B3 |

Explore: 4 bars each (22.3 s loop). Arena: 2 bars each. At most two pad notes move per change.

**Boss loop**: `i(maj9) | biii7 | bIImaj9(#11) | V7b9`, 2 bars each

| Chord | Bass | Pad/choir |
|---|---|---|
| F#m(maj9) | F#1 | E#3 G#3 A3 C#4 |
| Am7 | A1 | G3 A3 C4 E4 |
| Gmaj9#11 | G1 | F#3 A3 B3 C#4 |
| C#7b9 | C#2 | E#3 G#3 B3 D4 (a diminished 7th) |

The last chord is the only place A3 disappears, so it is the only real gasp in the score.

**Safe room / shop**: `bVImaj9 | bIII6/9 | bVIIsus2 | i11`. **Level clear**: `bVI | bVII | I(add9)`, A3 finally rises to A#3. **Death**: `iv6 | i`.
**Arena variant (tonic pedal)**: same upper chords over a held F#1. Tenser, and cheaper to follow by ear.

### Tones
- **Pad**: 3 saws per note at -7/0/+7 cents, wow .08% at .55 Hz, 0.5 s attack/release, two 12 dB LPs at 900-1800 Hz, HP 170. LFO the cutoff +-25% over 11-19 s.
  Pre-render one buffer per chord at **22,050 Hz**: nothing above 5 kHz is lost and memory halves.
- **Music box / intercom chime**: partials 1 : 2 : 6.27 : 17.55, levels 1/.25/.22/.05, t .9/.5/.10/.03 s. 6.27 and 17.55 are the
  real overtones of a clamped tine [S45]; higher partials should die faster [S46]. LP 7 kHz, dotted-8th echo (261.6 ms), feedback .35, LP 2.5 kHz.
- **Wordless choir**: two detuned saws + 6% noise through parallel band-passes. "Ah" ~700/1220/2600 Hz, bandwidths 130/70/160 (male reference) [S47];
  alto "oo" ~325/700/2530 Hz [S48]. 5 Hz vibrato at .3% entering after .4 s. Morph oo -> ah as intensity rises. Pre-render.
- **Building hum**: real mains hum (50/100 Hz) sits about a third of a semitone above G1/G2 and would beat against the sub. Tune the
  hum to F# instead (92.5/185/277.5 Hz), -40 dB [D].

### Motif rules
Cells of 3 notes from {G#, A, B, C#, D}, answer in the next bar with the last note changed, 40%+ rests, leap at most an octave, avoid stepwise runs
over 3 notes. A starter over two bars of 16ths: step 1 C#5, step 7 A4, step 11 B4, step 28 G#4. Never quote a known tune.

---

## 5. Adaptive layering

Sources: vertical layering adds/removes layers of one piece; horizontal resequencing swaps segments; hybrids are proven in shipped games [S49][S50].
FMOD lets transitions snap to bars, beats or smaller [S51]. Middleware waits for cue points by default [S52]. No source gave
hysteresis or timing values, so those below are ours [D].

**Rule zero:** every layer is always derived from the same `bar` and `chord` counters. Any layer can then enter on any bar and be right.

**Intensity**
```
raw = .45*min(1, enemiesNear/12) + .25*min(1, dmgDealtPerSec/ref) + .20*(elite?1:0) + .10*(1-hp)
I follows raw: rise time constant .5 s, fall 6 s
level up at   .12  .32  .58    level down at  .05  .20  .42
boss sets level 4 directly; never inferred
```
- Up: may jump several levels; applied at the **next bar line** (worst wait 1.40 s, average .70).
- To hide that wait, **react now**: on the next 16th play one hit (crash + sub, or reversed crash), and open the pad filter over 200 ms.
- Down: one level at a time, after 4 bars minimum at the current level, on 4-bar lines only. Prefer finishing the phrase to stopping.
- Boss: wait for the next 4-bar line (up to 5.6 s) under a riser, or start the intro at once if the boss has an entrance shot.

**Joins:** drums cut in hard on the 1 (8 ms fade), always with a crash or a 1-beat fill. Pads crossfade over 1 bar, equal power. Bass changes only on bar lines,
12 ms release. Leaving combat: LP the break 12 kHz -> 600 Hz over 2 bars, then stop it on a bar line while the pad rises 4 dB over 4 bars.

### Layers and levels

Gain = dB applied to each layer after it is peak-normalised. LUFS measured on 8 mono bars in both channels, before the master [M].

| Level | Drums | Bass | Harmony/top | Gains (pad/bell/sub/break/reese) | LUFS |
|---|---|---|---|---|---|
| 0 alone | crackle, room tone | - | pad LP 1.4k, bells | -14/-20/-/-/- | -25.0 |
| 1 uneasy | pattern D, LP 2.2k (4th order) | long subs | pad LP 1.2k, bells | -16/-22/-25/-9/- | -21.7 |
| 2 skirmish | A A A B, full band | sub on 1, 7, 11 | pad LP 950 | -19/-25/-23/-12/- | -20.4 |
| 3 arena | A B A C + edits, ride 8ths | 5-note sub + reese | pad, stabs on bar 4 | -20/-26/-22/-11.5/-16 | -18.4 |
| 4 boss, 184 | B C E F, dirty 10-bit copy, `tanh(2.2x)*.8` | + 808 hits | choir, boss chords | -20/-24/-22/-12/-14.5 | -16.9 |

The bench used the explore chords, patterns A-D, and no ride layer, choir or 808 hits, so expect levels 3-4 to come out a little hotter; re-measure.

Span is 8 dB from empty to boss: contrast without a jump scare. Put the music bus at **-2 dB** so SFX sit above it.

### Stingers
Must fit the current key [S53]. Take their notes from the current chord's table above.

| Event | Timing | Content |
|---|---|---|
| Rare drop | next 16th (87 ms max) | 4 chime notes a 32nd apart climbing chord tones, 1.2 s tail; music -5 dB for .6 s |
| Level clear | next beat | drums stop on the beat; D, E, F#add9 over 2 bars; A#3 bell; crackle returns |
| Low health | next beat, **once** | low piano-like F#1 + G1 cluster, music LP 6 kHz. Heartbeat kick for 4 bars, then fade it |
| Death | now | tape stop: a DelayNode after the break bus ramps 0 -> .9 s over 1.4 s (pitch falls to ~.36x), LP 8k -> 300 Hz, then iv6 - i on pad alone |
| Boss phase | next 4-bar line | void bar, then switch slice pool |

Players dislike constant low-health loops and heartbeats enough to mod them out; single cues, cues that fade, and a low-pass on the bus are the accepted alternatives. [S54][S55][S56]

### Ducking
Typical figures: 3-6 dB for kick/bass ducking, 10-15 dB for music under speech [S57]. Wwise HDR ducks by importance, not a detector [S58].
- [D] Trigger from game events, not a compressor: ordinary hits **0 to -2 dB**, big hits **-4**, boss slam / rare drop **-6**.
- Attack 15 ms, hold 80 ms, release 250 ms (`setTargetAtTime`, time constant = time/3). Take the *lowest* target; never add ducks together. Min .4 s between full ducks.
- Better than a full duck for constant melee: a peaking filter on the break bus, -5 dB at 1.8 kHz Q .7, driven by hits per second.

---

## 6. Web Audio practice

**Scheduler.** Timer wakes often, schedules everything due inside a window on `ctx.currentTime`. Usual values: 25 ms timer, 100 ms window [S59][S60];
IRCAM uses 100 ms / 150 ms and says the period must be shorter than the window [S61]. With WebGL on the main thread use **50 ms timer, 250 ms window** [D].
Plan each bar one beat before it starts, so level changes can be late. Chrome cuts background timers to once a second unless the page is audible [S62];
on `visibilitychange` fade out over 120 ms and `ctx.suspend()`; the audio clock stops too, so nothing piles up. After resume, if the next note is in the past, jump to the next bar.
`src/prototypes/arcana/audio/index.ts` already has this lifecycle.

**Costs measured here** (headless Chromium offline render, % of one server core; expect phones to be several times slower) [M]

| Graph | % |
|---|---|
| 24 buffer sources + gain, rate 1 / rate 1.1 | .47 / .86 |
| 24 saw oscillators / + LP each / + LFO on each cutoff | .84 / 1.60 / **4.4** |
| stereo convolver .5 / 1.2 / 2.5 / 5 s | .72 / 1.4 / 2.1 / **5.9** |
| WaveShaper none / 2x / 4x oversampling | .07 / .45 / .66 |
| DynamicsCompressor | .46 |
| 4 filtered feedback delays | .50 |

- **Budget [D]: 16 music voices** (break 3 overlapping, bass 3 oscillators, pad 2 crossfading, bells 4, choir 2, crackle/hum 2), 24 for SFX.
- One shared convolver, 1.2 s impulse or shorter. Long tails: pre-render them into the pad/bell buffers.
- Set filter/pan automation to k-rate, or step LFOs from the scheduler. Audio-rate LFO on cutoffs nearly tripled the cost above.
- **No AudioWorklet**: WebKit bugs report glitches from using one that last until the context is rebuilt [S63]; the same tracker reports PannerNode
  crackle [S64]. Use StereoPannerNode. Some reports are old and may be fixed.
- WaveShaper 2x oversampling for bass drive; none for the break, where aliasing is the point.

**Clicks.** Every slice: gain 0 -> 1 in **1.5 ms**, 1 -> 0 in **5 ms** before the stop. Start slices 1 ms before the onset. When a new slice chokes an old one, fade
the old over 4 ms. A 15 ms decay is reported as inaudible as a fade yet click-free [S65]. `cancelAndHoldAtTime` is still missing in Firefox [S66]: compute the
current value yourself (`Fader` in `src/prototypes/arcana/audio/kit.ts` does this).

**Master chain [D]**
```
music bus (-2 dB) -> duck gain -> \
sfx bus ---------------------------> sum -> HP 30 Hz -> limiter -> gain -3.4 dB -> soft clip -> out
limiter: DynamicsCompressor threshold -6, knee 0, ratio 20, attack .003, release .15
soft clip: WaveShaper, straight to .8 then curved to a ceiling of .89 (-1 dBFS), 2x oversampling
```
- **DynamicsCompressor adds make-up gain by itself.** [S67] Measured: -6 dB / 20:1 / knee 0 gives **+3.42 dB** on everything quiet; the defaults give +3.66 dB. [M]
  With knee 0: make-up = -.6 x (T - T/R) dB. Cancel it with a gain after the node.
- It also delays the signal by **6 ms** [M]. Never blend a compressed copy live with a dry one: it combs. Do parallel compression offline.
- It is not a brickwall: with 3 ms attack transients pass. Hence the soft clip.

**Loudness.** Targets for the whole game mix: mobile **-18 LUFS +-2, -1 dBTP** (Wwise) [S68]; portable consoles -18+-2, home consoles -24+-2 (ITU-R report) [S69];
Quest -16 [S70]. With the table above and -2 dB bus: level 3 music ~-20, level 4 ~-19, leaving room for SFX to bring the total to about -18.
Hits should peak 6-9 dB above the music [D].

**Phones.** Below ~350 Hz assume little. Level 3 measured -22.5 LUFS after a 350 Hz high-pass against -18.4 full range [M], so the balance holds up. Check in mono. Keep kick knock (118-330 Hz) and
snare shell (178-600 Hz) loud, because they carry the weight there.

---

## 7. Keeping it bearable for ten minutes

Evidence: repetition is a documented cause of listener fatigue and lost immersion [S71]; advice is 5+ minutes before a true repeat, contrast inside
the loop, and removing parts for a few bars [S72][S73][S74]. The link between heavy compression and fatigue is widely believed but thinly tested [S75], and no source
tied it to 2-5 kHz specifically, so the band limits below are precaution, not proof.

Rules [D]:
1. **Breath**: 4 half-time bars in every 32 at level 3+. No more than ~40 s of full density.
2. **Quiet floor**: after a fight, at least 16 bars (22 s) with no drums.
3. **Ratchet ration**: total ratcheted time under 1 beat per 4 bars at level 2, 2 beats at level 3, 3 at level 4. Never x6.
4. **Vary what listeners notice**: slice choice, edits, motif answer, filter position. Hold what they lean on: tempo, backbeat, A3, chord loop.
5. **Soft top**: hat peaks 10+ dB under the snare; break LP 12.5 kHz; energy above 5 kHz measured 5% at level 3 and 7% at level 4. Shelf -2 dB at 7 kHz after 3 minutes at level 3+.
6. **Keep transients**: no bus squash on the live mix; 3 dB or less of gain reduction, on peaks only.
7. **Long memory**: 3 takes x 6 patterns x seeded edits, plus 2 chord loops and 3 motif cells. Transpose the chord table -2 semitones per chapter (F# -> E -> D):
   new colour, no new assets. Raise any root that falls under ~41 Hz by an octave (D1 is 36.7 Hz).
8. **Player control**: separate music and SFX sliders, and a **"Calmer music"** switch that caps the level at 2, removes ratchets and the 184 step, and disables ducking. Default music at 70%.
9. Low health never adds a loop that lasts.

---

## 8. Build order

1. Clock + bar/chord counters + limiter chain. 2. Pad + bells + crackle (level 0 ships alone). 3. Kit + take + sampler chain in a Worker.
4. Slicer with grids A-D, no edits. **Listen; fix the kit first.** 5. Sub + reese. 6. Edits. 7. Intensity + joins. 8. Stingers + ducking. 9. Boss set. 10. Real-phone pass, mono pass, 10-minute pass.

---

## 9. Sources (read as search extracts)

- S1 https://blog.soundtrap.com/what-is-breakcore/
- S2 https://orphiq.com/resources/what-is-breakcore
- S3 https://forum.renoise.com/t/making-breakcore/44354
- S4 https://www.musicradar.com/how-to/how-to-program-6-different-jungle-and-drum-n-bass-grooves
- S5 https://blog.native-instruments.com/drum-and-bass
- S6 https://www.redbull.com/us-en/how-to-remix-drum-n-bass (160 BPM example)
- S7 https://blog.soundtrap.com/uk-halfstep-edm-guide/
- S8 https://www.melodigging.com/genre/halftime-dnb
- S9 https://www.musictech.net/tutorials/dnb-2/
- S10 https://www.redbull.com/us-en/how-to-remix-drum-n-bass
- S11 https://www.melodigging.com/genre/deep-breakcore (weak source)
- S12 https://www.masterclass.com/articles/breakcore-guide ; loop-form analysis: https://econtact.ca/12_4/britton_loop.html
- S13 https://blog.native-instruments.com/drum-fills/ ; https://www.musicradar.com/how-to/how-to-create-the-ultimate-snare-roll-build-up ; https://www.attackmagazine.com/technique/tutorials/10-snare-rolls-for-the-drop/
- S14 https://www.mixonline.com/recording/game-composer-winifred-phillips-429243
- S15 https://www.musicradar.com/tuition/tech/how-to-make-old-skool-jungle-style-breaks-464788
- S16 https://samplefocus.com/blog/how-to-produce-ghost-notes-for-organic-drums
- S17 https://beatkitchen.io/guides/electronic-music/03-drum-programming/
- S18 https://forum.renoise.com/t/making-breakcore/44354 ; https://forum.renoise.com/t/making-intricate-breakcore-idm/34022 ; https://forum.renoise.com/t/how-to-program-shuffle-percs/72210
- S19 https://www.attackmagazine.com/technique/beat-dissected/slicing-breakbeats-like-nia-archives/ (the 62% figure is from another Attack two-step piece)
- S20 https://www.mpc-forums.com/viewtopic.php?p=304308
- S21 https://www.attackmagazine.com/technique/beat-dissected/raw-drum-bass/
- S22 https://www.generativeart.com/on/cic/ga2001_PDF/collins.pdf (Collins, Further Automatic Breakbeat Cutting Methods)
- S23 https://csound.com/manual/opcodes/bbcutm/ ; https://sources.debian.org/src/csound/1:6.18.1+dfsg-4/Opcodes/bbcut.c
- S24 https://github.com/bencodec/BBenCut
- S25 https://rd.springer.com/chapter/10.1007/978-3-540-68888-4_11 (Fastl & Zwicker, Roughness)
- S26 https://acoustics.salford.ac.uk/?p=716 ; https://www.johndcook.com/blog/2016/08/17/acoustic-roughness-examples/
- S27 https://www.soundonsound.com/techniques/practical-snare-drum-synthesis ; https://www.soundonsound.com/techniques/synthesizing-drums-snare-drum
- S28 https://norgatronics.blogspot.com/2021/11/808-snare-mutations.html ; https://oramics.github.io/synth-kit/literate/snare
- S29 https://dev.to/sendotltd/sample-free-drum-synthesis-in-web-audio-building-kick-snare-and-hi-hat-from-oscillators-in-60-2c0k ; https://dev.opera.com/articles/drum-sounds-webaudio
- S30 https://sonoport.github.io/synthesising-sounds-webaudio.html ; https://oramics.github.io/synth-kit/literate/hihat
- S31 https://www.soundonsound.com/techniques/synthesizing-realistic-cymbals ; https://www.soundonsound.com/techniques/practical-cymbal-synthesis
- S32 https://www.rossum-electro.com/products/sp-1200/
- S33 https://blog.landr.com/sp-1200
- S34 https://attackmagazine.com/technique/character-crunch-replicating-the-sound-of-vintage-samplers/2
- S35 https://www.musicradar.com/tuition/tech/how-to-create-authentic-timestretched-jungle-breaks-with-akaizer-611255
- S36 https://blog.native-instruments.com/reese-bass/
- S37 https://www.musicradar.com/how-to/how-to-create-a-classic-old-school-reese-bass-sound ; https://www.avid.com/resource-center/how-to-make-a-reese-bass
- S38 https://emastered.com/blog/reese-bass
- S39 https://blog.landr.com/make-bass-audible-phone-speakers
- S40 https://www.sonarworks.com/blog/learn/make-your-mix-sound-great-on-small-speakers ; https://www.soundonsound.com/techniques/mixing-mobile
- S41 https://audiokinetic.com/en/blog/loudness-and-frequency-response-on-popular-smart-phones (iPhone 7 era)
- S42 https://www.waves.com/tips-for-great-mixes-on-small-speakers
- S43 https://www.musicradar.com/how-to/how-to-create-uplifting-liquid-dnb-chords
- S44 https://jamburgr-web.pages.dev/library/drum-and-bass (weak source)
- S45 https://www.emergentmind.com/visualizations/music-box
- S46 https://en.wikipedia.org/wiki/Additive_synthesis
- S47 https://ccrma.stanford.edu/~jos/filters/Formant_Filtering_Example.html
- S48 https://hajim.rochester.edu/ece/sites/zduan/teaching/ece472/projects/2016/Kardas_poster.pdf ; fuller tables: https://paulbatchelor.github.io/sndkit/vowel
- S49 https://etheses.whiterose.ac.uk/27365/1/Chapters/Chapter%203/Chapter%203.html
- S50 https://www.gamedeveloper.com/game-platforms/hybrid-horizontal-vertical-structure-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-
- S51 https://goldfirestudios.com/the-sound-of-arctic-awakening-adaptive-music-in-video-games
- S52 https://www.audiokinetic.com/qa/2053/immediate-transition-for-music-track-switch
- S53 https://online.berklee.edu/takenote/?p=14985
- S54 https://forums.ea.com/discussions/battlefield-2042-general-discussion-en/please-make-the-new-heartbeat-sound-a-toggle/7096981
- S55 https://tvtropes.org/pmwiki/pmwiki.php/Main/CriticalAnnoyance
- S56 https://www.nexusmods.com/fallout4/mods/25175
- S57 https://audio.com/blog/sidechain-compression
- S58 https://www.audiokinetic.com/en/blog/wwise-hdr-overview-and-best-practices-for-game-mixing
- S59 https://web.dev/articles/audio-scheduling (A tale of two clocks) ; https://github.com/cwilso/metronome/
- S60 https://github.com/mohayonao/web-audio-scheduler/ ; https://gist.github.com/adorsk/6890224
- S61 https://ircam-ismm.github.io/webaudio-tutorials/scheduling/timing-and-scheduling.html
- S62 https://developer.chrome.com/blog/background_tabs
- S63 WebKit bug reports (a search listing; the exact report was not opened): https://bugs.webkit.org/show_bug.cgi?id=230950 , 227199, 251091, 222098
- S64 https://bugs.webkit.org/show_bug.cgi?id=222098 (same caveat)
- S65 https://alemangui.github.io/ramp-to-value
- S66 https://caniuse.com/mdn-api_audioparam_cancelandholdattime ; https://bugzilla.mozilla.org/show_bug.cgi?id=1308431
- S67 https://lists.w3.org/Archives/Public/public-audio/2014JulSep/0008.html ; https://webkit.googlesource.com/WebKit/+/master/Source/WebCore/platform/audio/DynamicsCompressorKernel.cpp
- S68 https://audiokinetic.com/en/mastering-a-game-with-wwise-part1
- S69 https://www.itu.int/dms_pub/itu-r/opb/rep/R-REP-BS.2434-2018-PDF-E.pdf
- S70 https://developers.meta.com/horizon/documentation/unity/audio-loudness-meter-overview/
- S71 https://etheses.whiterose.ac.uk/id/eprint/38684/1/Worrall%20PhD%20Thesis%202025.pdf
- S72 https://audient.com/tutorial/composing-music-video-games/
- S73 https://gamedeveloper.com/audio/rethinking-the-audio-loop-in-games
- S74 https://ttcd.co.za/?p=796 ; https://itch.io/post/12830168
- S75 https://repository.uwl.ac.uk/id/eprint/2068/ ; https://en.wikipedia.org/wiki/Listener_fatigue

Conflicts worth knowing: breakcore tempo (150-360 reported), D&B swing (none vs 62%), 808 snare tuning (238/476 nominal vs ~173/336 measured),
phone roll-off (220 to 800 Hz).
