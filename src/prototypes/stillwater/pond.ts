import { nightRays } from './migration';
import { sentinels } from './sentinel';
import { breachTime, lockTime } from './game';
import * as T from 'three';
import type { Game } from './game';

// Elliptical cross sections taper into a narrow peduncle. Paired fins and
// the two tail lobes deform with the same travelling wave as the spine.
function koiGeometry() {
  const xyz: number[] = [],
    indices: number[] = [];
  const sections = [
    [29, 0.25],
    [27, 4],
    [21, 7.6],
    [12, 9],
    [3, 8.4],
    [-5, 7],
    [-13, 4.7],
    [-20, 2.1],
    [-23, 1.7],
  ];
  for (const [i, [x, r]] of sections.entries()) {
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5;
      xyz.push(x, r * Math.cos(a), r * Math.sin(a) * 0.88);
      if (i) {
        const k = i * 10 + j,
          l = i * 10 + ((j + 1) % 10);
        indices.push(k, l, k - 10, l, l - 10, k - 10);
      }
    }
  }
  for (const side of [-1, 1]) {
    const k = xyz.length / 3;
    xyz.push(
      13,
      side * 6,
      0,
      5,
      side * 14,
      -1,
      -4,
      side * 14,
      -2,
      2,
      side * 6,
      0,
      -19,
      side * 2,
      0,
      -30,
      side * 8,
      1,
      -38,
      side * 10,
      1,
      -32,
      0,
      0,
      -20,
      0,
      0,
    );
    indices.push(
      k,
      k + 1,
      k + 2,
      k,
      k + 2,
      k + 3,
      k + 4,
      k + 5,
      k + 7,
      k + 5,
      k + 6,
      k + 7,
      k + 4,
      k + 7,
      k + 8,
    );
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setIndex(indices);
  return geo;
}
export function pond(renderer: T.WebGLRenderer) {
  const scene = new T.Scene();
  // Separate optical layers let a sharp fish pass over a diffuse one without
  // mixing their depth and silhouette coverage at the edges.
  const density = navigator.maxTouchPoints > 0 ? 0.76 : 1;
  const targets = [1.35, 0.68, 0.34].map(
    (scale) =>
      new T.WebGLRenderTarget(Math.round(600 * scale * density), Math.round(800 * scale * density), {
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      }),
  );
  const count = 92;
  const geometry = koiGeometry();
  const motion = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2);
  geometry.setAttribute('motion', motion);
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { schoolOpacity: { value: 1 }, layer: { value: 0 } },
    vertexShader: `
attribute vec2 motion;
varying vec3 local;
varying float seed,depth;
void main(){
local=position;
vec3 v=position;
float tail=clamp((18.-v.x)/53.,0.,1.);
v.y*=.77;
v.y+=sin(motion.x-3.5*tail)*tail*tail*10.;
v.y+=sign(v.y)*max(0.,abs(v.y)-6.8)*.21*sin(motion.x*1.2);
v.z+=max(0.,abs(v.y)-7.)*.33*cos(motion.x);
v.z+=sin(motion.x*.5)*tail*1.4;
vec4 world=instanceMatrix*vec4(v,1.);
depth=clamp((-instanceMatrix[3].z-28.)/139.,0.,1.);
seed=motion.y;
gl_Position=projectionMatrix*viewMatrix*world;
}`,
    fragmentShader: `
varying vec3 local;
varying float seed,depth;
uniform float layer,schoolOpacity;
void main(){
float amount=max(0.,1.-abs(smoothstep(.03,.97,depth)*2.-layer));
if(amount<.002)discard;
vec2 q=local.xy;
vec2 p=q+vec2(seed*16.2,seed*7.3);
float patches=sin(p.x*.29+.55*sin(p.y*.55))+.46*cos(p.y*.47+p.x*.12)+.34*sin(p.x*.62+p.y*.39);
float variety=fract(seed*.618);
vec3 cream=vec3(1.,.959,.825);
vec3 cinnabar=mix(vec3(.96,.24,.059),vec3(.92,.47,.086),step(.89,variety));
vec3 col=mix(cream,cinnabar,smoothstep(-.09,.08,patches+.23*sin(seed*1.8)));
if(variety<.32&&patches<-.41)col=vec3(.084,.114,.104);
if(variety<.085)col*=.32;
float fin=max(smoothstep(7.5,9.,abs(q.y)),smoothstep(21.,24.,-q.x));
col=mix(col,cream,.8*fin);
float eye=length(vec2(q.x-22.,abs(q.y)-5.6));
col*=1.-.9*(1.-smoothstep(.73,1.34,eye));
float roundness=clamp(local.z/7.,0.,1.);
col*=.61+.42*roundness-.09*q.y/8.;
col+=.12*pow(max(0.,1.-abs(q.y+2.)*.28),3.)*roundness;
float coverage=schoolOpacity*amount*(1.-.48*fin);
gl_FragColor=vec4(col*coverage,coverage);
}`,
  });
  const school = new T.InstancedMesh(geometry, material, count);
  school.frustumCulled = false;
  scene.add(school);
  const matrix = new T.Matrix4(),
    scale = new T.Vector3();
  // Size and preferred depth are independent. Each koi cruises in its own
  // band, occasionally crossing another band or diving when startled.
  const fish = Array.from({ length: count }, (_, i) => {
    const home = [32, 48, 82, 105, 146, 165][i % 6] + Math.random() * 8;
    const size =
      i % 7 === 0
        ? 1.18 + Math.random() * 0.29
        : i % 5 === 0
          ? 0.38 + Math.random() * 0.16
          : 0.56 + Math.random() * 0.42;
    return {
      x: Math.random() * 940 - 170,
      y: Math.random() * 1180 - 190,
      angle: i * 2.4,
      phase: i * 1.72,
      size,
      speed: 20,
      home,
      depth: home,
    };
  });
  const rays = sentinels();
  const sun = new T.DirectionalLight(0xffefd2, 3);
  sun.position.set(-2, 5, 6);
  scene.add(sun, new T.HemisphereLight(0xe4ffff, 0x568b88, 1.7));
  const visitors = nightRays();
  scene.add(visitors.mesh);
  let bossStart = -1,
    returning = -1,
    previous = 0;
  let last = 0;
  function update(g: Game, t: number, camera: T.PerspectiveCamera) {
    const dt = Math.min(0.05, t - last);
    last = t;
    const time = g.sceneTime;
    if (time < previous) {
      bossStart = returning = -1;
    }
    previous = time;
    const night = g.wave === 3;
    if (night && bossStart < 0) {
      bossStart = time;
      visitors.update(g, 0, 0);
    }
    if (!night && bossStart >= 0 && returning < 0) returning = time;
    const age = time - bossStart;
    const daylight = returning < 0 ? 0 : T.MathUtils.smoothstep(time - returning, 0, 1.6);
    if (daylight === 1) bossStart = returning = -1;
    const visibility = bossStart < 0 ? 0 : T.MathUtils.smoothstep(age, 0.55, 1.85) * (1 - daylight);
    if (visibility > 0) visitors.update(g, age, visibility);
    const opacity = bossStart < 0 ? 1 : Math.max(daylight, 1 - T.MathUtils.smoothstep(age, 0.52, 1.76));
    school.visible = opacity > 0;
    material.uniforms.schoolOpacity.value = opacity;
    rays.setTheme(g.theme);
    const threats = g.enemies.filter((e) => e.kind === 'manta');
    const wake = g.wake;
    if (wake) threats.push(wake.enemy);
    const width = 940,
      height = g.h + 380;
    for (const target of targets) {
      const h = Math.round((g.h * target.width) / 600);
      if (target.height !== h) target.setSize(target.width, h);
    }
    if (school.visible)
      fish.forEach((f, i) => {
        f.x -= Math.round((f.x - g.bot.x) / width) * width;
        f.y -= Math.round((f.y - g.bot.y) / height) * height;
        let ax = Math.cos(f.angle),
          ay = Math.sin(f.angle);
        for (const other of fish) {
          if (other === f || Math.abs(other.depth - f.depth) > 43) continue;
          const dx = other.x - f.x,
            dy = other.y - f.y,
            d2 = dx * dx + dy * dy;
          if (d2 > 12500) continue;
          const weight = d2 < 900 * (f.size + other.size) ? -0.065 : 0.0016;
          ax += dx * weight + 0.12 * Math.cos(other.angle);
          ay += dy * weight + 0.12 * Math.sin(other.angle);
        }
        // Swim into the same current in loose groups, with depth-dependent drift.
        const current = 0.49 + 0.6 * Math.sin(f.x * 0.004 + t * 0.17) + 0.3 * Math.sin(f.y * 0.009);
        ax += 0.34 * Math.cos(current) * (f.home < 125 ? 1 : -1);
        ay -= 0.34 * Math.sin(current);
        const source = night ? g.bot : (threats.find((e) => Math.hypot(e.x - f.x, e.y - f.y) < 163) ?? g.bot);
        const dx = f.x - source.x,
          dy = f.y - source.y;
        const flee = night || Math.hypot(dx, dy) < (source === g.bot ? (g.dashPulse > 0.25 ? 85 : 36) : 163);
        if (flee) {
          ax = dx;
          ay = dy;
        }
        const turn = Math.atan2(ay, ax) - f.angle;
        f.angle +=
          dt * ((flee ? 7 : 1.5) * Math.atan2(Math.sin(turn), Math.cos(turn)) + 0.32 * Math.sin(t + i));
        f.speed +=
          ((night ? 220 + 24 * Math.cos(i) : flee ? 118 : 23 / Math.sqrt(f.size) + 5 * Math.cos(i)) -
            f.speed) *
          dt *
          4;
        f.phase += dt * (2.3 + f.speed * 0.062);
        f.x += Math.cos(f.angle) * dt * f.speed;
        f.y += Math.sin(f.angle) * dt * f.speed;
        const cruise = Math.max(30, f.home + 15 * Math.sin(t * 0.38 + i * 2.74) + 9 * Math.cos(t * 0.17 + i));
        f.depth += ((flee ? 179 : cruise) - f.depth) * dt * (flee ? 3.4 : 0.92);
        matrix.makeRotationZ(-f.angle).scale(scale.setScalar(f.size));
        matrix.setPosition(f.x, -f.y, -f.depth);
        school.setMatrixAt(i, matrix);
        motion.setXY(i, f.phase, i + 1);
      });
    motion.needsUpdate = school.instanceMatrix.needsUpdate = true;
    threats.forEach((e, i) => {
      const u = Math.min(1, e.age / breachTime);
      const dive = wake?.enemy === e ? (g.sceneTime - wake.at) / 1.05 : 0;
      const a = e.heading + 1.38 * dive;
      const swim = 228 * dive ** 1.08;
      const ray = rays.place(
        i,
        e.x + swim * Math.cos(a),
        e.y + swim * Math.sin(a),
        -44 - 102 * (1 - u) ** 2 - 144 * dive,
        a + 0.94 * dive + 0.11 * Math.sin(e.age * 7) * (e.age < lockTime ? 1 : 0),
        (1.48 + 0.84 * u) * (1 - T.MathUtils.smoothstep(dive, 0.42, 1)),
        false,
        e.age + dive * 1.75,
        e.flash > 0,
        false,
        true,
      );
      if (!ray.parent) scene.add(ray);
    });
    const diveLayer = wake ? Math.floor((g.sceneTime - wake.at) * 2.35) : 0;
    targets.forEach((target, i) => {
      rays.pool.forEach(
        (ray, j) => (ray.visible = j < threats.length && i === (wake?.enemy === threats[j] ? diveLayer : 0)),
      );
      visitors.mesh.visible = i === 1 && visibility > 0;
      material.uniforms.layer.value = i;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    });
    renderer.setRenderTarget(null);
    return visibility;
  }
  return {
    update,
    textures: targets.map((target) => target.texture),
    dispose() {
      visitors.dispose();
      rays.dispose();
      school.dispose();
      geometry.dispose();
      material.dispose();
      targets.forEach((target) => target.dispose());
    },
  };
}
