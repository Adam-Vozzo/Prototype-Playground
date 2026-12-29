import type { State } from './roam.ts';
import { note } from './echo.ts';
import { climate, front, seasonLength, seasonAt, stormCount, type Weather } from './seasons.ts';

export type Chore = 'sow' | 'harvest' | 'stock' | 'warm';
export interface Farm {
  epoch: number;
  job: Chore | null;
  planted: boolean;
  growth: number;
  food: number;
  wood: number;
  fire: number;
  served: number;
  sheltered: number;
  lastWinter: number;
  harvests: number;
  winters: number;
}

export function farmstead(raw?: Farm, time = 0): Farm {
  const limit = (v: number | undefined, max: number, fallback = 0) =>
    v !== undefined && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : fallback;
  return {
    epoch: limit(raw?.epoch, time, time),
    job: raw?.job && ['sow', 'harvest', 'stock', 'warm'].includes(raw.job) ? raw.job : null,
    planted: !!raw?.planted,
    growth: raw?.planted ? limit(raw?.growth, 1) : 0,
    food: Math.floor(limit(raw?.food, 12)),
    wood: Math.floor(limit(raw?.wood, 8)),
    fire: limit(raw?.fire, 380),
    served: Math.floor(limit(raw?.served, stormCount)),
    sheltered: Math.floor(limit(raw?.sheltered, stormCount)),
    lastWinter: Math.floor(limit(raw?.lastWinter, stormCount)),
    harvests: Math.floor(limit(raw?.harvests, 1e7)),
    winters: Math.floor(limit(raw?.winters, 1e7)),
  };
}
export const cropReady = (s: State) => !!s.farm?.planted && s.farm.growth >= 1;
export const hardy = (s: State) => s.parts.includes('frost');
export const canPlant = (s: State, c = climate(s)) =>
  !!s.home?.built.includes('garden') && !s.farm?.planted && (c.season !== 'winter' || hardy(s));
