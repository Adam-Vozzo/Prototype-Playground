import type { Loom } from '../game/game';
import type { Game, TalkLine } from '../game/types';

export type Who = 'oakum' | 'quillon' | 'threes' | 'hob';

/** What a person can bring to mind about you while you stand there. */
export interface Mind {
  game: Game;
  flag(name: string): number;
  /** Times you've spoken before this. */
  met: number;
  hungry: boolean;
  hurt: boolean;
  /** Notions worn, all told, and things read through the Lens. */
  worn: number;
  read: number;
  lint: number;
  deaths: number;
  /** Times through the gate. */
  been: number;
  /** A living Nib in your arms. */
  nib: boolean;
  /** Or one of the Nibs that live in Selvage. */
  neighbour: boolean;
  tolling: boolean;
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
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const count = (n: number) => words[n] ?? String(n);
export const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${count(n)} times`);

const bump = (g: Game, key: string) => (g.save.flags[key] = (g.save.flags[key] ?? 0) + 1);

function recall(game: Game, who: Who): Mind {
  const p = game.player,
    f = game.save.flags,
    held = p.carrying;
  return {
    game,
    flag: (k) => f[k] ?? 0,
    met: f['met.' + who] ?? 0,
    hungry: p.food < p.foodSleep,
    hurt: p.hp <= 2,
    worn: [...p.notions.values()].reduce((a, b) => a + b, 0),
    read: Object.keys(game.save.log).length,
    lint: p.lint,
    deaths: f.deaths ?? 0,
    been: f['been.sampler'] ?? 0,
    nib: !!held && !held.resident && held.kind === 'nib' && !held.gone && (held.hp ?? 1) > 0,
    neighbour: !!held?.resident,
    tolling: game.cycle.phase === 'toll' || game.cycle.phase === 'beat',
    sore: (f['hit.' + who] ?? 0) > (f['forgave.' + who] ?? 0),
    later: null,
  };
}

/** Everything a conversation needs, built for this moment. Call `after` when it closes. */
export function converse(game: Game, who: Who, v: Voice): { lines: TalkLine[]; after(): void } {
  const m = recall(game, who),
    f = game.save.flags,
    key = (x: Exchange) => `said.${who}.${x.id}`;
  const due = (x: Exchange) => (x.again || !f[key(x)]) && (!x.when || x.when(m));
  const tell = (x: Exchange) => {
    f[key(x)] = 1;
    return x.say(m);
  };
  let turns = 0;
  /** Two or three fresh questions at a time, so the list never becomes a form. Worked out when it is read, not before. */
  function questions(): TalkLine[] {
    const offered = () => {
      const services = v.services.filter((s) => !s.when || s.when(m));
      return { services, asks: v.asks.filter(due).slice(0, 4 - services.length) };
    };
    const first = offered();
    if (!first.services.length && !first.asks.length) return [];
    const [bye, back] = v.leave[(m.met + turns) % v.leave.length];
    let made: TalkLine['choices'];
    return [
      {
        ...v.line(v.prompts[(m.met + turns++) % v.prompts.length]),
        get choices() {
          if (made) return made;
          Object.assign(m, recall(game, who), { met: m.met, later: m.later });
          const { services, asks } = offered();
          return (made = [
            ...services.map((s) => ({ label: set(typeof s.ask === 'string' ? s.ask : s.ask(m)), then: () => follow(s.say(m)) })),
            ...asks.map((x) => ({ label: set(x.ask!), then: () => follow(tell(x)) })),
            { label: set(bye), then: () => (back ? [v.line(back)] : []) },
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
  const open = v.opens.find(due),
    lines = follow(open ? tell(open) : v.idle[(f['idle.' + who] ?? 0) % v.idle.length].map((t) => v.line(t)));
  if (!open) bump(game, 'idle.' + who);
  bump(game, 'met.' + who);
  f['forgave.' + who] = f['hit.' + who] ?? 0;
  return {
    lines,
    after() {
      (game as Loom).persist();
      m.later?.();
    },
  };
}
