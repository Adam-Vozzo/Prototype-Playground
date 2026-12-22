import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const cedar = 0xd78449,
  honey = 0xf2ae6c,
  teal = 0x338e86,
  cream = 0xfff2cb;

function grain() {
  const image = document.createElement('canvas');
  image.width = 512;
  image.height = 128;
  const c = image.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 512, 128);
  let seed = 942;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 780; i++) {
    const x = rand() * 550 - 25,
      y = rand() * 128;
    c.beginPath();
    c.moveTo(x - rand() * 64, y);
    c.quadraticCurveTo(x, y + rand() * 7, x + rand() * 64, y);
    c.lineWidth = rand() * 1.8;
    c.strokeStyle = i % 3 ? '#98573514' : '#2e172119';
    c.stroke();
  }
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// One batch for varnished planks and one for hardware per landmark. They can
// be culled separately when a phone in portrait only sees a sliver of the park.
function workshop(root: T.Group, wood: T.Material, paint: T.Material) {
  const timber: T.BufferGeometry[] = [],
    details: T.BufferGeometry[] = [];
  function part(source: T.BufferGeometry, color: number, x: number, y: number, z: number, plank = false) {
    const g = source.index ? source.toNonIndexed() : source;
    const n = g.attributes.position.count;
    const colors = new Float32Array(3 * n),
      tint = new T.Color(color);
    for (let i = 0; i < n; i++) tint.toArray(colors, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (!plank) g.deleteAttribute('uv');
    (plank ? timber : details).push(g.translate(x, y, z));
  }
  function board(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
  ) {
    const alongZ = d > w;
    const g = new RoundedBoxGeometry(Math.max(w, d), h, Math.min(w, d), 1, 0.031);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + x + z, uv.getY(i) + timber.length * 0.29);
    if (alongZ) g.rotateY(Math.PI / 2);
    part(g.rotateX(rx).rotateZ(rz), color, x, y, z, true);
  }
  function drum(color: number, x: number, y: number, z: number, r: number, h: number) {
    part(new T.CylinderGeometry(r, r, h, 14), color, x, y, z);
  }
  function bolt(x: number, y: number, z: number) {
    drum(0x735043, x, y + 0.003, z, 0.041, 0.011);
    part(new T.SphereGeometry(0.034, 8, 4).scale(1, 0.63, 1), 0xc2c6c1, x, y + 0.009, z);
  }
  function flush() {
    for (const pieces of [timber, details]) {
      const mesh = new T.Mesh(mergeGeometries(pieces), pieces === timber ? wood : paint);
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    timber.length = details.length = 0;
  }
  return { part, board, drum, bolt, flush };
}

// Sweep the moulded plastic cross-section along the same cubic curve the
// paws use. The sides gradually flare out and flatten at the bottom.
function chute() {
  const profile = [
    [-1.08, -0.05],
    [-1.08, 0.166],
    [-1.059, 0.212],
    [-1.02, 0.223],
    [-0.98, 0.207],
    [-0.967, 0.17],
    [-0.96, 0.065],
    [-0.936, 0.022],
    [-0.881, 0.003],
    [-0.836, 0],
    [-0.64, 0],
  ];
  profile.push(
    ...profile
      .slice()
      .reverse()
      .map(([x, y]) => [-x, y]),
    [1.036, -0.09],
    [-1.036, -0.09],
    [-1.08, -0.05],
  );
  const grid = new T.PlaneGeometry(1, 1, profile.length - 1, 40);
  const pos = grid.attributes.position,
    colors = new Float32Array(3 * pos.count);
  const yellow = new T.Color(0xffc423);
  for (let j = 0; j <= 40; j++) {
    const t = j / 40,
      lip = T.MathUtils.smoothstep(t, 0.7, 1);
    const z = -0.46 + 2.64 * t,
      y = 1.28 - 1.04 * T.MathUtils.smoothstep(t, 0, 1);
    profile.forEach(([u, v], i) => {
      const k = j * profile.length + i;
      const side = Math.abs(u);
      pos.setXYZ(k, u * (1 + 0.057 * lip), y + v * (1 - 0.76 * lip), z - 0.15 * side ** 8 * lip);
      const shade = side > 0.9 && v < 0.19 ? 0.73 : v > 0.19 ? 1.25 : 1;
      yellow
        .clone()
        .multiplyScalar(shade)
        .toArray(colors, 3 * k);
    });
  }
  grid.setAttribute('color', new T.BufferAttribute(colors, 3));
  grid.computeVertexNormals();
  return new T.Mesh(grid, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.29 }));
}

