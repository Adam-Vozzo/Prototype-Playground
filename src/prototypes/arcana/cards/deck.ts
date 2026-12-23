/**
 * The deck: 78 cards, what they mean, and how they are drawn.
 *
 * Every meaning starts from something actually drawn on the Rider-Waite-Smith card, and every
 * reversed meaning is a reading of its own (blocked, turned inward, overdone, late, let go).
 * Details have been checked against the 1909 "Pam-A" printing; keep them accurate when editing.
 */
import type { CardId, CardInfo, DeckChoice, Meaning, PackSize, Pull, Suit } from '../contracts';

interface Entry {
  whisper: string;
  upright: Meaning;
  reversed: Meaning;
}

interface MajorEntry extends Entry {
  name: string;
  numeral: string;
}

// ---------------------------------------------------------------- major arcana

const MAJORS: MajorEntry[] = [
  {
    name: 'The Fool',
    numeral: '0',
    whisper: 'White rose, light bag, no ground ahead.',
    upright: {
      keywords: ['beginnings', 'openness', 'risk', 'lightness'],
      text: 'Everything you own fits in one small bag, the sun is at your back, and you’re looking up instead of down at the cliff edge. The little dog at your heels has noticed. Start anyway: some things only get learned by people foolish enough to begin them.',
    },
    reversed: {
      keywords: ['recklessness', 'hesitation', 'false start', 'poor timing'],
      text: 'One foot has been hovering over that drop for a while now. Jumping blind would be daft, and so is standing there all year repacking the bag. The dog would settle for you looking down once, properly, and then making up your mind.',
    },
  },
  {
    name: 'The Magician',
    numeral: 'I',
    whisper: 'Everything on the table is waiting for you.',
    upright: {
      keywords: ['skill', 'focus', 'will', 'resourcefulness'],
      text: 'Cup, sword, wand and coin are laid out on the table, and he has one hand raised to the sky and the other aimed at the ground. That’s the job: something comes in as an idea and leaves as an object. You have every tool you need, which rather spoils the excuse.',
    },
    reversed: {
      keywords: ['untapped talent', 'showmanship', 'scattered effort', 'bluff'],
      text: 'A table full of tools with nothing being made on it is only a display. You’re good, good enough that talking about it brilliantly has begun to stand in for doing it. Pick up one of those tools today and let people see the work half finished.',
    },
  },
  {
    name: 'The High Priestess',
    numeral: 'II',
    whisper: 'Behind the pomegranate veil, the water is listening.',
    upright: {
      keywords: ['intuition', 'stillness', 'secrets', 'inner knowledge'],
      text: 'She sits between a black pillar and a white one with a scroll half hidden in her cloak, so you can read only part of the title. You already know more about this than you can prove. Say less than usual for a few days and the rest of it will come to you.',
    },
    reversed: {
      keywords: ['ignored instinct', 'noise', 'stale secrets', 'withdrawal'],
      text: 'Something behind the pomegranate curtain keeps tapping for your attention, and you’ve responded by asking six more people what they think. Your first read was sound. There’s also a secret somewhere in this that has stopped protecting anybody and is simply taking up room.',
    },
  },
  {
    name: 'The Empress',
    numeral: 'III',
    whisper: 'The wheat leans in. Close by, water falls.',
    upright: {
      keywords: ['abundance', 'care', 'creativity', 'pleasure', 'growth'],
      text: 'Wheat ripens at her feet, a stream comes down through the trees, and she has brought cushions. Things grow in this card because somebody tends them: a project, a garden, a friendship, you. Be as lavish with your care as she is, cushions included.',
    },
    reversed: {
      keywords: ['over-giving', 'smothering', 'creative drought', 'neglected needs'],
      text: 'You’ve been watering everyone’s field except the one your own chair is standing in. Care given past empty turns a little sour, and sometimes it turns into hovering, which nothing grows well beneath. The wheat can manage an afternoon without you.',
    },
  },
  {
    name: 'The Emperor',
    numeral: 'IV',
    whisper: 'Stone, iron and orange sky. Nobody blinks.',
    upright: {
      keywords: ['structure', 'authority', 'steadiness', 'protection'],
      text: 'Look past the red robe and you’ll find he’s still in armour, because whoever takes this stone chair expects to be needed. Someone has to set the rules, keep the hours and hold the line, and at the moment that’s you. Explain your reasons once, kindly, and then stand by them.',
    },
    reversed: {
      keywords: ['rigidity', 'control', 'power struggle', 'inflexible rules'],
      text: 'Rams’ heads on the throne, bare rock behind it: nothing soft has been allowed near this place in years. Other things in your life feel loose, so you’ve tightened the rules. Let one of them go this week and see whether the roof actually comes down.',
    },
  },
  {
    name: 'The Hierophant',
    numeral: 'V',
    whisper: 'Two keys on the carpet, and a raised hand.',
    upright: {
      keywords: ['tradition', 'teaching', 'belonging', 'shared values'],
      text: 'Two people kneel with their backs to us, listening, and a pair of crossed keys lies on the carpet between them. There’s a tried way of doing this, and somebody who has done it many times and would enjoy being asked. Learn the form first; you’ll improvise better for it.',
    },
    reversed: {
      keywords: ['unorthodoxy', 'questioning', 'empty ritual', 'outgrown rules'],
      text: 'The robes still fit, but the words have stopped meaning much. You may be keeping a custom going mainly because it was handed to you in a serious voice. Keep whatever still feeds you; the rest can be returned politely.',
    },
  },
  {
    name: 'The Lovers',
    numeral: 'VI',
    whisper: 'A snake in one tree, fire in the other.',
    upright: {
      keywords: ['love', 'choice', 'alignment', 'honesty'],
      text: 'He looks at her, she looks up at the angel, and the angel spreads both hands over the pair of them. There’s love in this card, and also the harder half of love, which is choosing it with your eyes open. Go with the one you could explain to yourself without flinching.',
    },
    reversed: {
      keywords: ['misalignment', 'avoidance', 'mixed signals', 'divided heart'],
      text: 'The glances have stopped meeting. You and someone dear, or you and your own values, are facing slightly different ways and being extremely pleasant about it. Say the awkward true thing while it’s still small enough to say over breakfast.',
    },
  },
  {
    name: 'The Chariot',
    numeral: 'VII',
    whisper: 'No reins. Two sphinxes. A city falling behind.',
    upright: {
      keywords: ['drive', 'willpower', 'direction', 'victory'],
      text: 'Count the reins on this chariot: there aren’t any. One sphinx is black, the other white, and each would happily wander off alone if the driver weren’t so sure where he’s going. Settle on a single destination this week and the parts of you that argue will fall into step.',
    },
    reversed: {
      keywords: ['lost direction', 'inner conflict', 'stalled', 'forcing it'],
      text: 'The sphinxes are staying put. You can shout at them all you like, but two halves of you want different destinations, and neither will budge until it’s been heard. Half an hour of honesty will get you further than another day of pushing.',
    },
  },
  {
    name: 'Strength',
    numeral: 'VIII',
    whisper: 'Warm breath, red mane, one very steady hand.',
    upright: {
      keywords: ['patience', 'gentle courage', 'self-control', 'compassion'],
      text: 'She has both hands on the lion’s jaws and the expression of someone settling a nervous dog. What you’re dealing with, be it a temper, a fear or a difficult relative, answers to calm far better than to force. Go slowly, and don’t take your hands away too soon.',
    },
    reversed: {
      keywords: ['self-doubt', 'bottled anger', 'exhaustion', 'rawness'],
      text: 'Holding your own jaws shut takes a great deal of effort, and you’ve been at it for longer than you’d admit. Anger kept out of sight only gets hungrier. Sit down next to it, ask what it wants, and be as patient with yourself as you’d be with any frightened animal.',
    },
  },
  {
    name: 'The Hermit',
    numeral: 'IX',
    whisper: 'Snow underfoot, and a star in the lantern.',
    upright: {
      keywords: ['solitude', 'reflection', 'guidance', 'patience'],
      text: 'Up here there’s snow, a staff, and a star shut inside a lantern that lights perhaps three steps ahead. Three steps is enough to walk by. Some time alone with the question will do more for you than another round of opinions, and you’ll come back down with something worth telling.',
    },
    reversed: {
      keywords: ['isolation', 'loneliness', 'withdrawal', 'refusing help'],
      text: 'The mountain was a good idea to begin with. You’ve been up here long enough, though, that the quiet has gone stale and being hard to reach has started to feel like wisdom. Carry the lantern down to one person who’d be glad to see it.',
    },
  },
  {
    name: 'Wheel of Fortune',
    numeral: 'X',
    whisper: 'It creaks once, then the whole sky turns.',
    upright: {
      keywords: ['change', 'turning point', 'luck', 'cycles'],
      text: 'A snake slides down one side, a red jackal-headed figure rides up the other, and the sphinx on top knows better than to get attached to the view. Things are turning, and a good deal of it is plain luck. Move while it’s going your way, and be gracious, since everybody here goes round.',
    },
    reversed: {
      keywords: ['setback', 'repeating patterns', 'bad timing', 'resistance'],
      text: 'The same problem has come round again in a different coat. Part of this is ordinary bad timing and will pass without your help. The rest is the spoke you won’t let go of, which is why you keep arriving at the bottom with it.',
    },
  },
  {
    name: 'Justice',
    numeral: 'XI',
    whisper: 'The scales settle. The sword has not moved.',
    upright: {
      keywords: ['truth', 'fairness', 'accountability', 'clarity'],
      text: 'Sword upright in one hand, scales in the other, and she’s looking straight at you. This card wants an honest account: what you did, what they did, what actually happened. Own your share to the last ounce and you’ll be surprised how level things can get.',
    },
    reversed: {
      keywords: ['unfairness', 'self-deception', 'blame', 'dodged responsibility'],
      text: 'There’s a thumb on the scales. It could be somebody else’s, or you may have told this story so often that your own part has quietly dropped out of it. Go back over the facts as if a stranger were telling them to you.',
    },
  },
  {
    name: 'The Hanged Man',
    numeral: 'XII',
    whisper: 'The rope creaks. The world hangs upside down.',
    upright: {
      keywords: ['pause', 'new perspective', 'surrender', 'patience'],
      text: 'He’s hanging by one ankle from a living tree, and his face is quite calm, with a glow all round his head. Sometimes the useful thing is to stay put and let the view rearrange itself. Leave this one alone for a few days and you may find it reads differently the other way up.',
    },
    reversed: {
      keywords: ['stalling', 'needless sacrifice', 'impatience', 'release'],
      text: 'This way up, the man is standing on one leg and looks as though he could stroll off whenever he liked. So could you. The waiting has taught you what it had to teach, and whatever you’re still giving up for the cause has turned into a habit.',
    },
  },
  {
    name: 'Death',
    numeral: 'XIII',
    whisper: 'Slow hooves, a white rose, the sun returning.',
    upright: {
      keywords: ['endings', 'transition', 'clearing', 'renewal'],
      text: 'The king has fallen and the bishop is pleading, but the child simply looks up at the white horse, and behind them all the sun stands low between two towers. Something in your life has finished, and pretending otherwise is the tiring part. Say a decent goodbye; there’s light on the far side of this.',
    },
    reversed: {
      keywords: ['clinging', 'slow ending', 'fear of change', 'stagnation'],
      text: 'The white horse is standing patiently at the gate, and you’re still leaning on the latch for something that ended a while ago. Your arm must be aching. Letting go is rarely as bad as the bracing, so pick one thing you’ve kept out of sheer habit and put it down.',
    },
  },
  {
    name: 'Temperance',
    numeral: 'XIV',
    whisper: 'Water climbs from one cup to the other.',
    upright: {
      keywords: ['balance', 'moderation', 'patience', 'blending'],
      text: 'With one foot in the pool and one on the bank, an angel pours water from cup to cup and doesn’t spill any. You’re mixing things that don’t obviously go together, such as work with rest, or your way with theirs. Add a little at a time, and taste as you go.',
    },
    reversed: {
      keywords: ['excess', 'imbalance', 'haste', 'friction'],
      text: 'Too much in one cup, nothing in the other, and a wet floor. You know where the overdoing is, because you had begun defending it before you reached the end of this sentence. Try cutting it by a third, which is far less exciting than giving it up and far likelier to work.',
    },
  },
  {
    name: 'The Devil',
    numeral: 'XV',
    whisper: 'The torch burns low. The chains hang loose.',
    upright: {
      keywords: ['temptation', 'attachment', 'habit', 'shadow'],
      text: 'Take a close look at the chains round those two necks: they’re loose enough to lift off. Something has a hold on you, perhaps a habit, a craving, or a misery you’ve made comfortable, and it holds mainly because you’ve stopped checking. Name it out loud and it shrinks.',
    },
    reversed: {
      keywords: ['release', 'breaking a habit', 'reclaimed power', 'withdrawal pangs'],
      text: 'One chain is off already and lying on the floor. Getting free is less glamorous than people make out, mostly a matter of being bored and twitchy for a while, and you’re doing it. Don’t put it back on just to see whether it still fits.',
    },
  },
  {
    name: 'The Tower',
    numeral: 'XVI',
    whisper: 'A crack of light, and the crown goes flying.',
    upright: {
      keywords: ['upheaval', 'revelation', 'sudden change', 'collapse'],
      text: 'Lightning takes the crown clean off the top, and two people who were quite sure of their building are now in mid-air. Something you built on a shaky fact is coming down, quickly and loudly. Let it, because the rock underneath is still good enough to build on.',
    },
    reversed: {
      keywords: ['averted crisis', 'delayed reckoning', 'papered cracks', 'dread'],
      text: 'You can smell the smoke, and so far you’ve opened a window. There are cracks here that you keep painting over, and each coat costs more than the repair would have. Take it down yourself, floor by floor, on a day of your choosing, while the stairs still work.',
    },
  },
  {
    name: 'The Star',
    numeral: 'XVII',
    whisper: 'Eight stars, and water pouring onto water.',
    upright: {
      keywords: ['hope', 'healing', 'calm', 'generosity'],
      text: 'One great star, seven small ones, and someone kneeling at the pool with a jug in each hand, pouring on the water and on the grass. Neither jug runs dry. You’re mending, more than you can feel from the inside, and it’s safe to start wanting good things again.',
    },
    reversed: {
      keywords: ['discouragement', 'dimmed hope', 'self-neglect', 'slow recovery'],
      text: 'Cloud has come over, and you’ve concluded that the stars were never there. Disappointment always talks like that, very sure of itself at two in the morning. Don’t settle the large questions tonight; have some toast and let the sky clear in its own time.',
    },
  },
  {
    name: 'The Moon',
    numeral: 'XVIII',
    whisper: 'Something climbs out of the pool, unhurried.',
    upright: {
      keywords: ['uncertainty', 'dreams', 'illusion', 'instinct'],
      text: 'A dog and a wolf are howling at the same moon, something with claws is climbing out of the pond, and the path wanders off between two towers. You can’t see this clearly yet, and fear is busy filling in the gaps. Keep to the path, slowly; the big decisions will still be there in daylight.',
    },
    reversed: {
      keywords: ['clearing confusion', 'emerging truth', 'named fears', 'relief'],
      text: 'Light is coming up, and several of the monsters are turning out to be coats on chairs. What’s left deserves a look, including the thing you half knew and talked yourself out of. Write it down in plain words and see how large it is on paper.',
    },
  },
  {
    name: 'The Sun',
    numeral: 'XIX',
    whisper: 'Sunflowers turn to watch the white horse pass.',
    upright: {
      keywords: ['joy', 'vitality', 'success', 'openness'],
      text: 'A small child is riding a big white horse with no saddle and no worries, and the sunflowers are craning over the wall to see. Today is a good day, and the card means it as simply as that. Let yourself be pleased where other people can see it.',
    },
    reversed: {
      keywords: ['dimmed joy', 'forced cheer', 'delayed success', 'burnout'],
      text: 'The sun hasn’t gone anywhere, but you’ve kept the curtains drawn, as though being happy in front of people might tempt fate. Cheerfulness put on for company doesn’t count, and it’s exhausting. Ten minutes of the real thing, however silly it looks, is worth a week of the performance.',
    },
  },
  {
    name: 'Judgement',
    numeral: 'XX',
    whisper: 'The trumpet sounds, and the lids come open.',
    upright: {
      keywords: ['awakening', 'calling', 'reckoning', 'forgiveness'],
      text: 'An angel leans out of the clouds and blows a trumpet, and people who’ve been lying down for a very long time stand up with their arms wide open. You’re being called to something too, and you recognise the tune. The earlier version of you did their best, so forgive them on your way up.',
    },
    reversed: {
      keywords: ['self-criticism', 'ignored calling', 'old guilt', 'doubt'],
      text: 'The trumpet has sounded three times and you’ve pulled the lid back over your head. What keeps you down there is a private trial in which you play judge, witness and accused, and the verdict never changes. Court is adjourned; go and see who’s calling.',
    },
  },
  {
    name: 'The World',
    numeral: 'XXI',
    whisper: 'Four watchers in the clouds, one dancer, no floor.',
    upright: {
      keywords: ['completion', 'wholeness', 'achievement', 'celebration'],
      text: 'Inside a great green wreath somebody is dancing, a wand in each hand, while a man, an eagle, a bull and a lion look on from the corners. You’ve finished something, with all of its parts in place. Mark the occasion before you start planning the next one.',
    },
    reversed: {
      keywords: ['loose ends', 'nearly finished', 'delayed closure', 'restlessness'],
      text: 'So close. The wreath needs one last ribbon, and it’s been lying on your table for weeks, because once it’s tied you’ll be a person who has finished and people will have opinions. Do the dull final tenth and send it.',
    },
  },
];

