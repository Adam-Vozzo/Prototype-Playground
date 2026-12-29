/** Out of doors. The cloth, whole, on a washing line, on a hill, in a wind. The only sky in the game with nothing holding it up. */
import * as T from 'three';
import type { Palette } from '../../game/types';
import type { Loom } from '../../game/game';
import { air, tintAir } from '../../look/air';
import type { Stage } from '../director';

const day: Palette = {
  fog: 0xdfe6dd, fogNear: 60, fogFar: 380, skyTop: 0x7fa6b8, skyLow: 0xe9e6d2, cloud: 0xfbf7ea, far: 0xc2d0c0, sun: 0xfff0c8,
  sunDir: [0.5, 0.75, 0.35], sunPower: 1, ambient: 0xcfd8d6, ground: 0x8f9c6a, shadow: 0x55677a, accent: 0xf0a63a, outside: true, grade: 0.2,
};
/** Every place they walked through, as it was woven: the ground of the panel, and what is on it. */
const panels: [ground: string, on: string, sort: 'town' | 'hills' | 'racks' | 'strings' | 'fires' | 'water' | 'cards' | 'towers' | 'cups' | 'floss' | 'roll' | 'row'][] = [
  ['#3c4a52', '#d8b36a', 'towers'], ['#8a7f6d', '#efe6cf', 'cards'], ['#51604f', '#cfc7a4', 'strings'], ['#a2563f', '#efc27a', 'racks'],
  ['#56704f', '#e8c878', 'town'], ['#cdd3cf', '#8b9ba3', 'hills'], ['#6d5a48', '#c9b28d', 'cups'], ['#7d3a2e', '#e0a13f', 'fires'],
  ['#4d4236', '#b98d58', 'floss'], ['#23424a', '#9ccfc4', 'water'], ['#5b4c5e', '#b9a6b4', 'roll'], ['#d9d4c4', '#f0a63a', 'row'],
];
function weave(): T.CanvasTexture {
  const W = 1024,
    H = 512,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  let seed = 5;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pw = W / 4,
    ph = H / 3;
  panels.forEach(([ground, on, sort], i) => {
    const x = (i % 4) * pw,
      y = Math.floor(i / 4) * ph;
    g.save();
    g.beginPath();
    g.rect(x, y, pw, ph);
    g.clip();
    g.fillStyle = ground;
    g.fillRect(x, y, pw, ph);
    g.translate(x, y);
    g.fillStyle = g.strokeStyle = on;
    g.lineWidth = 3;
    const bar = (px: number, py: number, w: number, h: number) => g.fillRect(Math.round(px), Math.round(py), Math.round(w), Math.round(h));
    if (sort === 'town') {
      // A thimble, a kettle, a stack of drawers, and one lit window each.
      for (let k = 0; k < 9; k++) bar(16 + k * 26, ph - 20 - (20 + r() * 74), 19, 100);
      g.fillStyle = ground;
      for (let k = 0; k < 9; k++) bar(22 + k * 26, ph - 34, 6, 9);
    } else if (sort === 'hills') for (let k = 0; k < 5; k++) (g.beginPath(), g.arc(24 + k * 52, ph + 26 + (k % 2) * 14, 60, Math.PI, 0), g.fill());
    else if (sort === 'racks') for (let k = 0; k < 6; k++) (bar(0, 14 + k * 28, pw, 4), [0, 1, 2, 3, 4, 5, 6].forEach((j) => bar(12 + j * 36 + r() * 10, 18 + k * 28, 12, 13)));
    else if (sort === 'strings') for (let k = 0; k < 26; k++) bar(6 + k * 10, 0, 2, ph * (0.4 + r() * 0.6));
    else if (sort === 'fires') for (let k = 0; k < 3; k++) (g.beginPath(), g.arc(46 + k * 82, ph - 30, 34, 0, 7), g.fill(), bar(40 + k * 82, 20, 12, 70));
    else if (sort === 'water') for (let k = 0; k < 9; k++) (g.beginPath(), g.moveTo(0, 20 + k * 18), g.bezierCurveTo(pw / 3, 4 + k * 18, (pw * 2) / 3, 36 + k * 18, pw, 20 + k * 18), g.stroke());
    else if (sort === 'cards') for (let k = 0; k < 120; k++) bar(8 + Math.floor(r() * 24) * 10, 8 + Math.floor(r() * 15) * 10, 5, 5);
    else if (sort === 'towers') (bar(118, 26, 20, ph), bar(60, 80, 12, ph), bar(180, 64, 12, ph), g.beginPath(), g.moveTo(96, 28), g.lineTo(164, 12), g.lineTo(150, 34), g.fill());
    else if (sort === 'cups') for (let k = 0; k < 11; k++) (g.beginPath(), g.arc(20 + k * 22, ph - 40 - (k % 3) * 34, 9, 0, Math.PI), g.fill());
    else if (sort === 'floss') for (let k = 0; k < 70; k++) (g.beginPath(), g.arc(r() * pw, ph * 0.3 + r() * ph * 0.8, 10, r() * 6, r() * 6 + 2), g.stroke());
    else if (sort === 'roll') for (let k = 1; k < 9; k++) (g.beginPath(), g.arc(pw / 2, ph / 2, k * 9, 0, 7), g.stroke());
    else bar(0, ph / 2, pw, 5);
    g.restore();
  });
  // The weave itself, and an orange edge all the way round, in one thread.
  g.globalAlpha = 0.1;
  g.fillStyle = '#000';
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  for (let x = 0; x < W; x += 4) g.fillRect(x, 0, 1, H);
  g.globalAlpha = 1;
  g.strokeStyle = '#f0a63a';
  g.lineWidth = 9;
  g.setLineDash([14, 7]);
  g.strokeRect(8, 8, W - 16, H - 16);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.NearestFilter;
  t.anisotropy = 4;
  return t;
}

