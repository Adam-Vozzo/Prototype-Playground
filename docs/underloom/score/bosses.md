# The fights as dances

Written 25 December 2026 against [bar.md](../bar.md) §3. How the code works is in [bosses.md](../bosses.md); where each stands today is in [handover/bosses.md](../handover/bosses.md).
**None of this is signed off, and most of it isn't built.** "Now" says what the file in `bosses/` really does. `architect` hasn't read it yet.

Eleven fights, eleven rhythms. When two feel the same under the thumb, one of them is wrong.

| | Asks | Rhythm |
| --- | --- | --- |
| Snarl | Stand where it can reach you, let it throw itself out, hit what it threw | Slow, slow, lie still |
| Carder | Count four, and take a beat out of it | A machine in four that never speeds up |
| Dowager | Give her something better to cut than you | Quick, quick, and a long glide |
| Murrey | Go round with him, and be in the other colour | In three, and it never stops turning |
| Tinea | Put out the light you can do without | Two wingbeats, then dark and breathing |
| Provost | Make your noise where you aren't | Silence, silence, one enormous note |
| Pike | Be still till it is sure, then be elsewhere | Nothing, nothing, nothing, all |
| Treadler | Climb on her out-breath, hold on for the in | One long tide |
| Reader | Never the same thing twice | Question and answer |
| Kite | Use its wind to get up to it | Long glides and one stroke of lightning |
| Snell | Meet him on his beat | A duel: a bow, an exchange, a step back |

**What goes, everywhere:** every move whose `does` says "as before, sooner" (`grep -n "sooner" bosses/*.ts`), and every phase that is only that: Dowager 3 without `cut`, Murrey 2 and 3 without the floor changing, Provost 3 without `roll`, Reader 2, Kite 2, Pike 2, Snell 2 and 3 in part.
**What the framework needs first** (`fight.ts`, `moves.ts`): `phrases` on a phase, `[['slap','slap','sweep'], ...]`, played in order with short gaps inside and a long rest after, and the first one always the same. Today every next move is drawn by lot, so there is no rhythm to learn. And a last beat done by hand: at no health left it lies open until it is struck *or asked* (interact), instead of simply ending.

## The Snarl (thrums.knot) — make this one exemplary before the next
- **Seen first:** on the Dripping Stair, from the third flight. A creak; a hand of rust-red rope comes over the top landing, above your head, feels along the washing line (y 23), stops, takes the blue shirt by its loose end and is gone with it. Next door something pulls tight. That is its want, its reach and its warning, all learnt in safety. (Needs a mark on the line and one call in `regions/thrums/index.ts` `stair`; the arm is a `Rope` from `bosses/bits.ts`.)
- **Approach:** the bed, a shutter, a tight loop of wound rope, then the hall. It is high up across the far door, tying the shirt in, and looks at nobody. The rope let into the floor (14.6 m round) is its line: step over it and it goes taut.
- **1, slow, slow, lie still.** *Nobody else is to come near.* It hangs on four cords. One arm up, creaking, down flat; it lies there. Always slap, slap, sweep to begin with. Each time it goes down, **a cord goes**, it hangs more crooked, and the bale that cord held up comes down and stays: the steps for the next phase, made by you.
- **The turn:** with the last cords it hauls itself up into the one hole the light comes by. The hall goes dark. All you have is the shaft of light, and its shadow is the warning.
- **2, tap, tap, DROP.** *It comes down on whatever is under it.* Two hands pat about on the floor for you; then it lets go. It bulges (jump), lies open at the top, and is best struck from a bale, from above. A bale it lands on is flattened, so there are three goes.
- **3, running.** *It has let go of everything else, and is leaving with it.* It falls for good, the light is back, and now you are after it. The end trails behind, and every blow on it pulls metres out: it gets smaller before your eyes, from a cart to a cushion. Whoever is in its way is hurt, and nobody else.
- **The last beat:** a fist round one loose end, shaking. Take the end, or strike. It opens.
- **The quiet way:** it takes what moves and hangs loose. Small Bight, in the Combings, taught it: crouch (`tucked`). Never strike it, and be still while a hand is on you, three times. The first pats. The second feels all round. The third finds the bell on your hat, stops, and rings it, very gently. It used to be a bell rope (`fauna/tangle.ts`): it lets go of everything at once.
- **Afterwards:** music gone. Dust coming down the shaft on to an empty floor, four cords swaying slower and slower, the shirts it took. Nibs come out of the walls one by one and carry off a thread each. Up the cords it let down to the high door, and there is the whole hall under you, undone.
- **Now:** three phases, moves by lot, stumps instead of bales, always four cords until phase 3, no first sight, no quiet way, no size change, straight to `ends`.

## The Carder (drifts.blowroom)
- **Seen first:** the wind of the whole region comes in fours; the chimneys on First Field puff with it. In Picker Hall one comb goes by a gap in the cork, like a pendulum. **Approach:** walls with its tooth marks in them, fresher and fresher.
- **1:** left comb, right comb, roll, breath, and round again, never faster. A pin in a gear as an arm lifts and it stays up. **The turn:** the machine goes on keeping time round the gap. That beat is yours. **2:** it is short of a hand, so it breathes in: hold on or get behind something. **3:** no hands: once round with everything that is left, and one wheel at the back that does it all.
- **The room:** lint two metres deep at the start; each breath takes some, and out come benches, coats, then iron floor. **Quiet:** nobody told it the loom had stopped. The knock-off whistle is on a cord above it: ride a comb up and pull.
- **Afterwards:** lint falling straight down for the first time. **Now:** close to this, except for the fours, the floor and the whistle.

