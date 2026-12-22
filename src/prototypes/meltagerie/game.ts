import { Vector2, Vector3 } from 'three';
import { growShape } from './shape.ts';

export const AIM_LIMIT = 3.4;
export const FLIGHT = 0.85;
export const GRAVITY = 30;
export const floorHeight = (r: number) => 0.98 * (r / 4) ** 3.8;
const DT = 1 / 120;
const Y = new Vector3(0, 1, 0);
const TAU = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => t * t * (3 - 2 * t);

export const materials = ['wax', 'cartilage', 'foam', 'mercury'] as const;
export type Matter = typeof materials[number];
export type MatterChoice = Matter | 'random';
// Each particle keeps its own response, even after welding. Mobility is
// inverse mass, so the same strain displaces foam farther than mercury.
const response = {
  wax:       { colours: [0, 1], density: 1,    weight: 6,   damping: 0.927, cooling: 0.989, tear: 0.65 },
  cartilage: { colours: [4, 1], density: 1.12, weight: 5,   damping: 0.96,  cooling: 0.984, tear: 0.82 },
  foam:      { colours: [3, 0], density: 0.63, weight: 3.2, damping: 0.90,  cooling: 0.993, tear: 0.61 },
  mercury:   { colours: [2, 4], density: 2.4,  weight: 17,  damping: 0.975, cooling: 0.973, tear: 0.56 },
};
const starterMatter: Matter[] = ['wax', 'wax', 'mercury', 'foam', 'cartilage'];

export interface Particle {
  pos: Vector3;
  vel: Vector3;
  radius: number;
  pigment: number;
  dye: Vector2;
  flow: Vector3;
  cast: number;
  heat: number;
  matter: Matter;
  tension: number;
  piece: number;
  cut?: Vector3;
}

export interface Bond {
  a: Particle;
  b: Particle;
  rest: number;
  kind: 'fiber' | 'weld' | 'growth';
  film?: { opposite: Bond; row: number; perforated: boolean };
}

export type GameEvent = {
  at: Vector3;
  speed: number;
} & ({ type: 'impact' | 'fusion' } | { type: 'tear'; a: Particle; b: Particle });

interface Node extends Particle {
  previous: Vector3;
  memory: Vector3;
  size: number;
  mobility: number;
  wet: number;
  expansion: number;
  stiffness: number;
  stretch: number;
  torn: number;
  adhered: boolean;
  parent?: Node;
  supported: boolean;
  reacted: boolean;
  welds: Set<Node>;
  fading: number;
}

interface Link extends Bond {
  a: Node;
  b: Node;
  strength: number;
  length: number;
}

interface Bud {
  node: Node;
  root: Node;
  offset: Vector3;
  link: Link;
  clock: number;
}

function node(pos: Vector3, radius: number, pigment: number, cast: number, matter = starterMatter[pigment]): Node {
  return {
    pos, radius, pigment, cast, matter, piece: 0, torn: 0, expansion: 0, stiffness: 1, stretch: 1,
    vel: new Vector3(), heat: 0, flow: new Vector3(),
    dye: new Vector2(Math.cos(pigment * TAU / 5), Math.sin(pigment * TAU / 5)),
    previous: pos.clone(), memory: pos.clone(), size: radius,
    mobility: 1 / (response[matter].density * (0.05 + radius * radius)),
    tension: 0, wet: 0, adhered: !cast && pos.y < radius + 0.04,
    supported: false, reacted: !cast, welds: new Set(), fading: 1,
  };
}

function body(p: Node): Node {
  while (p.parent) {
    if (p.parent.parent) p.parent = p.parent.parent;
    p = p.parent;
  }
  return p;
}

function link(a: Node, b: Node, strength: number, kind: Bond['kind'] = 'fiber'): Link {
  const length = a.pos.distanceTo(b.pos);
  return { a, b, length, rest: length, strength, kind };
}

// Short strands hold the film together. Longer invisible diagonals resist
// bending and twisting, but yield under sustained pressure.
function weave(nodes: Node[], fibers: Link[], braces: Link[], shape?: { from: number }[]) {
  for (let i = 0; i < nodes.length; ++i) {
    const a = nodes[i];
    for (let j = 0; j < i; ++j) {
      const b = nodes[j], d = a.pos.distanceTo(b.pos);
      if (shape?.[i].from === j || d < (a.size + b.size) * 1.09) fibers.push(link(a, b, 0.24));
      else if (d < (a.size + b.size) * 1.85 + 0.26) braces.push(link(a, b, 0.045));
    }
  }
}

