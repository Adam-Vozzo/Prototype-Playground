import * as T from 'three';
import type { Entity, Game } from '../game/types';
import type { Tuned } from '../game/tuning';
import { focusOf } from '../game/registry';
import { air } from '../look/air';
import { clamp, damp, flat, headingOf, SIZE, STAND, toward, turnTo, UP } from './me';

export interface Rigging {
  yaw: number;
  /** Radians, + looks down on the hero. */
  pitch: number;
  /** Which way "up" on the stick is. The picture's own way, except while it comes round on a wall by itself: that must not steer them. */
  stick(x: number, y: number): number;
  update(dt: number, game: Game, shake: number): void;
  /** One shove along `dir`, for a blow of `power` 0..1. It springs straight back. */
  kick(dir: T.Vector3, power: number): void;
  reset(game: Game): void;
  /** Everything it knows of the world has been moved by `m`, which only turns about Y (by `turn`): a lift has been set down elsewhere. */
  shift(m: T.Matrix4, turn: number): void;
}

const DOWN = new T.Vector3(0, -1, 0);
const BALL = 0.2; // the camera is a ball this big, so the near plane never reaches a wall
const REST = 0.24; // pitch it settles to by itself
const APART = 0.22; // radians between the hero and a foe on screen, so a hat never hides a jaw
const RIM = 0.075; // radians between a raised blade and the edge of the picture, and between the boots and the other edge
const DUCK = 0.62; // metres over the floor it looks from, to see under a beam one metre up
const BOWS = [0, 0.08, 0.16]; // ways down to look from there: the floor may rise behind it
/** Degrees across that are enough. Past that a very wide screen only stretches whatever stands at its edges, so it sees less above and below. */
const ACROSS = 98;
/** The camera stands as far off as the hero is big. */
const near_ = {} as Tuned['camera'];
const sized = (c: Tuned['camera'], k: number) => Object.assign(near_, c, { back: c.back * k, up: c.up * k, side: c.side * k, aimBack: c.aimBack * k, aimSide: c.aimSide * k });
/** Whatever is this wide fills the picture from inside, or stands before the hero in it. */
const HULK = 1.1,
  /** Where it may stand for a talk, off the line between the two. */
  SEATS = [0.7, -0.7, 0.5, -0.5, 0.95, -0.95, 1.25, -1.25, 1.6, -1.6],
  /** How much further down it looks, to see over one. */
  OVER = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84];
const GAP = 4.5, // metres from wall to wall that can be gone up in leaps
  SPIN = 3.45, // radians a second it turns at most, to look along between them
  WIDER = 12; // degrees more it sees while they go up there
const ROUND = [0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, Math.PI]; // ways to try out of a tight corner

/** The origin of the picture, for aiming even while the physical eye is pressed against a wall. */
export function pictureEye(c: T.PerspectiveCamera, eye: T.Vector3) {
  c.getWorldPosition(eye);
  const m = c.projectionMatrix.elements;
  if (m[15]) eye.set(-m[12] / m[0], -m[13] / m[5], m[15]).applyMatrix4(c.matrixWorld);
  return eye;
}

const sample = new T.Vector3(), centre = new T.Vector3();
/** Stop at solids and stay out of water the hero isn't in. */
function clearEye(g: Game, from: T.Vector3, along: T.Vector3, far: number) {
  const free = g.solids.sweep(from, along, far, BALL);
  if (along.y >= 0) return free;
  const pool = g.solids.zone('water', sample.copy(from).addScaledVector(along, free));
  return pool && from.y > pool.box.max.y + 0.2 ? Math.min(free, (from.y - pool.box.max.y - 0.15) / -along.y) : free;
}

// The eye stops at the first surface. The framing needn't: slide the film
// back behind that plane as in a cutaway, with the near clip still just
// inside the clear ball. This keeps a post from punching the lens forward
// and a wall behind the climber from turning the hat into the whole view.
const shift = new T.Matrix4(), local = new T.Vector3(), axis = new T.Vector3(), inverse = new T.Quaternion();
/** Keep the whole body on screen, including while returning from a scene.
 *  The result is the safe change in boom length, negative when obstructed. */
export function frameHero(g: Game, fov: number, probe = 0, margin = 0.84) {
  const c = g.camera, p = g.player;
  // Work in the final camera basis, including lock, shake and the current
  // aspect ratio. Translate only the excess beyond the safe screen edges.
  inverse.copy(c.quaternion).invert();
  centre.copy(p.pos);
  centre.y += p.height * 0.57;
  local.subVectors(centre, c.position).applyQuaternion(inverse);
  const tan = Math.tan(fov * Math.PI / 360),
    depth = Math.max(-local.z, 1.55, (p.height * 0.6 + 0.2) / (tan * 0.86), 0.46 / (tan * c.aspect)),
    x = Math.max(0, depth * tan * c.aspect * 0.84 - 0.42),
    y = Math.max(0, Math.min(depth * tan * margin, depth * tan * 0.84 - p.height * 0.61 - 0.12));
  axis.set(local.x - clamp(local.x, -x, x), local.y - clamp(local.y, -y, y), local.z + depth);
  if (axis.lengthSq() > 1e-9) c.position.add(axis.applyQuaternion(c.quaternion));

  // Sweep once, from the hero rather than the shoulder pivot. A post can
  // stand in the gap between those lines. Probe out to the full arm so we
  // know when it is safe to ease back out again.
  axis.subVectors(c.position, centre);
  const len = axis.length(), far = len + probe;
  axis.divideScalar(len);
  const safe = clearEye(g, centre, axis, far);
  let setback = 0;
  if (safe < len - 0.001) {
    c.position.addScaledVector(axis, safe - len);
    local.copy(axis).multiplyScalar(safe - len).applyQuaternion(inverse);
    setback = -local.z;
  }
  if (setback > 0 || c.projectionMatrix.elements[15] !== 0 || Math.abs(c.fov - fov) > 0.01) {
    c.fov = fov;
    const near = c.near;
    c.near = Math.max(near, setback - BALL * 0.65);
    c.updateProjectionMatrix();
    c.near = near;
    if (setback > 0) {
      c.projectionMatrix.multiply(shift.makeTranslation(local.x, local.y, local.z));
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    }
  }
  return safe - len;
}

