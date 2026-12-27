/**
 * What the Thread of Fate looks like: three plies of silk that never quite lie together, loose in the air at the height of a hand. The line it
 * hangs along is given once; how it stirs, where the light catches it and how it comes to the hero's hand is all worked out on the card.
 *
 * The Lens drains the world to one cold hue. This is the one thing it doesn't drain: iris, which nothing else in the game is.
 */
import * as T from 'three';
import { air, fogPars } from '../look/air';
import { still } from '../ui/still';
import type { V3 } from '../game/types';

/** Metres between its points, and the most of them: what is further off than that is left out. */
const STEP = 0.28,
  MOST = 420,
  PLIES = 3;

const vertex = /* glsl */ `
  attribute vec3 aDir, aPly, aWas;
  uniform vec3 uLag, uAt; uniform float uFrom, uHead, uEnd, uWave, uPx, uTime, uFade, uTurn;
  varying vec3 vWorld, vDir, vPly; varying float vWide;
  void main(){
    float s = aPly.x, t = max(0., s - uFrom), ply = aPly.z;
    vec3 p = mix(aWas, position, uTurn) + uAt, side = normalize(cross(aDir, vec3(.001, 1., .002))), up = cross(side, aDir);
    // It hangs in air that isn't quite still, and less so near the hand.
    float w = uWave * smoothstep(0., 3.5, t);
    p += side * w * (.13 * sin(s * .55 - uTime * .8) + .07 * sin(s * 1.37 + uTime * .55 + 2.));
    p += up * w * (.1 * sin(s * .71 + uTime * .5 + 1.) + .04 * sin(s * 2.1 - uTime * 1.1));
    // Three plies round each other: tight here, come apart there, and open at the end that is still growing.
    float open = smoothstep(1.6, 0., uHead - s) * .09, turn = s * 2.3 + ply * 2.094 + uTime * .3 * uWave;
    float r = .018 + .034 * (.5 + .5 * sin(s * .83 + ply * 1.7 + uTime * .23)) + open;
    p += (side * cos(turn) + up * sin(turn)) * r;
    float k = 1. - min(1., t / 3.);
    p += uLag * k * k;
    // Let go, it sinks.
    p.y -= (1. - uFade) * (1. - uFade) * .35;
    vec3 eye = cameraPosition - p;
    float d = length(eye);
    float head = exp(-pow((uHead - s) * 2.2, 2.)) * step(uHead, uEnd - .3);
    // Never thinner than a line of the picture, and a little more than a line close by.
    vWide = max(.0085, d * uPx * .62) * (1. + head * 1.6) * smoothstep(0., .6, t + .12);
    p += normalize(cross(aDir, eye) + vec3(0., 1e-5, 0.)) * aPly.y * vWide;
    vWorld = p; vDir = aDir; vPly = vec3(s, head, ply);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
  }`;
