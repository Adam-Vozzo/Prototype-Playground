import type { Actor, Effect, Point, Projectile } from '../fight';

type Action = NonNullable<Actor['cast']>['kind'];
export interface Gesture {
  action: Action | null;
  throwFacing: number;
  swordBlocked: boolean;
  struck: number;
  load: number;
  drive: number;
  follow: number;
  land: number;
  guard: number;
  deflect: number;
  seal: number;
  rise: number;
}

// The two courts share the same keys. The simulation owns contact times.
// Nothing here can delay a turn, continue a cancelled strike or lock a foot.
const duration: Record<Action, number> = { wave: .34, dagger: .285, blink: .23, melee: .27 };
const smooth = (v: number) => {
  const u = Math.max(0, Math.min(1, v));
  return u * u * (3 - 2 * u);
};
const fall = (age: number, start: number, end: number) => 1 - smooth((age - start) / (end - start));

export function gesture(a: Actor, effects: readonly Effect[], rich: boolean): Gesture {
  const cast = a.cast;
  let action: Action | null = cast?.kind ?? null;
  let throwFacing = a.facing;
  let swordBlocked = false, struck = 0;
  let release = Infinity, guardAge = Infinity, blockAge = Infinity;
  let blinkAge = Infinity, shellAge = Infinity, exitAge = Infinity;
  // Cues are stamped by the fight, so even a release between renders is visible.
  for (let i = effects.length - 1; i >= 0; i--) {
    const { owner, type, age } = effects[i];
    if (age > .35) break;
    if (owner !== a.id) continue;
    // Keep two or three frames of the victim at contact. Only a sword
    // connects bodies in this way. The simulation has already ended the duel.
    if (type === 'fall' && effects[i - 1]?.type === 'melee' && age < .055) {
      struck = rich ? .3 + .7 * smooth(age / .055) : .3;
    }
    if (type === 'guard') guardAge = Math.min(age, guardAge);
    if (type === 'reflect' || type === 'block') blockAge = Math.min(age, blockAge);
    if (type === 'stone') { shellAge = age; break; }
    if (type === 'break') { exitAge = age; break; }
    if (type === 'blink') blinkAge = Math.min(age, blinkAge);
    if (!action && (type === 'melee' || type === 'wave' || type === 'dagger' || type === 'blink')) {
      if (age < duration[type]) {
        action = type;
        release = age;
        // A stopped blade springs back instead of cutting through Guard.
        // Contact and its block are emitted together, even between renders.
        if (type === 'melee') swordBlocked = !!effects[i + 1]?.meleeBlock;
        // Tracking can turn a few degrees just across the sprite mirror
        // boundary. Preserve the release side while the hand is extended.
        if (type === 'dagger' && age < .14 && (!a.goal || age < .065)) throwFacing = effects[i].facing;
      }
    }
  }

  let load = 0, drive = 0, follow = 0;
  if (cast) {
    // A readable drawn pose, then accelerate into contact. Blink stays coiled
    // until the jump. Turning can hold the first pose without winding twice.
    const p = 1 - cast.remaining / Math.max(.001, cast.duration);
    const sweep = cast.kind === 'blink' ? 0 : cast.kind === 'melee'
      ? smooth((p - .64) / .36) : smooth((p - .69) / .31);
    load = (.13 + .87 * smooth(p / .53)) * (1 - sweep);
    drive = sweep;
  } else if (action === 'melee') {
    // Drive through the target, then let the tip hang before returning.
    // A parry reverses it sooner. A fresh order may interrupt either pose.
    const end = swordBlocked ? .21 : duration.melee;
    const carry = smooth((release - .012) / (swordBlocked ? .052 : .073));
    drive = 1 - carry;
    follow = carry * fall(release, swordBlocked ? .073 : .108, end);
    if (release >= end) action = null;
  } else if (action && action !== 'blink') {
    // Hold the empty throwing hand out until the knife clears the wrist.
    const hold = action === 'dagger' ? .06 : 0;
    const v = Math.max(0, release - hold) / (duration[action] - hold);
    drive = fall(v, .08, .62);
    follow = smooth(v / .38) * fall(v, .38, 1);
  }
  const activity = Math.max(load, drive, follow);
  const guard = a.guard > 0 && !a.stone
    ? (.51 + .49 * fall(guardAge, .066, .21)) * (.33 + .67 * smooth(guardAge / .05)) * smooth(a.guard / .11) * (1 - .90 * activity)
    : 0;
  const amount = rich ? 1 : .56;
  const settle = 1 - activity * .85;
  return {
    action, throwFacing, swordBlocked, struck, load: load * amount, drive: drive * amount, follow: rich ? follow : 0,
    land: fall(blinkAge, .036, .23) * settle * amount,
    guard: guard * amount, deflect: fall(blockAge, .027, .18) * settle * amount,
    seal: a.stone ? (rich ? smooth(shellAge / .11) : 1) : 0,
    rise: rich ? fall(exitAge, .038, .24) * settle : 0,
  };
}

// Contact stays on the simulation path. Let the painted tip leave the grip,
// joining that path before the target, even for a point-blank throw. A
// reflection already has a precise origin on the shield and needs no offset.
export function thrownBlade(shot: Projectile, target: Point, hand: Point & { height?: number }) {
  const gap = Math.hypot(target.x - shot.x, target.y - shot.y);
  const reach = Math.hypot(hand.x, hand.y);
  const span = Math.min(210, shot.spent + Math.max(0, gap - 30));
  const offset = shot.reflected || !span ? 0 :
    Math.min(1, .62 * span / Math.max(1, reach)) * fall(shot.spent, 0, span);
  return {
    x: shot.x + hand.x * offset,
    y: shot.y + hand.y * offset,
    height: 44 + ((hand.height ?? 44) - 44) * offset,
    size: 1 - offset * .62,
  };
}
