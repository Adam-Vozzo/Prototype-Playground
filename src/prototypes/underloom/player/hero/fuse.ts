import * as T from 'three';

/** Shares a point (rest position, in the root's space) between joints. Weights should add up to 1; four at most. */
export type Share = (p: T.Vector3) => [joint: T.Object3D, weight: number][];

/**
 * Turns a model made of rigid parts into one skinned mesh per material: a whole character in one draw call.
 *
 * Call it once, after `skin.dress(root)`, with the root at rest. Nothing else changes: keep moving, scaling and
 * parenting the same joints and parts as before, and hide a part by scaling it to 0. `soft` lets a named part bend
 * between several joints, for hems and collars.
 */
export function fuse(root: T.Object3D, soft: Record<string, Share> = {}): T.SkinnedMesh[] {
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert();
  const groups = new Map<T.Material, T.Mesh[]>();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || !o.visible) return;
    const m = o.material as T.Material;
    groups.set(m, [...(groups.get(m) ?? []), o]);
  });
  const p = new T.Vector3(),
    n = new T.Vector3(),
    c = new T.Color(),
    rest = new T.Matrix4(),
    turn = new T.Matrix3();
  return [...groups].map(([material, parts]) => {
    const joints: T.Object3D[] = [],
      position: number[] = [],
      normal: number[] = [],
      uv: number[] = [],
      color: number[] = [],
      skinIndex: number[] = [],
      skinWeight: number[] = [],
      index: number[] = [];
    const id = (j: T.Object3D) => {
      const i = joints.indexOf(j);
      return i < 0 ? joints.push(j) - 1 : i;
    };
    for (const part of parts) {
      const g = part.geometry as T.BufferGeometry,
        a = g.attributes,
        first = position.length / 3,
        share = soft[part.name];
      rest.multiplyMatrices(home, part.matrixWorld);
      turn.getNormalMatrix(rest);
      if (!a.normal) g.computeVertexNormals();
      for (let i = 0; i < a.position.count; i++) {
        p.fromBufferAttribute(a.position as T.BufferAttribute, i).applyMatrix4(rest);
        n.fromBufferAttribute(g.attributes.normal as T.BufferAttribute, i).applyMatrix3(turn).normalize();
        position.push(p.x, p.y, p.z);
        normal.push(n.x, n.y, n.z);
        uv.push(a.uv?.getX(i) ?? 0, a.uv?.getY(i) ?? 0);
        if (a.color) c.setRGB(a.color.getX(i), a.color.getY(i), a.color.getZ(i));
        else c.setRGB(1, 1, 1);
        color.push(c.r, c.g, c.b);
        const w = share?.(p) ?? [[part, 1]];
        for (let k = 0; k < 4; k++) {
          skinIndex.push(w[k] ? id(w[k][0]) : 0);
          skinWeight.push(w[k]?.[1] ?? 0);
        }
      }
      // A mirrored part would turn inside out once its negative scale is baked in.
      const flip = rest.determinant() < 0;
      const count = g.index ? g.index.count : a.position.count;
      for (let i = 0; i < count; i += 3)
        for (const k of flip ? [0, 2, 1] : [0, 1, 2]) index.push(first + (g.index ? g.index.getX(i + k) : i + k));
      g.dispose();
      part.layers.mask = 0; // still a joint, no longer drawn
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndex, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWeight, 4));
    g.setIndex(index);
    const mesh = new T.SkinnedMesh(g, material);
    mesh.name = 'fused';
    const back = joints.map((j) => new T.Matrix4().multiplyMatrices(home, j.matrixWorld).invert());
    root.add(mesh);
    mesh.bind(new T.Skeleton(joints as T.Bone[], back), new T.Matrix4());
    // Limbs reach outside the resting shape, so cull with room to spare.
    g.computeBoundingSphere();
    mesh.boundingSphere = g.boundingSphere!.clone();
    mesh.boundingSphere.radius *= 1.7;
    return mesh;
  });
}
