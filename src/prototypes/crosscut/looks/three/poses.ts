import type { Gesture } from '../gesture';

// Poses are in the fighter's frame, mirrored for the two left-handed rivals.
// Hands use offsets from their own shoulder. The last three numbers point the
// weapon out, up and forward independently of the forearm.
type Hand = [out: number, up: number, forward: number, edge: number, lift: number, reach: number];
type Stance = [pitch: number, yaw: number, roll: number, height: number, shift: number, silk: number];
interface Pose { torso: Stance; sword: Hand; free: Hand }
type Cast = NonNullable<Gesture['action']>;
type Beat = [draw: Pose, release: Pose, finish: Pose];

const casts: Record<Cast, Beat> = {
  // Gather the elbows in one direction. The feet disappear before the uncoil.
  blink: [
    { torso: [.35,.92,-.17,-10,-6,-.65], sword: [13,-8,-33,.54,.42,-.76], free: [4,-12,31,-.38,.42,.9] },
    { torso: [.42,-.37,.18,-11,4,.81], sword: [34,-14,-8,.94,.08,-.38], free: [28,-11,17,.77,.25,.61] },
    { torso: [.15,-.14,.06,-4,2,.39], sword: [27,-18,5,.93,.17,.31], free: [21,-14,19,.83,.22,.55] },
  ],
  // Draw high and away, cut down through the cast line, carry the tip across.
  wave: [
    { torso: [-.34,.38,-.12,4,-5,-.21], sword: [32,18,6,.93,.52,-.16], free: [27,19,16,.88,.42,.19] },
    { torso: [.37,-.32,.14,-7,5,.6], sword: [9,2,37,.29,.06,1], free: [8,-4,37,.43,.1,.89] },
    { torso: [.23,-.57,.14,-5,4,.99], sword: [20,-14,30,-.46,.02,.89], free: [24,-17,-7,.96,.1,-.28] },
  ],
  // The empty hand throws. The sword opens in opposition, clear of the flight.
  dagger: [
    { torso: [.26,-.68,.32,-9,7,.92], sword: [7,-12,34,.24,.27,.94], free: [35,17,-9,.82,.48,-.4] },
    { torso: [.28,.21,-.18,-5,-6,-.71], sword: [30,-13,-17,.9,.09,-.4], free: [22,13,31,.1,.21,1] },
    { torso: [.19,.49,-.16,-3,-6,-1], sword: [28,-20,-14,.98,.14,.05], free: [25,3,30,-.34,.1,.95] },
  ],
  // Shoulder behind the planted heel, edge across the line, then low on
  // the far side. Keep the off hand outside the helmet through the turn.
  melee: [
    { torso: [-.12,.87,-.16,-5,-5,-.72], sword: [27,24,5,.78,.55,-.38], free: [12,-7,34,.23,.43,.88] },
    { torso: [.25,-.52,.13,-9,6,.49], sword: [9,5,38,-.11,.04,1], free: [30,-12,-20,.91,.18,-.38] },
    { torso: [.32,-1.06,.14,-9,5,1.27], sword: [2,1,37,-.93,-.17,.32], free: [26,-14,-17,.83,.18,-.52] },
  ],
};
// A stopped swing kicks the wrist up and the weight back over the rear leg.
const rebound: Pose = {
  torso: [-.21,.32,-.14,-2,-6,.88], sword: [21,16,16,.6,.79,.05], free: [26,-14,8,.84,.32,.28],
};
const stagger: Pose = {
  torso: [-.46,.43,-.28,-8,-7,.73], sword: [25,-15,-5,.73,-.18,-.42], free: [31,6,-14,.93,.03,-.3],
};
const brace: Pose = {
  torso: [.18,-.28,.08,-8,2,.46], sword: [3,-12,33,-.74,.52,.43], free: [8,-15,32,-.53,.54,.69],
};
const parry: Pose = {
  torso: [-.23,.29,-.16,-6,-5,-.53], sword: [30,4,20,.87,.48,.26], free: [25,-9,23,.86,.28,.4],
};
const fold: Pose = {
  torso: [.5,-.23,.04,-13,0,.35], sword: [3,-13,24,-.32,.79,.52], free: [5,-10,23,-.28,.73,.63],
};
const spring: Pose = {
  torso: [-.18,.31,-.12,5,1,-.69], sword: [33,9,1,.96,.33,-.15], free: [31,5,8,.87,.46,.24],
};

function mix(a: number[], b: number[], weight: number) {
  for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * weight;
}

// One scratch pose per rig. The endpoints depend on simulation time, so a
// paused, skipped or slow render frame never has to advance the animation.
export function poseSampler() {
  const torso: Stance = [0,0,0,0,0,0];
  const sword: Hand = [0,0,0,.83,.27,.44];
  const free: Hand = [0,0,0,.83,.27,.44];
  const result = { torso, sword, free };
  function blend(key: Pose, weight: number) {
    if (!weight) return;
    mix(torso,key.torso,weight);
    mix(sword,key.sword,weight);
    mix(free,key.free,weight);
  }
  return (g: Gesture, moving: boolean, stride: number) => {
    torso.fill(0);
    torso[0] = moving ? .14 : 0;
    torso[1] = .09 * stride;
    torso[3] = Math.abs(stride) * 4;
    sword[0] = 11;
    sword[1] = -16 + 4 * stride;
    sword[2] = 30 + 3 * stride;
    free[0] = 19;
    free[1] = -23 - 6 * stride;
    free[2] = 19 - 12 * stride;
    for (const hand of [sword,free]) {
      hand[3] = .83;
      hand[4] = .27;
      hand[5] = .44;
    }
    blend(brace,g.guard);
    blend(parry,g.deflect);
    blend(fold,Math.max(g.seal,g.rise));
    blend(spring,4 * g.rise * (1 - g.rise));
    blend(casts.blink[1],g.land);
    blend(casts.blink[2],2.2 * g.land * (1 - g.land));
    if (g.action) {
      const [draw,hit,finish] = casts[g.action];
      // Cross the gap directly between the two extremes, without passing
      // through the relaxed stance halfway through a swing.
      if (g.load) blend(draw,Math.min(1,g.load / (1 - g.drive)));
      if (g.action === 'melee') {
        // Weight the three keys directly. The wrist takes the long way
        // around the shoulder and the tip lags the elbow until contact.
        if (g.drive) blend(hit,Math.min(1,g.drive / (1 - g.follow)));
        blend(g.swordBlocked ? rebound : finish,g.follow);
        const sweep = 4 * g.load * g.drive;
        sword[0] += 12 * sweep;
        sword[1] += 6 * sweep;
        sword[3] += .58 * sweep;
        sword[4] += .09 * sweep;
        torso[1] -= .18 * sweep;
        torso[5] -= .32 * sweep;
      } else {
        blend(hit,g.drive);
        blend(finish,g.follow);
      }
    }
    blend(stagger,g.struck);
    return result;
  };
}