/**
 * Follows from behind. The mouse owns both angles even when it rests.
 * Small hops don't move it. Walls stop the eye at once, while the framing eases in. In a fight or a talk it stands to one
 * side and frames both, closer than when you're only walking.
 */
export function makeCamera(game: Game): Rigging {
  const at = new T.Vector3(),
    chest = new T.Vector3(),
    pivot = new T.Vector3(),
    dir = new T.Vector3(),
    right = new T.Vector3(),
    q = new T.Vector3(),
    look = new T.Vector3(),
    spot = new T.Vector3(),
    focus = new T.Vector3(), // whoever the picture is shared with
    gaze = new T.Vector3(),
    shove = new T.Vector3(),
    crest = new T.Vector3(), // the highest of a foe that has to be seen
    facade = new T.Vector3(), // the wall they are on, or were on last
    facing = new T.Vector3(); // the wall the camera stands against
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let boom = 5,
    side = 0.35,
    level = 0, // the height it holds while the hero hops
    fall = 0,
    sliding = 0,
    stood = 0, // the height they last stood at
    lower = false, // looking up no longer: coming down with them
    fov = 60,
    idle = 9, // seconds since the player last turned it
    out = 9, // seconds since a wall last pulled it in
    aim = 0,
    lock = 0,
    tower = 0, // the foe says how high it reaches
    leans = 0, // the pitch it would like, locked on
    stand = 0, // metres further off, to have all of that in
    grip = 0, // held in something's jaws
    talk = 0,
    show = 0, // Ravel is busy with something found: come round to the front and look
    homePitch: number | undefined,
    home: number | null = null, // which way it was facing before that
    front = 0,
    dread = 0, // something means the hero harm, and they haven't locked on to it
    wary: Entity | null = null,
    glance = 0,
    flank = 1, // which shoulder it looks over at a foe or a friend: 1 puts them on the right of the picture
    aside = 0.7, // how far off the line between the two it stands while they talk
    paired: Entity | null = null,
    lead = 0,
    snug = 1, // how much of the distance a doorway leaves
    cramped = 0,
    round: number | null = null, // where it is turning, out of a tight corner
    scale = 0, // they are going up a wall, or from one to the other
    whirl = 0, // how fast it is turning along between two walls
    along = false, // that is what it is turning for
    ahead = 0, // how far round it already stands, before it looks that way
    tight = false, // it started with its back to the wall they are leaping at
    spent = false, // it has turned for this climb, and doesn't again
    open = 0, // and sees wider until they are up
    slack = 1.5, // how far they may jump ahead of it: near as it stands in a tight place, not far, or they go out over the top edge
    offWall = 9, // seconds since they were last on one
    theirs = false, // the hand on the mouse wants it the way it is, for this climb
    mine = 0, // the yaw it left, to see whether somebody else has had hold of it
    hold = 0, // what to add to the yaw for the stick to go on meaning what it did
    hang = 0,
    lying = 0,
    flung = 0, // thrown on the bias, by how hard
    duck = 0, // down where they are, to see under what they went under
    bow = 0, // how far it looks down from there
    stooped = 9, // seconds since they were last bent double
    hulk: Entity | null = null, // something big, close by
    over = 0, // looking down over it
    overs = 9, // seconds since that was needed
    loom = 0, // right beside something big: a little further off, or it is all there is to see
    aloft = 0, // it hangs overhead: stand back until it comes down
    sunk = 0, // in the water
    time = 0;

  /** Slide the pivot from the hero's chest toward where it wants to be, stopping at walls. */
  function reachOut(to: T.Vector3) {
    q.copy(to).sub(pivot);
    const len = q.length();
    if (len < 1e-4) return;
    q.divideScalar(len);
    pivot.addScaledVector(q, game.solids.sweep(pivot, q, len, BALL * 0.9));
  }
  const behind = (yaw: number, pitch: number, to: T.Vector3) =>
    to.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  /** How far back it could stand, looking that way. */
  const room = (yaw: number, pitch: number, far: number) => game.solids.sweep(pivot, behind(yaw, pitch, q), far, BALL);

  /** The same from `up` metres over their feet instead, after getting up there. */
  function clearance(g: Game, up: number, pitch: number, far: number) {
    g.solids.nudge(pivot.copy(chest), BALL + 0.01);
    reachOut(look.set(at.x, at.y + up, at.z));
    return room(r.yaw, pitch, far);
  }

  /** The nearest creature in sight that is coming for the hero. */
  function watch(g: Game) {
    const p = g.player;
    let best = 10;
    const was = wary;
    wary = null;
    for (const e of g.things.all) {
      if (e.gone || e.target !== p || (e.menace ?? 0) < 0.3) continue;
      const d = e.pos.distanceTo(p.pos) + (e === was ? 0 : 2);
      if (d < best && g.solids.sight(chest, focusOf(e, spot))) {
        best = d;
        wary = e;
      }
    }
  }
  /** The nearest big body. It isn't a wall, so nothing else keeps the picture out of it. */
  function heed(g: Game) {
    const p = g.player;
    let best = 9;
    hulk = null;
    for (const e of g.things.all) {
      if (e.gone || e.asleep || e === p || e === p.pole?.owner || (p.line?.target === e && p.line.mode === 'swing') || (e.radius < HULK && !e.duel) || e.height < 1 || !(e.lockable || e.hit)) continue;
      const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - e.radius;
      if (d < best && Math.abs(e.pos.y - p.pos.y) < 12) (best = d), (hulk = e);
    }
  }
  /** Where the line back from the pivot goes in and out of it, `more` metres outside its skin. Null: it misses. */
  function through(e: Entity, yaw: number, pitch: number, more: number) {
    const wide = e.radius + more,
      high = e.height / 2 + more,
      d = behind(yaw, pitch, q);
    spot.copy(pivot).sub(e.pos).setY(pivot.y - e.pos.y - e.height / 2);
    // Squeezed until it is a ball one metre big.
    const [ax, ay, az, dx, dy, dz] = [spot.x / wide, spot.y / high, spot.z / wide, d.x / wide, d.y / high, d.z / wide],
      a = dx * dx + dy * dy + dz * dz,
      b = ax * dx + ay * dy + az * dz,
      root = b * b - a * (ax * ax + ay * ay + az * az - 1);
    return root <= 0 ? null : ([(-b - Math.sqrt(root)) / a, (-b + Math.sqrt(root)) / a] as const);
  }
  /** Standing `far` back that way, is it in the hero's light, or round the camera? */
  function blocked(e: Entity, yaw: number, pitch: number, far: number) {
    const near = through(e, yaw, pitch, 0),
      skin = through(e, yaw, pitch, 1.2);
    return (!!near && near[0] > 0 && near[0] < far) || (!!skin && skin[0] < far && skin[1] > far);
  }
  /** Between the way they are flying and the way on, so that forward is always the way on. */
  function leading(p: Game['player']) {
    const fly = headingOf(p.vel),
      to = p.flight?.lead;
    return to == null ? fly : fly + turnTo(fly, to) * 0.65;
  }
  /** Which shoulder to look over: the nearer one, unless only the other has room. */
  function chooseSide(yaw: number, heading: number, wide: number, pitch: number, back: number) {
    const off = turnTo(yaw, heading);
    flank = off > 0.12 ? -1 : 1;
    if (room(heading + flank * wide, pitch, back) < back * 0.65 && room(heading - flank * wide, pitch, back) > back * 0.8) flank = -flank;
  }
  /** Where to stand for a talk, off the line between the two: where there is room, with nothing in front of whoever is speaking, and near to where it is. */
  function seat(g: Game, e: Entity, heading: number, back: number) {
    const face = focusOf(e, new T.Vector3()),
      belt = e.pos.clone().setY(e.pos.y + e.height * 0.5),
      from = new T.Vector3(),
      // Nose to nose it goes further round, so that the hat isn't in front of who is speaking.
      wide = clamp(1.25 - Math.hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) * 0.4, 0.7, 0.95);
    let best = wide,
      top = -9;
    for (const o of SEATS) {
      const free = room(heading + o, 0.08, back);
      behind(heading + o, 0.08, from).multiplyScalar(free).add(pivot);
      const worth = Math.min(1, free / back) - (g.solids.sight(from, face) ? 0 : 0.7) - (g.solids.sight(from, belt) ? 0 : 0.35) - 0.07 * Math.abs(turnTo(r.yaw, heading + o)) - 0.25 * Math.abs(Math.abs(o) - wide);
      if (worth > top) (top = worth), (best = o);
    }
    return best;
  }
  /**
   * Yaw off the line between two bodies that sets them `APART` on screen, seen from `back` metres behind the first.
   * Close together it has to step well round; far apart hardly at all.
   */
  const step = (gap: number, back: number, widest: number) => {
    const s = Math.min(APART, game.camera.aspect * 0.3);
    return Math.min(widest, s + Math.asin(Math.min(1, (back * Math.sin(s)) / Math.max(1.2, gap))));
  };
  /** Turn the picture to hold both the hero and `focus`, `share` of the way over to them. `drop` lifts them in it. */
  function frameBoth(g: Game, share: number, blend: number, drop: number) {
    q.set(g.player.pos.x, at.y + 1, g.player.pos.z).sub(g.camera.position).normalize();
    look.copy(focus).sub(g.camera.position).normalize();
    // A foe that gets behind the camera doesn't spin it round.
    const w = share * T.MathUtils.smoothstep(look.dot(gaze), 0, 0.5);
    q.lerp(look, w).normalize();
    q.y = Math.max(q.y - drop, look.y - 0.21);
    gaze.lerp(q.normalize(), T.MathUtils.smoothstep(blend, 0, 1)).normalize();
  }

  /** Seen from there, how far up or down the hero's boots lie, and the crest of the foe. */
  function reach(from: T.Vector3, feet?: T.Vector3) {
    const p = game.player.pos,
      up = (x: number, y: number, z: number) => Math.atan2(y - from.y, Math.max(0.5, (x - from.x) * Math.sin(r.yaw) + (z - from.z) * Math.cos(r.yaw)));
    // He can land nearer the camera than the hero and immediately cut again.
    const boots = up(p.x, Math.min(p.y, at.y), p.z);
    return [feet ? Math.min(boots, up(feet.x, feet.y, feet.z)) : boots, up(crest.x, crest.y, crest.z)] as const;
  }
  /** How far back it has to stand, looking down that much, for both of those to go into the picture: no nearer than `back`, no further than `most`. */
  function spread(pitch: number, back: number, most: number, feet?: T.Vector3) {
    const all = T.MathUtils.degToRad(game.camera.fov) - 2 * RIM,
      fits = (far: number) => {
        const [boots, top] = reach(behind(r.yaw, pitch, look).multiplyScalar(far).add(pivot), feet);
        return top - boots < all;
      };
    if (fits(back)) return back;
    for (let n = 0; n < 9; n++) {
      const mid = (back + most) / 2;
      if (fits(mid)) most = mid;
      else back = mid;
    }
    return most;
  }
  /** Look that far up (radians) instead, by so much. */
  function tilt(to: number, blend: number) {
    const now = Math.asin(clamp(gaze.y, -1, 1)),
      e = now + (to - now) * blend,
      f = Math.cos(e) / Math.max(1e-3, Math.hypot(gaze.x, gaze.z));
    gaze.set(gaze.x * f, Math.sin(e), gaze.z * f);
  }

  const pushed = { x: 0, y: 0 };
  const r: Rigging = {
    yaw: 0,
    pitch: REST,
    stick(x, y) {
      const len = Math.hypot(x, y);
      // Let go, pointed somewhere new, or turned by hand: from here on it is read by the picture there is now.
      // Not between two walls: there it is to and fro, and each way means the wall it meant at the foot of them.
      if (r.yaw !== mine || (offWall > 0.9 && (len < 0.25 || x * pushed.x + y * pushed.y < len * 0.8))) hold = 0;
      if (!hold) (pushed.x = len ? x / len : 0), (pushed.y = len ? y / len : 0);
      return hold;
    },
    kick(d, power) {
      if (!calm.matches && game.save.settings.shake) shove.copy(d).normalize().multiplyScalar(0.07 * clamp(power, 0, 1));
    },
    shift(m, turn) {
      const y = at.y;
      for (const v of [at, pivot, chest, focus, crest, game.camera.position]) v.applyMatrix4(m);
      level += at.y - y;
      r.yaw += turn;
      mine = r.yaw;
      gaze.transformDirection(m);
      wary = paired = null;
      game.camera.rotation.set(0, 0, 0);
      game.camera.lookAt(look.copy(game.camera.position).add(gaze));
      game.camera.updateMatrixWorld();
    },
    reset(g) {
      const p = g.player;
      r.yaw = p.yaw;
      r.pitch = REST;
      at.copy(p.pos);
      level = stood = p.pos.y;
      lower = false;
      slack = 1.5;
      whirl = ahead = open = sliding = 0;
      along = tight = spent = false;
      boom = (g.tuning as Tuned).camera.back * SIZE;
      home = null;
      fall = lock = grip = aim = talk = show = dread = hang = lying = lead = cramped = flung = scale = hold = 0;
      offWall = stooped = 9;
      theirs = false;
      duck = over = aloft = loom = sunk = tower = stand = 0;
      overs = 9;
      wary = paired = round = hulk = null;
      snug = 1;
      shove.set(0, 0, 0);
      r.update(0, g, 0);
    },
    update(dt, g, shake) {
      const p = g.player,
        size = SIZE,
        c = sized((g.tuning as Tuned).camera, size),
        i = g.input,
        speed = flat(p.vel),
        /** Somebody has a hand on the mouse: then the picture never turns unless they turn it, or explicitly lock on to something. */
        hand = i.device === 'keys' && (i.locked || i.loose || i.refused || i.look.x !== 0 || i.look.y !== 0);
      time += dt;

      /* the player's hand */
      const turned = Math.abs(i.look.x) + Math.abs(i.look.y) > 1e-4;
      idle = turned ? 0 : idle + dt;
      if (hand || turned || r.yaw !== mine) round = null;
      if ((turned && offWall > 0.9) || p.aiming) hold = 0;
      const slower = 1 - 0.45 * aim;
      r.yaw -= i.look.x * slower;
      r.pitch = clamp(r.pitch + i.look.y * slower, -1.05, 1.3);

      /* who shares the picture */
      const busy = !!(p.sewing?.t || p.learning?.t);
      show += ((busy ? 1 : 0) - show) * damp(5, dt);
      const friend = g.ui.talking && g.ui.talking !== p ? g.ui.talking : null;
      const foe = friend ? null : (p.seizedBy ?? (p.aiming ? null : (p.lock ?? null)));
      if ((glance -= dt) <= 0) {
        glance = 0.2;
        watch(g);
        heed(g);
      }
      aim += ((p.aiming ? 1 : 0) - aim) * damp(14, dt);
      lock += ((foe ? 1 : 0) - lock) * damp(6, dt);
      grip += ((p.seizedBy ? 1 : 0) - grip) * damp(5, dt);
      talk += ((friend ? 1 : 0) - talk) * damp(4, dt);
      dread += ((wary && !foe && !friend && !p.aiming ? 1 : 0) - dread) * damp(2.5, dt);
      const other = foe ?? friend ?? wary;
      if (other) {
        focusOf(other, spot);
        if (Math.max(lock, talk, dread) < 0.1) focus.copy(spot);
        else focus.lerp(spot, damp(12, dt));
      }

      // Below the size of a wall, but quick enough to step between the hero and the lens.
      // Keep the player's steering and aim. Only borrow the framing of a lock.
      const duel = !foe && !friend && !p.aiming && idle > 0.25 && wary?.duel ? wary : null;
      const framed = foe ?? duel, feet = framed?.duel ? framed.pos : undefined;
      const towers = !!framed?.tops && !p.seizedBy;
      if (towers) {
        framed!.tops!(spot);
        // Up with a blade at once, and down again slowly: it is about to go up again.
        if (tower < 0.05) crest.copy(spot);
        else crest.set(crest.x + (spot.x - crest.x) * damp(10, dt), crest.y + (spot.y - crest.y) * damp(spot.y > crest.y ? 10 : 0.8, dt), crest.z + (spot.z - crest.z) * damp(10, dt));
      }
      tower += ((towers ? 1 : 0) - tower) * damp(4, dt);

      /* on a wall, and on the way across to the next one */
      const wall = p.move === 'cling' || p.move === 'ledge' ? p.wallNormal : null;
      offWall = wall ? 0 : p.grounded ? 9 : offWall + dt;
      if (wall) facade.copy(wall);
      if (offWall > 0.9 && !along) spent = false;
      if (offWall > 0.9) theirs = false;
      else if (turned) theirs = true;
      scale += ((offWall < 0.9 && !foe && !friend && !p.aiming ? 1 : 0) - scale) * damp(6, dt);

      /* following */
      const k = damp(c.ease * (1 - 0.55 * scale), dt);
      at.x += (p.pos.x - at.x) * k;
      at.z += (p.pos.z - at.z) * k;
      const resting = p.grounded || p.move === 'ledge' || p.move === 'cling' || p.move === 'pole' || p.move === 'swim';
      // Over a step higher than the one they left, that is their height now: the old one is inside it, and the picture would be of its top.
      slack += (clamp(0.5 * boom - 0.25, 0.1, 1.5) - slack) * damp(14, dt);
      const under = resting ? null : g.solids.ray(spot.copy(p.pos).setY(p.pos.y + 0.4), DOWN, 2.6),
        low = Math.max(p.pos.y - Math.min(slack, 1.5 - 1.1 * scale), under ? Math.min(p.pos.y, p.pos.y + 0.4 - under.distance) : -Infinity);
      const want = resting ? p.pos.y - (p.stepped ?? 0) : clamp(level, low, p.pos.y + 0.25);
      level += (want - level) * damp(resting ? 9 : 20, dt);
      at.y += (level - at.y) * damp(resting ? 9 : 16, dt);
      // Never so far behind that the hero leaves the picture.
      at.y = clamp(at.y, p.pos.y - Math.min(slack + 0.6, 2.1 - 1.5 * scale), p.pos.y + 1.2);
      const lagX = at.x - p.pos.x,
        lagZ = at.z - p.pos.z,
        lag = Math.hypot(lagX, lagZ);
      if (lag > 1.6) {
        at.x = p.pos.x + (lagX / lag) * 1.6;
        at.z = p.pos.z + (lagZ / lag) * 1.6;
      }

      /* turning by itself */
      let back = c.back;
      const dream = !!p.flight?.on && !p.grounded;
      sliding += ((p.chute ? 1 : 0) - sliding) * damp(7, dt);
      if (p.chute) {
        round = null;
        paired = null;
        // Read the next bend, including its slope, a little before the hat gets there.
        // Both axes belong to the hand until it has rested for a whole turn.
        const run = p.chute.ahead, slope = Math.atan2(-run.y, flat(run));
        const follow = hand ? 0 : T.MathUtils.smoothstep(idle, 1.2, 2.1);
        if (follow) {
          const by = turnTo(r.yaw, headingOf(run)) * damp(7 * follow, dt);
          r.yaw += clamp(by, -2.3 * dt, 2.3 * dt);
          r.pitch += (clamp(slope + 0.29, 0.26, 1.23) - r.pitch) * damp(7 * follow, dt);
        }
        back += (4.2 + 1.3 * Math.max(0, slope) - back) * sliding;
      } else if (foe) {
        const dx = focus.x - p.pos.x,
          dz = focus.z - p.pos.z,
          apart = Math.hypot(dx, dz),
          heading = Math.atan2(dx, dz);
        back = c.back * clamp(0.62 + apart * 0.03, 0.66, 0.96) + Math.max(0, foe.height - 1.5) * 0.5;
        back += (2.7 * size - back) * grip;
        const slope = Math.atan2(p.pos.y + c.up - focus.y, Math.max(2, apart)),
          // From too low down there is floor behind it, and no stepping back.
          pitch = clamp(0.16 + slope * 0.45, towers ? -0.03 : -0.17, 0.5),
          wide = step(apart, back, p.seizedBy ? 1.15 : 0.8);
        leans = pitch;
        if (paired !== foe && !p.seizedBy) chooseSide(r.yaw, heading, wide, pitch, back);
        else if (turned && turnTo(r.yaw, heading) * flank > 0.3) flank = -flank; // the player went round the other side
        paired = foe;
        if (apart > 0.6 && idle > 0.25 && !(hand && p.seizedBy)) r.yaw += turnTo(r.yaw, heading + flank * wide) * damp(5.5, dt);
        // Look down a little on small things close by, level at tall ones.
        if (idle > 0.25 && !(hand && p.seizedBy)) r.pitch += (pitch - r.pitch) * damp(3.5, dt);
      } else if (friend) {
        // Over the hero's shoulder at whoever is speaking, low and close.
        const heading = headingOf(q.copy(friend.pos).sub(p.pos));
        // Further off for tall ones right in front of them, or it is all chin and no hat.
        back = 1.9 * size + friend.height * 0.4 + clamp(friend.height - 1 - Math.hypot(q.x, q.z), 0, 1.2) * 0.5;
        if (paired !== friend) aside = seat(g, friend, heading, back);
        paired = friend;
        r.yaw += turnTo(r.yaw, heading + aside) * damp(3, dt);
        r.pitch += (0.08 - r.pitch) * damp(3, dt);
      } else {
        paired = null;
        if (busy) {
          if (home === null) {
            home = r.yaw;
            // From the front, a little to whichever side has room.
            const ways = [2.55, -2.55, 1.9, -1.9, 0.6, 0].map((o) => p.yaw + o);
            front = ways.find((w) => room(w, 0.12, 2.6 * size) > 2.3 * size) ?? home;
          }
          homePitch = p.learning?.pitch;
          if (p.learning?.face) home = headingOf(q.copy(p.learning.face).sub(p.pos));
          back = 2.6 * size;
          r.yaw += turnTo(r.yaw, front) * damp(5, dt);
          r.pitch += (0.14 - r.pitch) * damp(5, dt);
        } else if (home !== null) {
          round = home;
          home = null;
        } else if (!spent && !along && !p.aiming && !p.grounded && !hand && !theirs && idle > 0.5 && coming(p)) {
          // They are going up between two walls, and here they come at the one it stands against. It turns to look along between them, once, and stays like that for the whole climb.
          sidle(facing);
          spent = along;
        } else if (round !== null) {
          const left = turnTo(r.yaw, round),
            by = along ? (whirl += (clamp(left * 7, -SPIN, SPIN) - whirl) * damp(40, dt)) * dt : left * damp(4, dt);
          r.yaw += by;
          if (homePitch !== undefined) r.pitch += (homePitch - r.pitch) * damp(6, dt);
          if (offWall < 0.9 || along) hold -= by;
          if (Math.abs(left) < 0.03) round = null;
        } else if (!spent && offWall < 0.9 && !p.aiming && !hand && idle > 0.5 && room(r.yaw, r.pitch, 2.6) < 2.3) {
          // The same for somebody who is on the wall already, with the camera at their back.
          sidle(facade);
          spent = along;
        } else if (!hand && offWall > 0.9 && idle > (flung > 0.2 || dream ? 0.3 : i.device === 'keys' ? 2.5 : 1) && speed > 2 && !p.aiming) {
          // Swing round behind a runner, but not when they run at the camera.
          const gap = turnTo(r.yaw, dream ? leading(p) : headingOf(p.vel));
          const pull = Math.abs(gap) > 2.5 && !dream ? 0 : Math.sin(clamp(gap, -Math.PI / 2, Math.PI / 2));
          r.yaw += pull * Math.min(1, speed / 6) * dt * Math.max(1.05 * clamp(idle - 0.8, 0, 1), flung * 2.4, dream ? 1.9 : 0);
          r.pitch += (REST - r.pitch) * damp(0.5, dt);
        } else if (dread > 0.5 && !hand && idle > 0.6 && wary) {
          // Edge round until the hero isn't standing in front of it. Anything already in the open is left alone.
          const off = turnTo(r.yaw, Math.atan2(focus.x - p.pos.x, focus.z - p.pos.z));
          if (Math.abs(off + 0.1) < 0.3) r.yaw += (off + 0.4) * damp(1.2, dt);
        }
      }

      /* looking where you are about to land */
      const dropping = !resting && !p.chute && p.vel.y < -5 && p.move !== 'glide' && p.move !== 'swing';
      fall = toward(fall, dropping ? clamp((-p.vel.y - 5) / 21, 0, 1) : 0, dt * (dropping ? 1.6 : 3));
      // On the line it looks up a little instead, toward the next thing to catch.
      hang += ((p.move === 'swing' ? 1 : 0) - hang) * damp(3.5, dt);
      // Thrown: stand back, and look where it is going.
      const hurl = p.turn && p.turn.t >= 0 ? clamp((p.vel.length() - 8) / 22, 0, 1) : 0;
      flung += (hurl - flung) * damp(hurl > flung ? 9 : 2.6, dt);
      const climb = flung * clamp(p.vel.y / 16, -0.6, 1);
      // Over whoever is lying on the floor.
      lying += ((p.move === 'dead' ? 1 : 0) - lying) * damp(2.2, dt);
      // Settle from looking up only when there isn't a hand on the mouse.
      if (resting) stood = p.pos.y;
      if (!resting && p.vel.y < 0 && p.pos.y < stood - 0.6 && idle > 0.6 && r.pitch < REST - 0.1) lower = true;
      if (idle < 0.6 || foe || friend || p.aiming || r.pitch > REST - 0.03) lower = false;
      if (lower && !hand && !p.chute) r.pitch += (REST - r.pitch) * damp(3.4, dt);
      const tip = fall * 0.3 * (1 - lock) + (p.move === 'glide' ? 0.08 : 0) - hang * 0.2 + lying * 0.42 - dread * 0.05 - climb * 0.26 - scale * 0.24;
      let pitch = clamp(r.pitch + (hand ? 0 : tip), -1.05, 1.35);

      /* where it stands */
      back += (c.aimBack - back) * aim;
      if (p.crouch) back *= 0.85;
      // Water is slow and wide: from a step further off one sees where the hero is swimming to.
      sunk += ((p.deep || p.move === 'swim' ? 1 : 0) - sunk) * damp(1.4, dt);
      back *= 1 + 0.38 * sunk * (1 - Math.max(aim, lock, talk));
      const beside = hulk?.lockable && !hulk.gone && !friend && !p.aiming && !p.seizedBy ? 1 - T.MathUtils.smoothstep(Math.hypot(hulk.pos.x - p.pos.x, hulk.pos.z - p.pos.z) - hulk.radius, 2, 5) : 0;
      loom += (beside - loom) * damp(1.5, dt);
      back += 1.6 * size * loom;
      // Up out of the picture, and coming down again: back, until both of them are in it.
      const above = hulk?.lockable && !hulk.gone && !friend && !p.aiming && !p.deep && !p.seizedBy ? T.MathUtils.smoothstep(hulk.pos.y - p.pos.y, 2.6, 5) * T.MathUtils.smoothstep(9 - Math.hypot(hulk.pos.x - p.pos.x, hulk.pos.z - p.pos.z), 0, 3) : 0;
      aloft += (above - aloft) * damp(above > aloft ? 3 : 1.5, dt);
      back += (Math.max(back, 11 * size) - back) * aloft;
      // Somebody with a hand on the mouse looks where they like.
      if (!hand) pitch += (Math.min(pitch, 0.1) - pitch) * aloft;
      // Something that towers over them, at arm's length: a few steps further off, until its blades and their boots go in together. It only stands back; which way it looks is still the player's.
      const past = framed?.duel ? Math.min(14, 3.2 + 1.55 * framed.duel.distanceTo(p.pos)) : 0;
      const enough = towers ? Math.max(past, spread(pitch, back, 11 * size, feet)) - back : 0;
      stand += (enough - stand) * damp(enough > stand ? 5 : 1, dt);
      back += stand;
      back *= (1 + hang * 0.18 + flung * 0.34) * (1 - dread * 0.12);
      const near = Math.max(lock, talk);
      side += ((c.side + (c.aimSide - c.side) * aim + 0.35 * dread) * (near > 0.3 ? flank : 1) - side) * damp(near > 0.3 ? 5 : 12, dt);
      right.set(-Math.cos(r.yaw), 0, Math.sin(r.yaw));
      // Running across the picture, more of it lies ahead than behind.
      const across = (p.vel.x * right.x + p.vel.z * right.z) * (1 - aim) * (1 - near) * (1 - scale);
      lead += (clamp(across * 0.22, -1.8, 1.8) - lead) * damp(3, dt);
      chest.copy(p.pos);
      chest.y += Math.max(0.35, p.height - 0.28);
      let up = (p.crouch ? c.up * 0.72 : c.up) * (1 - show * (p.move === 'sit' ? 0.55 : 0.12)) * (1 - 0.5 * grip); // held, they are in the middle of it, and so is what has them
      /* going under something: down with them, and up again once it is through as well */
      stooped = p.height < STAND - 0.1 ? 0 : stooped + dt;
      if (stooped < 1.6 || duck > 0.01) {
        const over = clearance(g, up, pitch, back),
          // A step before they are under it, so that it is down there by the time it matters.
          roofed = !stooped && !!g.solids.ray(spot.copy(p.pos).addScaledVector(p.vel, 0.3).setY(p.pos.y + 0.45), UP, STAND - 0.3);
        let low = 0;
        if (roofed || over < back * 0.8)
          for (const b of BOWS) {
            const free = clearance(g, DUCK, b, back);
            if (free > low + 0.3) (low = free), (bow = b);
          }
        const want = p.chute ? 0 : (roofed && low > 1) || low > over + 0.4 ? 1 : p.move === 'slide' ? 0.55 : 0;
        duck += (want - duck) * damp(want > duck ? 16 : 5, dt);
        up += (DUCK - up) * duck;
        if (!hand) pitch += (Math.min(pitch, bow) - pitch) * duck;
      }
      // While it turns along between two walls it goes on ahead, as far as the hero stays in the picture: there is no room to turn first.
      if (round === null) {
        along = false;
        if (!busy) homePitch = undefined;
      }
      ahead += ((along ? further(p, turnTo(r.yaw, round!), pitch, back) : 0) - ahead) * damp(along ? 20 : 8, dt);
      behind(r.yaw + ahead, pitch, dir);
      g.solids.nudge(pivot.copy(chest), BALL + 0.01);
      reachOut(look.set(at.x, at.y + up + aim * 0.05, at.z));
      reachOut(look.copy(pivot).addScaledVector(right, (side + lead) * (1 - show)));
      // A turn of the tray can reverse the hero in a second. Follow the seat
      // or the ordinary running lead puts them out of frame.
      if (sliding > 0.001) pivot.lerp(spot.copy(p.pos).addScaledVector(UP, 1.03), sliding);
      g.solids.nudge(pivot, BALL + 0.01);
      snug += ((p.chute || aim > 0.5 ? 1 : doorway(g, back)) - snug) * (dt ? damp(3, dt) : 1);
      back *= snug;
      /* something big between the two of them, or round the camera: look over it */
      if (hulk?.gone) hulk = null;
      const barred = !!hulk && !friend && aim < 0.5;
      let need = 0;
      if (!hand && barred && blocked(hulk!, r.yaw, pitch, Math.min(back, room(r.yaw, pitch, back)))) {
        const clear = OVER.find((o) => !blocked(hulk!, r.yaw, pitch + o, Math.min(back, room(r.yaw, pitch + o, back))));
        need = clear ?? 0.56;
      }
      // And round, until it is the other side of the hero; unless somebody has a hand on the picture.
      if (barred && !p.chute && !hand && idle > 0.5 && !foe && loom > 0.2) {
        const off = turnTo(r.yaw, Math.atan2(p.pos.x - hulk!.pos.x, p.pos.z - hulk!.pos.z));
        r.yaw -= (off < 0 ? -1 : 1) * clamp((2.5 - Math.abs(off)) * 1.5, 0, 1) * (need ? 2.2 : 1.3) * loom * dt;
      }
      overs = need > over - 0.02 && need ? 0 : overs + dt;
      if (need > over || overs > 0.5) over += (need - over) * damp(need > over ? 9 : 2, dt);
      if (!hand) pitch = Math.min(1.35, pitch + over);
      behind(r.yaw + ahead, pitch, dir);
      if (!dt) boom = back;
      g.camera.position.copy(pivot).addScaledVector(dir, boom);

      /* what it looks at */
      behind(r.yaw, pitch, gaze).negate();
      if (!hand && sliding > 0.001) tilt(-pitch + 0.125, sliding * clamp(boom / 4, 0, 1));
      if (dread > 0.01 && !hand) frameBoth(g, 0.5, duel ? dread : dread * 0.45, 0);
      if (lock > 0.01 && (!hand || (p.lock && !p.seizedBy && !turned))) frameBoth(g, 0.5 + 0.5 * (1 - T.MathUtils.smoothstep(boom, 0.8, 2)), lock, 0);
      if (tower > 0.01 && !p.seizedBy && (!hand || (p.lock && !turned))) {
        // As little up or down as brings both in, the boots first. But whoever looks up by hand gets to: then it lets go.
        const [boots, top] = reach(g.camera.position, feet),
          half = T.MathUtils.degToRad(g.camera.fov) / 2 - RIM,
          byHand = T.MathUtils.smoothstep(leans - r.pitch, 0.02, 0.4);
        tilt(Math.min(Math.max(Math.asin(clamp(gaze.y, -1, 1)), top - half), boots + half), Math.min(tower, duel ? dread : lock) * (duel ? 1 : 1 - byHand));
      }
      if (talk > 0.01 && (!hand || friend)) frameBoth(g, 0.62, talk, 0.17);
      if (!hand && aloft > 0.01 && hulk) {
        // Halfway between their boots and the top of it, but never so high that they drop out below.
        const tall = (y: number, to: T.Vector3) => Math.atan2(y - g.camera.position.y, Math.max(1, Math.hypot(to.x - g.camera.position.x, to.z - g.camera.position.z))),
          boots = tall(p.pos.y, p.pos),
          half = T.MathUtils.degToRad(g.camera.fov) / 2,
          want = Math.min((boots + tall(hulk.pos.y + hulk.height, hulk.pos)) / 2, boots + half - 0.1);
        tilt(Math.max(Math.asin(clamp(gaze.y, -1, 1)), want), aloft);
      }
      gaze.y -= (lying * 0.9) / Math.max(1, boom);

      /* a blow shoves it, then it shivers */
      shove.multiplyScalar(Math.exp(-dt / 0.06));
      if (shove.lengthSq() > 1e-7) g.camera.position.addScaledVector(shove, Math.min(1, boom / 4));
      g.camera.lookAt(look.copy(g.camera.position).add(gaze));
      if (shake > 0.05 && !calm.matches) {
        // At its hardest, a fiftieth of the picture's short side.
        const s = Math.min(1, shake) ** 2 * 0.028 * Math.tan(T.MathUtils.degToRad(fov / 2)) * Math.min(1, g.camera.aspect);
        const n = (a: number) => Math.sin(time * 47 + a * 13) * 0.6 + Math.sin(time * 83 + a * 7) * 0.4;
        g.camera.rotateX(n(1) * s);
        g.camera.rotateY(n(2) * s);
        g.camera.rotateZ(n(3) * s * 0.5);
      }

      /* the lens */
      const fast = p.move === 'dash' ? 1 : p.move === 'swing' ? clamp((p.vel.length() - 8) / 12, 0, 1.2) : Math.max(clamp((speed - 7) / 3, 0, 1) * 0.7, flung * 1.5);
      const narrow = Math.min(1, g.camera.aspect); // held upright, a phone has no width to give away
      const zoom = c.fov + (calm.matches ? 0 : fast * c.kick * (1 - lock) - (grip * 8 + dread * 5) * narrow) - aim * 9 - (talk * 16 + lock * 10) * narrow;
      fov += (zoom - fov) * damp(fast > 0 ? 9 : 5, dt);
      if (dt === 0) fov = c.fov;
      // A hand on the mouse keeps this as it is, too, until they are off the walls.
      if (!theirs) open = clamp(open + (spent && !calm.matches && !foe && !friend && !p.aiming ? dt / 0.5 : -dt), 0, 1);
      const wider = WIDER * open * open * (3 - 2 * open);
      const most = 2 * T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(ACROSS + fov + wider - c.fov) / 2) / g.camera.aspect)),
        seen = Math.min(fov + wider, most);
      // Keep a distant runner's chest in the middle third. Ease the restriction
      // away with the lens when framing a target, a conversation or a duel.
      const margin = 0.33 + 0.51 * Math.max(near, aim, aloft);
      const free = Math.max(0, boom + frameHero(g, seen, Math.max(0, back - boom), margin));
      // Short obstructions are covered by the near clip. Draw in gently for
      // a sustained one and hold for the next post before letting out again.
      const wantBoom = Math.min(back, Math.max(2.65, free));
      if (free < back - 0.02) out = 0;
      else out += dt;
      if (!dt || wantBoom < boom || out > 0.24)
        boom += (wantBoom - boom) * (dt ? damp(wantBoom < boom ? 7 : 3.2 + aim * 8, dt) : 1);
      // Only while they stand still, since turning the picture turns the way they are walking.
      const still = p.move === 'ground' && speed < 0.5 && Math.hypot(i.move.x, i.move.y) < 0.1 && !foe && !friend && !p.aiming;
      cramped = still && !hand && free < 1.6 && back > 1.8 && idle > 0.6 ? cramped + dt : 0;
      if (cramped > 0.3) {
        cramped = 0;
        turnOut(free);
      }
      air.uVeilBodies.value = g.ui.talking || g.director?.on ? 0 : 1;
      if (p.skin) {
        p.skin.uniforms.uThin.value = -1; // never cut away the subject
        p.skin.uniforms.uFade.value = (p.mercy ?? 0) > 0 ? 0.76 : 1;
      }
      g.camera.updateMatrixWorld();
      mine = r.yaw;
    },
  };

  /** Something blocks most of the picture though not the hero, like the wall round a door: how much closer to stand. */
  function doorway(g: Game, back: number) {
    let shut = 0,
      near = back;
    for (let n = 0; n < 3; n++) {
      // It takes two sides to close in. In open country spare the last pair of rays.
      if (n === 2 && !shut) return 1;
      // A little above the pivot and to each side of it, then back toward the camera.
      spot.copy(n === 0 ? UP : right).multiplyScalar(n === 2 ? -1 : 1);
      if (g.solids.ray(pivot, spot, 1.1)) continue;
      spot.multiplyScalar(1.1).add(pivot);
      const d = g.solids.ray(spot, dir, back)?.distance ?? back;
      if (d < back * 0.9) shut++;
      near = Math.min(near, d);
    }
    return shut > 1 ? Math.max(0.45, (near * 0.9) / back) : 1;
  }
  /** They leap at the camera, with a wall right behind it and another not far before it: up between the two. A jump from the floor counts for somebody who has learned to go from wall to wall. */
  function coming(p: Game['player']) {
    const at = -p.vel.x * Math.sin(r.yaw) - p.vel.z * Math.cos(r.yaw);
    if (at < 1.5 || (offWall > 0.9 && !(p.vel.y > 0 && p.stitches.has('ladder')))) return false;
    const wall = game.solids.ray(pivot, behind(r.yaw, 0, q), GAP);
    if (!wall || wall.distance > at * 0.4 + 0.5 || wall.distance + room(r.yaw + Math.PI, 0, GAP) > GAP) return false;
    if (offWall > 0.9) {
      // From the floor, only if both go on up: not in a passage with a ceiling, nor over something low.
      if (game.solids.ray(pivot, UP, 3)) return false;
      spot.copy(pivot);
      pivot.y += 2;
      const high = game.solids.ray(pivot, behind(r.yaw, 0, q), GAP);
      pivot.copy(spot);
      if (!high) return false;
    }
    facing.copy(wall.normal);
    tight = wall.distance < 2.1;
    return true;
  }
  /** How far round toward `to` it may stand before it looks that way. */
  function further(p: Game['player'], to: number, pitch: number, back: number) {
    let far = 0;
    for (let n = 1; n <= 12; n++) {
      const a = (to * n) / 12,
        free = tight ? 0 : Math.max(0.3, Math.min(boom, room(r.yaw + a, pitch, back)));
      behind(r.yaw + a, pitch, q);
      // Right behind them there is a wall: then only on, out of their way.
      if (tight ? Math.abs(a) < 0.75 : Math.abs(turnTo(r.yaw, Math.atan2(p.pos.x - pivot.x - q.x * free, p.pos.z - pivot.z - q.z * free))) < 0.65) far = a;
    }
    return far;
  }
  /** With their back to another wall there is no standing behind them: look along the two of them, from the side that has room or is nearer. */
  function sidle(n: T.Vector3) {
    const way = headingOf(n) + Math.PI / 2,
      // Not only from here, but from the other wall and three leaps further up as well: a beam is as good as a wall.
      over = Math.max(0, room(headingOf(n) + Math.PI, 0, GAP) - 0.4),
      worth = (yaw: number) => {
        spot.copy(pivot);
        let free = room(yaw, 0, 3.6);
        for (let up = 0; up < 4.5; up += 0.8) {
          pivot.copy(spot);
          if (up && game.solids.ray(pivot, UP, up + 0.2)) break;
          pivot.y += up;
          free = Math.min(free, room(yaw, 0, 3.6));
          pivot.addScaledVector(n, over);
          free = Math.min(free, room(yaw, 0, 3.6));
        }
        pivot.copy(spot);
        return free - 0.4 * Math.abs(turnTo(r.yaw, yaw));
      },
      best = worth(way) > worth(way + Math.PI) ? way : way + Math.PI;
    // Looking along them already, with only a beam in the way: no turning right round for that.
    const turn = Math.abs(turnTo(r.yaw, best));
    if (turn > 0.1 && turn < 2.2 && room(best, 0, 3.6) > room(r.yaw, r.pitch, 3.6) + 0.3) {
      round = best;
      along = true;
      whirl = 0;
    }
  }
  /** Nose to a wall: find the nearest way to turn that has room, or at least more than `now`. */
  function turnOut(now: number) {
    let best = now + 0.6;
    round = null;
    for (const o of ROUND) {
      const free = room(r.yaw + o, r.pitch, 3.2);
      if (free <= best) continue;
      best = free;
      round = r.yaw + o;
      if (free > 2.8) break;
    }
  }
  return r;
}
