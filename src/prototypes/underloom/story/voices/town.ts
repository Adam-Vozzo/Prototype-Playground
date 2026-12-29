/**
 * What the four from Selvage have to say as the story goes on: about each of the town's eight changes, about each other, and wherever
 * else they've got to. What they say in the first hour, and their manner of saying it, is in people/lines.ts.
 */
import type { Game, TalkLine } from '../../game/types';
import { ask, speaker, type Exchange, type Mind, type Service } from '../../people/talk';
import { twoOf } from '../truth';
import { stallIn } from '../where';
import { wet } from './pim';

export interface More {
  opens: Exchange[];
  asks: Exchange[];
  services?: Service[];
  idle?: string[][];
}
const town = 'selvage.town';
const at = (m: Mind, r: string) => m.room === r;
const home = (m: Mind) => m.room === town || !m.room;
/** Something that happens to the town, remarked on once, there. */
const news = (id: string, flag: string, say: (m: Mind) => TalkLine[], when?: (m: Mind) => boolean): Exchange => ({ id: 'news.' + id, when: (m) => (flag[0] === '#' ? m.n.is(flag) : !!m.flag(flag)) && home(m) && (!when || when(m)), say });

/** While the town is under water, for as long as anybody cares to ask: what is wrong, and who could put it right. */
const wash = (say: (m: Mind) => TalkLine[]): Exchange => ({ id: 'wash', again: true, ask: 'How do we get rid of the water?', when: (m) => home(m) && wet(m.n), say });

