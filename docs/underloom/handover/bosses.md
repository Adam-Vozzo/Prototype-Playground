# Handover: the bosses

## What this is
Eleven boss fights on one framework, each in its real room. Files, all in `src/prototypes/underloom/`: `bosses/fight.ts` (how every fight runs), `moves.ts` (moves as data, and the judge), `bits.ts` (ropes, cords, waves), `bot.ts` (a hero who plays by script), `yard.ts` (bare arena), `index.ts` (`boss(room, id)`, prizes, second bouts), then one file per boss; models in `models/`, made by `tools/underloom/<Boss>/`.
Read in this order: [bosses.md](../bosses.md) (how to build one), [score/bosses.md](../score/bosses.md) (what each should become), then `bosses/snarl.ts`.

## The Snarl, 27 December: how a blow is answered
A newcomer said: "My jumping hit flashed white and barely dented the bar. Hitting fingers got old. Holding still to sew felt wonderfully risky." What was behind it:
- **The top of the heap was out of reach.** Its open hand is worth 2.6 blows from above, but since the jump was lowered to 1.8 m nobody got up there from the floor: the careful hero took 110 to 158 s, up to 94 of them in the second phase, and the one who only bashes won faster (41 to 49 s). Now it falls flatter, what keeps the hero out sinks with it, and a plunge on to the top counts as one into the hand. Bashing loses again.
- **Struck anywhere, all of it went white.** Now 1.5 m round the blow do, and only where it gives. The hand flies off and splays, thread comes out of it (grey from rope, gold from the end), a plunge into the hand stops the frame for 0.12 s and sounds of its own.
- **Its hands were forgotten with every move.** `wears: true` on a phase: what it is dealt adds up until it goes down, its hands shake more and more on the way, and it can't be knocked down again out of being down.
- **Sewing:** both hands come across the floor towards whoever does it, and stop short. They do no harm by that.
**Look for the same in the others:** things meant to be plunged on to from the floor, made when one jumped higher. And `strain` without `wears` still counts what is dealt while it lies there, so that some can be kept down by whoever goes on hitting.

## How long they take, 28 December
The owner played it all and was bored by "bossfights that dragged on". Measured with `tools/underloom/boss/pace.js` in the real rooms, least kit, 40 stitches so that nobody dies of it; the mean of two seeds (9 and 86). *Best* is the careful script. *Middling* (`style=middling`) strikes only when it is open and 0.3 s late, never plunges, never uses pots or pins, and doesn't dodge every third move. *Shut* is the share of the time in which no blow or plunge within reach would give half or more: that is the drag. A person takes longer than either.

| On the road | Best before | after | Middling before | after | Shut (middling) before | after |
| --- | --- | --- | --- | --- | --- | --- |
| Snarl | 66 s | 67 s | 78 s | 72 s | 40 % | 41 % |
| Dowager | 83 s | 70 s | 70 s, and one run that stalled | 61 s | 53 % | 50 % |
| Provost | 80 s | 79 s | 78 s | 77 s | 67 % | 66 % |
| Reader, as second Hand | 83 s | 77 s | 126 s | 129 s | 62 % | 62 % |
| Murrey, as third Hand | 91 s | 67 s | 208 s | 129 s | 68 % | 63 % |
| Treadler (old body, first Hand) | 104 s, and one run that ran out | not measured | 258 s, and one run that ran out | not measured | the measure doesn't know climbing | |
| Snell | 79 s | 81 s | 168 s | 150 s | 59 % | 52 % |
| Carder | 88 s | 49 s | 308 s | 144 s | 29 % | 26 % |
| Pike | 144 s | not measured | 272 s | not measured | 56 % | |
| Tinea | 65 s | not measured | 81 s | not measured | 65 % | |
| Kite | 70 s | not measured | 71 s | not measured | 43 % | |

