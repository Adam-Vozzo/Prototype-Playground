import { runningGear } from '../../cars/wheel-angles.ts';
import { clamp, randomStream, smooth } from '../../route.ts';
import { ridge, spanIn, spanOut } from '../route.ts';
import { field } from './field.ts';
import { makeBank } from './textures.ts';

export interface PassSoundState {
  /** Uphill world station, including on the descent. X is driver's right. */
  s: number;
  down: boolean;
  x: number;
  /** Absolute m/s and simulation seconds. */
  speed: number;
  clock: number;
  wet: number;
  cabin: boolean;
  /** Index into the fleet's running gear. Defaults to the Aster. */
  car?: number;
  brake: number;
  slide: number;
}

const span = (spanOut - spanIn) / 3;
const band = (s: number, start: number, end: number, fade: number) =>
  smooth(1 + Math.min(s - start, end - s) / fade);

function enter(ctx: AudioContext, bus: AudioNode, bank: ReturnType<typeof makeBank>,
  random: () => number, first: PassSoundState) {
  const mix = field(ctx, bus, bank);
  const wash = mix.bed('spray', random(), .13), leaves = mix.bed('cedar', random(), .093);
  const near = mix.bed('air', random(), .056), far = mix.bed('air', random(), .14);
  const deck = mix.bed('steel', random(), .029), grit = mix.bed('paint', random(), .013);
  const foam = mix.bed('spray', random(), .23), canopy = mix.bed('cedar', random(), .15);
  let wheels = runningGear[first.car ?? 0] ?? runningGear[0];
  let previous = first.s, clock = first.clock, down = first.down, speed = first.speed;
  let drawn = ctx.currentTime, bird = 0;
  let frontJoint = -1, frontClock = 0, frontAt = 0;

  function axles(state: PassSoundState, dt: number, sign: number) {
    const { s, wet, brake, cabin } = state;
    const distance = sign * (s - previous), elapsed = state.clock - clock;
    // Slow replays can show one physics tick for several draws.
    const now = ctx.currentTime, frame = clamp(Math.max(dt, now - drawn), 0, .1);
    const gear = runningGear[state.car ?? 0] ?? runningGear[0];
    const jump = state.down !== down || gear !== wheels || elapsed < 0 || elapsed > frame + .017 || distance < 0
      || distance > .13 + elapsed * Math.max(speed, state.speed) * 1.18;
    wheels = gear;
    if (jump) {
      frontJoint = -1;
      mix.seek();
    } else if (elapsed > 0 && distance > 0 && s > spanIn - 40 && s < spanOut + 40) {
      // Test each axle separately. A stop astride a joint leaves the rear
      // completely quiet until it crosses. Preserve spacing within a draw.
      for (let j = 0; j <= 3; j++) {
        const joint = spanIn + j * span;
        // Warm the three buffers separately on approach. No synthesis work
        // is needed on the contact frame in a continuous run.
        const ahead = sign * (joint - s);
        if (ahead > 0 && ahead < 38) {
          if (ahead > 26) bank.bed('steel');
          else bank.axle(j * 2 + (ahead < 14 ? 1 : 0));
        }
        for (let rear = 0; rear < 2; rear++) {
          const travel = sign * (joint - previous) + (rear ? wheels.body.rearZ : wheels.body.frontZ);
          if (travel <= 0 || travel > distance) continue;
          const u = travel / distance, velocity = speed + (state.speed - speed) * u;
          const load = (rear ? .91 - .12 * brake : 1 + .12 * brake) * (1 - .11 * wet);
          const force = smooth(velocity / 2.1) * Math.sqrt(clamp(velocity / 54)) * (.54 + random() * .044);
          if (force < .001) continue;
          const rate = .91 + .11 * clamp(velocity / 74) + random() * .053;
          const stamp = clock + u * elapsed;
          let at = now + u * frame;
          if (!rear) {
            frontJoint = j;
            frontClock = stamp;
            frontAt = at;
          } else if (frontJoint === j) {
            // Remove draw jitter from the measured time between axles at
            // 1x, half or quarter speed. Keep a mid-pair speed change.
            const gap = stamp - frontClock, heard = at - frontAt;
            const expected = frontAt + gap * (heard < 1.5 * gap ? 1 : heard < 3 * gap ? 2 : 4);
            if (Math.abs(at - expected) < .014) at = Math.max(now, expected);
            frontJoint = -1;
          }
          const hit = mix.voice(bank.axle(j * 2 + rear), true, at, force * load * (cabin ? 1.07 : 1),
            state.x * .042 + (rear ? -.044 : .033), rate);
          hit.pan.setTargetAtTime(state.x * .15, at + .017, .018);
        }
      }
    }
    if (jump || elapsed > 0) drawn = now;
    clock = state.clock;
    previous = s;
    speed = state.speed;
    down = state.down;
    return jump ? 0 : elapsed;
  }

  function paint(state: PassSoundState, sign: number) {
    const { s, x, speed, slide, wet } = state;
    let amount = 0, side = 0;
    if (speed > .3 && Math.abs(x) > 2.6) {
      for (const turn of ridge.turns) {
        if (s < turn.start) break;
        if (s > turn.end || Math.abs(turn.arc) < 130) continue;
        side = sign * Math.sign(turn.arc);
        // asphalt.ts lays a 21 cm stripe on a 5.3 m repeat, then a
        // 51 cm two-colour shoulder within 26 m of the apex.
        for (let rear = 0; rear < 2; rear++) {
          const tyre = x * side + wheels.halfTrack[rear];
          const at = s - sign * (rear ? wheels.body.rearZ : wheels.body.frontZ);
          const dash = 1 - smooth((Math.abs(tyre - 3.75) - .052) / .194);
          const tip = smooth((26 - Math.abs(at - (turn.start + turn.end) * .5)) / 14);
          const crown = tip * (1 - smooth((Math.abs(tyre - 4.48) - .146) / .22));
          const edge = smooth(Math.min(at - turn.start, turn.end - at) / 11);
          const hatch = Math.abs((at + 2.65) % 5.3 - 2.65);
          const block = Math.sin(at * Math.PI * 2 / 3);
          amount += edge * (rear ? .27 : .73) * (dash * (.22 + .54 * smooth((1.5 - hatch) / .58))
            + crown * (.88 + .12 * block));
        }
        break;
      }
    }
    const contact = Math.sqrt(clamp(speed / 40)) * (1 - .46 * slide) * (1 - .23 * wet);
    grit(.292 * contact * amount, side * .66, .63 + .63 * clamp(speed / 51));
  }

  function update(dt: number, state: PassSoundState) {
    const { s, x, down, speed, wet, cabin, clock: t } = state;
    const sign = down ? -1 : 1;
    mix.seat(cabin, speed, wet);
    const elapsed = axles(state, dt, sign);
    const moving = clamp(speed / 72), quiet = 1 - smooth((speed - 1.5) / 21);
    const rain = smooth((wet - .85) / .15);
    const east = ridge.frame(s).r.x * sign;
    const shore = 1 - smooth((s - 418) / 416);
    const gorge = band(s, spanIn, spanOut, 172);
    const trees = Math.max(.68 * band(s, 294, 488, 127), band(s, 1300, 2700, 150),
      band(s, 3350, 4800, 146), .84 * band(s, 5230, 5540, 158));
    const edge = Math.max(gorge, .71 * band(s, 2010, 2210, 190), .92 * band(s, 5710, 6060, 240));
    // Only the first and last 104 m runs have overhead steel. The middle
    // is an open lookout over the mouth of the cleft, on the uphill right.
    const z = Math.min(s - spanIn, spanOut - s);
    const truss = band(z, 13, span - 13, 10);
    const brace = truss * (.5 + .5 * Math.cos(z * Math.PI * 2 / 13)) ** 2;
    const windward = east * (1 - gorge) + sign * gorge;
    const proximity = clamp(.5 + x * windward * .126);
    const gust = .44 * Math.sin(t * .71 + s * .013) + .28 * Math.sin(t * 1.29 - s * .007)
      + .23 * Math.sin(t * .244 + 1.5);
    const open = (cabin ? .43 : 1) * (1 - .31 * state.slide);
    const breeze = open * (.018 + .008 * gust + .006 * rain + .006 * moving) * (1 - .22 * trees);
    const exposed = open * edge * (.029 + .089 * moving) * (.78 + .42 * proximity) * (1 - .44 * truss);
    far(breeze * 1.09 + exposed * .26, sign * (-.57 - .095 * gust), .79 + .054 * gust);
    near(breeze + exposed * (1 + .23 * gust + .24 * brace), sign * .46 + windward * .26,
      1.22 + .23 * moving + .107 * gust + .17 * edge);
    // A wave breaks out on the right and then drains back down the beach.
    // Decouple the far crowns from the closer, brighter flutter of needles.
    const swell = .46 + .29 * Math.sin(t * .906 - 1.2) + .17 * Math.sin(t * 1.51) + .08 * Math.sin(t * .39);
    const water = open * shore * (.19 + .81 * quiet);
    wash(water * (.02 + .05 * swell), east * .68, .79 + .11 * swell);
    foam(water * (.024 + .014 * Math.sin(t * 1.13 - 2.4) + .012 * swell), east * .09, .59);
    const grove = open * trees * (.51 + .49 * quiet);
    leaves(grove * (.025 + .014 * gust + .017 * rain), sign * (-.68 + .12 * gust), .9 + .21 * rain + .09 * gust);
    canopy(grove * (.032 + .009 * Math.sin(t * 1.68) + .009 * gust), sign * .63, .65 + .052 * gust);
    const roll = Math.sqrt(clamp(speed / 52)) * smooth((z + 1.4) / 5);
    deck(roll * (.077 + .125 * truss + .058 * brace) * (1 - .13 * wet), .066 * x,
      .90 + .157 * moving);
    paint(state, sign);
    // Count only time spent listening here. A restart does not call a bird
    // back to the grid, and driving through a sector does not cue one.
    const coast = shore > trees;
    const life = Math.max(trees, shore);
    const still = life * quiet * (1 - rain);
    if (still > .38) {
      bank.rest -= elapsed * still;
      if (bank.rest <= 0) {
        bird = (bird + 1 + Math.floor(2 * random())) % 3;
        const pan = coast ? east * .68 : sign * (random() > .5 ? -.72 : .67);
        mix.voice(bank.bird(coast, bird), false, ctx.currentTime, open * still * (coast ? .029 : .024),
          pan, .94 + .13 * random());
        bank.rest = (coast ? 12 : 6) + random() * (coast ? 17 : 12);
      }
    }
  }
  return { update, leave() { mix.leave(); return mix.release; } };
}

/** No buffers or audio graph until the first non-null pass frame. */
export function createPassSound(ctx: AudioContext, bus: AudioNode) {
  let bank: ReturnType<typeof makeBank> | undefined;
  let random: (() => number) | undefined;
  let room: ReturnType<typeof enter> | undefined, release: (() => void) | undefined;
  let disposed = false;
  function update(dt: number, state: PassSoundState | null) {
    if (disposed) return;
    if (state) {
      room ??= enter(ctx, bus, bank ??= makeBank(ctx), random ??= randomStream(38519), state);
      room.update(dt, state);
    } else if (room) {
      release?.();
      release = room.leave();
      room = undefined;
    }
  }
  function dispose() {
    if (disposed) return;
    update(0, null);
    disposed = true;
    bank = undefined;
  }
  return { update, dispose };
}