/* ------------------------------------------------------------------ Mother Oakum */
const O = speaker('Mother Oakum');
const light = (g: Game) => {
  g.save.flags['oakum.lit'] = 1;
  g.sound.play('moment.kettle', g.player.pos);
};
const oakum: More = {
  opens: [
    {
      id: 'truth',
      when: (m) => m.n.is('#truth') && home(m),
      say: () => [
        O('You went all the way in. You have it on your boots.', 'think'),
        O("I've put two bowls out. One's for whoever comes through the door. The other one has been on the shelf.", 'offer'),
        ask(
          O("You'll have read it, then."),
          ['It was your writing.', [O("It was a poor light. I'd have done it neater if I'd known you were going to read.", 'laugh')]],
          ['You made me.', [O("Made's a big word. You were all there. You'd only come apart.", 'shake')]],
        ),
        O("I do a double knot because my hands aren't what they were. That's all that is. That lump behind your ear.", 'nod'),
        ask(O('Sit. It gets a skin on it.'), ['Why did you?', [O('You were warm.')]], ['Were there others?', [O("There's always ends.", 'nod'), O("One of them's about. It had that hat before you. It doesn't like a fuss made. It likes to count.", 'whisper')]], ['(Eat the soup.)', [O("That's right.", 'nod', (g) => g.player.heal(3))]]),
        O("I always say I'll not do another.", 'laugh'),
      ],
    },
    news('row', '#row', () => [
      O("It's four degrees. I had it off the soup.", 'think'),
      O("They're all packing. I've packed. I shut the door.", 'nod'),
      O("Nobody has gone anywhere, you'll notice. They get as far as the gate with a chair, and then they sit on it.", 'point'),
      O("Whatever it is you're going to do up there, you'll do it better fed."),
    ]),
    news('farthing', '#farthing', () => [
      O("There's four of them on that coat. They came in and asked for one supper.", 'think'),
      O('I gave it to them with four spoons. Nobody said anything. The top one cried in it.', 'offer'),
      O("I've had a place laid for that one since the wet winter. I put it away this morning. I've got it out again now, because I missed it.", 'laugh'),
    ]),
    news('treadler', '#treadler', (m) => [
      ...(m.n.is('#drained')
        ? [
            O("The water's gone, and I'm lit. Pim went down the drain by himself. On purpose.", 'laugh'),
            O("Somebody's stove came past me with the dinner in it. I've not said whose. The shuttle's running, though. Did you see? On time.", 'point'),
          ]
        : [
            O(m.flag('oakum.lit') ? "The water came in, and I'm lit all the same. I keep checking." : "I'm out. The water came in at my front, as far as the grate.", 'sad'),
            O("I took the soup upstairs with me. It's the wrong way round. I'm meant to be under it.", 'think'),
          ]),
      ...(wet(m.n)
        ? [
            O("It can't get away, the drain's stopped. Pim Latchet could clear it. Nobody else can hold on to a wet wall.", 'point'),
            O("He's gone up to the Crown, at the very top, and he won't be able to get down. He never can. He'll want telling how.", 'nod'),
          ]
        : []),
      ...(m.flag('oakum.lit') ? [] : [m.n.is('wick') ? O("You've a light on you. I can feel it from here. You needn't.", 'whisper') : O('It aches when it goes out. Somebody will come. Somebody did last time.')]),
    ]),
    news('provost', '#provost', () => [
      O('Listen. No, up.', 'point'),
      O("I'd forgotten it went on after the first bit. We used to sing the first bit over the washing up, and then somebody would say hush.", 'think'),
      O('Those round birds have moved in on the thimble roof. Eight of them. I put crumbs out and they said a chord.', 'laugh'),
    ]),
    news('dyer', '#dyer', (m) => [
      O("They've done my awning. I said a nice brown. It's got every colour in it but.", 'laugh'),
      O("That child has ears down to the floor and not one word to say for themselves. I've put them next to the warm side.", 'nod'),
      m.n.page('tide') ? O("Forty-two in off Tidemark Street, wasn't it? They still ask after him. He never came for his soup.", 'sad') : O("There's people in this town still wipe their feet blue. They ask after him. He never came for his soup.", 'sad'),
    ]),
    news('caught', '#caught', (m) => [
      O("You caught it. The crack in the square has shut. I've stood a chair on it. Not because I don't trust it.", 'nod'),
      O("That's the stitch, round your wrist. It's been cut. Keep hold, and the tear stays shut.", 'think'),
      O(`Eat with the other hand.${m.n.said('quillon', 'four') ? '' : " See Quillon, up in his loft. He knows why the loom's stuck."}`, 'offer'),
    ]),
    news('carder', 'wray.down', (m) => [
      O("The wind's stopped, over that way. The washing looks as if it's waiting to be told.", 'think'),
      O(`There's ${m.flag('sixth.home') ? 'six' : 'five'} hills on the green and one of them has had a cushion. And a woman with paddles, who told my kettle it wanted combing.`, 'laugh'),
      O(m.flag('told.wray') ? "She had her tea stood up. She said it wanted salt. I've waited nine years to be told that." : "She's right. I've been meaning to."),
    ]),
    {
      id: 'hand',
      when: (m) => m.n.hands === 1 && home(m),
      say: (m) => [
        O(m.n.is('#dyer') ? "You've seen Murrey. How does he look?" : m.n.is('#provost') ? "You've been up to the Provost. How's its arm?" : m.n.is('#treadler') ? "You've been down to the Treadler. Was she warm enough?" : "You've met the Reader. Did it eat?", 'think'),
        O('There were four of them used to come in here of a Friday. They stopped, and nobody said why. I kept on laying for them.', 'sad'),
      ],
    },
    { id: 'four-hands', when: (m) => m.n.hands === 4 && home(m), say: () => [O('Four chairs I had to find. Four!', 'laugh'), O("They're not here. They've sent word they might be. I've dusted the chairs.", 'nod')] },
    { id: 'count', when: (m) => m.n.killed('nib') >= 8 && home(m), say: (m) => [O(`I've had a count come up from under the floor. ${m.n.killed('nib')} short.`, 'sad'), O("If you're hungry there's soup. It's free. I don't know how to make it more free.", 'offer')] },
  ],
  asks: [
    wash(() => [
      O('Somebody has to go down the drain. I would sink. Pim Latchet would stick.', 'think'),
      O("He's up in the Crown, at the top of the loom, and he can't get down. Don't fetch him. Tell him how it's done.", 'point'),
    ]),
    { id: 'thread', ask: 'A thread ran across the square after me.', when: (m) => m.n.is('#arrived') && home(m), say: () => [O('Did it. Which way did it go?', 'think'), O("It'll be an end. Ends get about. I wouldn't tread on it.", 'nod')] },
    {
      id: 'too-soon',
      ask: 'I seem to have let something go.',
      when: (m) => home(m) && m.n.hands >= 1 && !m.n.is('#caught') && !m.flag('known.stays'),
      say: () => [O("I felt that. It went through the floor like somebody getting out of a bath.", 'think'), O("I'd tell Quillon. He'll have it down to the minute, and he'll want to know where you were standing.", 'nod')],
    },
    { id: 'wrist', ask: 'This thread on my wrist is getting heavy.', when: (m) => m.n.is('#caught') && m.n.hands >= 2 && !m.n.is('#row') && home(m), say: () => [O("Give it here. No. You can't, can you.", 'sad'), O("People think it's the letting go that's hard. It's only that you don't notice you're holding.", 'nod'), O('Have some bread with that.', 'offer')] },
    { id: 'snell', ask: 'Do you know Mr Snell?', when: (m) => home(m) && (m.n.said('snell', 'box') || m.n.said('snell', 'bench') || m.n.said('snell', 'chapel')), say: () => [O('To nod to.', 'nod'), O("I've never had words with him. He's always very busy on the one day I see him. I bring a basket.", 'think')] },
    { id: 'farthing', ask: 'There was a Nib that showed me the way.', when: (m) => home(m) && m.n.met('farthing') > 0 && !m.n.is('#farthing'), say: () => [O('Notch in the hat? I asked it to. I gave it a list.', 'nod'), O("It hasn't come back for its supper. It was wanting a button, it said, and it wouldn't say what for.", 'sad'), O("I'd ask the Three. They'll say they don't know. They say it very loud.", 'whisper')] },
    { id: 'end', ask: 'What do you think I should do?', when: (m) => m.n.is('#row') && home(m), say: () => [O('I think you should do it with your scarf on.', 'nod'), O("I've been swept up, and I've been carried, and I've been put down somewhere new, and every time there was a kitchen wanted. I'm no use to ask. I'll be all right."), O('It was never me I was asking for.', 'sad')] },
  ],
  services: [{ ask: 'Shall I light you?', when: (m) => home(m) && m.n.is('#treadler+wick') && !m.flag('oakum.lit'), say: () => [O('Mind your fingers. Bottom left. There.', 'offer', light), O('Oh.', 'nod'), O('Small hands. I said it was small hands.'), O("You'll stay for breakfast, this time.", 'offer')] }],
  idle: [["The one under the floor has started sending the bowl up with something in it. A button, yesterday. It's for iron."], ['Four hands. That is what it takes to fold a sheet. I only mention it.']],
};

