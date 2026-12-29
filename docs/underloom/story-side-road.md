# Underloom · The side road

## At the hook, with nobody to ring for

I can keep the thread in my hand for ever or let the man cut it. There’s a third choice I can’t press. I thought beating the four giants had settled things with them. It turns out I’ve walked past four pieces of news they’ve been waiting years to hear.

I chose **Go back for them**. I was back in Selvage. The map gave me one job at a time. I could still choose another from the list I’d just read. At the hook I need the whereabouts of the evidence first. Once I’ve picked it up I want the person. The hook now distinguishes those two cases. On the road each of the four scraps names its reader as it goes into the book.

| Who | What I knew to do | How I knew it worked |
| --- | --- | --- |
| Farthing | Go past Linkman’s Gully in Mothwood. Tap several times at the lip of the rocking cup. I can manage without paying the guard. | The cup tips right over. Out comes the little creature with a warm tin button. |
| Wray | Take Small Toll from the Provost’s Court. Ring it close to the lone Fleece on the Fleece Walk. | It turns for home. Wray counts six, then counts their feet. I don’t have to report back. |
| Murrey | Read the note on the blue door in Tidemark Street. In the Red Room tell him all forty-two got out. | He thought there were forty-one. He works out who the extra one is. |
| The Treadler | Take the flower show results from the Low Road to the Last Pedal. Tell her about the flower under a jam jar. | She’s afraid of crying on it. It can’t stand the wet. |
| The Reader | Find the folded cards in Misfiled. In the Reading, tell the Reader what happened to the boy on the ice. | It understands that by skipping his card it let him live. |
| The Provost | Ring a bell in the Gallery of Stopped Bells. Pick up the letter. In court, read the bit about Elsie fetching the neighbours. | The warning came in time. Now the Provost wants to give it a nicer note. |
| Pim | Follow the map to the Kite Loft in the Crown. Admit I have to talk to my feet too. | He asks for chalk, crosses his name off and goes first. The obstruction was a hat. |

One snag for the flood writer remains on this route. If I’ve never met Pim, the hook calls him “a climber”. The map calls him Pim. On this trip the first time I learn he can clear the drain is **after** I’ve climbed to him and picked “Selvage is under water”. The wet conversation and the descent both played through. I left his scene and the drain alone.

## If I haven’t seen the hook

Wray counts five out loud and names the walk before I can say goodbye. The stray looks round and calls. I know it’s listening for a bell. When I pick up Small Toll in the Provost’s Court, I hear a Fleece and see the answering bell ring. “Hear that Fleece? Ring Small Toll here. The court carries the sound home.” I ring. Wray counts their feet. If I miss the call I can still go to the Fleece Walk and ring there.

I could shop in Mothwood and never use Talk. The tray now asks me to look for Farthing. The rim knocks in threes with the little kicks. One heave used to look like a failed interaction. The prompt asks for repeated taps. There’s no knocking from an empty cup.

The first time I help, I see a name and one gold cross with six places still bare. A new stitch only goes in when the person counts at the hook. Winning a fight, picking up a letter and hearing the first half of a conversation earn none. I know someone will help me in turn. I don’t yet know what I’ll need them for.

### How many could I have by the hook?

Five if I look around. I can tip the cup in Mothwood. Tuning the bells shakes Mrs Ott’s letter loose by the door to the Court. I can read it to the Provost and ring for Wray on the same visit. Annie’s note washes up by the blue lamp when the pumps start. The flower show results lie on the chapel floor beside the door to the Last Pedal. I can show each paper to the giant next door. If I swim over the results, four. Pim and the Reader still reward going off the road.

In a hurry I can miss all seven. Just trying Small Toll where I get it gives me one. The papers are set to one side. They give me a reason to talk, and the conversation is still up to me. Each paper keeps its original place as well. Taking it once strikes it off in both places.

## One save, all seven, the knot and the credits

```powershell
$env:UNDERLOOM_BROWSERS='3'
node tools/underloom/shot.mjs --room selvage.town --visits 2 --resume --blind --hud --script tools/underloom/checks/tie.js
```

The first visit writes a test save at the bed in Selvage after the Provost, with Small Toll, the other five stitches so far and no friends secured. The second opens that save. No reloads from there. The hero goes to the Reader, through the Dyeworks and the two pedals, down to the Roll, up past the Kite and Mr Snell. At the hook the test clicks Go back for them with all seven missing. It checks each change against the same list the hook reads. It has to click Tie it off, see the credits roll and finish back at the hook. It checks the words of each outcome in the ending as well. Look for `failed: "nothing"`, an empty `missing`, `credits: true` and “seven, knot, credits, hook”. The separate `driver` list keeps the walks the pilot missed even when it recovered.

