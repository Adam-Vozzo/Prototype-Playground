import type { PlaceId, Rgb } from '../core/types';
import type { Tag } from './parts';

/** Someone you can meet out there. Everything they say is here; how they drive is in `drive`. */
export interface Rival {
  id: string;
  name: string; jp: string;
  /** What they do when they aren't doing this. */
  job: string;
  crew: CrewId;
  car: string; paint: Rgb;
  boss?: 1 | 2 | 3;
  /** Acts they turn up in, first to last. */
  acts: [number, number];
  places: PlaceId[];
  /** Only out when it's raining, or only when it's clear. */
  sky?: 'rain' | 'clear';
  /** What they carry, and what they'd like of yours. */
  tags: Tag[];
  /** 0–1 each, turned into a RivalSkill by the run: quick on the straight, brave in corners, blocks and barges, stomach for it. */
  drive: { pace: number; corner: number; rough: number; nerve: number };
  /** What gives them away on the road, in a few words. Shown on the card before a duel. */
  habit: string;
  say: { meet: string[]; start: string[]; ahead: string[]; behind: string[]; beaten: string[]; won: string[] };
  /** Written in the sketchbook once you've beaten them. */
  page: string;
}

export type CrewId = 'shift' | 'service' | 'mirror' | 'watch' | 'none';
export const CREWS: Record<CrewId, { name: string; jp: string; line: string }> = {
  shift: { name: 'Night Shift', jp: '夜勤組', line: 'People who have to be up anyway.' },
  service: { name: 'Out of Service', jp: '回送', line: 'Taxi, bus and tow drivers. The meter is off.' },
  mirror: { name: 'Mirror', jp: '鏡', line: 'Two of them. As far as anyone can tell.' },
  watch: { name: 'Kirimi Watch', jp: '霧見番', line: 'They sweep the leaves off the corners. You’re welcome.' },
  none: { name: 'Nobody’s', jp: '一匹', line: 'Drives alone.' },
};

