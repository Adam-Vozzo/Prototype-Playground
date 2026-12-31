import * as T from 'three';
import { bake, ball, box, group, ink, mesh, random, rod, shadow, tau, v } from './shapes.ts';
import type { Flock } from './flock.ts';

const sides = [-1, 1];
const cream = 0xffedcc;

type Finish = 'felt' | 'glaze' | 'silk' | 'brass' | 'velvet';

// Keep the miniature's broad studio key and warm bounce even in the dark
// dreams. Grain is locked to the mesh and fades out below pixel size.
const lighting = `
  varying vec3 local, nView;
  float hash(vec3 p) {
    p=fract(p*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
  }
  vec3 shadeToy(vec3 pigment,float textureSize,float shine,float nap){
    vec3 n=normalize(nView);
    float key=dot(n,normalize(vec3(-.47,.81,.65)));
    float rim=pow(1.-clamp(n.z,0.,1.),3.);
    float visibility=1.-smoothstep(.006,.022,length(fwidth(local)));
    float grit=(hash(floor(local*textureSize))-.5)*visibility;
    vec3 bounce=mix(vec3(.36,.231,.235),vec3(.49,.417,.516),n.y*.5+.5);
    float top=max(0.,n.y);
    vec3 c=pigment*(bounce+max(0.,key+.18)*vec3(.77,.75,.73)+top*.21);
    c*=1.+grit*nap*.59;
    float spec=max(0.,dot(n,normalize(vec3(-.35,.54,1.))));
    c+=vec3(1.,.934,.834)*(pow(spec,58.)+.14*pow(spec,10.))*shine;
    c+=vec3(1.,.75,.64)*rim*(.042+nap*.28)*(.63+.4*n.y);
    return c;
  }`;

