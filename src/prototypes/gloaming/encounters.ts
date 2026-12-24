import * as T from 'three';
import { Walker, check, clear } from './walk';
import { eyes } from './acting';
import { lamps } from './paint';
import { exchange, reflection } from './lines';
import { phrase, articulation, type Line } from './voice';
import type { SiteKind, Visit } from './responses';

type Site = { kind: SiteKind; point: T.Vector2; height: number; width: number };
const V = T.Vector2;
const site = (kind: SiteKind, x: number, z: number, height: number, width: number): Site => ({
  kind,
  point: new V(x, z),
  height,
  width,
});
export const places = [
  site('fountain', -3, -1.7, 4.9, 2.07),
  site('garden', 12, -2.25, 7.1, 2.87),
  site('post', -4.25, -8.5, 9, 3.85),
  ...lamps.map(([x, z]) => site('lamp', x, z, 4.63, 0.46)),
];

export function closest(kind: SiteKind, p: T.Vector2) {
  return places
    .filter((a) => a.kind === kind)
    .sort((a, b) => a.point.distanceToSquared(p) - b.point.distanceToSquared(p))[0];
}

export function hitSite(ray: T.Ray, maxDistance: number) {
  let best: Site | undefined;
  for (const candidate of places) {
    const {
      point: { x, y: z },
      width,
      height,
      kind,
    } = candidate;
    const depth = kind === 'post' ? 1.17 : width;
    const contact = ray.intersectBox(
      new T.Box3(new T.Vector3(x - width, 0, z - depth), new T.Vector3(x + width, height, z + depth)),
      new T.Vector3(),
    );
    if (!contact) continue;
    const distance = ray.origin.distanceTo(contact);
    if (distance < maxDistance) {
      best = candidate;
      maxDistance = distance;
    }
  }
  return best;
}

// Find two clear marks around a midpoint. The connecting segment needs to be
// free as well, so a pair never talks through a lamp or across the fountain.
function pairMarks(a: Walker, b: Walker) {
  const center = a.position.clone().lerp(b.position, 0.5);
  const delta = b.position.clone().sub(a.position);
  const azimuth = delta.angle();
  const width = 1.2 + (a.radius + b.radius - 1.1) * 0.49;
  let best: T.Vector2[] | undefined,
    cost = Infinity;
  const candidates = [center];
  for (const radius of [1.25, 2.6, 4.5, 6])
    for (let i = 0; i < 8; i++) {
      const u = (i * Math.PI) / 4;
      candidates.push(new V(Math.cos(u), Math.sin(u)).multiplyScalar(radius).add(center));
    }
  for (const c of candidates) {
    if (best && c.distanceTo(center) * 2 > cost) break;
    for (const angle of [0, 0.55, -0.55, 1.12, -1.12, Math.PI / 2]) {
      const dir = new V(Math.cos(azimuth + angle), Math.sin(azimuth + angle)).multiplyScalar(width);
      const x = c.clone().sub(dir),
        y = c.clone().add(dir);
      if (!check(x, a.radius + 0.06) || !check(y, b.radius + 0.06) || !clear(x, y, 0.31)) continue;
      const d = x.distanceTo(a.position),
        e = y.distanceTo(b.position);
      const score =
        d +
        e +
        Math.abs(d - e) * 0.24 +
        Math.abs(angle) * 0.28 +
        (clear(x, a.position, a.radius) ? 0 : 2) +
        (clear(y, b.position, b.radius) ? 0 : 2);
      if (score < cost) {
        best = [x, y];
        cost = score;
      }
    }
  }
  return best;
}

