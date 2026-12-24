/** Blades of light: slash crescents and rings. Solid shapes that thin out to nothing, never a fade. One instanced draw. */
import * as T from 'three';
import { air, fogPars } from '../air';

const MAX = 24,
  SEG = 44;

export class Sweeps {
  mesh: T.Mesh;
  private geo = new T.InstancedBufferGeometry();
  private at = new Float32Array(MAX * 4);
  private x = new Float32Array(MAX * 4);
  private y = new Float32Array(MAX * 4);
  private col = new Float32Array(MAX * 4);
  private age = new Float32Array(MAX).fill(9);
  private life = new Float32Array(MAX).fill(1);
  private next = 0;
  private side = new T.Vector3();
  private fwd = new T.Vector3();
  private c = new T.Color();

  constructor(scene: T.Scene) {
    const pos: number[] = [],
      index: number[] = [];
    // x runs along the sweep from tail to head, y from the inner edge (0) to the cutting edge (1).
    for (let i = 0; i <= SEG; i++) for (const v of [0, 1]) pos.push(i / SEG, v, 0);
    for (let i = 0; i < SEG; i++) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
    const g = this.geo;
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    for (const [name, a] of [
      ['aAt', this.at],
      ['aX', this.x],
      ['aY', this.y],
      ['aCol', this.col],
    ] as const)
      g.setAttribute(name, new T.InstancedBufferAttribute(a, 4).setUsage(T.DynamicDrawUsage));
    g.instanceCount = MAX;
    const m = new T.ShaderMaterial({
      uniforms: { ...air },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec4 aAt, aX, aY, aCol; // centre + radius, forward + half angle, side + age 0..1, colour + kind
        varying vec3 vWorld; varying vec2 vAt; varying vec4 vCol; varying float vAge;
        void main(){
          float u = position.x, v = position.y, t = aY.w, R = aAt.w, r, a, wide;
          if(aCol.w < .5){
            // Slash: called as the blade crosses the middle, so half of it is already cut. The head runs on, the tail follows.
            float head = .5 + .5 * sin(min(1., t / .3) * 1.5708), tail = .85 * pow(clamp((t - .1) / .9, 0., 1.), 1.5);
            float s = mix(tail, head, u);
            a = mix(aX.w, -aX.w, s); // the hook goes round clockwise, seen from its own top
            wide = R * .5 * pow(u, 1.2) * pow(max(0., 1. - u), .3) * 1.5 * pow(1. - t, .8);
            r = R * (.93 + .07 * cos((s - .5) * 2.2) + .04 * t) - wide * (1. - v);
          } else {
            // Ring: out fast, thinner as it goes.
            a = u * 6.2831853;
            float far = 1. - pow(1. - t, 2.6);
            wide = R * .1 * pow(1. - t, 1.2) + .006;
            r = R * (.12 + .88 * far) - wide * (1. - v);
          }
          vAt = vec2(u, v); vCol = aCol; vAge = t;
          vec3 w = aAt.xyz + aX.xyz * cos(a) * r + aY.xyz * sin(a) * r;
          vWorld = w;
          gl_Position = t >= 1. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt; varying vec4 vCol; varying float vAge;
        ${fogPars}
        void main(){
          // Two flat values: the edge, and the air it left behind.
          float edge = step(vCol.w < .5 ? .45 + vAge * .3 : .3, vAt.y);
          vec3 c = vCol.rgb * mix(.8, 1.2, edge);
          float a = mix(.3, 1., edge);
          if(vCol.w > .5) a *= step(airHash(vec2(floor(vAt.x * 90.), 2.)), 1.7 - vAge * 1.5); // a ring breaks up into dashes
          if(a < .02) discard;
          gl_FragColor = vec4(mix(airy(c), c, .75), a);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.name = 'sweeps';
    scene.add(this.mesh);
  }
  private put(at: T.Vector3, dir: T.Vector3, up: T.Vector3, radius: number, color: number, half: number, life: number, kind: number) {
    const i = (this.next = (this.next + 1) % MAX),
      s = this.side.crossVectors(up, dir).normalize(),
      f = this.fwd.crossVectors(s, up).normalize();
    this.at.set([at.x, at.y, at.z, radius], i * 4);
    this.x.set([f.x, f.y, f.z, half], i * 4);
    this.y.set([s.x, s.y, s.z, 0], i * 4);
    this.c.setHex(color);
    this.col.set([this.c.r, this.c.g, this.c.b, kind], i * 4);
    this.age[i] = 0;
    this.life[i] = life;
    for (const n of ['aAt', 'aX', 'aCol']) this.geo.getAttribute(n).needsUpdate = true;
  }
  /** A cut in the plane whose normal is `up`, centred on `dir`, a third of a turn to either side. */
  slash(at: T.Vector3, dir: T.Vector3, up: T.Vector3, radius: number, color: number) {
    this.put(at, dir, up, radius, color, 2, 0.22, 0);
  }
  ring(at: T.Vector3, up: T.Vector3, radius: number, color: number, life = 0.38) {
    this.put(at, Math.abs(up.y) > 0.9 ? right : tall, up, radius, color, Math.PI, life, 1);
  }
  update(dt: number) {
    let any = false;
    for (let i = 0; i < MAX; i++) {
      if (this.age[i] > this.life[i]) continue;
      this.age[i] += dt;
      this.y[i * 4 + 3] = Math.min(1, this.age[i] / this.life[i]);
      any = true;
    }
    this.mesh.visible = any;
    if (any) this.geo.getAttribute('aY').needsUpdate = true;
  }
  clear() {
    this.age.fill(9);
    for (let i = 0; i < MAX; i++) this.y[i * 4 + 3] = 1;
    this.geo.getAttribute('aY').needsUpdate = true;
  }
  dispose() {
    this.geo.dispose();
    (this.mesh.material as T.Material).dispose();
    this.mesh.removeFromParent();
  }
}
const right = new T.Vector3(1, 0, 0),
  tall = new T.Vector3(0, 1, 0);