function surface(finish: Finish) {
  const style = {
    felt: [190, 0.052, 0.43],
    glaze: [118, 0.39, 0.09],
    silk: [160, 0.134, 0.23],
    brass: [140, 0.59, 0.16],
    velvet: [212, 0.018, 0.57],
  }[finish];
  return new T.ShaderMaterial({
    vertexColors: true,
    fog: true,
    uniforms: T.UniformsUtils.clone(T.UniformsLib.fog),
    vertexShader: `
      #include <fog_pars_vertex>
      varying vec3 local, nView, tint;
      void main(){
        local=position; nView=normalMatrix*normal; tint=color;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec3 tint;
      ${lighting}
      void main(){
        gl_FragColor=vec4(shadeToy(tint,${style[0]}.0,${style[1]},${style[2]}),1.);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// Bake the parts that move together in their joint's own coordinates.
function piece(
  parent: T.Object3D,
  sculpt: (g: T.Group) => void,
  finish: Finish = 'felt',
  occlusion?: (x: number, y: number, z: number) => number,
) {
  const g = new T.Group();
  sculpt(g);
  const geo = bake(g);
  if (occlusion) {
    const pos = geo.attributes.position,
      tint = geo.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      const k = occlusion(pos.getX(i), pos.getY(i), pos.getZ(i));
      tint.setXYZ(i, k * tint.getX(i), k * tint.getY(i), k * tint.getZ(i));
    }
  }
  return mesh(parent, geo, surface(finish));
}

function cord(g: T.Group, tint: number, r: number, ...points: T.Vector3[]) {
  return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points), 16, r, 8), tint);
}

// A section is [height, radius, depth, forward offset]. Repeating the first
// and last section at the axis closes a solid; a return makes a turned hem.
type Section = [number, number, number?, number?];
function loft(
  g: T.Group,
  color: number,
  sections: Section[],
  bend?: (p: T.Vector3, a: number) => void,
  steps = 36,
) {
  const form = new T.LatheGeometry(
    sections.map(([y, r]) => new T.Vector2(r, y)),
    steps,
  );
  const points = form.attributes.position,
    p = new T.Vector3();
  for (let i = 0; i < points.count; i++) {
    const [y, r, d = r, z = 0] = sections[i % sections.length];
    const a = (Math.floor(i / sections.length) * tau) / steps;
    p.set(r * Math.sin(a), y, z + d * Math.cos(a));
    bend?.(p, a);
    points.setXYZ(i, p.x, p.y, p.z);
  }
  form.computeVertexNormals();
  // Smooth across the lathe's duplicated UV seam.
  const normals = form.attributes.normal;
  for (let i = 0; i < sections.length; i++) {
    const end = i + steps * sections.length;
    p.fromBufferAttribute(normals, i)
      .add(v(0, 0, 0).fromBufferAttribute(normals, end))
      .normalize();
    for (const j of [i, end]) normals.setXYZ(j, p.x, p.y, p.z);
  }
  return mesh(g, form, color);
}

function leg(root: T.Group, s: number, shade: boolean) {
  const hip = group(root),
    foot = group(hip, 0, -0.455, 0);
  foot.name = s < 0 ? 'Left boot' : 'Right boot';
  const red = shade ? 0xeb691d : 0xd41137;
  piece(hip, (g) => {
    if (shade) {
      loft(g, 0xbd4e19, [
        [-0.45, 0.1],
        [-0.31, 0.119],
        [-0.22, 0.11],
        [0.05, 0.107],
        [0.05, 0],
      ]);
      loft(g, red, [
        [-0.35, 0.11],
        [-0.337, 0.135],
        [-0.279, 0.134],
        [-0.269, 0.118],
      ]);
    } else {
      for (let i = 0; i < 7; i++) {
        const r = 0.082 + i * 0.003,
          y = -0.46 + i * 0.075;
        rod(g, i % 2 ? 0xee517b : 0xffe8ce, v(0, y, 0), v(0, y + 0.075, 0), r, r + 0.003, 24);
      }
    }
  });
  piece(
    foot,
    (g) => {
      const sole = shade ? 0xa63a12 : 0x811437;
      const shoe = group(g);
      if (!shade) shoe.scale.set(0.81, 0.84, 0.85);
      loft(shoe, sole, [
        [-0.131, 0, 0.0, 0.049],
        [-0.131, 0.132, 0.193, 0.049],
        [-0.124, 0.147, 0.213, 0.047],
        [-0.094, 0.148, 0.216, 0.047],
        [-0.085, 0.14, 0.205, 0.047],
      ]);
      for (let i = -2; i <= 2; i++)
        box(shoe, sole, 0, -0.132, 0.05 + i * 0.059, 0.248 - 0.015 * i * i, 0.009, 0.032, 0.004);
      loft(shoe, red, [
        [-0.094, 0.142, 0.212, 0.047],
        [-0.078, 0.152, 0.216, 0.047],
        [-0.029, 0.155, 0.215, 0.046],
        [0.014, 0.143, 0.201, 0.043],
        [0.044, 0.132, 0.168, 0.019],
        [0.071, 0.117, 0.125, -0.002],
        [0.103, 0.123, 0.124, -0.005],
        [0.108, 0.109, 0.109, -0.005],
        [0.1, 0.08, 0.08, 0],
      ]);
      if (!shade) {
        ball(shoe, cream, 0, 0.062, 0.057, 0.113, 0.072, 0.103, 20);
        ball(shoe, red, 0, 0.068, 0.063, 0.136, 0.083, 0.046, 20).rotation.x = 0.27;
        ball(shoe, 0xffaa35, s * 0.13, 0.072, 0.061, 0.019, 0.027, 0.027);
      }
    },
    'glaze',
  );
  return { hip, foot };
}

function walker(scene: T.Object3D, shade: boolean) {
  const root = group(scene),
    body = group(root, 0, 0.55);
  root.name = shade ? 'Trio' : 'Velvet';
  const boots = sides.map((s) => leg(root, s, shade));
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
  const inverseHip = new T.Quaternion();
  function step(p: Flock['player'] | NonNullable<Flock['rival']>, dt: number, calm: boolean) {
    root.position.set(p.x, 0, p.z);
    floor.position.copy(root.position);
    root.rotation.y = 'angle' in p ? p.angle : Math.atan2(p.vx, p.vz);
    const speed = Math.hypot(p.vx, p.vz);
    const motion = Math.min(1, speed / 3.2);
    phase = (phase + dt * tau * Math.min(4.25, speed / (shade ? 1.84 : 2.16))) % tau;
    const beat = Math.sin(phase);
    const sway = beat * motion;
    const bounce = Math.abs(Math.cos(phase)) * motion;
    boots.forEach(({ hip, foot }, i) => {
      const s = sides[i],
        swing = beat * s;
      // Recover the ankle from its planted heel/toe, keeping the sock length
      // constant. Velvet crosses her toes; Trio takes a wider, rolling step.
      const lift = Math.max(0, Math.cos(phase - 0.51) * s) * motion;
      const angle = -swing * motion * (shade ? 0.628 : 0.546);
      const roll = angle * (angle < 0 ? 1.17 : 0.825) + lift * 0.072;
      // Furthest contact of the tread, rounded edge or flat outsole.
      const down = Math.cos(roll) * (shade ? 1 : 0.84);
      const reach = Math.abs(Math.sin(roll)) * (shade ? 1 : 0.85);
      const sole = Math.max(
        0.1365 * down + reach * (roll > 0 ? 0.184 : 0.084),
        0.124 * down + reach * (roll > 0 ? 0.26 : 0.166),
        0.131 * down + reach * (roll > 0 ? 0.242 : 0.144),
      );
      const cross = shade ? -0.034 : 0.234;
      hip.rotation.set(angle, 0, -s * cross * Math.max(0, swing) * motion, 'ZXY');
      hip.position.set(
        s * (shade ? 0.19 : 0.141 - 0.092 * sway * sway) + (shade ? 0 : 0.077 * sway),
        sole + 0.455 * Math.cos(angle) * Math.cos(hip.rotation.z) + lift * 0.097,
        0,
      );
      foot.rotation.set(roll, s * 0.08 + (shade ? 0 : 0.18 * sway), 0, 'YXZ');
      foot.quaternion.premultiply(inverseHip.copy(hip.quaternion).invert());
    });
    body.position.y = 0.55 + bounce * (calm ? 0.018 : 0.052);
    body.rotation.z = (calm ? 0.019 : shade ? 0.051 : 0.012) * sway;
    body.rotation.x = motion * (shade ? 0.015 : 0.028);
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
      varying vec3 local,nView;varying float outside;
      void main(){
        cloth = vec2(position.x, -position.y);
        outside = normal.z;
        local=position;nView=normalMatrix*normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float openEye;
      varying vec2 cloth;
      varying float outside;
      ${lighting}
      float edge(float x, float limit) {
        float aa = max(.002, fwidth(x) * .55);
        return smoothstep(limit-aa,limit+aa,x);
      }
      void main(){
        vec2 d = cloth - vec2(.365,.502);
        vec2 eye = vec2(.78*d.x-.62*d.y,.62*d.x+.78*d.y);
        float r = length(eye * vec2(1.07,.81));
        float angle=atan(eye.y,eye.x);float petal = r + .014 * cos(9.*angle+.4);
        vec3 purple = vec3(.095,.021,.155);
        vec3 pink = vec3(.98,.082,.31);
        vec3 amber = vec3(1.,.58,.025);
        vec3 col = mix(purple, vec3(.335,.057,.221), edge(r,.2));
        col = mix(col,vec3(1.,.492,.265),edge(petal,.248));
        col = mix(col,purple,edge(r,.34));
        col=mix(purple,col,smoothstep(.22,.417,cloth.y));
        col = mix(col,pink,1.-edge(r,.203));
        col = mix(col,amber,1.-edge(r,.148));
        col = mix(col,vec3(1.,.98,.62),openEye*(1.-edge(r,.13)));
        col = mix(col,vec3(.031,.006,.073),1.-edge(length(eye * vec2(1.14+.32*openEye,.89)),.076));
        col += openEye * (1.-edge(length(d-vec2(.017,-.034)),.026));
        float fold=cloth.y - (.92*cloth.x+.031*sin(8.*cloth.x));
        col = mix(col, purple, 1.-edge(fold,-.058));
        col = mix(col, pink, 1.-edge(abs(fold+.096),.021+.033*pow(abs(sin(9.*cloth.x)),2.)));
        // Darken the wing root beneath the ruff and pick out the folds in the pile.
        float vein=sin(36.*atan(cloth.y,cloth.x)+1.8*cloth.y);
        float grain=1.-smoothstep(.012,.037,length(fwidth(cloth)));
        col *= 1.+grain*(.103*vein+.077*sin(86.*angle))*smoothstep(.115,.29,r);
        col *= 0.88 + 0.16*sin(cloth.x*4.) + 0.08*cos(cloth.y*17.);
        col = mix(purple, col, smoothstep(-.25,.15,outside));
        gl_FragColor=vec4(shadeToy(col,215.,.054,.6)*(.39+.81*smoothstep(.06,.45,cloth.y)),1.);
        #include <colorspace_fragment>
      }`,
  });
}

