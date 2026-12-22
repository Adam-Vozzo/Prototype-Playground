import { Vector3, Vector4 } from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import type { Bond, Particle } from './game';
import type { Tissue } from './surface';

const capacity = 10;
const segments = 24;
const stride = segments + 1;
const tailDelay = 1.52;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => { const x = clamp(n); return x * x * (3 - 2 * x); };
const direction = new Vector3(), temp = new Vector3(), side = new Vector3();
const previousPoint = new Vector4(), currentPoint = new Vector4();
const eye = new Vector3(), probe = new Vector3(), axis = new Vector3();
const scan = new Vector3(), core = new Vector3();

// Find the first exit from this fold, never a second surface beyond a gap.
function distanceToSkin(tissue: Tissue, p: Vector3, v: Vector3) {
  let lo = 0;
  for (let hi = 0.047; hi < 1.3; hi += 0.047) {
    probe.copy(p).addScaledVector(v, hi);
    if (tissue.evaluate(probe.x, probe.y, probe.z).density >= 1) { lo = hi; continue; }
    for (let k = 0; k < 4; k++) {
      const mid = 0.5 * (lo + hi);
      probe.copy(p).addScaledVector(v, mid);
      if (tissue.evaluate(probe.x, probe.y, probe.z).density >= 1) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  return 1.3;
}

interface Swimmer {
  // The first stop lies ahead of the head. Keep the preceding turns so
  // the tail follows the same channel, including when the user bends it.
  path: Particle[];
  progress: number;
  age: number;
  phase: number;
  seed: number;
  axis: Vector3;
}

function open(a: Particle, b: Particle) {
  // A fresh shape can have narrow necks up to 1.44 diameters long.
  // Close the route when a pull draws the neck down to a thread.
  const reach = 1.48 * (a.radius + b.radius);
  return Math.min(a.radius, b.radius) > 0.075 && a.pos.distanceToSquared(b.pos) < reach * reach;
}

// Project the curve onto the same sightline used by the back-face depth
// pass. Stop at the first exit, even when another fold is directly behind it.
const interior = `
  varying vec4 vSkin;
  uniform vec4 shoal[${capacity}];
  uniform vec4 spine[${stride}];
  uniform int passing;
  float insideShadow(vec3 eye, float facing, float chord) {
    if (passing < 0 || chord <= 0.0) return 0.0;
    vec4 bounds = shoal[passing];
    if (bounds.w <= 0.0) return 0.0;
    vec3 ray = -eye;
    vec3 c = bounds.xyz - vSkin.xyz;
    vec3 gap = c - ray * clamp(dot(c,ray), 0.0, chord);
    if (dot(gap,gap) > bounds.w * bounds.w) return 0.0;
    // Scattered light can also reach the skin by a shorter path across
    // the fold. At grazing angles, account for this normal component.
    float pathScale = mix(0.4, 1.0, saturate(facing));
    vec4 a = spine[0];
    float shadow = 0.0;
    for (int j = 1; j <= ${segments}; ++j) {
      vec4 b = spine[j];
      vec3 delta = a.xyz - vSkin.xyz;
      vec3 edge = b.xyz - a.xyz;
      vec3 e = edge - ray * dot(edge, ray);
      float t = clamp(-dot(delta,e) / max(0.000001, dot(e,e)), 0.0, 1.0);
      vec3 at = delta + t * edge;
      float d = dot(at, ray);
      vec3 off = at - ray * d;
      float w = mix(a.w, b.w, t);
      // The skin relief can cross the centreline by a few hundredths.
      // Never fade the shadow as the amount of overlying tissue hits zero.
      float covered = smoothstep(-0.055, 0.0, d) * smoothstep(0.0, 0.024, chord - d);
      float depth = max(d, 0.0) * pathScale;
      float blur = 0.012 + 0.39 * depth;
      float radius2 = w*w + blur*blur;
      float spread = dot(off,off) / radius2;
      float haze = smoothstep(0.025, 0.20, depth);
      float profile = mix(1.0 - smoothstep(0.18, 1.75, spread), exp(-spread), haze);
      float contrast = (1.0 - smoothstep(0.045, 0.445, depth)) * w * inversesqrt(radius2);
      shadow = max(shadow, covered * profile * contrast);
      a = b;
    }
    return shadow;
  }
`;

export class Swimmers {
  private school: Swimmer[] = [];
  private centres = Array.from({ length: capacity }, () => new Vector4(0, 0, 0, 0));
  // Only the body approaching the skin needs a full curve on the GPU.
  private spine = Array.from({ length: stride }, () => new Vector4(0, 0, 0, 0));
  private reach = new Float32Array(stride);
  private visited = new WeakMap<Particle, number>();
  private clock = 0;
  private cast = -1;
  private serial = 0;
  private refill = 0;
  private passing = { value: -1 };
  private visitor?: Swimmer;
  private outward = new Vector3();
  private lateral = new Vector3();
  private wait = 0.36;
  private duration = 0;
  private elapsed = 0;
  private random: () => number;

  constructor(random = Math.random) {
    this.random = random;
  }

  bind(shader: WebGLProgramParametersWithUniforms) {
    shader.uniforms.shoal = { value: this.centres };
    shader.uniforms.spine = { value: this.spine };
    shader.uniforms.passing = this.passing;
    shader.vertexShader = 'varying vec4 vSkin;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      // Exclude the shape held in the hand and the fine exposed threads.
      vSkin = vec4(transformed, step(length(modelMatrix[3].xyz), 0.001) * smoothstep(0.3, 0.96, flow.w));
      #include <project_vertex>
    `);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', interior + '\nvoid main() {');
  }

  reset() {
    this.clock = this.serial = this.refill = this.school.length = 0;
    this.visited = new WeakMap();
    this.cast = -1;
    this.passing.value = -1;
    this.visitor = undefined;
    this.wait = 0.36;
    for (const c of this.centres) c.w = 0;
  }

  // Carry momentum through an intersection and favour routes that no
  // other swimmer has recently explored. Dead ends allow a U-turn.
  private next(s: Swimmer, bonds: readonly Bond[]) {
    const [at, previous] = s.path;
    direction.subVectors(at.pos, previous?.pos ?? at.pos).normalize();
    let next: Particle | undefined, best = -Infinity;
    for (const bond of bonds) {
      const p = bond.a === at ? bond.b : bond.b === at ? bond.a : undefined;
      if (!p || !open(at, p)) continue;
      const forward = direction.dot(temp.subVectors(p.pos, at.pos).normalize());
      const fresh = clamp((this.clock - (this.visited.get(p) ?? -10)) / 5);
      const score = 1.2 * fresh + 0.48 * forward + 0.52 * this.random()
        + (bond.kind === 'weld' ? 0.22 : 0) - (p === previous ? 4 : 0);
      if (score > best) { best = score; next = p; }
    }
    if (!next) return false;
    this.visited.set(next, this.clock);
    s.path.unshift(next);
    if (s.path.length > stride) s.path.pop();
    return true;
  }

  private seed(particles: readonly Particle[], bonds: readonly Bond[], cast?: number) {
    let host: Particle | undefined, best = 0;
    for (const p of particles) {
      if ((cast !== undefined && p.cast !== cast) || p.radius < 0.095) continue;
      let distance = 3;
      for (const s of this.school) distance = Math.min(distance, s.path[0].pos.distanceTo(p.pos));
      const score = (0.34 + distance) * (p.radius + 0.12);
      if (score <= best || !bonds.some(b => (b.a === p || b.b === p) && open(b.a, b.b))) continue;
      host = p;
      best = score;
    }
    if (!host) return;
    const seed = ++this.serial * 2.39;
    const s = { path: [host], progress: 0.56, seed, phase: seed, age: cast === 0 ? 1 : 0,
      axis: new Vector3(Math.cos(seed), 0.45, Math.sin(seed)).normalize() };
    // Walk the route backwards from the host. The tail can already be
    // winding round a bend when the first section reaches the surface.
    let length = 0;
    while (length < 2.2 && s.path.length < stride) {
      if (!this.next(s, bonds)) return;
      length += s.path[0].pos.distanceTo(s.path[1].pos);
    }
    s.path.reverse();
    if (this.school.length === capacity) this.school.splice(this.school[0] === this.visitor ? 1 : 0, 1);
    this.school.push(s);
  }

  private advance(s: Swimmer, dt: number, bonds: readonly Bond[]) {
    const path = s.path;
    // Revalidate the history too. A tear can sever a channel behind
    // the head while the tail is still travelling through it.
    for (let i = 1; i < path.length; ++i) {
      const a = path[i - 1], b = path[i];
      if (open(a, b) && bonds.some(l => l.a === a && l.b === b || l.b === a && l.a === b)) continue;
      if (i === 1 && s.progress < 0.5) path[0] = b;
      path.length = i;
      if (i === 1) s.age = s.progress = 0;
      break;
    }
    if (path.length === 1 && !this.next(s, bonds)) return false;
    s.age += dt;
    // A contraction travels faster than the body advances. It keeps
    // coiling through slow stretches, then slips forward as it relaxes.
    s.phase += dt * (2.54 + 0.41 * Math.sin(s.seed) + 0.28 * Math.cos(s.phase * 0.73));
    const speed = 0.325 + 0.108 * Math.cos(s.phase * 0.87) + 0.037 * Math.sin(s.seed);
    const distance = path[0].pos.distanceTo(path[1].pos);
    s.progress += dt * speed / Math.max(0.13, distance);
    if (s.progress >= 1) {
      const over = (s.progress - 1) * Math.max(0.13, distance);
      if (!this.next(s, bonds)) return false;
      s.progress = over / Math.max(0.13, path[0].pos.distanceTo(path[1].pos));
    }
    return true;
  }

  // Only one body approaches the skin at a time. Choose an exposed side
  // of its current path, then leave that direction in object space so
  // turning the dish can hide the movement again.
  private approach(dt: number, tissue: Tissue, camera: Vector3) {
    this.passing.value = -1;
    if (this.visitor) {
      this.elapsed += dt;
      if (this.elapsed >= this.duration || !this.school.includes(this.visitor)) {
        this.visitor = undefined;
        this.wait = 0.54 + 1.03 * this.random();
      }
    }
    if (!this.visitor) {
      this.wait -= dt;
      if (this.wait > 0 || !this.school.length) return;
      let best = -Infinity;
      for (const s of this.school) {
        const [a, b] = s.path;
        if (s.age < 0.9) continue;
        temp.lerpVectors(b.pos, a.pos, s.progress);
        eye.subVectors(camera, temp).normalize();
        direction.subVectors(a.pos, b.pos).normalize();
        side.crossVectors(direction, eye).normalize();
        for (const sign of [-1, 1]) {
          axis.copy(side).multiplyScalar(sign * (0.24 + this.random() * 0.46)).add(eye).normalize();
          const depth = distanceToSkin(tissue, temp, axis);
          if (depth < 0.08 || depth > 0.91) continue;
          const skin = tissue.evaluate(probe.x, probe.y, probe.z);
          const facing = skin.normal.dot(eye);
          if (facing < 0.08) continue;
          let score = this.random() * 0.73 + 0.52 * skin.cavity - 0.53 * Math.abs(facing - 0.7)
            - 0.54 * Math.abs(depth - 0.4) - 0.56 * skin.blend.w + 0.72 * Math.min(a.radius,b.radius);
          // A nearer fold can hide the whole pass. Prefer a clear view
          // at the outset, even though the body may later slip behind it.
          for (let d = 0.12; d < 3.6; d += 0.15) {
            scan.copy(probe).addScaledVector(eye, d);
            if (tissue.evaluate(scan.x, scan.y, scan.z).density >= 1) { score -= 1.5; break; }
          }
          if (score > best) {
            this.visitor = s;
            this.outward.copy(axis);
            this.lateral.copy(side).addScaledVector(axis, -axis.dot(side)).normalize();
            best = score;
          }
        }
      }
      if (!this.visitor) { this.wait = 0.2; return; }
      this.elapsed = 0;
      this.reach.fill(0);
      this.duration = 6.1 + this.random() * 1.8;
    }
    this.passing.value = this.school.indexOf(this.visitor);
  }

  private draw(s: Swimmer, i: number, dt: number, tissue?: Tissue) {
    const path = s.path;
    const length = 1.68 + 0.16 * Math.sin(s.seed);
    // Walk backwards by arc length. The tail follows the head through
    // a travelling bend, with less room to turn in narrow necks.
    let distance = -s.progress * path[0].pos.distanceTo(path[1].pos), k = 1;
    side.set(s.axis.z, 0, -s.axis.x).normalize();
    for (let j = 0; j <= segments; ++j, distance += length / segments) {
      while (distance > 0 && k + 1 < path.length) {
        distance -= path[k].pos.distanceTo(path[k + 1].pos);
        ++k;
      }
      const start = path[k], end = path[k - 1];
      const t = clamp(-distance / Math.max(0.001, start.pos.distanceTo(end.pos)));
      const u = j / segments, r = Math.min(0.4, start.radius + (end.radius - start.radius) * t);
      const wave = s.phase - 12.3 * u + 0.43 * Math.sin(s.phase * 0.58 - 4.5 * u);
      core.lerpVectors(start.pos, end.pos, t);
      temp.copy(core);
      temp.y += r * 0.24 * Math.sin(wave - 0.67);
      temp.addScaledVector(s.axis, r * (0.12 + u * 0.16) * Math.sin(wave));
      temp.addScaledVector(side, r * 0.23 * Math.cos(wave * 0.81));
      let visibleWidth = 1;
      if (i === this.passing.value && tissue) {
        // Each bend leaves the centre of its own channel, brushes the
        // skin and folds back into the middle. The tail follows later.
        const time = this.elapsed - tailDelay * u;
        const span = this.duration - tailDelay;
        const rise = ease(time / 1.2) * ease((span - time) / 1.42);
        const dive = Math.exp(-(((time - span * 0.48) / 0.62) ** 2));
        const lift = rise * (1 - 0.56 * dive);
        temp.addScaledVector(this.lateral, r * 0.42 * Math.sin(wave + 1.4));
        temp.lerp(core, 1 - lift);
        const wall = distanceToSkin(tissue, temp, this.outward);
        const depth = 0.076 + 0.022 * Math.sin(wave + 0.28);
        const target = Math.max(0, wall - depth);
        // Ease over ridges where the first exit changes from one fold
        // to another. Re-sample the local limit so the skin stays intact.
        this.reach[j] += (target - this.reach[j]) * (1 - Math.exp(-dt * 11));
        temp.addScaledVector(this.outward, Math.min(lift * this.reach[j], Math.max(0, wall - 0.045)));
        // Only the part outside the dense core casts a distinct shadow.
        // Even in a tiny lobe, changing visitors happens fully buried.
        visibleWidth = ease(temp.distanceTo(core) / (0.25 * r));
      }
      const taper = Math.sqrt(ease((u + 0.024) / 0.16)) * (1 - 0.86 * ease((u - 0.55) / 0.49));
      const width = Math.min(0.096, r * 0.43) * taper * (0.89 + 0.15 * Math.sin(wave * 1.31));
      this.spine[j].set(temp.x, temp.y, temp.z, width * visibleWidth * ease(s.age * 2.5));
    }
    // Round the corners of the polyline without cutting across gaps.
    previousPoint.copy(this.spine[0]);
    for (let j = 1; j < segments; ++j) {
      const p = this.spine[j];
      currentPoint.copy(p);
      p.multiplyScalar(0.5).addScaledVector(previousPoint, 0.25).addScaledVector(this.spine[j + 1], 0.25);
      previousPoint.copy(currentPoint);
    }
    const mid = this.spine[segments / 2];
    let radius2 = 0;
    for (const p of this.spine) {
      radius2 = Math.max(radius2, (p.x - mid.x) ** 2 + (p.y - mid.y) ** 2 + (p.z - mid.z) ** 2);
    }
    this.centres[i].set(mid.x, mid.y, mid.z, 0.35 + Math.sqrt(radius2));
  }

  update(dt: number, particles: readonly Particle[], bonds: readonly Bond[], reduced: boolean,
    tissue?: Tissue, camera?: Vector3) {
    if (reduced) dt = 0;
    this.clock += dt;
    for (let i = this.school.length - 1; i >= 0; --i) {
      const s = this.school[i];
      if (!particles.includes(s.path[0]) || !this.advance(s, dt, bonds)) this.school.splice(i, 1);
    }
    if (this.cast < 0) {
      this.cast = 0;
      for (let i = 0; i < 5; ++i) this.seed(particles, bonds, 0);
    }
    for (const p of particles) {
      if (p.cast <= this.cast) continue;
      this.cast = p.cast;
      this.seed(particles, bonds, p.cast);
    }
    // If a tear or absorption takes the last traversable path, allow
    // new life to fade in on a distant fold once the mass reconnects.
    this.refill -= dt;
    if (this.school.length < Math.min(capacity, Math.ceil(particles.length / 18)) && this.refill <= 0) {
      this.seed(particles, bonds);
      this.refill = 0.65;
    }
    if (tissue && camera && !reduced) this.approach(dt, tissue, camera);
    else this.passing.value = -1;
    for (let i = 0; i < capacity; i++) {
      const p = this.school[i]?.path[0];
      if (p) this.centres[i].set(p.pos.x, p.pos.y, p.pos.z, p.radius);
      else this.centres[i].w = 0;
    }
    const i = Math.max(0, this.passing.value);
    if (this.school[i]) {
      if (reduced) this.school[i].age = Math.max(this.school[i].age, 1);
      this.draw(this.school[i], i, dt, tissue);
    }
  }
}