## Dowager Shears (creel.dowager)
- **Seen first:** Washing Day, two hundred Snips hung round something bigger; then the Thread Bridge, where she takes a thread with her each time. **Approach:** she cuts the last thread behind you.
- **1:** snip, snip, and a long shear; she minces. **2:** she goes up, and it is about which cord you stand under when she comes. **The turn:** the third cord is the chandelier's. **3:** her edge is gone. She lands, whets, and does it once: two people standing still, one stroke.
- **The room:** boards go one after another until there is a ring round a hole with sky in it. **Quiet:** the scissors-grinder's page: hold still while she trims the end of your scarf.
- **Afterwards:** bobbins rolling to a stop; the Snips come back and hang in order of size. **Now:** cords and chandelier work; phase 3 still has the old moves in it, and the round doesn't shrink.

## Master Murrey (dye.redroom)
- **Seen first:** through the grating in the Mixing Floor: a black figure, a red light, a paddle going round, humming. **Approach:** wax curtains, and the colour in the gutter runs your way.
- **In three, all through:** he walks round his vat and the paddle falls on *one*. He is open when he dips it. **1, red** burns: set light to what he spills while he stands in it. **2, blue** carries a charge: be on the brick when it does, and he isn't. **3, yellow** has no grip: neither of you can stop. **The turn:** he notices that he has a white shirt.
- **The room:** each flood leaves its tidemark. **Quiet:** he'd like to explain. Keep step with him, without a blow, once round for each colour. **Afterwards:** he pulls the plug, and sits on the edge.
- **Now:** colours change what hurts whom, but the same slaps are in all three phases and he stands still between them.

## Dam Tinea (moth.tinea)
- **Seen first:** in the Moon Room: a shadow the size of a house goes across the light, once. **1:** claps, and the dust goes up. **The turn:** you can't see anything, and then you understand that nor can she. **2:** she goes for what is lit: light a lamp and be somewhere else. **3:** the last lamp is the one in your hand.
- **Quiet (built):** put out every light and sit. **Afterwards:** the dust comes down like snow, her children creep back on to her, and small cold lights come out that were waiting for the dark. **Now:** 1 and 2 stand; 3 is flops and repeats.

## The Provost (harness.court)
- **Seen first:** from the gallery over the Nave: a bell that leans its lip towards every step a Heddle takes. **Approach:** the Penitents' Stair, silently or as a tune, and it matters which.
- **It goes for what it last heard, not for where you are.** Running, landing and ringing are heard; creeping isn't. **1:** the lid comes down on the noise, and with its mouth on the floor it is deaf. **2:** its own blows ring, and while they ring you may run. **The turn:** it comes down on its own echo. **3:** it is so tired of listening that it lies down.
- **Quiet (story has it):** fetch Hob. **Afterwards:** one small note from the Choir, then another. **Now:** it always knows where you are, which is the opposite of what it is about. The biggest change on this page: `f.aim` from the last noise.

## Old Pike (treadles.pikepool, nobody has to)
- **Seen first:** from the Dry Gallery, keeping level with you. **1:** looks at you for a long time. **2:** murk; one line of bubbles moves against the rest. **The turn:** it drinks the pool. **3:** half a metre of water, and nine metres of pike that can only flop.
- **Quiet (built):** an eel. **Afterwards:** the water comes back, clear; it hangs at the far end with its back to you. **Now:** 3 is `gulp` and repeats, and the water stays.

## The Treadler (treadles.foot)
- **Seen first:** the thud from the Long Drop is her heel. In Crank Hall two columns with a knitted pattern, until one of them moves. **All of it is climbing:** skirt, lap, shoulder; one thing to do on each with the hands and the line, and nothing to hit. In with the tide, up when it is out. **The turn:** she opens her eyes.
- **Afterwards:** she breathes out, the water goes down all over the region, and you are in her lap. **Now:** climbing works; the soft places are still struck like any boss's.

## The Reader (cards.reading)
- **Seen first:** everywhere: presses that come down where you were going to be; a drawer with your name on it. **1:** it reads out what you did last and deals the thing against it. **2:** face down: you have to remember it yourself. **The turn:** the last card is blank. **3:** no cards: it makes it up as it goes, badly.
- **The room:** what it dealt stays standing in the floor, until you are walking among everything you did. **Quiet:** sit down, three hands running: it has no card for that. **Now:** 1 is good; 2 is "faster, two at a time" and goes.

## The Old Kite (crown.roost)
- **Seen first:** its shadow over the Eaves, then the Slate Field, where you walk on kites before you know it. **1:** on the roof, under it. **The turn:** you take hold of the key as it swings by, and are taken up. **2:** in the air, by its own wind. **3:** on its back, in the lightning; stand to one side and it banks.
- **Quiet (built):** its chick, asleep in the Slate Field. **Afterwards:** the sky clears, and one can see the whole game. **Now:** 2 is on the roof as well.

## Mr Snell (reed.fell)
- **Seen first:** in every region, sitting politely. **1, shut:** along the row. **2, open:** round. **3:** one stroke, the whole row. A row is added to the floor after every exchange, so the floor is the clock. **The turn:** he asks you to stand back, and means it.
- **Quiet:** none in the fight; `story` answers him in the endings. **Afterwards:** the row is done, his tape lies there, one breath of wind. **Now:** close; the floor doesn't grow by exchanges, and 2 and 3 repeat 1.
