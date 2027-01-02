import type { Input } from '../core/input';
import { follow, Leg } from '../core/leg';
import type { LegKind, LegSpec, PlaceId } from '../core/types';
import type { Game } from '../game';
import { CLOCK, legSpec } from '../run/night';
import { partById, PRICE } from '../run/parts';
import { Run, type Trail } from '../run/run';
import { rivalById } from '../run/rivals';
import { CARS, tidy } from '../run/save';
import type { Ui } from '../ui/ui';
import type { View } from '../view';

export const SCREENS = ['title', 'title-new', 'title-kept', 'goal', 'lead', 'won', 'lost', 'crash', 'upgrades', 'garage', 'garage-locked', 'garage-skin', 'garage-many', 'cars', 'shrine', 'shrine-short', 'shrine-full', 'shrine-come', 'shrine-won', 'choose', 'people', 'nights', 'cue', 'hint-fork', 'hint-duel', 'drive', 'stakes', 'flash', 'duel', 'boss', 'fork', 'fork-far', 'fork-boss', 'fork-duel', 'near', 'cargo', 'delivered', 'free', 'handbrake', 'parcel', 'parcel-rider', 'parcel-out', 'law', 'law-hot', 'law-away', 'reward', 'reward-set', 'reward-most', 'parking', 'parking-set', 'row-full', 'row-duel', 'row-0', 'pause', 'pause-full', 'settings', 'settings-pause', 'wrecked', 'beaten', 'sunrise', 'morning'] as const;
export type Screen = (typeof SCREENS)[number];
interface Parts { game: Game; ui: Ui; view: View; input: Input; tick(dt: number): void }

const PLAYED = {
  v: 2, cred: 186, spent: 415, charms: 14, skins: { hachi: [6] }, ups: { body: 2, tank: 1, cash: 1, part: 2, near: 1 }, nights: 9, dawns: 1, delivered: 2, km: 214, nearBest: 11, car: 'hachi', cars: ['hachi', 'raijin', 'suisei'], paint: { hachi: 1 }, glove: 'dice', found: ['dice', 'coffee', 'radiator', 'cams', 'towbar', 'whistle'], taught: ['go', 'near', 'boost', 'slide', 'heat', 'fork', 'duel', 'cargo', 'law'],
  met: { aoi: { met: 4, beaten: 3, lost: 1 }, ogawa: { met: 2, beaten: 2, lost: 0 }, koto: { met: 3, beaten: 1, lost: 1 }, morita: { met: 1, beaten: 1, lost: 0 }, kuroda: { met: 5, beaten: 3, lost: 2 }, yagi: { met: 3, beaten: 1, lost: 2 }, shirakawa: { met: 1, beaten: 1, lost: 0 }, rin: { met: 2, beaten: 1, lost: 1 }, ran: { met: 1, beaten: 0, lost: 1 }, tetsu: { met: 1, beaten: 0, lost: 0 } },
  best: [{ seed: 48213, km: 33.4, legs: 12, minutes: 480, dawn: true, car: 'hachi', beaten: ['aoi', 'koto', 'kuroda', 'yagi', 'shirakawa'], near: 11, how: 'dawn' }, { seed: 7710, km: 24.8, legs: 8, minutes: 311, dawn: false, car: 'hachi', beaten: ['ogawa', 'kuroda'], near: 7, how: 'boss', by: 'yagi' }, { seed: 1996, km: 17.2, legs: 6, minutes: 226, dawn: false, car: 'hachi', beaten: ['kuroda', 'aoi'], near: 6, how: 'wrecked' }],
};

