import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from './game';

// The bearing stays directly over the contact patch. The chassis pivots
// above it while the striped drive sphere rolls with distance travelled.
export function rollers(scene: T.Scene) {
  const metal = new T.MeshStandardMaterial({ metalness: 0.72, roughness: 0.3, color: 0x494947 });
  const obsidian = new T.MeshStandardMaterial({ metalness: 0.47, roughness: 0.38, color: 0x1b222a });
  const copper = new T.MeshStandardMaterial({ metalness: 0.66, roughness: 0.25, color: 0xdb8a53 });
  const lamp = new T.MeshBasicMaterial({ color: 0xff3219, toneMapped: false });
  function batch(parts: T.BufferGeometry[], mat: T.Material) {
    const geometry = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
    for (const part of parts) part.dispose();
    const mesh = new T.InstancedMesh(geometry, mat, 48);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    scene.add(mesh);
    return mesh;
  }
  const ball = batch([new T.SphereGeometry(12, 20, 14)], obsidian);
  const tread = batch(
    [new T.TorusGeometry(11.85, 0.54, 5, 28), new T.TorusGeometry(11.85, 0.56, 5, 28).rotateY(Math.PI / 2)],
    metal,
  );
  const hull = batch(
    [
      new RoundedBoxGeometry(19, 17, 10, 2, 4).translate(3, 0, 13),
      new RoundedBoxGeometry(10, 19, 6, 2, 2).translate(6, 0, 14),
    ],
    obsidian,
  );
  const cowling = batch(
    [-1, 1].flatMap((side) => [
      new RoundedBoxGeometry(21, 4, 8, 2, 1.8)
        .rotateZ(-side * 0.35)
        .rotateY(-0.16)
        .translate(1, side * 9, 12),
      new RoundedBoxGeometry(14, 6.3, 3, 2, 1.4).rotateZ(-side * 0.14).translate(1, side * 4.2, 18),
    ]),
    copper,
  );
  const visor = batch(
    [
      new RoundedBoxGeometry(3.3, 11, 4, 2, 1.4).translate(11, 0, 16),
      new RoundedBoxGeometry(8, 1.2, 2, 1, 0.45).translate(5, 0, 18),
    ],
    lamp,
  );
  const meshes = [ball, tread, hull, cowling, visor];
  const pose = new T.Matrix4(),
    rotation = new T.Matrix4(),
    light = new T.Color();
  return {
    update(game: Game) {
      lamp.color.set(game.theme.light);
      let i = 0;
      for (const e of game.enemies) {
        if (
          e.kind !== 'roller' ||
          Math.abs(e.x - game.bot.x) > 340 ||
          Math.abs(e.y - game.bot.y) > game.h / 2 + 44
        )
          continue;
        pose.makeRotationZ(-e.heading).setPosition(e.x, -e.y, 14);
        rotation.makeRotationY(e.roll);
        tread.setMatrixAt(i, rotation.premultiply(pose));
        ball.setMatrixAt(i, pose);
        const lean = Math.min(0.65, Math.hypot(e.vx, e.vy) * 0.004);
        pose.multiply(rotation.makeRotationY(lean));
        hull.setMatrixAt(i, pose);
        cowling.setMatrixAt(i, pose);
        visor.setMatrixAt(i, pose);
        cowling.setColorAt(i, light.setScalar(e.flash > 0 ? 4 : 1));
        i++;
      }
      for (const m of meshes) {
        m.visible = i > 0;
        m.count = i;
        if (i) m.instanceMatrix.needsUpdate = true;
      }
      if (cowling.instanceColor) cowling.instanceColor.needsUpdate = true;
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      for (const mat of [metal, obsidian, copper, lamp]) mat.dispose();
    },
  };
}