// Material already in the dish. Each row is x, y, z, radius, pigment.
// An undercut arch, a folded sheet and a curling ridge share a base.
const substrate = [
  [-1.82, 0.48, -0.19, 0.44, 1], [-1.37, 0.54, 0.06, 0.59, 1],
  [-0.72, 0.51, 0.32, 0.55, 1], [-0.27, 0.49, -0.08, 0.58, 3],
  [-0.95, 0.59, -0.39, 0.45, 4], [-1.7, 1.07, -0.22, 0.4, 1],
  [-1.58, 1.61, -0.38, 0.32, 1], [-1.25, 2.04, -0.51, 0.24, 3],
  [-0.84, 2.27, -0.53, 0.25, 3], [-0.25, 2.29, -0.67, 0.35, 1],
  [-0.07, 1.74, -0.78, 0.36, 1], [0.08, 1.02, -0.66, 0.48, 4],
  [-1.97, 1.42, -0.47, 0.24, 4], [-2.22, 1.74, -0.53, 0.17, 4],
  [-2.27, 2.0, -0.41, 0.115, 3], [-0.38, 2.65, -0.74, 0.23, 3],
  [-0.28, 2.91, -0.71, 0.16, 3],
  [0.42, 0.56, -0.05, 0.62, 2], [0.84, 0.71, 0.18, 0.58, 2],
  [1.35, 0.59, 0.48, 0.54, 2], [1.77, 0.42, 0.88, 0.39, 4],
  [1.31, 0.91, 0.06, 0.43, 2], [1.66, 1.25, -0.18, 0.29, 2],
  [2.02, 1.58, -0.23, 0.24, 3], [2.21, 1.92, -0.1, 0.2, 3],
  [1.11, 1.29, 0.23, 0.23, 3], [1.19, 1.64, 0.26, 0.22, 2],
  [1.4, 1.95, 0.28, 0.16, 2], [0.83, 0.83, -0.64, 0.48, 2],
  [0.79, 0.51, -1.13, 0.46, 4], [1.06, 0.36, -1.58, 0.31, 4],
  [0.14, 0.32, 0.63, 0.41, 3], [-0.27, 0.33, 0.93, 0.34, 3],
  [-0.81, 0.31, 1.05, 0.29, 1], [-1.17, 0.22, 1.29, 0.21, 1],
  [-1.23, 0.25, 1.6, 0.14, 3], [0.45, 0.72, 0.57, 0.38, 3],
  [0.31, 1.14, 0.51, 0.24, 3], [0.33, 1.47, 0.35, 0.18, 4],
  [-0.11, 3.1, -0.68, 0.107, 3], [0.06, 3.21, -0.65, 0.082, 1],
  [-0.72, 2.82, -0.71, 0.15, 1], [-0.91, 2.97, -0.6, 0.104, 1],
  [-0.98, 3.12, -0.52, 0.077, 1], [-2.24, 2.18, -0.33, 0.082, 3],
  [-1.68, 1.91, -0.35, 0.18, 1], [-1.65, 2.17, -0.24, 0.123, 1],
  [-1.57, 2.36, -0.16, 0.084, 3], [2.45, 2.11, -0.1, 0.15, 2],
  [2.69, 2.17, -0.21, 0.107, 2], [2.83, 2.26, -0.31, 0.082, 3],
  [2.16, 2.19, 0.04, 0.14, 3], [1.97, 2.3, 0.16, 0.12, 2],
  [1.73, 2.3, 0.25, 0.113, 2], [1.53, 2.18, 0.26, 0.127, 2],
  [1.44, 2.41, 0.26, 0.12, 2], [1.4, 2.62, 0.21, 0.092, 3],
  [0.25, 1.71, 0.28, 0.12, 4], [0.12, 1.88, 0.35, 0.095, 4],
  [-1.08, 0.37, 1.79, 0.119, 1], [-0.91, 0.41, 1.88, 0.084, 1],
];

