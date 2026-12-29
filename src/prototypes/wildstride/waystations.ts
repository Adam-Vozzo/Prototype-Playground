import * as T from 'three';
import { Forge, brass, bronze, group, iron, knot, oak, patina, pitch } from './crossing-craft';
import { daySeconds, ground } from './geography';
import type { Point } from './mesh';
import { districts, gates, has, inns, stations } from './roads';
import type { Valley } from './roam';
import { keeper } from './station-keepers';
import { workshop } from './station-workshops';

const { sin, cos, PI, min, max } = Math;
const { smoothstep } = T.MathUtils;
const enamel = 0x236062;
const sides = [-1, 1];

function hood(lamp: T.Object3D) {
  // This lamp uses the existing pivot, wick and falloff on the ranger's
  // outer pack strap. Fit a brass visor and two hinged reflector leaves.
  const b = new Forge();
  b.loft(
    enamel,
    [
      [0.063, 0.166, 0.166],
      [0.082, 0.176, 0.176],
      [0.114, 0.117, 0.117],
      [0.142, 0.05, 0.05],
    ],
    10,
  );
  b.beam([0, 0.055, 0], [0, 0.069, 0], 0.176, 0.174, brass, 10);
  b.beam([0, -0.115, 0], [0, -0.081, 0], 0.14, 0.159, enamel, 10);
  b.beam([0, -0.132, 0], [0, -0.113, 0], 0.111, 0.142, brass, 10);
  for (const s of sides) {
    b.beam([s * 0.11, -0.097, 0], [s * 0.11, 0.076, 0], 0.021, 0.022, bronze);
    b.rail([s * 0.113, -0.012, 0.01], [s * 0.188, -0.012, 0.1], 0.022, 0.132, enamel);
    b.beam([s * 0.181, -0.081, 0.101], [s * 0.18, 0.063, 0.101], 0.012, 0.012, brass);
    b.rail([s * 0.103, 0.006, 0.085], [0, 0.077, 0.096], 0.015, 0.016, brass);
    b.rail([s * 0.103, 0.006, 0.085], [0, -0.091, 0.096], 0.015, 0.016, brass);
  }
  const visor = knot(lamp, b.mesh());
  visor.name = 'Hooded signal lantern';
  return visor;
}

function aura(parent: T.Group, blur: T.Texture, pos: Point, color: number) {
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: blur,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  glow.position.set(...pos);
  parent.add(glow);
  return glow;
}

