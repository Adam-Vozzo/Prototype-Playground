/** Everything small that flies: one instanced draw, simulated here in flat arrays so a fight makes no garbage. */
import * as T from 'three';
import { air, calm, fogPars } from '../air';
import { frame, glyph, sprites, type Rect, type SpriteRow } from './sprites';

const MAX = 1000,
  OWN = 12;
/** How a sort of particle behaves. Pairs are ranges. */
export interface Sort {
  row: SpriteRow;
  size: [number, number];
  life: [number, number];
  /** Times its first size by the end. */
  grow?: number;
  speed: number;
  /** Extra upward speed at the start. */
  lift?: number;
  gravity?: number;
  drag?: number;
  spin?: number;
  /** Drawn along its flight, this many times longer per m/s. */
  stretch?: number;
  sway?: number;
  bounce?: number;
  /** 0 takes the light of the place, 1 shines through fog, more than 1 blooms. */
  glow?: number;
  color: number;
  /** How much of the colour of the place's own haze it takes on, 0..1. */
  local?: number;
  /** Pick one frame and keep it instead of playing all eight. */
  still?: boolean;
  /** How far from `dir` it strays. */
  spread?: number;
}

const PICTURE = 1,
  STILL = 0,
  LETTER = 2;

export class Bits {
  mesh: T.Mesh;
  private n = 0;
  private pos = new Float32Array(MAX * 4);
  private col = new Float32Array(MAX * 4);
  private uv = new Float32Array(MAX * 4);
  /** angle, letter offset x, y, stretch (letters: minus their width) */
  private turn = new Float32Array(MAX * 4);
  private vel = new Float32Array(MAX * 3);
  /** age, life, size, grow, gravity, drag, spin, sway, floor, bounce, kind, phase */
  private own = new Float32Array(MAX * OWN);
  private row: SpriteRow[] = [];
  private geo = new T.InstancedBufferGeometry();
  private rects = new Map<SpriteRow, Rect[]>();
  private o = new T.Vector3();