export const cropYield = (s: State) => (s.parts.includes('fen') ? 6 : 4);
export const logsPerCut = (s: State) => (s.parts.includes('crag') ? 4 : 2);
export const berryYield = { autumn: 3, winter: 1, spring: 2, summer: 4 };
export function reserves(s: State, c = climate(s)) {
  const f = s.farm!;
  const due = c.storm >= 0 ? c.storm : c.nextStorm >= 0 ? c.nextStorm : stormCount;
  const count =
    c.season === 'winter' || c.season === 'autumn' ? stormCount - Math.max(f.served, due) : stormCount;
  // Even after the last storm a deliberate provisioning run can fill the
  // caravan crate. Keep its cost separate from the storm count on the HUD.
  const freight =
    s.home?.drive === 'prepare' && s.opening?.tasks.includes('relay') && !s.opening.tasks.includes('freight');
  if (!count && freight) return { food: 2, wood: 1, ready: 0, count, full: f.food >= 2 && f.wood >= 1 };
  const ready = Math.min(Math.floor(f.food / 2), f.wood, count);
  return { food: 2 * count, wood: count, ready, count, full: ready >= count };
}
export function coldFront(s: State, c = climate(s)) {
  if (c.season !== 'winter' && c.season !== 'autumn') return -1;
  // Allow for a detour via the footrope, its slower crossing and a stop along the way.
  const homeward = s.z < 4 ? Math.hypot(s.x - 2, s.z - 3) + 111 : Math.hypot(s.x, s.z - 102);
  const depart = Math.min(229, Math.max(54, homeward * 0.71 + (s.z < 4 ? 37 : 25)));
  const id =
    c.storm >= 0
      ? c.untilCalm >= 10
        ? c.storm
        : -1
      : c.untilStorm <= (s.farm!.job === 'warm' ? 229 : depart)
        ? c.nextStorm
        : -1;
  return id >= s.farm!.served ? id : -1;
}
export function canCook(s: State, c = climate(s)) {
  return coldFront(s, c) >= 0 && s.farm!.food >= 2 && s.farm!.wood > 0;
}
export function cropRate(s: State, c = climate(s)) {
  if (c.season === 'winter') return hardy(s) ? 1 / 330 : 0;
  return ((c.season === 'spring' ? 1.3 : c.season === 'summer' ? 1.13 : 1) * (1 + 0.85 * c.rain)) / 217;
}
export function updateFarm(s: State, dt: number, c: Weather) {
  const f = s.farm!;
  f.fire = Math.max(0, f.fire - dt);
  if (f.planted && f.growth < 1) f.growth = Math.min(1, f.growth + cropRate(s, c) * dt);
  if (seasonAt(s) !== Math.floor(Math.max(0, s.time - f.epoch - dt) / seasonLength)) {
    let text: string;
    if (c.season === 'spring') {
      f.winters++;
      f.lastWinter = f.sheltered;
      f.fire = 0;
      text = 'Spring thaw · ' + f.sheltered + ' of ' + stormCount + ' storms kept warm';
      note(
        s,
        'First thaw · Year ' + c.year,
        'We kept warm through ' + f.sheltered + ' of ' + stormCount + ' storms. Rain has softened the soil.',
      );
    } else if (c.season === 'winter') {
      text = 'Winter · Ready for ' + (reserves(s, c).ready + f.sheltered) + ' of ' + stormCount + ' storms';
      note(
        s,
        'First snow · Year ' + c.year,
        'Frost has taken most of the berries. We have ' +
          f.food +
          ' meals and ' +
          f.wood +
          ' firewood at home.',
      );
    } else if (c.season === 'summer') {
      text = 'Summer · Berry bushes are heavy with fruit';
    } else {
      text = 'Autumn · Time to put food by';
      f.served = 0;
      f.sheltered = 0;
    }
    return text;
  }
  if (
    c.storm >= 0 &&
    c.untilCalm + dt > front(s.seed, c.year - 1, c.storm).end - front(s.seed, c.year - 1, c.storm).start
  )
    return f.fire > 0
      ? 'Snowstorm · Warm from the hearth'
      : s.worn.includes('frost')
        ? 'Snowstorm · Wool keeps the wind out'
        : 'Snowstorm · The cold drains energy';
}
export function storeBatch(s: State, c = climate(s)) {
  const f = s.farm!,
    need = reserves(s, c);
  // Leave a berry for the walk back out. A half-filled rack can also be topped up.
  const wood = Math.min(s.bag.wood, Math.max(0, Math.ceil((need.wood - f.wood) / logsPerCut(s))));
  const per = s.home!.built.includes('smoker') ? 3 : 1;
  const fruit = Math.max(
    0,
    Math.min(Math.floor((s.bag.berries - 1) / 2), Math.ceil((need.food - f.food) / per)),
  );
  return { wood, fruit, food: fruit * per, logs: wood * logsPerCut(s) };
}
export function finishChore(s: State, job: Chore, c = climate(s)) {
  const f = s.farm!;
  if (job === 'sow' && canPlant(s, c)) {
    f.planted = true;
    f.growth = 0;
    return hardy(s) ? 'Snowroot planted · Grows through winter' : 'Turnips planted · Rain speeds growth';
  }
  if (job === 'harvest' && cropReady(s) && f.food < 12) {
    const harvest = Math.min(cropYield(s), 12 - f.food);
    f.food += harvest;
    f.harvests++;
    f.planted = false;
    f.growth = 0;
    if (f.harvests === 1) note(s, 'First harvest', 'We put ' + harvest + ' meals away for the snow.');
    return 'Harvest · +' + harvest + ' meals at home';
  }
  if (job === 'stock') {
    const { wood, fruit, food, logs } = storeBatch(s, c);
    s.bag.wood -= wood;
    s.bag.berries -= fruit * 2;
    f.food += food;
    f.wood += logs;
    if (food || logs)
      return [food ? '+' + food + ' meals' : '', logs ? '+' + logs + ' firewood' : '']
        .filter(Boolean)
        .join(' · ');
  }
  if (job === 'warm' && canCook(s, c)) {
    const id = coldFront(s, c);
    f.food -= 2;
    f.wood--;
    f.fire =
      front(s.seed, c.year - 1, id).end - seasonLength * ((c.season === 'winter' ? 1 : 0) + c.progress);
    f.served = id + 1;
    f.sheltered++;
    return 'Hot stew · Warm until the storm passes';
  }
  return '';
}

export function planChore(s: State, c: Weather, nearby: boolean): Chore | 'wood' | 'berries' | null {
  const f = s.farm!,
    h = s.home!,
    req = reserves(s, c),
    asked = h.drive === 'prepare';
  if (canCook(s, c)) return 'warm';
  if (!asked && !h.built.length && c.season === 'autumn' && c.progress < 0.6) return null;
  if (req.full) return null;
  const cold = c.season === 'winter',
    autumn = c.season === 'autumn';
  const urgent = asked || cold || (autumn && c.progress > 0.53);
  const reserve = storeBatch(s, c);
  const beds = h.built.includes('garden');
  const growing = f.planted && cropRate(s, c) > 0;
  const roots = f.food < req.food;
  if (roots && cropReady(s) && (nearby || urgent)) return 'harvest';
  if (roots && canPlant(s, c) && (nearby || asked || autumn || c.season === 'spring')) return 'sow';
  const spareTime = (!autumn || c.progress < 0.75) && !cold;
  if (!urgent && !(autumn && c.progress > 0.16) && !(nearby && c.season === 'summer')) return null;
  const wantFruit = roots && (!beds || !growing || !spareTime || asked);
  if (
    (reserve.wood || (reserve.fruit && wantFruit)) &&
    (nearby || (reserve.logs + f.wood >= req.wood && reserve.wood) || (wantFruit && reserve.fruit >= 2))
  )
    return 'stock';
  if (f.wood < req.wood && f.wood + reserve.logs < req.wood && urgent) return 'wood';
  if (wantFruit && urgent) {
    if (reserve.fruit) return 'stock';
    return 'berries';
  }
  if (urgent && reserve.wood) return 'stock';
  return null;
}