// Amber glass and verdigris recur from the smallest carried lantern to
// the shutters on the ridge. Only the glass and soft halo cut the fog.
// Terrain and nearby trees still occlude the signal with their depth.
function beacon(parent: T.Group, blur: T.Texture, at: Point, type: 'lens' | 'relay' | 'mast') {
  const frame = group(parent, ...at),
    shell = new Forge(),
    glass = new Forge();
  const lens = type === 'lens',
    relay = type === 'relay';
  if (lens) {
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2,
        p = (x: number, y: number, z: number): Point => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)];
      shell.beam(p(0, 0, 1.21), p(0, 0, 1.421), 0.651, 0.714, enamel, 12);
      shell.beam(p(0, 0, 1.418), p(0, 0, 1.47), 0.69, 0.67, brass, 12);
      glass.beam(p(0, 0, 1.47), p(0, 0, 1.511), 0.561, 0.52, 0xffb331, 12);
      glass.beam(p(0, 0, 1.514), p(0, 0, 1.537), 0.393, 0.365, 0xfff699, 12);
      for (const s of sides) {
        shell.beam(p(s * 0.561, 0, 1.58), p(0, 0.593, 1.58), 0.049, 0.049, bronze, 6);
        shell.beam(p(s * 0.561, 0, 1.58), p(0, -0.593, 1.58), 0.049, 0.049, bronze, 6);
      }
    }
  } else {
    shell.beam([0, relay ? -2.36 : -4.53, 0], [0, -0.412, 0], 0.167, 0.135, oak, 8);
    for (const y of [-1.19, -1.075]) shell.beam([0, y, 0], [0, y + 0.068, 0], 0.166, 0.167, brass, 8);
    shell.loft(
      bronze,
      [
        [-0.919, 0.213, 0.213],
        [-0.75, 0.298, 0.298],
        [-0.582, 0.765, 0.765],
        [-0.503, 0.764, 0.764],
      ],
      10,
    );
    shell.loft(
      enamel,
      [
        [0.48, 0.937, 0.937],
        [0.561, 0.94, 0.94],
        [0.933, 0.287, 0.287],
        [1.091, 0.114, 0.114],
      ],
      10,
    );
    shell.beam([0, 0.434, 0], [0, 0.504, 0], 0.916, 0.926, brass, 10);
    shell.beam([0, 0.952, 0], [0, 1.44, 0], 0.156, 0.033, bronze, 8);
    shell.oval(0, 1.277, 0, 0.124, 0.121, 0.124, brass);
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * PI) / 3,
        u = 0.663 * sin(a),
        v = 0.663 * cos(a);
      shell.beam([u, -0.531, v], [u, 0.541, v], 0.053, 0.051, iron);
      shell.beam(
        [0.89 * sin(a), 0.511, 0.89 * cos(a)],
        [0.278 * sin(a), 0.96, 0.278 * cos(a)],
        0.044,
        0.021,
        bronze,
        5,
      );
      for (const k of sides) {
        const f = a + (k * PI) / 6;
        shell.beam([u, 0.088, v], [0.657 * sin(f), 0.481, 0.657 * cos(f)], 0.035, 0.038, bronze);
      }
    }
    glass.beam([0, -0.525, 0], [0, 0.477, 0], 0.589, 0.587, 0xffaa2e, 12);
    glass.loft(
      0xffec97,
      [
        [-0.354, 0.607, 0.607],
        [0, 0.638, 0.638],
        [0.334, 0.607, 0.607],
      ],
      12,
    );
    if (relay) {
      shell.box(0, -0.92, 0, 4.973, 0.212, 0.24, pitch);
      for (const s of sides) {
        shell.rail([0, -2.819, 0], [s * 2.174, -0.882, 0], 0.137, 0.16, oak);
        shell.beam([s * 1.413, -0.95, 0], [s * 1.413, 1.284, 0], 0.095, 0.081, bronze);
        // Matched mirrors face the two banks, with a polished lower lip.
        for (let i = 0; i < 4; i++) {
          const y = i * 0.452 - 0.642,
            u = s * (1.66 - 0.047 * i);
          shell.box(u, y, 0, 1.234 - i * 0.116, 0.422, 0.123, i % 2 ? 0x8ab4c2 : 0xb8d9dc, s * 0.45);
          shell.box(u, y - 0.201, 0, 1.244 - i * 0.112, 0.07, 0.161, brass, s * 0.45);
        }
      }
    }
  }
  frame.add(shell.mesh());
  const light = knot(frame, glass.finish(true));
  const material = light.material as T.MeshBasicMaterial;
  material.fog = false;
  const glows = (
    lens
      ? [
          [0, 0, 1.72],
          [1.72, 0, 0],
          [0, 0, -1.72],
          [-1.72, 0, 0],
        ]
      : [[0, 0, 0]]
  ).map((p) => aura(frame, blur, p as Point, 0xffb052));
  return (on: boolean, flash: number, dist: number, dark: number) => {
    frame.visible = on;
    if (!on) return;
    material.color.setScalar(1 + flash * 2.26);
    for (const glow of glows) {
      glow.scale.setScalar((lens ? 4.2 : 5.4) + flash * 2.6 + dist * 0.041);
      glow.material.opacity = (0.51 + 0.41 * flash + 0.13 * dark) * (1 - smoothstep(dist, 132, 201));
    }
  };
}