export class Game {
  origin = new Vector3(-2.68, 2.7, 5.75);
  particles: Node[] = [];
  shot: Node[] = [];
  active: Node[] = [];
  shotBonds: Link[] = [];
  bonds: Link[] = [];
  events: GameEvent[] = [];
  throws = 0;
  tearProgress = 0;
  private pieces = 0;
  private choice: MatterChoice = 'wax';
  private braces: Link[] = [];
  private shotBraces: Link[] = [];
  private buds: Bud[] = [];
  private grip?: Node;
  private grabStart = new Vector3();
  private ripped = false;
  private goal = new Vector3();
  private remainder = 0;
  private cooldown = 0;
  private flying = false;
  private awake = false;
  private random: () => number;
  private sorted: Node[] = [];
  private delta = new Vector3();

  constructor(random = Math.random) {
    this.random = random;
    this.reset();
  }

  get ready() { return !this.flying && !this.grip && this.cooldown <= 0; }

  reset(empty = false) {
    this.tearProgress = this.pieces = 0;
    this.throws = this.cooldown = this.remainder = 0;
    this.grip = undefined;
    this.flying = this.awake = false;
    this.active = [];
    this.buds.length = this.bonds.length = this.braces.length = this.events.length = 0;
    this.particles = empty ? [] : substrate.map(([x, y, z, r, p]) => node(new Vector3(x, y, z), r, p, 0));
    this.sorted = [...this.particles];
    weave(this.particles, this.bonds, this.braces);
    this.prepare();
  }

  get selection() { return this.choice; }

  private nextMaterial() {
    return this.choice === 'random' ? materials[Math.floor(this.random() * materials.length)] : this.choice;
  }

  private prepare() {
    const shape = growShape(this.random);
    const matter = this.nextMaterial();
    const { colours } = response[matter];
    this.shot = shape.map(({ pos, radius, vein }) =>
      node(pos, radius, colours[vein ? 1 : 0], this.throws + 1, matter));
    this.shotBonds = [];
    this.shotBraces = [];
    weave(this.shot, this.shotBonds, this.shotBraces, shape);
  }

  selectMatter(choice: MatterChoice) {
    this.choice = choice;
    const matter = this.nextMaterial();
    const { density, colours } = response[matter];
    for (const p of this.shot) {
      const main = p.pigment === response[p.matter].colours[0];
      p.pigment = colours[main ? 0 : 1];
      p.matter = matter;
      p.mobility = 1 / (density * (0.05 + p.size * p.size));
      p.dye.set(Math.cos(p.pigment * TAU / 5), Math.sin(p.pigment * TAU / 5));
    }
  }

  trajectory(x: number, z: number, yaw: number, t: number) {
    const r = Math.hypot(x, z), scale = r > AIM_LIMIT ? AIM_LIMIT / r : 1;
    x *= scale;
    z *= scale;
    const start = this.origin.clone().applyAxisAngle(Y, yaw);
    start.x += x * 0.08;
    start.z += z * 0.08;
    const end = new Vector3(x, floorHeight(r * scale) + this.shot[0].size, z);
    const pos = start.lerp(end, t);
    pos.y += 0.5 * GRAVITY * FLIGHT * FLIGHT * t * (1 - t);
    return pos;
  }

  toss(x: number, z: number, yaw = 0) {
    if (!this.ready) return false;
    const start = this.trajectory(x, z, yaw, 0);
    const velocity = this.trajectory(x, z, yaw, 1).sub(start).divideScalar(FLIGHT);
    velocity.y += 0.5 * GRAVITY * FLIGHT;
    const spin = new Vector3(-3.5, (this.random() - 0.5) * 5, 1.7).applyAxisAngle(Y, yaw);
    this.active = this.shot;
    for (const p of this.active) {
      p.flow.copy(p.pos);
      p.pos.applyAxisAngle(Y, yaw);
      p.vel.crossVectors(spin, p.pos).add(velocity);
      p.pos.add(start);
      p.flow.sub(p.pos);
      p.memory.copy(p.pos);
    }
    this.particles.push(...this.active);
    this.sorted.push(...this.active);
    this.bonds.push(...this.shotBonds);
    this.braces.push(...this.shotBraces);
    this.throws++;
    this.flying = true;
    this.cooldown = 1.04;
    this.prepare();
    return true;
  }

  drag(p: Particle, worldPoint: Vector3) {
    if (!this.particles.includes(p as Node) || (this.flying && p.cast === this.throws)) return;
    if (this.grip !== p) {
      this.grabStart.copy(p.pos);
      this.tearProgress = 0;
      this.ripped = false;
    }
    this.grip = p as Node;
    this.grip.adhered = false;
    this.awake = true;
    this.goal.copy(worldPoint);
    const r = Math.hypot(this.goal.x, this.goal.z);
    if (r > 3.95) {
      this.goal.x *= 3.95 / r;
      this.goal.z *= 3.95 / r;
    }
    this.goal.y = Math.max(0, Math.min(4.65, this.goal.y));
  }

