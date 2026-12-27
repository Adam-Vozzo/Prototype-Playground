// Has every conversation there is: every person, in every room they can be in, at every point of the story, by many different routes.
import { load, make, path, saveAt } from './load.mjs';

const { voices } = await load('people/lines.ts');
const { haunts, stay } = await load('story/where.ts');
const { now } = await load('story/now.ts');
export const people = Object.keys(voices);
/** The Hands are talked to where their fight was. */
const lairs = { murrey: ['dye.redroom', '#dyer'], provost: ['harness.court', '#provost'], treadler: ['treadles.foot', '#treadler'], reader: ['cards.reading', '#reader'] };
export const roomsOf = (who) => (lairs[who] ? [lairs[who][0]] : haunts(who));
export const there = (game, who, room) => (lairs[who] ? now(game).is(lairs[who][1]) : !!stay(now(game), who, room));

let seed = 1;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
/** The same person met this often, so that a second and a fifth visit are heard as well. */
const visits = 6;
/**
 * One whole conversation. `pick` chooses an answer. Gives back what was said, and complains if it won't end.
 */
export function talk(game, who, pick, hear) {
  const made = voices[who] && converse(game, who);
  let queue = [...made.lines],
    said = 0,
    turns = 0;
  while (queue.length) {
    const l = queue.shift();
    said++;
    if (said > 400) throw new Error(`${who} in ${game.area.room} never stops talking`);
    hear?.(l, null);
    l.run?.(game);
    const c = l.choices;
    if (!c) continue;
    if (c.length > 5) throw new Error(`${who} in ${game.area.room} offers ${c.length} answers to '${l.text}'`);
    const i = turns++ > 40 ? c.length - 1 : pick(c, l);
    hear?.(null, c[i]);
    // Choices come last: whatever was behind them is not said.
    queue = [...(c[i].then() ?? [])];
  }
  // And what is called after you as you walk off.
  for (const l of made.parting()) {
    said++;
    hear?.(l, null);
    l.run?.(game);
  }
  // `after` puts them to bed, or takes them through a gate: that is for the game to test.
  return said;
}
let converse;
{
  const L = await load('people/lines.ts');
  converse = L.converse;
}
/** Extra things that may be true at any time: what they carry, how they are, what they've done. Each is tried by itself and in pairs. */
export const moods = [
  ['plain', () => {}],
  ['hurt', (s, o) => (o.body.hp = 1)],
  ['cold', (s, o) => (o.body.cold = 0.8)],
  ['rich', (s, o) => ((s.lint = 400), (o.body.lint = 400))],
  ['carrying a Nib', (s, o) => (o.arms = { kind: 'nib', hp: 1, vel: { set() {} }, pos: {} })],
  ['carrying a neighbour', (s, o) => (o.arms = { kind: 'nib', hp: 1, resident: true, name: 'Dot', vel: { set() {} } })],
  ['struck them', (s, o, who) => (s.flags['hit.' + who] = (s.flags['forgave.' + who] ?? 0) + 1)],
  ...['bite', 'fall', 'burn', 'shock', 'cut', 'crush', 'drown', 'cold'].map((c) => ['died of ' + c, (s) => ((s.flags.deaths = (s.flags.deaths ?? 0) + 1), (s.flags['death.' + c] = 1), (s.story = { died: { cause: c, by: { bite: 'shuttlejaw', cut: 'shears', crush: 'fleece' }[c] ?? '', room: 'drifts.walk' } }))]),
  ['died a lot', (s) => ((s.flags.deaths = 9), (s.flags['death.fall'] = 4))],
  ['come home by the hoist', (s) => ((s.doors['cr-hoist'] = 1), (s.flags['gate.goods'] = 1))],
  ['over the fence', (s) => (s.flags['gate.goods'] = 1)],
  ['an old gate', (s) => (s.flags['gate.sampler'] = 1)],
  ['read a great deal', (s) => { for (let i = 0; i < 22; i++) s.log['x' + i] = {}; }],
  ['many notions', (s) => Object.assign(s.notions, { felt: 1, button: 1, thimble: 1, bobbin: 1, wax: 1, chalk: 1 })],
  ['killed Nibs', (s) => (s.flags['killed.nib'] = 11)],
  ['killed Fleeces', (s) => (s.flags['killed.fleece'] = 3)],
  ['slept', (s) => (s.flags.nights = 3)],
];

