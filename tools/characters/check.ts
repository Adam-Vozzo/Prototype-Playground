import * as T from 'three';
import { cageGeometry } from '../../src/prototypes/characters/cage';
import { createModel } from '../../src/prototypes/characters/loader';
import { bindVesperStance } from '../../src/prototypes/characters/pose';
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 80);
const models = [createModel(false), createModel(true)];
scene.add(new T.HemisphereLight(0xffffff, 0x9999aa, 1.8));
const light = new T.DirectionalLight(0xffffff, 2.2);
light.position.set(5, 8, 4);
scene.add(light);
// A camera-specific hip rotation once left a boot floating even though
// the neutral Blender scene passed. Check the actual exported poses too.
function verifyStance(group: T.Group) {
  const pose = bindVesperStance(group);
  const head = group.getObjectByName('Gaze')!;
  const feet = ['Ankle_boot', 'Ankle_boot001', 'Tapered_heel', 'Tapered_heel001'];
  for (const i of [0, 1, 2]) {
    head.rotation.set(0, 0, 0);
    pose(i);
    group.updateMatrixWorld(true);
    for (const name of feet) {
      const contact = new T.Box3().setFromObject(group.getObjectByName(name)!, true).min.y;
      if (Math.abs(contact) > 0.0001) throw Error(`Vesper view ${i}, ${name} floor offset ${contact}`);
    }
  }
}
export async function run(n: number, j: number) {
  const { group, shadows } = await models[n];
  if (n && j === 0) verifyStance(group);
  const wire = j === 4;
  const subject = wire ? new T.Group() : group;
  if (wire) {
    const surface = new T.MeshBasicMaterial({
      color: n ? 0x364f4e : 0xffdae4,
      side: T.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const pen = new T.LineBasicMaterial({ color: n ? 0xffe1da : 0x281d2a });
    group.traverse((o) => {
      if (!o.userData.cagePoints || o.userData.cagePoints[0] < 0) return;
      const { edges, fill } = cageGeometry(o);
      const lines = new T.LineSegments(edges, pen);
      lines.renderOrder = 1;
      subject.add(new T.Mesh(fill, surface), lines);
    });
  }
  // Isolate the palm for the inward camera, where the body would block the hand.
  const surroundings: T.Mesh[] = [];
  if (j === 3)
    group.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const cage = o.userData.cagePoints ?? o.parent?.userData.cagePoints;
      if (!cage || cage[0] < 0) surroundings.push(o);
    });
  scene.add(subject);
  const w = j ? 380 : 280,
    h = j ? 390 : 678;
  const handViews = [
    [n ? -0.44 : -0.76, n ? 0.19 : 0],
    [0, 0],
    [-1.57, 0],
    [-2.65, 0],
    [1.18, 0],
    [-0.68, -0.48],
  ];
  const columns = j >= 3 ? handViews.length : j ? 4 : 5;
  r.setSize(w * columns, h * (j && !wire ? 2 : 1));
  r.setClearColor(wire ? (n ? 0x526c6b : 0xffdae4) : n ? 0x526c6b : 0x4dc6db);
  r.autoClear = false;
  r.clear();
  if (!wire) shadows.apply(r, scene, group, 0, !!n);
  scene.overrideMaterial = j === 2 ? new T.MeshStandardMaterial({ color: 0xcccccc }) : null;
  let views = j
    ? [
        [0, 4.5, 0, -0.57, 0.24, 1.52],
        [0, 4.1, 0, 2.68, 0.23, 1.75],
        [0.84, 2.94, 0.08, -1.1, 0, 0.82],
        [0, 0.3, 0, -0.48, -1.32, 2.56],
        [0, 5.26, 0, 0.59, -0.25, 1.83],
        [0, 4.68, 0, 1.91, 0.85, 1.68],
        [0, 3.16, 0, 2.68, 0.03, 1.92],
        [0, 2.29, 0, -0.4, 0.08, 1.81],
      ]
    : [0, -1.57, 3.14, 1.57, 0.75].map((a) => [0, 3, 0, a, 0.025, 6.45]);
  const clay = new T.MeshStandardMaterial({ color: 0xcccccc });
  if (j >= 3) {
    views = (wire ? handViews : [...handViews, ...handViews]).map(([yaw, tilt]) => [
      n ? 0.88 : 0.702,
      n ? 2.84 : 2.997,
      n ? 0.106 : 0.139,
      yaw,
      tilt,
      n ? 0.56 : 0.83,
    ]);
  }
  views.forEach(([x, y, z, yaw, tilt, H], i) => {
    if (j === 3 && i === columns) scene.overrideMaterial = clay;
    for (const m of surroundings) m.visible = i % columns !== 4;
    cam.top = H / 2;
    cam.bottom = -H / 2;
    cam.right = (H * w) / h / 2;
    cam.left = -cam.right;
    cam.position.set(
      x - 12 * Math.sin(yaw) * Math.cos(tilt),
      y + 12 * Math.sin(tilt),
      z + 12 * Math.cos(yaw) * Math.cos(tilt),
    );
    cam.lookAt(x, y, z);
    cam.updateProjectionMatrix();
    r.setViewport((i % columns) * w, i < columns && j && !wire ? h : 0, w, h);
    r.render(scene, cam);
  });
  for (const m of surroundings) m.visible = true;
  scene.remove(subject);
  return r.domElement.toDataURL();
}
