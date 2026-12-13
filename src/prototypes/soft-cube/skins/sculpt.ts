import { Vector3, type BufferGeometry } from 'three';

// Sculpt once in rest space. Sample the same tangent frame on both copies
// of a box edge, so specular reflections don't break at UV seams.
export function sculpt(geometry: BufferGeometry, shape: (p: Vector3) => void) {
  const { position, normal } = geometry.attributes;
  const p = new Vector3(), n = new Vector3(), a = new Vector3(), b = new Vector3();
  for (let i=0; i<position.count; i++) {
    p.fromBufferAttribute(position,i);
    n.fromBufferAttribute(normal,i);
    if (Math.abs(n.y)<.8) a.set(0,1,0);
    else a.set(1,0,0);
    a.cross(n).normalize().multiplyScalar(.001);
    b.crossVectors(n,a);
    a.add(p);
    b.add(p);
    shape(p);
    shape(a);
    shape(b);
    n.crossVectors(a.sub(p),b.sub(p)).normalize();
    position.setXYZ(i,p.x,p.y,p.z);
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  geometry.computeBoundingSphere();
}