/* ------------------------------------------------------------------ Quillon Tace */
const Q = speaker('Quillon Tace');
/** Take the map and the news together if the first visit comes after the Creel. */
export const quillonFour: Exchange = {
  id: 'four',
  when: (m) => !at(m, 'cards.reading') && (m.n.is('#caught') || m.n.hands > 0) && m.n.hands < 4,
  say: (m) => {
    const lines: TalkLine[] = [];
    if (!m.n.said('quillon', 'first')) {
      lines.push(Q('Quillon Tace. Take my map. I know who’s holding up the loom.', 'offer', (g) => {
        g.save.flags['quillon.map'] = g.save.flags['said.quillon.first'] = 1;
      }));
    }
    lines.push(Q(m.n.hands
      ? 'I felt the floor move. Four people stopped the loom on purpose. Here’s who’s still holding on.'
      : 'Four people stopped the loom on purpose. That’s why it keeps hitting the same row.', 'point'));
    // Two names at a time, in the order of the road. Give the next stop a line to itself.
    const places = [
      !m.n.is('#provost') && 'The Provost holds the strings up in the Harness.',
      !m.n.is('#reader') && 'The Reader has the cards, in the white cliff above.',
      !m.n.is('#dyer') && 'Master Murrey, the Dyer, put out the fires in the Dyeworks.',
      !m.n.is('#treadler') && 'The Treadler holds a pedal down under water in the Treadles.',
    ].filter(Boolean);
    for (let i = 0; i < places.length; i += 2) lines.push(Q(places.slice(i, i + 2).join(' '), 'think'));
    const first = !m.n.is('#caught') ? 'First, catch the stitch in the Creel.'
      : !m.n.is('#provost') ? 'The Provost is nearest, up the rings over the roofs.'
      : !m.n.is('#reader') ? 'Try the Reader, above the Harness.'
      : !m.n.is('#dyer') ? 'Try Master Murrey, down in the Dyeworks.'
      : 'Go down through the Dyeworks to the Treadler.';
    lines.push(Q(`Ask them to let go so the loom stops hitting us. ${first}`, 'offer',
      (g) => ((g.save.flags['known.stays'] = 1), (g.save.flags['quillon.sent'] = m.n.hands ? 2 : 1))));
    return lines;
  },
};
const quillon: More = {
  opens: [
    {
      id: 'counting',
      when: (m) => at(m, 'creel.counting'),
      say: () => [
        Q('I came to see why no thread comes up to the town.', 'nod'),
        Q('There are ten thousand tally marks on this wall, one a day, for thread sent up. Every one of them says none. I could weep.', 'point'),
        Q('It is all still here. And your stitch is at the far end, over the top of the racks.', 'think'),
      ],
    },
    news('treadler', '#treadler', () => [
      Q('The square is under water because the drain has stopped.', 'point'),
      Q('Pim Latchet could climb down and clear it. He is up in the Crown.', 'think'),
      Q('He wants telling how to get down from there. I had written it out for him. It got wet.', 'sad'),
    ], (m) => wet(m.n)),
    {
      id: 'cut',
      when: (m) => !!m.flag('quillon.sent') && m.n.hands > (m.flag('quillon.sent') === 2 ? 1 : 0) && !m.n.is('#row') && m.n.said('quillon', 'four'),
      say: (m) => [
        Q('I know now why they did it. A finished cloth is cut off and rolled away, with everybody in it. I had that on a slip. It was under Recipes.', 'think'),
        Q('If they hold on, the row wears through, and we tear. If they let go, we are finished, and cut. I should like there to be a third thing.', 'sad'),
        Q('There is no last row until all four let go. But you are not woven in, so you could go up to it then, and look.', 'point'),
        ask(
          Q('I sent you to do this. I should like that written down, and by you. Would you?', 'offer'),
          ['We can write it together.', [Q(`You have very bad writing. Thank you.${m.n.hands < 4 ? ' Now, the others.' : ''}`, 'nod')]],
          ["I'd have gone anyway.", [Q(`Would you? I'll put that. In your column.${m.n.hands < 4 ? ' Now, the others.' : ''}`, 'nod')]],
        ),
      ],
    },
    {
      id: 'copyists',
      when: (m) => at(m, 'cards.copyists'),
      say: () => [
        Q('I have taken the bed by the window. I have stopped writing things down.', 'nod'),
        Q("It already is, you see. All of it. There's a drawer with me in it. It says I will say this."),
        Q("I looked up everybody. I looked up you. There's a drawer with your name on, and it's empty.", 'think'),
        Q("I looked again. I got down and looked behind it. I don't believe I have ever been so pleased.", 'laugh'),
      ],
    },
    {
      id: 'reading',
      when: (m) => at(m, 'cards.reading'),
      say: () => [
        Q("Hush. We're at the good part.", 'point'),
        Q('Nobody has ever read to it. Can you imagine? It has read everything there is, aloud, and nobody ever once said, budge up.'),
        Q("It keeps asking what happens. I say, I shan't tell you. You should see its face.", 'laugh'),
        Q("I shan't be back at the loft. There's a pair of spectacles on the desk. They're the sixth. I found them. They were yours all along, I think. They're very small.", 'offer', (g) => void (g.save.flags['quillon.stays'] = 1)),
      ],
    },
    news('carder', 'wray.down', () => [Q("The wind has stopped. I've had to put weights on nothing, for want of anything to hold down.", 'think'), Q('A Fleece has eaten Thursday the ninth. I have asked for a statement. It was chewing.', 'sad')]),
  ],
  asks: [
    wash(() => [
      Q('The drain is stopped, and it is a wet hole straight down. I have a slip for who can climb that. It has one name on it.', 'point'),
      Q('Pim Latchet. He is up in the Crown. I have a second slip, for how often he has been fetched, and that one is full.', 'sad'),
    ]),
    {
      id: 'tally',
      ask: "What's on that wall?",
      when: (m) => at(m, 'creel.counting'),
      say: () => [Q('Tallies. Four and a stroke. When the first clerk died the next one carried on, and nobody has told them they might stop.', 'point'), Q('I added a stroke. It seemed rude not to.', 'whisper')],
    },
    { id: 'home', ask: 'Do you want walking home?', when: (m) => at(m, 'creel.counting'), say: () => [Q('Certainly not. This is an expedition.', 'shake'), Q("There's a hoist, further up, with SELVAGE on it in brass. If you should happen to get it going, I should happen to be in it.", 'nod')] },
    { id: 'snell', ask: 'What have you got on Mr Snell?', when: (m) => m.n.said('snell', 'box') || m.n.said('snell', 'bench') || m.n.said('snell', 'chapel'), say: () => [Q('Nothing against. That is the difficulty.', 'shrug'), Q("I've eleven slips that say he was very kind about it. None of them says what 'it' was.", 'think')] },
    { id: 'truth', ask: 'Look me up again.', when: (m) => m.n.is('#truth') && m.n.met('quillon') > 1, say: () => [Q('Thrum. An end left on the loom when the cloth is cut away. See also Ravel.', 'think'), Q("I'd both of those. I'd them in the same drawer. I had never thought to introduce them.", 'nod')] },
    {
      id: 'knots',
      ask: 'Do you know much about knots?',
      when: (m) => m.flag('neat.times') > 0 && m.n.hands >= 2 && home(m),
      say: () => [
        Q('I know that you tie a granny. Everything you drop is in a granny. I have it from the floor.', 'nod'),
        Q("And it comes back in a reef knot, with the ends tucked in. I've a slip for each of them. I have not introduced the slips.", 'think'),
        Q('Somebody in this town gets up in the night and does that. I went round and looked at everybody\'s hands. I felt very foolish. I should like to say thank you, and I don\'t know which way to face.', 'sad'),
      ],
    },
    { id: 'copy', ask: "Aren't you bored, if it is all written down?", when: (m) => at(m, 'cards.copyists'), say: () => [Q('I thought I might be. I read what I was going to have for supper, and then I had it.', 'think'), Q("It was quite nice. It hadn't said that.", 'whisper')] },
  ],
  idle: [['I have a slip here that says to ask the small one. I have no idea what about.']],
};

