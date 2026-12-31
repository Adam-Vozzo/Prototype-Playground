/** Numbers on a pager, read the way people read them in 1996: by saying the digits out loud. */
export interface Page { code: string; says: string; means: string; /** A thought about it, in your own voice. */ note?: string }

const say = (code: string, says: string, means: string, note?: string): Page => ({ code, says, means, ...(note && { note }) });

/** Until you've seen one sunrise: whoever had this pager before you is still being written to. Keyed by leg number, 1–12. */
export const STRANGER: Record<number, Page> = {
  1: say('0840', 'ohayō', 'Good morning', 'It’s nine at night.'),
  3: say('10105', 'ima doko', 'Where are you now?', 'Wrong number. Probably.'),
  5: say('3341', 'samishii', 'Lonely', 'Not for you. You read it twice anyway.'),
  7: say('0906', 'okureru', 'Running late', 'So is somebody else, then.'),
  9: say('4510', 'shigoto', 'Off to work', 'Three in the morning. Who starts at three? A baker.'),
  11: say('10105', 'ima doko', 'Where are you now?', 'On the way to somebody, you think.'),
  12: say('0840', 'ohayō', 'Good morning', 'Nearly. Hold on.'),
};
/** The same number, on other nights before you know who she is. */
export const STILL: Page[] = [STRANGER[1]!, say('0840', 'ohayō', 'Good morning', 'Nine at night again. Same person, same time.'), say('724106', 'nani shiteru', 'What are you up to?', 'You look round, in case it’s meant for you.')];
/** After that she knows who has it, and so does everyone else. */
export const FRIENDS: Record<number, Page[]> = {
  1: [say('4649', 'yoroshiku', 'Be good to me tonight', 'Asa. She says it to the ovens too.'), say('0840', 'ohayō', 'Good morning', 'Asa’s just up. You’re just off.')],
  3: [say('724106', 'nani shiteru', 'What are you up to?', 'She knows exactly what you’re up to.'), say('5963', 'gokurō-san', 'Good work', 'That’s Ogawa. It arrived on the minute.')],
  5: [say('889', 'hayaku', 'Hurry up', 'Ran. Has to be Ran.'), say('49', 'shikyū', 'Urgent!', 'Nami. It’s about a mackerel.')],
  7: [say('0906', 'okureru', 'Running late', 'Shirakawa. He’s stopped for petrol. He’s bringing milk.')],
  9: [say('4510', 'shigoto', 'Off to work', 'The first trays go in at three.')],
  11: [say('999', 'san-kyū', 'Thank you', 'Nobody signs these. You know anyway.')],
  12: [say('0840', 'ohayō', 'Good morning', 'Bread’s nearly out.')],
};
export const GOODNIGHT = say('0833', 'oyasumi', 'Good night', 'Same time every night, whether anyone answers or not.');
export const THANKS = say('999', 'san-kyū', 'Thank you');
export const HOME = say('0840', 'ohayō', 'Good morning');

/** The ending: a few lines, one at a time, while the sun comes up. */
export const SUNRISE_FIRST = [
  'He pulls up next to you at the last light and winds his window down.',
  '“Is it still buzzing?”',
  'You hand it over. He reads it for a long time. Then he hands it back, and points at the phone box.',
  '“Her name’s Asa. Morning. I named her for the hour I’d be home.”',
  'It takes him three goes to dial.',
];
export const SUNRISE_AGAIN = [
  'The shutters are half up at the bakery and the light’s on inside.',
  'His white car is already outside, parked badly, ticking as it cools.',
  'Somebody has put a tray out on the wall. Nobody’s guarding it.',
  'You sit on the bonnet and eat a melon bread that’s too hot to hold.',
  'You could sleep. You could go round again.',
];

/** People resting where you're resting. `who` is a rival, or someone who's just there. */
export interface Chat { who: string; lines: string[]; act: number; first?: boolean }
export const CHATS: Chat[] = [
  { who: 'Man asleep on a bench', act: 1, lines: ['“If you see a white car,” he says, not opening his eyes, “let it go by.”', '“Why?”', '“Manners.”'] },
  { who: 'Ogawa', act: 1, first: true, lines: ['“That pager had tape on it just like that when Shirakawa had it.”', 'He looks at it a while longer than he needs to.', '“Well. Timetable to keep.”'] },
  { who: 'Woman at the noodle counter', act: 1, lines: ['“Curry udon. You’ve got the face for it.”', 'You eat it standing up. The road’s still going by inside your ears.'] },
  { who: 'Aoi', act: 2, lines: ['She’s asleep with her seat back and her shoes on the dash.', 'There’s a note under the wiper: WAKE ME AT ELEVEN MINUTES PAST.', 'You do.'] },
  { who: 'A truck driver', act: 2, first: true, lines: ['“There’s a girl at the harbour bakery who asks everyone. White car, have you seen it.”', '“Have you?”', '“Everyone has. Nobody’s caught it to say so.”'] },
  { who: 'A cat', act: 2, lines: ['It’s sitting on your bonnet because the bonnet is warm.', 'It has no plans to move. You wait. It’s fine. There’s time.'] },
  { who: 'Mr Hoshino', act: 3, lines: ['He’s got the telescope out on the grass. “Saturn. Quickly, before the sun ruins it.”', 'It looks exactly like a drawing of Saturn.', '“I know,” he says. “I know!”'] },
  { who: 'Yagi', act: 3, first: true, lines: ['“She was seven when he started driving at night. She’s got her own shop now.”', 'He folds his coffee can flat.', '“People think the road’s for getting away.”'] },
  { who: 'Nobody', act: 3, lines: ['The vending machine hums. Somebody has left a coin in the tray.', 'You leave it there, for the next one.'] },
];
