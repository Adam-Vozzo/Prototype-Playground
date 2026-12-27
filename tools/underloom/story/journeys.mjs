// Players who go their own way, no two alike: the plan's wanderers (tools/underloom/plan/wander.mjs), who also stop to talk to whoever is
// there, watch the scenes, take slips off the board and die now and then. Everything anybody says to them is heard, with what was true then.
import { Atlas } from '../../../src/prototypes/underloom/world/atlas.ts';
import * as plan from '../../../src/prototypes/underloom/world/plan/index.ts';
import { compile, passes } from '../plan/solve.mjs';
import { walk } from '../plan/walk.mjs';
import { blank, load, make } from './load.mjs';
import { moods, people, there, roomsOf } from './walk.mjs';

const { converse } = await load('people/lines.ts');
const { now } = await load('story/now.ts');
const { scenes } = await load('story/scenes/index.ts');
const { commissions, onBoard } = await load('sim/commissions.ts');
const { epitaph, morning } = await load('story/epitaphs.ts');
const { rows } = await load('story/scenes/credits.ts');
const quiet = () => {};

const A = new Atlas(plan.regions);
const w = compile(A, { start: plan.start, starting: plan.starting ?? [] });
const end = w.things.find((t) => t.gives === plan.ending);
const goal = (s) => s.home.has(end.room) && passes(end.alts, s.K);
const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const journey = (i, seed = 1) => walk(w, { style: 'wander', goal, end, rng: random(seed * 7919 + i), roam: 30 + (i % 4) * 20 });

/** Scenes by where they begin: on coming in, and round an event. The rooms themselves are checked in a browser. */
const onEnter = {
  'thrums.heap': ['wake'], 'drifts.fold': ['wray.hatch'], 'creel.run': ['snell.hat'], 'roll.office': ['snell.office'], 'moth.market': ['farthing.home'],
  'dye.redroom': ['murrey.before'], 'harness.court': ['provost.before'], 'treadles.foot': ['treadler.before'], 'cards.reading': ['reader.before'],
};
const round = {
  '#dyer': ['murrey.after'], '#provost': ['provost.hob', 'provost.after'], '#treadler': ['treadler.ear', 'treadler.after'], '#reader': ['reader.after'],
  '#farthing': ['farthing.out'], '#tinea': ['tinea.wakes'], '#kite': ['kite.found'], '#truth': ['truth'], '#row': ['core'], '#finisher': ['snell.fell', 'snell.stopped'],
};
/** A pretend picture: every shot is taken at once, and everything said is heard. */
const point = new Proxy({ x: 0, y: 0, z: 0 }, { get: (t, k) => (k === 'then' ? undefined : t[k]) ?? (k === 'then' ? undefined : /^(length|distanceTo)(Sq|uared)?$/.test(String(k)) ? () => 1 : () => point), set: () => true });
const body = () => new Proxy({ pos: point, yaw: 0, height: 1, tags: new Set(), kind: 'someone', gone: false }, { get: (t, k) => t[k] ?? (k === 'then' ? undefined : quiet), set: (t, k, v) => ((t[k] = v), true) });

globalThis.somebody = body;