/** As many parts as a car can hold. */
const FULL = ['wired', 'whistle', 'soft', 'pendulum', 'gold', 'dice', 'starmap', 'lighthouse'];
/** Opens any screen with data you might really have. Nothing here is saved. */
export function screen(p: Parts, name: Screen, o: { touch?: boolean; /** Forks: metres of road left. */ left?: number; /** Minutes after 21:00, and the weather, if not the screen's own. */ clock?: number; weather?: LegSpec['weather']; /** How fast you come at the parcel, and what shape it's in by the end. */ speed?: number; health?: number; /** The shrine: seconds into the drive up, and who comes out. */ at?: number; who?: string } = {}): void {
  const { game, ui, view, input } = p; game.keep = () => {}; game.tonight = () => {}; Object.assign(game.save, tidy(name === 'title-new' || name === 'cue' ? null : PLAYED)); game.news = { cars: [], skins: [], best: false, first: false }; if (name.startsWith('hint') || name === 'flash') game.save.taught = ['go', 'near', 'boost', 'heat'];
  if (o.touch !== undefined || matchMedia('(max-width: 900px)').matches) input.mode = (o.touch ?? true) ? 'touch' : 'keys';
  ui.still = true; if (game.phase !== 'title') view.override = null; ui.root.style.visibility = '';
  const road = (n: number, place: PlaceId, kind: LegKind, rival?: string, over: Partial<LegSpec> = {}): Run => {
    const id = '0' + '.0'.repeat(n - 1), run = new Run(7, { car: 'hachi' }), wet = { rain: 0, wet: 0.45, fog: 0 };
    const first = legSpec(id, 21, place, kind, o.clock ?? CLOCK[n - 1]!, { weather: o.weather ?? wet, ...(rival && { rival }), ...over });
    const next = [legSpec(`${id}.0`, 31, 'inner', 'duel', CLOCK[n]!, { rival: 'koto', weather: { rain: 0.8, wet: 1, fog: 0 } }), legSpec(`${id}.1`, 32, 'touge', 'courier', CLOCK[n]!, { weather: { rain: 0, wet: 0.4, fog: 0.6 } })];
    run.plan = { first, after: (x) => (x === id ? next : []) }; run.cash = 23400; for (const q of ['stroke', 'whistle', 'dice', 'soft', 'stetho']) run.parts.push(q); return run;
  };
  const go = (run: Run, s: number, seconds: number, speed = 46, before: () => void = () => {}): void => {
    game.use(run); const c = game.sim.car; c.s = s; c.vs = c.speed = speed; c.nerve = 68; c.heat = 46; c.body = 81; game.go('drive'); before(); view.fill();
    for (let t = 0; t < seconds; t += 1 / 60) p.tick(1 / 60);
  };
  const meet = (ahead: number, on: boolean): void => { const { sim } = game; let n = 0; while (!sim.rival && n++ < 200) sim.advance(1 / 60, { steer: 0, throttle: 0.6, brake: 0, slide: false, boost: false, flash: false, lookBack: false }); const r = sim.rival; if (r) { r.leg = sim.car.leg; r.s = sim.car.s + ahead; r.vs = sim.car.vs; } if (on && sim.rival) sim.advance(1 / 60, { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: true, lookBack: false }); for (const e of sim.events) if (e.t === 'duel') game.run.handle(sim, e); };
  const night = (upto: number, marks: (Trail['mark'] | null)[]): Run => {
    const run = new Run(48213, { car: 'hachi' }); let leg = new Leg(run.night.first, { x: 0, y: 0, z: 0, heading: 0 });
    for (let i = 0; i < upto; i++) { const pts: [number, number][] = []; for (let j = 0; j < leg.count; j += 12) pts.push([leg.data[j * 8]!, leg.data[j * 8 + 2]!]); run.trail.push({ spec: leg.spec, pts, ...(marks[i] && { mark: marks[i]! }) }); const a = run.night.after(leg.spec.id); if (!a.length) break; follow(leg, a, () => undefined); const want = leg.next.findIndex((n) => (marks[i + 1] === 'rest' ? n.spec.kind === 'parking' : marks[i + 1] === 'win' || marks[i + 1] === 'lose' ? !!n.spec.rival : !n.spec.rival)); leg = leg.next[Math.max(0, want)]!; }
    for (const t of run.trail) if (t.mark === 'win' && t.spec.rival) run.beaten.push(t.spec.rival);
    run.km = upto * 2.7; run.near = upto * 5; run.bestChain = 9; run.earned = upto * 6200; run.legsDone = upto; run.parts.push('radiator', 'soft', 'dice', 'stetho', 'tape', name.startsWith('sunrise') || name === 'morning' ? 'lacquer' : 'towbar'); return run; // a tow bar on the way home would steal the scene
  };
  const over = (run: Run, clock: number, phase: 'over' | 'dawn'): void => { const keep = game.go.bind(game); game.use(run); run.trail.pop(); run.clock = clock; const L = game.sim; L.car.s = 500; L.car.vs = L.car.speed = 30; keep(phase); view.fill(); view.update(0, false); ui.phase(); /* again, now there's a road to photograph the car on */ };
  if (name !== 'title-kept') game.kept = null; input.touch.brake.down = input.touch.hand = false;
  switch (name) {
    case 'title-kept': { const r = new Run(48213, { car: 'hachi' }); game.use(r); game.kept = r.pack(game.sim); game.attract(); view.fill(); for (let t = 0; t < 2; t += 1 / 60) p.tick(1 / 60); break; }
    case 'goal': game.save.taught = []; go(new Run(1996, { car: 'hachi', first: true }), 40, 0.8, 25); break;
    case 'lead': case 'won': case 'lost': {
      go(road(6, 'bayshore', 'duel', 'rin'), 500, 1.2, 46, () => { meet(name === 'lost' ? 34 : -30, true); game.sim.quiet = true; game.sim.traffic.length = 0; }); const D = game.sim.duel; D.you = 74; D.them = 41;
      if (name !== 'lead') { D.time = 20; if (name === 'won') D.them = 0; else D.you = 0; } for (let i = 0; i < 40; i++) p.tick(1 / 60); break;
    }
    case 'crash': go(road(6, 'bayshore', 'cruise'), 500, 0.4, 50, () => { const S = game.sim; S.traffic.length = 0; S.car.d = S.car.leg.lane(1); S.car.body = 4; S.put(16, 1, 'truck'); }); for (let i = 0; i < 100; i++) p.tick(1 / 60); break;
    case 'title': case 'title-new': game.attract(); view.fill(); for (let t = 0; t < 2; t += 1 / 60) p.tick(1 / 60); break;
    case 'upgrades': case 'choose': case 'garage-many': case 'cars': case 'garage': case 'garage-locked': case 'garage-skin': case 'people': case 'nights': { if (name === 'garage-many' || name === 'cars') game.save.cars = CARS.filter((_, i) => i !== 1 && i % 5 !== 3).map((c) => c.id); game.attract(); game.go('garage'); const q = (s: string): void => ui.root.querySelector<HTMLElement>(s)?.click(); q(name === 'upgrades' ? '#mw-tab-ups' : '#mw-tab-car'); if (name === 'garage-locked') q('[data-car=kitsune]'); if (name === 'cars') q('[data-id=all]'); if (name === 'garage-skin') { game.save.paint.raijin = 0; q('[data-car=raijin]'); q('[data-p="6"]'); } if (name === 'choose') q('[data-id=pick]'); if (name === 'people' || name === 'nights') q(`#mw-tab-${name}`); if (name === 'people') q('[data-w=yagi]'); p.tick(1 / 60); break; }
    case 'shrine': case 'shrine-short': case 'shrine-full': case 'shrine-come': case 'shrine-won': {
      game.attract(); game.save.charms = name === 'shrine-short' ? 6 : 31; if (name === 'shrine') game.save.cars = ['hachi', 'raijin', 'suisei']; if (name === 'shrine-short') game.save.cars.push('tatsu', 'mame', 'shiro', 'oni', 'kuma', 'tento'); if (name === 'shrine-full') game.save.cars = CARS.map((c) => c.id);
      const films = game.films; game.films = name === 'shrine-come' || name === 'shrine-won'; if (game.films) ui.still = false; game.go('shrine'); game.films = films; const V = game.visit!; if (name === 'shrine-come') { for (let t = 0; t < (o.at ?? 1.2); t += 1 / 60) p.tick(1 / 60); break; } V.skip(); for (let i = 0; i < 90; i++) p.tick(1 / 60);
      if (name === 'shrine-won') { const who = o.who ?? 'oni'; game.save.cars = CARS.filter((c) => !c.box || c.id !== who).map((c) => c.id); ui.root.querySelector<HTMLElement>('.mw-shrine-door .mw-b')?.click(); game.save.cars = ['hachi', who]; game.save.charms = o.health ?? 31; for (let t = 0; t < 2; t += 1 / 60) p.tick(1 / 60); } break; // it stops at the door till its car's been fetched: tick on from there
    }
    case 'cue': { const r = road(1, 'bayshore', 'cruise'); r.parts.length = 0; r.cash = 3000; go(r, 200, 1.4, 30, () => { game.sim.car.body = game.sim.car.stats.bodyMax; }); ui.hudBox.reset(); ui.hud(1 / 60); break; }
    // The most a car can hold, over the palest sky there is and in a duel; and none.
    case 'row-full': case 'row-duel': case 'row-0': { const r = road(5, 'bayshore', name === 'row-duel' ? 'duel' : 'cruise', name === 'row-duel' ? 'aoi' : undefined); r.parts = name === 'row-0' ? [] : [...FULL]; go(r, 700, 1.5, 46, () => { if (name === 'row-duel') meet(-9, true); }); break; }
    case 'drive': go(road(5, 'bayshore', 'cruise'), 700, 2.5); break;
    case 'stakes': go(road(6, 'inner', 'duel', 'koto'), 200, 2.6, 34); break;
    case 'flash': go(road(6, 'coast', 'duel', 'rin'), 200, 1.2, 36, () => meet(42, false)); break;
    case 'hint-duel': go(road(6, 'coast', 'duel', 'rin'), 400, 1.9, 40, () => meet(30, true)); break;
    case 'duel': go(road(6, 'bayshore', 'duel', 'aoi'), 500, 1.5, 46, () => meet(-9, true)); game.sim.duel.you = 74; game.sim.duel.them = 41; for (let i = 0; i < 25; i++) p.tick(1 / 60); break;
    case 'boss': go(road(8, 'touge', 'boss', 'yagi'), 500, 1, 26, () => meet(16, true)); game.sim.duel.you = 26; game.sim.duel.round = 2; for (let i = 0; i < 25; i++) p.tick(1 / 60); break;
    case 'hint-fork': case 'fork': case 'fork-far': case 'fork-boss': {
      const r = road(name === 'fork-boss' ? 7 : 5, 'bayshore', 'cruise'), two = r.plan.after(r.plan.first.id); if (name === 'fork-boss') two.splice(0, 2, { ...two[0]!, place: 'coast', kind: 'boss', rival: 'yagi' }, { ...two[1]!, kind: 'parking' });
      go(r, r.plan.first.length - (o.left ?? (name === 'fork-far' || name === 'fork-boss' ? 540 : 330)) - 42, 0.9); break;
    }
    case 'fork-duel': { const r = road(6, 'bayshore', 'duel', 'aoi'); go(r, 700, 0.1, 46, () => { meet(24, true); const c = game.sim.car, f = game.sim.rival; c.s = r.plan.first.length - (o.left ?? 330) - 42; if (f) f.s = c.s + 24; }); for (let i = 0; i < 48; i++) p.tick(1 / 60); break; }
    case 'near': go(road(5, 'bayshore', 'cruise'), 700, 0.6, 50); game.run.said.push({ t: 'cash', n: 245, why: 'near' }, { t: 'cash', n: 290, why: 'near' }); game.sim.car.draft = 0.8; game.sim.events.push({ t: 'near', power: 0.8, id: 3, side: 1, chain: 4 }); ui.hud(1 / 60); break;
    case 'cargo': go(road(5, 'coast', 'courier'), 60, 2, 36); break;
    case 'parcel': case 'parcel-rider': go(road(5, 'coast', 'courier'), 62, 0.05, o.speed ?? 36, () => { game.sim.traffic.length = 0; }); view.rides(name === 'parcel-rider'); break;
    case 'parcel-out': { const r = road(5, 'bayshore', 'courier'); go(r, r.plan.first.length - 20, 0.05, o.speed ?? 36, () => { game.sim.traffic.length = 0; Object.assign(game.sim.cargo, { on: true, health: o.health ?? 100 }); game.sim.pickup = null; }); break; }
    case 'law': case 'law-hot': case 'law-away': go(road(6, 'inner', 'patrol'), 300, 1.2, 44, () => { game.sim['police'].step = () => {}; }); Object.assign(game.sim.law, { on: true, chasing: 1, gap: 22, caught: name === 'law-hot' ? 70 : 46, lost: name === 'law-away' ? 0.35 : 0 }); for (let i = 0; i < 40; i++) { if (name !== 'law-away') game.sim.law.caught += 0.15; ui.hud(1 / 60); } break;
    case 'free': go(road(5, 'bayshore', 'cruise'), 700, 1, 46); game.sim.rig.treat(3, 'near'); for (let i = 0; i < 60; i++) p.tick(1 / 60); break;
    case 'handbrake': go(road(5, 'bayshore', 'cruise'), 700, 1, 46); input.touch.brake.down = input.touch.hand = true; for (let i = 0; i < 25; i++) p.tick(1 / 60); break;
    case 'delivered': { go(road(5, 'bayshore', 'courier'), 400, 0.5, 46); game.run.said.push({ t: 'delivered', n: 18000, health: o.health ?? 100 }); game.sim.events.push({ t: 'parcel', in: false, health: o.health ?? 100 } as never); ui.hud(1 / 60); break; }
    // One that just goes on, one that trades one thing for another, one on the same number; then three that break a set; then the wordiest there is.
    case 'reward': case 'reward-set': case 'reward-most': {
      const r = road(6, 'bayshore', 'duel', 'aoi'), set = name === 'reward-set'; if (set) r.parts = ['whistle', 'dice', 'soft', 'stroke']; if (name === 'reward-most') r.parts = ['paper', 'grindrail', 'retread', 'whistle'];
      go(r, 500, 0.3); r.reward = { rival: rivalById('aoi'), bonus: 0, theirs: (set ? ['monsoon', 'echobox', 'icebox'] : name === 'reward-most' ? ['dodgem', 'pendulum', 'bald'] : ['lacquer', 'screamer', 'ribbed']).map((x) => partById(x)!), yours: null, cash: 0 }; game.go('reward'); break;
    }
    case 'parking': case 'parking-set': {
      const r = road(7, 'inner', 'parking', undefined, { length: 1100 }), set = name === 'parking-set'; if (set) r.parts = ['whistle', 'dice', 'soft', 'stroke']; go(r, 380, 0.05); r.cash = 33400; if (game.phase !== 'parking') game.go('parking');
      (set ? ['monsoon', 'lacquer', 'icebox'] : ['lacquer', 'screamer', 'ribbed']).forEach((x, i) => { const p = partById(x)!; r.shop!.parts[i] = { part: p, price: PRICE[p.tier], sold: false }; }); game.go('parking'); p.tick(1 / 60); break;
    }
    case 'pause': case 'pause-full': case 'settings-pause': { const r = road(5, 'bayshore', 'cruise'); if (name === 'pause-full') r.parts = [...FULL]; go(r, 700, 0.6); game.kept = game.run.pack(game.sim); ui.peek('pause'); if (name === 'settings-pause') ui.root.querySelectorAll<HTMLElement>('.mw-pausing .mw-item')[1]!.click(); break; }
    case 'settings': game.attract(); view.fill(); ui.peek('settings'); break;
    case 'wrecked': { const r = night(6, [null, 'win', 'rest', 'win', 'cargo', null]); r.ended = { how: 'wrecked', at: '', blow: { what: 'Head-on with a taxi', speed: 41 } }; game.save.cred = 96; over(r, 238, 'over'); break; }
    case 'beaten': { const r = night(8, [null, 'win', 'rest', 'win', 'cargo', 'win', 'win', 'lose']); r.ended = { how: 'boss', by: rivalById('yagi'), at: '' }; over(r, 344, 'over'); break; }
    case 'sunrise': case 'morning': {
      const r = night(13, [null, 'win', 'rest', 'win', 'cargo', 'win', 'rest', 'win', 'win', 'caught', 'win', 'win']); r.ended = { how: 'dawn', at: '' };
      game.news.first = name !== 'morning'; const last = legSpec('0' + '.0'.repeat(12), 5, 'coast', 'cruise', 480, { length: 6000 }); r.plan = { first: last, after: () => [] };
      over(r, 480, 'dawn'); game.sim.car.s = 900; view.fill(); for (let i = 0; i < 30; i++) p.tick(1 / 60);
      const next = (): void => ui.root.querySelector<HTMLElement>('.mw-dawn-on')?.click(); if (name === 'morning') next(); break;
    }
  }
  view.fill(); view.update(0, false); view.draw();
}
