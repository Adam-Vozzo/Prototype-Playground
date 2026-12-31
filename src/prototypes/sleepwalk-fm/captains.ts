import * as T from 'three';
import { bake, ball, box, enamel, group, ink, mesh, rod, shadow, tau, v } from './shapes.ts';
import type { Flock } from './flock.ts';

const sides = [-1, 1];
const cream = 0xffedcc,
  gold = 0xffb526,
  berry = 0xe71648;

// Bake the parts that move together in their joint's own coordinates.
function piece(parent: T.Object3D, sculpt: (g: T.Group) => void) {
  const g = new T.Group();
  sculpt(g);
  return mesh(parent, bake(g), enamel());
}

function cord(g: T.Group, tint: number, r: number, ...points: T.Vector3[]) {
  return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points), 16, r, 8), tint);
}

function walker(scene: T.Object3D, shade: boolean) {
  const root = group(scene),
    body = group(root, 0, 0.55);
  root.name = shade ? 'Trio' : 'Velvet';
  const boots = sides.map((s) => {
    const foot = group(root, s * (shade ? 0.19 : 0.135), 0.12);
    const leather = shade ? 0xff6718 : berry;
    piece(foot, (g) => {
      const w = shade ? 0.15 : 0.122;
      ball(g, 0x431637, 0, -0.074, 0.04, w, 0.045, w * 1.47);
      ball(g, leather, 0, -0.017, 0.048, w, 0.093, w * 1.48, 18);
      rod(g, shade ? leather : cream, v(0, 0, 0), v(0, 0.53, 0), w * 0.65, w * 0.8);
      if (shade) rod(g, 0xff952a, v(0, 0.13, 0), v(0, 0.19, 0), 0.135, 0.146);
      else {
        for (let j = 0; j < 3; j++)
          rod(g, 0xf95a91, v(0, 0.146 + j * 0.14, 0), v(0, 0.21 + j * 0.14, 0), 0.092, 0.094);
        ball(g, leather, 0, 0.054, 0, 0.103, 0.039, 0.112);
        ball(g, gold, s * 0.1, 0.058, 0, 0.026);
      }
    });
    return foot;
  });
  const floor = group(scene);
  const shadeMesh = shadow(floor, 1);
  shadeMesh.setMatrixAt(0, new T.Matrix4().makeScale(0.54, 1, 0.45).setPosition(0, 0.024, 0));
  mesh(
    floor,
    new T.RingGeometry(0.691, 0.751, 48).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: shade ? 0xff48f2 : 0xfff7a5 }),
    0,
    0.032,
  );
  let phase = 0;
  function step(p: Flock['player'] | NonNullable<Flock['rival']>, dt: number, calm: boolean) {
    root.position.set(p.x, 0, p.z);
    floor.position.copy(root.position);
    root.rotation.y = 'angle' in p ? p.angle : Math.atan2(p.vx, p.vz);
    const speed = Math.hypot(p.vx, p.vz);
    const motion = Math.min(1, speed / 3.2);
    phase = (phase + dt * tau * Math.min(4.25, speed / (shade ? 1.84 : 2.16))) % tau;
    const sway = Math.sin(phase) * motion;
    const bounce = Math.abs(Math.cos(phase)) * motion;
    boots.forEach((foot, i) => {
      const s = sides[i];
      const lift = Math.max(0, Math.cos(phase) * s) * motion;
      foot.position.z = (shade ? 0.18 : 0.22) * s * sway;
      foot.position.y = 0.12 + lift * (shade ? 0.175 : 0.125);
      foot.position.x = s * (shade ? 0.19 : 0.135 - lift * 0.066);
      foot.rotation.x = lift * (0.22 - s * sway * 0.48);
    });
    body.position.y = 0.55 + bounce * (calm ? 0.025 : 0.075);
    body.rotation.z = (calm ? 0.035 : shade ? 0.144 : 0.075) * sway;
    body.rotation.x = motion * (shade ? 0.076 : 0.1);
    return sway;
  }
  return { body, step };
}