// ---------------------------------------------------------------- minor arcana
// Each suit runs Ace, Two … Ten, Page, Knight, Queen, King. Names and numerals come from the index.

const WANDS: Entry[] = [
  // Ace
  {
    whisper: 'Green leaves spring from the cut wood.',
    upright: {
      keywords: ['spark', 'inspiration', 'potential', 'energy'],
      text: 'A hand comes out of a cloud holding a cut branch that hasn’t realised it’s been cut and is busily putting out leaves. You’ve just had a spark like that, or you’re about to. Do something with it in the next day or two while it’s green, even if the first attempt is tiny.',
    },
    reversed: {
      keywords: ['delay', 'creative block', 'fizzled start', 'low energy'],
      text: 'The leaves are dropping and nothing has been planted. You had the idea, you told several people about it, and somehow the telling used up all the heat. Go back to the bit that first made you sit up, and give it one ungainly hour.',
    },
  },
  // Two
  {
    whisper: 'The sea is wide, and the globe is small.',
    upright: {
      keywords: ['planning', 'decision', 'ambition', 'foresight'],
      text: 'He holds the world in one hand, about the size of an orange, and from the castle wall he can see the real one. You’ve secured this much, and now you’re wondering about the rest. Choose a direction and put a date on it; the view from up here won’t change by itself.',
    },
    reversed: {
      keywords: ['playing safe', 'indecision', 'overplanning', 'fear of the unknown'],
      text: 'One of those two staves is bolted to the wall, and lately so are you. The plan is excellent, it’s been excellent since spring, and it has become a very handsome reason to stay at home. Book the smallest piece of it before you allow yourself any further improvements.',
    },
  },
  // Three
  {
    whisper: 'Far out on gold water, your ships.',
    upright: {
      keywords: ['expansion', 'foresight', 'momentum', 'opportunity'],
      text: 'Someone stands on a headland with his back to you, watching little ships cross a golden sea. The hard part is done and sent, and now comes the odd, lovely wait to see what returns. Think bigger than you did when you started, because you can see further from here.',
    },
    reversed: {
      keywords: ['delays', 'narrow view', 'impatience', 'setbacks'],
      text: 'The ships are late, and nobody ever hurried one by staring at it. Some of the hold-up is weather; some of it is that you sent out a single boat and hoped for a fleet. Ask for news, then spend the wait mending what’s on shore.',
    },
  },
  // Four
  {
    whisper: 'They lift the flowers. They have been waiting.',
    upright: {
      keywords: ['celebration', 'homecoming', 'community', 'milestone'],
      text: 'Four tall posts, a garland slung between them, and two people waving bouquets as if they’ve just spotted you on the road. There’s something worth celebrating here, even if it’s only that you’ve arrived. You belong with the people who come out to meet you.',
    },
    reversed: {
      keywords: ['feeling like a guest', 'postponed joy', 'tension at home', 'unmarked milestone'],
      text: 'The garland is up and you’re hovering just outside it, not sure the invitation meant you. A milestone may have slipped past without anyone remarking on it, and you’ve been telling yourself you don’t mind. You’re allowed to mind, and to buy the cake yourself.',
    },
  },
  // Five
  {
    whisper: 'Wood cracks on wood. Nobody is winning.',
    upright: {
      keywords: ['competition', 'disagreement', 'rivalry', 'clashing ideas'],
      text: 'Five young men are swinging five long sticks, and if you study it closely nobody is actually getting hit. It’s loud, everyone has a point, and no one is listening. Say your piece with good humour, since you’ll all want lunch afterwards.',
    },
    reversed: {
      keywords: ['avoided conflict', 'simmering tension', 'false peace', 'private frustration'],
      text: 'Everybody has agreed to be nice about it, you included, and the room has gone stiff. An argument pushed under the table comes back later as lateness, sighing and oddly worded emails. Bring it up now, while it’s still only an argument.',
    },
  },
  // Six
  {
    whisper: 'Hooves, cheering, and laurel tied with red ribbon.',
    upright: {
      keywords: ['recognition', 'success', 'confidence', 'pride'],
      text: 'There’s a laurel wreath on his head and, in case anyone missed it, another on his staff. You’ve done something well, and people are about to say so out loud. Resist the urge to mumble: thank them, sit up straight, and mention whoever was walking beside the horse.',
    },
    reversed: {
      keywords: ['overlooked work', 'wounded pride', 'self-doubt', 'private victory'],
      text: 'You rode in and nobody looked up. It stings, and wanting some credit is entirely fair. Still, work out what you’d think of this if no one ever mentioned it again, because that opinion is the one you have to ride home with.',
    },
  },
  // Seven
  {
    whisper: 'Six staves below, one hill, mismatched boots.',
    upright: {
      keywords: ['standing firm', 'defence', 'conviction', 'challenge'],
      text: 'One shoe, one boot: he clearly didn’t get much notice. Six staves are jabbing up at him from below, but he has the high ground and a decent grip on his own. People will push you on this one, and you can afford to hold your position, because it’s a good position.',
    },
    reversed: {
      keywords: ['defensiveness', 'overwhelm', 'giving ground', 'exhaustion'],
      text: 'You’ve been braced for so long that you’ve started swinging at people who only came to ask a question. Put the staff down for a minute and count who’s really there. It’s also worth asking whether you still want this particular hill.',
    },
  },
  // Eight
  {
    whisper: 'The air hums. Eight of them, coming down.',
    upright: {
      keywords: ['speed', 'news', 'momentum', 'movement'],
      text: 'There are no people on this card, only eight long branches flying across an open sky, all pointed the same way and about to land. Things that dragged are suddenly moving: replies, trains, decisions. Clear the small stuff off your desk, because the next few days will set their own pace.',
    },
    reversed: {
      keywords: ['crossed wires', 'delays', 'haste', 'scattered energy'],
      text: 'Everything is in the air and nothing is coming down. You sent off eight things at once, some of them crossed on the way, and now you can’t remember who has what. Before the ninth, chase up one politely and reread what you actually wrote.',
    },
  },
  // Nine
  {
    whisper: 'Eight at your back. Something moves out there.',
    upright: {
      keywords: ['resilience', 'persistence', 'boundaries', 'last effort'],
      text: 'Bandaged head, tired eyes, both hands on the staff, and eight more standing behind him like a fence he built himself. You’ve taken some knocks getting here, and you’re closer to done than you feel. One more night on watch should do it, provided you don’t volunteer for anything else.',
    },
    reversed: {
      keywords: ['weariness', 'suspicion', 'stubbornness', 'at your limit'],
      text: 'You’ve been on watch so long that you flinch at the postman. Old bruises are doing the looking for you, and they see an ambush behind every bush. Let somebody else take a shift, even badly; the fence will stand without you leaning on it.',
    },
  },
  // Ten
  {
    whisper: 'The town is close. You cannot see it.',
    upright: {
      keywords: ['burden', 'responsibility', 'overwork', 'nearly there'],
      text: 'All ten staves are in his arms and his face is buried in the bundle, so he can’t see that the town is just ahead. You said yes to these one at a time, and every yes was reasonable. You’ll get there, though it’s worth asking how many were ever yours to carry.',
    },
    reversed: {
      keywords: ['putting it down', 'delegation', 'resentment', 'collapse'],
      text: 'Something is going to be dropped, and it’s better if you pick which. You’ve been carrying this load a little loudly, hoping someone would notice, and what they’ve noticed is that you seem to be managing. Hand three pieces back to their owners and apologise no more than once.',
    },
  },
  // Page
  {
    whisper: 'Hot sand, far pyramids, one leaf just opening.',
    upright: {
      keywords: ['curiosity', 'enthusiasm', 'discovery', 'messages'],
      text: 'Out in the desert, in a coat covered with salamanders, the Page stares at the tip of a sprouting staff as though it might speak. That’s about the right attitude for you just now. Follow the interest that makes no practical sense; beginners are allowed loud clothes.',
    },
    reversed: {
      keywords: ['scattered ideas', 'restlessness', 'fading interest', 'unfinished plans'],
      text: 'Eleven new hobbies, eleven starter kits, and a lot of enthusiasm that evaporates around the second weekend. Perhaps someone once laughed at your keenness and you’ve been quick to drop things ever since. Pick one and do it badly four times before you’re allowed an opinion.',
    },
  },
  // Knight
  {
    whisper: 'The horse rears. The desert shakes with heat.',
    upright: {
      keywords: ['passion', 'adventure', 'boldness', 'impulse'],
      text: 'His horse is up on its hind legs, his plumes look as if they’ve caught fire, and he’d love to discuss this but he’s leaving. You have heat and momentum, and they don’t keep. Go, charming people as you pass, though do glance at the map before you’re over the horizon.',
    },
    reversed: {
      keywords: ['haste', 'burnout', 'recklessness', 'all launch'],
      text: 'A rearing horse is thrilling to look at and covers no ground at all. You’ve been all launch and no travel lately, six gallant starts and a cloud of dust. Choose one of them, and go back to see who got left behind when you set off.',
    },
  },
  // Queen
  {
    whisper: 'The black cat looks straight at you.',
    upright: {
      keywords: ['confidence', 'warmth', 'independence', 'charisma'],
      text: 'She has a sunflower in one hand, a staff in the other, and a black cat out front that has already made up its mind about you. When you’re this comfortable in your own company, other people pull up a chair. Go first today; they were hoping you would.',
    },
    reversed: {
      keywords: ['envy', 'self-doubt', 'low flame', 'temper'],
      text: 'Your fire is down to a small flame, and you’ve caught yourself keeping score of who shines brighter. Envy is quite a good map if you’re brave enough to read it, since it shows you exactly what you’d like more of. Rest first, then go and get some.',
    },
  },
  // King
  {
    whisper: 'A small lizard basks beside the king’s shoe.',
    upright: {
      keywords: ['leadership', 'vision', 'boldness', 'inspiration'],
      text: 'He’s leaning forward on his throne as if he might get up halfway through his own speech, and a small lizard basks by his feet, unbothered by the heat. You can see where this ought to go, and others will come if you show them. Give them real jobs, too.',
    },
    reversed: {
      keywords: ['impatience', 'domineering', 'overreach', 'hot temper'],
      text: 'Big plans, short fuse. You announce the destination and then get cross that nobody has arrived yet. Ask one person what’s actually in the way, and listen right to the end of the answer, because crowns get very hot when they’re never taken off.',
    },
  },
];

