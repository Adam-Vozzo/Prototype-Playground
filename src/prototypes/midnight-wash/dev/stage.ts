import type { Sound } from '../audio/audio';
import type { CarLook } from '../cars/cars';
import type { Input } from '../core/input';
import { Rng } from '../core/rng';
import type { DriveInput, LegKind, PlaceId, TrafficKind, Weather } from '../core/types';
import type { Game } from '../game';
import { legSpec, Run } from '../run/run';
import { DECENT, Driver } from '../sim/driver';
import type { Sim } from '../sim/sim';
import type { Ui } from '../ui/ui';
import type { View } from '../view';
import { screen, type Screen } from './screens';

/** A repeatable situation to photograph. Opened with #/midnight-wash?qa; see scripts/midnight-wash/shots.mjs. */
export interface Stage {
  seed?: number; place?: PlaceId; next?: PlaceId[]; kind?: LegKind; clock?: number; weather?: Partial<Weather>; tunnels?: [number, number][]; length?: number;
  /** Where the car starts, and how it's driven for `run` seconds before the picture. */
  s?: number; d?: number; speed?: number; run?: number; input?: Partial<DriveInput>;
  /** Puts a rival this many metres ahead, duel on. */
  rival?: number; rivalId?: string;
  /** Traffic at [metres ahead, lane, kind]. Otherwise none, unless `traffic` is true. */
  cars?: [number, number, string][]; traffic?: boolean; /** Patrol cars among them have their sirens on. */ siren?: boolean;
  /** Camera in the car's road space: [s ahead, d, h] looking at [s, d, h]. Otherwise the chase camera. */
  eye?: [number, number, number]; look?: [number, number, number]; fov?: number;
  /** Which car you drive (cars/cars.ts), e.g. 'hachi' or { id: 'raijin', paint: [0.1, 0.2, 0.5] }. */
  car?: string | CarLook;
  /** How much of the car is left, 0–100, to see it knocked about. */
  body?: number;
  /** Show the rest area instead of the road, this many seconds into its camera drift. */
  park?: number;
  /** Hide the HUD and menus. */
  bare?: boolean;
  /** Open one of the game's screens with believable data (dev/screens.ts) instead of all the above. `touch`: as on a phone. */
  screen?: Screen; touch?: boolean;
}
interface Parts { game: Game; view: View; sound: Sound; ui: Ui; input: Input; tick(dt: number): void; size(): void }

const still: DriveInput = { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: false, lookBack: false };

const drivers = new WeakMap<Sim, Driver>();
/** Drives like a decent person: keeps its lane, brakes for corners, goes round traffic. Also used by headless tests. */
export function pilot(sim: Sim, over: Partial<DriveInput> = {}, wantD?: number): DriveInput {
  let D = drivers.get(sim); if (!D) drivers.set(sim, (D = new Driver(DECENT, new Rng(5))));
  D.wish = wantD ?? null; D.wishWeight = 4;
  return { ...still, ...D.step(sim.car, sim.seen(sim.car), 1 / 60, sim.rig), ...over };
}

export function install(p: Parts, signal: AbortSignal): void {
  const { game, view } = p;
  const api = {
    game, view, sound: p.sound, ui: p.ui, input: p.input, tick: p.tick, pilot, ready: true,
    /** Set a situation up and draw one frame of it. */
    stage(o: Stage): void {
      if (o.screen) { api.screen(o.screen, o); return; }
      const seed = o.seed ?? 7, weather: Weather = { rain: 0, wet: 0.35, fog: 0, ...o.weather };
      const run = new Run(seed), clock = o.clock ?? 150, place = o.place ?? 'bayshore';
      const first = legSpec('stage', seed, place, o.kind ?? 'cruise', clock, { weather, tunnels: o.tunnels ?? [], ...(o.length && { length: o.length }), ...(o.rival !== undefined && { rival: o.rivalId ?? 'test' }) });
      const next = (o.next ?? ['inner', 'coast']).map((q, i) => legSpec(`stage.${i}`, seed + 11 + i, q, 'cruise', clock + 48, { weather }));
      (run as { plan: Run['plan'] }).plan = { first, after: (id) => (id === 'stage' ? next : []) };
      game.use(run);
      const sim = game.sim, c = sim.car;
      c.s = o.s ?? 400; c.d = o.d ?? c.leg.lane(c.leg.spec.twoWay ? 0 : 1); c.vs = c.speed = o.speed ?? 45; c.vd = 0; c.yaw = 0;
      if (!o.traffic) { sim.quiet = true; sim.traffic.length = 0; }
      for (const [ahead, lane, kind] of o.cars ?? []) { const t = sim.put(ahead, lane, kind as TrafficKind); if (t && o.siren && kind === 'police') t.siren = true; }
      if (o.rival !== undefined) sim.race(o.rival);
      if (o.car) view.drive(typeof o.car === 'string' ? { id: o.car } : o.car);
      if (o.body !== undefined) c.body = o.body;
      game.go('drive'); view.fill();
      api.run(o.run ?? 0.5, o.input, o.d);
      if (o.eye) view.override = (cam) => {
        const a = c.leg.place(c.s + o.eye![0], o.eye![1], o.eye![2]) as number[], b = c.leg.place(c.s + (o.look?.[0] ?? 0), o.look?.[1] ?? c.d, o.look?.[2] ?? 0.7) as number[];
        cam.position.set(a[0]!, a[1]!, a[2]!); cam.up.set(0, 1, 0); cam.lookAt(b[0]!, b[1]!, b[2]!); cam.fov = o.fov ?? 45; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      };
      else view.override = null;
      view.park(o.park !== undefined); if (o.park !== undefined) for (let i = 0; i < 3; i++) view.update(o.park / 3, false);
      p.ui.root.style.visibility = o.bare ? 'hidden' : '';
      view.fill(); view.update(0, false); p.ui.hud(0); view.draw();
    },
    /** Drive on by `seconds` without drawing (the pilot steers unless `input` says otherwise). */
    run(seconds: number, input?: Partial<DriveInput>, d?: number): void {
      for (let t = 0; t < seconds - 1e-6; t += 1 / 60) {
        game.step(1 / 60, pilot(game.sim, input, d));
        view.update(1 / 60, false); p.ui.hud(1 / 60);
      }
    },
    /** Any screen, e.g. __mw.screen('reward'). */
    screen(name: Screen, o: { touch?: boolean } = {}): void { screen(p, name, o); },
    draw(): void { view.update(0, false); view.draw(); },
    size: p.size,
  };
  (window as unknown as { __mw?: typeof api }).__mw = api;
  signal.addEventListener('abort', () => { delete (window as unknown as { __mw?: typeof api }).__mw; });
}
