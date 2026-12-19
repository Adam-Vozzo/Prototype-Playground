import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI } = Math;

// Build each articulated piece in local coordinates, then batch its coloured surfaces.
export function part(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.position.set(x, y, z);
  parent.add(node);
  const pieces: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, c: number, x: number, y: number, z: number, roll = 0) {
    g.rotateZ(roll).translate(x, y, z);
    const rgb = new T.Color(c),
      colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    pieces.push(g);
  }
  function oval(c: number, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) {
    add(new T.SphereGeometry(1, 20, 14).scale(w, h, d), c, x, y, z, roll);
  }
  function finish(sculpted = false) {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    // Painted fill preserves the miniature's features under the brim at night.
    material.customProgramCacheKey = () => (sculpted ? 'sculpted' : 'painted');
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        ${
          sculpted
            ? `
        float key=max(0.,dot(normal,normalize(vec3(-.69,.5,.68))));
        float edge=pow(1.-abs(normal.z),3.);
        outgoingLight=diffuseColor.rgb*(.19+.87*key)+outgoingLight*.19+vec3(.024,.05,.095)*edge;
        `
            : 'outgoingLight=diffuseColor.rgb*.63+outgoingLight*.32;'
        }
        #include <opaque_fragment>
      `,
      );
    };
    node.add(new T.Mesh(mergeGeometries(pieces), material));
    pieces.forEach((g) => g.dispose());
    return node;
  }
  return { node, add, oval, finish };
}

export function seatForRanni(scene: T.Scene) {
  // Anchor both the seated figure and the rock to the same contact plane.
  const seat = new T.Group();
  seat.position.set(1.19, 1.04, 1.49);
  seat.rotation.y = -0.15;
  scene.add(seat);
  const stone = part(seat);
  const boulder = new T.SphereGeometry(1, 48, 32);
  const surface = boulder.attributes.position;
  const rounded = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62;
  for (let i = 0; i < surface.count; i++) {
    const x = surface.getX(i),
      y = surface.getY(i),
      z = surface.getZ(i);
    const grain = 0.044 * sin(7 * x + 3 * z) * cos(6 * z - 2 * y) + 0.022 * cos(10 * y + 8 * x);
    surface.setXYZ(
      i,
      rounded(x) * (0.89 + grain),
      rounded(y) * 0.54 + grain - 0.59,
      rounded(z) * (0.77 + grain) - 0.07,
    );
  }
  boulder.computeVertexNormals();
  stone.add(boulder, 0x596773, 0, 0, 0);
  stone.oval(0x39543b, 0, -0.091, -0.133, 0.89, 0.157, 0.69);
  for (let i = 0; i < 52; i++) {
    const a = i * 2.4;
    if (cos(a) > 0.49) continue;
    const size = 0.12 + 0.065 * sin(5 * a);
    stone.oval(
      [0x526d3b, 0x344932, 0x698345][i % 3],
      0.8 * sin(a),
      -0.141 + 0.057 * sin(3 * a),
      0.671 * cos(a) - 0.07,
      size,
      size * 0.86,
      size,
    );
  }
  stone.oval(0x455661, 0.61, -0.725, 0.35, 0.385, 0.383, 0.396);
  stone.oval(0x606872, 0.38, -0.823, 0.594, 0.298, 0.227, 0.236);
  stone.finish();
  return seat;
}

export function chibi(seat: T.Group) {
  const skin = 0x7ea2d4,
    shadow = 0x354568,
    ice = 0x6eeeff;
  const figure = part(seat);
  const head = part(figure.node, 0, 1.49, 0);
  head.oval(0x284371, 0, 0.03, -0.16, 0.65, 0.62, 0.54);
  head.oval(skin, 0, 0, 0.08, 0.568, 0.533, 0.505);
  const eye = part(head.node, 0.216, -0.053, 0.553);
  eye.oval(0x071225, 0, 0, 0, 0.102, 0.155, 0.064);
  eye.oval(0x2278ac, 0, -0.018, 0.047, 0.068, 0.106, 0.031);
  eye.oval(ice, 0.004, -0.046, 0.074, 0.044, 0.066, 0.014);
  eye.oval(0xe9ffff, -0.029, 0.04, 0.076, 0.031, 0.04, 0.016);
  eye.finish();
  head.oval(0x102443, -0.212, -0.063, 0.555, 0.128, 0.029, 0.024, 0.12);
  head.oval(ice, -0.217, -0.161, 0.535, 0.035, 0.088, 0.027, -0.21);
  head.oval(0xc4fdff, -0.21, -0.137, 0.554, 0.071, 0.019, 0.012, 0.28);
  head.oval(0x263056, 0, -0.255, 0.532, 0.056, 0.019, 0.018);
  // The spirit's other eye and profile share the closed eye's side of the face.
  const spirit = new T.Mesh(
    new T.SphereGeometry(1, 36, 28),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 n;
      void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 n;
      void main(){float rim=pow(1.-abs(normalize(n).z),2.);
      gl_FragColor=vec4(.29,.68,1.,.17+.78*rim);}`,
    }),
  );
  spirit.scale.set(0.396, 0.445, 0.29);
  spirit.position.set(-0.495, -0.019, 0.284);
  head.node.add(spirit);
  head.oval(0x96eeff, -0.642, -0.054, 0.559, 0.069, 0.089, 0.024);
  head.oval(0x1d578c, -0.64, -0.048, 0.58, 0.031, 0.066, 0.017);
  head.oval(0x9dc1f3, -0.538, -0.241, 0.542, 0.051, 0.012, 0.012);

  // Cut the robe into flutes, gathering the cloth at the waist.
  const robe = new T.LatheGeometry(
    [
      [0, -0.03],
      [0.602, 0],
      [0.645, 0.043],
      [0.564, 0.177],
      [0.49, 0.282],
      [0.418, 0.328],
      [0.306, 0.551],
      [0.268, 0.68],
      [0.335, 1.01],
      [0, 1.09],
    ].map(([x, y]) => new T.Vector2(x, y)),
    96,
  );
  const cloth = robe.attributes.position;
  for (let i = 0; i < cloth.count; i++) {
    const x = cloth.getX(i),
      z = cloth.getZ(i),
      y = cloth.getY(i);
    const fold = sin(14 * Math.atan2(x, z) + y * 1.6);
    // Shape the fabric over her knees and let the hem spill over the front edge.
    const lap = Math.max(0, z) * (1 - T.MathUtils.smoothstep(y, 0.3, 0.55));
    const drop = 1 - T.MathUtils.smoothstep(y, 0, 0.25);
    cloth.setXYZ(
      i,
      x * (1 + 0.065 * fold),
      y + 0.021 * fold - 0.51 * drop * lap,
      z * (1 + 0.055 * fold) + lap * (0.55 - 0.21 * drop),
    );
  }
  robe.computeVertexNormals();
  figure.add(robe, 0x8895b1, 0, 0, 0);
  figure.oval(0x27354c, 0, 0.64, -0.264, 0.69, 0.746, 0.39);
  figure.oval(0x94744b, 0, 1.019, 0.332, 0.109, 0.104, 0.038);
  figure.oval(ice, 0, 1.019, 0.367, 0.048, 0.065, 0.026);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.39;
      const points = Array.from({ length: 12 }, (_, j) => {
        const f = j / 11;
        return new T.Vector3(
          s * (0.44 + 0.16 * sin(a) + 0.13 * f + 0.063 * sin(8 * f + a)),
          0.325 - f * (0.86 + 0.22 * sin(a)),
          0.26 - 0.11 * i + 0.051 * sin(f * 9),
        );
      });
      thread(head, points, 0.077, [0x425a94, 0x82afda, 0x527abd][i % 3]);
    }
    head.oval(0x5b86bf, s * 0.375, 0.301, 0.407, 0.127, 0.3, 0.104, s * 0.68);
    // Layered fur mantle, with braided cords on the leading edges.
    for (let j = 0; j < 28; j++) {
      const f = (j % 7) / 6,
        a = Math.floor(j / 7);
      figure.oval(
        [0x32405d, 0x49567a, 0x28344e, 0x617191][(j * 7 + a) % 4],
        s * (0.364 + 0.29 * f + 0.04 * a),
        0.981 - 0.77 * f,
        -0.27 + a * 0.136,
        0.14,
        0.276,
        0.13,
        s * (0.19 + 0.22 * sin(j)),
      );
    }
    for (let i = 0; i < 16; i++) {
      const f = i / 15;
      figure.oval(
        i % 2 ? 0x917659 : 0x594635,
        s * (0.32 + 0.39 * f),
        1.05 - f * 0.99,
        0.283,
        0.066,
        0.078,
        0.058,
        s * (i % 2 ? 0.55 : -0.55),
      );
    }
    // Upper hands meet at the fingertips; the second pair rests across the lap.
    for (const upper of [false, true]) {
      const y = upper ? 0.745 : 0.34;
      figure.oval(shadow, s * 0.343, y, 0.342, 0.128, 0.222, 0.132, -s * (upper ? 0.96 : 1.42));
      figure.oval(
        0x4670a6,
        s * 0.142,
        y + (upper ? 0.077 : 0.012),
        upper ? 0.514 : 0.65,
        0.083,
        0.17,
        0.081,
        s * (upper ? 0.72 : 1.42),
      );
      figure.oval(
        0x95cef6,
        s * 0.083,
        y + (upper ? 0.131 : 0.04),
        upper ? 0.572 : 0.71,
        0.036,
        0.103,
        0.035,
        s * (upper ? 0.72 : 1.42),
      );
    }
  }
  const hat = snowHat(head.node);
  hat.position.y = 0.32;
  hat.rotation.z = -0.068;
  head.finish();
  figure.finish();

  return (t: number) => {
    const pulse = (1 + sin(t * 1.44)) * 0.5;

    head.node.rotation.set(-0.071 + 0.066 * pulse, 0.07 * cos(t * 1.1), 0.042 * sin(t * 1.15));
    eye.node.scale.y = Math.max(0.06, 1 - 1.3 * Math.pow(Math.max(0, cos(t * 1.69 + 1.8)), 145));
  };
}

