import * as T from 'three';
import type { Resident } from '../characters/landing';

export type ActingCue = {
  kind: 'talk' | 'listen' | 'fountain' | 'lamp' | 'post' | 'garden';
  elapsed: number;
  duration: number;
  emphasis: number;
  line: number;
  partnerHeight?: number;
};

const performances: Record<Resident, Partial<Record<ActingCue['kind'], string>>> = {
  Vey: { post: 'Read the Seal', garden: 'Moth Mail', lamp: 'Startled Quills' },
  Marrow: { fountain: 'Sound the Bell', post: 'Court Bow' },
  Rook: { lamp: 'Scan the Horizon', post: 'Salt Oath' },
  Sable: { garden: 'Fan Flourish', post: 'Curtain Call' },
  Wick: {},
  Brine: {},
  Mirren: {},
};

// Eyes above the pavement in town units. The long bill and the bell-keeper's
// projected face each extend well beyond the neck pivot.
export const eyes: Record<Resident, number> = {
  Vey: 2.55,
  Marrow: 2.21,
  Rook: 3.13,
  Sable: 2.81,
  Wick: 3.23,
  Brine: 1.92,
  Mirren: 2.56,
};
// Give listeners their own breath and nod cadence to keep reactions
// from landing on exactly the same beats as the speaker's gestures.
const cadence: Record<Resident, number> = {
  Vey: 1.17,
  Marrow: 0.93,
  Rook: 0.77,
  Sable: 0.88,
  Wick: 1.07,
  Brine: 0.84,
  Mirren: 1.11,
};
const rad = Math.PI / 180;
const smooth = T.MathUtils.smoothstep;
const { sin, cos } = Math;

// Author offsets in the design axes so a bend at a rolled elbow still lifts
// the hand forward. The single frame is rewritten in place. Three's mixer
// owns every channel, including the return from a gesture to an interrupted
// walk. This avoids accumulating tiny joint offsets when paused or orbiting.
function gestureTrack(body: T.Group, idle: T.AnimationClip) {
  const pose = idle.clone();
  pose.name = 'Exchange';
  pose.duration = 1;
  const base = new Map<string, { parent: T.Quaternion; bind: T.Quaternion; dst: Float32Array }>();
  const shapes = new Map<string, Float32Array>();
  for (const track of pose.tracks) {
    track.trim(0, 0);
    const [label, channel] = track.name.split('.');
    if (channel === 'morphTargetInfluences') shapes.set(label, track.values);
    if (channel !== 'quaternion') continue;
    const parent = new T.Quaternion();
    const joint = body.getObjectByName(label)!;
    for (let p = joint.parent; p && p !== body; p = p.parent) parent.premultiply(p.quaternion);
    base.set(label, {
      parent: parent.clone().invert(),
      bind: parent.multiply(new T.Quaternion().fromArray(track.values)),
      dst: track.values,
    });
  }
  const e = new T.Euler(),
    q = new T.Quaternion();
  function rotate(label: string, x = 0, y = 0, z = 0, local = false) {
    const { parent, bind, dst } = base.get(label)!;
    q.setFromEuler(e.set(x * rad, y * rad, z * rad, 'YXZ'));
    if (local) q.premultiply(bind);
    else q.multiply(bind);
    q.premultiply(parent).toArray(dst);
  }
  return { pose, rotate, shapes };
}

