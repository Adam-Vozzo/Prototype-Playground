import * as T from 'three';
import type { Valley } from './roam';
import { patina } from './crossing-craft';
import { riverCut } from './crossing-river';
import { ropeMill } from './crossing-mill';
import { crossings } from './crossing-routes';
import { passengers } from './crossing-actors';
import { procession } from './procession';
import type { Traffic } from './freight';

export function crossingSet(v: Valley) {
  const root = new T.Group(),
    texture = patina(v.s.seed);
  const gorge = riverCut(root, texture),
    mill = ropeMill(root, texture),
    cast = passengers(root),
    trade = procession(root, v, cast.focus),
    routes = crossings(root, texture, v);
  // Picking uses the same site records as the task list. Water, foam and
  // banks are intentionally absent, and nested groups are only tested once.
  const sites = new Map(v.sites.filter((p) => p.place).map((p) => [p.place, p]));
  const candidates: T.Object3D[] = [];
  const moving: T.Object3D[] = [];
  root.traverse((obj) => {
    if (!obj.userData.place) return;
    obj.userData.site = sites.get(obj.userData.place);
    if (obj.userData.landing) moving.push(obj);
    for (let p = obj.parent; p; p = p.parent) if (p.userData.place) return;
    candidates.push(obj);
  });
  let last = v.s.time,
    phase = 0,
    first = true;
  let door = 0,
    gate = 0,
    walk = 0,
    signal = 0,
    arrival = 0;
  function update(reduced: boolean, traffic?: Traffic) {
    const { s } = v,
      o = s.opening;
    if (!o) return;
    for (const piece of moving) {
      const { place, landing } = piece.userData;
      const arrived = o.convoy === 1;
      const target = landing === 'flock' ? (o.choice === 'lift' ? 'finalLift' : 'finalFerry') : landing;
      piece.userData.site = sites.get(arrived ? target : place);
    }
    const dt = Math.max(0, s.time - last);
    const t = reduced ? 0 : s.time;
    last = s.time;
    // A loaded save starts with its mechanisms in the correct final pose.
    // When the player is present, release each one from the preceding pose.
    const ramp = (p: number, active: boolean, seconds: number) =>
      active ? (first || reduced ? 1 : Math.min(1, p + dt / seconds)) : 0;
    const ease = (p: number) => T.MathUtils.smoothstep(p, 0, 1);
    door = ramp(door, o.mill, 1.82);
    gate = ramp(gate, o.tasks.includes('sluice'), 1.107);
    walk = ramp(walk, o.tasks.includes('plank'), 0.487);
    signal = ramp(signal, o.tasks.includes('echo'), 1.527);
    arrival = ramp(arrival, o.tasks.includes('flag') || o.convoy > 0, 5.358);
    if (!reduced) phase += 0.468 * dt * ease(door);
    first = false;
    gorge(t, o.finished, ease(signal));
    mill(t, door, phase, ease(walk), ease(gate), reduced);
    const ride = cast.update(s.time, reduced, door, o.choice === 'ferry', o.convoy, ease(arrival));
    routes(t, reduced, ride, trade(t, traffic));
  }
  update(false);
  return { root, update, focus: cast.focus, candidates };
}
