/**
 * Everything written down that can be found. Each is a real document by somebody who wanted something else at the time; between them they
 * say what happened (docs/underloom/world.md §2) before anybody tells you. Keyed by the plan item's `what`. Data only.
 */
export interface Page {
  /** What Ravel makes of it, before the document in the writer's own words. */
  lead: string;
  title: string;
  /** Who wrote it, as you'd guess from looking at it. */
  by?: string;
  /** A blank line is a new paragraph, a single break a new line. */
  text: string;
  /** For whoever builds the room: what has to be true there because this says so. */
  room?: string;
}

/** The order the story happened in. Only number the empty places in a story already begun. */
export const stories = [
  { title: 'The warning bells', ids: ['stair', 'stopped', 'wray', 'jars'] },
  { title: 'The mill falls quiet', ids: ['mill', 'weights', 'count', 'reacher', 'gap'] },
  { title: 'The stranded shuttle', ids: ['road', 'mooring', 'white'] },
  { title: 'The dyer’s street', ids: ['prentice', 'sample', 'tide'] },
  { title: 'The moths come in', ids: ['hall', 'lantern', 'larder', 'hole'] },
  { title: 'The rule of silence', ids: ['narthex', 'refectory', 'box'] },
  { title: 'The last pedal', ids: ['lowroad', 'chapel', 'lamps'] },
  { title: 'The missing cards', ids: ['copyists', 'misfile', 'blanks'] },
  { title: 'Above the roofs', ids: ['eaves', 'bottle'] },
  { title: 'Mr Snell’s work', ids: ['garden', 'outer', 'office'] },
  { title: 'The loose ends', ids: ['loft', 'before', 'names', 'core'] },
];

