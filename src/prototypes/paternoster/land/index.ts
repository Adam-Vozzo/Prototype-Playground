/**
 * Builds a floor: plan.ts strings handmade rooms together, field.ts puts a city round them, skin.ts paints it all
 * and live.ts adds whatever moves. A plan that fails its own check is thrown away and the next seed is tried.
 */
import * as THREE from 'three';
import type { FloorId, Land, Mood } from '../core/types';
import type { Stage } from '../look/stage';
import { buildField } from './field';
import { PropMap } from './grid';
import { landing } from './hub';
import { KITS } from './kits';
import { Live } from './live';
import { Plan } from './plan';
import { floor1 } from './rooms1';
import { floor2 } from './rooms2';
import { floor3 } from './rooms3';
import { Skin } from './skin';

const MOODS: Record<FloorId, Mood> = {
  0: { fog: 0x241a20, fogNear: 10, fogFar: 22, sky: 0x686068, ground: 0x40303a, sun: 0x40424c, sunDir: [0.4, 0.8, 0.4], wet: 0, wind: 0.1, weather: 'none', lamp: 9 },
  1: { fog: 0x211a22, fogNear: 9, fogFar: 21, sky: 0x606374, ground: 0x3a3038, sun: 0x424a5c, sunDir: [0.4, 0.8, 0.4], wet: 0.6, wind: 0.25, weather: 'rain', lamp: 9 },
  2: { fog: 0x28150f, fogNear: 9, fogFar: 20, sky: 0x6c564a, ground: 0x4c281c, sun: 0x4a3830, sunDir: [-0.4, 0.8, 0.3], wet: 0.25, wind: 0.1, weather: 'steam', lamp: 8.5 },
  3: { fog: 0x1e1f30, fogNear: 9, fogFar: 22, sky: 0x586080, ground: 0x2e2e3c, sun: 0x56607c, sunDir: [0.5, 0.7, -0.2], wet: 0, wind: 0.6, weather: 'snow', lamp: 9 },
};
const NAMES: [string, string][] = [['The landing', 'Nobody waits here for long'], ['Residential', 'Floors 1 to 212'], ['Heating', 'Floors 213 to 390'], ['The roofs', 'Above 391, ask upstairs']];

/** A floor on paper. Used by the check script as well, so it draws nothing. */
export function planFloor(floor: FloorId, seed: number, tenants: readonly string[]): Plan {
  const p = new Plan(floor, seed);
  const r = p.r.fork(9);
  p.layout(floor === 0 ? landing(tenants) : floor === 1 ? floor1(r, tenants) : floor === 2 ? floor2(r, tenants) : floor3(r, tenants));
  p.dress();
  return p;
}
export function goodPlan(floor: FloorId, seed: number, tenants: readonly string[]): { plan: Plan; tries: number; faults: string[] } {
  let plan = planFloor(floor, seed, tenants);
  let faults = plan.check();
  let tries = 1;
  while (faults.length && tries < 30) {
    plan = planFloor(floor, (seed + tries * 7919) >>> 0, tenants);
    faults = plan.check();
    tries++;
  }
  return { plan, tries, faults };
}

export function buildLand(stage: Stage, floor: FloorId, seed: number, tenants: readonly string[]): Land {
  const { plan, faults } = goodPlan(floor, seed, tenants);
  if (faults.length) console.warn('paternoster: floor', floor, 'seed', seed, faults);
  const root = new THREE.Group();
  const kit = KITS[floor];
  const field = buildField(plan, kit.sky);
  const bake = new Skin(plan, field, kit).build();
  const bake3 = bake.triangles;
  bake.finish(stage, root);
  for (const l of plan.lamps) {
    const lamp = stage.addLamp(l.x, l.y, l.z, l.r, l.color, l.flicker);
    if (l.halo !== undefined) lamp.halo = l.halo;
    if (l.cone !== undefined) lamp.cone = l.cone;
  }
  const live = new Live(stage, plan, root);
  const solid = new PropMap();
  for (const p of live.props) if (p.solid) solid.add(p);
  const heightAt = (x: number, z: number) => {
    const i = plan.grid.index(x, z);
    if (i < 0) return 0;
    return field.dist[i] === 0 ? plan.heightAt(x, z) : field.ref[i];
  };
  stage.ground = heightAt;
  const { grid } = plan;
  return {
    floor, name: NAMES[floor][0], sub: NAMES[floor][1], seed, mood: MOODS[floor], dry: plan.rooms.filter((q) => q.tpl.inside).map((q) => [q.x0, q.z0 - q.d, q.x0 + q.w, q.z0]), grid, start: plan.start, encounters: plan.encounters,
    gates: live.gates, props: live.props, beats: plan.beats, homes: floor === 0 ? plan.homes : undefined, root, heightAt,
    collide: (p, r, bare) => grid.collide(p, r, bare ? undefined : solid.near(p.x, p.z)),
    sight: (ax, az, bx, bz) => grid.sight(ax, az, bx, bz),
    ray: (x, z, dx, dz, max) => grid.ray(x, z, dx, dz, max, true),
    update: (dt, t, g) => live.update(dt, t, g),
    dispose() {
      live.dispose();
      root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    },
    // for the check script
    ...({ triangles: bake3 } as object),
  };
}