function wing() {
  const outline = new T.Shape();
  outline.moveTo(0, 0);
  outline.bezierCurveTo(0.37, -0.05, 0.74, -0.48, 0.763, -0.788);
  outline.bezierCurveTo(0.767, -0.91, 0.64, -0.945, 0.56, -0.88);
  outline.bezierCurveTo(0.46, -0.963, 0.233, -0.866, 0.186, -0.804);
  outline.bezierCurveTo(-0.006, -0.72, -0.009, -0.39, 0, 0);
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
      const bow = 0.07 - 1.075 * (x - 0.26) ** 2 - 0.084 * Math.max(0, 1 + y * 2);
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
    v(0.066, 0.411, 0),
    v(0.696, 0.471, 0.04),
    v(0.591, 0.079, 0.09),
  );
  mesh(g, new T.TubeGeometry(arc, 24, 0.027, 8), 0xffcd46);
  for (let i = 1; i < 19; i++) {
    const u = i / 19,
      p = arc.getPoint(u),
      tangent = arc.getTangent(u);
    const size = 0.017 + 0.101 * Math.sin(u * Math.PI);
    for (const s of sides) {
      const a = Math.atan2(tangent.y, tangent.x) + s * 1.24;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const barb = new T.SphereGeometry(1, 9, 10);
      const pos = barb.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const t = (pos.getY(j) + 1) * 0.5;
        const reach = size * (s < 0 ? 1.71 : 1.53) * Math.sin(1.43 * t),
          bow = s * size * 1.1 * t * t * (1.75 - 0.75 * t);
        const w = (1.13 - 0.025 * t) * 0.035;
        const across = pos.getX(j) * w - bow;
        pos.setXYZ(
          j,
          p.x + dx * reach - dy * across,
          p.y + dy * reach + dx * across,
          p.z - pos.getZ(j) * w * 0.81,
        );
      }
      barb.computeVertexNormals();
      mesh(g, barb, s > 0 ? 0xffd744 : 0xffbc2d);
    }
  }
}