const CUPS: Entry[] = [
  // Ace
  {
    whisper: 'A dove descends. The water runs over.',
    upright: {
      keywords: ['new feeling', 'love', 'compassion', 'openness'],
      text: 'The cup is so full it’s pouring over the brim in streams, and a white dove is on its way down to add something more. A feeling is arriving: new love, an old tenderness, tears at an advert. Keep your hand open, like the one in the picture, and let it run over.',
    },
    reversed: {
      keywords: ['running dry', 'blocked feelings', 'emptiness', 'self-love'],
      text: 'This way up, everything pours out at once and then the cup is empty. You tipped out everything you had for other people and called it love, which it partly was. Fill your own first; there’ll be more to go round.',
    },
  },
  // Two
  {
    whisper: 'Two cups rise. The winged lion keeps watch.',
    upright: {
      keywords: ['partnership', 'attraction', 'mutual respect', 'connection'],
      text: 'Two people stand eye to eye with a cup each, and one has reached across the gap. Above them hovers the head of a winged lion, because this kind of meeting is gentle and also slightly dangerous. Offer what you have as an equal, and let yourself be offered something back.',
    },
    reversed: {
      keywords: ['imbalance', 'distance', 'miscommunication', 'cooling off'],
      text: 'One cup is still being held out, and the other has been put down somewhere. The giving between you and someone you care about has gone lopsided, and each of you has a tidy explanation for it. Skip the explanations and ask how they’ve been.',
    },
  },
  // Three
  {
    whisper: 'Ripe grapes, turning skirts, three cups held high.',
    upright: {
      keywords: ['friendship', 'celebration', 'community', 'reunion'],
      text: 'Three women are dancing in a garden with their cups in the air and pumpkins underfoot, and nobody is taking minutes. Good news gets bigger when it’s passed around, so ring your people. Stay later than you meant to.',
    },
    reversed: {
      keywords: ['gossip', 'overindulgence', 'feeling left out', 'crowded loneliness'],
      text: 'There’s always one cup that should have been left on the table. This may be a night too many, or a circle of friends that has started to live on gossip, and you come home oddly lonely. Go and find the one who asks proper questions.',
    },
  },
  // Four
  {
    whisper: 'Under the tree, a cloud offers you something.',
    upright: {
      keywords: ['apathy', 'contemplation', 'boredom', 'missed offer'],
      text: 'Arms folded, legs crossed, he’s studying three cups on the grass and hasn’t noticed the fourth, which is being held out to him by a small and helpful cloud. You’re a bit bored with what you’ve got. That’s allowed, but look to the side before you decide there’s nothing on offer.',
    },
    reversed: {
      keywords: ['renewed interest', 'waking up', 'acceptance', 'returning appetite'],
      text: 'You’ve uncrossed your arms. After a long flat spell something has caught your eye, and your appetite is coming back in a small, slightly suspicious way. Say yes to the next modest invitation, however good the shade was under that tree.',
    },
  },
  // Five
  {
    whisper: 'The river keeps moving past the spilled cups.',
    upright: {
      keywords: ['grief', 'regret', 'disappointment', 'loss'],
      text: 'Three cups have spilled, and the figure in the black cloak can’t stop looking at them. That’s fair; it mattered, and it hurts. When you’re ready to turn round, two cups are still standing behind you, and a bridge crosses the river towards home.',
    },
    reversed: {
      keywords: ['acceptance', 'moving on', 'forgiveness', 'what remains'],
      text: 'The black cloak is coming loose at the neck. You’ve counted what spilled so many times that you know the number by heart, and lately you’ve begun to notice what didn’t. Take the two full cups with you, and cross the bridge at whatever speed you like.',
    },
  },
  // Six
  {
    whisper: 'White flowers, warm stone, someone small looking up.',
    upright: {
      keywords: ['nostalgia', 'kindness', 'memory', 'simple pleasures'],
      text: 'In an old courtyard one child leans down to give a smaller one a cup with a white flower in it. Something from your past is being handed back to you: a friend, a place, a way of playing. Take it gladly, the way a child does, without working out what you owe.',
    },
    reversed: {
      keywords: ['living in the past', 'rosy memory', 'growing up', 'moving forward'],
      text: 'That courtyard was smaller than you remember, and it rained more. You’ve been using the good old days as somewhere to hide from these ones, which are also going to be the good old days fairly soon. Keep the flower, and come back.',
    },
  },
  // Seven
  {
    whisper: 'Seven cups in the cloud, and one glows.',
    upright: {
      keywords: ['choices', 'fantasy', 'temptation', 'wishful thinking'],
      text: 'Castle, jewels, dragon, snake, laurel wreath, a handsome head, and somebody glowing under a sheet: seven cups in a cloud, all very persuasive from down here. You can’t have the lot. Before you reach for one, ask how it would look on your kitchen table in daylight.',
    },
    reversed: {
      keywords: ['clarity', 'focus', 'decision', 'reality check'],
      text: 'The cloud is thinning, and most of the cups turn out to be empty, which comes as a relief. You know which one you want. You’ve known for some time and enjoyed not saying, but the first dull practical step is ready whenever you are.',
    },
  },
  // Eight
  {
    whisper: 'The moon looks down. The path goes up.',
    upright: {
      keywords: ['walking away', 'seeking more', 'disillusionment', 'moving on'],
      text: 'Eight cups, neatly stacked, nothing wrong with them, and still someone in red is heading off into the hills by moonlight. You’ve given this a fair go, and there’s a gap in it that staying won’t fill. You can leave kindly, and you don’t need anyone to agree that it was bad.',
    },
    reversed: {
      keywords: ['one foot out', 'fear of leaving', 'drifting', 'recommitting'],
      text: 'You’ve had your coat on for a month. Every evening you get as far as the door, remember the good bits, and sit down again. Perhaps they’re good enough to stay for, in which case take the coat off, unpack, and mean it.',
    },
  },
  // Nine
  {
    whisper: 'Nine gold cups, and a very satisfied hat.',
    upright: {
      keywords: ['contentment', 'satisfaction', 'wishes', 'pleasure'],
      text: 'Arms folded, feet planted, nine gold cups lined up behind him like trophies: here’s a man who has eaten well. Readers have long called this the wish card, so be specific about yours. Meanwhile, enjoy what you’ve got without apologising for it.',
    },
    reversed: {
      keywords: ['hollow success', 'smugness', 'overindulgence', 'borrowed wishes'],
      text: 'You got the thing, and by Thursday it was furniture. Some of those cups are there because you thought you ought to want them, and that sort never fills. Look behind the blue curtain, where the real wish is probably quieter and costs a good deal less.',
    },
  },
  // Ten
  {
    whisper: 'The children dance. The rainbow stays and stays.',
    upright: {
      keywords: ['harmony', 'family', 'lasting joy', 'belonging'],
      text: 'A rainbow full of cups, a couple with their arms flung up to it, and two children who are far too busy dancing to look. The people who feel like home are the heart of this card, however you came by them. Notice it while it’s happening.',
    },
    reversed: {
      keywords: ['keeping up appearances', 'family tension', 'disconnection', 'impossible ideals'],
      text: 'Somebody is working very hard to keep that rainbow up for the neighbours. An idea of how your home or family ought to look has been getting in the way of the one you’ve got. It’s allowed to be untidy and still be warm.',
    },
  },
  // Page
  {
    whisper: 'The fish in the cup has something to say.',
    upright: {
      keywords: ['creative surprise', 'sensitivity', 'playfulness', 'intuition'],
      text: 'A fish has popped out of the cup to say something, and the Page, to their great credit, is listening. Odd little ideas and tender feelings are going to surface, probably at inconvenient moments. Write them down before the sensible part of you gets home.',
    },
    reversed: {
      keywords: ['moodiness', 'insecurity', 'creative block', 'guardedness'],
      text: 'The fish has ducked back under. Somebody rolled their eyes at you, perhaps years ago, and now you deliver your feelings as jokes or sulks so that nobody can hand them back. Try one plain sentence about how you are, with no costume on.',
    },
  },
  // Knight
  {
    whisper: 'The horse walks softly. The cup is brimming.',
    upright: {
      keywords: ['romance', 'invitation', 'idealism', 'charm'],
      text: 'Some knights charge; this one walks his horse, with the cup held out in front so it won’t spill. An offer is on its way, or you’re the one bringing it, and either way it’s sincere. Make the beautiful gesture, even if you feel slightly foolish crossing the stream.',
    },
    reversed: {
      keywords: ['empty promises', 'moodiness', 'unrealistic hopes', 'disappointment'],
      text: 'Lovely speeches, and the horse still hasn’t crossed the river. Someone here is more in love with the feeling than with the follow-through, and you might check that it isn’t you. Enjoy the poetry, and judge by what has happened by Friday.',
    },
  },
  // Queen
  {
    whisper: 'Water laps the pebbles. The lidded cup hums.',
    upright: {
      keywords: ['compassion', 'intuition', 'emotional depth', 'care'],
      text: 'Hers is the only cup in the suit with a lid, and she’s gazing at it as though she can hear what’s inside. You tend to know what people feel before they’ve said it. That’s a gift, and you may keep some of what you hear to yourself.',
    },
    reversed: {
      keywords: ['emotional overwhelm', 'martyrdom', 'porous boundaries', 'self-care'],
      text: 'The tide has come up over the hem of your dress. Other people’s feelings have been pouring in all week, and somewhere in all that water you’ve mislaid your own. Walk back up the beach, dry off, and put to yourself the question you’d ask a friend.',
    },
  },
  // King
  {
    whisper: 'The whole sea moves, and the stone holds.',
    upright: {
      keywords: ['emotional balance', 'diplomacy', 'calm', 'generosity'],
      text: 'His throne stands on a slab of stone in the middle of a rolling sea, with a ship on one side, a leaping fish on the other, and dry shoes. You can feel all of this and still steer. People will be calmer for seeing you calm, so long as you don’t deny the waves.',
    },
    reversed: {
      keywords: ['repressed emotion', 'volatility', 'coldness', 'manipulation'],
      text: 'Dry shoes, clenched jaw. You’ve managed your feelings so well that nobody near you has a clue, and out they come anyway, as sarcasm or a slammed cupboard. Tell one person what the weather is really like in there.',
    },
  },
];

