import { scoreMove, zoneGlows, zones, type Growth } from './scoring.ts';

export type Direction = 'up' | 'left' | 'down' | 'right';
export type Merge = { at: number; value: number };
export type Run = {
  mode: 'adventure' | 'challenge';
  zone: number;
  board: number[];
  lights: number[];
  seed: number;
  next: number;
  score: number;
  moves: number;
  turns: number;
  streak: number;
  phase: 'play' | 'stuck' | 'expired';
};

export type MoveResult = {
  run: Run;
  slides: { from: number; to: number }[];
  merges: Merge[];
  spawn: number;
  gain: number;
  sparks: number;
  rewards: { value: number; at: number; stars: number }[];
};

export const goalFor = (zone: number) => zones[zone - 1].goal;
export const moveLimit = (zone: number) => [205, 260, 305, 360, 400, 475][zone - 1];

const rows = Array.from({ length: 4 }, (_, i) => [0, 1, 2, 3].map(j => 4 * i + j));
const columns = rows.map((_, i) => rows.map(row => row[i]));
const lanes = {
  left: rows,
  right: rows.map(row => [...row].reverse()),
  up: columns,
  down: columns.map(column => [...column].reverse()),
};

// Advance only the new snapshot. Resuming the same save reproduces the entire next turn.
function random(run: Run) {
  let n = run.seed = (run.seed + 0x6d2b79f5) >>> 0;
  n = Math.imul(n ^ (n >>> 15), n | 1);
  n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
  return ((n ^ (n >>> 14)) >>> 0) / 2 ** 32;
}

function nextValue(run: Run) {
  // Even in free play, every higher rank has to be made by matching.
  return random(run) < 0.1 ? 4 : 2;
}

// Each stop gives a match along either axis. The opening positions make
// the local bonus available immediately, without granting rare critters.
const openings: Record<number, number>[] = [
  {1:2, 5:2, 6:2, 10:4},     // Dewdrop Dock
  {0:2, 3:2, 12:2, 15:2},    // Petal Path, four corners
  {3:4, 9:2, 10:2, 14:2},    // Raindrop Port
  {1:2, 2:2, 13:2, 14:2},    // Honeyhill Town, two pairs
  {5:2, 6:2, 9:2, 10:4},     // Snowbell Pass, four middle cells
  {2:2, 8:2, 10:2},          // Aurora Peak
];

export function newRun(seed: number, zone = 1, mode: Run['mode'] = 'adventure'): Run {
  const run: Run = {
    mode, zone, seed: seed >>> 0,
    board: Object.assign(Array<number>(16).fill(0), openings[zone - 1]),
    lights: [], score: 0, turns: 0, streak: 0, next: 0,
    moves: mode === 'challenge' ? moveLimit(zone) : 0,
    phase: 'play',
  };
  run.lights = run.board.flatMap((n,i) => n && zoneGlows(zone,i) ? [i] : []);
  run.next = nextValue(run);
  return run;
}

export function hasMove(board: number[]) {
  return board.some((v, i) => !v || board[i + 4] === v || (i % 4 !== 3 && board[i + 1] === v));
}

export function move(run: Run, dir: Direction, xp: Growth = {}): MoveResult | null {
  if (run.phase !== 'play') return null;
  const board = Array<number>(16).fill(0);
  const slides: MoveResult['slides'] = [];
  const merges: Merge[] = [];
  for (const lane of lanes[dir]) {
    const tiles = lane.filter(index => run.board[index]);
    let slot = 0;
    for (let i = 0; i < tiles.length; i++) {
      const from = tiles[i];
      const to = lane[slot++];
      slides.push({ from, to });
      const value = run.board[from];
      if (value === run.board[tiles[i + 1]]) {
        // Consume the pair from the leading edge. Its result cannot merge again.
        slides.push({ from: tiles[++i], to });
        merges.push({ at: to, value: value * 2 });
        board[to] = value * 2;
      } else {
        board[to] = value;
      }
    }
  }
  if (slides.every(s => s.from === s.to)) return null;

  const updated: Run = {
    ...run, board,
    moves: Math.max(0, run.moves - 1),
    turns: run.turns + 1,
    streak: merges.length ? run.streak + 1 : 0,
  };
  const empty = board.flatMap((v, i) => v ? [] : [i]);
  const spawn = empty[Math.floor(random(updated) * empty.length)];
  board[spawn] = run.next;
  updated.next = nextValue(updated);

  const { gain, sparks, rewards, lights } = scoreMove(run, merges, board, spawn, slides, xp);
  updated.lights = lights;
  updated.score += gain;
  // Finishing a route never blocks a slide. A completed challenge becomes
  // free play on this board, even when the last move reached the goal.
  if (run.mode === 'challenge' && !updated.moves && updated.score < goalFor(run.zone)) updated.phase = 'expired';
  else if (!hasMove(board)) updated.phase = 'stuck';
  return { run: updated, slides, merges, spawn, gain, rewards, sparks };
}