/** Walk all of it. `each(where, who, line, choice)` hears every line. Returns what was asked after and what came up. */
export function everything({ each, only, tries = 2, skips = [[], ['Harness', 'the Tuning Room', 'Provost'], ['Mothwood', 'Farthing home'], ['Dyeworks', 'Dyer'], ['Treadles', 'Treadler'], ['Cards', 'Reader'], ['Crown']], extra } = {}) {
  const reads = new Set(),
    faults = [];
  let talks = 0;
  for (const who of only ?? people)
    for (const room of roomsOf(who))
      for (const skip of skips)
        for (let n = 0; n < path.length; n++) {
          if (skip.includes(path[n][0])) continue;
          for (let t = 0; t < tries; t++) {
            const s = saveAt(n, skip),
              o = { reads, body: {}, arms: null };
            extra?.(s, n, t);
            if (!there(make(s, room), who, room)) break;
            const list = t === 0 ? [moods[0]] : [moods[Math.floor(rnd() * moods.length)], moods[Math.floor(rnd() * moods.length)]];
            for (const [, f] of list) f(s, o, who);
            for (let v = 0; v < visits; v++) {
              // People come and go: one who has left can't be spoken to again.
              const game = make(s, room, v ? { reads } : o);
              if (!there(game, who, room)) break;
              const where = `${who} in ${room}, after '${path[n][0]}'${skip.length ? ` without ${skip.join(' and ')}` : ''}, ${list.map((m) => m[0]).join(' and ')}, visit ${v + 1}`;
              const pick = (c) => (t === 0 ? Math.min(v % Math.max(1, c.length), c.length - 1) : Math.floor(rnd() * c.length));
              try {
                talk(game, who, pick, (l, c) => each?.(where, who, l, c, s, room));
                talks++;
              } catch (e) {
                faults.push(`${where}: ${e.stack.split('\n').slice(0, 3).join(' ')}`);
                break;
              }
            }
          }
        }
  return { reads, faults, talks };
}

/** Things the player might do between one place and the next. */
const deeds = [
  (s) => { for (const k in s.commissions) if (s.commissions[k] === 'open' && rnd() < 0.7) s.commissions[k] = 'done'; },
  (s) => { if (s.flags['pim.asked'] || rnd() < 0.3) s.flags['gate.goods'] = s.doors['cr-hoist'] = 1; },
  (s) => { if (s.commissions['sixth-fleece'] === 'done') s.flags['sixth.home'] = 1; },
  (s) => { if (s.commissions['proper-brown'] === 'done') s.flags['madder.done'] = 1; },
  (s) => Object.assign(s.flags, { nights: (s.flags.nights ?? 0) + 1 }),
  (s) => { s.kit.pages.push('garden', 'sample'); s.flags['page:garden'] = s.flags['page:sample'] = 1; },
  (s) => { s.lint = Math.floor(rnd() * 300); },
];
/** One player's whole game: the story in order, talking to whoever is about, not always and not always politely. */
export function playthrough(n, { each, reads = new Set(), skips = [] } = {}) {
  seed = 7919 * (n + 1);
  const s = saveAt(-1),
    faults = [];
  for (const [step, ...does] of path) {
    if (skips.includes(step)) continue;
    does.forEach((f) => f(s));
    for (const d of deeds) if (rnd() < 0.6) d(s);
    for (const who of people)
      for (const room of roomsOf(who)) {
        if (rnd() < 0.2) continue;
        for (let v = 1 + Math.floor(rnd() * 5); v > 0; v--) {
          const o = { reads, body: {}, arms: null };
          if (rnd() < 0.35) moods[Math.floor(rnd() * moods.length)][1](s, o, who);
          const game = make(s, room, o);
          if (!there(game, who, room)) break;
          const where = `${who} in ${room}, after '${step}', player ${n}`;
          try {
            talk(game, who, (c) => Math.floor(rnd() * c.length), (l, c) => each?.(where, who, l, c, s, room));
          } catch (e) {
            faults.push(`${where}: ${e.stack.split('\n').slice(0, 3).join(' ')}`);
          }
        }
      }
  }
  return { save: s, faults, reads };
}