function tower(root: T.Group, kit: ReturnType<typeof workshop>) {
  const { board, drum, part, bolt } = kit;
  const cx = -3.65;
  const slide = chute();
  slide.position.x = cx;
  slide.castShadow = slide.receiveShadow = true;
  root.add(slide);
  const rainbow = [0xf2846e, 0xffc14c, 0x95d6a2, 0x72bedf, 0xcfa7e4];
  for (let i = 0; i < 5; i++) {
    const z = -2.64 - 0.4 * i,
      y = 1.28 - ((i + 1) * 1.04) / 6;
    board(rainbow[i], cx, y - 0.089, z, 2.2, 0.178, 0.398);
    for (const s of [-1, 1]) bolt(cx + s * 0.92, y, z);
  }
  for (let i = 0; i < 8; i++) {
    const z = -2.44 + ((i + 0.5) * 1.98) / 8;
    board(i % 2 ? 0x79c6b8 : 0x86d1bf, cx, 1.218, z, 2.2, 0.124, 0.24);
    for (const s of [-1, 1]) bolt(cx + s * 0.801, 1.28, z);
  }
  for (const s of [-1, 1]) {
    const x = cx + s * 1.035;
    board(cedar, x, 1.09, -1.45, 0.16, 0.17, 2.05);
    board(honey, x, 1.69, -1.45, 0.128, 0.12, 1.83);
    board(cedar, cx + s * 1.153, 0.76, -3.46, 0.128, 0.16, 2.27, -Math.atan(1.04 / 2.4));
    for (let i = 0; i < 6; i++)
      board(i % 2 ? teal : 0x65b9a8, x, 1.45, -2.09 + i * 0.255, 0.079, 0.379, 0.105);
    for (const z of [-2.36, -0.54]) {
      drum(cedar, x, 1.018, z, 0.141, 1.592);
      drum(teal, x, 1.75, z, 0.149, 0.091);
      drum(honey, x, 1.818, z, 0.143, 0.066);
      drum(0xe29359, x, 1.852, z, 0.088, 0.006);
      drum(0xffca88, x, 1.856, z, 0.072, 0.006);
    }
  }
  // A swallowtail pennant on the outer post points away from the play area.
  const px = cx - 1.035;
  drum(cream, px, 2.143, -0.54, 0.026, 0.63);
  part(new T.SphereGeometry(0.055, 10, 6), 0xffae2d, px, 2.473, -0.54);
  const shape = new T.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(-0.61, 0.04);
  shape.lineTo(-0.483, -0.127);
  shape.lineTo(-0.62, -0.28);
  shape.lineTo(0, -0.31);
  const flag = new T.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false });
  part(flag.rotateX(-0.86).rotateY(0.14), 0xf35744, px, 2.42, -0.54);
  const stripe = new T.BoxGeometry(0.062, 0.299, 0.02).translate(-0.099, -0.152, 0.017);
  part(stripe.rotateX(-0.86).rotateY(0.14), cream, px, 2.42, -0.54);
  kit.flush();
}

