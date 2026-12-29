import type { Cost, Save } from './game';

export const dayLength = 150;
export const projects = ['den', 'lanterns', 'dock'] as const;
export type Project = (typeof projects)[number];
export type Activity = 'rest' | 'watch' | 'fish' | 'pet' | 'build';

export const blueprints: Record<Project, { name: string; description: string; cost: Cost; x: number; z: number }> =
  {
    den: {
      name: 'Wolf den',
      description: 'Give the stray pup a home. He’ll follow the ranger and fetch berries.',
      cost: { wood: 6, stone: 2 },
      x: -6.48,
      z: -1.38,
    },
    lanterns: {
      name: 'Trail lanterns',
      description: 'Light the northern trail. The ranger can hunt for starlight after dark.',
      cost: { wood: 4, stone: 4 },
      x: 1.99,
      z: -9.25,
    },
    dock: {
      name: 'Fishing dock',
      description: 'Fish for trout on the frozen pond. A hot supper protects against a hit.',
      cost: { wood: 8, stone: 2 },
      x: 11,
      z: 0,
    },
  };
export const posts = [blueprints.lanterns, { x: -2.72, z: -16.18 }, { x: 2.75, z: -22.8 }, { x: -2.68, z: -27.6 }];
export const clues = [
  { at: 31, x: 1.15, z: -6.56, title: 'Pawprints in the snow', verb: 'Follow tracks' },
  { at: 182, x: -11.86, z: -6.45, title: 'Smoke beyond the hut', verb: 'Find smoke' },
  { at: 334, x: 12.8, z: -12.4, title: 'A star fell in the east', verb: 'Find star' },
] as const;

const visits = ['supper', 'shelter', 'sky', 'foray', 'fish', 'pet', 'morning', 'wander'] as const;
export function settlement() {
  return {
    sites: { den: 0, lanterns: 0, dock: 0 } as Record<Project, number>,
    priority: null as Project | null,
    builtOn: -1,
    visits: Object.fromEntries(visits.map((k) => [k, -1])) as Record<(typeof visits)[number], number>,
    found: 0,
    spotted: 0,
    fish: 0,
    caught: 0,
    fetches: 0,
    starlight: 0,
    lastFetch: 0,
    journal: [] as { day: number; text: string }[],
  };
}
export function readSettlement(data: unknown, elapsed: number) {
  const state = settlement();
  if (!data || typeof data !== 'object') return state;
  const raw = data as Partial<typeof state>;
  const number = (n: unknown, min = 0, max = 99999999) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.max(min, Math.min(max, Math.floor(n))) : min;
  const cycle = Math.floor(elapsed / dayLength);
  for (const p of projects) state.sites[p] = number(raw.sites?.[p], 0, 2);
  if (raw.priority && projects.includes(raw.priority) && state.sites[raw.priority] < 2)
    state.priority = raw.priority;
  for (const k of visits) state.visits[k] = number(raw.visits?.[k], -1, cycle);
  for (const k of ['fish', 'caught', 'fetches', 'starlight'] as const) state[k] = number(raw[k]);
  state.found = number(raw.found, 0, clues.length);
  state.spotted = number(raw.spotted, state.found, clues.length);
  state.builtOn = number(raw.builtOn, -1, cycle);
  state.lastFetch = number(raw.lastFetch, 0, elapsed);
  if (Array.isArray(raw.journal))
    state.journal = raw.journal
      .slice(-20)
      .flatMap((e) =>
        e && typeof e.text === 'string' ? [{ day: number(e.day, 1), text: e.text.slice(0, 128) }] : [],
      );
  return state;
}
export function record(s: Save, text: string) {
  s.camp.journal.push({ day: s.day, text });
  if (s.camp.journal.length > 20) s.camp.journal.shift();
}
export function nextProject(s: Save) {
  return s.camp.priority ?? projects.find((p) => s.camp.sites[p] < 2);
}
export function nearbyClue(s: Save) {
  const clue = clues[s.camp.found];
  return !s.realm && clue && s.elapsed >= clue.at ? clue : undefined;
}
export function climate(elapsed: number) {
  const cycle = Math.floor(elapsed / dayLength);
  const time = elapsed % dayLength;
  const front = [64, 34, 77, 51][cycle % 4];
  const blizzard = Math.max(0, Math.min(1, (time - front + 8) / 8, (front + 21 - time) / 9));
  const aurora = Math.max(0, Math.min(1, (time - 94) / 9, (135 - time) / 10));
  const part =
    time < 18
      ? 'Dawn'
      : time < dayLength / 4
        ? 'Morning'
        : time < 82
          ? 'Afternoon'
          : time < 98
            ? 'Dusk'
            : time < 133
              ? 'Night'
              : 'First light';
  return { cycle, time, blizzard, aurora, part };
}

// Share the same squall intensity between the atmosphere and the weather readout.
export function conditions(elapsed: number, realm: number) {
  const day = climate(elapsed);
  const front = Math.max(0, Math.min(1, (-Math.cos((day.time / dayLength) * Math.PI * 4) - 0.35) / 0.65));
  const storm = realm === 0 ? day.blizzard : front * front * (3 - 2 * front);
  const weather = storm > 0.65 ? 'Snowstorm' : storm > 0.14 ? 'Heavy snow' : 'Light snow';
  return { ...day, storm, weather };
}