const fragment = /* glsl */ `
  varying vec3 vDir, vPly; varying float vWide;
  uniform float uFrom, uHead, uEnd, uFade, uOpen, uHidden, uStill;
  ${fogPars}
  void main(){
    float s = vPly.x, ply = vPly.z;
    if(s < uFrom || s > uHead) discard;
    vec3 eye = cameraPosition - vWorld; float d = length(eye); eye /= max(d, .001);
    // Silk: it shines where it lies across the light, so the shine runs along it as either of you moves.
    vec3 lie = normalize(vDir + .5 * vec3(sin(s * 1.9 + ply), cos(s * 1.3 - ply * 2.), sin(s * 2.7)));
    float th = dot(lie, normalize(eye + uSunDir)), sheen = pow(max(0., 1. - th * th), 14.);
    vec3 c = ply < .5 ? vec3(.30, .13, .95) : ply < 1.5 ? vec3(.62, .22, .92) : vec3(.55, .42, 1.);
    c = c * (.62 + .5 * sheen) + vec3(.55, .42, .75) * sheen * .55;
    // A gleam goes ahead along it, the way it wants you to go.
    float run = fract((s - uTime * 5.) / 11. + ply * .04), gleam = smoothstep(.86, 1., run) * smoothstep(1., .985, run) * (1. - uStill);
    // And here and there a speck of it catches.
    float cell = floor(s * 5.), spark = step(.86, airHash(vec2(cell, ply * 7. + 3.))) * pow(.5 + .5 * sin(uTime * (1.1 + airHash(vec2(cell, 9.)) * 1.7) * (1. - uStill * .8) + cell), 10.);
    c += vec3(1.05, .85, 1.25) * (gleam * .95 + spark * .9 + vPly.y * 1.1);
    float a = uFade * mix(1., .4, smoothstep(22., 75., d));
    // Past a door, or leaning at nothing: it is only a guess from there.
    a *= 1. - uOpen * smoothstep(uEnd - 3., uEnd - .1, s);
    // Behind something: a few stitches of it, so that one sees where it comes out again.
    if(uHidden > .5) a *= mix(.62, .4, smoothstep(6., 14., s - uFrom)) * smoothstep(.42, .5, abs(fract(s * .9) - .5) * 1.35 + .1);
    if(a < .01) discard;
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;

const settings = () => ({ uLag: { value: new T.Vector3() }, uAt: { value: new T.Vector3() }, uTurn: { value: 1 }, uFrom: { value: 0 }, uHead: { value: 0 }, uEnd: { value: 0 }, uWave: { value: 1 }, uPx: { value: 0.002 }, uFade: { value: 0 }, uOpen: { value: 0 }, uStill: { value: 0 } });
/** `hidden`: the part of it that is behind something. */
export const strandMaterial = (u = settings(), hidden = false) =>
  new T.ShaderMaterial({
    uniforms: { ...air, ...u, uHidden: { value: hidden ? 1 : 0 } },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    depthFunc: hidden ? T.GreaterDepth : T.LessEqualDepth,
  });

export class Strand {
  /** 0..1, and what it is on its way to. */
  fade = 0;
  want = 0;
  from = 0;
  head = 0;
  end = 0;
  private line: T.Vector3[] = [];
  private group = new T.Group();
  private geo = new T.BufferGeometry();
  private spots = new Float32Array(MOST * PLIES * 6);
  private dirs = new Float32Array(MOST * PLIES * 6);
  private was = new Float32Array(MOST * PLIES * 6);
  /** How far it has swung from where it hung before to where it hangs now, 0..1. */
  private turned = 1;
  /** The end it shows: it follows the real one. */
  private tip = 0;
  private plies = new Float32Array(MOST * PLIES * 6);
  private u = settings();
  private mats: T.ShaderMaterial[];

  constructor(scene: T.Scene) {
    const index: number[] = [];
    for (let k = 0; k < PLIES; k++)
      for (let i = 0; i < MOST - 1; i++) {
        const a = (k * MOST + i) * 2;
        index.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    for (let k = 0; k < PLIES; k++) for (let i = 0; i < MOST; i++) for (let s = 0; s < 2; s++) this.plies.set([i * STEP, s ? 1 : -1, k], ((k * MOST + i) * 2 + s) * 3);
    for (const [name, a] of [['position', this.spots], ['aDir', this.dirs], ['aPly', this.plies], ['aWas', this.was]] as const) this.geo.setAttribute(name, new T.BufferAttribute(a, 3));
    this.geo.setIndex(index);
    this.mats = [false, true].map((hidden) => strandMaterial(this.u, hidden));
    for (const m of this.mats) {
      const mesh = new T.Mesh(this.geo, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = 6;
      mesh.name = 'fate';
      mesh.onBeforeRender = (r, _, cam) => {
        const t = r.getRenderTarget(),
          high = t ? t.height : r.domElement.height;
        this.u.uPx.value = (2 * Math.tan(T.MathUtils.degToRad((cam as T.PerspectiveCamera).fov) / 2)) / Math.max(1, high);
      };
      this.group.add(mesh);
    }
    this.group.visible = false;
    scene.add(this.group);
  }
  /** What is to be seen of it from the hand on, for so many metres. */
  *near(metres: number): Generator<V3> {
    const a = Math.floor(this.from / STEP);
    for (let i = a; i < Math.min(this.line.length, a + metres / STEP) && i * STEP <= this.head; i++) yield this.line[i];
  }
  /**
   * Hang it along a line of the world. `open`: it goes on past its end, which is out of sight. `grow`: it is the same thread that hangs there already
   * and now knows more: it swings over and grows on from its end.
   */
  hang(line: V3[], open: boolean, hand: V3, grow = false) {
    const even = smooth(line).slice(0, MOST),
      old = grow && this.line.length > 1 ? this.line : null,
      a = old ? Math.floor(this.from / STEP) : 0,
      seen = this.head - this.from;
    this.line = even;
    const n = even.length,
      way = new T.Vector3(),
      was = new T.Vector3(),
      left = old ? old.length - 1 - a : 0;
    // It may have been laid from a step or two back: what lies behind isn't shown.
    let far = Infinity;
    this.from = 0;
    for (let i = 0; i < Math.min(n, 14); i++) {
      const d = even[i].distanceTo(hand);
      if (d < far) (far = d), (this.from = i * STEP);
    }
    const b = Math.round(this.from / STEP);
    for (let i = 0; i < MOST; i++) {
      const p = even[Math.min(i, n - 1)];
      way.subVectors(even[Math.min(i + 1, n - 1)], even[Math.max(0, Math.min(i, n - 1) - 1)]).normalize();
      // Where it hung, and further out than that a little less off with every step.
      const j = i - b;
      if (!old || i >= n) was.copy(p);
      else if (j <= left) was.copy(old[Math.max(0, a + j)]);
      else was.copy(p).addScaledVector(way.clone().subVectors(old[old.length - 1], even[Math.min(left + b, n - 1)]), Math.exp((left - j) / 9));
      for (let k = 0; k < PLIES; k++)
        for (let s = 0; s < 2; s++) {
          const o = ((k * MOST + i) * 2 + s) * 3;
          p.toArray(this.spots, o);
          way.toArray(this.dirs, o);
          was.toArray(this.was, o);
        }
    }
    this.geo.getAttribute('position').needsUpdate = this.geo.getAttribute('aDir').needsUpdate = this.geo.getAttribute('aWas').needsUpdate = true;
    this.end = Math.max(0, n - 1) * STEP;
    this.u.uOpen.value = open || even.length >= MOST ? 1 : 0;
    this.turned = old && !still.matches ? 0 : 1;
    this.head = still.matches ? this.end : Math.min(this.end, this.from + (old ? seen : 0));
    this.tip = old ? this.head : this.end;
  }
  /** Metres from a point to the line, by the nearest of its next few metres; moves `from` along with whoever walks beside it. */
  pass(p: V3) {
    const a = Math.floor(this.from / STEP);
    let best = a,
      far = Infinity;
    for (let i = Math.max(0, a - 8); i < Math.min(this.line.length, a + 26); i++) {
      const d = this.line[i].distanceTo(p) + Math.abs(i - a) * 0.01;
      if (d < far) (far = d), (best = i);
    }
    this.from += (best * STEP - this.from) * 0.25;
    return far;
  }
  /** `hand`: where it comes from. `at`: what it moves with, if it wasn't hung in the world. */
  update(dt: number, hand: V3 | null, at?: V3) {
    this.fade += Math.max(-dt * 2.6, Math.min(dt * (still.matches ? 2 : 6), this.want - this.fade));
    const on = this.fade > 0.004;
    this.group.visible = on && this.line.length > 1;
    if (!this.group.visible) return;
    // It feels its way first, and then it is sure.
    this.head = Math.min(this.end, this.head + dt * (9 + (this.head - this.from) * 1.3));
    this.turned = Math.min(1, this.turned + dt * 2.6);
    this.tip = Math.min(this.end, Math.max(this.head, this.tip + dt * 14));
    const { u } = this,
      i = Math.min(this.line.length - 1, Math.floor(this.from / STEP));
    u.uFrom.value = this.from;
    u.uHead.value = this.head;
    u.uEnd.value = this.tip;
    u.uTurn.value = this.turned * this.turned * (3 - 2 * this.turned);
    if (at) u.uAt.value.copy(at);
    u.uFade.value = this.fade;
    u.uWave.value = still.matches ? 0.25 : 1;
    u.uStill.value = still.matches ? 1 : 0;
    if (this.want > 0 && hand) u.uLag.value.subVectors(hand, this.line[i]);
  }
  dispose() {
    this.geo.dispose();
    for (const m of this.mats) m.dispose();
    this.group.removeFromParent();
  }
}
/** Points at even distances, and no corner that a loose thread wouldn't make. */
function smooth(line: V3[]) {
  const out: T.Vector3[] = [];
  let left = 0;
  for (let i = 0; i + 1 < line.length && out.length < MOST * 1.3; i++) {
    const len = line[i].distanceTo(line[i + 1]);
    for (; left < len; left += STEP) out.push(new T.Vector3().lerpVectors(line[i], line[i + 1], left / len));
    left -= len;
  }
  for (let n = 0; n < 7; n++) {
    let was = out[0]?.clone();
    for (let i = 1; i < out.length - 1; i++) {
      const p = out[i],
        now = p.clone();
      p.multiplyScalar(2).add(was).add(out[i + 1]).multiplyScalar(0.25);
      was = now;
    }
  }
  return out;
}