function gingham() {
  const image = document.createElement('canvas');
  image.width = image.height = 512;
  const c = image.getContext('2d')!;
  c.fillStyle = '#fff8e8';
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = 'rgba(212, 32, 49, .61)';
  for (let i = 0; i < 512; i += 64) {
    c.fillRect(i, 0, 32, 512);
    c.fillRect(0, i, 512, 32);
  }
  c.lineWidth = 6;
  c.strokeStyle = '#fff4d9';
  c.strokeRect(7, 7, 498, 498);
  c.lineWidth = 2;
  c.strokeStyle = '#b34943';
  c.setLineDash([4, 4]);
  c.strokeRect(7, 7, 498, 498);
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(2.18, 2.18, 44, 28);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      z = -p.getY(i);
    const d = Math.max(0, Math.abs(u) - 0.79);
    const fold = d * (0.13 + 0.118 * Math.sin(23 * z + u));
    const x = d ? Math.sign(u) * (0.79 + Math.min(d, 0.047) + fold) : u;
    p.setXYZ(i, x, 2.254 - Math.max(0, d - 0.022) + fold * 0.55, z + 0.02 * u);
  }
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 0.95, side: T.DoubleSide }));
  mesh.position.set(4.47, 0, -0.92);
  mesh.receiveShadow = mesh.castShadow = true;
  return mesh;
}

function picnic(root: T.Group, kit: ReturnType<typeof workshop>) {
  const { board, bolt, part, drum } = kit;
  const cx = 4.47;
  for (let i = -2; i <= 2; i++) board(i % 2 ? cedar : honey, cx + i * 0.328, 2.187, -0.54, 0.32, 0.106, 3.16);
  for (const s of [-1, 1]) {
    const z = -0.54 + s * 1.16;
    board(0xab6036, cx, 1.66, z, 2.86, 0.145, 0.163);
    board(cedar, cx, 2.067, z, 1.55, 0.14, 0.155);
    for (const t of [-1, 1]) {
      board(cedar, cx + 0.748 * t, 1.783, z, 0.177, 0.84, 0.16, 0, t * 0.51);
      board(t > 0 ? honey : 0xe99857, cx + 1.16 * s + t * 0.15, 1.787, -0.54, 0.291, 0.106, 3.16);
      for (const v of [-1, 1]) bolt(cx + 1.16 * s + t * 0.15, 1.84, -0.54 + v * 1.16);
    }
  }
  root.add(gingham());
  // Keep the near end of the runner clear for the treat and the landing paws.
  const bx = 4.118,
    bz = -1.655;
  for (let i = 0; i < 5; i++)
    board(i % 2 ? 0xe89c4f : 0xf5b85b, bx, 2.283 + i * 0.06, bz, 0.674 + i * 0.024, 0.062, 0.47 + i * 0.016);
  for (let i = -2; i <= 2; i++) {
    board(0xd98d4b, bx + i * 0.15, 2.567, bz, 0.145, 0.048, 0.538);
    bolt(bx + i * 0.15, 2.592, bz - 0.19);
  }
  for (const s of [-1, 1]) {
    board(0x8c422b, bx + 0.2 * s, 2.603, bz, 0.076, 0.033, 0.56);
    board(0x8c422b, bx + 0.2 * s, 2.429, bz + 0.267, 0.076, 0.324, 0.03);
    board(0xffc846, bx + 0.2 * s, 2.625, bz + 0.183, 0.091, 0.035, 0.073);
  }
  part(new T.TorusGeometry(0.17, 0.033, 7, 16, Math.PI).rotateX(-0.62), 0x874324, bx, 2.614, bz + 0.053);
  drum(0x228a87, 4.977, 2.54, -1.776, 0.139, 0.567);
  drum(cream, 4.977, 2.729, -1.776, 0.142, 0.044);
  drum(0x295e67, 4.977, 2.847, -1.776, 0.113, 0.077);
  drum(cream, 4.977, 2.907, -1.776, 0.094, 0.049);
  drum(0x397eae, 4.775, 2.286, -1.392, 0.216, 0.062);
  drum(0xffffee, 4.775, 2.318, -1.392, 0.193, 0.014);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    part(
      new T.SphereGeometry(0.087, 10, 6),
      [0xf34730, 0xffae12, 0x89bd3e][i],
      4.775 + 0.094 * Math.sin(a),
      2.397,
      -1.392 + 0.094 * Math.cos(a),
    );
  }
  kit.flush();
}

export function makeFurniture() {
  const root = new T.Group();
  const kit = workshop(
    root,
    new T.MeshStandardMaterial({ vertexColors: true, map: grain(), roughness: 0.73 }),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48 }),
  );
  tower(root, kit);
  picnic(root, kit);
  return root;
}