### Where this run stopped

The new run reached the first hook with no friends and the flower results already in the bag. On the way back the hero used Talk at the Last Pedal without a placement. I stopped the run at the Mooring Head after six friends, with Farthing left and 16 assists recorded. The return ride and credits were checked separately. The complete times below are from the earlier run. The five first-visit encounters above were checked in separate rooms with the relevant abilities and victories set.

### Before the return bell

These are seconds on the walking driver’s clock, rounded at each stop. Travel includes trying a door again, boarding, waiting and riding. Local time includes the approach inside the destination room, talking at machine speed and waiting for the scene. The fight pilot has its own clock. These figures measure retracing ground. They won’t predict a new player’s session length. Room loading and the pilot’s retries can vary from run to run.

| From the previous stop, in order | Doors | Travel | Local |
| --- | ---: | ---: | ---: |
| Town after the Provost to the first hook | 67 | 20:20 | 4:37 |
| Town to Tidemark Street and Murrey | 4 | 1:25 | 0:20 |
| Low Road and the Treadler | 7 | 2:11 | 0:14 |
| Wray’s sixth Fleece | 7 | 2:46 | 0:34 |
| Pim | 6 | 1:59 | 1:04 |
| Misfiled and the Reader | 11 | 1:22 | 0:18 |
| Stopped Bells and the Provost | 14 | 2:38 | 0:26 |
| Farthing | 7 | 0:59 | 0:13 |
| Back to the hook, tie and credits | 18 | 4:46 | 3:02 |

The seven cost **13:20 travelling and 3:09 at the stops**. Another **4:46** to get back makes **18:06** on the road after saying yes. The driver compared walking with rides at each stop. It picked Murrey before the map’s Pim and later Pim before Farthing. It took the shuttle to the Mixing Floor (10 seconds), the climb and hatch under town, the return bell on the Fringe to reach the Mooring Head via Selvage (27 seconds), the storm door from the Crown into the cards and the lock into the Harness. From the Mooring Head to the Moon Room took 15 seconds with the change, the reverse trip 20.

The two worst errands were the Fleece and Mrs Ott’s letter. I could spend nearly three minutes getting to the sheep and still miss Wray’s joke. The longest stretch with nothing new to do was the climb through the Crown and Reed after friend seven.

### Every aid in the timed run

- The fixture sets the past. The pilot knows the map, the right answers and the return bells. Damage protection is on. It steers the real hero, invokes interactions at the destination, clicks the dialogue and lets the scenes run. It doesn’t test finding the right button by hand. No inventory or friendship flags were written by the test after waking.
- The first attempt stopped at a mooring. On the complete run the driver logged 14 failed movement attempts and **21 assists**. It placed the hero in blue dye and between the contacts, beside a missed mooring and at the right vent. One mooring needed its cut action called directly. The careful fight pilot timed out against Murrey and the Treadler and called their finish routines.
- It placed the hero on six sills (`dy-12`, `tr-6`, `ro-10`, `re-6`, `dy-19`, `ca-11`). At `dy-12` the hero still clung to the wall, so the driver entered Waxworks at that door in the same game. It placed the last step to Plumb, the Core thread, the hook twice, Annie’s note, the Treadler and the Mooring Head return bell. The log names every intervention. This proves the story can run continuously. The pilot still needs help with movement and fights.
- I used the default command above for the continuous run. The optional `--query early=1` route has no complete timing here. I checked those encounters individually. I tested the added checks for seven distinct outcomes against both recorded endings.
- The older `corners.js` test also tried to stand in midair at Annie’s note. I walked from the Mixing Floor entrance down the steps, across the paving, up to the paper and out to the lock in 12 seconds without a placement. Both scripts now use that walk. I’ve kept the original times and the two assists at Tidemark Street in the table and tally above.

### Following the Thread

`node tools/underloom/shot.mjs --room selvage.town --script tools/underloom/checks/corners.js --blind --hud` passed. The Thread now traces both crossings in Crank Hall (`tr-6` to `tr-15` and `tr-15` to `tr-8`), the Drifts (`dr-4` to `dr-1`) and the descent from the Crown hatch to the Mooring Head bell. The test used the actual Talk button beside the Treadler’s hand, took the shuttle from the Mooring Head and found Tie it off enabled at the other end. This check sets the hero down at each entrance. The continuous trip above measures the walking.