/** The cloth itself, with the wind in it. */
export function clothMaterial(map: T.Texture, wind: T.IUniform<number>) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { map: { value: map }, uT: wind },
    vertexShader: /* glsl */ `
      uniform float uT; varying vec2 vUv; varying float vShade;
      void main(){
        vUv = uv;
        float down = 1. - uv.y;
        vec3 p = position;
        // Held along the top, so it is the bottom that goes.
        float a = p.x * .34 - uT * 1.7, b = p.x * .9 - uT * 2.9 + p.y * .4;
        p.z += (sin(a) * 1.25 + sin(b) * .3 + 1.1) * down * down * 1.5;
        p.y += cos(a) * .22 * down + down * down * .8;
        vShade = .84 + .2 * cos(a) * down + .08 * cos(b) * down;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; varying vec2 vUv; varying float vShade;
      void main(){
        vec3 c = texture2D(map, vUv).rgb;
        // The sun is behind it, and comes through.
        c = mix(c, c * vec3(1.25, 1.12, .9) + .05, .5) * (floor(vShade * 7. + .5) / 7.);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
}

/** Stands it up a long way above everything and puts the camera there. Gives back what takes it down, which the end of the scene does too. */
export async function outside(s: Stage): Promise<() => void> {
  const game = s.game as unknown as Loom,
    set = new T.Group(),
    up = 4000,
    at = (x: number, y: number, z: number) => new T.Vector3(x, up + y, z),
    trash: { dispose(): void }[] = [],
    keep = <X extends { dispose(): void }>(x: X) => (trash.push(x), x);
  set.position.y = up;
  const map = keep(weave()),
    wind = { value: 0 },
    cloth = keep(
      clothMaterial(map, wind),
    ),
    flat = (hex: number) => keep(new T.MeshBasicMaterial({ color: hex })),
    add = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
      const mesh = new T.Mesh(keep(geo), m);
      mesh.position.set(x, y, z);
      mesh.frustumCulled = false;
      set.add(mesh);
      return mesh;
    };
  add(new T.PlaneGeometry(22, 11, 88, 28), cloth, 0, 7.2, 0);
  // Two props and a line, sagging as far as it dares.
  const wood = flat(0x7d6247),
    rope = flat(0x5b5248);
  for (const x of [-13.5, 13.5]) {
    add(new T.CylinderGeometry(0.16, 0.22, 16, 6), wood, x, 6, 0).rotation.z = x > 0 ? -0.09 : 0.09;
    for (const l of [0, 1, 2]) add(new T.CylinderGeometry(0.03, 0.03, 0.6, 4), rope, x * 1.05, 13.3 - l * 0.2, 0).rotation.z = 1.4;
  }
  add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-14.2, 13.8, 0), new T.Vector3(-11, 12.8, 0), new T.Vector3(0, 12.62, 0), new T.Vector3(11, 12.8, 0), new T.Vector3(14.2, 13.8, 0)]), 40, 0.05, 5), rope);
  // Pegs. There are nine of them.
  for (let i = 0; i < 9; i++) add(new T.BoxGeometry(0.16, 0.62, 0.22), wood, -10.6 + i * 2.65, 12.72, 0).rotation.z = Math.sin(i * 7) * 0.12;
  // A hill in three greens, each a flat shape behind the last.
  for (const [r, y, z, hex, sx] of [[60, -60.5, 0, 0x8fa35f, 1.6], [120, -126, -110, 0xa6b988, 1.9], [160, -172, -210, 0xbfcdb0, 2.2]] as const) add(new T.SphereGeometry(r, 48, 24), flat(hex), 0, y, z).scale.x = sx;
  // Grass that leans the way the cloth does.
  const blades = 900,
    grass = new T.InstancedMesh(keep(new T.ConeGeometry(0.035, 0.55, 3).translate(0, 0.27, 0)), flat(0x6f8747), blades),
    m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler();
  grass.frustumCulled = false;
  const roots = Array.from({ length: blades }, (_, i) => {
    const x = Math.sin(i * 12.9898) * 43758.5453,
      z = Math.sin(i * 78.233) * 12543.123,
      px = ((x - Math.floor(x)) * 2 - 1) * 24,
      pz = ((z - Math.floor(z)) * 2 - 1) * 15 + 4;
    return new T.Vector3(px, -60.5 + 60 * Math.sqrt(Math.max(0, 1 - (px / 96) ** 2 - (pz / 60) ** 2)) - 0.05, pz);
  });
  set.add(grass);
  keep(grass);
  game.scene.add(set);
  const was = game.area.palette;
  const paint = (p: Palette) => {
    tintAir(p);
    game.sky.set(p, true);
    game.light.tone(p);
  };
  const hero = game.player.node,
    shown = hero.visible;
  const stop = s.every((_dt, t) => {
    wind.value = t;
    hero.visible = false;
    // Whoever is looking after the air down there would like it back. They can't have it yet.
    paint(day);
    air.uLow.value.x = -1e5;
    for (let i = 0; i < blades; i++) {
      const p = roots[i],
        lean = 0.35 + Math.sin(p.x * 0.34 - t * 1.7) * 0.25 + Math.sin(i) * 0.12;
      grass.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(lean, 0, Math.sin(i * 3) * 0.12)), one));
    }
    grass.instanceMatrix.needsUpdate = true;
  });
  let standing = true;
  const away = () => {
    if (!standing) return;
    standing = false;
    stop();
    set.removeFromParent();
    for (const t of trash) t.dispose();
    if (was) paint(was);
    hero.visible = shown;
  };
  s.finally(away);
  // From underneath, first: only cloth and light. Then you see how big it isn't.
  await s.shot(at(-3, 1.2, 7), at(1.5, 8.5, 0), { fov: 44 });
  s.sound('moment.wind');
  await s.wait(3.2);
  await s.caption('For the first time in eleven generations, morning comes to Selvage.', 4.6);
  // To one side, because there are names to come.
  void s.shot(at(9, 3.4, 27), at(innerWidth > innerHeight ? 5 : -1, 6.2, 0), { over: 16, fov: 46, drift: new T.Vector3(0.05, 0.02, 0.12) }).catch(() => {});
  await s.wait(3);
  await s.caption('Quillon starts a new page. At the top he writes “Weather”.', 4);
  await s.wait(2);
  return away;
}
const one = new T.Vector3(1, 1, 1);