  release() { this.grip = undefined; this.tearProgress = 0; }

  // A quick stretch springs back. A sustained pull concentrates strain in
  // the neck of the held lobe, eventually parting it along all its fibres.
  private pull(grip: Node) {
    if (this.ripped) return;
    let anchor: Node | undefined, best = 0;
    for (const { a, b } of this.bonds) {
      if (a !== grip && b !== grip) continue;
      const other = a === grip ? b : a;
      const separation = other.pos.distanceTo(grip.pos);
      if (separation < Math.max(0.88, grip.radius + other.radius + 0.23)) continue;
      const score = (0.24 + other.radius) * separation;
      if (score > best) {
        anchor = other;
        best = score;
      }
    }
    if (!anchor || this.goal.distanceTo(this.grabStart) < 1.15) {
      this.tearProgress = Math.max(0, this.tearProgress - 3 * DT);
      return;
    }
    this.tearProgress += DT / response[grip.matter].tear;
    grip.tension = Math.max(grip.tension, ease(Math.min(1, this.tearProgress * 1.35)));
    if (this.tearProgress < 1) return;

    this.ripped = true;
    this.tearProgress = 0;
    grip.piece = ++this.pieces;
    grip.cut = anchor.pos.clone().sub(grip.pos).normalize();
    grip.torn = 1.12;
    grip.heat = 1;
    grip.adhered = false;
    grip.reacted = true;
    grip.memory.copy(grip.pos);
    for (const other of grip.welds) other.welds.delete(grip);
    grip.welds.clear();
    this.prune(p => p !== grip);
    const speed = anchor.pos.distanceTo(grip.pos) / response[grip.matter].tear;
    // The opposite lip contracts as the resistance gives way.
    anchor.vel.addScaledVector(this.delta.subVectors(anchor.pos, grip.pos).normalize(), Math.min(speed, 4));
    anchor.heat = Math.max(anchor.heat, 0.8);
    this.events.push({ type: 'tear', a: grip, b: anchor, at: grip.pos.clone().lerp(anchor.pos, 0.5), speed });
  }

  step(seconds: number) {
    if (!this.awake && !this.flying) return;
    this.remainder += seconds;
    while (this.remainder >= DT - 1e-10) {
      this.remainder -= DT;
      this.tick();
    }
  }

  private impact(p: Node) {
    if (!this.flying || p.cast !== this.throws) return;
    this.flying = false;
    this.awake = true;
    const speed = p.vel.length();
    this.events.push({ type: 'impact', at: p.pos.clone(), speed });
    for (const q of this.active) {
      // A wet contact eats most of the incoming momentum immediately. The
      // unspent part still shears and buckles the particle lattice.
      q.wet = 1;
      q.heat = 1;
      q.flow.clampLength(0, 0.33);
      q.memory.copy(q.pos);
      const liquid = q.matter === 'mercury';
      q.vel.multiplyScalar(liquid ? 0.68 : q.matter === 'foam' ? 0.28 : 0.45);
      // Redirect part of the downstroke into a radial smear. The far edge
      // of the sheet still folds over the first point of contact.
      const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z;
      const smear = liquid ? 1.45 : q.matter === 'wax' ? 1.18 : 0.48;
      const spread = smear * Math.min(5.4, speed * 0.38) / (0.42 + Math.hypot(dx, dz));
      q.vel.x += dx * spread;
      q.vel.z += dz * spread;
      q.previous.copy(q.pos).addScaledVector(q.vel, -DT);
    }
  }