/* ------------------------------------------------------------------ the Ha'penny Three */
const T1 = speaker("The Ha'penny Three"),
  T2 = speaker('Third Button Down', 'mid'),
  T3 = speaker('The Hem', 'low'),
  T4 = speaker('Farthing');
const two = (m: Mind) => twoOf(m.n);
const guise = (room: string, say: () => TalkLine[]): Exchange => ({ id: 'guise.' + room.split('.')[0], when: (m) => at(m, room), say });
const threes: More = {
  opens: [
    {
      id: 'penny',
      when: (m) => m.n.is('#farthing'),
      say: () => [
        T1('Good evening. We are one merchant. We are the same merchant as before.', 'nod'),
        T4('No.'),
        T1('We are slightly taller.', 'think'),
        T2("There was only the one coat. We said, somebody go and find a button. We thought it'd be the afternoon.", 'sad'),
        T3('We put a candle in the bottom buttonhole. Every night. I had to hold it.'),
        T1("We are the Penny. That's what it comes to, if you count us properly.", 'nod'),
        T4('They sold my hat.', 'crown'),
        T1("We've bought it back.", 'offer'),
      ],
    },
    {
      id: 'two',
      when: (m) => two(m),
      say: () => [
        T1('Farthing’s trapped under a cup beyond Linkman’s Gully.', 'nod'),
        T2("The Hem’s gone to ask for Farthing back. He’s been there since Tuesday."),
        T1('We do not know anything about a cup.', 'shake'),
        T2('He said they could have him instead. They were very polite about it. They gave him a mushroom.', 'sad'),
        T1("Offer the guard a mushroom and lift the cup. We’re only asking as a business.", 'offer'),
      ],
    },
    guise('thrums.ropewalk', () => [T1('Good evening, stranger. We have never met. We are a passing merchant, with a beard.', 'nod'), T3('Which one of us has the beard?'), T1('All of me has the beard.', 'shake')]),
    guise('drifts.vent', () => [T1('Baa.', 'nod'), T2('Two sheep, coming home late.'), T3('Why am I the back one?'), T1('Baa. We happen to have some notions about our person. We found them in the fluff, being sheep.', 'offer')]),
    guise('creel.lowracks', () => [T1('Do not mind me. I am a large bobbin.', 'whisper'), T1("I'm reduced to clear."), T2("Don't stand on it. It goes round.")]),
    guise('dye.mixing', () => [T1('We are a bolt of cloth. Remaindered.', 'nod'), T3("My feet are yellow. I can't stop them."), T1('Fast colours! Very fast. There goes one now.', 'point')]),
    guise('harness.narthex', () => [T1('HUSH.', 'point'), T1('We are a Beadle, off duty. This is our bell.', 'whisper'), T2("It's a flowerpot. It's got a flower in."), T1('Is that customer wearing the slippers? We sell a better slipper.', 'whisper')]),
    guise('treadles.drygallery', () => [T1('Blub.', 'nod'), T1('We are a diver. We have been to the bottom and it was closed.'), T3('I have been to the bottom. I am the bottom. It is wet in this end.')]),
    guise('cards.index', () => [T1('Drawers forty to sixty. Please pull the middle one.', 'nod'), T2("Please don't."), T1("It is written on a card that you will buy something. It isn't our card. It isn't our writing.", 'offer')]),
    guise('crown.arch', () => [T1('We are a chimney.', 'nod'), T3('There is weather going up the inside of my leg.'), T1('Smoke. Smoke. We have lightning conductors, slightly used, and one careful owner.', 'offer'), T2('He was very careful. He was only stood in the wrong place.')]),
    guise('roll.before', () => [T1('This is Selvage as it was in an earlier world. The people are asleep in the cloth.', 'whisper'), T3('Somebody in here winked at me.'), T1('That is atmosphere.', 'shake'), T1('The list of names is further in. Look for yours.')]),
    news('row', '#row', () => [T1('Everything must go! Four degrees off!', 'point'), T2('It rolls off the tray by itself. We just stand at the bottom.'), T3('Are we going too? Has anyone said?'), T1('Business as usual. Until further notice. We are the further notice.', 'sad')]),
    news('treadler', '#treadler', (m) =>
      wet(m.n)
        ? [
            T1('The square is a pond. The drain is stopped, and we have been down it in person.', 'nod'),
            T2('We float. We went in as one merchant and came out as three hats.'),
            T1('Pim Latchet would stick. He sticks to anything. He is stuck up in the Crown now, which shows you.', 'point'),
          ]
        : m.n.is('#drained')
          ? [T1('The square was a pond. We went into boats.', 'nod'), T2('He means we stood on the counter.'), T1('We have a hat in, from the drain. One owner. He has not come forward.', 'offer')]
          : [T1('We are upstairs. The square is a pond. We have gone into boats.', 'nod'), T2("He means we're standing on the counter.")],
    ),
    news('dyer', '#dyer', () => [T1('We have been offered stripes. On the coat. At cost.', 'think'), T2('I want stripes.'), T1('There was a vote. We are having one stripe, and it goes round.', 'nod')]),
    news('provost', '#provost', () => [T1("There is singing. We've put the prices up. People are in the mood.", 'whisper'), T3('I know the low part. I have always known the low part.')]),
    news('caught', '#caught', () => [T1('There is bunting! For you! We did the bunting.', 'nod'), T2('It says HAPPY RETURNS. It was in the back.'), T1('It is on the understanding that you do return.', 'point')]),
  ],
  asks: [
    wash(() => [T1('We tried. We float. It is the air in the coat.', 'shake'), T1('You want Pim Latchet. He is up in the Crown, at the top of the loom, holding on to it.', 'point')]),
    {
      id: 'fourth',
      ask: 'Is there a fourth one of you?',
      when: (m) => (m.n.met('farthing') > 0 || !!m.flag('told.farthing')) && !m.n.is('#farthing'),
      say: () => [T1('No.', 'shake'), T1('There are not three of us, so there can hardly be four.'), T2('Has it got a bit out of its hat?'), T1('We are not asking.', 'sad'), T3('Was it all right?')],
    },
    { id: 'four', ask: 'How is it, being four?', when: (m) => m.n.is('#farthing') && m.n.said('threes', 'penny'), say: () => [T1('The coat is on order.', 'nod'), T4('It drags.'), T3("It's warm, though. I'd forgotten it was meant to be warm.")] },
    { id: 'snell', ask: 'Would you sell to Mr Snell?', when: (m) => m.n.said('snell', 'box') || m.n.said('snell', 'bench'), say: () => [T1('He bought a thimble. He paid the price on the label.', 'think'), T2("Nobody's ever paid the price on the label."), T1("We didn't know what to do. We gave him some back.", 'sad')] },
  ],
};
/** Who they are saying they are, in this room. */
export const guiseIn = (room: string) => stallIn(room)?.guise ?? "The Ha'penny Three";