const SWORDS: Entry[] = [
  // Ace
  {
    whisper: 'Cold air, one bright edge, six falling sparks.',
    upright: {
      keywords: ['clarity', 'truth', 'breakthrough', 'new idea'],
      text: 'A fist comes out of the cloud gripping one sword, straight up, with a gold crown hung on the point. The fog lifts, and you can see exactly what the matter is. Say it in one clean sentence, and mind how you swing, because true things have an edge.',
    },
    reversed: {
      keywords: ['confusion', 'clouded judgement', 'misused words', 'overthinking'],
      text: 'Point down, crown on the floor. The argument in your head now has so many clauses that you’ve lost the verb. Sleep on it, cross out whatever you can’t honestly support, and see if what’s left still needs saying.',
    },
  },
  // Two
  {
    whisper: 'Blindfolded, you can hear the tide quite clearly.',
    upright: {
      keywords: ['indecision', 'stalemate', 'avoidance', 'difficult choice'],
      text: 'Blindfolded, with a heavy sword on each shoulder and her back to the sea, she’s working very hard at not knowing something. It’s tiring to hold two options so exactly level. You’d learn a lot by taking the cloth off, even before you lower either arm.',
    },
    reversed: {
      keywords: ['decision made', 'information overload', 'tension released', 'exposed truth'],
      text: 'Your arms gave out before your mind did, which is how plenty of decisions get made. Now the blindfold is off and there’s suddenly a great deal to look at, most of it beside the point. Pick the option you can live with; the audience has been polled enough.',
    },
  },
  // Three
  {
    whisper: 'Rain, grey rain, and the heart still red.',
    upright: {
      keywords: ['heartbreak', 'grief', 'painful truth', 'separation'],
      text: 'There’s nobody on this card, only a red heart with three swords through it and the rain coming down. If yours feels like that just now, there’s nothing wrong with you. Cry, tell a friend, eat something warm; nobody gives out prizes for tidying grief away quickly.',
    },
    reversed: {
      keywords: ['healing', 'release', 'forgiveness', 'lingering ache'],
      text: 'The swords are coming out one at a time, and it aches in a new way because the place is waking up. You don’t have to forgive on anyone’s timetable. The story will get a little shorter each time you tell it, and one day you’ll leave a part out.',
    },
  },
  // Four
  {
    whisper: 'Coloured light crosses the stone, very slowly.',
    upright: {
      keywords: ['rest', 'recovery', 'retreat', 'stillness'],
      text: 'A knight lies with his hands together in the light of a coloured window, three swords hung on the wall above and a fourth put away beneath him. Nothing is required of you for a while. Cancel something, and let your thoughts go quiet before you take any of those down again.',
    },
    reversed: {
      keywords: ['restlessness', 'burnout', 'overdue rest', 'stirring again'],
      text: 'You’re lying down with your shoes on and a phone in your hand, and your body isn’t fooled. Rest put off for too long has a way of choosing its own moment, seldom a good one. Shut the door properly for an afternoon; you’ll know when it’s time to sit up.',
    },
  },
  // Five
  {
    whisper: 'Torn clouds, cold water, two backs turned.',
    upright: {
      keywords: ['conflict', 'hollow victory', 'pride', 'tension'],
      text: 'He has the swords and a smirk, and the other two are walking away from him under a torn-up sky. You could win this one. Before you have the last word, picture yourself on that beach afterwards, with your arms full and nobody to tell.',
    },
    reversed: {
      keywords: ['reconciliation', 'regret', 'letting it go', 'old resentment'],
      text: 'The fight finished some time ago, and you’re still on the shore guarding a pile of swords that nobody wants back. One of you will have to say sorry first, or at least hello. They may be nearer than you think, and just as tired of it.',
    },
  },
  // Six
  {
    whisper: 'The pole dips. The far shore is quiet.',
    upright: {
      keywords: ['transition', 'moving on', 'passage', 'calmer water'],
      text: 'Study the water: it’s choppy on the near side of the boat and smooth on the far one. A ferryman is taking two huddled passengers across, with six swords standing in the boat because those had to come too. You’re leaving a hard stretch, and you don’t have to row it alone.',
    },
    reversed: {
      keywords: ['stuck in transition', 'unfinished business', 'excess baggage', 'reluctance'],
      text: 'The boat is loaded, and you’re still holding the rope. You’ve packed every grievance you own, so it sits worryingly low, and you keep turning round to look at the bank. Some of that can stay behind, and you won’t feel ready until you’ve actually pushed off.',
    },
  },
  // Seven
  {
    whisper: 'Tents behind you, sharp edges in your hands.',
    upright: {
      keywords: ['strategy', 'stealth', 'deception', 'cutting corners'],
      text: 'Off he tiptoes from the tents with five swords, gripping them by the sharp end and looking back at the two he couldn’t manage. Somebody is being clever here, and it may well be you. A quiet approach can be wise, as long as you’d be able to explain it afterwards.',
    },
    reversed: {
      keywords: ['coming clean', 'conscience', 'exposure', 'dropped pretence'],
      text: 'The secret is getting heavy, and it has edges. You could go on tiptoeing about with it, or you could walk back into camp and say what you did, which takes ten bad minutes. Most people find the minutes easier than the tiptoeing.',
    },
  },
  // Eight
  {
    whisper: 'The ropes are loose. The mud is cool.',
    upright: {
      keywords: ['feeling trapped', 'self-doubt', 'restriction', 'helplessness'],
      text: 'She’s blindfolded, bound and fenced in by swords, and yet nobody is on guard, the wrappings are loose and her feet are free. Fear has drawn you a cage with more bars than it really has. Slide one foot forward and feel for the gap.',
    },
    reversed: {
      keywords: ['release', 'finding a way out', 'new perspective', 'self-acceptance'],
      text: 'You’ve got one hand out, and you’re a little embarrassed at how easily the knot gave. Be nice about that; it felt real enough in there. The front was open the whole time, so walk out that way, and leave the ropes where they fall.',
    },
  },
  // Nine
  {
    whisper: 'Black wall, nine blades, roses on the quilt.',
    upright: {
      keywords: ['anxiety', 'sleeplessness', 'worry', 'guilt'],
      text: 'Sitting up in the dark with your face in your hands is a very old human posture, and you’re in good company. Everything is the same enormous size at this hour. Put a lamp on, talk to somebody in the morning, and notice the quilt: someone stitched roses all over it.',
    },
    reversed: {
      keywords: ['relief', 'reaching out', 'easing fear', 'buried worry'],
      text: 'The worst of the night is behind you, although you’re still keeping your voice down about it. Some of what you dreaded has shrunk already, and the rest wants saying aloud to someone with a kettle. Count again in daylight and you’ll get far fewer than nine.',
    },
  },
  // Ten
  {
    whisper: 'The water is still. Yellow light is coming.',
    upright: {
      keywords: ['painful ending', 'rock bottom', 'finality', 'dawn'],
      text: 'Ten swords is more than anyone needs, so take the hint: it’s over, thoroughly and a little theatrically over. Under that black sky a band of yellow runs along the water, because dawn has already started. You can stop defending a finished thing and let the next day begin.',
    },
    reversed: {
      keywords: ['recovery', 'survival', 'slow healing', 'getting up'],
      text: 'This way up, the swords begin to slide out by their own weight. You’re getting to your feet, stiffly, with a few dramatic stories and a slightly different shape. Tell them when it helps, and leave them on the beach when it doesn’t.',
    },
  },
  // Page
  {
    whisper: 'Wind on the hill, and birds wheeling high.',
    upright: {
      keywords: ['curiosity', 'alertness', 'new ideas', 'directness'],
      text: 'Wind in the hair, sword in both hands, the Page is looking over one shoulder for whatever just made that noise. You’re quick at the moment, and curious, and the questions you’re asking are good ones. Check your sources, and let people get to the end of their sentences.',
    },
    reversed: {
      keywords: ['gossip', 'defensiveness', 'scattered thoughts', 'all talk'],
      text: 'That sword has been waving about for some time without touching anything. Lately you comb messages for insults and fire off clever replies to people who weren’t arguing. Put all that sharpness onto one real question and it’ll stop cutting your friends.',
    },
  },
  // Knight
  {
    whisper: 'The gale screams, and he rides into it.',
    upright: {
      keywords: ['ambition', 'speed', 'directness', 'determination'],
      text: 'The horse is flat out, the trees are bent over, and he’s leaning into the gale with his sword up as if the weather had insulted him. You have the nerve and the argument, so go straight at it. Be sure of your target first, because you won’t hear anyone shouting.',
    },
    reversed: {
      keywords: ['recklessness', 'aggression', 'wrong target', 'burnout'],
      text: 'You arrived at full gallop, and now you’re not certain it was the right castle. There’s a sharp message in your drafts that should stay there until tomorrow. Let the horse breathe, and try to remember what you originally rode out for.',
    },
  },
  // Queen
  {
    whisper: 'One bird, high clouds, and her open hand.',
    upright: {
      keywords: ['honesty', 'independence', 'clear judgement', 'wit'],
      text: 'She sits in profile with her sword upright and one hand lifted, as if to say come closer and get to the point. Sorrow has made her exact without making her unkind. Use short words today; your no can go out without a paragraph attached.',
    },
    reversed: {
      keywords: ['coldness', 'bitterness', 'harsh words', 'isolation'],
      text: 'You’ve been right a great deal lately, and it’s become rather quiet around you. An old hurt is doing your editing, cutting anything that might be mistaken for needing someone. Lower the sword an inch, and let somebody finish a clumsy sentence uncorrected.',
    },
  },
  // King
  {
    whisper: 'Nothing stirs but the trees far below.',
    upright: {
      keywords: ['intellect', 'authority', 'fairness', 'discipline'],
      text: 'He looks at you square on, sword in hand, though there are butterflies carved in the stone behind his head, so he may be softer than he seems. Get this out of your head and onto paper, where you can see which parts are facts. Then hear both sides, make the call, and give your reasons.',
    },
    reversed: {
      keywords: ['cold logic', 'misused power', 'stubbornness', 'manipulation'],
      text: 'Logic can be a very tidy way of not listening. Somebody, possibly in your chair, is using long words to make a selfish decision sound inevitable. Ask how it will feel to the person at the other end; that counts as evidence too.',
    },
  },
];