  private fuse(a: Node, b: Node, speed: number) {
    const at = a.pos.clone().lerp(b.pos, 0.5);
    this.events.push({ type: 'fusion', at, speed });
    for (const p of this.particles) {
      if (p.cast === a.cast || p.cast === b.cast) p.reacted = true;
      const d = p.pos.distanceTo(at);
      if (d > 1.6) continue;
      const force = 1 - d / 1.6;
      p.heat = Math.max(p.heat, force);
      // The material around the wound draws in before unfurling.
      p.pos.lerp(at, 0.035 * force);
    }

    // A seam grows from the actual contact. Its spine curves with the
    // tangential direction of the strike and is progressively extruded.
    const root = a.pos.y > b.pos.y ? a : b;
    const cast = Math.max(a.cast, b.cast);
    const angle = Math.atan2(a.pos.z - b.pos.z, a.pos.x - b.pos.x) + 1.35;
    const length = 1.68 + this.random() * 0.66;
    const turn = (this.random() > 0.5 ? 1 : -1) * (1.35 + this.random() * 1.7);
    const arms = this.random() > 0.36 ? 3 : 2;
    // The shape of a pressed seam depends on what met there. A wide
    // contact unfurls two adjacent ribs with a thin film between them.
    const fan = a.size + b.size + Math.min(0.19, speed * 0.012) > 0.72;
    const ribs: Link[] = [];
    // Atop an already tall seam the new growth spills outwards and folds
    // back down. Repeated tosses at one point spread through the dish.
    const spill = clamp((root.pos.y - 1.85) / 1.6);
    for (let arm = 0; arm < arms; ++arm) {
      const offset = new Vector3();
      const count = fan && arm < 2 ? 6 : 5 - arm;
      let prev = root;
      for (let i = 0; i < count; ++i) {
        const t = i / (count - 1);
        const rib = fan && arm < 2;
        const theta = rib ? angle + turn * (0.77 * t + arm * (0.81 - 0.69 * t * t)) :
          angle + arm * TAU / arms + turn * t * (arm === 1 ? -0.65 : 0.8);
        const dy = (arm === 0 ? 2.1 : rib ? 1.52 : 1.05) * (1 - spill) -
          t * (arm === 2 ? 1.6 : 0.97) - spill * 0.25;
        const size = (0.084 + 0.26 * (1 - t) ** (rib ? 2.55 : 1.6)) * (1 - arm * 0.08);
        const reach = length * (1.26 - 0.52 * t) / (rib ? 5.6 : 5);
        offset.addScaledVector(new Vector3(Math.cos(theta), dy, Math.sin(theta)).normalize(), reach);
        const source = (i === 0 || arm === 1) ? a : b;
        const q = node(root.pos.clone(), size, source.pigment, cast, source.matter);
        q.dye.copy(source.dye);
        q.reacted = true;
        q.heat = 1;
        q.radius = 0.018;
        const strand = link(prev, q, 0.23, 'growth');
        if (rib && !arm) ribs.push(strand);
        if (rib && arm) {
          strand.film = { opposite: ribs[i], row: i, perforated: a.pigment !== b.pigment };
        }
        strand.length = reach;
        strand.rest = 0.018;
        this.bonds.push(strand);
        this.particles.push(q);
        this.sorted.push(q);
        this.buds.push({ node: q, root, offset: offset.clone(), link: strand, clock: -0.048 * i - 0.11 * arm });
        prev = q;
      }
    }
  }

  private grow() {
    for (let i = this.buds.length - 1; i >= 0; --i) {
      const bud = this.buds[i], q = bud.node;
      bud.clock += DT;
      const t = clamp(bud.clock / 0.83);
      const stretch = ease(t) + Math.sin(Math.PI * t) * 0.13;
      const size = q.size * (1 + 0.54 * ease(q.expansion));
      q.radius = (0.02 + (size - 0.02) * ease(clamp(t * 1.42))) * (1 - 0.54 * q.tension);
      bud.link.rest = Math.max(0.02, stretch * bud.link.length);
      // A hanging fold can swell under its own constraints, but driving
      // its tips up relative to a free root would lift the whole piece.
      if (q !== this.grip && bud.root.supported) {
        // The root can climb well above the contact long after impact.
        // Turn upward growth outwards as it rises, preserving rib length.
        const bend = ease(clamp((bud.root.pos.y - 2.6) / 1.5));
        const offset = this.delta.copy(bud.offset);
        if (bend && offset.y > 0) {
          offset.y *= 1 - bend;
          offset.setLength(bud.offset.length());
        }
        q.memory.copy(bud.root.pos).addScaledVector(offset, stretch);
        q.memory.y += Math.sin(Math.PI * t) * 0.26 * (1 - bend);
        q.pos.lerp(q.memory, 0.23 * clamp((1.66 - bud.clock) / 0.5));
      }
      q.heat = clamp(1 - 0.58 * bud.clock);
      if (bud.clock >= 1.66) this.buds.splice(i, 1);
    }
  }