// Lay short curved tufts around a continuous, scalloped collar. The fibres
// grow out of the same surface so that a close side view has no open gaps.
function ruff(body: T.Group) {
  const geo = new T.BufferGeometry(),
    xyz: number[] = [],
    rgb: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const tuft = random(731);
  const tone = new T.Color(0xffcec1),
    p = v(0, 0, 0),
    normal = v(0, 0, 0);
  function vertex(a: number, b: number, extra: number, k: number) {
    const lobe = Math.cos(a * 11 + Math.PI);
    const size = 0.123 + 0.019 * lobe - 0.034 * Math.pow(Math.max(0, Math.cos(a)), 52);
    const r = size + extra;
    normal.set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    p.set(
      0.362 * Math.sin(a),
      0.723 - 0.066 * Math.cos(a) - 0.025 * Math.pow(Math.max(0, Math.cos(a)), 10),
      0.351 * Math.cos(a),
    ).addScaledVector(normal, r);
    xyz.push(p.x, p.y, p.z);
    normals.push(normal.x, normal.y, normal.z);
    const light = k * (0.867 + 0.126 * lobe);
    rgb.push(tone.r * light, tone.g * light, tone.b * light);
  }
  const loops = 100,
    steps = 16;
  for (let i = 0; i < loops; i++)
    for (let j = 0; j < steps; j++) {
      vertex((i * tau) / loops, (j * tau) / steps, 0, 1);
      const a = i * steps + j,
        b = i * steps + ((j + 1) % steps),
        c = (a + steps) % (loops * steps),
        d = (b + steps) % (loops * steps);
      indices.push(a, c, b, b, c, d);
    }
  for (let i = 0; i < 2200; i++) {
    const a = tau * tuft(),
      b = 4.4 * tuft() - 2.2,
      start = xyz.length / 3;
    const k = 0.9 + 0.32 * tuft();
    vertex(a - 0.019, b, -0.005, k);
    vertex(a + 0.019, b, -0.005, k);
    vertex(a + 0.059 * Math.sin(a * 11), b + 0.21, 0.012 + tuft() * 0.021, k);
    indices.push(start, start + 1, start + 2);
  }
  for (const [key, array] of Object.entries({ position: xyz, normal: normals, color: rgb }))
    geo.setAttribute(key, new T.Float32BufferAttribute(array, 3));
  geo.setIndex(indices);
  const mat = surface('velvet');
  mat.side = T.DoubleSide;
  mesh(body, geo, mat);
}

