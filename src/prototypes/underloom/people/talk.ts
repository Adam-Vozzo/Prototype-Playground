import { root } from '../game/bus';
import type { Loom } from '../game/game';
import type { Game, TalkLine } from '../game/types';
import { now, type Now } from '../story/now';
import { untrue } from '../story/truth';
import { remember } from '../story/folk';

export type Who = 'oakum' | 'quillon' | 'threes' | 'hob' | 'wray' | 'pim' | 'madder' | 'snell' | 'farthing';
/** Everybody with something to say. The Hands bring their own bodies: whoever builds the fight makes them. */
export type Speaker = Who | 'murrey' | 'provost' | 'treadler' | 'reader';

/** What a person can bring to mind about you while you stand there. */
export interface Mind {
  game: Game;
  /** The story so far: what has happened, where they've been, who they've met. */
  n: Now;
  /** Which room this is, 'dye.dryingloft', or '' where there are none. */
  room: string;
  /** What killed them last, and whose doing it was: a species, or ''. */
  died: { cause: string; by: string; room: string } | null;
  /** What is in their arms: a species, or a prop's kind, or ''. */
  arms: string;
  flag(name: string): number;
  /** Times you've spoken before this. */
  met: number;
  hurt: boolean;
  /** Notions owned, and things read through the Lens. */
  worn: number;
  read: number;
  lint: number;
  deaths: number;
  /** A living Nib in your arms. */
  nib: boolean;
  /** Or one of the Nibs that live in Selvage. */
  neighbour: boolean;
  /** Has this one been struck by you since you last spoke? */
  sore: boolean;
  /** Something to do once the talking is over. Setting it ends the conversation. */
  later: (() => void) | null;
}
export interface Exchange {
  /** Remembered in the save, so it isn't said twice. */
  id: string;
  /** What you say to start it. Without one, it is something they open with. */
  ask?: string;
  when?(m: Mind): boolean;
  /** May be said again whenever `when` holds. */
  again?: boolean;
  say(m: Mind): TalkLine[];
}
/** Something that can always be asked for: soup, the tray, the gate. */
export interface Service {
  ask: string | ((m: Mind) => string);
  when?(m: Mind): boolean;
  say(m: Mind): TalkLine[];
}
export interface Voice {
  /** Things they open with, most pressing first. */
  opens: Exchange[];
  /** Called after you as you walk off, one of them after each talk: what is worth hearing, and not worth being kept standing for. */
  asides?: Exchange[];
  /** Said in turn when there is nothing pressing. */
  idle: string[][];
  asks: Exchange[];
  services: Service[];
  /** The line your questions hang on, and what you say to leave with what they say back. */
  prompts: string[];
  leave: [string, string][];
  line(text: string, act?: string, run?: (g: Game) => void): TalkLine;
}

/** Written with plain quotation marks, printed with proper ones. */
export const set = (text: string) => text.replace(/(^|[\s(])'/g, '$1‘').replace(/'/g, '’');
/** Everything somebody says, with their name on it. `manner` is how they carry themselves when a line doesn't say. */
export const speaker =
  (who: string, manner?: string) =>
  (text: string, act?: string, run?: (g: Game) => void): TalkLine => ({ who: set(who), text: set(text), act: act ?? manner, run });
/** A line with answers under it: [what you say, what they say back]. */
export const ask = (l: TalkLine, ...answers: [label: string, then: TalkLine[] | (() => TalkLine[])][]): TalkLine => ({
  ...l,
  choices: answers.map(([label, then]) => ({ label: set(label), then: () => (typeof then === 'function' ? then() : then) })),
});
const words = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),
  tens = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const count = (n: number) => words[n] ?? (n < 100 ? tens[Math.floor(n / 10)] + (n % 10 ? '-' + words[n % 10] : '') : String(n));
