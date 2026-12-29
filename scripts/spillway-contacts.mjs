// Loaded only by the inspection build. Probe the finished render meshes,
// including small attachments that don't warrant individual colliders.
import { Matrix4, Raycaster, Vector3 } from 'three';
import { yards, track, finale, hasIntake } from '../src/prototypes/spillway/course.ts';
import { planYard } from '../src/prototypes/spillway/service.ts';
import { neighbourhood } from '../src/prototypes/spillway/neighbourhood.ts';

export function checkContacts(scene, seed, solids) {
  const meshes = [];
  scene.traverse((m) => {
    if (!m.isMesh || !m.material.vertexColors || m.material.transparent) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    meshes.push(m);
  });
  const ray = new Raycaster();
  let n = 0;
  // Spatially reject distant chunks before intersecting triangles at each joint.
  const nearby = [],
    identity = new Matrix4();
  // Shoot across each connection at more than one depth. One good
  // silhouette at the wall is insufficient if the grip itself floats.
  function expectSurface(name, x, y, z, dx, dz, limit) {
    ray.set(new Vector3(x, y, z), new Vector3(dx, 0, dz));
    ray.far = limit;
    nearby.length = 0;
    for (const mesh of meshes) {
      if (
        mesh.geometry.boundingBox.distanceToPoint(ray.ray.origin) <= limit ||
        !mesh.matrixWorld.equals(identity)
      )
        nearby.push(mesh);
    }
    if (!ray.intersectObjects(nearby, false).length)
      throw Error(`Missing ${name} on seed ${seed} near (${[x, y, z].join(', ')})`);
    n++;
  }
  for (const yard of yards) {
    const { first, portal, side } = yard;
    const { left, right, deck } = planYard(yard);
    for (const sign of [1, -1]) {
      const u = sign === 1 ? left + 0.17 : right - 0.17;
      const x = first.x + side * (u + sign * 0.2);
      const z = -first.start - portal - 0.405;
      // The upright must meet both channels, within 5 mm at either end.
      for (const h of [0.085, 0.095, 3.885, 3.895])
        expectSurface('timber screen bearing', x, first.y + deck + h, z, -side * sign, 0, 0.18);
    }
  }
  // Locate every balcony from its actual rail, including the three below
  // each waterfall. A walkway can pass a bridge test yet be too narrow
  // to walk along, or leave insufficient wall above its top landing.
  const landings = solids.filter((s) => s.width === 2.25 && s.height === 0.45);
  if (landings.length !== 3 * (1 + Number(hasIntake) + Number(finale === 'locks')))
    throw Error('Missing tower entrance on seed ' + seed);
  for (const bay of landings) {
    const rail = solids.find(
      (s) =>
        Math.abs(s.d - bay.d - 0.158) < 1e-5 &&
        Math.abs(s.width - 0.084) < 1e-5 &&
        Math.abs(s.y - bay.y - 1.035) < 1e-5,
    );
    if (!rail || Math.abs(rail.x - bay.x) - 0.16 - rail.width / 2 < 0.6)
      throw Error('Insufficient gallery clearance on seed ' + seed);
    const side = Math.sign(bay.x - rail.x);
    const doorD = bay.d - 0.92 + (bay.depth + 1.48) * 0.58;
    const z = -doorD + 0.405;
    // Across the neck at two depths, then through the returned handle.
    for (const v of [0.074, 0.104])
      expectSurface('tower lever neck', bay.x - side * v, bay.y + 1.065, z + 0.052, 0, -1, 0.066);
    expectSurface('tower lever', bay.x - side * 0.18, bay.y + 1.065, z - 0.082, side, 0, 0.079);
    expectSurface('wall over the rain hood', bay.x - side * 0.3, bay.y + 2.58, -doorD, side, 0, 0.35);
  }
  const roofs = neighbourhood();
  for (const run of roofs) {
    if (!run.transfer) continue;
    const landing = roofs.find(
      (t) => t.side === run.side && Math.abs(t.d - run.d - run.depth - run.transfer) < 0.00001,
    );
    const axis = track(run.d + 0.3),
      d = axis.end;
    const y = landing.y + landing.dy * (d + 13.85 - landing.d) - 2.18;
    // The tower is uphill, behind the player looking at the café.
    // Probe both ends of both push bars. A strip on the glazing, a lone
    // floating grip or the bare rail without its socket must all fail.
    const z = -axis.start - 17,
      x = axis.x + run.side * 32.97;
    for (const hand of [-1, 1]) {
      const sign = run.side * hand;
      for (const u of [0.117, 0.895]) {
        const out = sign * (u < 0.5 ? -1 : 1);
        for (const v of [0.088, 0.125, 0.153, 0.174])
          expectSurface(
            'tower door push bar mount',
            x + sign * u + out * 0.074,
            y + 1.035,
            z - v,
            -out,
            0,
            0.095,
          );
      }
      for (const h of [0.51, 1.04]) {
        for (const v of [0.158, 0.186, 0.228])
          expectSurface('footbridge rail socket', x + sign * 1.51, y + h, z - v, -sign, 0, 0.097);
      }
    }
    // The uphill landing and terrace meet on a single edge. An overlap
    // here flickers because both walking surfaces share the same plane.
    const deck = solids.find(
      (s) => Math.abs(s.x - x) < 0.001 && Math.abs(s.width - 2.94) < 0.001 && Math.abs(s.d + 0.11 + z) < 0.001,
    );
    const terrace = solids.find(
      (s) =>
        Math.abs(s.x - axis.x - run.side * 35.3) < 0.001 &&
        Math.abs(s.y - y) < 0.001 &&
        Math.abs(s.width - 14.6) < 0.001,
    );
    if (!deck || !terrace || Math.abs(deck.d + deck.depth - terrace.d) > 1e-5)
      throw Error('Footbridge deck joint, seed ' + seed);
    for (const v of [8.74, 9.02])
      for (const high of [0.912, 1.406]) {
        for (const u of [37.955, 37.993, 38.044])
          expectSurface('café door pull return', axis.x + run.side * u, y + high, -d - v + 0.045, 0, -1, 0.06);
      }
  }
  return n;
}