const PENTACLES: Entry[] = [
  // Ace
  {
    whisper: 'Past the lilies, an arch opens on mountains.',
    upright: {
      keywords: ['opportunity', 'new venture', 'stability', 'seed'],
      text: 'An open hand holds one large gold coin over a garden, where a path runs past white lilies and out through an arch of roses towards the mountains. What’s on offer to you is solid, a beginning with some weight to it. Accept it, then do the unglamorous part and plant it.',
    },
    reversed: {
      keywords: ['missed chance', 'clutching', 'shaky start', 'scarcity thinking'],
      text: 'The coin has slipped, and you’re hunting for it in the long grass. You were so afraid of losing the chance that you squeezed, and it shot out of your hand like soap. Get the ground ready this time, and hold the next one a little more loosely.',
    },
  },
  // Two
  {
    whisper: 'The ships ride up. The coins go round.',
    upright: {
      keywords: ['juggling', 'adaptability', 'balance', 'priorities'],
      text: 'He’s dancing with a coin in each hand and a green loop running round them both, while behind him two ships go up and down like a fairground ride. You’re managing more than you give yourself credit for. Keep your knees soft, and don’t let anyone throw you a third.',
    },
    reversed: {
      keywords: ['overcommitted', 'disorganised', 'dropped ball', 'imbalance'],
      text: 'One of them is about to hit the floor, and you’re bending to catch it, which is how you’ll lose the other. You’ve said yes to things that overlap. Write them all on a single sheet of paper, then cross out whatever you only agreed to because you were flattered.',
    },
  },
  // Three
  {
    whisper: 'A chisel taps, and the whole vault answers.',
    upright: {
      keywords: ['teamwork', 'craft', 'learning', 'collaboration'],
      text: 'Up on his bench in a stone church, the mason has stopped work to talk with two people who’ve brought the plans. None of them could build this alone, and all three know it. Show your drawing early, above all to the person who knows about stone.',
    },
    reversed: {
      keywords: ['poor teamwork', 'going it alone', 'crossed purposes', 'quiet resentment'],
      text: 'Nobody has looked at the plans for a while, and three people are now building three different arches. At night you quietly redo the others’ work and feel noble about it. Somebody has to call the awkward meeting, and it may as well be the person who’s noticed.',
    },
  },
  // Four
  {
    whisper: 'The city hums behind him. He holds tight.',
    upright: {
      keywords: ['security', 'saving', 'control', 'holding on'],
      text: 'A coin on his crown, a coin in his arms, a coin under each foot: he’s certainly safe, and he also can’t get up. Looking after what you have is sensible, and so is your caution. Just keep one hand free, in case somebody wants to shake it.',
    },
    reversed: {
      keywords: ['loosening grip', 'generosity', 'spending', 'fear of loss'],
      text: 'Your arms are getting tired, and you’ve started to loosen them. What you’ve been guarding was probably meant to be used. Spend a little of it on something that can’t be stored, such as a dinner, a visit, or a whole afternoon of your time.',
    },
  },
  // Five
  {
    whisper: 'Snow falls thick past one bright window.',
    upright: {
      keywords: ['hardship', 'exclusion', 'worry', 'isolation'],
      text: 'Two people struggle past through the snow, one on crutches and one barefoot, right underneath a lit window. You’re in a cold stretch, and it may feel as if everybody else is indoors. Look up: help is nearer than it seems, and knocking is a perfectly respectable thing to do.',
    },
    reversed: {
      keywords: ['recovery', 'accepting help', 'returning warmth', 'thaw'],
      text: 'The snow is letting up. A side door has opened, or you’ve finally told a friend how things stand, and feeling is coming back into your fingers, which stings before it’s pleasant. Go in and sit by the fire; there’s room for whoever was walking next to you.',
    },
  },
  // Six
  {
    whisper: 'Coins fall, one by one, into open hands.',
    upright: {
      keywords: ['generosity', 'fairness', 'giving and receiving', 'support'],
      text: 'With one hand a merchant lets coins fall into a stranger’s palms, and in the other he holds up a pair of scales. There’s enough here to share, and you could be on either side of it this week. Giving without a speech is hard, and so is receiving without an apology.',
    },
    reversed: {
      keywords: ['strings attached', 'obligation', 'one-sided giving', 'power imbalance'],
      text: 'Notice who’s standing and who’s on their knees. A favour has come with a hook in it, and you’ve been paying it off in small obliging ways ever since. Help ought to leave everybody upright, so say what you can return, by when, and consider the matter closed.',
    },
  },
  // Seven
  {
    whisper: 'The vine grows while he leans and looks.',
    upright: {
      keywords: ['patience', 'assessment', 'long effort', 'waiting'],
      text: 'The gardener has stopped to lean on his hoe and gaze at the vine, which is doing well and refuses to be hurried. You’ve put the work in, and you’re entitled to stand there a minute. Some of this is fruit and some is merely leaves, so prune accordingly.',
    },
    reversed: {
      keywords: ['impatience', 'wasted effort', 'rethinking', 'sunk costs'],
      text: 'You keep digging it up to see whether it’s growing. There’s also that other patch, the one that has never once fruited, which you go on tending out of loyalty to all the watering. Set it a fair deadline, then put your back into better soil.',
    },
  },
  // Eight
  {
    whisper: 'Tap, tap, tap. The star comes up gold.',
    upright: {
      keywords: ['craftsmanship', 'practice', 'diligence', 'mastery'],
      text: 'Finished coins hang up the post in a column, and the apprentice is bent over the next with his hammer and chisel, the town small behind him and of no interest whatever. This is how skill gets built, dull hours included. Yours only has to be slightly better today than it was yesterday.',
    },
    reversed: {
      keywords: ['perfectionism', 'tedium', 'fear of judgement', 'misdirected effort'],
      text: 'Same coin, same star, same ache in the shoulder. You’ve polished this one long past finished, because while it’s on the bench nobody can judge it. Hang it up with the others, walk into town, and find out what people use them for.',
    },
  },
  // Nine
  {
    whisper: 'Evening in the vines. The hooded falcon shifts.',
    upright: {
      keywords: ['independence', 'comfort', 'self-reliance', 'refinement'],
      text: 'She’s alone in her vineyard in a very good dress, with a hooded falcon on her glove and a snail crossing the path at its own pace. You made this yourself, and about that fast. Walk round it this evening and enjoy the company, which is yours.',
    },
    reversed: {
      keywords: ['overwork', 'loneliness', 'keeping up the garden', 'hidden strain'],
      text: 'From outside the wall the garden looks wonderful. Inside, you’re worn out from pruning it for visitors who never stay long enough to sit down. Let a corner of it go wild, then ask one person in without tidying first.',
    },
  },
  // Ten
  {
    whisper: 'White dogs at the gate, and nobody hurrying.',
    upright: {
      keywords: ['legacy', 'family', 'foundations', 'lasting security'],
      text: 'An old man in a robe of grapes and moons sits by the gate with two white dogs, while behind him a couple talk and a child peeps out. It’s several generations in one archway, and you’re somewhere in the picture. What you build, mend or cook now will still be feeding people later.',
    },
    reversed: {
      keywords: ['family friction', 'inherited rules', 'breaking tradition', 'short-term thinking'],
      text: 'Every old house has a room that nobody mentions. The family rule you’re carrying was laid down before you were born, by somebody who had their reasons and is no longer using them. Keep the dogs and the recipes; the rest is yours to alter.',
    },
  },
  // Page
  {
    whisper: 'Gold between your fingertips. The meadow goes quiet.',
    upright: {
      keywords: ['study', 'ambition', 'new skill', 'opportunity'],
      text: 'Standing in a flowering meadow, the Page balances a coin on the fingertips and has quite forgotten the view. Give something that sort of attention. You’re at the start of a long, useful thing, and beginners are allowed to ask everybody everything.',
    },
    reversed: {
      keywords: ['procrastination', 'daydreaming', 'lack of focus', 'endless research'],
      text: 'You’ve gazed at the coin for so long that the field behind you hasn’t been dug. Research is comfortable, and it’s also where a lot of plans go to sleep. Go and get mud on your boots today, then study whatever goes wrong.',
    },
  },
  // Knight
  {
    whisper: 'The great black horse breathes, and waits.',
    upright: {
      keywords: ['reliability', 'patience', 'hard work', 'routine'],
      text: 'The other knights are all on their way somewhere; this one has stopped his heavy black horse at the edge of a ploughed field and is thinking about it. Slow is the right speed for what you’re doing. One furrow a day will get you past people who left at a gallop.',
    },
    reversed: {
      keywords: ['stagnation', 'boredom', 'stubbornness', 'stuck in a rut'],
      text: 'That horse has been standing there so long that something may be nesting in the oak leaves on its head. Your routine used to keep you steady, and now it mostly keeps you. Alter one small fixed thing, your route, your hours, your usual answer, and see if the legs still work.',
    },
  },
  // Queen
  {
    whisper: 'At the edge of the roses, a rabbit stops.',
    upright: {
      keywords: ['nurture', 'practicality', 'comfort', 'generosity'],
      text: 'There are roses over her head and a rabbit in the grass, and she’s holding the coin in her lap as you’d hold somebody’s baby. The ordinary things are what everyone is standing on: the meal, the clean sheets, the lamp left on. You’re good at them, and it counts.',
    },
    reversed: {
      keywords: ['self-neglect', 'overfunctioning', 'smothering', 'work-life imbalance'],
      text: 'Everybody has been fed except the cook. You’ve made yourself so useful that people have stopped asking how you are, and you’ve rather encouraged it. Shut the kitchen for an evening, do something wholly impractical, and see who offers to wash up.',
    },
  },
  // King
  {
    whisper: 'Vines climb the throne. The grapes are ripe.',
    upright: {
      keywords: ['prosperity', 'reliability', 'generosity', 'stewardship'],
      text: 'You can hardly tell where his robe ends and the vineyard begins, though an armoured foot is poking out from under all those grapes. Years of patient good sense grew this. People lean on you because you’ll still be there on Monday; now and then, sit down in the garden you keep working for.',
    },
    reversed: {
      keywords: ['possessiveness', 'status', 'workaholism', 'stubbornness'],
      text: 'The vines have grown over the chair, and over you too. What you own has started to need guarding, and you’ve begun weighing people up by what they own as well. Give away something you’d miss, then take a walk without once looking back at the castle.',
    },
  },
];