### Who actually comes

On the way up I hear Wray, the merchant, Pim, Madder, Quillon and Oakum at the end of the row. At the knot the camera visits Hob, Wray, the Ha’penny Three with a fourth inside the coat, Pim, Madder, Quillon and Oakum. A thread runs from each to my hand. Then Mr Snell comes round without his gloves. I don’t see a sixth Fleece up there. Wray stands for the flock. I don’t see the giants either. The line about the far edge now names all four so I know whose weight I can feel. Pim gets the first morning. All seven get a portrait, their name and what came of helping them, one at a time before the roll. Their words are below.

### What I checked separately

The long run started while the changes to the words and the gold stitches were still being made. I replayed the seven encounters before the hook with the finished words. For that check I set the hero down in each room with the abilities and victories needed to meet its occupant, with no promise to go back. I saw all seven names, the four cards and the new ending through the credits. At 1280 × 720 the full list had hidden 41 pixels of the last choice. It now fits without scrolling. On the first replay the letterbox hid Pim’s seventh stitch. On the next it appeared after “Nobody had to carry him”. I tested the stray separately, approaching without Small Toll, stepping away, coming back with it and ringing. Both hints appeared in range and disappeared when I walked off or the animal went home.

The extra visits in the reading below include optional conversations and two extra records about the people on the Low Road. It’s a reading in encounter order, separate from the timed route.

The changed lines on the seven-missing route went from 364 words to 318, counting the tray, the four cards, both stray hints and all seven notices once. This compares the same branch of the hook, with Wray met and Small Toll in hand. The counts omit unchanged words, controls, punctuation on its own and alternate lines for things already done.

## What I heard when I stopped to help on the way

### The Thrums

**Farthing** (A small animal in a hat. It looks from a list to you, as if it had been told somebody larger.)

**Farthing** (You can read the list. It says: ONE PERSON WITH A BELL ON THEIR HEAD. BRING UP TO THE TOWN. SOUP.)

**Farthing** (Farthing waits, noisily.)

**Ravel** What’s your name?

**Farthing** (They tip their head. Inside the brim somebody has written FARTHING, and under it, in a different hand, PLEASE RETURN TO COAT.)

**Farthing** (Farthing looks at the way out, and at you.)

**Ravel** I’m coming.

**Farthing** (It is made clear that this remains to be seen.)

### Selvage

**The Ha’penny Three** Good evening! We are one merchant.

**The Hem** Who is it?

**The Ha’penny Three** That was our stomach. We sell notions, for lint. Small goods. You wear one, and it helps.

**The Ha’penny Three** What can one merchant do for you?

**Ravel** Not today.

**The Ha’penny Three** Then today is our loss, and it will be itemised.

**The Ha’penny Three** We have not lost anybody. There are four cups because we like a spare.

**The Hem** Farthing went to Mothwood for a button. There was a light, and it bowed.

**The Ha’penny Three** Nobody has gone after any light.

### Mothwood

**On the tray** Our Farthing’s missing. Look past Linkman’s Gully.

**The Ha’penny Three** Farthing’s trapped under a cup beyond Linkman’s Gully.

**Third Button Down** The Hem’s gone to ask for Farthing back. He’s been there since Tuesday.

**The Ha’penny Three** We do not know anything about a cup.

**Third Button Down** He said they could have him instead. They were very polite about it. They gave him a mushroom.

**The Ha’penny Three** Offer the guard a mushroom and lift the cup. We’re only asking as a business.

**The Ha’penny Three** You walked in here, in the dark, with nothing? On purpose?

**Third Button Down** We did. We held hands.

**The Ha’penny Three** Buying? Selling? Leaning?

**Ravel** Goodbye, all of you.

**The Ha’penny Three** Goodbye! All of who?

**Farthing** (There is a sound of china being kicked, in threes. It stops when you come near. It starts again, harder.)

**Farthing** (An eye arrives at the gap under the rim. It looks at your boots for some time. It looks at the Tatter. It looks at your boots.)

**Farthing** (Farthing looks at the way out, and at you.)

**Ravel** I’m coming.

**Farthing** (It is made clear that this remains to be seen.)

**At the rim** Tap repeatedly to lift the rim.

**Farthing** (Farthing looks at you. They look at the cup. They look as if they had been about to manage it.)

