import * as T from 'three';
import { contactMap } from './crossing-actors';
import { Forge, brass, bronze, cord, group, knot, lantern, oak, pitch } from './crossing-craft';
import { contact, deckZ, ease, freightService, lampGap, type Traffic } from './freight';
import { ground } from './geography';
import { pony, porter } from './trail-crew';
import type { Valley } from './roam';

const { PI, cos } = Math;

// Brackets on the slipway posts, waylights on stone feet on the banks.
// The lamps light in order from the signal flag to the last turn home.
function waylights(root: T.Group, ferry: boolean, shade: T.Texture) {
  const path = group(root),
    fittings = new Forge();
  const x = ferry ? -32 : 32;
  const stops = ferry
    ? [-12.24, -8, -5.4, -2.8, -0.2, 2.4, 5, 19, 21.6, 24.2, 26.8, 29.4, 32, 36, 39, 42]
    : [-6.24, -3.4, 0.2, 2.26, 21.74, 25.3, 29, 32.7, 36.4, 40];
  const halos: T.Sprite[] = [];
  const lights = stops.map((z, i) => {
    const glass = new Forge();
    const rim = ferry && z >= -8 && z <= 32;
    const corner = rim && (z === -8 || z === 5 || z === 19 || z === 32);
    const gate = !i || (!ferry && (i === 3 || i === 4));
    const width = gate ? (i ? 2.32 : 1.93) : rim ? 1.697 : z < 1 ? 3.8 : lampGap(ferry, z);
    const y = ground(x, z) + (gate ? 2.28 : rim ? 1.56 : 0.612);
    for (const d of [-1, 1]) {
      const u = x + d * width;
      if (gate) fittings.beam([u, y + 0.168, z], [u + d * 0.331, y + 0.17, z], 0.045, 0.043, bronze);
      else if (!rim) {
        fittings.rock(u, y - 0.576, z, 0.287, 0.293, 0.248, 0x665348);
        fittings.beam([u, y - 0.78, z], [u, y - 0.131, z], 0.156, 0.089, pitch, 7);
      }
      const lamp = u + (gate ? 0.328 * d : 0);
      // The four slipway corners already have a lamp.
      if (!corner) lantern(fittings, glass, lamp, y, z, 0.85);
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: shade,
          color: 0xffaf50,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      );
      halo.position.set(lamp, y, z);
      path.add(halo);
      halos.push(halo);
    }
    const lamp = corner ? null : glass.finish(true);
    if (lamp) path.add(lamp);
    return lamp;
  });
  knot(path, fittings.mesh());
  return (visible: boolean, elapsed: number) => {
    path.visible = visible;
    if (!visible) return;
    lights.forEach((lamp, i) => {
      const glow = ease(elapsed, i * 0.41, i * 0.41 + 0.94);
      if (lamp) {
        lamp.visible = glow > 0;
        lamp.material.color.setScalar(0.057 + 1.12 * glow);
      }
      for (let k = 0; k < 2; k++) {
        const halo = halos[i * 2 + k];
        halo.visible = glow > 0;
        halo.material.opacity = 0.57 * glow;
        halo.scale.setScalar(2.37 * glow);
      }
    });
  };
}

// These slatted freight baskets travel with the lift. Stout spray hoods
// cover the same goods on the ferry. All ride *outside* the walkable deck.
export function shipment(root: T.Group, ferry: boolean) {
  const rig = group(root),
    b = new Forge();
  for (const d of [-1, 1]) {
    const x = d * 1.97;
    for (const j of [-1, 1]) {
      const z = j * 0.427;
      b.rail([d * 1.712, 0.274, z], [x + d * 0.152, -0.083, z], 0.093, 0.113, pitch);
      b.beam([x * 0.919, 0.656, z], [x + d * 0.168, 0.026, z], 0.022, 0.028, brass);
    }
    b.box(x, 0.024, 0, 0.484, 0.122, 1.07, pitch);
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * 0.304;
      b.loft(
        i === 1 ? 0xd49e61 : 0xecce94,
        [
          [0.062, 0.12, 0.1, x, z],
          [0.203, 0.186, 0.161, x, z],
          [0.337, 0.143, 0.127, x, z],
          [0.402, 0.051, 0.039, x, z],
          [0.457, 0.082, 0.071, x, z],
        ],
        7,
      );
      b.box(x + d * 0.206, 0.102 + 0.076 * i, 0, 0.05, 0.057, 1.03, oak);
    }
    if (ferry) {
      b.rail([d * 1.717, 0.64, 0], [d * 2.21, 0.359, 0], 1.092, 0.053, cord);
      for (const j of [-1, 1])
        b.rail([d * 1.71, 0.66, j * 0.351], [d * 2.214, 0.38, j * 0.351], 0.044, 0.052, brass);
    }
  }
  knot(rig, b.mesh());
  return rig;
}

