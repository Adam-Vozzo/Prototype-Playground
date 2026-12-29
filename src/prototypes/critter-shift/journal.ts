import { goalFor, hasMove, isRun, moveLimit, newRun, reopenBoard, type Run, type MoveResult } from './engine.ts';
import { form, ranks, stageOf, train, zones, zoneGlows, type Growth } from './scoring.ts';
export { form, ranks, stageOf };

export const storageKey = 'critter-shift/v1';
export type Journal = {
  version: 4;
  run: Run;
  parked: Record<string, Run>;
  otherZone?: number;
  xp: Growth;
  sightings: Growth;
  best: number;
  legacyBest: number;
  effects: boolean;
  music: boolean;
  motion: boolean;
  learned: boolean;
  playing: boolean;
  cleared: number;
};

export const farthest = (j: Journal) => Math.min(zones.length, j.cleared + 1);
const key = (zone: number, mode: Run['mode']) => mode + '-' + zone;
const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0;
function counts(data: Growth | undefined) {
  const values: Growth = {};
  for (const rank of ranks) if (count(data?.[rank])) values[rank] = data![rank];
  return values;
}

// Import the short original routes at the old three-form scale. Keep all
// earned XP and convert it into as many new forms as it now unlocks.
function migrateV2Growth(xp: Growth) {
  for (const rank of ranks) {
    const n = xp[rank];
    if (!n) continue;
    const [a, b] = rank <= 8 ? [6, 22] : rank <= 32 ? [5, 16] : rank <= 128 ? [4, 12] : [2, 6];
    const [second, third] = rank === 2 ? [22,85] : rank <= 8 ? [32,150] : rank <= 32 ? [26,130]
      : rank <= 128 ? [16,80] : rank <= 256 ? [10,44] : rank <= 512 ? [6,24] : rank <= 1024 ? [4,12] : [3,8];
    xp[rank] = n < a ? Math.floor(n * second / a)
      : n < b ? second + Math.floor((n - a) * (third - second) / (b - a))
      : Math.max(n, third);
  }
}

// Rebase active and parked boards before validation so a previously cleared
// Challenge with no moves left still counts as complete.
function migrateBoard(value: unknown, version: 2 | 3) {
  if (!value || typeof value !== 'object') return;
  const { zone, score, moves, mode } = value as Run;
  if (!count(zone) || zone > zones.length || count(score) !== score || count(moves) !== moves) return;
  const oldGoal = (version === 2 ? [100,175,220,275,310,400] : [500,900,1400,2000,2800,3600])[zone - 1];
  const oldLimit = version === 2 ? [42,62,77,87,108,120][zone - 1] : moveLimit(zone);
  if (moves > (mode === 'challenge' ? oldLimit : 0)) return;
  return {
    ...value,
    score: score < oldGoal ? Math.floor(score * goalFor(zone) / oldGoal)
      : goalFor(zone) + (score - oldGoal),
    moves: Math.ceil(moves * moveLimit(zone) / oldLimit),
  };
}

// A pre-map board keeps its layout, preview, random sequence and place on
// the route. Convert the fraction of the old goal, never raw points to stars.
function migratePreMapBoard(old: Record<string, unknown>, seed: number) {
  if (!count(old.shift) || count(old.shift) > 7 || !Array.isArray(old.board)) return;
  const zone = Math.min(6, count(old.shift));
  const run = newRun(seed, zone, old.mode === 'adventure' ? 'adventure' : 'challenge');
  run.board = old.board;
  run.lights = [];
  run.turns = count(old.turns);
  run.streak = count(old.streak);
  run.seed = old.seed as number;
  run.next = old.next as number;
  const fraction = old.endless ? 1 : Math.min(1, count(old.points) / Math.max(1, count(old.quota)));
  run.score = Math.floor(fraction * goalFor(zone));
  if (run.mode === 'challenge') run.moves = Math.ceil(moveLimit(zone) * count(old.moves) / 18);
  if (run.mode === 'challenge' && !run.moves && fraction < 1) run.phase = 'expired';
  else if (!hasMove(run.board)) run.phase = 'stuck';
  if (isRun(run)) return run;
}

function restoreBoard(value: unknown, version: number) {
  const board = version === 2 || version === 3 ? migrateBoard(value,version) : value;
  if (!isRun(board)) return;
  // Old previews could contain a rare critter. Tiles already on the board
  // are kept, but everything joining from now on is a two or four.
  if (board.next > 4) board.next = 2;
  if (version !== 4 && board.zone !== 6) {
    board.lights = board.board.flatMap((n,i) => n && zoneGlows(board.zone,i) ? [i] : []);
  }
  return board;
}

function discoverBoard(j: Journal) {
  for (const value of j.run.board) if (value) j.sightings[form(value)] ||= 1;
}