  private touch(a: Node, b: Node, d2: number) {
    if (a.fading < 1 || b.fading < 1 || a.radius < 0.07 || b.radius < 0.07) return;
    const sum = a.radius + b.radius;
    if (d2 > sum * sum) {
      // Nearby metal beads pool together. Exclude airborne droplets and
      // fresh tears so the attraction cannot deflect a throw or a snap.
      if (a.matter === 'mercury' && b.matter === 'mercury' && !a.torn && !b.torn &&
          d2 < (sum + 0.25) ** 2 && (!this.flying || (a.cast !== this.throws && b.cast !== this.throws))) {
        const force = 0.0015 * (1 - (Math.sqrt(d2) - sum) / 0.25);
        this.delta.subVectors(b.pos, a.pos).multiplyScalar(force / (a.mobility + b.mobility));
        a.pos.addScaledVector(this.delta, a.mobility);
        b.pos.addScaledVector(this.delta, -b.mobility);
      }
      return;
    }
    const fresh = a.cast !== b.cast && (!a.reacted || !b.reacted);
    const loose = (a.piece && !a.welds.size) || (b.piece && !b.welds.size);
    const cling = loose || (a.welds.size < 3 && b.welds.size < 3 && d2 < sum * sum * 0.73);
    if (!a.torn && !b.torn && (fresh || cling) && !a.welds.has(b)) {
      const speed = a.vel.distanceTo(b.vel);
      this.impact(a);
      this.impact(b);
      const weld = link(a, b, 0.17, 'weld');
      weld.length = sum * 0.63;
      this.bonds.push(weld);
      a.welds.add(b);
      b.welds.add(a);
      if (fresh) this.fuse(a, b, speed);
    }
    const d = Math.sqrt(d2);
    if (d > 1e-7 && d < 0.67 * sum) {
      this.delta.subVectors(a.pos, b.pos).multiplyScalar((0.67 * sum - d) * 0.45 / (d * (a.mobility + b.mobility)));
      a.pos.addScaledVector(this.delta, a.mobility);
      b.pos.addScaledVector(this.delta, -b.mobility);
    }
  }

  private constrain(l: Link) {
    const { a, b, strength, rest } = l;
    const v = this.delta.subVectors(b.pos, a.pos);
    const d = v.length();
    if (d < 1e-6) return;
    const pull = a === this.grip || b === this.grip;
    const scale = l.kind === 'fiber' ? (a.stretch + b.stretch) * 0.5 : 1;
    const stiffness = (a.stiffness + b.stiffness) * 0.5;
    const strengthScale = pull ? 0.042 * (1 - 0.95 * this.tearProgress) : 1;
    const f = (d - rest * scale) / d * strength * stiffness * strengthScale / (a.mobility + b.mobility);
    a.pos.addScaledVector(v, f * a.mobility);
    b.pos.addScaledVector(v, -f * b.mobility);
  }

  private vessel(p: Node) {
    if (this.flying && p.cast === this.throws && (p.pos.y > 1.8 || p.vel.y > 0)) return;
    const r = Math.hypot(p.pos.x, p.pos.z);
    const extent = 3.98 - p.radius * 0.52;
    if (r > extent) {
      const scale = 1 + 0.18 * (extent / r - 1);
      p.pos.x *= scale;
      p.pos.z *= scale;
    }
    if (p.pos.y > 1.8 && !p.adhered) return;
    const edge = Math.min(r, extent);
    const height = floorHeight(edge);
    const slope = edge > 0 ? 3.8 * height / edge : 0;
    const y = height + p.radius * Math.sqrt(1 + slope * slope) * 0.91;
    if (p.pos.y >= y) {
      // Contact leaves a wet footprint on the metal. Keep that footprint
      // down while the upper surface grows, but let a hand peel it away.
      if (p.adhered) {
        if (this.grip && p.pos.y - y > 0.085) p.adhered = false;
        else p.pos.y += (y - p.pos.y) * (this.grip ? 0.048 : 0.71);
      }
      return;
    }
    this.impact(p);
    if (p !== this.grip && p.radius > 0.09) p.adhered = true;
    const slip = (y - p.pos.y) * slope * 0.45 / (edge || 1);
    p.pos.x *= 1 - slip;
    p.pos.z *= 1 - slip;
    p.pos.y = y;
    const friction = p.matter === 'mercury' ? 0.019 : 0.23;
    p.pos.x += (p.previous.x - p.pos.x) * friction;
    p.pos.z += (p.previous.z - p.pos.z) * friction;
  }