What was done: `choose()` asks nothing a third time while something in reach has been asked less than twice; what is asked a third time all the same leaves it open half as long again. The roll that sent an opponent straight on into another move, oftener with every Hand gone (`eager`), is taken out: it cost Murrey as third Hand 35 to 45 s, all of it time in which he is shut. (`eager` is still allowed on a plan so that the Treadler's file compiles; nothing reads it.) A blow beaten back counts as three, and puts it down for 2.2 s instead of 1.7. Murrey and the Carder have less health. No harm to the hero was added.
**Not done:** the share shut has hardly moved for the Provost, the Reader and Murrey, because waits and openings are as they were; nobody has cut `rest` or lengthened `recover` yet. Pike, Tinea and Kite: see 29 December below. The way back after a death was timed for the Snarl alone. Why one middling run against the Dowager stalled before the change isn't known; it hasn't happened since, in two runs.

## The Treadler and the Carder, 29 December
**Rule for all of them:** a weakness one can find by looking: hinted at in the room before, said plainly by the Lens (`cards.ts`), and a triumph when used. It never replaces playing well.
**The Treadler.** The owner: "i cannot figure out how to damage her at all". Now her body says where: of the bright seam up her back only the next stretch is pink, beads of light run ahead of the climber to it, and struck, the whole seam answers upwards. The lamp at her ear is dark for two thirds of the fight, then lights with a stroke of a bell. Knocking at it with the Crook works (7 % a knock), so does listening there (10 s, was 15); ringing the Small Toll beside it is the triumph: 34 %, and she holds still. Elsewhere on her the bell only makes the lamp tremble. Whoever falls off is lifted back to her lap by a string of bubbles instead of climbing for 40 s. Behind her lap there was a gap down on to the board she sits on, right under her: in two of six middling fights the hero fell in and stood there for forty seconds, and a person might never have got out. A second string of bubbles brings them back up by itself in three seconds (`boss/gap.js`). Head and shoulders are solid to the lens, and only the one coil that stands between lens and hero gives way. Each line is said once. The slate in the chapel shows it: somebody small ringing a bell at a big ear.
**The Carder.** One blow of the Loom Weight on a running wheel jams it for 9 s, bends it for good, drops its arm and opens the machine for 3.6 s; the Weight fits itself for that blow. Pins do the same, smaller. Less health, longer openings, no `draw` in the last part. In the Picker Hall a small one stands still, with a Weight in its wheel.
Measured with `checks/arenas.js` in the real rooms:
| Player (stitches) | Treadler before | after | Carder before | after |
| --- | --- | --- | --- | --- |
| Careful, 5 | 140 s | 52 to 85 s | 48 s | 35 s |
| Careful, 3 | 129 s | 66 to 72 s | 52 s | 34 s |
| Middling, 5 | lost three of three | 76 to 91 s in three runs, two of them after one death | 144 s | 91 s |
**Not certain:** in the last part strands of her floating hair still pass the lens now and then (`boss/lens.js`); they are dithered and the hero was never hidden. Thrown off her 80 times (`boss/falls.js`), the hero had something of hers before them 373 times and it gave way in all but two, for a tenth of a second. Nobody who doesn't know the answer has tried either fight.

## Pike, Tinea and the Old Kite, 29 December
Same rule: a weakness one can find by looking, shown in the room before, said plainly by the Lens (`weak` in `cards.ts`), and a triumph when used.
**Old Pike.** Its mouth is dull inside while it is too soon and blazes just before it shuts. Struck then, it chokes and rolls belly up for 3.4 s (4.4 s after the gulp), all of it soft (`daze` on a move). Its flanks give half a blow between moves, nothing much while it is winding up. Less health, longer openings.
**Dam Tinea.** The lamp or candle she is about to hit flares. Candles count as lamps. She goes for one first when she takes off, and lies there for 5 s. The peaceful ending is as it was, with more to it: a breath out for every light put out, and a wing over whoever sits by her head.
**The Old Kite.** As it wakes the storm strikes the key and light runs up the string. The key hums before each stroke, with a ring round it for whoever stands there. The first move is always the lightning, and after a flight nobody can reach comes one that ends on the ground.
Measured with `boss/pace.js` in Node, seed 9, 40 stitches; *shut* is the share of the time in which nothing gives. A person takes about twice as long.

| | Careful before | after | Middling before | after | Masher before | after | Shut, careful / middling, before | after |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Pike | 71 s | 29 s | 188 s | 99 s | 44 s | 23 s | 53 / 49 % | 33 / 28 % |
| Tinea | 32 s | 28 s | 82 s | 61 s | 25 s | 21 s | 58 / 62 % | 31 / 31 % |
| Old Kite | 40 s | 27 s | 71 s | 59 s | 69 s | 41 s | 53 / 41 % | 31 / 30 % |

With five stitches, middling, `checks/arenas.js`, after: Pike won at the second try (88 s, before its tail was put back into parts two and three; not tried again since), Tinea at the first (71 s), the Kite at the first (55 s). The Snarl with three: at the first (70 s).
**Hints in the room before** (seen from the game's own camera; none has words):
| Boss | Weakness | Hint |
| --- | --- | --- |
| Snarl | grabs only what moves; still, its hands shut on nothing and it is open for 2.4 s | Thrums stair: a one-armed knot snatches at a swinging button, never at a still one (`thrums/clutch.ts`) |
| Pike | the red roof of its mouth | Eel Race: a young pike's skull, a hatpin through a red palate (`treadles/jaw.ts`) |
| Tinea | flies into what is lit | Eaten Hall: her print in white dust round a bent lamp (`moth/scorched.ts`) |
| Old Kite | lightning up the string from the key | Slate Field: a small kite whose key the storm strikes every 15 s (`crown/snagged.ts`) |
| Carder, Treadler | the Loom Weight; a bell at her ear | the stopped engine in the Picker Hall; the slate in the chapel |
| Dowager, Provost, Murrey, Reader, Snell | the loop under the chandelier; a noise where one isn't; another colour in the vat; changing Crook heads; a blow as the waistcoat shines | from the helper who has them. All are told in words (a card, a toast or a note), so "without a sign that says so" isn't met there. Their fights weren't touched or measured again |
**Trinkets:** the Tomato Pincushion with the Carder (was in the Last Pedal), the Eel Sinker with Pike (was with the rods), the Puffball with Tinea (there already). Where the first two lay there is lint now (`tr-lint-foot`, `tr-lint-rods`).
**Weak still:** Pike's snap is hard to answer by the book: it often begins four to five metres off, and in the water the hero doesn't always get to the mouth in time (the careful script managed about one in three; the gulp, which pulls, works every time). Circling nearer (`far` in `roam`, 5.2 m) would be the first thing to try. Whoever only bashes still beats Pike and Tinea in about 22 s with forty stitches, losing five to seven: with five they mostly die. Tinea's peaceful ending was done by script (`boss/peace.js`: settled, nobody hurt). The same script did **not** manage Pike's eel (it found none in the room) or the Kite's chick (it slept on): whether that is the script or the fights isn't known. Nobody who doesn't know the answers has played any of them.

## Where it stands
**Every fight can be begun, lost, tried again and won, sets its flag, leaves its prize and opens the way on. None is good enough yet** against [bar.md](../bar.md): they stand, they don't dance. Nobody has ever played one by hand; everything below is a scripted hero in the real room (`checks/arenas.js`, 25 December).

| Boss, room | Least one can have | Late, other Hands gone | What its dance should be |
| --- | --- | --- | --- |
| Snarl, thrums.knot | won, 57-90 s | 66 s | Let it throw itself out, hit what it threw; its four cords go one by one |
| Carder, drifts.blowroom | 79 s | 52 s | A machine in four; a pin takes a beat out of it |
| Dowager, creel.dowager | 72-87 s; with the Ladder alone 85 s | 78 s | Make her cut the wrong cord; then one stroke, both standing still |
| Murrey, dye.redroom | 82-88 s | 93 s | Round and round with him, in the colour he isn't in |
| Tinea, moth.tinea | 60 s | 66 s | Which light can you do without? |
| Provost, harness.court | 75 s | 85 s | Make your noise where you aren't |
| Pike, treadles.pikepool (optional) | 122-178 s | 141 s, 8 stitches lost | Nothing, nothing, all; then it has drunk its own pool |
| Treadler, treadles.foot | 75-89 s | 147 s, 3 stitches lost | Climb with the tide; nothing to hit |
| Reader, cards.reading | 77 s | 79 s | Never the same thing twice |
| Kite, crown.roost | 58 s | 50 s | Be taken up by it, and finish on its back |
| Snell, reed.fell | 79 s | 95 s, second try | A duel whose floor grows by a row an exchange |

A person will take about twice as long as the script. "Late" was meant to have nine stitches, but the room gave back five, so it is harder than it sounds.
**Second bouts: none exists.** The framework can do them (`again` on a plan; the Straw Man has one, tried), the words and knots are in `story/bouts.ts`, the flags in the plan (`#dowager-again`, `#dyer-again`, `#provost-again`, `#treadler-again`, `#reader-again`). Until a plan has an `again`, nobody asks. No door needs them.
**Peaceful endings:** the Treadler's is the ordinary way to win her, and works. Built, but **I have no record of a run that used them**: the Dowager's page (`gap`; since 26 December one shows it to her oneself, or fights), Pike's eel, the Kite's chick (`kite:chick`), Hob for the Provost. The Snarl, the Carder, Murrey and the Reader have none. Try these before anybody relies on them.
**The Snarl is rope now** (27 December, `bosses/snarl-rope.ts`): of `Snarl.glb` only the bones are used, and three-strand rope is laid over them with `Clay` (`bosses/clay.ts`). Six turns go over and under one another round a hole, and in the hole is the only gold. It is dark blue because everything in Knot Hall is brown: other dyes were tried there, and mid grey sinks into the walls. `strewn()` says where each turn lies when it is over, for the last pose and for the heap one finds on coming back. Built in about 110 pieces, none over 8 ms: `Snarl.glb` itself is down to its 57 bones (`tools/underloom/Snarl/bones.mjs`, after `build.py`), 9 KB and 2 ms to read instead of 159 KB and 5 ms and a sheet to unpack; blows, reach and timing are as they were. The shadow of its swing goes as far as the swing does, round the bend at the edge of its circle too (`Under.set`, `by`): before, it ended 4.4 m past the hero, and whoever ran straight away was hit at 7.5 to 8 m.
**Dam Tinea has fur** (27 December, `bosses/tinea-body.ts`; how she moves is still in `tinea.ts`): coarse locks on her back and down of single fine hairs round her face (`fine` in `tufts`), 62,000 triangles in all, drawn before the room and her face first (`renderOrder`), which is what keeps her as cheap as the old body, a dark face in a white ruff, cloth wings, and one orange eye on each. Her own eyes are black and have nothing in them but the lamps that are lit (`mirror`): put them out one by one and they go out in her as well. Putting them all out and sitting still by her head was tried by script: she settles after 5 s, flag set, nobody hurt. Built in 110 to 125 pieces. **Stunned, she keeps her wings up** (`stuck` in `tinea.ts`), as they were when she came down: spread flat they lay over whoever came to strike, with the old body too. Counted from eight places round her: no wing hides the hero or her head from any of them (from behind, her own body still hides the head). Where a wing is between the lens and the hero it gives way (`uThin`). **When a blow takes two she is red underneath** (`belly`, `burn`) and not charred in flecks like iron and wood (`uHeat`): on hair that is a pattern.
**Master Murrey is an old badger now** (27 December, `bosses/murrey-body.ts`), as his card in the Logbook has it, dyed black. `Dyed` is `Clay` with two colours at every point, wet and dry, and `Steeping` goes from one to the other: when the room drains he dries from the cap down (4 to 10.5 s), and his stripes and his pale beard come up. The white shirt is where to strike, and it brightens softly while he is open to it. `stand` in `murrey.ts` keeps the paddle either in the vat or out over its rim; it still brushes the staves for a frame or two on the way across. None of it touches `f.rand`, so seeded fights come out as they did.

**Mr Snell has a face, hands and a waistcoat** (27 December, `people/snell-body.ts`). His model is as it was, with its bones, coat, hat, gloves and tape; head, neck, bill, hands, legs and what he wears under the coat are modelled over it when he is first wanted, once for the whole game, and shared by the person and the fighter. `ready()` in `people/snell.ts` waits for that, so load him through it. The waistcoat is where to strike: `shines` brightens it softly while he is open, and takes the gilt out of his bill, fingers and edges while he is about to cut: dark blue steel, because he lifts it against a pale sky. What goes under the coat has to stay slimmer than the coat (look at him in `roll.office`). Neighbouring points of a thin strip must not differ much in colour: seen edge on it twinkles in black and white.
**The Dowager answers a blow** (27 December). "She flies down and then doesn't fight" was true: a step off her round of boards into the gallery (2.4 m) and she buffeted the air overhead for ten seconds, then from one frame to the next was back on her rail, whole and asleep. Standing on one of her own shelves counted as gone too. Now she stops eight metres off, bends down to look, calls, waits 20 s, and flies home where one can see it; the shelves count (`over`, `patience` on a plan). In the air she keeps to 7.5 m round the middle and 5.6 m up, and after two moves up there the third is always the stoop. Her points really stick in the boards now (`stuck` in `fauna/rigs/shears.ts`; before, her head stayed 3 m up): that is the place to come down on, her head at 0.5 to 0.9 m, for whoever has the pin or only the Ladder. She wears down (`poise`, `wears`) in the first and last part. Her umbrella thins when the picture is taken through it (`uThin`).
**The Snarl's first part tells one why** (27 December). Somebody who only bashes was watched, stitch by stitch: the first blow of the whole fight came from an arm that went up over and behind its head, out of the picture, while they were beating the other hand. Now the arm goes up that they are standing at, and the slap and the clap lay the same shadow on the floor as the second part does. No number is softer. Such a hero still loses three of three after 27 to 31 s, and is on their feet after 3.5 s, back in the room after 6.

**Where one can come down on them, and does hitting keep them down?** Measured on 27 December, the careful script in the real room with the least kit; a plain jump is 1.8 m, so a top up to about 1.7 m can be landed on, and up to about 2.2 m only just caught. Nothing here has been mended.

| Opponent | Can be plunged on (`pogo`) | Its top when open | From the floor? | Kept down by going on hitting? | Would a newcomer know within 30 s HOW it is hurt, and by what? |
| --- | --- | --- | --- | --- | --- |
| Snarl | crown, heart (2.4 to 2.6 times a blow) | low, by design | yes | no: `wears`, not counted while down | **Yes.** It throws a hand at one, the hand lies there, goes pale where it is struck and drops lint; the bar moves (31 % in 30 s of bashing) |
| Dowager | head (2.4 times) | 0.5 to 0.9 m | yes | no, the same | **Yes.** Points in the board, her head with the violet bow at one's feet, pale where struck, feathers (29 % before she flies). Then for two moves there is nothing to reach, only her shadow |
| Carder | a jammed or stuck arm's comb (2.4 or 1.6 times) | low while the arm lies there | yes | no: only the first pin in a wheel stops all of it, later ones only that arm | Meant to be **yes** since 28 December: somebody's old pin holds one arm, the drum carries blows off to the lit wheels. Judged from stills by its maker |
| Murrey | the paddle, when it lies over the rim (2.4 times, and fells him) | low while he is open | yes | no | Meant to be **yes** since 28 December: the wrong pots are lit, run at him over the floor, and he looks at them. Judged from stills by his maker |
| Tinea | body, head, tail | 2.7 to 2.9, 2.1 to 2.3, 2.2 to 2.4 m; head 1.5 for a moment after her dive | no: a minute of trying, not once | no. Only a dive into a lamp | **Yes, while she sits**: a big soft face (30 %). In the air **no**: white mist, legs overhead, and that a lamp brings her down only shows if she happens to hit one |
| Provost | its crown, when its head is down (2.4 times) | low while it is open | yes | no. The bell, then deaf for 9 s | Meant to be **yes** since 28 December: upright it is shut and rings visibly, head down it is open. Judged from stills by its maker |
| Pike | body, tail; the head counts too | 1.7 to 1.9 m; in his drop up to 8 | on the edge: a minute of trying, not once | nearly: a pin in his mouth, 3 to 5 s down, again after 6 | **Half.** Tail and flank take blows (30 %), his head is bone and rings. The mouth and the pin only by trying |
| Treadler | nothing, nothing is to be hit | - | - | - | **No.** Nothing one does with the stick does anything, and that one has to climb to her ear nothing says. The owner was stuck here. (Somebody else has her) |
| Reader | gown | 3.5 m | not on top; a plunge along its side counts and bounces | no. Its cards run out, or the bell, then 14 s | **That, yes; when, no.** The gown takes blows (31 %). For 20 s of bashing the hero was out of sight behind the gown |
| Kite | body, head, knot | 1.8, 2.3 to 2.5, 2.5 m on the ground; 8 m in the air | body yes, 19 times in a minute; head and knot from its back | no. Only its own lightning | **Half.** When it stoops it lies there, and one beats it (16 % in 23 s). In the air nothing to reach; that lightning down its key fells it one learns by being struck oneself |
| Snell | him | 2.3 m striding, 2.6 otherwise | no | never down at all | **Yes, from being a person**: one hits him (31 %), and his waistcoat brightens while he is open. After a minute and a half of talk, though, if nobody presses on |

The last column: a hero who only bashes, filmed for the first half minute of each (`boss/film.js`, `style=masher&hp=12&every=2.7`), and what their blows took meanwhile. The judgement is from stills, by one who knows the answers; no newcomer has been asked. The game itself says nothing in words during a fight: `says` and `does` only appear in the Logbook's card. What nearly all share: a blow while it is shut takes a third and still turns the whole of it pale, only less; the ring instead of the dull sound is all that says so, and with the sound off *when* has to be guessed from the bar. `struck` and `pale` (see the Snarl) are there for that.

(Carder, Murrey and Provost have been changed since; the next paragraph is how all nine stood on 27 December.)
What it comes to: on none of the nine is a plunge worth more than a blow with the stick (a good stroke 1.0 to 1.7 % of the bar, a plunge at most the same), none of them has `poise`, so no blow ever makes any of them stagger, and all nine still go pale all over. The Carder is the one that can be locked. Its pins come back with every blow.

**Broken or missing**
- Murrey: from the floor of the Red Room the scripted hero can't get back up to dy-13 and dy-16 (stuck at -18.3, 0, -14.8 and 12.4, 0, -19.2), fight or no fight. dy-17, the way on, is fine. It is the room or `ways/dye.js`.
- Pike: the scripted walk down to its floor complains ("no floor at its floor"), then it fights anyway. The check, not the pool.
- The pale flash after a blow fades within a quarter of a second on all twelve (measured, bare floor, 25 December). Not looked at since: how white it is at its height (`Fight.flash`, up to 0.42).
- What they sound like, and how to change it: [sound.md](sound.md). A new move needs a line in its opponent's table there (`audio/bank/foes*.ts`), and `checks/voices.js` says so if it is missing.

## What I was in the middle of
The owner had just raised the bar. The dances are written, unread by `architect`, none signed. Next, in this order:
1. A contact sheet of the Snarl as he is (`boss/film.js`), and a hard look.
2. In `fight.ts`: `phrases` (moves in a fixed order with a long rest after each phrase, the first always the same). Today the next move is drawn by lot, so no fight has a rhythm, and that is the main reason they all feel alike. Then a last beat done by hand instead of a health bar running out.
3. The Snarl to the end: cords that go one by one and bales that come down with them, dark in phase 2, getting smaller in phase 3, the quiet way by crouching, the hand on the washing line seen from the Dripping Stair, Nibs afterwards. Then `architect` for the dance, `look` for the pictures.
4. Only then the next one. The Provost gains most: it knows where you are, and should only know where you were heard.

## How to work on it
- `node tools/underloom/boss/judge.mjs` (2 s, no browser): is every blow answered by every answer it lists? All fair today. `judge.mjs moves` prints every fight as text: read that first.
- `node tools/underloom/shot.mjs --room thrums.knot --script tools/underloom/checks/arenas.js --query "who=snarl"`: the real room, from the way in to the way on, 1 to 3 minutes a boss. `kit=late`, `lose=0`, `seed=2`, `budget=400` for all eleven in one go (about six minutes; give the command ten).
- `node tools/underloom/shot.mjs --area sampler --script tools/underloom/checks/bosses.js --query "who=snarl&runs=3&moves=1"`: bare floor; careful, masher and idler, every corner, the second bout.
- `tools/underloom/boss/`: `film.js` a whole fight on a sheet, `tells.js` one warning at a time, `trace.js` where the time went and how each stitch was lost. The command is at the top of each. `film.js` climbs up to the fight first, where it is fought on something.
- By hand: `#/underloom?area=sampler&boss=snarl`. Types: `npx tsc --noEmit`.

## Learnt the hard way
- `needs` on the event in `world/plan/*.ts` is all the hero is sure to have. Order is free, and no fight gets longer for it.
- A check that says "won" says nothing about fun. All eleven passed while eleven rhythms were one.
- Doors notice you within 3.3 m; a fight waits until the hero is on its floor (`level`); a scene waits for a press, so a script has to press on, and long scenes eat its time.
- An overhang over anything to be climbed stops jumps dead (the Treadler's hems lean in for that reason). Under water a jump goes 7.4 m.
- A body with a `Skin` of its own must call `skin.light(game.light, at, dt)` every step, or it is lit wrong and never fades after a flash. A `piece` is lit by the Mason.
- `story/` has the last word with whoever is given a `voice` in their room (the four Hands): it plays the scenes and sets the flag, and `story/bouts.ts` asks for a second bout through `offerOf`.
- One prize, one place: `index.ts` `lay()` puts down everything in the room that needs the boss's flag, so rooms shouldn't.

## Against the bar, worst first
1. No rhythm: moves by lot, and "as before, sooner" in nine fights of eleven.
2. The arenas hardly take part. Murrey's colours, the Dowager's cords and the Treadler's water do; nowhere does a fight leave the room looking different, except by her water.
3. Nobody is seen before their fight, except by the words of others.
4. The minute afterwards is empty: a flag, a prize, silence.
5. The Snarl, the first anybody meets, has no quiet way, though the small one in the Combings teaches it.
6. Pictures: no sheet of any boss in its own room has been judged by anybody.