/** `hear(line, choice, about)`: about = { who, room, save, n, scene, player }. Returns the save at the end, and anything that broke. */
export async function play(i, { hear, reads = new Set(), seed = 1, chatty = 0.7 } = {}) {
  const rnd = random(seed * 104729 + i),
    j = journey(i, seed),
    s = blank(),
    faults = [];
  s.stitches.push(...(plan.starting ?? []));
  let room = plan.start,
    talks = 0;
  const ended = [];
  const any = (l) => l[Math.floor(rnd() * l.length)];
  const speak = (game, who, lines, scene) => {
    let queue = [...lines],
      said = 0;
    while (queue.length) {
      const l = queue.shift();
      if (++said > 300) throw new Error('it never ends');
      const about = { who, room, save: s, n: now(game), scene, player: i };
      hear?.(l, null, about);
      l.run?.(game);
      const c = l.choices;
      if (!c) continue;
      if (c.length > 5) throw new Error(`${c.length} answers to '${l.text}'`);
      for (const x of c) hear?.(null, x, { ...about, n: now(game) });
      queue = [...(c[said > 60 ? c.length - 1 : Math.floor(rnd() * c.length)].then() ?? [])];
    }
  };
  const talk = (who) => {
    for (let v = 1 + Math.floor(rnd() * 5); v > 0; v--) {
      const o = { reads, body: {}, arms: null, phase: 'calm' },
        [name, mood] = rnd() < 0.3 ? any(moods) : moods[0],
        before = JSON.stringify([s.log, s.notions, s.lint]);
      mood(s, o, who);
      const game = make(s, room, o);
      if (!there(game, who, room)) return;
      try {
        const { lines, after, parting } = converse(game, who);
        speak(game, who, lines);
        speak(game, who, parting());
        void after;
        talks++;
      } catch (e) {
        faults.push(`${who} in ${room}, player ${i}, ${name}: ${e.stack.split('\n').slice(0, 3).join(' ')}`);
        return;
      }
      if (name === 'read a great deal' || name === 'many notions' || name === 'rich') [s.log, s.notions, s.lint] = JSON.parse(before);
    }
  };
  const scene = async (id) => {
    const d = scenes[id];
    if (!d || s.flags['scene.' + id]) return;
    const game = make(s, room, { reads });
    game.ui.choose = async (title, options, text) => {
      for (const t of [title, text, ...options.flatMap((o) => [o.label, o.detail])]) if (t) hear?.({ who: '', text: t }, null, { who: '', room, save: s, n: now(game), scene: id, player: i });
      return null;
    };
    if (d.when && !d.when(now(game))) return;
    const over = [],
      stage = {
        game, skipped: false, shot: async () => {}, frame: async () => {}, wait: async () => {}, credits: async () => {}, travel: async (_room, _s, first) => first(), until: async () => {}, every: () => quiet, sound: quiet,
        over: async (_t, f) => f(1), finally: (f) => over.push(f), say: async (e, lines) => speak(game, id.split('.')[0], lines, id),
        caption: async (text) => hear?.({ who: '', text }, null, { who: '', room, save: s, n: now(game), scene: id, player: i }),
      },
      b = { room: { game, has: () => false, mark: () => ({ at: point, yaw: 0 }), done: (f) => (s.events[f] = 1), p: () => point, every: () => quiet, off: quiet, flag: (f) => !!s.events[f], m: null }, game, n: now(game), who: body(), at: () => point, yaw: () => 0, has: () => false };
    try {
      // Some wait for somebody to walk across a real room. Nobody is going to.
      let late;
      await Promise.race([d.run(stage, b), new Promise((_, no) => (late = setTimeout(() => no(new Error('it waits for something that never comes')), id === 'end.tie' ? 4000 : 60)))]);
      clearTimeout(late);
    } catch (e) {
      faults.push(`scene ${id}, player ${i}: ${e.stack.split('\n').slice(0, 3).join(' ')}`);
    }
    over.forEach((f) => { try { f(); } catch { /* it had only been pretending */ } });
    s.flags['scene.' + id] = 1;
    d.after?.(game, b);
  };
  /** Things done between one place and the next that the plan doesn't keep. */
  const wakings = () => {
    const by = any(['', '', 'nib', 'shuttlejaw', 'snips', 'beadle', 'spinner', 'eel']),
      cause = by ? 'bite' : any(['fall', 'burn', 'drown', 'cold', 'shock']);
    s.flags.deaths = (s.flags.deaths ?? 0) + 1;
    s.story = { died: { cause, by, room } };
    for (const text of [epitaph(make(s, room), cause), ...morning(make(s, room))]) hear?.({ who: '', text }, null, { who: 'waking', room, save: s, n: now(make(s, room)), player: i });
    s.flags.nights = (s.flags.nights ?? 0) + 1;
  };
  const deeds = () => {
    if (rnd() < 0.08) wakings();
    for (const c of commissions) {
      if (s.commissions[c.id] === 'open' && rnd() < 0.2) s.commissions[c.id] = 'done';
      if (s.commissions[c.id] === 'done' && room === 'selvage.town' && rnd() < 0.7) ((s.commissions[c.id] = 'paid'), (s.flags[c.mends] = 1));
    }
    if (room === 'selvage.town' && rnd() < 0.5) for (const c of onBoard(make(s, room))) if (!s.commissions[c.id] && rnd() < 0.5) s.commissions[c.id] = 'open';
    if (room === 'creel.hoist' && rnd() < 0.5) s.doors['cr-hoist'] = s.flags['gate.goods'] = 1;
    if (room === 'drifts.walk' && s.events['#carder'] && rnd() < 0.5) s.flags['sixth.home'] = 1;
    if (rnd() < 0.06) moods[11 + Math.floor(rnd() * 9)][1](s, { body: {} });
    if (rnd() < 0.05) s.flags['neat.times'] = (s.flags['neat.times'] ?? 0) + 1;
    for (const f of room === 'moth.cradle' ? ['moth'] : room.startsWith('drifts') ? ['fleece'] : room.startsWith('harness') ? ['beadle', 'heddle'] : room.startsWith('thrums') ? ['nib', 'shuttlejaw'] : []) if (rnd() < 0.1) s.log[f] = { title: f };
  };
  const enter = async (to) => {
    room = to;
    s.seen[to] = 1;
    for (const id of onEnter[to] ?? []) await scene(id);
    deeds();
    for (const who of people) if (roomsOf(who).includes(to) && there(make(s, to), who, to) && rnd() < chatty) talk(who);
  };
  await enter(plan.start);
  for (const x of j.journal) {
    if (x.door) {
      s.doors[x.door] = 1;
      await enter(x.to);
      continue;
    }
    if (x.kind === 'stitch') s.stitches.push(x.what);
    else if (x.kind === 'key') s.keys.push(x.what);
    else if (x.kind === 'page') (s.kit.pages.push(x.what), (s.flags['page:' + x.what] = 1));
    else if (x.kind === 'notion') s.notions[x.what] = 1;
    else if (x.kind === 'event') {
      for (const id of round[x.what] ?? []) await scene(id);
      s.events[x.what] = 1;
      for (const id of onEnter[room] ?? []) await scene(id);
      if (rnd() < 0.8) for (const who of people) if (roomsOf(who).includes(room) && there(make(s, room), who, room)) talk(who);
    }
    if (x.id) s.taken[x.id] = 1;
  }
  // The last row, taken every way it can go, as whoever they turned out to be.
  if (s.events['#finisher']) {
    room = 'reed.hook';
    const was = JSON.stringify(s),
      n = now(make(s, room));
    for (const [k, v] of Object.entries({ farthing: n.is('#farthing'), pim: n.flag('pim.down'), sixth: n.flag('sixth.home'), murrey: n.flag('forgiven.murrey'), provost: n.flag('forgiven.provost'), treadler: n.flag('forgiven.treadler'), reader: n.flag('forgiven.reader') })) if (!v) ended.push('without ' + k);
    for (const id of ['end.choose', 'end.hold', 'end.finish', 'end.tie']) {
      await scene(id);
      if (id !== 'end.choose' && s.flags['scene.' + id]) {
        ended.push(id.slice(4));
        for (const r of rows(now(make(s, room)), id.slice(4))) for (const text of [r.role, ...r.names]) hear?.({ who: '', text }, null, { who: 'credits', room, save: s, n: now(make(s, room)), scene: id, player: i });
      }
      for (const k of Object.keys(s)) delete s[k];
      Object.assign(s, JSON.parse(was));
    }
  }
  return { save: s, faults, talks, ended, journal: j.journal, clock: j.clock };
}