function visitorMark(w: Walker, place: Site) {
  const { kind, point } = place;
  if (kind === 'post') return new V(-4.73, -5.58);
  const radius =
    kind === 'fountain' ? 2.55 + w.radius : kind === 'lamp' ? Math.max(2.05, 1.08 + w.radius) : 4.37 + w.radius;
  let best: T.Vector2 | undefined,
    score = Infinity;
  for (let j = 0; j < 32; j++) {
    const u = (j * Math.PI) / 16,
      dir = new V(Math.cos(u), Math.sin(u));
    // Approach the flower border from the promenade, away from the bench.
    if (kind === 'garden' && (dir.y < 0.47 || Math.abs(dir.x) < 0.38)) continue;
    const p = dir.multiplyScalar(radius).add(point);
    if (!check(p, w.radius + 0.04)) continue;
    const d = p.distanceTo(w.position) + (clear(w.position, p, w.radius) ? 0 : 4);
    if (d < score) {
      score = d;
      best = p;
    }
  }
  return best;
}
type Turn = { line: Line; at: number };
export type Encounter = {
  people: Walker[];
  marks: T.Vector2[];
  place?: Site;
  forced: boolean;
  retried?: boolean;
  progress?: T.Vector2[];
  nextCheck?: number;
  stage: 'approach' | 'perform';
  clock: number;
  timeout: number;
  settle: number;
  duration: number;
  lines: Turn[];
  key: string;
};
export type Speaking = { person: Walker; line: Line; elapsed: number; count: number };
const actorKey = (a: Walker, b: Walker) => [a.name, b.name].sort().join('/');
const normal = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export class Encounters {
  current?: Encounter;
  speech?: Speaking;
  visit?: Visit;
  private cooldown = 0.86;
  private elapsed = 0;
  private preferSite = false;
  private seen = new Map<string, number>();
  private recent = new Map<string, number>();
  constructor(readonly cast: Walker[]) {}
  get engaged() {
    return this.current?.stage === 'perform';
  }
  cancel() {
    const current = this.current;
    if (current) {
      for (const person of current.people) {
        person.cue = person.facing = undefined;
        person.path = [];
        person.manual = false;
        person.wait = 0.37;
      }
      this.recent.set(current.key, this.elapsed);
    }
    this.current = this.speech = this.visit = undefined;
    this.cooldown = 2.8;
  }
  private book(people: Walker[], marks: T.Vector2[], key: string, forced: boolean, place?: Site) {
    this.cancel();
    let timeout = 0;
    for (const [i, w] of people.entries()) {
      const mark = marks[i],
        destination = w.go(mark);
      if (!destination) {
        for (const p of people) {
          p.facing = undefined;
          p.manual = false;
          p.path = [];
          p.wait = 0.32;
        }
        return false;
      }
      w.facing = place?.point ?? marks[1 - i];
      let prev = w.position,
        pathLength = 0;
      for (const p of w.path) {
        pathLength += prev.distanceTo(p);
        prev = p;
      }
      timeout = Math.max(timeout, (pathLength / w.stride) * w.walk.getClip().duration * 1.96 + 9);
    }
    this.current = {
      people,
      marks,
      key,
      place,
      forced,
      timeout,
      stage: 'approach',
      settle: 0,
      clock: 0,
      duration: 0,
      lines: [],
    };
    return true;
  }
  talk(a: Walker, b: Walker, forced = true) {
    if (a === b) return false;
    const marks = pairMarks(a, b);
    return !!marks && this.book([a, b], marks, actorKey(a, b), forced);
  }
  visitPlace(w: Walker, place: Site, forced = true) {
    const mark = visitorMark(w, place);
    return !!mark && this.book([w], [mark], w.name + '/' + place.kind, forced, place);
  }
  // One exchange can be heard at a time. Prefer near, visible pairs and
  // alternate these with visits. Leave people on explicit detours alone.
  private choose(focus: T.Vector3, active: Walker | undefined, visible: (w: Walker) => boolean) {
    const centre = new V(focus.x, focus.z);
    const nearby = this.cast.filter((w) => !w.manual && visible(w));
    const choices: { score: number; begin: () => boolean }[] = [];
    const recent = (key: string) => this.elapsed - (this.recent.get(key) ?? -100) < 62;
    for (const a of nearby) {
      if (active && a !== active) continue;
      const cost = a.position.distanceTo(centre) * 0.3;
      for (const b of nearby) {
        const dist = b.position.distanceTo(a.position);
        if (a === b || dist > 5.9 || recent(actorKey(a, b)) || !clear(a.position, b.position, 0.34)) continue;
        choices.push({
          score: cost + dist * 0.5 + (this.preferSite ? 4 : 0),
          begin: () => this.talk(a, b, false),
        });
      }
      for (const place of places) {
        if (recent(a.name + '/' + place.kind)) continue;
        const mark = visitorMark(a, place);
        if (!mark || mark.distanceTo(a.position) > 2.85 || !clear(a.position, mark, a.radius)) continue;
        choices.push({
          score: cost + mark.distanceTo(a.position) + (this.preferSite ? 0 : 4.3),
          begin: () => this.visitPlace(a, place, false),
        });
      }
    }
    for (const c of choices.sort((a, b) => a.score - b.score)) {
      if (c.begin()) {
        this.preferSite = !this.current?.place;
        break;
      }
    }
    this.cooldown = 0.71;
  }
  private open(e: Encounter) {
    const [a, b] = e.people;
    const count = this.seen.get(e.key) ?? 0;
    this.seen.set(e.key, count + 1);
    let start = e.place ? 1.52 : 0.38;
    const lines = e.place
      ? [{ speaker: a.name, text: reflection(a.name, e.place.kind) }]
      : exchange(a.name, b.name, count);
    for (const { speaker, text } of lines) {
      const line = phrase(speaker, text);
      e.lines.push({ line, at: start });
      start += line.duration;
    }
    e.duration = e.place ? 6 : start + 0.56;
    e.stage = 'perform';
    e.clock = 0;
  }
  advance() {
    const e = this.current;
    if (e?.stage !== 'perform') return;
    const next = e.lines.find((l) => l.at > e.clock + 0.02);
    if (next) e.clock = next.at;
    else this.cancel();
  }
  // Recognize a jam by actual displacement, including a pair shuffling
  // back and forth. Where two cannot pass, divert through traffic first.
  private clearApproach(e: Encounter) {
    if (e.clock < (e.nextCheck ?? 0)) return;
    for (const [i, w] of e.people.entries()) {
      const old = e.progress?.[i];
      if (!old || !w.path.length || old.distanceTo(w.position) > 0.24) continue;
      const direction = w.path[0].clone().sub(w.position).normalize();
      for (const other of this.cast) {
        if (
          e.people.includes(other) ||
          other.manual ||
          other.position.distanceTo(w.position) > other.radius + w.radius + 0.64
        )
          continue;
        const p = other.position;
        if (p.y < -3.4 && Math.abs(p.x + 3) < 4.6) {
          // Clear the entire narrow stretch behind the basin in one go.
          other.go(new V(p.x < w.position.x ? -8.12 : 1.21, -5.25));
          other.manual = false;
          continue;
        }
        for (const angle of [1.4, -1.4, 0.72, -0.72, 0]) {
          const exit = direction.clone().rotateAround(new V(), angle).multiplyScalar(2.6).add(p);
          if (!check(exit, other.radius + 0.09) || !clear(p, exit, other.radius)) continue;
          other.go(exit);
          other.manual = false;
          break;
        }
      }
    }
    e.nextCheck = e.clock + 2.5;
    e.progress = e.people.map((w) => w.position.clone());
  }
  tick(dt: number, focus: T.Vector3, active: Walker | undefined, visible: (w: Walker) => boolean) {
    this.elapsed += dt;
    const e = this.current;
    if (!e) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) this.choose(focus, active, visible);
      return;
    }
    const [a, b] = e.people;
    e.clock += dt;
    if (e.stage === 'approach') {
      if (e.forced) this.clearApproach(e);
      if (!e.forced && e.clock > 1.4 && !e.people.some(visible)) {
        this.cancel();
        return;
      }
      if (
        e.clock > e.timeout &&
        (e.clock > e.timeout + 2 || e.people.some((w, i) => w.position.distanceTo(e.marks[i]) > 0.48))
      ) {
        // A procession can block the exact mark. If the two have a clear
        // sight line, let them turn where they are. Otherwise find a new
        // rendezvous from their current positions, without teleporting.
        if (!e.forced || e.retried) {
          this.cancel();
          return;
        }
        const d = b ? a.position.distanceTo(b.position) : 0;
        const close = b && d > a.radius + b.radius + 0.43 && d < 3.75 && clear(a.position, b.position, 0.31);
        const marks = close ? [a.position.clone(), b.position.clone()] : b ? pairMarks(a, b) : e.marks;
        if (marks && this.book(e.people, marks, e.key, true, e.place)) {
          const retry = this.current!;
          retry.retried = true;
        } else this.cancel();
        return;
      }
      const settled = e.people.every((w, i) => {
        if (w.path.length) return false;
        if (w.position.distanceTo(e.marks[i]) > 0.48) {
          const facing = w.facing;
          w.go(e.marks[i]);
          w.facing = facing;
          return false;
        }
        const delta = w.facing!.clone().sub(w.position);
        return Math.abs(normal(Math.atan2(delta.x, delta.y) - w.node.rotation.y)) < 0.13;
      });
      e.settle = settled ? e.settle + dt : 0;
      if (e.settle >= 0.23) this.open(e);
      return;
    }
    if (e.clock >= e.duration) {
      this.cancel();
      return;
    }
    let index = 0;
    while (index + 1 < e.lines.length && e.clock >= e.lines[index + 1].at) index++;
    const { at, line } = e.lines[index];
    const t = e.clock - at;
    const { count, emphasis } = articulation(line, t);
    const speaking = a.name === line.speaker ? a : b;
    this.speech = t >= 0 && t < line.duration ? { person: speaking, line, elapsed: t, count } : undefined;
    for (const w of e.people) {
      w.cue = {
        kind: e.place?.kind ?? (w === speaking ? 'talk' : 'listen'),
        duration: e.duration,
        elapsed: e.clock,
        line: index,
        emphasis: w === speaking ? emphasis : 0,
        partnerHeight: b ? eyes[(w === a ? b : a).name] : undefined,
      };
    }
    if (e.place)
      this.visit = {
        kind: e.place.kind,
        x: e.place.point.x,
        z: e.place.point.y,
        actor: a,
        elapsed: e.clock,
        duration: e.duration,
      };
  }
}