export const pages: Record<string, Page> = {
  /* ---------- the Thrums ---------- */
  stair: {
    lead: 'Mrs Marling runs a lodging house under the stairs. Her notice tells everyone to hide under a step by the second bell, before the loom strikes.',
    title: 'To All Lodgers',
    by: 'Mrs Marling, Third Tread',
    text: `Lodgers are asked to be under a step by the second bell. Under. The gentleman in the second tread was beside, and his deposit has been returned to his sister.

The bells are a kindness. You get about as long as it takes to find a shoe, so sleep in them.

Do not go out between blows to see if it has finished. It has not finished. That is what is the matter with it.

Bells are not to be hung on the washing line. They call him, and he comes, and he is very hard on the banisters.

Breakfast is after.`,
    room: 'Spaces under the treads big enough to sit in.',
  },
  road: {
    lead: 'The gatekeeper lists the tolls into Selvage. Somebody in the kitchen has asked him to let a small traveller in a cracked bell through for free.',
    title: 'Table of Charges',
    by: 'The keeper, Selvage gate',
    text: `Persons on foot, one button.
Persons on foot walking backwards, so as to seem to be leaving, two buttons.
A Heddle, by the leg.
Handcarts, by the squeak.
Coffins going out, no charge. Coffins coming in, please ask somebody else.
Shuttle passengers free, if there is ever a shuttle.

There has been nothing to pay for nine years, as there has been nobody to pay it. I still do the brass.

New this week, by request of the kitchen: one small person in a bell. Wave them through. Do not mention the crack. Do not say you were told.`,
  },
  garden: {
    lead: 'Mr Snell, the man who cuts finished cloth off the loom, kept this planting list. He planted a garden where he swept the loose ends and saved one cup for a visitor.',
    title: 'Planting List',
    by: 'S.',
    text: `Twelve cups, from my own set.

1, cress. 2, cress. 3, a bean, hopeful. 4, something off a hat. 5, moss, which was here first and has been given a handle. 6 to 9, cress again. I am not imaginative. 10, thyme. 11 is empty, so that the water has somewhere to wait.

Each cup tips into the one below it. Stand on them in order, for as long as it takes to say please, and no longer.

The twelfth I have kept, in case of a visitor.

It seemed wrong to sweep everybody down here and plant nothing.`,
    room: 'Eleven cups. The top one tips into the second and so on down; the last is empty and holds steady when full. The same china as the cup Mr Snell offers in his office.',
  },
  weights: {
    lead: 'Tarn weighs the cords that pull the loom. He wants to know who is pulling cord 212 when there is nobody at his end.',
    title: 'Loom Weights, Monthly Return',
    by: 'J. Tarn, weigher',
    text: `Cords, 400. Weights hung, 399.

Each weight has a name scratched on it by the person, who may then go about their business, so long as they come and pull when wanted. When a cord goes slack I take the weight down and stand it name side up.

Cord 212 has no weight, no name and nobody, and is as tight as the rest. I have reported it.

I have reported it again.

The Office answers, on felt, that if there is nobody at this end then there is somebody at the other.

I have stopped walking under 212.`,
    room: 'One cord with nothing on it, tight. If anything here can be read as a number, that one is 212.',
  },
  jars: {
    lead: 'The night shift at the bell pull kept sounds in jars. Their list tells you how to distract a Beadle by letting out the noise of a market.',
    title: 'Jars, Contents Of',
    by: 'The night shift, Bell Pull',
    text: `1. Market, one Tuesday, all of it.
2. The same without the man who sells eels. His wife wished it.
3. Rain. Nobody knows what this is. It came with the set.
4. A laugh, second hand.
5 to 8. Shuttle leaving.
9. A Beadle at forty paces.
10. The same, at ten.
There is no 11.
12. Eggs.
13. Shuttle not leaving. This is only breathing, and somebody's watch.

If followed, set down any market on the far side of the room and take the lid off. He will go and tell it to be quiet. He has never once got it to be quiet.`,
    room: 'Jars that can be carried and broken or opened, and make a noise a Beadle goes to.',
  },

  /* ---------- Selvage ---------- */
  mooring: {
    lead: 'The harbour-master kept a diary while the shuttle was stuck. He measured the water against his boot and found that someone was lifting the frame the shuttle was tied to.',
    title: "Harbour-Master's Log, Ring One",
    by: 'The harbour-master',
    text: `Shuttle in at a quarter to. Due out at ten to.

Not out.

Not out. Passengers patient. Sandwiches.

Passengers have made fast to the heddle with washing line, for the look of the thing.

Somebody has put up a window box.

Fourth year. I have scratched a line by this ring at the height of my boot, to see if we are dropping.

Eleventh year. The line is over my head.

So we are not dropping. The heddle is going up. Somebody is lifting it, extremely slowly, against somebody who would rather they didn't.`,
    room: 'A scratch in the metal beside the ring, well above head height.',
  },

  /* ---------- the Drifts ---------- */
  wray: {
    lead: 'Teasel Wray keeps a list of her flock by what each one complains about. She wants you to shelter among them when the bell rings and keep still so they don’t run.',
    title: 'Count, by Complaint',
    by: 'T. Wray',
    text: `Bolster. Cold feet.
Mrs Nap. Too much up.
Thursday. The others.
Curd. Nothing. Worry when Curd complains.
Lamb, who is forty. Draughts, me, being called Lamb.
The sixth. Doesn't say. Stands off by itself, facing the wind.

When it rings they make a ring, small ones in the middle. You are a small one. Go in low, on the side out of the wind, and keep your hands to yourself.

Never run. If you run, one runs, and then you are underneath six front rooms.

A stiff thread comes back if you hold it against a warm animal. So does a stiff person.`,
    room: 'The lee of a Fleece is warm: thread comes back there.',
  },
  mill: {
    lead: 'The mill workers wrote on the order to stop work. The machine kept running, so they left a way to stop each arm by jamming its small wheel.',
    title: 'Notice to All Hands',
    by: 'The Works Office, and others in pencil',
    text: `Owing to the loom having stopped, hands will stop carding and await instructions.

(pencil) Pickers told. Sorters told. The boy told.

(pencil) Who told the engine?

(pencil, higher up the wall) You can't tell it. It thinks we are tangled. If it has your sleeve, put something long through the small wheel. The SMALL wheel. Each arm has its own. When one stops, it looks round at you, and you feel dreadful.

(pencil, by the ceiling) Out by the attic, all of us. Coats left on the hooks so it will know we meant to come back.`,
    room: 'The Carder: a pin through the small wheel of an arm stops that arm. The coats are in the Needle Room.',
  },
  loft: {
    lead: 'Noil sorts the things that turn up in the mill. In this list the kitchen at Selvage is collecting short ends of thread, all from one person.',
    title: 'Found in the Lint',
    by: 'E. Noil, sorter',
    text: `Shoes, left, 212. Shoes, right, none. I am not looking for the man, but I lock the door.

Teeth, 40, various.

Letters, 19. They all say home by the end of the row.

Ends of thread, short, right at the bottom. All off the one person, going by the dye. Put in a basket by themselves.

A Nib came up from the kitchen at Selvage about the basket, with a list. It counted the ends. It counted them again. It went away, and came back with a bun for me, and the list, which now had one word on it.

The word was "Nearly".`,
  },
  white: {
    lead: 'The keeper of the far lamp left these directions in a mitten. Keep the posts on your left and take a light. The keeper counted only thirty-eight of the forty-one posts.',
    title: 'Found in a Mitten',
    by: 'Whoever lit the far lamp',
    text: `I had nine matches, a candle, and the sense to count posts.

It is forty-one posts from the thicket to the lamp. Keep the post to your left hand and go to the next. That is all there is to it. I have lit that lamp every Friday and been home for tea.

The posts have gone under. I have sat down, so as not to lose count.

With a flame up I can see one step. It is a perfectly good step. I can't fault it.

If you are reading this you brought a light as well. So: forty-one, left hand.

I got to thirty-eight.`,
    room: 'The body sits at a post. Three more posts, each to the left of the last, lead to an unlit lamp and the temper. The lamp can be lit.',
  },

  /* ---------- the Creel ---------- */
  count: {
    lead: 'The tally clerk recorded how much thread the loom used each day. There was enough left for one last day of weaving when the orders stopped.',
    title: 'Day Book',
    by: 'The tally clerk, and nine others',
    text: `Drawn today, 912 ends.

Drawn today, 912.

Drawn today, 840. The red is running down.

The racks are emptying from the bottom, as they do towards the end of a cloth. I make it one more day's thread and a nice straight finish. I shall miss the noise.

Drawn today, none.

I have been up to look. It is all there. One day's thread, on the racks, ready to go. Nobody has sent for it.

None.

None.

(After that it is only tally marks, four and a stroke, four and a stroke, in nine different hands.)`,
  },
  gap: {
    lead: 'Kit Hone sharpens the Dowager’s scissors. He missed two visits and now her blades are blunt. He wants you to show her this book and say he’s sorry.',
    title: 'Round Book',
    by: 'Kit Hone, knives and scissors ground',
    text: `Snips, sixty pair, Mondays. They bite. It's nerves.

Her daughters, four, in the spring. Take them by the pivot and they go limp as cats.

The Dowager, top rail, once a year. Fine stone, then leather. Don't talk. She puts her head in your lap. It weighs what you'd think.

People say she can't abide a thing that hangs. It isn't that. Her edge has gone, and she wants to do it clean, and can't, and tries again.

I've missed two years with this knee. If you're going up, show her the book, so she knows the hand. Say I'm sorry. She likes to be told.`,
    room: "This is the scissors-grinder's page: shown to the Dowager, she lets you by.",
  },
  reacher: {
    lead: 'Long Hester tends the thread on rack nine. She’s staying to keep whoever holds the far end company. Her note tells the next shift how to feel for a pull.',
    title: 'For the Next Shift',
    by: 'Long Hester, rack nine',
    text: `One finger on it, lightly, the way you would on a wrist.

When a thread runs out, it goes soft. When a thread breaks, it goes soft and then it goes cross. This did neither. It stopped, and it is still tight. So there is somebody at the far end, holding on.

I'm not waiting for the thread, you see. I'm keeping them company.

It has moved twice. One of those was me.

My sister shouts up that there is soup. I've told her, when they let go, I will.`,
  },

  /* ---------- the Dyeworks ---------- */
  prentice: {
    lead: 'Madder, the dyer’s apprentice, wants to be brown instead of white as paper. Madder’s notes say the colour always comes off under running water, even on a newt.',
    title: 'What I Have Tried',
    by: "Madder, 'prentice",
    text: `Madder, four hours. Nothing. I am named after it. You'd think.
Woad, all night. Nothing, and a shock off the tap.
Weld. Nothing. Fell over.
Red, then blue, no rinse. For about a minute I was a sort of brown! I ran to show him. It came off on the stairs.

Rinsing takes anything off anybody. Stand under a drip and count ten. It does newts too. A red one came in spitting, and I emptied the bucket on it, and it looked at its feet.

He says there has to be one white thing in a dyeworks, or how would you know.`,
    room: 'Dripping water rinses colour off the hero and off Mordants.',
  },
  sample: {
    lead: 'Master Murrey, the dyer, wants to mix the colour of the world outside the loom. This is his six hundred and eleventh try.',
    title: 'No. 611, the Colour of What Is Outside',
    by: 'M. Murrey, dyer',
    text: `Alum, two spoons. Weld, a little. Woad, hardly any, put in by somebody who is thinking of something else.

Not it.

The same, no weld. Not it.

I have asked the one person who has been out. He was very good about it. He looked for a long time at all six hundred and ten. He said it was like the third, if the third had nobody standing in front of it, and moved.

I asked could he bring me a piece. He said no, not to cut.

Pin left in. We finish on Friday, and then I shall see it for myself, he says. He says everybody does, on the way past.`,
  },
  tide: {
    lead: 'Annie left this note for Master Murrey when blue dye flooded their street. Everyone got out, even the cat. She wants him to join them by the shuttle.',
    title: 'Pinned to a Blue Door',
    by: 'Annie, No. 9',
    text: `Mr Murrey. The woad came up after supper. It came at a walk, so we walked.

All out. All forty-one of us, and Mrs Pritchard's baby, who made it forty-two and picked her moment. The cat is blue to the elbow and pretending she meant it.

We banged on your door. We think you had the stirring on.

We have gone up to where the shuttle is tied. There's room, and somebody there does soup. Come when you're done.

The key is where it always is. I left the kettle on for you.

Nobody is cross. You might have said.`,
    room: 'A blue door with a paper on it above the tidemark, a key somewhere obvious, a kettle on. No bones anywhere in this street.',
  },

  /* ---------- Mothwood ---------- */
  lantern: {
    lead: 'The innkeeper at Lantern Hollow wants her guests to keep the moths out of their bedrooms. Her rules say to leave a light in the passage for them.',
    title: 'House Rules',
    by: 'The proprietress, Lantern Hollow',
    text: `One candle to a guest, under the glass, lit by me.

They will come to it. They have no mouths and they mean no harm, but forty of them loving one candle will have it out, and then it is dark and everybody is sneezing.

If the wings keep you up, leave your own light in the passage and come back to bed without it. They will go and sit with that.

The dust gives you an early night, whether you wanted one or not.

Civil persons offering to light you to your room are not staff. I have no staff. If it walks when you walk, stop. If it stops when you stop, come in and shut the door.`,
    room: 'Moths go to whichever light is left burning.',
  },
  hall: {
    lead: 'The weavers drew up a seating plan for the party when the cloth is finished. They want someone to save pudding for Mr Snell, who always slips out early to cut the cloth.',
    title: 'Seating, for the Finishing',
    by: "The Weavers' Social Committee",
    text: `Best cloth. We have been keeping it for this.

Top table: the Dyer, who will want to look at the plates. The Provost, by the window, in case of bells. The Treadler, two chairs. The Reader, facing the wall, having already been.

Mr Snell by the door. He likes to slip away before the speeches. He has done every Finishing there ever was, and never once had pudding, so somebody put some by.

Children at the far end, with a piece of cloth of their own to cut.

If it should be put off, fold everything flat and ask Dot about moths.`,
    room: 'A top table with four places, two chairs at one of them; a chair by the door; small chairs at the far end.',
  },
  larder: {
    lead: 'The last moth-keeper wrote these instructions on a wedding invitation. The great moth mistakes lamps for a way out. Put out your own light first.',
    title: 'Back of an Invitation',
    by: 'The last moth-keeper',
    text: `(front) You are asked to the wedding of Florence Tuck and the lamplighter. Please wear nothing woollen.

(back) For whoever has the care of her after me.

She isn't angry when she wakes. She is looking for the way out, and every lamp looks like it. So she goes for the lamps.

Put them all out. Yours as well. Yours first. Then sit down near her head and do nothing, which is harder than it sounds. I knitted.

When there is nothing left to want she lets the young ones up, and moves over.

She did eat the wedding. She left the brooches. She has always been very fair.`,
    room: 'Dam Tinea: with every light out, sitting still beside her head ends it without a fight.',
  },
  hole: {
    lead: 'A seamstress billed the Harness for sewing two doors shut. People kept going through to look for their mothers. The seamstress saw her own mother there, perfectly still.',
    title: 'Docket 88, Sewing',
    by: 'A sempstress of the Harness',
    text: `To closing one door, both sides. Red, doubled, waxed. Nine hours.
To closing the other one, down by the water. The same. Eleven hours, wet.

Reason given: people keep going in to look for their mothers.

They are all in there, that is the trouble. I went in to fetch my needle and I saw mine. She was at a window with her back to me, doing a hem. I said her name and she stopped. Then I looked, and she had always been stopped.

Small stitches, so that whoever undoes it will have to be sure.

Grubs told.`,
  },

  /* ---------- the Harness ---------- */
  narthex: {
    lead: 'The keepers of the loom’s strings put up this notice. They want silence so they can hear the loom start again and give everyone time to hide.',
    title: 'HUSH',
    by: 'The Office of the Heddles',
    text: `1. Hush.
2. Slippers are provided. Your size is there. You will say it isn't. Hush.
3. Persons who must cough will cough into another person.
4. Vergers see. Beadles hear. Do not muddle them. They have asked us to say so.
5. Strings are not to be touched, leaned on, or looked at in a musical way.
6. The choir is resting.
7. We are listening in case it starts again. When it starts again there will be about as long as it takes to read this notice. That is why this notice is

(The rest has been sewn over in grey, very neatly, by somebody who thought it went on.)`,
    room: 'Vergers work by sight and are blind in the dark. Beadles work by ear.',
  },
  refectory: {
    lead: 'The kitchen and the dining hall passed notes through the hatch. The cooks want to serve dinner, but nobody can say grace aloud under the rule of silence.',
    title: 'Notes Through the Hatch',
    by: 'Kitchen and hall',
    text: `Have they begun?

Not yet. Grace has to be said out loud, and nobody may.

It's going cold.

Take it back and warm it.

That's four times. It's mostly pan.

They're sitting there with their spoons up.

Could somebody nod?

Father Treble nodded. They thought he'd dropped off.

Third day. Two of the altos have gone home. They took off their slippers at the door and put them back in the rack, the right way round. I had to go and stand in the larder.

Leave it all laid. Somebody might think of a way to say it.`,
    room: 'Tables still laid. After the Provost, somebody can say it.',
  },
  box: {
    lead: 'A Beadle who enforces the silence left this confession. He admits he was glad the loom stopped. Someone signed the reply with a single letter.',
    title: 'Slip Left in the Box',
    by: 'A Beadle, name withheld',
    text: `I said good morning. I said it on the Monday and I said it again on the Wednesday.

I trod on a cat. The cat was in the right.

I have been humming. I got it from the old ringer in the Tuning Room, who does it in his sleep, on his back. I turned him on his side and he stopped, and something in the wall stopped as well. I didn't care for that. I turned him back.

I looked at the loom out of the west window and I was glad it had stopped.

I'm not sorry about that one. I have put it in to be complete.

(In another hand, small and upright) Quite right. S.`,
    room: 'The sleeping Beadle hums on his back and stops on his side, and then so does the door of the Court.',
  },
  stopped: {
    lead: 'Mrs Ott wrote to ask for a gentler warning bell. Her daughter Elsie is four and already knows to get the neighbours under cover when it rings.',
    title: 'Found in the Wool of a Bell',
    by: 'A Mrs Ott, Eyelet Lane',
    text: `To the Office of Bells. A COMPLAINT.

You have woken our Elsie eleven times since the spring, and for nothing she could see except a deal of banging and next door's roof.

She is four. On the second bell she now gets under the table by herself. She takes the dog. Last week she went over the landing first and fetched the Hoopers, who are ninety.

I'm told somebody up there does it all by hand and has never been seen to sit down.

What I want to say is, could it be a nicer note.

Mrs Hooper says thank you. I said I'd put that as well.

(stamped) NOT OPENED. PAPER RUSTLES.`,
    room: 'It comes out with the wool from one of the bells. Shown to the Provost afterwards.',
  },

  /* ---------- the Treadles ---------- */
  lamps: {
    lead: 'The lamp keeper counts the workers who come back up from the water. His record says all sixty-four came home, but they left their lamps burning below.',
    title: 'Lamp Book',
    by: 'The lamp-man, Treadles',
    text: `Lamp off the hook, treader below. Lamp on the hook, treader home. That is the whole of the system and it has never lost anybody.

Tonight, 64 lamps out.

They came up past me by the wheel, late on, wet to the chest and not talking. 64 of them. I counted twice. I said, where's your lamps? Uncle Cam said, left on.

So that is 64 home and 64 empty hooks, and I have no way of writing it down.

One lamp over. It's a small one, never given out. I trim it Fridays. If you are going down you must be the last of them, so sign here.`,
    room: '64 empty hooks and one small lit lamp.',
  },
  chapel: {
    lead: 'The workers who press the loom’s pedals wrote down when to leave as the water rises. They want someone to open the door and tell the Treadler she can stop holding the pedal down.',
    title: 'Order of Sitting',
    by: 'The Treaders',
    text: `1. We sit.
2. The Treadler will say don't. We sit.
3. No singing. It makes her breathe in, and she has only got the one.
4. When it is up to the cushions, the little ones go, by the wheel.
5. When it is up to the hymn books, everyone goes. No arguing. She asked for that specially.
6. Somebody to squeeze her hand on the way past. It will be everybody, then.
7. Leave the lamps lit. She doesn't care for the dark. She'd never say.

The door to her is held by both pedals. When both are up it will open by itself, and somebody should go in and tell her she can stop.`,
    room: 'Pews, cushions, 64 lamps burning under water, and a door held shut by the two pedals. No bones.',
  },
  lowroad: {
    lead: 'The flower show judges gave first prize to the Treadler. Her flowers will die in the flood. The judges told her they would rather have her.',
    title: 'Low Road Flower Show, Results',
    by: 'The judges',
    text: `One class: the Everlasting, in pots or beds.

First, the Treadler, for the twenty-ninth year. Second, everybody. The judges have stopped looking surprised.

For growers: dry soil, a south wall, and leave it be. It will stand anything but wet.

There is to be no show next year. She has told us why. We told her we would rather have her than the flowers. She cried. It took all afternoon, and did the beds no good.

I have put one up at No. 4, on the high shelf, under a jam jar. You never know.`,
    room: 'Rows of dead Everlastings, and at No. 4 a living one on a high shelf under a jar: that is the seed.',
  },

  /* ---------- the Cards ---------- */
  copyists: {
    lead: 'Copyist Nine copied the cards that tell everyone what will happen next. This letter describes the day the cards ran out and the copyists had to find their own way home.',
    title: 'To Whoever Has the Bed by the Window',
    by: 'Copyist Nine',
    text: `Tall, four arms, pleased with yourself. Good evening.

I copied this letter out some years ago, so I am only writing it now to be polite.

You'd think it was restful, always knowing. You know about the toast before it falls. You still have to pick it up.

Today I punched a card with one hole in it and went to fetch the next. There wasn't a next. I have never been so frightened, or so wide awake. We've all gone home. Not one of us knew the way. It was wonderful.

The paper wolves have only got two sides. Keep walking round them.

The window sticks. You'll have found that out.`,
    room: 'A window that sticks. Deckles are harmless and blind from the side.',
  },
  misfile: {
    lead: 'Someone who reads the cards hid this list of names in an unmarked drawer. The writer wants to forget the people whose futures slipped out of the pattern.',
    title: 'Corners Turned Down',
    by: 'Nobody, it says, twice',
    text: `The boy on the ice.
Eleven persons, bandstand. I read "under" for "beside".
Hooper, both.
The cat.
A Nib. The same Nib, the week after. It will go on doing it.
Forty-two, Tidemark Street.
Elsie. Dog.

I read what is there. I have only ever read what is there. These must have fallen out.

I have put them in a drawer with nothing on the front, so as not to be able to find it. I remember that I can't find it most nights, at about this time.

There is one here with my own name. I have not looked. I have turned the corner down, to be fair.`,
  },
  blanks: {
    lead: 'The storekeepers have a delivery of blank cards for the next world. Their notes ask what to do with them while this world is still on the loom.',
    title: 'Delivery Note',
    by: 'Stores, then several others',
    text: `One cloth's worth of card, best white, blank. Not to be opened till the present cloth is finished and off.

(under it) Present cloth is not finished. Send it back?

(under that) Can't. It's for the next lot.

(under that) What next lot?

(under that) Well, quite. They're behind us in a very quiet queue, and they can't come in until we've gone out, and nobody has liked to tell them.

(at the bottom, small) I went in and listened. I don't believe they mind. I don't believe they know yet that they could.`,
  },

  /* ---------- the Crown ---------- */
  eaves: {
    lead: 'The workers who climb the masts wrote this guide to the weather. They want the next climber to know that lightning strikes the tallest piece of iron.',
    title: "Riggers' Book: Weather",
    by: 'Various, going up',
    text: `RAIN. Water in pieces. It comes from above. You can't hit it.
WIND. Pushes. When you lean on it, stops.
CLOUD. Don't step on that. We lost Harris.
THUNDER. Only the noise. The noise won't hurt you.
LIGHTNING. That will. It goes for the tallest iron. It's very regular: five for the masts, and one for whoever is up here. So count. If there's no mast by you, stand something iron up and be shorter than it.
SUN. We had some. Nobody had a jar.

Put your name on the wall going up. Cross it off coming down. That's so we know who to shout for.`,
    room: 'One stroke in six is for the hero; a pin left standing takes it. Names on the wall of the loft, most of them crossed off.',
  },
  bottle: {
    lead: 'The keeper of the storm cellar labelled the bottles of lightning. One bolt never struck. The keeper wants to save it because it holds a picture of the world outside.',
    title: 'Cellar Labels',
    by: 'The cellarer of storms',
    text: `This spring's. Light, lemony.
The year the shuttle stopped. Dark. Still moving.
The one that hit Dobbs. Contains a little Dobbs.

Do not shake. Do not ring, hum, whistle, or put down a spoon. They are all on one note and they all know it.

To use, throw, and have something iron between you and it.

Top shelf, by itself. This one never struck. I found it sitting on the end of the long mast, looking out. I said, what are you looking at? It went the colour of it.

Not to be opened. It is the only picture we have.`,
    room: 'One bottle alone on the top shelf, a colour that is nowhere else in the game: the pale moving blue-white of the tie-off ending.',
  },

  /* ---------- the Roll ---------- */
  outer: {
    lead: 'Mr Snell cuts each finished world off the loom. His report says he rolled everyone up together without waking them. Then one of the loose ends sneezed.',
    title: 'Docket, Cloth the Tenth',
    by: 'L. Snell, Finisher',
    text: `Persons, 4,011. Animals, as found.

Faults: one dropped cup, one wet summer, one marriage. None corrected.

Condition: worn at the elbows, and the better for it.

Cut clean. Nobody woke.

Rolled with the faces inward, so that they would have each other to look at.

Ends swept. One of the ends sneezed. I looked for the rest of it, but it was late, and they were short, and they had gone everywhere. I have told the tortoise. She says to leave it with her.

I have not enjoyed this one. I note it for the sake of being complete.`,
  },
  before: {
    lead: 'Someone in the old square lost a cracked bell and put up this notice. The owner wants it to go to whoever it fits.',
    title: 'LOST',
    by: 'Pinned up in thread, in the old square',
    text: `One bell. Cracked. Answers to nothing.

Last seen on my head.

I have looked on my head.

If found, please give it to whoever it fits. I don't believe I'll be back for it. There is a gentleman at the end of the row, in a very good coat, who says it doesn't hurt. I asked would he mind waiting until I'd had my soup, and he said not at all.

Reward: the rest of the soup. It's good. It's always the same soup.`,
    room: 'Where somebody woven is wearing the hat. The stall and the stove stand where they do in the real Selvage.',
  },
  names: {
    lead: 'Ten people kept a list of the loose ends left after each world was cut away. Someone gathered the ends of the tenth world and sewed them into you, Ravel.',
    title: 'The Selvedge List',
    by: 'Ten hands, down one edge',
    text: `Ends left over, by cloth.

The first, none. It was only small.
The second: Rag. Tuft. Odd Length.
The third: Bit.
The fourth: Shoddy and Mungo, not to be parted.
The fifth: Wisp.
The sixth: Bit, again, but another one.
The seventh: Oddment.
The eighth: a boy who wouldn't say.
The ninth: a bell, and under it somebody.

The tenth is in back stitch with a double knot, done by large hands in a poor light.

Ravel.

Warm when they left me. I always say I'll not do another.`,
  },
  office: {
    lead: 'Mr Snell keeps a file on everyone whose thread he has to cut. He can’t find you in the pattern, so he has no date to put in yours. He wants you to come to tea.',
    title: 'File',
    by: 'L. Snell, Finisher',
    text: `RAVEL.

Cloth: none. Card: none. Line: none.
Place in the pattern: see above.
Due:

(I have sharpened three pencils and cannot think what to put.)

Marks: a bell, cracked. A scarf, good. Took a piece out of the thumb of my left glove, for which I had given every reason.

Remarks: In ten cloths I have never had a file that I could not finish. I read it through again this evening. It takes no time at all, and I find I look forward to it.

Ask them to tea.`,
  },
  core: {
    lead: 'A six-year-old stitched this picture of a house on a tortoise. The house wouldn’t fit anywhere else, and the child refused to unpick it.',
    title: 'A Practice Piece',
    by: 'Me, age 6',
    text: `A B C D E F G H I K L
M N O P Q R S T U W
1 2 3 4 5 7 8

This is my House
and this is my Tortoise

I ran out of Room and put
the House on the Tortoise

I was told to unpick it
I did not
She looks pleased

It is a bit Small
but it is Finish'd`,
    room: 'A sampler no bigger than a handkerchief: a crooked alphabet, a row of numbers, and a tortoise with a house on its back that has a chimney and a kettle.',
  },
};