// A closed, bevelled upper wing. The pigment follows the local surface through
// every fold. The gold spots widen into luminous eyes as the whistle catches.
function wingMaterial() {
  return new T.ShaderMaterial({
    uniforms: { openEye: { value: 0 } },
    vertexShader: `
      varying vec2 cloth;
      varying float light, outside;
      void main(){
        cloth = vec2(position.x, -position.y);
        outside = normal.z;
        light = .81 + .28 * dot(normalMatrix * normal, normalize(vec3(-.5,.72,.55)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float openEye;
      varying vec2 cloth;
      varying float light, outside;
      float edge(float x, float limit) {
        float aa = max(.002, fwidth(x) * .55);
        return smoothstep(limit-aa,limit+aa,x);
      }
      void main(){
        vec2 d = cloth - vec2(.34,.53);
        vec2 eye = vec2(.78*d.x-.62*d.y,.62*d.x+.78*d.y);
        float r = length(eye * vec2(1.,.86));
        float petal = r + .019 * cos(9.*atan(eye.y,eye.x));
        vec3 purple = vec3(.086,.013,.16);
        vec3 pink = vec3(.94,.066,.36);
        vec3 amber = vec3(1.,.58,.025);
        vec3 col = mix(purple, vec3(.31,.027,.22), edge(r,.2));
        col = mix(col,vec3(1.,.426,.186),edge(petal,.25));
        col = mix(col,purple,edge(r,.348));
        col = mix(col,pink,1.-edge(r,.207));
        col = mix(col,amber,1.-edge(r,.149));
        col = mix(col,vec3(1.,.98,.62),openEye*(1.-edge(r,.13)));
        col = mix(col,vec3(.031,.006,.073),1.-edge(length(eye * vec2(1.+.32*openEye,.86)),.075));
        col += openEye * (1.-edge(length(d-vec2(.017,-.034)),.026));
        float fold = cloth.y - (.59*cloth.x + .115*sin(3.85*cloth.x));
        col = mix(col, purple, 1.-edge(fold,-.035));
        col = mix(col, pink, 1.-edge(abs(fold+.06),.026));
        col *= 0.88 + 0.16*sin(cloth.x*4.) + 0.08*cos(cloth.y*17.);
        col = mix(purple, col, smoothstep(-.25,.15,outside));
        gl_FragColor=vec4(col*light,1.);
        #include <colorspace_fragment>
      }`,
  });
}