export const RIVALS: Rival[] = [
  {
    id: 'aoi', name: 'Aoi Tachibana', jp: '橘 葵', job: 'Night nurse', crew: 'shift', car: 'hako', paint: [0.86, 0.9, 0.86], acts: [1, 2], places: ['inner', 'bayshore'],
    tags: ['nerve', 'body'], drive: { pace: 0.15, corner: 0.55, rough: 0.1, nerve: 0.35 }, habit: 'Slow on the straights. Doesn’t brake for much.',
    say: {
      meet: ['My break’s eleven minutes. Keep up.', 'You look tired. Professional opinion.'],
      start: ['Clear.', 'This won’t hurt much.'],
      ahead: ['You can breathe out now.', 'Tell me where it hurts.'],
      behind: ['Oh, you’ve done this before.', 'That’s my lane, that is.'],
      beaten: ['Take it. I’ve got a drip to change.', 'Fine. Drink some water.'],
      won: ['Get some sleep. That’s an order.', 'I’ll be gentle with it.'],
    },
    page: 'Drives a delivery van with the seats out and a turbo in. Parks it across two ambulance bays. Nobody has ever said a word to her about it.',
  },
  {
    id: 'ogawa', name: 'Shigeo Ogawa', jp: '小川 茂雄', job: 'Drove the last bus, retired', crew: 'service', car: 'raijin', paint: [0.74, 0.68, 0.5], acts: [1, 2], places: ['bayshore', 'coast'],
    tags: ['draft', 'body'], drive: { pace: 0.4, corner: 0.2, rough: 0.25, nerve: 0.6 }, habit: 'Never leaves his lane. Never lifts, either.',
    say: {
      meet: ['Thirty-one years on the 42. Never once early.', 'Exact change, please.'],
      start: ['Doors closing.', 'Hold on to the rail.'],
      ahead: ['Please move down inside the car.', 'You’ve missed it. There’s always a missed one.'],
      behind: ['Well. That isn’t on the timetable.', 'Overtaking a bus! Go on, then.'],
      beaten: ['This is my stop. Mind the gap.', 'My wife will be delighted. It rattled.'],
      won: ['Next service, ten minutes.', 'Thank you for travelling.'],
    },
    page: 'Can’t sleep past the hour the last bus ran, so he drives the route. Still slows down at the stops in case somebody’s waiting.',
  },
  {
    id: 'rin', name: 'Rin Kujo', jp: '九条 凛', job: 'Twin, the older by four minutes', crew: 'mirror', car: 'kitsune', paint: [0.74, 0.16, 0.16], acts: [1, 3], places: ['coast', 'inner', 'bayshore'],
    tags: ['draft', 'nerve'], drive: { pace: 0.5, corner: 0.5, rough: 0.05, nerve: 0.55 }, habit: 'Sits in your slipstream until you make a mistake.',
    say: {
      meet: ['Ran said you’d be on this road.', 'I’ll just follow you for a bit. Is that all right?'],
      start: ['After you.', 'No, really. After you.'],
      ahead: ['You left the door open.', 'I’d been waiting since the tunnel.'],
      behind: ['Good. I drive better from here.', 'I can see your mirrors shaking.'],
      beaten: ['Don’t tell Ran. She’ll know.', 'Four minutes older and still learning.'],
      won: ['You did all the work.', 'Ran’s laughing. I can feel it.'],
    },
    page: 'The patient one. She says they don’t share a mind. They share a petrol card, which is worse.',
  },
  {
    id: 'ran', name: 'Ran Kujo', jp: '九条 蘭', job: 'Twin, the louder', crew: 'mirror', car: 'kitsune', paint: [0.93, 0.91, 0.86], acts: [1, 3], places: ['coast', 'inner', 'touge'],
    tags: ['boost', 'heat'], drive: { pace: 0.65, corner: 0.45, rough: 0.65, nerve: 0.3 }, habit: 'Fast, hot and cross. Gives up if you get away early.',
    say: {
      meet: ['You’re the one Rin was on about? Really?', 'Flash me, then. Go on.'],
      start: ['Ha!', 'Try not to cry on the seats.'],
      ahead: ['Bye!', 'Was that you? I thought it was a bin.'],
      behind: ['No. No, no, no.', 'That doesn’t count!'],
      beaten: ['It was running hot! It’s always running hot!', 'Best of three. Best of nine.'],
      won: ['I’m telling everyone.', 'Rin! RIN! Did you see?'],
    },
    page: 'The other one. Overheats, and so does the car. Sent a postcard after you beat her that just says NO.',
  },
  {
    id: 'amamiya', name: 'Sei Amamiya', jp: '雨宮 聖', job: 'Sells umbrellas', crew: 'none', car: 'suisei', paint: [0.2, 0.36, 0.56], acts: [1, 3], places: ['inner', 'bayshore', 'coast', 'touge'], sky: 'rain',
    tags: ['rain', 'slide'], drive: { pace: 0.55, corner: 0.8, rough: 0.05, nerve: 0.65 }, habit: 'Only comes out in the rain. It doesn’t slow him at all.',
    say: {
      meet: ['Nice evening.', 'It’s going to get worse. Lovely.'],
      start: ['Listen to that.', 'Wipers off. Try it.'],
      ahead: ['You’re fighting it. Don’t fight it.', 'The puddles are the quick way.'],
      behind: ['Ah. You heard it too.', 'Careful, it’s easing off.'],
      beaten: ['It’s stopping anyway.', 'I’ll have this dried out by spring.'],
      won: ['Take an umbrella. They’re in the back. No, take two.', 'You’ll like it more next time.'],
    },
    page: 'Rings the weather line every evening and goes back to bed if the news is good. Has never once been seen with a wet shirt.',
  },
  {
    id: 'morita', name: 'Genzo Morita', jp: '森田 源三', job: 'Picks mushrooms', crew: 'watch', car: 'hachi', paint: [0.33, 0.42, 0.26], acts: [1, 2], places: ['touge'],
    tags: ['slide', 'body'], drive: { pace: 0.1, corner: 0.85, rough: 0.2, nerve: 0.5 }, habit: 'Slow car, no brakes to speak of. Knows every leaf.',
    say: {
      meet: ['Mind the third corner. There’s a badger.', 'You’ll want second for this. Trust me.'],
      start: ['Up we go.', 'Don’t squash my baskets.'],
      ahead: ['You brake like you’re paying for them.', 'That was the badger’s corner!'],
      behind: ['Young legs.', 'Hm. You’ve been practising on somebody’s hill.'],
      beaten: ['Take a matsutake too. They don’t keep.', 'I was only going up for the fog.'],
      won: ['The road did that, not me.', 'Come back in daylight. It’s pretty.'],
    },
    page: 'Forty years up and down Kirimi for mushrooms. He won’t tell you where they grow. He’ll tell you the braking points, no charge.',
  },
  {
    id: 'koto', name: 'Koto Hayase', jp: '早瀬 琴', job: 'Tunes pianos', crew: 'none', car: 'suisei', paint: [0.15, 0.2, 0.2], acts: [1, 3], places: ['inner', 'bayshore'],
    tags: ['tunnel', 'boost'], drive: { pace: 0.6, corner: 0.55, rough: 0.1, nerve: 0.45 }, habit: 'Saves everything for the tunnels.',
    say: {
      meet: ['Your third cylinder’s flat. B flat, funnily enough.', 'Wait for the tunnel. It’s a better room.'],
      start: ['One, two, three—', 'From the top.'],
      ahead: ['Did you hear that? The whole roof rang.', 'You came in early.'],
      behind: ['Oh, that’s a nice note you’ve got there.', 'Again. Louder.'],
      beaten: ['I’d been listening to you instead of the road.', 'Keep it above four thousand. It’s happier there.'],
      won: ['Rests matter too.', 'Send it to me. I’ll look at that cylinder.'],
    },
    page: 'Tunes concert grands by day. Drives the Inner Loop at night for the tunnels: 1.4 seconds of echo, she says, better than the hall.',
  },
  {
    id: 'baku', name: 'DJ Baku', jp: '獏', job: 'Hosts the 2 a.m. radio show', crew: 'shift', car: 'kitsune', paint: [0.42, 0.26, 0.5], acts: [2, 3], places: ['bayshore', 'inner'],
    tags: ['nerve', 'money'], drive: { pace: 0.7, corner: 0.4, rough: 0.3, nerve: 0.35 }, habit: 'Loves an audience. Goes to pieces if you thread the traffic near him.',
    say: {
      meet: ['The show’s on tape. Don’t tell the station.', 'This one goes out to whoever’s in my mirrors.'],
      start: ['Aaand we’re live.', 'No adverts. Promise.'],
      ahead: ['That was You, with Eating My Dust.', 'Stay tuned!'],
      behind: ['We seem to have lost the signal.', 'Dead air. I hate dead air.'],
      beaten: ['I’ll play you something slow at half past.', 'And that’s the news.'],
      won: ['You’ve been a lovely audience.', 'Requests? No? Thought not.'],
    },
    page: 'Records the show at noon so he can be out here at two. He’s the only person in the city who drives to his own voice.',
  },
  {
    id: 'tetsu', name: 'Tetsu Oyama', jp: '大山 鉄', job: 'Runs a tow truck', crew: 'service', car: 'raijin', paint: [0.86, 0.48, 0.14], acts: [1, 3], places: ['bayshore', 'inner', 'touge'],
    tags: ['damage', 'body'], drive: { pace: 0.45, corner: 0.35, rough: 0.95, nerve: 0.7 }, habit: 'Leans on people. Then gives them his card.',
    say: {
      meet: ['I get paid either way.', 'Nice bumper. Attached to it?'],
      start: ['Mind your doors.', 'Here’s my card.'],
      ahead: ['I’ll come back for you with the truck.', 'That’ll buff out.'],
      behind: ['Oi! I’ve got a business to run!', 'Light on its feet, isn’t it?'],
      beaten: ['Friends’ rate next time. You’ll need one.', 'Go on, take it. Fell off something anyway.'],
      won: ['Neutral. Handbrake off. There’s a good lad.', 'Cash or cash?'],
    },
    page: 'Races in the car he can’t sell, tows the ones he beats. His card says 24 HOURS. The four is new, it used to say 23.',
  },
  {
    id: 'nami', name: 'Nami Isobe', jp: '磯部 奈美', job: 'Gets the fish to market', crew: 'shift', car: 'hako', paint: [0.24, 0.46, 0.6], acts: [2, 3], places: ['coast', 'bayshore'],
    tags: ['money', 'draft'], drive: { pace: 0.4, corner: 0.6, rough: 0.55, nerve: 0.75 }, habit: 'Late for something. Won’t be slowed down by a barrier.',
    say: {
      meet: ['Can’t stop. Ice is melting.', 'If you smell squid, that’s me.'],
      start: ['Market opens at five!', 'Shift it!'],
      ahead: ['Can’t chat!', 'The tuna says hello.'],
      behind: ['Hey! Perishables!', 'I’ve been overtaken by worse. Not many.'],
      beaten: ['Now I’m late AND a part short.', 'Take it. And this mackerel. I insist.'],
      won: ['Best time this week. Cheers.', 'You smell of squid now. Everybody does eventually.'],
    },
    page: 'Shiokaze harbour to the market in forty minutes, every night, on ice. She holds the record in both directions. One of them was with the ice.',
  },
  {
    id: 'hoshino', name: 'Mr Hoshino', jp: '星野先生', job: 'Teaches astronomy', crew: 'watch', car: 'hachi', paint: [0.12, 0.14, 0.26], acts: [2, 3], places: ['touge', 'coast'], sky: 'clear',
    tags: ['slide', 'nerve'], drive: { pace: 0.45, corner: 0.75, rough: 0, nerve: 0.4 }, habit: 'Very smooth, very tidy. Looks up too often.',
    say: {
      meet: ['Turn those down, would you? That’s Orion.', 'Do you have a minute? The Pleiades certainly do.'],
      start: ['Eyes forward, class.', 'We’ll begin.'],
      ahead: ['Four hundred years old, that light. You were nearly quick enough.', 'See me afterwards.'],
      behind: ['Ah. Excellent. Do that again.', 'You’ve been doing the reading.'],
      beaten: ['Full marks. Don’t tell the others.', 'I looked up. I always look up.'],
      won: ['It’s only a hobby. The other thing’s forever.', 'Partial credit for effort.'],
    },
    page: 'Drives up to where the town stops spoiling the sky. Has a telescope where the back seat was and a class of nine-year-olds at half past eight.',
  },
  {
    id: 'kuroda', name: 'Madam Kuroda', jp: '黒田', job: 'Forty years a taxi driver', crew: 'service', car: 'raijin', paint: [0.07, 0.08, 0.12], boss: 1, acts: [1, 1], places: ['inner', 'bayshore'],
    tags: ['body', 'draft', 'money'], drive: { pace: 0.45, corner: 0.45, rough: 0.5, nerve: 0.75 }, habit: 'Knows every lane in the city, and which one you want.',
    say: {
      meet: ['Everyone on my Loop pays a fare.'],
      start: ['Meter’s running.'],
      ahead: ['I took a left you didn’t see.', 'Sit back. It’s a long way yet.'],
      behind: ['Hm. You didn’t learn that in a school.', 'Rude. But neat.'],
      beaten: ['That buzzing in your glovebox. That’s Shirakawa’s pager.', 'He sold the car and left the girl in it.'],
      won: ['That’ll be everything you’ve got. Keep the receipt.'],
    },
    page: 'Black car, white gloves, forty years. She has driven ministers, brides and one swan. If you’re on the Inner Loop after midnight, it’s because she lets you.',
  },
  {
    id: 'yagi', name: 'Yagi', jp: '八木', job: 'Closes the mountain gate', crew: 'watch', car: 'hachi', paint: [0.9, 0.9, 0.84], boss: 2, acts: [2, 2], places: ['touge', 'coast'],
    tags: ['slide', 'rain', 'body'], drive: { pace: 0.55, corner: 0.95, rough: 0.2, nerve: 0.85 }, habit: 'You won’t out-corner him. Find something else.',
    say: {
      meet: ['Gate shuts at three. One of us goes through.'],
      start: ['Breathe out.'],
      ahead: ['The mountain isn’t in a hurry. Notice that.', 'You turned before the corner did.'],
      behind: ['There you are.', 'Good. Now stop thinking about it.'],
      beaten: ['He comes down at four. White car. Every night since she stopped picking up.', 'Tell him the gate opens from both sides.'],
      won: ['Go home. The road’s here tomorrow.'],
    },
    page: 'Shuts the gate at three, opens it at five, and spends the two hours between on the wrong side of it. Nobody’s taught him anything since 1961.',
  },
  {
    id: 'shirakawa', name: 'Shirakawa', jp: '白川', job: 'Used to be home by morning', crew: 'none', car: 'suisei', paint: [0.95, 0.94, 0.9], boss: 3, acts: [3, 3], places: ['bayshore', 'coast'],
    tags: ['draft', 'boost', 'nerve', 'tunnel'], drive: { pace: 0.85, corner: 0.75, rough: 0.1, nerve: 0.95 }, habit: 'Better than you. Tired, though.',
    say: {
      meet: ['That’s my old car.'],
      start: ['Show me what she’s for.'],
      ahead: ['I drove this road to get home. Then I forgot which end that was.', 'She pulls left in fourth. She always did.'],
      behind: ['Go on. Go on, then.', 'I’d forgotten what she sounded like from here.'],
      beaten: ['Is it still buzzing? …Give it here.', 'No. You answer it. Tell her I’m on my way.'],
      won: ['Not this morning. Keep the pager.'],
    },
    page: 'His daughter’s name is Asa. It means morning. He named her for the hour he’d be home.',
  },
];
export const rivalById = (id: string): Rival => RIVALS.find((r) => r.id === id) ?? RIVALS[0]!;
export const BOSSES = ['kuroda', 'yagi', 'shirakawa'] as const;