export const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${count(n)} times`);

const gifts = new WeakMap<Game, (() => void)[]>();
/** Something handed over in a conversation that deserves to be looked at properly: it waits until nobody is talking. */
export function after(g: Game, f: () => void) {
  g = root(g);
  gifts.set(g, [...(gifts.get(g) ?? []), f]);
}
const bump = (g: Game, key: string) => (g.save.flags[key] = (g.save.flags[key] ?? 0) + 1);

export function recall(game: Game, who: Speaker): Mind {
  const p = game.player,
    f = game.save.flags,
    held = p.carrying;
  return {
    game,
    n: now(game),
    room: game.area.room ?? '',
    died: game.save.story?.died ?? null,
    arms: held && !held.gone ? held.kind : '',
    flag: (k) => f[k] ?? 0,
    met: f['met.' + who] ?? 0,
    hurt: p.hp <= 2,
    worn: Object.values(game.save.notions).filter(Boolean).length,
    read: Object.keys(game.save.log).length,
    lint: p.lint,
    deaths: f.deaths ?? 0,
    nib: !!held && !held.resident && held.kind === 'nib' && !held.gone && (held.hp ?? 1) > 0,
    neighbour: !!held?.resident,
    sore: (f['hit.' + who] ?? 0) > (f['forgave.' + who] ?? 0),
    later: null,
  };
}

/** The bell and the talk must agree on which exchange comes first and which questions fit. */
export const due = (m: Mind, who: Speaker, x: Exchange) => (x.again || !m.n.said(who, x.id)) && (!x.when || x.when(m));
export function offered(m: Mind, who: Speaker, v: Voice) {
  const services = v.services.filter((s) => !s.when || s.when(m));
  return { services, asks: v.asks.filter((x) => due(m, who, x)).slice(0, 4 - services.length) };
}

/** Only questions that can change someone's story, once even if they can be asked again. */
const questionsWithNews: Partial<Record<Speaker, string>> = {
  hob: 'come', wray: 'sixth', pim: 'why', murrey: 'note', provost: 'letter', treadler: 'show', reader: 'corners',
};
export const newQuestion = (m: Mind, who: Speaker, x: Exchange) => questionsWithNews[who] === x.id && !m.n.said(who, x.id);

/** Everything a conversation needs, built for this moment. Call `after` when it closes. */
export interface Extras {
  /** What else they say to somebody who has come early, or late (story/strangers.ts). */
  strange?(n: Now, who: string, room: string): TalkLine[];
  /** What they've noticed of the place that comes next (story/next.ts). Asked only when it will be said. */
  next?(n: Now, who: string, room: string): TalkLine[];
  /** Somewhere they've heard about, if the hero has had nothing new for a while (story/rumours.ts). */
  rumour?(game: Game): string | null;
}
export function converse(game: Game, who: Speaker, v: Voice, extras: Extras = {}): { lines: TalkLine[]; after(): void; parting(): TalkLine[] } {
  const m = recall(game, who),
    f = game.save.flags,
    key = (x: Exchange) => `said.${who}.${x.id}`;
  const ready = (x: Exchange) => due(m, who, x);
  /** Those of these that are still so. */
  const still = <X>(list: X[], text: (x: X) => string[], label = false) => {
    const so = list.filter((x) => !text(x).some((t) => untrue(t, m.n, { who, room: m.room, label })));
    return so.length ? so : list;
  };
  const leave = still(v.leave, (l) => l),
    prompts = still(v.prompts, (t) => [t]),
    idle = still(v.idle, (l) => l);
  const tell = (x: Exchange) => {
    f[key(x)] = 1;
    return remember(m.n, who, x.id, x.say(m));
  };
  let turns = 0;
  /** Two or three fresh questions at a time, so the list never becomes a form. Worked out when it is read, not before. */
  function questions(): TalkLine[] {
    const first = offered(m, who, v);
    if (!first.services.length && !first.asks.length) return [];
    const [bye, back] = leave[(m.met + turns) % leave.length];
    let made: TalkLine['choices'];
    return [
      {
        ...v.line(prompts[(m.met + turns++) % prompts.length]),
        get choices() {
          if (made) return made;
          Object.assign(m, recall(game, who), { met: m.met, later: m.later });
          const { services, asks } = offered(m, who, v);
          return (made = [
            ...services.map((s) => ({ label: set(typeof s.ask === 'string' ? s.ask : s.ask(m)), then: () => follow(s.say(m)) })),
            ...asks.map((x) => ({ label: set(x.ask!), news: newQuestion(m, who, x), then: () => follow(tell(x)) })),
            { label: set(bye), goodbye: true, then: () => (back ? [v.line(back)] : []) },
          ]);
        },
      },
    ];
  }
  /** Whatever was said, and however it was answered, it comes back to your questions, unless there's something to go and do. */
  function follow(lines: TalkLine[]): TalkLine[] {
    const tail = lines[lines.length - 1];
    if (tail?.choices) return [...lines.slice(0, -1), { ...tail, choices: tail.choices.map((c) => ({ label: set(c.label), then: () => follow(c.then() ?? []) })) }];
    return m.later ? lines : [...lines, ...questions()];
  }
  /** With a word on top about somebody who has come early, or late. */
  const greet = (x: Exchange) => {
    const l = tell(x),
      more = extras.strange?.(m.n, who, m.room) ?? [],
      at = l[l.length - 1]?.choices ? l.length - 1 : l.length;
    // A blow, something handed over or a question put to you is enough for one talk.
    full = !!x.again || l.some((t) => t.choices);
    return [...l.slice(0, at), ...more, ...l.slice(at)];
  };
  let full = false;
  const open = v.opens.find(ready),
    ahead = open ? [] : (extras.next?.(m.n, who, m.room) ?? []),
    news = open || ahead.length ? null : (extras.rumour?.(game) ?? null),
    lines = follow(ahead.length ? ahead : news ? [v.line(news)] : open ? greet(open) : idle[(f['idle.' + who] ?? 0) % idle.length].map((t) => v.line(t)));
  if (!open && !ahead.length && !news) bump(game, 'idle.' + who);
  bump(game, 'met.' + who);
  f['forgave.' + who] = f['hit.' + who] ?? 0;
  return {
    lines,
    after() {
      (game as Loom).persist();
      const all = gifts.get(root(game));
      gifts.delete(root(game));
      for (const f of all ?? []) f();
      m.later?.();
    },
    /** What they call after you. Said by whoever asks for it: from then on it has been. */
    parting() {
      Object.assign(m, recall(game, who), { met: m.met, later: null });
      const x = v.asides?.find(ready);
      return x ? tell(x) : full || ahead.length ? [] : (extras.next?.(m.n, who, m.room) ?? []);
    },
  };
}