export function velvet(scene: T.Object3D) {
  const { body, step } = walker(scene, false);
  const head = group(body, 0, 0.91);
  piece(
    body,
    (g) => {
      loft(
        g,
        0x52205c,
        [
          [-0.06, 0],
          [-0.052, 0.335, 0.31],
          [-0.037, 0.44, 0.345],
          [0.032, 0.428, 0.378],
          [0.337, 0.424, 0.385],
          [0.595, 0.31, 0.339],
          [0.68, 0.24],
        ],
        (p, a) => {
          p.y += 0.035 * Math.sin(7 * a);
          p.x *= 1 + 0.055 * Math.cos(7 * a);
        },
        56,
      );
    },
    'velvet',
  );
  ruff(body);
  piece(
    head,
    (g) => {
      ball(g, 0x63347f, 0, 0, 0, 0.342, 0.283, 0.327, 36);
      ball(g, 0x241332, 0, -0.019, 0.136, 0.291, 0.236, 0.222, 36);
    },
    'velvet',
    (_x, y) => T.MathUtils.smoothstep(y, -0.18, 0.17) * 0.5 + 0.55,
  );
  const lamp = group(body, 0, 0.556, 0.491);
  piece(
    lamp,
    (g) => {
      ball(g, 0xce802c, 0, 0.057, -0.021, 0.044, 0.048, 0.049);
      mesh(g, new T.TorusGeometry(0.06, 0.014, 8, 22), 0xc6781b);
      ball(g, 0xc57818, 0, -0.083, 0, 0.051, 0.046, 0.051);
      for (const s of sides) {
        rod(g, 0x8e461e, v(0, -0.21 + s * 0.1, 0), v(0, -0.21 + s * 0.151, 0), 0.133, 0.072, 16);
        rod(g, 0xb15c23, v(0, -0.21 + s * 0.098, 0), v(0, -0.21 + s * 0.12, 0), 0.135, 0.135, 24);
        cord(
          g,
          0x954316,
          0.012,
          v(s * 0.086, -0.1, 0.051),
          v(s * 0.11, -0.21, 0.067),
          v(s * 0.086, -0.32, 0.051),
        );
      }
    },
    'brass',
  );
  const light = new T.ShaderMaterial({
    uniforms: { glow: { value: 0 } },
    vertexShader: `
      varying vec3 direction;
      void main(){
        direction=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform float glow;
      void main(){
        float centre=pow(max(0.,normalize(direction).z),4.);
        vec3 c=mix(vec3(.96,.152,.012),vec3(1.,.86,.074),centre);
        gl_FragColor=vec4(mix(c,vec3(1.,1.,.87),glow*.8),1.);
        #include <colorspace_fragment>
      }`,
  });
  ball(lamp, light, 0, -0.21, 0, 0.121, 0.137, 0.121, 24);
  mesh(
    lamp,
    new T.OctahedronGeometry(0.036),
    new T.MeshBasicMaterial({ color: 0xffffde }),
    0,
    -0.211,
    0.124,
  ).scale.y = 1.47;

  const pigment = wingMaterial(),
    shape = wing();
  const halves = sides.map((s) => {
    const side = group(body);
    side.scale.x = s;
    const headSide = group(head);
    headSide.scale.x = s;
    const antenna = group(headSide, 0.075, 0.202, 0.206);
    piece(antenna, plume, 'silk');
    const eye = group(headSide, 0.121, -0.008, 0.344);
    eye.rotation.y = 0.335;
    const lid = new T.Shape();
    lid.moveTo(-0.073, 0.028);
    lid.bezierCurveTo(-0.035, 0.008, 0.022, 0.003, 0.053, 0.024);
    lid.bezierCurveTo(0.092, 0.043, 0.085, -0.03, 0.033, -0.05);
    lid.bezierCurveTo(-0.048, -0.08, -0.094, 0.023, -0.073, 0.028);
    mesh(eye, new T.ShapeGeometry(lid), new T.MeshBasicMaterial({ color: 0xfff7be }));
    const wingRoot = group(side, 0, 0.734, -0.352);
    const back = mesh(wingRoot, shape, pigment);
    back.name = s === 1 ? 'Right wing' : 'Left wing';
    back.scale.z = -1;
    // Overlapping forewings wrap the same pattern around the ribs.
    const front = group(side, 0.021, 0.692, 0.337);
    const panel = mesh(front, shape, pigment);
    panel.scale.set(1.012, 0.932, 1);
    panel.rotation.y = 0.035;
    piece(side, (g) => {
      for (let i = 0; i < 2; i++) {
        const feather = ball(
          g,
          i === 1 ? 0x582060 : 0x441452,
          0.335 + i * 0.128,
          0.191,
          0.096 - i * 0.19,
          0.223,
          0.478,
          0.209,
          24,
        );
        feather.rotation.z = 0.191 + i * 0.184;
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
      0.051 * Math.sin(t * 2.8) + sway * 0.023,
    );
    lamp.rotation.z = sway * 0.042 + 0.083 * Math.sin(t * 3.5);
    light.uniforms.glow.value = open;
    pigment.uniforms.openEye.value = open;
    const blink = Math.min(1, Math.abs(((t + 0.7) % 4) - 2) * 14);
    halves.forEach(({ antenna, eye, wingRoot, front }, i) => {
      const wind = sides[i] * sway;
      antenna.rotation.z = -0.055 + 0.17 * open + 0.065 * breath + wind * 0.001 + flutter;
      antenna.rotation.x = -0.22 * Math.abs(sway);
      eye.scale.y = 0.06 + 0.94 * blink;
      wingRoot.rotation.z =
        0.017 * breath + wind * 0.007 + open * 0.51 + flutter + (i === thrown % 2 ? 0.25 : 0.078) * kick;
      wingRoot.rotation.x = 0.012 + 0.04 * open;
      front.rotation.z = 0.046 + wind * 0.013 + open * 0.115 + kick * 0.14;
    });
  };
}

function passenger(parent: T.Group, tint: number, x: number, y: number, z: number, r: number) {
  const head = group(parent, x, y, z);
  const top = r > 0.24;
  head.scale.setScalar(r);
  piece(
    head,
    (g) => {
      ball(g, tint, 0, 0, 0, 1, 1.08, 1, 32);
      for (const s of sides) {
        ball(g, ink, s * 0.345, 0.068, 0.94, 0.171, top ? 0.238 : 0.293, 0.119);
        ball(g, cream, s * 0.345 - 0.038, 0.15, 1.025, 0.035);
      }
      rod(g, tint, v(0.32, 0.84, 0.22), v(top ? 0.54 : 0.96, top ? 1.754 : 1.41, 0.235), 0.064);
      ball(g, 0xffdc22, top ? 0.54 : 0.96, top ? 1.754 : 1.41, 0.235, top ? 0.172 : 0.277);
    },
    'silk',
    (_x, y) => 0.39 + 0.61 * T.MathUtils.smoothstep(y, -0.88, 0.41),
  );
  return head;
}

export function trio(scene: T.Object3D) {
  const { body, step } = walker(scene, true);
  const teal = 0x359da7,
    trim = 0x72b3b4,
    orange = 0xf57426;
  const coat = group(body);
  piece(
    coat,
    (g) => {
      // Scallop the lower hem over the moving boots and both rear vents.
      const skirt: Section[] = [
        [0.055, 0],
        [0.03, 0.36, 0.29],
        [-0.189, 0.53, 0.427],
        [-0.213, 0.573, 0.456],
        [-0.2, 0.597, 0.47],
        [-0.172, 0.601, 0.473],
        [-0.09, 0.574, 0.45],
        [0.064, 0.524, 0.411],
        [0.24, 0.478, 0.378],
        [0.43, 0.433, 0.347],
        [0.63, 0.414, 0.343],
        [0.718, 0.393, 0.328],
        [0.809, 0.318, 0.272],
        [0.86, 0.23, 0.21],
        [0.86, 0],
      ];
      const vent = (p: T.Vector3, a: number) => {
        const hem = T.MathUtils.smoothstep(0.26 - p.y, 0, 0.44);
        const side = Math.abs(p.x);
        if (p.z < 0) p.y += 0.348 * hem * Math.pow(Math.max(0, 1 - Math.abs(side - 0.203) / 0.158), 1.39);
        else
          p.y +=
            hem *
            (0.039 * Math.sin(a * 5 - 0.07) +
              0.026 * Math.cos(a * 8) +
              0.053 * Math.max(0, 1 - Math.abs(p.x + 0.133) / 0.09));
        p.z += 0.019 * hem * Math.cos(7 * a);
      };
      loft(g, teal, skirt, vent, 96);
      loft(
        g,
        0x5dabb1,
        [
          [-0.213, 0.572, 0.457],
          [-0.201, 0.6, 0.472],
          [-0.183, 0.602, 0.474],
        ],
        vent,
        96,
      );
      cord(
        g,
        0x296f79,
        0.006,
        v(0, 0.777, -0.284),
        v(0, 0.563, -0.343),
        v(0, 0.426, -0.337),
        v(0, 0.205, -0.39),
        v(0, -0.158, -0.455),
      );
      cord(
        g,
        0x126775,
        0.015,
        v(-0.123, -0.176, 0.442),
        v(-0.121, 0.066, 0.409),
        v(-0.134, 0.433, 0.34),
        v(-0.134, 0.603, 0.326),
      );
      cord(
        g,
        trim,
        0.009,
        v(-0.107, -0.174, 0.453),
        v(-0.111, 0.066, 0.41),
        v(-0.125, 0.433, 0.347),
        v(-0.122, 0.603, 0.342),
      );
    },
    'felt',
    (x, y, z) =>
      0.59 +
      0.41 * T.MathUtils.smoothstep(0.76 - y, 0, 0.236) -
      0.28 * Math.exp(-80 * ((x - 0.276) ** 2 + (y - 0.198) ** 2 + (z - 0.34) ** 2)),
  );
  // The two sides fold across each other. A rolled rim and a dark inner
  // facing give the neck real thickness even when viewed from above.
  piece(
    coat,
    (g) => {
      // Relax the back of the collar against the nape and turn the front
      // edge down in a V. Keep the lining inside, especially at the point.
      const sections: Section[] = [
        [0.607, 0.362, 0.312],
        [0.674, 0.405, 0.353],
        [0.791, 0.418, 0.371],
        [1.033, 0.485, 0.425],
        [1.091, 0.499, 0.432],
        [1.116, 0.484, 0.426],
        [1.104, 0.46, 0.401],
        [1.076, 0.451, 0.393],
        [0.856, 0.372, 0.31],
        [0.655, 0.332, 0.27],
        [0.607, 0.362, 0.312],
      ];
      const foldCollar = (p: T.Vector3, a: number) => {
        const f = Math.max(0, Math.cos(a)),
          lower = Math.max(0, p.y - 0.607) / 0.509;
        const fold = Math.pow(f, 3.4) * lower;
        p.y -= 0.362 * fold - 0.027 * fold * Math.sin(4 * a);
        p.y += 0.074 * (1 - lower) * (1 - f);
        p.z += 0.092 * Math.pow(f, 6.0) - 0.074 * fold * Math.max(0, Math.sin(3 * a));
        p.x -= 0.109 * fold;
        const tip = Math.max(0, Math.sin(2 * a)) * fold;
        p.z += 0.01 * tip;
        p.x += 0.16 * tip;
      };
      loft(g, teal, sections, foldCollar, 72);
      loft(
        g,
        trim,
        [
          [1.089, 0.501, 0.436],
          [1.119, 0.485, 0.428],
          [1.107, 0.46, 0.401],
        ],
        foldCollar,
        72,
      );
      // Turn one corner across the button line, following the neck in plan.
      loft(
        g,
        0x409fa6,
        [
          [0, 0.002, 0.002],
          [0.084, 0.035, 0.016],
          [0.2, 0.089, 0.021],
          [0.35, 0.137, 0.024],
          [0.56, 0.117, 0.021],
          [0.73, 0.067, 0.014],
          [0.9, 0.037, 0.01],
          [1, 0.002, 0.002],
        ],
        (p) => {
          const t = p.y,
            w = p.x;
          const a = -0.291 + 1.64 * t + 1.21 * w;
          const radius = 0.445 + 0.138 * Math.sin(t * Math.PI) * (1 - t) + p.z;
          p.x = Math.sin(a) * radius;
          p.z = Math.cos(a) * radius;
          p.y = 0.616 + 0.483 * t + 0.018 * Math.sin(6.1 * t) - 0.373 * w;
        },
      );
    },
    'felt',
    (_x, y, z) =>
      0.6 + 0.39 * T.MathUtils.smoothstep(y, 0.684, 1.12) + 0.19 * T.MathUtils.smoothstep(z, 0.35, 0.46),
  );
  piece(
    coat,
    (g) => {
      for (let j = 0; j < 3; j++) {
        const button = group(g, -0.038, 0.022 + 0.293 * j, [0.446, 0.379, 0.474][j]);
        button.rotation.x = 0.175;
        ball(button, 0xa23b15, 0, 0, -0.011, 0.088, 0.088, 0.024, 20);
        ball(button, orange, 0, 0, 0.003, 0.076, 0.076, 0.021, 20);
        mesh(button, new T.TorusGeometry(0.071, 0.012, 8, 28), 0xff8d3c, 0, 0, 0.014);
        for (const s of sides) ball(button, 0x933119, 0.019 * s, 0, 0.023, 0.009, 0.01, 0.004);
      }
    },
    'silk',
  );
  piece(
    coat,
    (g) => {
      // Broad flat leather strap from the satchel over the opposite shoulder.
      const path = new T.CatmullRomCurve3([
        v(-0.447, 0.19, 0.329),
        v(-0.314, 0.368, 0.327),
        v(-0.201, 0.538, 0.341),
        v(-0.068, 0.626, 0.38),
        v(0.23, 0.684, 0.231),
        v(0.35, 0.713, 0.143),
        v(0.353, 0.714, -0.197),
        v(0.259, 0.655, -0.31),
        v(0.22, 0.621, -0.335),
        v(0.042, 0.485, -0.375),
        v(-0.108, 0.385, -0.366),
        v(-0.284, 0.262, -0.325),
        v(-0.42, 0.152, -0.268),
        v(-0.504, 0.112, -0.152),
        v(-0.523, 0.064, 0.008),
        v(-0.486, 0.106, 0.323),
      ]);
      const strap = new T.TubeGeometry(path, 48, 1, 12);
      const pos = strap.attributes.position;
      for (let j = 0; j <= 48; j++) {
        const t = j / 48,
          center = path.getPointAt(t),
          along = path.getTangentAt(t);
        const broad = v(center.x, 0, center.z).cross(along).normalize(),
          out = along.clone().cross(broad);
        for (let i = 0; i <= 12; i++) {
          const a = (i * tau) / 12;
          const p = center
            .clone()
            .addScaledVector(broad, 0.051 * Math.cos(a))
            .addScaledVector(out, 0.014 * Math.sin(a));
          pos.setXYZ(j * 13 + i, p.x, p.y, p.z);
        }
      }
      strap.computeVertexNormals();
      mesh(g, strap, orange);
      const bag = group(g, -0.47, 0.1, 0.305);
      bag.rotation.set(0.113, -0.698, -0.155);
      box(bag, 0xd95b17, 0, 0, 0, 0.309, 0.334, 0.156, 0.036);
      box(bag, orange, 0, 0.061, 0.069, 0.319, 0.177, 0.065, 0.027);
      ball(bag, 0xfcb957, 0, 0.005, 0.104, 0.017, 0.017, 0.008);
      box(bag, 0xff873d, 0, -0.079, 0.078, 0.275, 0.135, 0.021, 0.01);
    },
    'silk',
  );
  const pocket = group(coat, 0.267, 0.125, 0.354);
  pocket.rotation.y = 0.36;
  piece(pocket, (g) => {
    loft(g, teal, [
      [-0.113, 0, 0],
      [-0.105, 0.095, 0.085],
      [-0.079, 0.144, 0.128],
      [-0.02, 0.161, 0.146],
      [0.174, 0.197, 0.178],
      [0.194, 0.195, 0.18],
      [0.19, 0.173, 0.157],
      [0.04, 0.133, 0.109],
      [0.027, 0, 0],
    ]);
    loft(g, trim, [
      [0.164, 0.197, 0.181],
      [0.193, 0.202, 0.184],
      [0.201, 0.19, 0.173],
      [0.195, 0.174, 0.158],
    ]);
    cord(
      g,
      0x62b3b7,
      0.006,
      v(-0.111, 0.16, 0.145),
      v(-0.09, -0.047, 0.116),
      v(0, -0.079, 0.122),
      v(0.09, -0.047, 0.116),
      v(0.111, 0.16, 0.145),
    );
  });
  const pink = passenger(coat, 0xff719a, -0.015, 1.16, 0.049, 0.289);
  pink.name = 'Lookout';
  piece(
    pink,
    (g) => {
      const cap = group(g, -0.129, 0.79, 0);
      cap.rotation.z = 0.328;
      loft(
        cap,
        0xd7143f,
        [
          [-0.19, 0],
          [-0.167, 0.94],
          [-0.12, 1.073],
          [-0.026, 1.145],
          [0.134, 1.13],
          [0.24, 1.026],
          [0.325, 0.873],
          [0.394, 0.482],
          [0.41, 0.047],
          [0.41, 0],
        ],
        (p) => {
          p.x -= 0.3 * p.y;
        },
      );
      ball(cap, 0xc61c41, -0.207, 0.481, 0, 0.123);
    },
    'velvet',
    (_x, y) => 0.52 + 0.48 * T.MathUtils.smoothstep(y, 0.38, 1),
  );
  const green = passenger(coat, 0xbcea34, 0.013, 0.898, 0.296, 0.18);
  const yellow = passenger(coat, 0xffc21d, 0.274, 0.348, 0.379, 0.162);
  const sleeves = sides.map((s) => {
    const sleeve = group(coat, 0.344 * s, 0.621, 0.004);
    piece(
      sleeve,
      (g) => {
        loft(g, teal, [
          [-0.366, 0],
          [-0.361, 0.139],
          [-0.36, 0.148],
          [-0.26, 0.163],
          [-0.127, 0.164],
          [-0.056, 0.147],
          [0.005, 0.117],
          [0.067, 0.069],
          [0.085, 0],
        ]);
        loft(g, 0x409fa7, [
          [-0.59, 0.183],
          [-0.583, 0.192],
          [-0.561, 0.196],
          [-0.374, 0.182],
          [-0.359, 0.173],
          [-0.36, 0.147],
        ]);
        loft(g, 0x10303c, [
          [-0.519, 0],
          [-0.523, 0.162],
          [-0.531, 0.164],
          [-0.584, 0.171],
          [-0.595, 0.17],
        ]);
        loft(g, trim, [
          [-0.386, 0.184],
          [-0.369, 0.184],
          [-0.358, 0.171],
          [-0.359, 0.147],
        ]);
        loft(g, trim, [
          [-0.595, 0.165],
          [-0.592, 0.185],
          [-0.574, 0.193],
        ]);
      },
      'felt',
      (_x, y) =>
        0.42 + 0.58 * T.MathUtils.smoothstep(-y, 0, 0.26) + 0.24 * T.MathUtils.smoothstep(-y, 0.566, 0.59),
    );
    const tail = group(coat, s * 0.208, 0.011, -0.369);
    piece(
      tail,
      (g) => {
        cord(g, 0xc2eb1d, 0.063, v(0, 0, 0), v(0.006 * s, -0.1, -0.11), v(s * 0.049, -0.169, -0.168));
        ball(g, 0xc2eb1d, s * 0.049, -0.169, -0.168, 0.071);
      },
      'glaze',
    );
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
    pink.rotation.set(-0.063, 0.17 * Math.sin(t * 2.4), 0.028 * sway - lag);
    pink.position.y = 1.174 + 0.026 * Math.cos(t * 5) + pop * 0.074;
    green.position.x = 0.024 * Math.sin(t * 3.1) - 0.005 * sway - 0.006;
    green.rotation.z = -0.069 + 0.08 * sway;
    yellow.position.y = 0.341 + 0.016 * Math.sin(t * 5 + 1.3) + pop * 0.071;
    yellow.rotation.y = -0.036 + Math.sin(t * 3.8) * 0.35;
    sleeves.forEach(({ sleeve, tail }, i) => {
      const s = sides[i];
      sleeve.rotation.set(
        (s < 0 ? -0.122 : -0.325) + 0.128 * s * sway - 0.074 * pop,
        0,
        s * (0.55 + 0.25 * pop + lag * 0.6 + (s < 0 ? 0.106 : 0)),
      );
      tail.rotation.x = 0.057 * s * sway;
      tail.rotation.z = 0.102 * Math.sin(t * 6 + i);
    });
  };
}
