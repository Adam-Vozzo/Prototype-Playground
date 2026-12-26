# Sound and music

**What this is.** All of it is synthesised in a worker when it's needed; there are no audio files. `audio/bank/` (every single sound by name, all thirty animals, with the length and shape of each tell: read the top of `bank/index.ts`), `audio/scores/` (music per region and boss), `sound.ts` (plays them in the room), `levels.ts` (everything's loudness), `space.ts` (rooms' echoes), `life.ts`.

**Where it stands.** Its builder stopped on 25 December at 09:05, mid-way, and wrote no page. The new player is in, and the settings have separate levels for music, sounds, bells and the interface. A search of the code finds 125 names asked for and six with nothing behind them (an unknown name is silence, not an error): `carder.draw`, `carder.arm-off`, `shears.whet`, `reed.swish`, `hero.fling`, `lint.push`. Rooms that came later may play others by variables, which the search can't see.

**How to work on it.** `node tools/underloom/listen.mjs bank` lists every sound with length and loudness; `node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/audio.js` checks that they can be heard, don't clip and end.

**Never done:** nobody has *listened*. Every judgement so far is from numbers and curves. On a machine with speakers that is the first thing: play the opening with your eyes shut. Then: does every region have one sound of its own that one would know blind? Does the Beat, which people must dance to, feel like a pulse? Is there silence anywhere?
