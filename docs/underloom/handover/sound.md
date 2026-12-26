# Sound and music

**What this is.** All of it is synthesised in a worker when it's needed; there are no audio files. `audio/bank/` (every single sound by name, all thirty animals, with the length and shape of each tell: read the top of `bank/index.ts`), `audio/scores/` (music per region and boss), `sound.ts` (plays them in the room), `levels.ts` (everything's loudness), `space.ts` (rooms' echoes), `life.ts`.

**Where it stands.** Its builder stopped on 25 December at 09:05, mid-way, and wrote no page. The new player is in, and the settings have separate levels for music, sounds, bells and the interface. What is still silent is listed below.

**How to work on it.** `node tools/underloom/listen.mjs bank` lists every sound with length and loudness; `node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/audio.js` puts all of them through the game's own player into a file nobody hears and checks that they can be heard, don't clip and end; with `--query part=wind`, that five minutes of the opening's wind never repeat.

**The great opponents** all have a voice since 27 December: `boss.<id>.*`, twelve times. **To change what one of them is like, change its line in `audio/bank/dials.ts`** (higher or lower, louder, darker, rougher), run `listen.mjs fights` and press the buttons. What it is made of is its `Throat` in `foes.ts` (Snarl, Snell, Treadler), `foes2.ts` (Straw Man, Carder, Dowager, Murrey) or `foes3.ts` (Provost, Reader, Tinea, Kite, Pike).

A warning is one sound, named after the move (`boss.<id>.tell` is no longer asked for), made at the exact length of that move and cut off if the move is. Its gesture says what to do, the same for everybody (`audio/bank/warn.ts`): a slide up, jump; a fluttering slide down, duck; knocks closing up, get away; a breath, get behind; two notes meeting, come in close; a pull and a tock, strike now. A move that costs two hearts is an octave lower, with weight. One name has one gesture, so a move must have the same first answer in every phase. Nothing else may sound like a warning while one lasts: a noise that belongs to it goes into it (`with`), it isn't played on top by the body. `Fight` asks for all of them as soon as its room stands, and doesn't wake anybody until they are there (two seconds at most). A sound the body plays by itself stands in `also` in `bosses/landing.ts`, so that it is ready too.

* `node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/voices.js --query "who=snarl"`: is anything asked for that nobody has made? With `part=loud`: 6 dB over music and room at 10 m, nothing clips, nothing lasts too long. With `part=ready`: is it all there in time, and what does that cost? With `slow=1.6`: does it still fit when the player has asked for longer warnings?
* `node tools/underloom/firefox.mjs --only firefox --area sampler --script tools/underloom/checks/voices.js --query part=live`: does a warning reach the loudspeaker in Firefox, and how soon? (`part=loud` needs Chromium.)
* `node tools/underloom/listen.mjs fights`: a page to listen to and a sheet of pictures for each, in `out/fights/`, with the small sounds of the first hour and all the blows besides; fails if a warning's shape doesn't fit the move's first answer.
* `audio/synth.ts` and `audio/music.ts` are what the game sounded like before the bank. Nothing uses them any more; they can go.

**Where a warning comes from** moves with the body while it lasts: `sound.play` takes a function for the place, and the player asks it again every frame. Moves that are answered alike but come from elsewhere differ in what fills the gaps between the knocks (`comes` in `warn.ts`): dust from `above`, a swinging whoosh on the way `past`, a creak `along` the floor.

**Blows, landing.** Every blow of all twelve makes a sound where and when it lands, without anybody writing it: `bosses/landing.ts` reads off the move how it comes (down, down with all its weight, round, past, or running out along the floor) and has one word per opponent for what of; `audio/bank/blows.ts` has thirteen stuffs. A new opponent is one line. An opponent's own file needs a sound for a blow only if it is something else altogether (the Kite's `thunder`, the Provost's `pluck`).

**Sounds that go on for minutes** may have a `stray` on their card (`audio/stray.ts`): the strip that goes round is even, and gusts, brightness and pitch are made up as it goes, so there is nothing to learn. So far only `wind`.

**Still silent:** no name that the game asks for, as far as scripted fights, the way from the opening to the town and a reading of the code show. The second bouts don't exist yet; the plan wants the Provost's to be without any sound, and as things are its warnings would sound there too.

**Never done:** nobody has *listened*. Every judgement so far is from numbers and curves. On a machine with speakers that is the first thing: play the opening with your eyes shut. Then: does every region have one sound of its own that one would know blind? Does the Beat, which people must dance to, feel like a pulse? Is there silence anywhere?
