# Sound and music

**What this is.** All of it is synthesised in a worker when it's needed; there are no audio files. `audio/bank/` (every single sound by name, all thirty animals, with the length and shape of each tell: read the top of `bank/index.ts`), `audio/scores/` (music per region and boss), `sound.ts` (plays them in the room), `levels.ts` (everything's loudness), `space.ts` (rooms' echoes), `life.ts`.

**Where it stands.** Its builder stopped on 25 December at 09:05, mid-way, and wrote no page. The new player is in, and the settings have separate levels for music, sounds, bells and the interface. What is still silent is listed below.

**How to work on it.** `node tools/underloom/listen.mjs bank` lists every sound with length and loudness; `node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/audio.js` puts all of them through the game's own player into a file nobody hears and checks that they can be heard, don't clip and end; with `--query part=wind`, that five minutes of the opening's wind never repeat.

**The great opponents.** Until 27 December none of them made a sound of its own: `boss.<id>.*` was asked for and didn't exist. Now the Snarl, Mr Snell and the Treadler have voices (`audio/bank/foes.ts`); the other nine are still silent. A warning is one sound, named after the move (`boss.<id>.tell` is no longer asked for), made at the exact length of that move and cut off if the move is. Its gesture says what to do, the same for everybody (`audio/bank/warn.ts`): a slide up, jump; a fluttering slide down, duck; knocks closing up, get away; a breath, get behind; a tock, strike now. To give the next one a voice: a `Throat`, a table of its moves, and the eight other words. `Fight` asks for all of them as soon as its room stands, and doesn't wake anybody until they are there (two seconds at most).

* `node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/voices.js --query "who=snarl"`: is anything asked for that nobody has made? With `part=loud`: 6 dB over music and room at 10 m, nothing clips, nothing lasts too long. With `part=ready`: is it all there in time, and what does that cost?
* `node tools/underloom/listen.mjs fights`: a page to listen to and a sheet of pictures for each, in `out/fights/`, with the small sounds of the first hour and all the blows besides; fails if a warning's shape doesn't fit the move's first answer.
* `audio/synth.ts` and `audio/music.ts` are what the game sounded like before the bank. Nothing uses them any more; they can go.

**Where a warning comes from** moves with the body while it lasts: `sound.play` takes a function for the place, and the player asks it again every frame. Moves that are answered alike but come from elsewhere differ in what fills the gaps between the knocks (`comes` in `warn.ts`): dust from `above`, a swinging whoosh on the way `past`, a creak `along` the floor.

**Blows, landing.** Every blow of all twelve makes a sound where and when it lands, without anybody writing it: `bosses/landing.ts` reads off the move how it comes (down, down with all its weight, round, past, or running out along the floor) and has one word per opponent for what of; `audio/bank/blows.ts` has thirteen stuffs. A new opponent is one line. An opponent's own file needs a sound for a blow only if it is something else altogether (the Kite's `thunder`, the Provost's `pluck`).

**Sounds that go on for minutes** may have a `stray` on their card (`audio/stray.ts`): the strip that goes round is even, and gusts, brightness and pitch are made up as it goes, so there is nothing to learn. So far only `wind`.

**Still silent** (asked for, not made), found by writing down every name in scripted fights and on the way from the opening to the town, and by reading the code for the rest:

| Where | Names |
|---|---|
| Straw Man, Carder, Dowager, Provost, Murrey, Reader, Tinea, Kite, Pike | `boss.<id>.` `wake` `hurt` `armour` `down` `turn` `end` `settle`, and every move's own name |
| in those fights besides | `carder.draw` `carder.arm-off` `shears.whet` `card-flip` `crate-smash` `line-taut` |
| a scene in the Drifts, a machine in the Cards | `crate-break` `level` |

**Never done:** nobody has *listened*. Every judgement so far is from numbers and curves. On a machine with speakers that is the first thing: play the opening with your eyes shut. Then: does every region have one sound of its own that one would know blind? Does the Beat, which people must dance to, feel like a pulse? Is there silence anywhere?