export function rescueCost(run: Run) {
  if (run.phase !== 'stuck') return 0;
  // A rescue in free play can only spend the surplus above the cleared goal.
  const goal = goalFor(run.zone);
  const floor = run.score >= goal ? goal : 0;
  return Math.min(Math.ceil(goal / 50), run.score - floor);
}

export function survivors(run: Run) {
  const ranked = run.board.map((_,i) => i).sort((a,b) => run.board[b] - run.board[a]);
  return [12, 13, 9, 10, 11, 7, 6, 5].map((to,i) => ({ from:ranked[i], to }));
}

// Moving to make space keeps an arrival badge with its owner. Fixed
// bonuses always belong to the destination square, even after a shuffle.
function markedAfterMove(run: Run, from: number, to: number) {
  return zones[run.zone - 1].spots.length ? zoneGlows(run.zone,to) : run.lights.includes(from);
}

export function rescue(run: Run): Run {
  if (run.phase !== 'stuck') return run;
  const board = Array<number>(16).fill(0);
  const lights: number[] = [];
  for (const {from,to} of survivors(run)) {
    board[to] = run.board[from];
    if (markedAfterMove(run,from,to)) lights.push(to);
  }
  return { ...run, board, lights, score:run.score - rescueCost(run), phase: 'play' };
}

// A return trip should offer a move, even if the player left a full board.
// Bring one pair together without granting a merge, spending stars, or
// clearing half the board as a paid rescue would.
export function reopenBoard(run: Run): Run {
  if (run.phase !== 'stuck') return run;
  const first = run.board.findIndex((value, i) => run.board.includes(value, i + 1));
  const positions = run.board.map((_,i) => i);
  if (first >= 0) {
    const mate = run.board.indexOf(run.board[first], first + 1);
    const neighbor = first % 4 === 3 ? first - 1 : first + 1;
    [positions[mate],positions[neighbor]] = [neighbor,mate];
  }
  const board = positions.map(i => run.board[i]);
  if (first < 0) {
    // An endless board can contain sixteen distinct ranks. No permutation
    // would help, so release just the smallest tile to allow a slide.
    board[board.indexOf(Math.min(...board))] = 0;
  }
  const lights = board.flatMap((n,i) => n && markedAfterMove(run,positions[i],i) ? [i] : []);
  return { ...run, board, lights, phase:'play' };
}

function integer(value: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isSafeInteger(value) && value >= 0 && value <= max;
}

function tile(value: number, max = 2 ** 30) {
  return integer(value, max) && value >= 2 && !(value & (value - 1));
}

export function isRun(value: unknown): value is Run {
  if (!value || typeof value !== 'object') return false;
  const r = value as Run;
  if ((r.mode !== 'adventure' && r.mode !== 'challenge')
    || !Array.isArray(r.board) || r.board.length !== 16 || !r.board.some(Boolean)
    || !Array.from(r.board).every(v => v === 0 || tile(v))
    // Earlier saves could queue up to 128 before the journal migrates them.
    || !tile(r.next, 128) || !integer(r.seed, 0xffffffff)
    || !integer(r.score) || !integer(r.turns) || !integer(r.streak, r.turns)
    || !integer(r.zone, zones.length) || !r.zone
    || !integer(r.moves, r.mode === 'adventure' ? 0 : moveLimit(r.zone))
    || !Array.isArray(r.lights) || r.lights.length > 16 || new Set(r.lights).size !== r.lights.length
    || !r.lights.every(i => integer(i,15) && r.board[i])) return false;

  const playable = hasMove(r.board);
  const expired = r.mode === 'challenge' && !r.moves && r.score < goalFor(r.zone);
  if (expired) return r.phase === 'expired';
  return r.phase === (playable ? 'play' : 'stuck');
}
