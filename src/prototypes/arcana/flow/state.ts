/** One explicit machine for the whole pull. Motion lives in springs, so any change can be cut short. */
export type State = 'loading' | 'rack' | 'landing' | 'tear' | 'pull' | 'spread' | 'inspect' | 'dive' | 'world' | 'surface';

const NEXT: Record<State, readonly State[]> = {
  loading: ['rack'],
  rack: ['landing'],
  landing: ['tear', 'rack'],
  tear: ['pull', 'rack'],
  pull: ['spread'],
  spread: ['inspect', 'rack'],
  inspect: ['spread', 'dive', 'rack'],
  dive: ['world', 'surface'],
  world: ['surface'],
  surface: ['inspect', 'dive'],
};

export interface Machine {
  readonly state: State;
  /** Seconds since the last change. */
  t: number;
  go(next: State): boolean;
  /** Skip the rules (debug only). */
  force(next: State): void;
  on(fn: (state: State, prev: State) => void): void;
}

export function createMachine(): Machine {
  let state: State = 'loading';
  const subs: ((s: State, p: State) => void)[] = [];
  const set = (next: State) => {
    const prev = state;
    state = next;
    m.t = 0;
    for (const f of subs) f(next, prev);
  };
  const m: Machine = {
    get state() { return state; },
    t: 0,
    go(next) {
      if (!NEXT[state].includes(next)) return false;
      set(next);
      return true;
    },
    force: set,
    on(fn) { subs.push(fn); },
  };
  return m;
}