function wing() {
  const outline = new T.Shape();
  outline.moveTo(0, 0);
  outline.bezierCurveTo(0.37, -0.05, 0.74, -0.48, 0.737, -0.805);
  outline.bezierCurveTo(0.736, -0.91, 0.65, -0.94, 0.56, -0.89);
  outline.bezierCurveTo(0.46, -0.985, 0.27, -0.87, 0.24, -0.804);
  outline.bezierCurveTo(0.038, -0.75, -0.004, -0.39, 0, 0);
  // Loft from one domed face, around a rolled edge and back to the other
  // face. The hollow at the outer edge lets the cloak hug the hindwings.
  const rim = outline.getPoints(12).slice(0, -1);
  const geometry = new T.BufferGeometry();
  const xyz: number[] = [],
    indices: number[] = [];
  const n = rim.length;
  for (let row = 0; row <= 20; row++) {
    const theta = (row * Math.PI) / 20;
    const pole = row === 0 || row === 20;
    for (let i = 0; i < (pole ? 1 : n); i++) {
      const x = T.MathUtils.lerp(0.34, rim[i].x, Math.sin(theta));
      const y = T.MathUtils.lerp(-0.53, rim[i].y, Math.sin(theta));
      const bow = 0.076 - 1.15 * (x - 0.26) ** 2;
      xyz.push(x, y, bow + 0.062 * Math.cos(theta));
    }
    if (pole) continue;
    for (let i = 0; i < n; i++) {
      const a = 1 + (row - 1) * n + i,
        b = 1 + (row - 1) * n + ((i + 1) % n);
      if (row === 1) indices.push(0, b, a);
      if (row === 19) indices.push(a, b, 1 + 19 * n);
      else indices.push(a, b, a + n, b, b + n, a + n);
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function plume(g: T.Group) {
  const arc = new T.CubicBezierCurve3(
    v(0, 0, 0),
    v(0.073, 0.367, 0),
    v(0.649, 0.427, 0.04),
    v(0.643, 0.046, 0.09),
  );
  mesh(g, new T.TubeGeometry(arc, 24, 0.022, 8), gold);
  for (let i = 1; i < 15; i++) {
    const u = i / 15,
      p = arc.getPoint(u),
      tangent = arc.getTangent(u);
    const size = 0.025 + 0.089 * Math.sin(u * Math.PI);
    for (const s of sides) {
      const a = Math.atan2(tangent.y, tangent.x) + s * 0.89;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const barb = new T.SphereGeometry(1, 9, 7);
      const pos = barb.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const t = (pos.getY(j) + 1) * 0.5;
        const reach = size * 1.65 * t,
          bow = s * size * 0.58 * t * t;
        const w = (1.34 - t) * 0.043;
        const across = pos.getX(j) * w - bow;
        pos.setXYZ(
          j,
          p.x + dx * reach - dy * across,
          p.y + dy * reach + dx * across,
          p.z - pos.getZ(j) * w * 0.84,
        );
      }
      barb.computeVertexNormals();
      mesh(g, barb, s > 0 ? 0xffdb37 : 0xffbb21);
    }
  }
}

export function velvet(scene: T.Object3D) {
  const { body, step } = walker(scene, false);
  const head = group(body, 0, 0.92);
  piece(body, (g) => {
    ball(g, 0x391350, 0, 0.26, 0, 0.333, 0.42, 0.285, 20);
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16;
      ball(
        g,
        i % 2 ? 0xffe4c9 : 0xffeddd,
        0.343 * Math.sin(a),
        0.69 - 0.05 * Math.cos(a),
        0.33 * Math.cos(a),
        0.14,
        0.115 + 0.016 * Math.cos(5 * a),
        0.131,
        14,
      );
    }
  });
  piece(head, (g) => {
    ball(g, 0x552577, 0, 0, 0, 0.357, 0.303, 0.344, 24);
    ball(g, 0x1e1036, 0, -0.015, 0.155, 0.31, 0.253, 0.23, 24);
    for (const s of sides) {
      ball(g, 0xf0759a, s * 0.201, -0.081, 0.312, 0.043, 0.016, 0.016);
    }
  });
  const lamp = group(body, 0, 0.59, 0.459);
  piece(lamp, (g) => {
    mesh(g, new T.TorusGeometry(0.055, 0.017, 6, 16), 0xc6781b);
    for (const s of sides) {
      rod(g, 0xa95314, v(0, -0.21 + s * 0.1, 0), v(0, -0.21 + s * 0.151, 0), 0.133, 0.072, 16);
      rod(g, gold, v(0, -0.21 + s * 0.098, 0), v(0, -0.21 + s * 0.12, 0), 0.14, 0.14, 16);
      cord(
        g,
        0xbf6917,
        0.012,
        v(s * 0.086, -0.1, 0.051),
        v(s * 0.11, -0.21, 0.067),
        v(s * 0.086, -0.32, 0.051),
      );
    }
  });
  const light = new T.MeshBasicMaterial({ color: 0xffb62c });
  ball(lamp, light, 0, -0.21, 0, 0.116, 0.132, 0.116, 16);
  ball(lamp, new T.MeshBasicMaterial({ color: 0xffffdc }), 0, -0.21, 0.107, 0.038, 0.062, 0.018);

  const pigment = wingMaterial(),
    shape = wing();
  const halves = sides.map((s) => {
    const side = group(body);
    side.scale.x = s;
    const headSide = group(head);
    headSide.scale.x = s;
    const antenna = group(headSide, 0.079, 0.231, 0.158);
    piece(antenna, plume);
    const eye = group(headSide, 0.126, 0.004, 0.366);
    eye.rotation.y = 0.335;
    const lid = new T.Shape();
    lid.moveTo(-0.075, 0.036);
    lid.bezierCurveTo(-0.03, 0.016, 0.03, 0.004, 0.073, 0.04);
    lid.bezierCurveTo(0.097, -0.057, -0.055, -0.086, -0.075, 0.036);
    mesh(eye, new T.ShapeGeometry(lid), new T.MeshBasicMaterial({ color: 0xfff7be }));
    const wingRoot = group(side, 0, 0.669, -0.365);
    const back = mesh(wingRoot, shape, pigment);
    back.name = s === 1 ? 'Right wing' : 'Left wing';
    back.scale.z = -1;
    // Overlapping forewings wrap the same pattern around the ribs.
    const front = group(side, 0.035, 0.66, 0.356);
    const panel = mesh(front, shape, pigment);
    panel.scale.set(0.88, 0.9, 1);
    panel.rotation.y = 0.035;
    piece(side, (g) => {
      for (let i = 0; i < 3; i++) {
        const feather = ball(
          g,
          i === 1 ? 0x582060 : 0x441452,
          0.258 + i * 0.063,
          0.198,
          0.133 - i * 0.133,
          0.153,
          0.514,
          0.146,
          16,
        );
        feather.rotation.z = 0.27 + i * 0.19;
      }
    });
    return { antenna, eye, wingRoot, front };
  });
  let open = 0,
    kick = 0,
    thrown = 0;
  return (game: Flock, t: number, dt: number, call: boolean, calm: boolean) => {
    const sway = step(game.player, dt, calm);
    open += (Number(call) - open) * (1 - Math.exp(-dt * 15));
    kick = game.thrown !== thrown ? 1 : Math.max(0, kick - dt * 8);
    thrown = game.thrown;
    const breath = Math.sin(3 * t);
    const flutter = calm ? 0 : 0.052 * Math.sin(t * 12) * open;
    body.rotation.x += (calm ? 0.04 : 0.189) * kick - 0.072 * open;
    head.rotation.set(
      -0.063 - 0.115 * open + breath * 0.039,
      0.102 * Math.sin(t * 1.62),
      0.067 * Math.sin(t * 2.8) - sway * 0.072,
    );
    lamp.rotation.z = sway * 0.27 + 0.083 * Math.sin(t * 3.5);
    light.color.setRGB(1, 0.46 + 0.51 * open, 0.027 + 0.46 * open);
    pigment.uniforms.openEye.value = open;
    const blink = Math.min(1, Math.abs(((t + 0.7) % 4) - 2) * 14);
    halves.forEach(({ antenna, eye, wingRoot, front }, i) => {
      const wind = sides[i] * sway;
      antenna.rotation.z = -0.095 + 0.17 * open + 0.065 * breath + wind * 0.113 + flutter;
      antenna.rotation.x = -0.22 * Math.abs(sway);
      eye.scale.y = 0.06 + 0.94 * blink;
      wingRoot.rotation.z =
        0.032 * breath + wind * 0.089 + open * 0.51 + flutter + (i === thrown % 2 ? 0.25 : 0.078) * kick;
      wingRoot.rotation.x = 0.012 + 0.04 * open;
      front.rotation.z = 0.087 + wind * 0.11 + open * 0.115 + kick * 0.14;
    });
  };
}

function passenger(parent: T.Group, tint: number, x: number, y: number, z: number, r: number) {
  const head = group(parent, x, y, z);
  head.scale.setScalar(r);
  piece(head, (g) => {
    ball(g, tint, 0, 0, 0, 1, 1.08, 1, 20);
    for (const s of sides) {
      ball(g, ink, s * 0.345, 0.068, 0.94, 0.136, 0.238, 0.097);
      ball(g, cream, s * 0.345 - 0.038, 0.15, 1.025, 0.035);
    }
    rod(g, tint, v(0.32, 0.84, 0.22), v(0.72, 1.56, 0.235), 0.064);
    ball(g, 0xffdc22, 0.72, 1.56, 0.235, 0.198);
  });
  return head;
}

export function trio(scene: T.Object3D) {
  const { body, step } = walker(scene, true);
  const teal = 0x139caa,
    trim = 0x50d8d3,
    orange = 0xff7016;
  const coat = group(body, 0, 0.01);
  piece(coat, (g) => {
    // Pinch the two vents up into the back hem around the tails.
    const cloth = new T.LatheGeometry(
      [
        [0.01, -0.16],
        [0.566, -0.16],
        [0.582, -0.135],
        [0.54, 0],
        [0.423, 0.51],
        [0.431, 0.7],
        [0.405, 0.782],
        [0.296, 0.845],
        [0.012, 0.84],
      ].map(([r, y]) => new T.Vector2(r, y)),
      64,
    );
    const pos = cloth.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const vent = z < 0 ? Math.max(0, 1 - Math.abs(Math.abs(x) - 0.214) / 0.128) : 0;
      pos.setXYZ(i, x, y + vent * Math.max(0, 0.21 - y) * 0.85, z * 0.808);
    }
    cloth.computeVertexNormals();
    mesh(g, cloth, teal);
    // High turned-out collar with the lining visible from above.
    const collar = new T.LatheGeometry(
      [
        [0.397, 0.687],
        [0.538, 1.069],
        [0.519, 1.094],
        [0.493, 1.082],
        [0.373, 0.701],
      ].map(([x, y]) => new T.Vector2(x, y)),
      48,
    );
    const rim = collar.attributes.position;
    for (let i = 0; i < rim.count; i++) {
      const z = rim.getZ(i);
      rim.setXYZ(i, rim.getX(i), rim.getY(i) - 0.485 * Math.pow(Math.max(0, z) / 0.54, 4), z * 0.868);
    }
    collar.computeVertexNormals();
    mesh(g, collar, teal);
    for (const s of sides) {
      cord(
        g,
        trim,
        0.031,
        v(0, 0.605, 0.455),
        v(0.23 * s, 0.825, 0.436),
        v(0.417 * s, 1.02, 0.305),
        v(0.527 * s, 1.09, 0),
        v(0.33 * s, 1.09, -0.36),
        v(0, 1.09, -0.452),
      );
    }
    cord(g, 0x086577, 0.02, v(-0.061, -0.141, 0.461), v(-0.061, 0.28, 0.383), v(-0.061, 0.625, 0.339));
    for (let j = 0; j < 3; j++) {
      const y = 0.046 + j * 0.244,
        z = 0.45 - j * 0.039;
      ball(g, orange, -0.058, y, z, 0.08, 0.08, 0.038, 16);
      for (const s of sides) ball(g, 0xad3317, -0.058 + 0.024 * s, y, z + 0.033, 0.012);
    }
    cord(
      g,
      orange,
      0.046,
      v(0.37, 0.776, -0.189),
      v(0.22, 0.606, -0.312),
      v(-0.094, 0.34, -0.381),
      v(-0.424, 0.153, -0.281),
    );
    const bag = group(g, -0.476, 0.099, -0.113);
    bag.rotation.set(0, -0.63, -0.14);
    box(bag, 0xd54a0c, 0, 0, 0, 0.274, 0.311, 0.31, 0.046);
    box(bag, orange, -0.068, 0.075, 0, 0.23, 0.167, 0.338, 0.041);
    ball(bag, gold, -0.182, 0.024, 0, 0.019, 0.031, 0.031);
    box(g, trim, 0.278, 0.146, 0.365, 0.336, 0.313, 0.24, 0.071).rotation.y = 0.45;
  });
  const pink = passenger(coat, 0xff4e91, 0, 1.131, 0, 0.298);
  pink.name = 'Lookout';
  piece(pink, (g) => {
    const cap = group(g, -0.152, 0.81, 0);
    cap.rotation.z = 0.324;
    ball(cap, 0xb20c44, 0, -0.04, 0, 0.973, 0.181, 0.962, 22);
    ball(cap, berry, -0.065, 0.081, 0, 1.192, 0.34, 1.16, 24);
    ball(cap, 0xb20c44, -0.188, 0.437, 0, 0.114);
  });
  const green = passenger(coat, 0xb4ef28, 0.013, 0.832, 0.322, 0.175);
  const yellow = passenger(coat, 0xffc20a, 0.28, 0.331, 0.362, 0.16);
  const sleeves = sides.map((s) => {
    const sleeve = group(coat, 0.345 * s, 0.654, 0.016);
    piece(sleeve, (g) => {
      ball(g, teal, 0, -0.176, 0, 0.16, 0.31, 0.166, 16);
      rod(g, trim, v(0, -0.538, 0), v(0, -0.347, 0), 0.188, 0.163, 20);
      ball(g, 0x054b60, 0, -0.54, 0, 0.167, 0.022, 0.167, 20);
    });
    const tail = group(coat, s * 0.204, 0.142, -0.342);
    piece(tail, (g) => {
      cord(g, 0xc8ed19, 0.059, v(0, 0, 0), v(0, -0.169, -0.166), v(s * 0.084, -0.24, -0.196));
      ball(g, 0xc8ed19, s * 0.084, -0.24, -0.196, 0.059);
    });
    return { sleeve, tail };
  });
  let stolen = 0,
    pop = 0;
  return (game: Flock, t: number, dt: number, calm: boolean) => {
    if (!game.rival) return;
    const sway = step(game.rival, dt, calm);
    pop = game.stolen > stolen ? 1 : Math.max(0, pop - dt * 4);
    stolen = game.stolen;
    const lag = Math.sin(t * 4.7) * (calm ? 0.04 : 0.106);
    coat.rotation.z = lag;
    pink.rotation.set(-0.063, 0.35 * Math.sin(t * 2.4), -0.23 * sway - lag);
    pink.position.y = 1.124 + 0.049 * Math.cos(t * 5) + pop * 0.074;
    green.position.x = 0.062 * Math.sin(t * 3.1) - 0.039 * sway;
    green.rotation.z = -0.32 + 0.12 * sway;
    yellow.position.y = 0.324 + 0.043 * Math.sin(t * 5 + 1.3) + pop * 0.071;
    yellow.rotation.y = 0.49 + Math.sin(t * 3.8) * 0.45;
    sleeves.forEach(({ sleeve, tail }, i) => {
      const s = sides[i];
      sleeve.rotation.set(0.64 * s * sway - 0.25 * pop, 0, s * (0.51 + 0.34 * pop + lag));
      tail.rotation.x = 0.353 * s * sway;
      tail.rotation.z = 0.32 * Math.sin(t * 6 + i);
    });
  };
}