**Farthing** (They hold something up. It is a tin button. It has been held very tightly, for a long time, and has gone warm.)

**One stitch** Farthing will help.

**Third Button Down** Don’t look round. Is that somebody? What’s it got on its head?

**The Ha’penny Three** We are closed.

**The Ha’penny Three** We are closed for the afternoon. We have family.

### The Drifts

**Teasel Wray** Shut the door!

**Teasel Wray** Is that Oakum’s tea I can smell on you? Tell her to keep it in the oven. I’m not leaving this lot in a wind.

**Teasel Wray** Teasel Wray. I comb Fleeces. Five here. My sixth’s still out on the Fleece Walk. That’s Bolster you’re leaning on. Bolster has cold feet and wants everybody told.

**Teasel Wray** Here. My hat pin. Throw it into something soft and stand on it.

**Teasel Wray** Or pin the wheel in the Creel. That’ll stop the stair sinking. Through the hatch behind the stove. It’s a loan.

**Teasel Wray** Say it, then. I can comb and listen.

**Ravel** Goodbye, Wray.

**Teasel Wray** Go on. Mind your feet and other people’s.

**Teasel Wray** You walk like something that’s coming to eat somebody.

**Teasel Wray** And when it blows, get in behind a Fleece. They don’t mind.

**Teasel Wray** Mrs Nap says there’s too much up. I’ve told her nobody’s asked her to use it.

**Teasel Wray** What? Face me, I go by the noise.

**Ravel** How many Fleeces are there?

**Teasel Wray** Five come when they’re called. One stands by itself on the Fleece Walk, facing the wind.

**Teasel Wray** I don’t know its complaint. That’s how I know it’s bad.

**Teasel Wray** The Provost up in the Harness has a little bell. Just the size it likes.

**Teasel Wray** Ring it beside the stray. Give it time to decide.

**Teasel Wray** And?

**Ravel** Goodbye, Wray.

**Teasel Wray** Go on. Mind your feet and other people’s.

**On the Fleece Walk, before finding Small Toll** The stray is listening for a little bell.

### The Harness

**On the card** Read Mrs Ott’s letter to the Provost.

**Found in the Wool of a Bell** Mrs Ott wrote to ask for a gentler warning bell. Her daughter Elsie is four and already knows to get the neighbours under cover when it rings.

**Small Toll** Ring your own bell. Glass breaks, and Beadles stand aside. So does a door near here, with a bell for an ear.

**The Provost** Come in. You may walk normally.

**The Provost** We can hear you have a stone in your boot.

**The Provost** Speak up. We never thought we should say that.

**Ravel** I found a letter in one of your bells.

**The Provost** Two hundred letters from town. We never opened one. We thought they’d all say ‘too late’.

**The Provost** Read it to us. Quietly.

**Ravel** Elsie is four. She hears the bell and gets under the table.

**The Provost** We are sorry about Elsie. Go on.

**The Provost** Is there more?

**Ravel** Last week she fetched the neighbours first. They are ninety.

**The Provost** We rang, and a person of four went over the landing.

**The Provost** We did try to ring sooner.

**Ravel** You were soon enough for Elsie.

**The Provost** Yes.

**The Provost** What does she want? A nicer note? We shall try for a nicer note.

**The Provost** We are listening. We are always listening. This is the nice kind.

**Ravel** I’ll go quietly.

**The Provost** You needn’t.

**Two stitches** The Provost will help.

### Back on the Fleece Walk

**Beside the stray** Ring Small Toll to call the stray home.

**Three stitches** Wray: All six home! I counted them twice, and then I counted them by feet.

### The Fold, after the Fleece Walk

**Teasel Wray** All six Fleeces are home.

**Teasel Wray** It walked in at supper and stood by the wall as if it had been there all along. It’s got a complaint. It told me. I’ve waited nine years.

**Teasel Wray** I’ll not say what it was. It was private.

**Ravel** Was it bad?

**Teasel Wray** It was draughts.

**Teasel Wray** And?

**Ravel** Goodbye, Wray.

**Teasel Wray** Go on. Mind your feet and other people’s.

### Misfiled and the Reader

**On the card** Ask the Reader about the boy on the ice.

**Corners Turned Down** The Reader hid this list of people whose cards it skipped. The first card said a boy would fall through the ice. He went home instead.

**The Reader** You come in.

**The Reader** No. You came in. You had already done it, and then I saw. Is it always like that?

**The Reader** It’s very quick.

**The Reader** What is it?

