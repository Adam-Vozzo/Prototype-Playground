import type { Sound } from '../audio/audio';
import type { Input } from '../core/input';
import type { DriveInput, LegKind, PlaceId, Weather } from '../core/types';
import type { Game } from '../game';
import { legSpec, Run } from '../run/run';
import type { Sim } from '../sim/sim';
import type { Ui } from '../ui/ui';
import type { View } from '../view';

/** A repeatable situation to photograph. Opened with #/midnight-wash?qa; see scripts/midnight-wash/shots.mjs. */
export interface Stage {
  seed?: number; place?: PlaceId; next?: PlaceId[]; kind?: LegKind; clock?: number; weather?: Partial<Weather>; tunnels?: [number, number][]; length?: number;
  /** Where the car starts, and how it's driven for `run` seconds before the picture. */
  s?: number; d?: number; speed?: number; run?: number; input?: Partial<DriveInput>;
  /** Puts a rival this many metres ahead, duel on. */
  rival?: number; rivalId?: string;
  /** Traffic at [metres ahead, lane, kind]. Otherwise none, unless `traffic` is true. */
  cars?: [number, number, string][]; traffic?: boolean;
  /** Camera in the car's road space: [s ahead, d, h] looking at [s, d, h]. Otherwise the chase camera. */
  eye?: [number, number, number]; look?: [number, number, number]; fov?: number;
  /** Hide the HUD and menus. */
  bare?: boolean;
}
interface Parts { game: Game; view: View; sound: Sound; ui: Ui; input: Input; tick(dt: number): void; size(): void }

const still: DriveInput = { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: false, lookBack: false };

/** Drives like a decent person: keeps its lane, brakes for corners, goes round traffic. Also used by headless tests. */
export function pilot(sim: Sim, over: Partial<DriveInput> = {}, wantD?: number): DriveInput {
  const c = sim.car, L = c.leg, ahead = L.at(c.s + 10 + c.speed * 0.45);
  const lanes = L.spec.twoWay ? 1 : L.spec.lanes;
  let best = L.lane(0), cost = 1e9;
  for (let i = 0; i < lanes; i++) { const d = L.lane(i); let k = Math.abs(d - c.d) * 0.3; for (const t of sim.traffic) if (t.leg === L && Math.abs(t.d - d) < 2 && t.s > c.s - 3 && t.s < c.s + 100) k += (100 - (t.s - c.s)) * 0.1; if (k < cost) { cost = k; best = d; } }
  const goal = wantD ?? best;
  const steer = Math.max(-1, Math.min(1, ((goal - c.d) * 0.05 - c.yaw) * 2.6 + ahead.curv * c.speed * 0.9 / Math.min(1.15, (c.stats.grip * 1.25) / Math.max(c.speed, 9))));
  const limit = Math.sqrt((c.stats.grip * 0.9) / Math.max(1e-4, Math.abs(L.at(c.s + c.speed * 1.4).curv)));
  return { ...still, steer, throttle: c.speed < limit ? 1 : 0, brake: c.speed > limit * 1.08 ? 0.8 : 0, ...over };
}

export function install(p: Parts, signal: AbortSignal): void {
  const { game, view } = p;
  const api = {
    game, view, sound: p.sound, ui: p.ui, pilot, ready: true,
    /** Set a situation up and draw one frame of it. */
    stage(o: Stage): void {
      const seed = o.seed ?? 7, weather: Weather = { rain: 0, wet: 0.35, fog: 0, ...o.weather };
      const run = new Run(seed), clock = o.clock ?? 150, place = o.place ?? 'bayshore';
      const first = legSpec('stage', seed, place, o.kind ?? 'cruise', clock, { weather, tunnels: o.tunnels ?? [], ...(o.length && { length: o.length }), ...(o.rival !== undefined && { rival: o.rivalId ?? 'test' }) });
      const next = (o.next ?? ['inner', 'coast']).map((q, i) => legSpec(`stage.${i}`, seed + 11 + i, q, 'cruise', clock + 48, { weather }));
      (run as { plan: Run['plan'] }).plan = { first, after: (id) => (id === 'stage' ? next : []) };
      game.use(run);
      const sim = game.sim, c = sim.car;
      c.s = o.s ?? 400; c.d = o.d ?? c.leg.lane(c.leg.spec.twoWay ? 0 : 1); c.vs = c.speed = o.speed ?? 45; c.vd = 0; c.yaw = 0;
      if (!o.traffic) sim.traffic.length = 0;
      for (const [ahead, lane, kind] of o.cars ?? []) { sim.spawn(ahead); const t = sim.traffic[sim.traffic.length - 1]; if (t) { t.kind = kind as typeof t.kind; t.d = t.leg.lane(lane); } }
      if (sim.rival && o.rival !== undefined) { sim.rival.s = c.s + o.rival; sim.rival.vs = c.speed; sim.rival.waiting = false; sim.duel.on = true; }
      game.go('drive'); view.fill();
      api.run(o.run ?? 0.5, o.input, o.d, !o.traffic);
      if (o.eye) view.override = (cam) => {
        const a = c.leg.place(c.s + o.eye![0], o.eye![1], o.eye![2]) as number[], b = c.leg.place(c.s + (o.look?.[0] ?? 0), o.look?.[1] ?? c.d, o.look?.[2] ?? 0.7) as number[];
        cam.position.set(a[0]!, a[1]!, a[2]!); cam.up.set(0, 1, 0); cam.lookAt(b[0]!, b[1]!, b[2]!); cam.fov = o.fov ?? 45; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      };
      else view.override = null;
      p.ui.root.style.visibility = o.bare ? 'hidden' : '';
      view.fill(); view.update(0, false); p.ui.hud(0); view.draw();
    },
    /** Drive on by `seconds` without drawing (the pilot steers unless `input` says otherwise). */
    run(seconds: number, input?: Partial<DriveInput>, d?: number, empty = false): void {
      for (let t = 0; t < seconds - 1e-6; t += 1 / 60) {
        game.sim.advance(1 / 60, pilot(game.sim, input, d));
        if (empty) game.sim.traffic = game.sim.traffic.filter((c) => Math.abs(c.s - game.sim.car.s) < 300);
        view.update(1 / 60, false); p.ui.hud(1 / 60);
      }
    },
    draw(): void { view.update(0, false); view.draw(); },
    size: p.size,
  };
  (window as unknown as { __mw?: typeof api }).__mw = api;
  signal.addEventListener('abort', () => { delete (window as unknown as { __mw?: typeof api }).__mw; });
}
