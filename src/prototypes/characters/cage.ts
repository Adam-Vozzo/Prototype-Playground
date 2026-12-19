import * as T from 'three';

// Use Blender's original edges for line work. Triangles only mask the far side.
export function cageGeometry(node: T.Object3D) {
  const { cagePoints, cageEdges, cageFill } = node.userData;
  const positions = new T.Float32BufferAttribute(cagePoints, 3);
  const geometry = (indices: number[]) => {
    const result = new T.BufferGeometry();
    result.setAttribute('position', positions);
    result.setIndex(indices);
    return result;
  };
  return { edges: geometry(cageEdges), fill: geometry(cageFill) };
}