export function acting(name: Resident, body: T.Group, mixer: T.AnimationMixer, clips: T.AnimationClip[]) {
  const clip = (key: string) => clips.find((c) => c.name === key)!;
  const idle = mixer.clipAction(clip('Idle')),
    walk = mixer.clipAction(clip('Walk'));
  const { pose, rotate, shapes } = gestureTrack(body, idle.getClip());
  let current: T.AnimationAction | undefined;
  let blend = 0,
    voice = 0,
    accent = 0;
  function play(cue: ActingCue) {
    const { elapsed: t, kind, line } = cue;
    const u = t / cue.duration;
    const dialogue = kind === 'talk' || kind === 'listen';
    const pulse = (inAt: number, peak: number, hold: number, outAt: number) =>
      smooth(t, inAt, peak) * (1 - smooth(t, hold, outAt));
    const beat = dialogue ? cadence[name] * t : t;
    const breath = sin(beat * 2.26),
      tilt = sin(beat * 1.65 + 0.4),
      sway = cos(2.55 * beat);
    const flourish = dialogue
      ? voice * (0.53 + 0.22 * tilt + 0.19 * accent + 0.07 * cos(line * 1.91))
      : pulse(0.48, 1.68, 3.72, 5.24);
    const toss = kind === 'fountain' ? pulse(0.44, 1.09, 1.23, 2.11) : 0;
    const cast = kind === 'fountain' ? pulse(0.28, 0.71, 0.76, 1.08) : 0;
    const lift = kind === 'lamp' ? pulse(0.12, 1.57, 3.41, 5.49) : 0;
    const welcome = kind === 'post' ? pulse(0.56, 1.9, 3.52, 4.94) : 0;
    const catchWing = kind === 'garden' ? pulse(0.53, 1.84, 3.43, 4.87) : 0;
    const look = dialogue
      ? T.MathUtils.clamp(Math.atan2(eyes[name] - (cue.partnerHeight ?? eyes[name]), 2.5) / rad, -12, 12)
      : kind === 'lamp'
        ? -13 * lift
        : kind === 'fountain'
          ? 11 * pulse(0.92, 2.11, 3.53, 5.18)
          : 5 * welcome - 4 * catchWing;
    const nod = dialogue
      ? (1 - voice) * Math.pow(Math.max(0, sin(beat * 3.75)), 5) * 6 + voice * (2 * breath - 3.5 * accent)
      : -3 * cos(u * Math.PI) * sin(t * 2) * flourish;
    const head = look + nod;
    const turn = dialogue ? 3.4 * tilt : (catchWing * 14 + lift * 6) * sin(2 * t) + 3 * sway;
    const lean = dialogue ? (1 - voice) * 5 : 3;
    switch (name) {
      case 'Vey': {
        // The packet stays tucked into the left glove. Lead the outside arm
        // around the satchel before extending the wrist over the water.
        rotate('Breath', 1.35 * breath + 0.8 * lean, 2 * tilt);
        rotate('Listening', 0.82 * head - 4, -5 + turn, -lean + 2.8 * sway);
        for (const s of [-1, 1]) rotate('Plumose_antenna_' + s, -5 * accent, 0, s * 7 * (sway + accent));
        const swing = flourish * 0.32 + toss * 0.68;
        rotate('Shoulder_1', -8 * swing, 0, 13 * swing);
        rotate('Elbow_1', -62 * swing + 11 * cast, 0, 3 * swing);
        rotate('Wrist_1', 13 * toss - 6 * cast, 0, 7 * swing);
        shapes.get('Red_dispatch_·_shoulder_cape')![1] = swing * 0.39;
        break;
      }
      case 'Marrow': {
        // Leave the tender, rope and sheave coupled. The two fins spread
        // with individual stresses and the pendulum settles a beat late.
        rotate('Listening', 0.54 * head - 1, turn - 6, lean + 2 * tilt);
        rotate('Striker__cock', 0, 0, 12 * flourish + 6 * accent);
        rotate('Dead_slow', 3 * breath, 0, 4 * sin(3.5 * t - 0.45));
        rotate('Clapper', -4 * breath, 0, -12 * sin(3.5 * t - 1));
        rotate('Depth_gauge', 0, 0, 39 * sway + 44 * accent);
        for (const s of [-1, 1]) {
          const spread = 4 * tilt + 8 * voice + 10 * accent + 11 * lift;
          rotate('Gill_' + s, 0, s * 3 * breath, s * spread);
          rotate('Ear_weight_' + s, -0.6 * head, 0, -s * spread * 0.6 + 2 * breath);
        }
        break;
      }
      case 'Rook': {
        // His right hand anchors the gaff. Gesture only with the free paw.
        rotate('Watch', head * 0.78 - 2, turn * 0.6 + 10, lean * 0.55 + 2 * sway);
        rotate('Call', voice + 14 * accent);
        rotate('Low_swish', 3 * sway, 18 * sin(2.3 * t - 0.7));
        for (const s of [-1, 1]) rotate('Listen_' + s, 6 * breath, 0, s * (4 * tilt - 6 * accent));
        rotate('Shoulder_-1', -11 * flourish - 9 * toss, 0, -3 * flourish);
        rotate('Elbow_-1', -28 * flourish - 18 * toss + 12 * cast);
        rotate('Wrist_-1', 11 * toss - 5 * cast, 8 * flourish);
        break;
      }
      case 'Sable': {
        rotate('Encore', 0.78 * head - 3, turn - 10, lean - 3 * breath);
        const face = shapes.get('Powder_·_cheeks_and_brow')!;
        const blink = pulse(0.79, 0.88, 0.91, 1.04) + pulse(3.86, 3.98, 4, 4.15) + pulse(7.42, 7.53, 7.58, 7.71);
        face[0] = 0.65 * accent;
        face[1] = 0.15 * voice * (1 - accent);
        face[2] = face[3] = blink;
        rotate('Earring', 0, 3 * head, 5 * sin(3 * t - 0.41));
        rotate('Elbow_-1', 22 * flourish + 27 * toss - 6 * cast, 2 * tilt);
        rotate('Wrist_-1', -12 * flourish + 19 * toss, 0, 8 * tilt);
        break;
      }
      case 'Brine': {
        // Raise the fish on their stringer. Gravity keeps both bream
        // vertical beneath the hand, with a small delayed counter-swing.
        const heave = 10 * flourish + 12 * pulse(0.48, 1.16, 2.88, 4.71) + 2 + 1.4 * sway;
        rotate('Breath', 1.2 * breath, 0, 1.8 * tilt);
        rotate('Watch', 0.36 * head - 2, 4 + turn, -0.15 * lean + 1.2 * tilt - 1.35 * accent);
        rotate('Squall', 1.4 * breath, 0, 1.3 * tilt);
        rotate('Shoulder_1', -heave * 1.22, 0, 4);
        rotate('Elbow_1', 0.17 * heave);
        rotate('Wrist_1', 1.05 * heave, 0, -4);
        rotate('Stringer', 3 * sin(t * 3 - 0.7), 0, 1.4 * sway);
        rotate('Shoulder_-1', -12 * flourish - 19 * toss, 0, -6 * flourish);
        rotate('Elbow_-1', -29 * flourish - 18 * toss + 9 * cast);
        rotate('Wrist_-1', 18 * toss, 0, -9 * flourish);
        break;
      }
      case 'Wick': {
        // Shoulder and elbow pitch forward in the same plane. Subtract
        // their total rotation at the wrist to keep the bail level.
        const hoist = lift * 36 + (welcome + catchWing) * 29 + toss * 12 + voice * (11 + 4 * tilt);
        rotate('Arm_1', -0.91 * hoist - 56 * lift);
        rotate('Forearm_1', -0.09 * hoist + 56 * lift);
        rotate('Hand_1', hoist);
        rotate('Beacon', 6 * sin(3.49 * t - 0.3) * flourish + 4 * breath);
        rotate('Neck', 0.33 * head + 2.7 * breath, turn * 0.33);
        rotate('Watch', 0.67 * head + 2 * accent, turn * 0.67, lean + 2 * tilt);
        rotate('Plumes', 5 * sin(2.58 * t - 0.65));
        rotate('Tails', -5 * sway, 3 * tilt);
        rotate('Arm_-1', -12 * flourish - 22 * toss, 0, -6 * flourish);
        rotate('Forearm_-1', -32 * flourish - 20 * toss + 11 * cast);
        rotate('Hand_-1', 24 * toss, 0, -6 * flourish);
        break;
      }
      case 'Mirren': {
        const twirl = kind === 'garden' ? 360 * smooth(t, 0.7, 4.68) : 13 * sin(t * 1.68);
        rotate('Whiskers', 0.76 * head - 4, turn + 8, -lean + 0.75 * tilt);
        rotate('Bumbershoot', 0, twirl, 0, true);
        rotate('Stay', 1.65 * breath + 3 * welcome, 2 * tilt, 1.35 * sway);
        rotate('Brush', 3 * tilt, 13 * sin(t * 2.13 - 0.7) + 6 * accent, 3 * sway);
        for (const s of [-1, 1]) {
          rotate('Bell_' + s, -0.54 * head, 0, 5 * sin(t * 3.6 - 0.3));
          rotate('Tuft_' + s, -3 * accent, 0, s * (6 * accent + 3 * breath));
        }
        rotate('Shoulder_-1', -17 * flourish - 23 * toss, 0, -5 * flourish);
        rotate('Cuff_-1', -29 * flourish - 16 * toss + 8 * cast);
        rotate('Fingers_-1', 24 * toss, 3 * sway, 6 * flourish);
        break;
      }
    }
  }
  return (dt: number, cue: ActingCue | undefined) => {
    if (!cue && !current) return;
    const weight = cue
      ? smooth(cue.elapsed, 0, 0.45) * (1 - smooth(cue.elapsed, cue.duration - 0.53, cue.duration))
      : 0;
    blend = cue ? weight : Math.max(0, blend - dt * 5);
    if (!blend) {
      if (current) {
        current.stop();
        mixer.update(0);
        current = undefined;
      }
      voice = accent = 0;
      return;
    }
    if (cue) {
      voice = T.MathUtils.damp(voice, Number(cue.kind === 'talk'), 8.5, dt);
      accent = T.MathUtils.damp(accent, cue.emphasis, 21, dt);
      const selected = performances[name][cue.kind];
      const take = selected ? clip(selected) : pose;
      if (!selected) play(cue);
      const action = mixer.clipAction(take);
      if (current !== action) {
        current?.stop();
        current = action;
        current.reset().play();
        current.paused = true;
      }
      current.time = (take.duration * cue.elapsed) / cue.duration;
    }
    // The caller has already advanced locomotion for this frame. Evaluate
    // the weighted performance at that instant without advancing time twice.
    const a = idle.weight,
      b = walk.weight;
    idle.setEffectiveWeight(a * (1 - blend));
    walk.setEffectiveWeight(b * (1 - blend));
    current!.setEffectiveWeight(blend);
    mixer.update(0);
    idle.setEffectiveWeight(a);
    walk.setEffectiveWeight(b);
  };
}