// ---------------------------------------------------------------- assembly

const RANKS = [
  'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Page', 'Knight', 'Queen', 'King',
];
/** Only 2–10 carry a numeral on the printed card; aces and courts are titled instead. */
const MINOR_NUMERALS = ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', '', '', '', ''];

const pad = (n: number) => String(n).padStart(2, '0');

const buildSuit = (suit: Suit, entries: Entry[]): CardInfo[] =>
  entries.map((entry, i) => ({
    id: `${suit}-${pad(i + 1)}`,
    name: `${RANKS[i]} of ${suit[0].toUpperCase()}${suit.slice(1)}`,
    numeral: MINOR_NUMERALS[i],
    arcana: 'minor',
    suit,
    number: i + 1,
    ...entry,
  }));

/** All 78 cards: majors 0–21, then wands, cups, swords and pentacles, ace to king. */
export const DECK: CardInfo[] = [
  ...MAJORS.map((entry, i): CardInfo => ({ id: `major-${pad(i)}`, arcana: 'major', number: i, ...entry })),
  ...buildSuit('wands', WANDS),
  ...buildSuit('cups', CUPS),
  ...buildSuit('swords', SWORDS),
  ...buildSuit('pentacles', PENTACLES),
];

export const CARD_BY_ID: Map<CardId, CardInfo> = new Map(DECK.map((card) => [card.id, card]));

// ---------------------------------------------------------------- drawing

const REVERSED_CHANCE = 0.4;

/** Uniform in [0, 1) with 53 random bits, so scaling it to 78 cards has no measurable bias. */
const cryptoRandom = (): number => {
  const [hi, lo] = crypto.getRandomValues(new Uint32Array(2));
  return ((hi >>> 5) * 2 ** 26 + (lo >>> 6)) / 2 ** 53;
};

/**
 * Draw `size` distinct cards, in the order they will come out of the pack.
 * Pass an `rng` returning [0, 1) to make a pull repeatable.
 */
export function drawPull(size: PackSize, deck: DeckChoice, rng: () => number = cryptoRandom): Pull[] {
  const cards = deck === 'major' ? DECK.filter((card) => card.arcana === 'major') : [...DECK];
  // Fisher–Yates, stopping once the cards we need are in place.
  for (let i = 0; i < size; i++) {
    const j = i + Math.floor(rng() * (cards.length - i));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards.slice(0, size).map((card) => ({ card, reversed: rng() < REVERSED_CHANCE }));
}
