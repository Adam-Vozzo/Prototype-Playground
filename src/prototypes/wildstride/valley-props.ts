import * as T from 'three';
import { Batch, type Point } from './mesh';
import { Forge } from './crossing-craft';
import { boughs, grove, bole } from './wild-boughs';
import { silentTower } from './silent-tower';
import { waymark } from './waymarks';
import { wildRange } from './wild-range';
import { climate } from './seasons';
import { berryYield } from './winter';
import { species } from './basin-habitat';
import { height, rng } from './geography';
import { cooldown, isRealm, type Kind, type Site, type Valley } from './roam';

const { sin, cos, PI } = Math;
const wood = 0x74492e,
  iron = 0x362e37,
  brass = 0xecaa45,
  linen = 0xffdfae;
export function valleyProps(
  v: Valley,
  scene: T.Object3D,
  shadow: (size: number) => T.Mesh,
  surface: (x: number, z: number) => number = height,
) {
  const { s, sites } = v;
  const atlas = [0, 6, 2, 3].map((a) => boughs(s.seed ^ 3575, a, false, a === 0));
  const treeTypes = atlas.map((map, i) =>
    Array.from({ length: 4 }, (_, j) => {
      const trees = grove();
      const h = i === 1 ? 9 : 8.5;
      trees.plant(0, -0.36, 0, i === 1 ? 4.6 : 6, h, 0, j, 1.1);
      const foliage = trees.finish(map);
      foliage.material.userData.crown = true;
      const root = new T.Group();
      root.add(foliage, bole(s.seed ^ (i * 499 + j * 131), i === 0 && j !== 3));
      return root;
    }),
  );
  const templates = new Map<string, T.Mesh>();
  function item(key: string, build: (g: Forge) => void) {
    if (!templates.has(key)) {
      const b = new Forge();
      build(b);
      const mesh = b.finish();
      mesh.material.userData.fade = 67;
      templates.set(key, mesh);
    }
    return templates.get(key)!.clone();
  }
  const stump = () =>
    item('stump', (b) => {
      b.beam([0, -0.16, 0], [0, 0.28, 0], 0.25, 0.2, wood, 8);
      b.beam([0, 0.28, 0], [0, 0.292, 0], 0.18, 0.18, linen, 8);
      b.beam([0, 0.29, 0], [0, 0.298, 0], 0.082, 0.082, 0xb17746, 8);
      b.beam([-0.07, 0.122, -0.35], [0.16, 0.098, -1.18], 0.143, 0.119, wood, 9);
      b.beam([-0.071, 0.122, -0.349], [-0.074, 0.122, -0.335], 0.127, 0.127, linen, 9);
      b.beam([0.09, 0.12, -0.82], [0.29, 0.23, -0.89], 0.065, 0.052, wood, 6);
      for (let j = 0; j < 9; j++)
        b.rock(
          0.35 * sin(j * 1.7),
          0.018,
          0.39 * cos(j * 1.7),
          0.04,
          0.04,
          0.095,
          j % 2 ? linen : 0xab7645,
          j,
        );
    });
  function sheep() {
    const root = new T.Group();
    root.userData.noCutaway = true;
    const body = item('fleece', (b) => {
      b.oval(0, 0.67, 0, 0.365, 0.39, 0.58, linen);
      for (let i = 0; i < 9; i++)
        b.oval(
          0.235 * sin(i * 0.72),
          0.683 + 0.054 * sin(i * 2.1),
          0.375 * cos(i * 0.72),
          0.2,
          0.321,
          0.225,
          i % 2 ? 0xffefd4 : 0xe7d3b8,
        );
      b.oval(0, 0.89, 0, 0.34, 0.22, 0.31, 0xf7e7ce);
      b.oval(0, 0.6, -0.57, 0.12, 0.16, 0.12, linen);
    });
    const legs = item('legs', (b) => {
      // The shorn ewe keeps a closed belly, withers and haunches of her own.
      b.oval(0, 0.62, 0, 0.316, 0.313, 0.505, 0xb38f76, 10);
      b.oval(0, 0.651, -0.45, 0.079, 0.124, 0.089, 0xd2af90);
      for (const x of [-0.157, 0.157])
        for (const z of [-0.304, 0.297]) {
          const knee = z + (z < 0 ? -0.051 : 0.023);
          b.oval(x, 0.517, z * 0.83, 0.12, 0.204, 0.143, 0xa07e69);
          b.loft(
            0x513831,
            [
              [0.046, 0.041, 0.044, x, z],
              [0.214, 0.053, 0.059, x, knee],
              [0.36, 0.071, 0.076, x, z * 0.86],
              [0.482, 0.079, 0.084, x, z * 0.83],
            ],
            7,
          );
          b.loft(
            0x291f22,
            [
              [-0.026, 0.059, 0.078, x, z + 0.016],
              [0.085, 0.05, 0.055, x, z],
            ],
            7,
          );
        }
    });
    const neck = item('ewe-neck', (b) => {
      b.beam([0, 0, -0.05], [0, 0, 0.368], 0.173, 0.132, 0x725346, 9);
      b.beam([0, 0, 0.19], [0, 0, 0.25], 0.17, 0.155, 0xad3629, 10);
      b.box(0, -0.186, 0.22, 0.078, 0.095, 0.072, brass);
    });
    const head = item('ewe', (b) => {
      b.oval(0, 0.03, 0.076, 0.181, 0.209, 0.221, 0x57423a);
      b.oval(0, -0.081, 0.244, 0.132, 0.106, 0.146, 0x342b2b);
      b.oval(0, 0.19, 0.081, 0.216, 0.115, 0.19, 0xf9e8ce);
      for (const d of [-1, 1]) {
        b.beam([d * 0.126, 0.119, 0.083], [d * 0.33, 0.071, 0.024], 0.071, 0.034, 0x543730);
        b.oval(d * 0.117, 0.049, 0.218, 0.037, 0.043, 0.039, 0x16141b, 6);
        b.oval(d * 0.124, 0.067, 0.249, 0.012, 0.013, 0.014, linen, 6);
      }
    });
    for (const part of [legs, body, neck, head])
      if (!Array.isArray(part.material)) part.material.userData.animal = true;
    // Pivot the neck at the shoulders. The jaw and the poll follow its
    // end through the entire grazing arc, even with the fleece removed.
    root.add(legs, body, neck);
    neck.name = 'Ewe neck';
    head.name = 'Ewe head';
    legs.name = 'Shorn ewe';
    neck.position.set(0, 0.684, 0.283);
    neck.add(head);
    head.position.z = 0.352;
    return { root, body, head, neck };
  }
  function flora(kind: Kind, j: number, picked = false) {
    const random = rng(781 * j + 98);
    return item(kind + j + (picked ? '-picked' : ''), (b) => {
      if (kind === 'flint') {
        if (picked) {
          b.rock(0, 0.04, 0, 0.53, 0.22, 0.51, 0x464658, j, 1, 0x777481);
          for (let i = 0; i < 9; i++) {
            const x = 0.47 * sin(2.4 * i),
              z = 0.44 * cos(2.4 * i);
            b.rock(x, 0.04, z, 0.135, 0.109, 0.126, 0x495066, i, 1, i % 3 ? 0x88848b : 0x81a4bd);
          }
          return;
        }
        b.rock(0, 0.213, 0, 0.65, 0.65, 0.58, 0x505365, j, 1, 0x9e9b96);
        b.rock(-0.29, 0.37, 0.05, 0.419, 0.529, 0.38, 0x454859, 1, 0.98, 0xaaa8b0);
        for (const t of [-1, 1])
          b.beam([0.42 * t, 0.23, 0.31], [0.29 * t, 0.72, 0.19], 0.16, 0.038, 0x91bbce, 5);
      } else if (kind === 'wax') {
        for (const d of [-1, 1]) b.box(d * 0.205, 0.17, 0, 0.11, 0.46, 0.31, wood);
        b.box(0, 0.36, 0, 0.82, 0.11, 0.74, wood);
        for (let i = 0; i < (picked ? 3 : 7); i++)
          b.beam(
            [0, 0.42 + i * 0.1, 0],
            [0, 0.51 + i * 0.1, 0],
            0.35 - i ** 2 * 0.007,
            0.36 - i ** 2 * 0.007,
            i % 2 ? 0xe7a034 : 0xcf8128,
            11,
          );
        b.box(0, 0.58, 0.337, 0.159, 0.108, 0.078, iron);
        if (picked) {
          b.beam([0, 0.71, 0], [0, 0.722, 0], 0.25, 0.25, 0x7b4125, 12);
          for (let i = 0; i < 9; i++) {
            const x = 0.21 * sin(i * 0.698),
              z = 0.21 * cos(i * 0.698);
            b.beam([x, 0.711, z], [x, 0.76 + 0.041 * sin(i * 2), z], 0.066, 0.058, 0xfaac47, 6);
          }
        }
      } else if (kind === 'cairn') {
        for (let i = 0; i < 5; i++)
          b.rock(
            0.042 * sin(i),
            0.13 + 0.187 * i,
            0,
            0.54 - 0.08 * i,
            0.22,
            0.45 - 0.074 * i,
            i === 3 ? 0xd48244 : 0x59596b,
            i,
            1,
            i === 4 ? linen : 0x999788,
          );
        b.box(0, 0.56, 0.288, 0.162, 0.184, 0.046, brass, 0.06);
      } else {
        const berry = kind === 'berries';
        const berries: Point[] = [];
        // A folded leaf has two planes to catch rim light. Place berries in
        // short pendulous clusters and flax flowers in upright, five-petal cups.
        function leaf(
          x: number,
          y: number,
          z: number,
          a: number,
          l: number,
          w: number,
          tint: number,
          up: number,
        ) {
          const pt = (s: number, d: number, h: number): Point => [
            x + sin(a) * s + cos(a) * d,
            y + h,
            z + cos(a) * s - sin(a) * d,
          ];
          const root = pt(0, 0, 0),
            tip = pt(l, 0, up),
            mid = pt(l * 0.51, 0, up * 0.75);
          const left = pt(l * 0.43, -w, up * 0.45),
            right = pt(l * 0.43, w, up * 0.39);
          b.tri(root, mid, right, tint, 0.84);
          b.tri(mid, tip, right, tint);
          b.tri(root, left, mid, tint, 0.66);
          b.tri(mid, left, tip, tint, 0.78);
        }
        for (let i = 0; i < (berry ? 12 : 16); i++) {
          const a = i * 2.4,
            reach = 0.1 + random() * 0.39;
          const x = sin(a) * reach,
            z = cos(a) * reach,
            H = 0.48 + random() * 0.29 - 0.24 * reach;
          if (picked && !berry) {
            b.beam(
              [x * 0.39, -0.056, z * 0.39],
              [x * 0.56, 0.087 + random() * 0.09, z * 0.56],
              0.017,
              0.015,
              0xb5a365,
              4,
            );
            continue;
          }
          const stem = berry ? 0x604328 : 0x788d4b;
          b.beam([x * 0.39, -0.06, z * 0.39], [x, H, z], berry ? 0.034 : 0.016, 0.012, stem, 4);
          for (let k = 1; k <= 5; k++) {
            const u = k * 0.16 + 0.18;
            const green = berry
              ? [0x34502e, 0x446332, 0x63803e, 0x86a341]
              : [0x486445, 0x668b56, 0x749e58, 0xa6c475];
            leaf(
              x * (0.39 + 0.61 * u),
              H * u,
              z * (0.39 + 0.61 * u),
              a + 2.4 * k,
              0.18 + 0.09 * random(),
              berry ? 0.103 : 0.042,
              green[Math.min(3, Math.floor(random() * 2 + u * 2))],
              berry ? 0.048 + 0.11 * random() : 0.26,
            );
          }
          if (berry) {
            if (picked) continue;
            berries.push([x, H, z]);
          } else {
            for (let j = 0; j < 5; j++)
              leaf(x, H, z, a + 1.257 * j, 0.101, 0.044, i % 4 ? 0x989cff : 0xcabcd9, 0.05);
            b.rock(x, H + 0.018, z, 0.03, 0.027, 0.03, 0xffdd75);
          }
        }
        // Each bunch occupies an equal tail of the geometry, ordered by
        // golden-angle stems. Seasons can thin fruit without changing leaves.
        for (const [i, [x, H, z]] of berries.entries()) {
          for (let k = 0; k < 3; k++) {
            const X = x + sin(i * 2.4 + 2.1 * k) * 0.079,
              Y = H + 0.064 - 0.047 * k,
              Z = z + cos(i * 2.4 + 2.1 * k) * 0.079;
            b.rock(X, Y, Z, 0.075, 0.081, 0.074, k ? 0xb81728 : 0xe42f30, 0, 1, 0xfa6744);
            b.rock(X, Y + 0.08, Z, 0.023, 0.018, 0.023, 0x472f25);
          }
        }
      }
    });
  }
  function build(p: Site) {
    const { kind, x, z, id } = p;
    const random = rng(s.seed + id * 571),
      site = new T.Group();
    site.position.set(x, height(x, z), z);
    site.userData.site = p;
    const tall = kind === 'wood',
      landmark = kind === 'tower' || isRealm(kind);
    const belfry = kind === 'tower' && s.opening;
    const marker = belfry
      ? silentTower(s.seed)
      : landmark
        ? waymark(
            kind === 'tower' ? 'bell' : kind === 'frost' ? 'chapel' : kind === 'crag' ? 'mine' : 'ferry',
            s.seed + id,
            kind === 'frost' ? 6 : kind === 'fen' ? 2 : kind === 'crag' ? 3 : 0,
          )
        : null;
    const flock = kind === 'wool' ? sheep() : null;
    const model =
      marker?.root ||
      flock?.root ||
      (tall
        ? treeTypes[{ vale: 0, frost: 1, fen: 2, crag: 3 }[species(x, z, rng(id * 2653 + s.seed)())]][
            Math.floor(random() * 4)
          ].clone()
        : flora(kind, id % 3));
    model.rotation.y =
      tall || flock
        ? random() * 6.28
        : kind === 'fen'
          ? PI / 2
          : kind === 'crag'
            ? -PI / 2
            : kind === 'tower'
              ? belfry
                ? 0.17
                : 0.48
              : 0;
    model.scale.setScalar(belfry ? 1 : p.size);
    if (kind === 'frost') {
      const b = new Batch(true);
      for (let j = 0; j < 9; j++) {
        const a = (j * PI * 2) / 9;
        b.beam(
          [0.94 * cos(a), 0, 0.88 * sin(a)],
          [1.23 * cos(a), 0.5 + 0.27 * sin(j * 4) + random() * 0.32, 1.11 * sin(a)],
          0.25,
          0.067,
          0xa0dcfa,
          5,
        );
      }
      model.add(b.finish());
    }
    const remains = tall
      ? stump()
      : ['berries', 'flint', 'wax', 'flax'].includes(kind)
        ? flora(kind, id % 3, true)
        : undefined;
    if (remains) {
      remains.scale.setScalar(p.size);
      site.add(remains);
    }
    const shade = shadow(landmark ? 5 : tall ? 3 : kind === 'flint' ? 2.4 : 1.9);
    const normal = new T.Vector3(
      surface(x - 0.5, z) - surface(x + 0.5, z),
      1,
      surface(x, z - 0.5) - surface(x, z + 0.5),
    ).normalize();
    const tilt = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), normal);
    if (flock) {
      site.position.y = surface(x, z);
      site.quaternion.copy(tilt);
    } else shade.quaternion.premultiply(tilt);
    shade.position.y = surface(x, z) - site.position.y + 0.037;
    site.add(shade, model);
    if (flock) shade.scale.y *= 1.3;
    scene.add(site);
    const base = model.rotation.y;
    return {
      site,
      p,
      marker,
      remains,
      model,
      flock,
      tall,
      landmark,
      base,
      shade,
    };
  }
  const props = sites.filter((p) => p.kind !== 'home' && p.kind !== 'story').map(build);
  const bushes = [0, 1, 2].flatMap((j) => {
    const bush = templates.get('berries' + j),
      bare = templates.get('berries' + j + '-picked');
    if (!bush || !bare) return [];
    const stems = bare.geometry.getAttribute('position').count;
    const fruit = bush.geometry.getAttribute('position').count - stems;
    return [{ stems, fruit, geometry: bush.geometry }];
  });
  const range = wildRange(v, scene, shadow);
  let previous = s.time;
  const hitTime = new Map<number, number>();
  const vanish = new Map<number, number>();
  const up = new T.Vector3(0, 1, 0);
  const candidates: T.Object3D[] = [];
  function update(dark: number, reduced: boolean, camera: T.Camera) {
    const delta = Math.min(0.3, s.time - previous);
    previous = s.time;
    const weather = climate(s);
    range(delta, weather, reduced, camera);
    const ripe = berryYield[weather.season];
    for (const { geometry, stems, fruit } of bushes) geometry.setDrawRange(0, stems + (fruit * ripe) / 4);
    candidates.length = 0;
    for (const { site, p, model, flock, marker, tall, landmark, remains, base, shade } of props) {
      const { id, kind } = p;
      const d2 = (camera.position.x - p.x) ** 2 + (camera.position.z - p.z) ** 2;
      site.visible = d2 < (landmark ? 44000 : tall ? 24964 : 4600);
      if (!site.visible) continue;
      if (tall) {
        // At a distance the crossed tree artwork already includes the trunk.
        model.children[1].visible = d2 < 865;
        shade.visible = d2 < 1800;
      }
      const depleted = cooldown(s, p);
      if (d2 < (landmark ? 11025 : 1156)) candidates.push(site);
      const t = reduced ? 0 : s.time,
        age = s.time - (hitTime.get(id) ?? -99);
      if (marker) {
        let progress = kind === 'tower' ? Number(s.done) : Number(isRealm(kind) && s.parts.includes(kind));
        if (isRealm(kind) && !progress && v.target === p && s.work > 0) {
          const { duration, cycles } = v.task();
          progress = Math.min(1, s.work / (duration * cycles));
        }
        marker.update(t, progress, dark, reduced);
        continue;
      }
      const recovered = s.harvested[id] ?? -999;
      const growth = reduced ? 1 : T.MathUtils.smoothstep(s.time - recovered, 0, tall ? 3 : 1.4);
      if (flock) {
        flock.body.visible = !depleted;
        flock.body.scale.setScalar(0.65 + 0.35 * growth);
        flock.body.position.y = 0.655 * (1 - flock.body.scale.y);
        const near = 1 - T.MathUtils.smoothstep(Math.hypot(s.x - p.x, s.z - p.z), 1.86, 6);
        const graze =
          (1 - near) *
          (1 - weather.flurry * 0.7) *
          (0.94 - 0.85 * T.MathUtils.smoothstep(sin(t * 0.72 + id), 0.22, 0.84));
        const glance = Math.sin(Math.atan2(s.x - p.x, s.z - p.z) - base);
        flock.neck.rotation.set(
          -0.61 + 1.45 * graze - 0.19 * sin(PI * Math.min(1, age * 3)),
          0.16 * sin(t * 0.76 + id) + near * glance * 0.56,
          0,
          'YXZ',
        );
        flock.head.rotation.x = graze * 1.036 + 0.036 * sin(t * 7 + id) - flock.neck.rotation.x;
        flock.head.rotation.y = 0.114 * sin(t * 0.83 + id) + near * glance * 0.32;
      } else if (tall) {
        if (remains) remains.visible = depleted || growth < 1;
        if (!depleted) vanish.delete(id);
        if (depleted && !vanish.has(id)) {
          vanish.set(id, age < 1 ? s.time : -50);
          // Set the fall plane away from the last axe strike without
          // changing the tree's original heading.
          const yaw = Math.atan2(s.x - p.x, s.z - p.z);
          shade.rotateOnWorldAxis(up, site.rotation.y - yaw);
          site.rotation.y = yaw;
          model.rotation.y = base - site.rotation.y;
        }
        const k = Math.min(1, (s.time - (vanish.get(id) ?? 0)) / 0.86);
        model.visible = !depleted || (k < 1 && !reduced);
        model.rotation.x = depleted
          ? -1.44 * k * k
          : reduced
            ? 0
            : 0.037 * sin(age * 24) * Math.exp(-age * 7);
        model.position.y = depleted ? -0.14 * k ** 5 : 0;
        const scale = depleted ? 1 - T.MathUtils.smoothstep(k, 0.76, 1) : 0.14 + 0.86 * growth;
        model.scale.setScalar(p.size * scale);
        shade.scale.setScalar(depleted ? 0.96 : 3);
      } else {
        // Keep the rooted plant, cracked rock or open skep after a harvest.
        if (remains) {
          model.visible = !depleted;
          remains.visible = depleted || growth < 0.95;
          model.scale.setScalar(p.size * (0.31 + 0.69 * growth));
        } else {
          model.scale.setScalar(
            p.size * (s.groves.trees[id] ? 0.35 : depleted ? 0.53 : 0.53 + 0.47 * growth),
          );
        }
        model.rotation.z = reduced ? 0 : 0.09 * sin(age * 30) * Math.exp(-age * 9);
      }
    }
  }
  return { update, candidates, hit: (p: Site) => hitTime.set(p.id, s.time) };
}