export function openJournal(seed: number, read: () => string | null): Journal {
  const j: Journal = {
    version: 4, run: newRun(seed), parked: {}, xp: {}, sightings: {},
    best: 0, legacyBest: 0, effects: true, music: false, motion: true,
    learned: false, playing: false, cleared: 0,
  };
  try {
    const data = JSON.parse(read() ?? 'null');
    if (data) {
      j.sightings = counts(data.sightings);
      j.xp = counts(data.xp);
      j.effects = data.effects !== false;
      j.music = data.music === true;
      j.motion = data.motion !== false;
      j.learned = data.learned === true;
      j.playing = data.playing === true;
      if (count(data.cleared) <= zones.length) j.cleared = count(data.cleared);
      const old = ![2,3,j.version].includes(data.version);
      if (data.version === 2) migrateV2Growth(j.xp);
      j.best = old ? 0 : count(data.best);
      j.legacyBest = count(old ? data.best : data.legacyBest);
      const run = restoreBoard(old && data.run ? migratePreMapBoard(data.run, seed) : data.run,data.version);
      if (run) {
        j.run = run;
        if (old && (run.turns || j.legacyBest || j.cleared)) j.playing = j.learned = true;
        j.best = Math.max(j.best, run.score);
        j.cleared = Math.max(j.cleared, run.zone - Number(run.score < goalFor(run.zone)));
        if (count(data.otherZone) && data.otherZone <= zones.length) j.otherZone = data.otherZone;
      }
      for (const zone of Array.from({length: farthest(j)}, (_,i) => i + 1)) {
        for (const mode of ['adventure', 'challenge'] as const) {
          const id = key(zone, mode);
          const parked = data.parked?.[id];
          const board = restoreBoard(parked,data.version);
          if (board && board.zone === zone && board.mode === mode) {
            j.parked[id] = board;
            j.best = Math.max(j.best, board.score);
          }
        }
      }
    }
  } catch {
    // Storage may be unavailable in private browsing and standalone files.
  }
  discoverBoard(j);
  return j;
}

export function savedBoard(j: Journal, zone: number, mode = j.run.mode) {
  return j.run.zone === zone && mode === j.run.mode ? j.run : j.parked[key(zone, mode)];
}

// A title-screen Continue (including switching modes) restores the exact
// saved result. Only travelling to another stop starts a new attempt.
export function needsZoneRetry(j: Journal, zone: number, mode = j.run.mode) {
  return mode === j.run.mode && zone !== j.run.zone && savedBoard(j, zone, mode)?.phase === 'expired';
}

// Switching modes remembers the last board viewed in each one, even when a
// player returned to an earlier zone. Older saves can use the furthest visit.
export function resumeZone(j: Journal, mode: Run['mode']) {
  if (j.run.mode === mode) return j.playing ? j.run.zone : undefined;
  if (j.otherZone && savedBoard(j,j.otherZone,mode)) return j.otherZone;
  for (let zone = farthest(j); zone >= 1; zone--) {
    if (savedBoard(j,zone,mode)?.turns) return zone;
  }
  return undefined;
}

export function travel(j: Journal, zone: number, seed: number, mode = j.run.mode, restart = false) {
  if (!Number.isInteger(zone) || zone < 1 || zone > farthest(j)) return;
  const target = savedBoard(j, zone, mode);
  if (restart || target !== j.run) {
    const old = key(j.run.zone, j.run.mode);
    if (old !== key(zone, mode) && j.playing) {
      j.parked[old] = j.run;
      if (mode !== j.run.mode) j.otherZone = j.run.zone;
    }
    if (restart || !target || needsZoneRetry(j, zone, mode)) j.run = newRun(seed, zone, mode);
    else if (mode === j.run.mode && zone !== j.run.zone) j.run = reopenBoard(target);
    else j.run = target;
    delete j.parked[key(zone, mode)];
  }
  j.playing = j.learned = true;
  discoverBoard(j);
}

export function record(j: Journal, result: MoveResult) {
  const discoveries: number[] = [];
  const previousXp = j.xp;
  const { growth, evolved } = train(previousXp, result.merges);
  const before = j.run.score;
  j.xp = growth;
  for (const value of [j.run.next, ...result.merges.map(m => m.value)]) {
    const rank = form(value);
    if (!j.sightings[rank]) discoveries.push(rank);
    j.sightings[rank] = (j.sightings[rank] ?? 0) + 1;
  }
  j.run = result.run;
  j.best = Math.max(j.best, j.run.score);
  // Crossing is a board event, unlocking is a collection event. A restarted
  // route crosses again, but revisiting a finished board stays in free play.
  const goal = goalFor(j.run.zone);
  const crossed = before < goal && j.run.score >= goal;
  const destination = crossed && j.run.zone < zones.length ? j.run.zone + 1 : undefined;
  const unlocked = j.run.score >= goal && j.run.zone > j.cleared;
  if (unlocked) j.cleared = j.run.zone;
  j.playing = true;
  return { previousXp, discoveries, evolved: evolved.map(item => item.value), unlocked, destination, crossed };
}
