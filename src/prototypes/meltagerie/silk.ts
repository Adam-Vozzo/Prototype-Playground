import { QuadraticBezierCurve3, Vector3 } from 'three';
import type { Bond, Particle } from './game';

type Strand = {
  a: Particle; b: Particle; seed: number; life: number; side: Vector3;
};

// Parameter range of one exposed stretch. A sagging thread can disappear
// into another fold halfway through and emerge on the far side.
export type Filament = {
  path: QuadraticBezierCurve3; side: Vector3; start: number; end: number;
  length: number; wet: number; fine: boolean; seed: number;
};

type Density = (p: Vector3) => number;
const axis = new Vector3(), origin = new Vector3();
const yAxis = new Vector3(0, 1, 0), xAxis = new Vector3(1, 0, 0);
const maxPairs = 48;

export class Silk {
  private strands: Strand[] = [];
  private seen = new Set<Particle>();
  private serial = 5;
  growing = false;

  private link(a: Particle, b: Particle) {
    const seed = (this.serial++ * 0.618034) % 1;
    this.strands.push({ a, b, seed, side: new Vector3(), life: a.cast ? 0 : 1 });
  }

  // When the underlying patch lets go, the recoil simulation takes over
  // all the connections across the cut. Keep lace within either piece.
  split(piece: number) {
    this.strands = this.strands.filter(s => (s.a.piece === piece) === (s.b.piece === piece));
  }

  private weave(nodes: readonly Particle[], bonds: readonly Bond[]) {
    const current = new Set(nodes);
    this.strands = this.strands.filter(s => current.has(s.a) && current.has(s.b));
    for (const p of this.seen) if (!current.has(p)) this.seen.delete(p);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      if (this.seen.has(a) || a.radius < 0.092) continue;
      this.seen.add(a);
      if (a.pos.y < 0.49 || a.radius > 0.33 || i % 3 === 1) continue;
      const growth = bonds.some(l => l.kind === 'growth' && l.b === a);
      if (a.cast && !growth) continue;
      let best = 1.45, anchor: Particle | undefined;
      for (const b of nodes) {
        if (b === a || a.piece !== b.piece || b.radius < 0.18 || b.pos.y > a.pos.y - 0.28) continue;
        const d = a.pos.distanceTo(b.pos) - a.radius - b.radius;
        if (d < 0.41 || d > best) continue;
        origin.lerpVectors(a.pos, b.pos, 0.5);
        if (nodes.some(q => q.pos.distanceToSquared(origin) < (q.radius + 0.08) ** 2)) continue;
        best = d;
        anchor = b;
      }
      if (anchor) this.link(a, anchor);
    }
    // A sticky weld acquires a second, finer thread under tension.
    for (const bond of bonds) {
      if (bond.kind !== 'weld' || bond.a.pos.distanceTo(bond.b.pos) < bond.rest * 1.3) continue;
      if (!this.strands.some(s => s.a === bond.a && s.b === bond.b)) this.link(bond.a, bond.b);
    }
    if (this.strands.length > maxPairs) this.strands.splice(0, this.strands.length - maxPairs);
  }

  update(dt: number, nodes: readonly Particle[], bonds: readonly Bond[]) {
    this.weave(nodes, bonds);
    this.growing = false;
    for (const s of this.strands) {
      s.life = Math.min(1, s.life + dt * 2);
      if (s.life < 1) this.growing = true;
      // Transport the frame with the moving anchors. Switching reference
      // axes as a thread goes vertical used to make the twins swap sides.
      axis.subVectors(s.b.pos, s.a.pos).normalize();
      s.side.addScaledVector(axis, -axis.dot(s.side));
      if (s.side.lengthSq() < 0.001) {
        s.side.crossVectors(axis, Math.abs(axis.y) > 0.94 ? xAxis : yAxis);
      }
      s.side.normalize();
    }
  }

  exposed(density: Density) {
    const out: Filament[] = [];
    for (const s of this.strands) {
      const span = s.a.pos.distanceTo(s.b.pos);
      if (s.life < 0.015 || span < (s.a.radius + s.b.radius) * 0.92) continue;
      this.trace(s, span, false, density, out);
      if (s.seed > 0.36) this.trace(s, span, true, density, out);
    }
    return out;
  }

  private trace({ a, b, seed, side, life }: Strand, span: number, fine: boolean, density: Density, out: Filament[]) {
    const wet = Math.min(1, Math.min(a.radius, b.radius) / 0.15) * life;
    const sag = (0.04 + 0.2 * seed) * Math.min(span, 1.4) * (fine ? 1.5 : 1);
    const shift = (fine ? 0.35 : -0.15) * Math.min(a.radius, b.radius);
    const control = new Vector3().lerpVectors(a.pos, b.pos, 0.5);
    control.y -= 2 * sag;
    control.addScaledVector(side, 2 * shift + 0.105 * Math.cos(Math.PI * seed));
    const path = new QuadraticBezierCurve3(a.pos, control, b.pos);
    // Find the actual skin, including overhangs from unrelated lobes.
    // Both anchors lie inside the material. Discard pinholes and slivers.
    const steps = Math.max(12, Math.ceil(span / 0.047));
    let start = -1;
    for (let i = 1; i <= steps && out.length < maxPairs * 2; i++) {
      const inside = density(path.getPoint(i / steps, origin)) >= 1;
      if (inside === (start < 0)) continue;
      let lo = (i - 1) / steps, hi = i / steps;
      for (let j = 0; j < 5; j++) {
        const mid = (lo + hi) * 0.5;
        if ((density(path.getPoint(mid, origin)) >= 1) === inside) hi = mid;
        else lo = mid;
      }
      const end = (lo + hi) * 0.5;
      if (!inside) { start = end; continue; }
      const length = path.getPoint(start).distanceTo(path.getPoint(end, origin));
      if (length > 0.09) {
        const fade = Math.min(1, (length - 0.09) / 0.12);
        out.push({ path, side, start, end, length, wet: wet * fade, fine, seed });
      }
      start = -1;
    }
  }

  reset() { this.strands.length = 0; this.seen.clear(); this.serial = 5; this.growing = false; }
}