**Ravel** I found your list in the room that’s missing from the index.

**The Reader** There is no room there. I would have read it.

**The Reader** What was in it?

**Ravel** The boy on the ice is first on your list.

**The Reader** I read what is there. If I read it, it happened. I read that he went through the ice. I have the voice for it still.

**The Reader** It was a Tuesday.

**Ravel** You skipped his card. He went home.

**The Reader** I skipped it.

**The Reader** And eleven persons at the bandstand. And the Hoopers. And the cat.

**The Reader** I let them off? I did that?

**The Reader** Is that allowed?

**Ravel** It is if you did it.

**The Reader** I let them off.

**The Reader** I let them all off. What do you do, when you have done something? Do you sit down?

**The Reader** You are going to say something. What?

**Ravel** I’ll be back.

**The Reader** Will you?

**Four stitches** The Reader will help.

### Tidemark Street

**On the card** Take Annie’s note to Murrey.

**Pinned to a Blue Door** Annie left this note for Master Murrey on Tidemark Street. All forty-two neighbours got out, counting Mrs Pritchard’s new baby. Nobody is cross.

**Master Murrey** Sit down if you can find a bit that’s dry. That bit isn’t.

**Master Murrey** It’s gone very quiet. I keep reaching for the paddle.

**Master Murrey** Go on. It wants another minute anyway.

**Ravel** Annie left you a note on the blue door.

**Master Murrey** On my door? I’ve never dared go and look. What does it say?

**Master Murrey** How many got out?

**Ravel** All of them. Forty-two.

**Master Murrey** There were forty-one of us.

**Master Murrey** Mrs Pritchard had the baby.

**Master Murrey** They banged on my door that night. I did hear it. I thought, they can wait till I’ve finished. Then it went quiet. I couldn’t look.

**Master Murrey** All this time I’ve thought I drowned them. I’m sorry.

**Ravel** Nobody’s cross. It says so.

**Master Murrey** That’s Annie. She always said that when they were.

**Master Murrey** Is there soup by the shuttle still? What colour is it?

**Master Murrey** Well?

**Ravel** I’ll leave you to dry.

**Master Murrey** That will be a novelty.

**Five stitches** Master Murrey will help.

### The Lamp Room

**Lamp Book** The lamp keeper counts the workers who come back up from the water. His record says all sixty-four came home, but they left their lamps burning below.

### The Treaders’ Chapel

**Order of Sitting** The workers who press the loom’s pedals wrote down when to leave as the water rises. They want someone to open the door and tell the Treadler she can stop holding the pedal down.

### The Low Road

**On the card** Tell the Treadler a flower survived.

**Low Road Flower Show, Results** The Low Road judges gave the Treadler first prize for her flowers. They saved one under a jam jar at No. 4. They wrote that they’d rather have her.

**The Treadler** There you are, I let go of that pedal, and I’ve been swimming ever since.

**The Treadler** I can’t feel my legs, I’ve been sat on them all afternoon, they’ll come back.

**The Treadler** Say it by the ear.

**Ravel** I found the flower show results on the Low Road.

**The Treadler** I had my back to the Low Road. Did they get out?

**Ravel** All sixty-four. They came and sat with you first.

**The Treadler** That was them? I felt hands going past, a lot of hands, and I thought it was fish.

**The Treadler** Twenty-nine times I won that flower show, and then I put a river on the beds.

**Ravel** One is still growing. It is under a jam jar.

**The Treadler** Is it?

**The Treadler** Then I’d better not cry on it, it can’t stand the wet.

**The Treadler** Go on, one thing at a time.

**Ravel** I’ll let you rest.

**The Treadler** I’ve rested.

**Six stitches** The Treadler will help.

### Back in Selvage

**Mother Oakum** You went all the way in. You have it on your boots.

**Mother Oakum** I’ve put two bowls out. One’s for whoever comes through the door. The other one has been on the shelf.

**Mother Oakum** You’ll have read it, then.

**Ravel** It was your writing.

**Mother Oakum** It was a poor light. I’d have done it neater if I’d known you were going to read.

**Mother Oakum** I do a double knot because my hands aren’t what they were. That’s all that is. That lump behind your ear.

**Mother Oakum** Sit. It gets a skin on it.

**Ravel** Why did you?

**Mother Oakum** You were warm.

**Mother Oakum** I always say I’ll not do another.

**Mother Oakum** Well? The pot can hear you too.

**Ravel** How do we get rid of the water?

