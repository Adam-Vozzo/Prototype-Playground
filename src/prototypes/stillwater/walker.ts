import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Game } from './game';

// Local +X is the firing axis. The lower chassis carries the four fixed hip
// sockets. Everything above the bearing turns with the optical assembly.
export function walker() {
  const body = new T.Group(),
    head = new T.Group(),
    slide = new T.Group();
  body.add(head);
  head.add(slide);
  const materials = new Set<T.Material>(),
    geometries = new Set<T.BufferGeometry>();
  const graphite = new T.MeshStandardMaterial({ color: 0x191e1d, roughness: 0.49, metalness: 0.32 });
  const titanium = new T.MeshStandardMaterial({
    color: 0x858479,
    roughness: 0.28,
    metalness: 0.86,
    envMapIntensity: 1.35,
  });
  const ivory = new T.MeshPhysicalMaterial({
    color: 0xbcc0ad,
    roughness: 0.39,
    clearcoat: 0.24,
    clearcoatRoughness: 0.4,
  });
  const smoke = new T.MeshPhysicalMaterial({
    color: 0x9fa68a,
    // A tinted cover avoids a second full-scene transmission pass.
    transparent: true,
    opacity: 0.62,
    ior: 1.38,
    roughness: 0.35,
    clearcoat: 0.25,
  });
  const optic = new T.MeshPhysicalMaterial({
    color: 0x062b30,
    roughness: 0.09,
    metalness: 0.44,
    clearcoat: 1,
  });
  const signal = new T.MeshBasicMaterial({ color: 0xd5ea74, toneMapped: false });
  const bore = new T.MeshBasicMaterial({ color: 0x99e6ed, toneMapped: false });
  function part(parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) {
    geometries.add(geo);
    materials.add(mat);
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function block(
    parent: T.Object3D,
    mat: T.Material,
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    z: number,
  ) {
    return part(parent, new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
  }
  // Turned profiles give the shell, bearing and lens continuous edge radii.
  function turned(parent: T.Object3D, mat: T.Material, profile: number[][], x = 0, y = 0, z = 0) {
    const geo = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      64,
    );
    geo.rotateX(Math.PI / 2);
    return part(parent, geo, mat, x, y, z);
  }
  turned(body, graphite, [
    [0, -12],
    [11, -12],
    [15, -10],
    [17, -6],
    [17, 0],
    [16, 2],
    [0, 2],
  ]);
  for (let i = 0; i < 4; i++) {
    const mount = new T.Group();
    body.add(mount);
    mount.rotation.z = ((i + 0.5) * Math.PI) / 2;
    block(mount, titanium, 10, 8, 7, 3, 15, 0, -1);
    block(mount, graphite, 8, 7.3, 6.4, 3, 17, 0, -1);
  }
  turned(body, titanium, [
    [0, 0],
    [17, 0],
    [18, 0.8],
    [18, 2.2],
    [17, 2.8],
    [0, 2.8],
  ]);
  turned(head, ivory, [
    [0, 2.9],
    [17, 2.9],
    [19, 3.4],
    [20, 4.6],
    [20, 7.6],
    [19, 8],
    [0, 8],
  ]);
  // A translucent wrap protects the recessed mechanisms along the rim.
  turned(head, smoke, [
    [0, 5],
    [19.6, 5],
    [20.25, 6],
    [20.25, 8.4],
    [20, 9.6],
    [19, 11.2],
    [17, 12.6],
    [15, 13],
    [0, 13],
  ]);
  turned(head, ivory, [
    [0, 11],
    [16.9, 11],
    [17, 12.35],
    [16.5, 13.2],
    [15, 13.9],
    [11, 14.3],
    [0, 14.3],
  ]);
  // The black insert connects the collector lens to the sliding emitter.
  block(head, graphite, 22, 12, 4, 2, 10, 0, 14);
  block(slide, titanium, 17, 8, 6, 2, 22, 0, 14);
  block(slide, graphite, 10, 6.8, 5.4, 1.5, 29, 0, 14);
  block(slide, bore, 1.1, 5.6, 4.6, 0.45, 34, 0, 14);
  block(slide, graphite, 2.8, 6.6, 5, 1, 35.7, 0, 14);
  turned(
    head,
    graphite,
    [
      [0, 0],
      [9.8, 0],
      [10.2, 0.5],
      [10.2, 2.2],
      [9.6, 3.1],
      [0, 3.1],
    ],
    2,
    0,
    13.6,
  );
  turned(
    head,
    titanium,
    [
      [7, 0],
      [9.25, 0],
      [9.25, 1.2],
      [8.8, 1.7],
      [7.65, 1.7],
      [7, 1.2],
      [7, 0],
    ],
    2,
    0,
    16.5,
  );
  turned(
    head,
    optic,
    [
      [0, 0],
      [7.25, 0],
      [7.25, 1.5],
      [6.5, 2.6],
      [5, 3.3],
      [3, 3.8],
      [0, 4],
    ],
    2,
    0,
    16.55,
  );
  turned(
    head,
    bore,
    [
      [0, 0],
      [2.1, 0],
      [2, 0.28],
      [0, 0.42],
    ],
    2,
    0,
    20.34,
  );
  // A single rear light follows the gunner's refraction cooldown.
  block(head, graphite, 2.8, 11, 1.8, 0.9, -12, 0, 14);
  const charge = block(head, signal, 1.35, 9, 0.65, 0.32, -12, 0, 14.95);
  const footGeo = new T.CylinderGeometry(3.35, 4.1, 3, 20).rotateX(Math.PI / 2);
  const bearing = new T.CylinderGeometry(4.1, 4.1, 4, 28).rotateX(Math.PI / 2);
  const cap = new T.CylinderGeometry(3.4, 3.6, 0.65, 28).rotateX(Math.PI / 2);
  const shaft = new T.CylinderGeometry(0.95, 0.95, 1, 16);
  const sleeve = new T.CylinderGeometry(0.76, 1, 1, 16);
  function leg(scene: T.Scene) {
    const foot = part(scene, footGeo, graphite, 0, 0, 0);
    const knee = part(scene, bearing, graphite, 0, 0, 0);
    part(knee, cap, titanium, 0, 0, 2.1);
    const links = [
      part(scene, shaft, titanium, 0, 0, 0),
      part(scene, sleeve, graphite, 0, 0, 0),
      part(scene, shaft, graphite, 0, 0, 0),
      part(scene, sleeve, ivory, 0, 0, 0),
    ];
    return { foot, knee, links };
  }
  const trim = new T.MeshStandardMaterial({ color: 0xd2a665, metalness: 0.8, roughness: 0.25 });
  const amber = new T.MeshBasicMaterial({ color: 0xffce6b });
  const violet = new T.MeshBasicMaterial({ color: 0xc5a2ff });
  const kits = {
    blades: new T.Group(),
    aegis: new T.Group(),
    jet: new T.Group(),
    lance: new T.Group(),
    seeker: new T.Group(),
    halo: new T.Group(),
  };
  body.add(kits.blades, kits.aegis, kits.jet);
  head.add(kits.lance, kits.seeker, kits.halo);
  for (let i = 0; i < 3; i++) {
    const blade = new T.Group();
    blade.rotation.z = (i * 2 * Math.PI) / 3;
    kits.blades.add(blade);
    const foil = part(blade, new T.OctahedronGeometry(1), titanium, 68, 0, 13);
    foil.scale.set(6, 20, 3);
    block(blade, bore, 1.6, 19, 2, 0.6, 70, 0, 15);
    const guard = part(kits.aegis, new T.TorusGeometry(28, 2, 8, 24, 1.63), ivory, 0, 0, 6);
    guard.rotation.z = blade.rotation.z;
    const edge = part(kits.aegis, new T.TorusGeometry(29, 1, 8, 24, 1.63), bore, 0, 0, 7);
    edge.rotation.z = blade.rotation.z;
  }
  part(kits.halo, new T.TorusGeometry(19, 1.7, 8, 48), trim, 0, 0, 17);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    part(kits.halo, new T.OctahedronGeometry(2.4), amber, 19 * Math.cos(a), 19 * Math.sin(a), 18);
  }
  for (const side of [-1, 1]) {
    const rail = new T.Group();
    kits.lance.add(rail);
    rail.rotation.z = 0.18 * side;
    block(rail, trim, 28, 5, 6, 1, 24, side * 9, 10);
    block(rail, amber, 22, 1.5, 2, 0.5, 26, side * 9, 13);
    const pod = block(kits.seeker, graphite, 19, 10, 9, 3, -5, side * 27, 9);
    block(pod, ivory, 12, 9, 4, 2, -2, 0, 3);
    block(pod, violet, 3, 6, 5, 1, 6, 0, 3);
    const engine = block(kits.jet, graphite, 22, 9, 9, 3, -19, side * 13, 5);
    engine.rotation.z = -side * 0.16;
    block(engine, ivory, 16, 9.5, 6, 2.6, 2, 0, 2.6);
    block(engine, titanium, 4, 9.3, 8.5, 1.4, -7, 0, 0);
    block(engine, bore, 3, 6.5, 6, 1.2, -10, 0, 0);
  }
  const lenses = [-1, 1].map((side) => {
    const mount = new T.Group();
    head.add(mount);
    block(mount, graphite, 22, 6.5, 6, 1.5, 20, 0, 14);
    block(mount, ivory, 15, 6.8, 3, 1.4, 18, 0, 16.5);
    block(mount, titanium, 5, 6, 5, 1, 28, 0, 15);
    block(mount, bore, 2, 5, 4, 0.7, 30, 0, 15);
    return { mount, side };
  });
  function aim(game: Game) {
    for (const { mount, side } of lenses) {
      mount.visible = game.laser && game.rank('twin') > 0;
      mount.position.y = side * (game.rank('twin') === 2 ? 12 : 8);
    }
    for (const key of Object.keys(kits) as (keyof typeof kits)[]) kits[key].visible = game.rank(key) > 0;
    kits.blades.rotation.z = -game.time * 4;
    kits.aegis.rotation.z = game.time;
    kits.aegis.visible &&= game.shield <= 0;
    kits.seeker.position.z = Math.sin(game.time * 4) * 2;
    kits.halo.rotation.z = game.time * 1.6;
    kits.jet.rotation.z = -Math.atan2(game.face.y, game.face.x);
    kits.jet.position.z = game.dashPulse > 0 ? 3 : 0;
    head.rotation.z = game.state === 'intro' ? 0.42 : -game.angle;
    slide.position.x = -game.kick * 4.2;
    const threshold = game.prismThreshold;
    const fill =
      game.prism > threshold
        ? (game.prism - threshold) / (9 - threshold)
        : 1 - Math.max(0, game.prism) / threshold;
    charge.scale.y = Math.max(0.03, fill);
    charge.position.y = 4.5 * (fill - 1);
    signal.color.setHex(game.prism > threshold ? 0x8cf7fe : 0xd5ea74);
  }
  return {
    body,
    leg,
    aim,
    dispose() {
      for (const item of [...materials, ...geometries]) item.dispose();
    },
  };
}