/* ------------------------------------------------------------------ Sexton Hob */
const H = speaker('Sexton Hob');
const ref = 'harness.refectory',
  court = 'harness.court';
const comes = (g: Game) => void (g.save.flags['hob.comes'] = 1);
const hob: More = {
  opens: [
    {
      id: 'refectory',
      when: (m) => at(m, ref),
      say: (m) => [
        m.met
          ? H("I thought I'd walk up behind you. The Provost's through there. It's the one holding the strings still. I used to work for it. I've not been, since.", 'think')
          : H("Evening. Hob. I mind a gate, down in the town. The Provost's through there. It's the one holding the strings still. I used to work for it. I've not been, since.", 'think'),
        H("It's laid for four hundred, look. It was going cold when I left.", 'sad'),
        ...(m.n.is('#provost') ? [] : [m.n.is('#tuned') ? H("The door's open. I heard it go. I'd come in with you, if you asked me.", 'nod') : H("There's a chord holding that door shut. There are four things humming it, in the Tuning Room, up where the air rises. Hush them, and it opens.", 'point')]),
        H("There's a bed behind the hatch. The kitchen won't mind. The kitchen went home."),
      ],
    },
    {
      id: 'court',
      when: (m) => at(m, court) && m.n.is('#provost'),
      say: () => [
        H('Mind the rope. That one is live.', 'point'),
        H("I'm ringing it now. The Toll. I said I would never touch a rope again, and then I heard it stop, and I thought, well, who's going to tell them?", 'nod'),
        H("It needn't be so loud. You only want to wake people. You don't want to be the thing they wake up from.", 'think'),
        H("I've been knocking. Three, and then a gap, and then I wait. It's a very big door.", 'nod'),
      ],
    },
    // Before he has ever gone; he follows whoever has been.
    news('caught', '#caught', (m) => [H(`You caught that stitch. Thank you.${m.n.said('quillon', 'four') ? '' : " Quillon wants you, up in his loft. He knows why the loom's stuck."}`, 'nod'), H("I used to be up there, in the Harness. I'd go back, with somebody. I'd just want to sweep this step first.", 'sad')], (m) => !m.n.is('#provost')),
    news('carder', 'wray.down', () => [H("There's a Fleece asleep across the gate. I've swept round it.", 'nod'), H("It leaned on me. I don't think it noticed I wasn't a wall. It was very nice.")]),
  ],
  asks: [
    wash(() => [
      H("I've tried sweeping it. It comes back.", 'sad'),
      H("It's the drain that's stopped. Pim Latchet could go down it, he holds on to anything. Only he's up in the Crown, and somebody would have to tell him how to get down.", 'point'),
    ]),
    {
      id: 'come',
      again: true,
      ask: 'Will you come up to the court with me?',
      when: (m) => at(m, ref) && !m.n.is('#provost') && !m.flag('hob.comes'),
      say: () => [
        H('Oh.', 'sad'),
        H("I left, you see. I put my plate on the table and I walked out in my socks. I never said why. I'd have had to say it out loud."),
        ask(
          H('What would I say?', 'think'),
          ['Good evening?', [H('Good evening.', 'think'), H('I could say that. I could say it quite quietly, and see what comes back.', 'nod'), H("You go on up. I'll be along. I walk slowly, and I want to put my chair in.", 'nod', comes)]],
          ["You needn't say anything.", [H("No. That's what we all did.", 'shake'), H("I'll say good evening. That's a start. You go on, I'll be behind you.", 'nod', comes)]],
          ['Another time.', [H("Yes. It'll still be laid.", 'nod')]],
        ),
      ],
    },
    { id: 'altos', ask: 'Who was the meal for?', when: (m) => at(m, ref), say: () => [H('The choir. Somebody had to say grace, and it had to be said out loud, and we had just put up the notice.', 'sad'), H('They sat there with their spoons up for three days. I was on the door. I was the one saying hush.')] },
    { id: 'door', ask: "How do I get into the Provost's court?", when: (m) => at(m, ref) && m.n.said('hob', 'refectory') && !m.n.is('#tuned'), say: () => [H("There's a chord holding it. You can't push on a chord. There are four things in the Tuning Room humming it, and you want to hush them.", 'point'), H("Three are things. The fourth is an old colleague, asleep in the corner. He hums when he's on his back. Turn him on his side. He won't wake. I used to do it with my foot.", 'laugh')] },
    { id: 'wants', ask: 'What does the Provost want?', when: (m) => at(m, ref) && m.n.said('hob', 'refectory') && !m.n.is('#provost'), say: () => [H('An hour off.', 'nod'), H("It rings the Toll itself, you know. By hand. There's never been a rota. I drew one up once. I was the only name on it.", 'sad')] },
    { id: 'gate-now', ask: 'Who is minding your gate?', when: (m) => !home(m), say: () => [H('I left the lever down where people can reach it, and a note. It says yes.', 'nod')] },
    { id: 'sock', ask: 'Whose sock is that on the clapper?', when: (m) => at(m, court) && !!m.flag('forgiven.provost'), say: () => [H("Oakum's got one of them on her pipe. I had the other one.", 'laugh'), H('It was the left side she was fond of. This is the right.')] },
  ],
  idle: [["I've brought the broom. You never know what you'll find somebody has left."], ['It is quieter than it was, and it is less quiet than it was. I am trying to work that out.'], ["I'm all right. I only look as if I'm about to say something."]],
};
export const more = { oakum, quillon, threes, hob };