export function procession(parent: T.Group, v: Valley, focus: T.Vector3) {
  const root = group(parent),
    map = contactMap(),
    service = freightService();
  root.name = 'The returning caravan';
  const crew = [-1, 1].flatMap((side) => [porter(root, map, side), pony(root, map, side)]);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const c = canvas.getContext('2d')!;
  const bloom = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  bloom.addColorStop(0, '#ffffdd');
  bloom.addColorStop(0.27, '#ffe49a66');
  bloom.addColorStop(1, '#ffd98800');
  c.fillStyle = bloom;
  c.fillRect(0, 0, 32, 32);
  const glow = new T.CanvasTexture(canvas);
  const high = waylights(root, false, glow),
    low = waylights(root, true, glow);
  return (clock: number, traffic?: Traffic) => {
    root.visible = !!traffic;
    if (!traffic) return;
    const { route, stage, elapsed } = traffic;
    const ferry = route === 'ferry',
      travel = stage === 'travel',
      open = stage === 'open';
    const trip = open ? service(elapsed, ferry, v.s.x, v.s.z) : null;
    const t = trip ? trip.t : travel ? elapsed : 0;
    const z = deckZ(ferry, !ferry && trip ? Math.max(39, t) : t);
    const illuminated = open ? 72 : t;
    high(!ferry, illuminated);
    low(ferry, illuminated);
    for (let i = 0; i < crew.length; i++) {
      const staying = trip && i < 2;
      const p = contact(ferry, staying ? 72 : t, i, clock);
      const { root, pose } = crew[i];
      const raise = (ferry ? 25 + i * 0.98 : i < 2 ? 16 : 48) + 0.32 * (i % 2);
      let wave = staying ? 0 : ease(t, raise, raise + 0.9) - ease(t, raise + 3.62, raise + 4.51);
      if (stage === 'ready' && i === 3) {
        const phase = clock % 13;
        wave = ease(phase, 1, 1.82) - ease(phase, 4.6, 5.52);
      }
      // One guide remains at the southern depot. Even while the ranger
      // has right of way, she walks out and gives the all-clear signal.
      if (open && i === 0) {
        const phase = elapsed % 33;
        const out = ease(phase, 3, 9),
          back = ease(phase, 16, 22);
        const turn = ease(phase, 9, 12) - ease(phase, 22, 25);
        const distance = ferry ? 4.93 : 6.7;
        p.x += (out - back) * distance;
        p.metres = (out + back) * distance;
        p.walk = ease(phase, 3, 4) - ease(phase, 8, 9) + ease(phase, 16, 17) - ease(phase, 21, 22);
        p.yaw -= PI * turn;
        wave = ease(phase, 12, 13) - ease(phase, 14, 15.75);
        p.y = ground(p.x, p.z);
      }
      const back = !staying && trip ? trip.reverse : 0;
      const yaw = p.yaw + PI * back;
      const pitch = p.slope * cos(yaw);
      root.position.set(p.x, p.y, p.z);
      root.rotation.set(pitch, yaw, p.roll, 'YXZ');
      pose(clock + i * 2.11, p.walk, (1 - 2 * back) * p.metres + 0.255 * i, pitch, wave);
    }
    if (travel) {
      const boarding = ease(t, ferry ? 17 : 10, ferry ? 21 : 14);
      const gone = ease(t, ferry ? 39 : 56, ferry ? 44 : 60);
      const a = crew[0].root.position,
        b = crew[2].root.position;
      focus.lerpVectors(a, b, ferry ? 0.5 : ease(t, 31, 39));
      focus.z += (z - focus.z) * (boarding - gone);
      focus.x += ((ferry ? -32 : 32) - focus.x) * (boarding - gone);
      focus.y += 0.93;
    }
    if (travel || open) return { route, z: travel || trip?.active ? z : undefined };
  };
}
