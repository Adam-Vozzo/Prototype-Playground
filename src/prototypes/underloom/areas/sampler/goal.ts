/**
 * What the thread comes from. The pale bobbin on the horizon of the first picture is no card in the dream: it is where the way goes, it is nearer
 * at every bell, also while the way still goes round the yard, for it comes to meet one. By the last it is out of the white and one sees what is wound on it.
 */
import * as T from 'three';
import { air, skyPars } from '../../look/air';
import { farCard, giants } from '../../look/horizon';
import { random } from '../../look/noise';
import type { Yard } from './kit';

/** Its middle at the foot, how wide it is and how tall. Seen from the needle's eye it is the one of the yard's horizon, but it is half as far away again, and as much bigger. */
const FAR = 1.5,
  from = { x: -34, y: 46, z: -62 },
  out = (a: number, b: number) => a + (b - a) * FAR;
export const goal = { x: out(from.x, 230), y: out(from.y, -70), z: out(from.z, -120), w: 170 * FAR, h: 255 * FAR };
/** How far it comes, metres, and where it stands then. */
const COMES = 58,
  long = Math.hypot(goal.x, goal.z);
export const near = { x: goal.x * (1 - COMES / long), z: goal.z * (1 - COMES / long) };

/** Returns what moves it: 0 is where the first picture has it, 1 is as near as it comes. */
export function bobbin(y: Yard) {
  const { x, y: foot, z, w, h } = goal,
    pale = 0xc6c3d4,
    r = random(23),
    rows: [number, number, number][] = []; // height, radius, 1 where it is thread
  const flange = (at: number, half: number, thick: number) =>
    rows.push([(at + thick * 0.8) * h, half * 0.72 * w, 0], [at * h, half * w, 0], [(at - thick) * h, half * 0.9 * w, 0]);
  // Row for row what is drawn on the card (`giants.bobbin`), so that the one can take over from the other and nobody sees it happen.
  let half = w * 0.2;
  const wound: [number, number, number][] = [];
  for (let v = h * 0.18; v < h * 0.86; v += h * 0.012) {
    half += (w * (0.27 + 0.07 * Math.sin((v / h) * 9)) - half) * 0.3 + (r() - 0.5) * w * 0.02;
    wound.push([v + h * 0.0065, half, 1]);
  }
  rows.push([h, w * 0.05, 0]);
  flange(0.88, 0.47, 0.03);
  rows.push(...wound.reverse());
  flange(0.16, 0.4, 0.025);
  rows.push([0.13 * h, w * 0.05, 0], [0, w * 0.05, 0]);
  const n = 72,
    pos: number[] = [],
    kind: number[] = [],
    index: number[] = [];
  rows.forEach(([down, q, k], j) => {
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      pos.push(Math.sin(a) * q, h - down, Math.cos(a) * q);
      kind.push(k);
      if (!j || !i) continue;
      const b = j * (n + 1) + i,
        t = b - n - 1;
      index.push(t - 1, t, b, t - 1, b, b - 1);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('kind', new T.Float32BufferAttribute(kind, 1));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    uniforms: { ...air, pale: { value: new T.Color(pale) }, dye: { value: new T.Color(0xe8931c) }, deep: { value: new T.Color(0xa04a14) }, wood: { value: new T.Color(0xa99088) }, axis: { value: new T.Vector2(x, z) }, tall: { value: h } },
    transparent: true,
    side: T.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float kind; varying vec3 on, at, n; varying float thread;
      void main(){ on = position; thread = kind; n = normal; vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      varying vec3 on, at, n; varying float thread;
      uniform vec3 pale, dye, deep, wood; uniform vec2 axis; uniform float tall;
      ${skyPars}
      void main(){
        float v = on.y / tall, a = atan(on.x, on.z),
          foot = v + (airNoise(vec2(a * 3., v * 26.) + uTime * .02) - .5) * .17,
          far = distance(cameraPosition.xz, axis),
          whole = smoothstep(0., .35, foot) * smoothstep(385., 340., far);
        if(whole < .01) discard;
        vec3 to = at - cameraPosition;
        float d = length(to);
        // Thread laid beside thread, every sixth of them a little prouder, and further off only the courses.
        float y = on.y + a * 1.1, fine = fract(y / 1.15), course = airNoise(vec2(floor(y / 1.15) * .37, a * 2.)),
          round_ = 1. - pow(abs(fine * 2. - 1.), 2.4), clear = 1. - smoothstep(.25, .8, fwidth(y / 1.15));
        vec3 lit = normalize(n);
        float sun = clamp(dot(lit, uSunDir) * .5 + .62, 0., 1.);
        vec3 wool = mix(deep, dye, mix(.72, .25 + .75 * round_, clear) * (.78 + .34 * course)),
          boards = wood * (.8 + .3 * airNoise(vec2(a * 40., on.y * .4)));
        vec3 near = mix(boards, wool, step(.5, thread)) * (.5 + .62 * sun);
        // It has its own colours only when one is nearly there. Till then it is as pale as the day.
        float known = smoothstep(235., 78., d);
        vec3 c = mix(pale, near, known);
        c = mix(c, skyTone(to / d), 1.1 * known * (1. - known) * (1. - known) + .06 * known);
        gl_FragColor = vec4(beaten(drained(misted(c, to / d, d)), to / d, d), whole);
        #include <colorspace_fragment>
      }`,
  });
  const body = new T.Mesh(geo, mat);
  body.position.set(x, foot, z);
  body.renderOrder = -4;
  body.frustumCulled = false;
  const card = farCard({ at: new T.Vector3(x, foot, z), width: w, height: h, color: pale, px: 320, fade: 0.35 }, giants.bobbin),
    { fade } = (card.material as T.ShaderMaterial).uniforms;
  // Its loose ends are only drawn; they thin out before one is near enough to see that.
  card.onBeforeRender = (_r, _s, eye) => void (fade.value = 0.35 + 9 * Math.min(1, Math.max(0, (330 - Math.hypot(eye.position.x - card.position.x, eye.position.z - card.position.z)) / 60)));
  y.m.group.add(card, body);
  y.off.push(() => (geo.dispose(), mat.dispose()));
  return (k: number) => {
    for (const o of [card, body]) o.position.set(x + (near.x - x) * k, foot, z + (near.z - z) * k);
    mat.uniforms.axis.value.set(body.position.x, body.position.z);
  };
}