function thread(piece: ReturnType<typeof part>, points: T.Vector3[], r: number, c: number) {
  piece.add(
    new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 2, r, 6, false),
    c,
    0,
    0,
    0,
  );
}

function snowHat(parent: T.Group) {
  // A rippled brim and a crown that folds down past its own peak.
  const hat = part(parent, 0, 0, 0);
  const brim = new T.LatheGeometry(
    [
      [0.48, 0.058],
      [0.86, 0.023],
      [1.21, -0.128],
      [1.34, -0.189],
      [1.35, -0.153],
      [1.24, -0.061],
      [0.81, 0.155],
      [0.53, 0.224],
    ].map(([x, y]) => new T.Vector2(x, y)),
    100,
  );
  const rim = brim.attributes.position;
  for (let i = 0; i < rim.count; i++) {
    const x = rim.getX(i),
      z = rim.getZ(i),
      a = Math.atan2(x, z);
    rim.setXYZ(i, x, rim.getY(i) + 0.082 * cos(4 * a) + 0.19 * z - 0.055 * sin(3 * a), z * 0.79);
  }
  brim.computeVertexNormals();
  hat.add(brim, 0x899bb8, 0, 0, 0);
  const rings = [
    [0.68, 0.09, 0, 0],
    [0.592, 0.29, 0, 0],
    [0.508, 0.38, -0.03, 0],
    [0.5, 0.44, -0.019, 0],
    [0.381, 0.656, -0.041, 0.09],
    [0.341, 0.76, -0.014, 0.18],
    [0.29, 0.898, 0.05, 0.35],
    [0.228, 1.012, 0.193, 0.97],
    [0.161, 1.017, 0.362, 1.84],
    [0.105, 0.894, 0.514, 2.49],
    [0.066, 0.751, 0.583, 2.86],
    [0, 0.508, 0.63, 3.1],
  ];
  const crown = new T.LatheGeometry(
    rings.map(([r, y]) => new T.Vector2(r, y)),
    64,
  );
  const pos = crown.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [, y, offset, bend] = rings[i % rings.length];
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setXYZ(i, offset + x * cos(bend), y - x * sin(bend) + 0.026 * sin(z * 9 + x * 5 + y * 12), z);
  }
  crown.computeVertexNormals();
  hat.add(crown, 0xabbad0, 0, 0, 0);
  for (const braid of [-1, 1]) {
    thread(
      hat,
      Array.from({ length: 161 }, (_, j) => {
        const a = (j * PI) / 80;
        return new T.Vector3(
          0.709 * sin(a),
          0.212 + 0.062 * braid * sin(12 * a) + 0.065 * cos(4 * a) + 0.136 * cos(a),
          0.582 * cos(a),
        );
      }),
      0.033,
      braid < 0 ? 0x354268 : 0xb5c8e4,
    );
  }
  return hat.finish();
}