**Mother Oakum** Somebody has to go down the drain. I would sink. Pim Latchet would stick.

**Mother Oakum** He’s up in the Crown, at the top of the loom, and he can’t get down. Don’t fetch him. Tell him how it’s done.

**Mother Oakum** Go on. I turn slowly, but I do turn.

**Ravel** Nothing, thank you.

**Mother Oakum** Then take nothing with you, and bring back the plate.

### The Kite Loft

**Pim Latchet** Pim Latchet. Steeplejack. I got up here by myself, and now I can’t get down.

**Pim Latchet** There’s four hundred names on that wall. You put yours up when you’ve got here, and you cross it off when you’re down again. Thirty-one aren’t crossed off.

**Pim Latchet** I’d put mine on. I was that pleased with myself. Then I turned round, and I saw where I’d come from.

**Pim Latchet** Don’t walk about, please. It sets the floor off.

**Pim Latchet** You’ve done everything else, haven’t you. You’ve got the look. I was going to do this one last, only I did it first.

**Pim Latchet** What?

**Ravel** Selvage is under water.

**Pim Latchet** I know. I can see it from the window. The drain’s stopped, that’s what that is.

**Pim Latchet** It’s a hole straight down, and it’s wet. You’d float. Anybody else would slide. You want pads.

**Pim Latchet** I’ve got pads. Only it’s DOWN. All of it. I’ve never climbed down anything in my life.

**Pim Latchet** I don’t want carrying. I want somebody to tell me how it’s done, and not laugh.

**Ravel** I look at my feet. I don’t always know where to put them.

**Pim Latchet** What, YOU don’t? You’ve been all over the outside of it. I watched you from the window. I had to stop.

**Pim Latchet** So what do you do?

**Ravel** Left foot. No. The other left.

**Pim Latchet** That’s it? You just TALK to them?

**Pim Latchet** You’ll be off at the first gutter. I’d better go in front.

**Pim Latchet** Hang on. My name’s on the wall. I’ve got to cross it off. Give me that chalk.

**Pim Latchet** Right. Down there, and then down the drain. It’s only more of the same. Left foot.

**Pim Latchet** Go on, I’m not doing anything. I’m hanging on.

**Ravel** See you, Pim.

**Pim Latchet** See you up there! Or, you know. About.

The Ha’penny Three went first. They float.

Left foot. No. The other left.

It was a hat.

Nobody had to carry him.

**Seven stitches** Pim will help.

### On the way up the Reed

**Teasel Wray** Go round. Not through.

**The Ha’penny Three** One merchant, no waiting!

**Pim Latchet** Watch the plank! Sorry. Watch the plank!

**Madder** Hello. Did I do that bit?

**Quillon Tace** Read anything?

**Mother Oakum** Soup. It isn’t a question.

### If I went back for them

**The Thread** Ring any shuttle bell. All seven will pull you up to the last hook.

**To the last hook** All seven are pulling the shuttle up to the Reed.

### The last hook

**The last row** One thread holds your world to the loom. What will you do with it?

**Hold it** Keep this world as it is for ever. You stay here holding the thread.

**Finish it** Let Mr Snell cut the cloth. Everyone falls asleep and a new world begins.

**Tie it off** Everyone holds an edge while you tie the knot. The world comes off whole and life goes on.

**Wait** Stay here and decide later.

### Tie it off

You ring. Your friends take the edges.

**Mr Snell** The four giants have the far edge. I went round.

**Mr Snell** May I hold this corner? I’ve taken my gloves off.

The Treadler drips. The Provost hums. Murrey pulls like a cart horse. The Reader keeps asking what happens next.

Running, to bring the two sides together.

Tacking, so that they stay.

Catch, and don’t let go.

A ladder, up the inside, where it won’t show.

And a double knot, because it is a poor light.

The cloth comes free in one piece. Nobody has to go to sleep.

For the first time in eleven generations, morning comes to Selvage.

Quillon starts a new page. At the top he writes “Weather”.

**Pim Latchet** Pim cleared the drain. This morning he climbed the tower and came down again by himself.

**Farthing** You lifted the cup. The Three made room in their coat for a fourth.

**Teasel Wray** She counted all six Fleeces home.

**Master Murrey** You told him his neighbours survived. He went home and put the kettle on.

**The Provost** You told the Provost the warning saved Elsie. Hob softened the bell with a sock.

**The Treadler** She went back to look for the flower you found under a jam jar.

**The Reader** The Reader learnt that the boy on the ice lived because it skipped his card.