// Assemble from the foundation up in whole triangles. The same index
// works for the sun's shadow pass, and reading a save sets the exact stage.
function courses(mesh: T.Mesh) {
  const geo = mesh.geometry,
    p = geo.getAttribute('position');
  const rows = Array.from({ length: 36 }, () => [] as number[]);
  let high = 0;
  for (let i = 0; i < p.count; i++) high = max(high, p.getY(i));
  for (let i = 0; i < p.count; i += 3) {
    const y = max(p.getY(i), p.getY(i + 1), p.getY(i + 2));
    rows[max(0, Math.floor((y * 35) / high))].push(i, i + 1, i + 2);
  }
  geo.setIndex(rows.flat());
  const stops = [0];
  for (const r of rows) stops.push(stops.at(-1)! + r.length);
  return (stage: number) => {
    const n = stops[Math.floor(36 * stage)];
    mesh.visible = n > 0;
    geo.setDrawRange(0, n);
  };
}
function smoke(parent: T.Group, blur: T.Texture, position: Point) {
  const pixels = new Float32Array(7 * 3);
  const puffs = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      map: blur,
      color: 0xe5d7c7,
      opacity: 0.21,
      transparent: true,
      depthWrite: false,
      size: 1.66,
    }),
  );
  puffs.geometry.setAttribute('position', new T.BufferAttribute(pixels, 3));
  puffs.position.set(...position);
  puffs.frustumCulled = false;
  parent.add(puffs);
  return (time: number, active: boolean) => {
    puffs.visible = active;
    if (!active) return;
    for (let i = 0; i < 7; i++) {
      const u = (time * 0.218 + i / 7) % 1;
      pixels[3 * i] = 2.513 * u * u + 0.194 * u * sin(time * 2 + i * 0.5);
      pixels[3 * i + 1] = u * 3.51;
      pixels[3 * i + 2] = u * 0.462 * cos(time * 0.93 + i);
    }
    puffs.geometry.attributes.position.needsUpdate = true;
  };
}