  constructor(scene: T.Scene) {
    const g = this.geo;
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const add = (name: string, a: Float32Array, k: number) => g.setAttribute(name, new T.InstancedBufferAttribute(a, k).setUsage(T.DynamicDrawUsage));
    add('aPos', this.pos, 4);
    add('aCol', this.col, 4);
    add('aUv', this.uv, 4);
    add('aTurn', this.turn, 4);
    add('aVel', this.vel, 3);
    g.instanceCount = 0;
    const m = new T.ShaderMaterial({
      uniforms: { ...air, map: { value: sprites() } },
      side: T.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 aPos, aCol, aUv, aTurn; attribute vec3 aVel;
        varying vec2 vUv; varying vec4 vCol; varying vec3 vWorld;
        void main(){
          vUv = aUv.xy + uv * aUv.zw; vCol = aCol;
          vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vec2 p = position.xy;
          if(aTurn.w > 0.){
            // Along its flight, as the eye sees it.
            vec2 flight = vec2(dot(aVel, right), dot(aVel, up));
            float speed = length(flight);
            vec2 y = speed > .01 ? flight / speed : vec2(0., 1.);
            p = vec2(y.y, -y.x) * p.x + y * p.y * (1. + aTurn.w * speed);
          } else if(aTurn.w < 0.) {
            p = p * vec2(-aTurn.w, 1.) + aTurn.yz;
          } else {
            float s = sin(aTurn.x), c = cos(aTurn.x);
            p = mat2(c, s, -s, c) * p;
            // Spray at the lens, especially when swimming out of a low door.
            if (aTurn.y > .5) p *= smoothstep(.4, 1.4, -(viewMatrix * vec4(aPos.xyz, 1.)).z);
          }
          vWorld = aPos.xyz + (right * p.x + up * p.y) * aPos.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
          if(aTurn.w < 0.) gl_Position.z -= .012 * gl_Position.w; // words don't sink into what they came out of
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec4 vCol;
        uniform sampler2D map;
        ${fogPars}
        void main(){
          vec4 t = texture2D(map, vUv);
          if(t.a < .5) discard;
          vec3 c = vCol.rgb * t.rgb * max(1., vCol.a);
          gl_FragColor = vec4(mix(airy(c), c, min(1., vCol.a) * .8), 1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new T.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'bits';
    scene.add(this.mesh);
  }
  private rect(row: SpriteRow, f: number) {
    let r = this.rects.get(row);
    if (!r) this.rects.set(row, (r = Array.from({ length: 8 }, (_, i) => frame(row, i))));
    return r[f];
  }
  private slot() {
    if (this.n < MAX) return this.n++;
    // Full: the most nearly finished of a random handful gives up its place.
    let best = 0,
      old = -1;
    for (let k = 0; k < 6; k++) {
      const i = (Math.random() * MAX) | 0,
        t = this.own[i * OWN] / this.own[i * OWN + 1];
      if (t > old) {
        old = t;
        best = i;
      }
    }
    return best;
  }
  /** `color` is linear and already lit. `floor` is the height things land at. */
  throw(s: Sort, at: T.Vector3, dir: T.Vector3 | null, count: number, size: number, speed: number, color: T.Color, floor: number) {
    if (calm) count = Math.ceil(count * 0.6);
    const { own, pos, vel, col, turn, o } = this,
      pick = (r: [number, number]) => r[0] + Math.random() ** 1.5 * (r[1] - r[0]);
    for (let k = 0; k < count; k++) {
      const i = this.slot(),
        j = i * OWN,
        a = i * 3,
        b = i * 4;
      do o.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
      while (o.lengthSq() > 1);
      o.normalize();
      if (dir) o.multiplyScalar(s.spread ?? 0.6).add(dir);
      else o.y = Math.abs(o.y) * 0.6;
      const v = speed * (0.35 + Math.random() * 0.8),
        shade = 0.82 + Math.random() * 0.3;
      pos[b] = at.x + o.x * 0.05;
      pos[b + 1] = at.y + o.y * 0.05;
      pos[b + 2] = at.z + o.z * 0.05;
      vel[a] = o.x * v;
      vel[a + 1] = o.y * v + (s.lift ?? 0) * (0.6 + Math.random() * 0.6);
      vel[a + 2] = o.z * v;
      col[b] = color.r * shade;
      col[b + 1] = color.g * shade;
      col[b + 2] = color.b * shade;
      col[b + 3] = s.glow ?? 0;
      own[j] = 0;
      own[j + 1] = pick(s.life);
      own[j + 2] = pos[b + 3] = pick(s.size) * size;
      own[j + 3] = s.grow ?? 1;
      own[j + 4] = s.gravity ?? 0;
      own[j + 5] = s.drag ?? 0;
      own[j + 6] = (s.spin ?? 0) * (Math.random() * 2 - 1);
      own[j + 7] = s.sway ?? 0;
      own[j + 8] = floor;
      own[j + 9] = s.bounce ?? 0;
      own[j + 10] = s.still ? STILL : PICTURE;
      own[j + 11] = Math.random() * 6.28;
      turn[b] = s.spin ? Math.random() * 6.28 : 0;
      turn[b + 1] = s.row === 'drop' || s.row === 'wisp' ? 1 : 0;
      turn[b + 2] = 0;
      turn[b + 3] = s.stretch ?? 0;
      this.uv.set(this.rect(s.row, s.still ? (Math.random() * 8) | 0 : 0), b);
      this.row[i] = s.row;
    }
  }
  /** Letters travel together: they pop up, hang, and shrink away. `id`: to wipe them out again; then they stand where they were put. */
  write(text: string, at: T.Vector3, color: T.Color, size: number, id = 0) {
    const chars = [...text].slice(0, 24),
      drift = (Math.random() - 0.5) * 0.5,
      // Quick blows land on the same spot; their numbers shouldn't.
      aside = id ? 0 : (Math.random() - 0.5) * 2.2;
    chars.forEach((ch, k) => {
      const g = glyph(ch);
      if (!g) return;
      const i = this.slot();
      this.pos.set([at.x, at.y, at.z, size], i * 4);
      this.vel.set([drift, 1.9, 0], i * 3);
      this.col.set([color.r, color.g, color.b, 1.05], i * 4);
      this.uv.set(g, i * 4);
      // Six texels of a nine-texel line from one letter to the next.
      this.turn.set([0, ((k - (chars.length - 1) / 2) * 6) / 9 + aside, 0, -7 / 9], i * 4);
      this.own.set([0, 0.85, size, 1, 0, 4.2, 0, 0, 0, 0, LETTER, id], i * OWN);
    });
  }
  wipe(id: number) {
    for (let i = this.n - 1; i >= 0; i--) if (this.own[i * OWN + 10] === LETTER && this.own[i * OWN + 11] === id) this.move(--this.n, i);
  }
  update(dt: number) {
    const { own, pos, vel, turn } = this;
    for (let i = 0; i < this.n; i++) {
      const j = i * OWN,
        t = (own[j] += dt) / own[j + 1];
      if (t >= 1) {
        this.move(--this.n, i--);
        continue;
      }
      const drag = Math.exp(-own[j + 5] * dt),
        a = i * 3,
        b = i * 4,
        sway = own[j + 7];
      vel[a] *= drag;
      vel[a + 1] = vel[a + 1] * drag - own[j + 4] * dt;
      vel[a + 2] *= drag;
      pos[b] += (vel[a] + (sway && Math.sin(own[j] * 3.1 + own[j + 11]) * sway)) * dt;
      pos[b + 1] += vel[a + 1] * dt;
      pos[b + 2] += (vel[a + 2] + (sway && Math.cos(own[j] * 2.6 + own[j + 11]) * sway)) * dt;
      if (own[j + 4] > 0 && vel[a + 1] < 0 && pos[b + 1] < own[j + 8]) {
        pos[b + 1] = own[j + 8];
        vel[a + 1] *= -own[j + 9];
        vel[a] *= 0.55;
        vel[a + 2] *= 0.55;
        // Wet and soft things are done when they land.
        if (!own[j + 9]) own[j] = Math.max(own[j], own[j + 1] * 0.75);
      }
      turn[b] += own[j + 6] * dt;
      const kind = own[j + 10],
        age = own[j];
      if (kind === LETTER) {
        const pop = age < 0.07 ? 0.5 + (age / 0.07) * 0.85 : 1 + 0.35 * Math.max(0, 1 - (age - 0.07) / 0.09);
        pos[b + 3] = own[j + 2] * pop * (t > 0.86 ? (1 - t) / 0.14 : 1);
      } else {
        const grown = 1 + (own[j + 3] - 1) * (1 - (1 - t) ** 2);
        pos[b + 3] = own[j + 2] * grown * (kind === STILL && t > 0.75 ? (1 - t) * 4 : 1);
        if (kind === PICTURE) this.uv.set(this.rect(this.row[i], Math.min(7, (t * 8) | 0)), b);
      }
    }
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    for (const name of ['aPos', 'aCol', 'aUv', 'aTurn', 'aVel']) {
      const at = this.geo.getAttribute(name) as T.InstancedBufferAttribute;
      at.clearUpdateRanges();
      at.addUpdateRange(0, this.n * at.itemSize);
      at.needsUpdate = true;
    }
  }
  /** The last one takes the place of the one that died, so the living stay packed together. */
  private move(from: number, to: number) {
    if (from === to) return;
    const go = (a: Float32Array, k: number) => a.copyWithin(to * k, from * k, from * k + k);
    go(this.pos, 4);
    go(this.col, 4);
    go(this.uv, 4);
    go(this.turn, 4);
    go(this.vel, 3);
    go(this.own, OWN);
    this.row[to] = this.row[from];
  }
  clear() {
    this.n = 0;
  }
  dispose() {
    this.geo.dispose();
    (this.mesh.material as T.Material).dispose();
    this.mesh.removeFromParent();
  }
}