  // Only a continuous patch of skin can transmit support from the bowl or
  // hand. A cut can free several branches, even if the held tip was tiny.
  private findSupport() {
    for (const p of this.particles) {
      p.parent = undefined;
      p.supported = p.adhered || p === this.grip;
    }
    for (const { a, b } of this.bonds) {
      const first = body(a), second = body(b);
      if (first === second) continue;
      second.parent = first;
      first.supported ||= second.supported;
    }
    for (const p of this.particles) p.supported = body(p).supported;
  }

  private tick() {
    this.cooldown = Math.max(0, this.cooldown - DT);
    this.findSupport();
    let shed = false;
    for (const p of this.particles) {
      p.previous.copy(p.pos);
      if (this.flying && p.cast === this.throws) {
        p.pos.addScaledVector(p.vel, DT);
        p.pos.y -= 0.5 * GRAVITY * DT * DT;
        continue;
      }
      const material = response[p.matter];
      p.heat *= material.cooling;
      p.wet = Math.max(0, p.wet - DT * 1.38);
      p.torn = Math.max(0, p.torn - DT);
      // Heat loosens wax even after it has set. Foam stretches its bonds
      // as the cells inflate. Mercury contracts under surface tension.
      if (p.matter === 'wax') {
        p.stiffness = 1.06 - 0.71 * p.heat;
      } else if (p.matter === 'cartilage') {
        p.stiffness = 1.36;
      } else if (p.matter === 'foam' && p.cast) {
        p.expansion = Math.min(1, p.expansion + 0.64 * DT);
        p.stretch = 1 + 0.28 * ease(p.expansion);
        p.stiffness = 0.73;
      } else if (p.matter === 'mercury' && p.cast) {
        p.stretch = 0.62 + p.wet * 0.38;
        p.stiffness = 0.58;
      }
      p.pos.addScaledVector(p.vel, DT);
      const starter = !p.cast && !p.piece;
      const loose = !p.supported || (p.piece && !p.welds.size);
      const weight = loose ? 11 : (starter ? 0.16 : material.weight + 22 * Math.max(0, p.pos.y - 2.3)) + 14 * p.wet;
      p.pos.y -= weight * DT * DT;
      const pin = starter && p.pos.y < p.size + 0.15 && p !== this.grip;
      const recoil = p.matter === 'cartilage' ? 0.016 : 0.006;
      if (!loose) p.pos.lerp(p.memory, (pin ? 0.13 : recoil) * (1 - p.wet));
      // Old deposits are gradually absorbed back into the substrate.
      if (p.cast && this.throws - p.cast >= 7) {
        p.fading = Math.max(0, p.fading - DT * 1.4);
        if (p.fading === 0) shed = true;
      }
      const pulse = p.heat * (1 + 0.36 * Math.sin(9 * p.heat));
      p.tension *= p.torn ? 0.989 : 0.947;
      const swell = p.expansion ? 1 + 0.54 * ease(p.expansion) : 1 + 0.21 * pulse;
      p.radius = p.size * p.fading * swell * (1 - 0.54 * p.tension);
    }
    if (shed) this.absorb();
    this.grow();

    // Sweep along X once per fixed step. Previously adjacent nodes remain
    // close in the sorted list even on a heavily worked sculpture.
    this.sorted.sort((a, b) => a.pos.x - b.pos.x);
    const n = this.sorted.length;
    for (let i = 0; i < n; ++i) {
      const a = this.sorted[i];
      for (let j = i + 1; j < n; ++j) {
        const b = this.sorted[j];
        if (b.pos.x - a.pos.x > a.radius + 0.95) break;
        if (a.cast !== b.cast || a.piece !== b.piece || body(a) !== body(b)) {
          this.touch(a, b, a.pos.distanceToSquared(b.pos));
        }
      }
    }

    for (let pass = 0; pass < 3; ++pass) {
      if (this.grip) {
        const v = this.delta.subVectors(this.goal, this.grip.pos).clampLength(0, 0.29);
        this.grip.pos.addScaledVector(v, 0.17);
      }
      for (const l of this.bonds) this.constrain(l);
      for (const l of this.braces) this.constrain(l);
      for (const p of this.particles) this.vessel(p);
    }
    for (const p of this.particles) {
      p.vel.subVectors(p.pos, p.previous).divideScalar(DT);
      // Backtrack the material coordinates instead of sliding the grain
      // through a stationary texture as a piece flies or stretches.
      p.flow.addScaledVector(p.vel, -DT);
      if (this.flying && p.cast === this.throws) {
        p.vel.y -= 0.5 * GRAVITY * DT;
        continue;
      }
      p.flow.clampLength(0, 0.44).multiplyScalar(0.984);
      const loose = !p.supported || (p.piece && !p.welds.size);
      p.vel.multiplyScalar(loose ? 0.992 : response[p.matter].damping).clampLength(0, 12);
      const elastic = p.matter === 'cartilage';
      const drift = elastic ? 0.001 : p.cast || p.piece ? 0.022 : 0.002;
      const melt = p.matter === 'wax' ? 0.12 * p.heat : 0;
      p.memory.lerp(p.pos, loose ? 1 : drift + melt + 0.37 * p.wet + (this.grip === p && !elastic ? 0.14 : 0));
    }
    for (const l of this.bonds) {
      if (this.grip === l.a || this.grip === l.b) {
        // A pulled lobe draws down to a narrow tip. The warm neck behind
        // it slowly thickens again on release, retaining some deformation.
        const distance = l.a.pos.distanceTo(l.b.pos);
        const strain = clamp((distance - l.length) / (0.54 + l.length));
        this.grip.tension = Math.max(this.grip.tension, strain);
        const other = this.grip === l.a ? l.b : l.a;
        other.tension = Math.max(other.tension, strain * 0.28);
        other.heat = Math.max(other.heat, strain * 0.39);
        this.grip.heat = Math.max(this.grip.heat, strain * 0.8);
        const yieldLength = Math.min(l.length * 2.5, distance);
        l.rest += (yieldLength - l.rest) * (this.grip.matter === 'cartilage' ? 0.001 : 0.018);
      } else if (l.kind !== 'growth') {
        l.rest += (l.length - l.rest) * (l.kind === 'weld' ? 0.026 : 0.002);
      }
      // Diffuse pigment across the actual wet connections. Hot welds move
      // dye faster than old fibres. As the skin cools the stain sets.
      const heat = Math.max(l.a.heat, l.b.heat);
      if (heat > 0.04) {
        const rate = heat * (l.kind === 'weld' ? 0.015 : 0.0018);
        const du = (l.a.dye.x - l.b.dye.x) * rate, dv = (l.a.dye.y - l.b.dye.y) * rate;
        l.a.dye.x -= du; l.a.dye.y -= dv;
        l.b.dye.x += du; l.b.dye.y += dv;
      }
    }
    if (this.grip) this.pull(this.grip);
    // Plastic change to a brace persists even when the drag ends.
    for (const l of this.braces) {
      const d = l.a.pos.distanceTo(l.b.pos);
      if (l.a.matter === 'cartilage' || l.b.matter === 'cartilage') continue;
      const scale = (l.a.stretch + l.b.stretch) * 0.5;
      const melt = l.a.matter === 'wax' ? l.a.heat * 0.028 : 0;
      l.rest += (d / scale - l.rest) * ((this.grip ? 0.033 : 0.006) + melt);
    }
  }

  private prune(keep: (p: Node) => boolean) {
    const intact = (l: Link) => keep(l.a) && keep(l.b);
    this.bonds = this.bonds.filter(intact);
    this.findSupport();
    // Invisible bending constraints and growth targets must never bridge a cut.
    this.braces = this.braces.filter(l => intact(l) && body(l.a) === body(l.b));
    // A membrane spans two links. Either edge disappearing opens the film.
    const live = new Set<Bond>(this.bonds);
    for (const l of this.bonds) {
      if (l.film && (!live.has(l.film.opposite) || body(l.a) !== body(l.film.opposite.a as Node))) delete l.film;
    }
    this.buds = this.buds.filter(b => live.has(b.link) && keep(b.root) && body(b.node) === body(b.root));
  }

  private absorb() {
    this.particles = this.particles.filter(p => p.fading > 0);
    for (const p of this.particles) {
      for (const other of p.welds) if (!other.fading) p.welds.delete(other);
    }
    this.sorted = [...this.particles];
    this.prune(p => p.fading > 0);
    if (this.grip?.fading === 0) this.release();
  }
}