export function waystations(v: Valley, blur: T.Texture, lamp: T.Object3D) {
  const root = new T.Group(),
    { s } = v,
    o = s.opening!;
  const visor = hood(lamp),
    grain = patina(s.seed ^ 0x5069);
  const tower = v.sites[0],
    ridge = v.destinations.get('overlook')!;
  const top = group(root, tower.x, ground(tower.x, tower.z), tower.z);
  top.rotation.y = 0.17;
  top.userData.site = tower;
  const terrace = group(root, ridge.x, ground(ridge.x, ridge.z), ridge.z);
  terrace.userData.site = ridge;
  const lens = beacon(top, blur, [0, 8.094, 0], 'lens');
  const relay = beacon(terrace, blur, [0, 8.521, -3.24], 'relay');
  const camps = districts.map((g) => {
    const [x, z] = stations[g],
      art = workshop(g),
      site = v.destinations.get(gates[g]);
    const stage = group(root, x, art.floor, z);
    stage.name = inns[g];
    stage.userData.site = site;
    stage.add(art.base.mesh(grain));
    const ruins = knot(stage, art.ruin.mesh(grain));
    const walls = courses(knot(stage, art.walls.mesh(grain)));
    const roof = courses(knot(stage, art.roof.mesh(grain)));
    const axle = art.axle ? knot(stage, art.rotor.mesh(), ...art.axle) : undefined;
    const active = group(stage);
    const windows = knot(active, art.lit.finish(true));
    const glass = windows.material as T.MeshBasicMaterial;
    active.add(art.crew.mesh(grain));
    const glow = aura(
      active,
      blur,
      g === 'crag' ? [-0.92, 1.432, 0.121] : [0, 1.682, g === 'fen' ? 0.762 : 1.574],
      0xff953a,
    );
    const smokeAt = art.chimney ? smoke(stage, blur, art.chimney) : null;
    const person = keeper(g, blur);
    person.root.position.set(g === 'crag' ? 0.35 : 0.107, 0, g === 'frost' ? 1.839 : 1.268);
    active.add(person.root);
    const lamp = beacon(stage, blur, art.mast, 'mast');
    return { g, stage, site, ruins, walls, roof, axle, active, glass, glow, person, lamp, smokeAt };
  });
  return {
    root,
    update(camera: T.Camera, dark: number, reduced: boolean, light: T.PointLight) {
      visor.visible = has(s, 'lantern');
      const linked = has(s, 'relay'),
        t = reduced ? 0 : s.time;
      // A pair of flashes passes to each station in the order the
      // ranger connected them. Synchronise the sequence to the saved clock.
      const pulse = (slot: number) => {
        if (reduced) return 0;
        const u = (t + 18 - slot * 1.19) % 9;
        return (
          smoothstep(u, 0.01, 0.13) -
          smoothstep(u, 0.17, 0.36) +
          smoothstep(u, 0.39, 0.52) -
          smoothstep(u, 0.65, 0.99)
        );
      };
      lens(has(s, 'lens'), pulse(0), camera.position.distanceTo(top.position), dark);
      relay(linked, pulse(1), camera.position.distanceTo(terrace.position), dark);
      for (const c of camps) {
        const { g, stage, site, axle } = c,
          dist = camera.position.distanceTo(stage.position);
        stage.visible = dist < 212;
        if (!stage.visible) continue;
        const key = 'hut-' + g;
        let built = has(s, key) ? 1 : 0;
        if (!built && !reduced && s.work > 0 && o.focus === key && v.target === site) {
          const { duration, cycles } = v.task();
          built = min(1, s.work / (duration * cycles));
        }
        c.ruins.visible = built < 0.085;
        c.walls(smoothstep(built, 0.085, 0.729));
        c.roof(smoothstep(built, 0.381, 0.983));
        if (axle) {
          axle.visible = built > 0.949;
          if (g === 'fen') axle.rotation.z = (-(t + 84) * 4 * PI) / daySeconds;
          else axle.rotation.y = 1.767 * t + 0.283 * sin(2.042 * t);
        }
        const staffed = has(s, 'crew-' + g);
        c.active.visible = staffed;
        c.smokeAt?.(t, staffed && !reduced && dist < 71);
        if (staffed) {
          // Reuse the mill's pool of warm light out on the remote porches.
          // The emitter is a little ahead of the work, where lantern light
          // bounces back off the forge, the snow or the pale fishing net.
          const distance = Math.hypot(s.x - stage.position.x, s.z - stage.position.z);
          if (distance < 36) {
            light.position.copy(stage.position);
            light.position.x += g === 'frost' ? 1.46 : -0.89;
            light.position.y += g === 'crag' ? 1.53 : 2.24;
            light.position.z += g === 'frost' ? 2.42 : 1.99;
            light.intensity =
              (2.36 + dark * 4.69 + 0.28 * sin(t * 5.42)) * (1 - smoothstep(distance, 23, 36));
          }
          c.person.root.visible = dist < 51;
          if (c.person.root.visible) c.person.update(t, reduced);
          c.glass.color.setScalar(0.91 + dark * 0.35 + 0.061 * sin(t * 3.777));
          c.glow.scale.setScalar(3.657 + dark * 0.832 + 0.141 * sin(t * 4.61));
          c.glow.material.opacity = (0.28 + 0.29 * dark) * (1 - smoothstep(dist, 39, 65));
        }
        const id = 'light-' + g;
        const rank = linked
          ? districts.filter((r) => o.tasks.indexOf('light-' + r) < o.tasks.indexOf(id)).length
          : 0;
        c.lamp(has(s, id), pulse(rank + 2), dist, dark);
      }
    },
  };
}
