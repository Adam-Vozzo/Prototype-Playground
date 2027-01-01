import { models } from '../chassis.ts';
import { surface } from './ambience.ts';
import { buffers, referenceRpm, type MotorModel } from './buffers.ts';
import { contacts, type MotorCue } from './contacts.ts';
import { tobiValve } from './tobi.ts';

export interface MotorState {
  rpm: number;
  /** Wheel speed magnitude in m/s, including in reverse. */
  speed: number;
  throttle: number;
  brake: number;
  slip: number;
  boost: number;
  tunnel: number;
  /** Forward gears are numbered from 1. Reverse is -1. */
  gear: number;
  cockpit: boolean;
  /** Surface water, 0–1. The road can stay wet beneath a roof. */
  wet?: number;
  /** Falling rain at the car, 0–1 with overhead shelter already applied. */
  rain?: number;
  /** Closest audible vehicle across the median, in the driver's frame. */
  oncoming?: { pan: number; level: number; rate: number; frequency: number };
}

const unit = (v: number) => Math.min(1, Math.max(0, v));
const fade = .012;
const voices = {
  aster: { rpm: 8100, body: 125, bass: 4, pipe: 435, bite: 3.2, inlet: 1120, bark: 3.6, whistle: 685 },
  ibis:  { rpm: 8500, body: 99, bass: 4.5, pipe: 368, bite: 2.1, inlet: 1540, bark: 2.6, whistle: 988 },
  tobi:  { rpm: 7600 + 330, body: 153, bass: 3.1, pipe: 548, bite: 3.4, inlet: 863, bark: 4.4, whistle: 627 },
};

/**
 * Select the Aster (false), Ibis (true) or Tobi ('tobi').
 * The caller owns the context, mute and master level. Speed is in m/s, dt in seconds.
 */
export function createMotor(ctx: AudioContext, output: AudioNode, model: MotorModel = false) {
  const bank = buffers(ctx, model);
  const mid = model === true;
  const tobi = model === 'tobi';
  const voice = tobi ? voices.tobi : mid ? voices.ibis : voices.aster;
  const sources: AudioScheduledSourceNode[] = [];
  const targets = new Map<AudioParam, number>();
  const sum = ctx.createGain();
  const outside = ctx.createGain();
  const powertrain = ctx.createGain();
  powertrain.connect(outside).connect(sum);

  function filter(type: BiquadFilterType, frequency: number, Q: number, gain = 0) {
    return new BiquadFilterNode(ctx, { type, frequency, Q, gain });
  }

  function level(input: AudioNode, destination: AudioNode) {
    const node = new GainNode(ctx, { gain: 0 });
    input.connect(node).connect(destination);
    return node.gain;
  }

  function loop(buffer: AudioBuffer, rate = 1) {
    const node = new AudioBufferSourceNode(ctx, { buffer, playbackRate: rate, loop: true });
    sources.push(node);
    return node;
  }

  const engine = loop(bank.crank, 850 / referenceRpm);
  const stems = engine.connect(ctx.createChannelSplitter(2));
  const pipe = filter('lowpass', 660, -.8);
  const intake = filter('lowpass', 1600, -1);
  stems.connect(pipe, 0);
  stems.connect(intake, 1);
  // Body and airbox resonances stay fixed as the crank orders sweep past.
  const exhaust = level(pipe.connect(filter('peaking', voice.body, 1.15, voice.bass))
    .connect(filter('peaking', voice.pipe, 2.25, voice.bite)), powertrain);
  const induction = level(intake.connect(filter('peaking', voice.inlet, 2, voice.bark)), powertrain);

  // Valve and cam noise follows individual strokes, but its acoustic
  // resonance stays put instead of dropping an octave at idle.
  const valves = new GainNode(ctx, { gain: .18 });
  stems.connect(valves.gain, 1);
  loop(bank.noise, .92).connect(filter('bandpass', 1520, 1.05)).connect(valves);
  const chatter = level(valves, powertrain);

  const compressor = ctx.createOscillator();
  const whistle = level(compressor, outside);
  sources.push(compressor);

  function bed(rate: number, center: number, q: number, destination = sum) {
    const source = loop(bank.noise, rate);
    const band = filter('bandpass', center, q);
    source.connect(band);
    return { frequency: band.frequency, gain: level(band, destination) };
  }

  const turbo = bed(1.19, tobi ? 1880 : 2450, tobi ? 2.38 : 1.44, outside);
  const valve = tobi ? bed(1.02, 2140, 7.2, outside) : undefined;
  const vent = valve ? tobiValve(valve.gain, valve.frequency) : undefined;
  const transmission = bed(1.13, 600, 26, outside);
  // Drive's reverse ratio reaches redline at 14 m/s. The idler follows
  // the wheels even while the clutch slips and the crank revs freely.
  const reverseRatio = models[tobi ? 2 : mid ? 1 : 0].redline / (14 * 60);
  let idler: { pitch: AudioParam; gain: AudioParam } | undefined;
  const wind = bed(.84, 960, .62);
  const tyres = bed(.69, 312, .89);
  const tread = bed(1.07, 760, 1.8);
  const ground = loop(surface(ctx, 'asphalt'), .5);
  const grit = filter('lowpass', 1150, -2);
  const contact = level(ground.connect(grit), sum);
  let roof: { gain: AudioParam; rate: AudioParam } | undefined;
  const skid = bed(.95, 910, 28);
  const rubber = bed(.81, 1620, 34);
  const pads = bed(1.21, 1600, 8);
  const fx = contacts(ctx, outside);

  // One distant engine and tyre wash, shared by the whole opposing stream.
  // Both start once, on first use, and leave with the other motor sources.
  function passingCar() {
    const side = new StereoPannerNode(ctx, { channelCount: 1, channelCountMode: 'explicit' });
    side.connect(sum);
    const car = loop(buffers(ctx).crank);
    const road = loop(bank.noise, 1.27);
    const band = filter('bandpass', 880, .68);
    const pipe = level(car.connect(filter('lowpass', 890, -1)), side);
    const hiss = level(road.connect(band), side);
    car.start(now, .43);
    road.start(now, .89);
    return { pan: side.pan, rate: car.playbackRate, frequency: band.frequency, pipe, hiss };
  }
  let traffic: ReturnType<typeof passingCar> | undefined;

  // Gate the send, not the tail. A gear change still echoes past the portal.
  const walls = new ConvolverNode(ctx, { buffer: bank.tunnel, disableNormalization: true });
  const reflection = level(outside, walls);
  walls.connect(filter('highpass', 92, -1)).connect(filter('lowpass', 4150, -2)).connect(sum);
  const glass = filter('lowpass', 15000, -2);
  const cabin = filter('lowshelf', 290, 0);
  const ceiling = ctx.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) curve[i] = .48 * Math.tanh((i / 1024 - 1) / .48);
  ceiling.curve = curve;
  // Crossfade immediate restarts without summing two full-level motors.
  const master = new GainNode(ctx, { gain: 0 });
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(1, ctx.currentTime + fade);
  sum.connect(filter('highpass', 31, -1)).connect(glass).connect(cabin).connect(ceiling).connect(master).connect(output);

  for (const source of sources) source.start();
  let gear = 0;
  let spool = 0;
  let load = 0;
  let time = 0;
  let distance = 0;
  let disposed = false;
  let now = ctx.currentTime;

  function follow(param: AudioParam, value: number, lag = .04) {
    if (targets.get(param) === value) return;
    targets.set(param, value);
    param.setTargetAtTime(value, now, lag);
  }

  function cue(kind: MotorCue, strength = 1, pan = 0) {
    if (disposed) return;
    const force = unit(strength);
    if (!fx.play(kind, force, Math.max(-1, Math.min(1, pan)))) return;
    if (kind === 'shift') {
      const now = ctx.currentTime;
      const torque = powertrain.gain;
      torque.cancelScheduledValues(now);
      torque.setValueAtTime(torque.value, now);
      torque.linearRampToValueAtTime(1 - .88 * force, now + .012);
      torque.setTargetAtTime(1, now + .064, .019);
      if (vent) vent(now, spool * force, true);
      else if (spool > .2) fx.play('vent', spool * .84 * force, .23);
    }
  }

  function update(dt: number, state: MotorState) {
    if (disposed) return;
    const step = Math.max(0, Math.min(.12, dt));
    time += step;
    const rpm = Math.min(voice.rpm, Math.max(850, state.rpm));
    const rev = (rpm - 850) / (voice.rpm - 850);
    // On the grid the clutch is open and Drive reports revs but no wheel
    // torque. Normal boost builds under load even before overboost is pressed.
    const freeRev = (1 - unit(state.speed / 2)) * unit((rpm - 1220) / 5350);
    const throttle = Math.max(unit(state.throttle), freeRev);
    const pressure = tobi ? .68 * throttle * unit((rpm - 1820) / 2370)
      : .54 * throttle * unit((rpm - 2050) / 3050);
    const overboost = unit(state.boost);
    const boost = pressure + (1 - pressure) * overboost;
    const speed = unit(state.speed / 82);
    const rolling = unit(state.speed / 9);
    const braking = unit(state.brake) * rolling;
    const slip = unit(state.slip) * rolling;
    now = ctx.currentTime;
    if (!gear) {
      engine.playbackRate.setValueAtTime(rpm / referenceRpm, now);
      spool = boost;
      load = throttle;
    } else if (state.gear !== gear) {
      // The selector already cues both changes of direction on the exact
      // physics tick. A menu, a seek or a late draw mustn't shift again.
      if (gear > 0 && state.gear > 0) cue('shift', .52 + .48 * Math.max(load, throttle));
    } else if (load - throttle > (tobi ? .33 : .4) && rev > .19) {
      if (vent) vent(now, spool, false);
      else if (spool > .18) fx.play('vent', spool, .23);
      if (rev > (tobi ? .55 : .46)) fx.play('burble', rev * (tobi ? .54 : .93), -.12);
    }
    gear = state.gear;
    const lag = boost > spool ? (tobi ? .093 : .14) : (tobi ? .255 : .32);
    spool += (boost - spool) * (1 - Math.exp(-step / lag));
    load += (throttle - load) * (1 - Math.exp(-step / .085));

    const wander = Math.sin(time * 7.7) + .56 * Math.sin(time * 18.1) + .32 * Math.sin(time * 31.9);
    const rpmJitter = 1 + wander * (.0013 + .013 * (1 - unit(rev * 7)));
    follow(engine.playbackRate, rpm * rpmJitter / referenceRpm, .022);
    // Drive allows up to 330 rpm of overshoot above the Tobi's redline.
    const limitRange = tobi ? 330 : 240;
    const limiter = unit(1 - (voice.rpm - rpm) / limitRange) * throttle * unit(Math.sin(time * 53) * 2);
    const body = .103 + .035 * rev + throttle * (.103 + .024 * spool + .025 * overboost);
    const air = .023 + .006 * rev + throttle * (.094 + .077 * rev + .026 * spool + .047 * overboost);
    if (tobi) {
      // A small plenum barks as the throttle opens. On the overrun the
      // inlet shuts quickly, leaving the pipe and front transaxle audible.
      const draw = unit(throttle - load);
      follow(pipe.frequency, 625 + rev * 860 + throttle * (775 + rev * 1180));
      follow(intake.frequency, 740 + rev * 1120 + throttle * (3060 + 780 * spool), .022);
      follow(exhaust, body * .98 * (1 - limiter * .69), .016);
      follow(induction, (air * (1.19 + draw * .76) + draw * .037) * (1 - limiter * .94), .012);
      follow(chatter, .061 + .078 * throttle + .051 * rev);
      follow(turbo.frequency, 1330 + 1260 * spool + 230 * rev, .065);
      follow(whistle, spool * (.0048 + throttle * .005 + .021 * Math.abs(boost - spool)));
      follow(turbo.gain, spool * (.059 + .126 * throttle));
    } else {
      follow(pipe.frequency, 510 + rev * 950 + throttle * (1120 + 1690 * rev));
      follow(intake.frequency, 1100 + (2540 + 990 * overboost) * throttle + 1450 * rev);
      follow(exhaust, body * (mid ? .95 : 1) * (1 - limiter * .61), .016);
      follow(induction, air * (mid ? 1.19 : 1) * (1 - limiter * .9), .016);
      follow(chatter, .074 + .057 * throttle + .049 * rev);
      follow(whistle, spool * (.006 + throttle * .0085));
      follow(turbo.gain, spool * (.047 + .074 * throttle));
    }
    const shaft = gear < 0 ? Math.max(0, Math.min(14, state.speed)) * reverseRatio : 0;
    if (shaft && !idler) {
      // Thirteen tooth contacts per turn, with a little eccentricity
      // either side of the mesh order and a quieter second harmonic.
      const orders = new Float32Array(27);
      orders[12] = .13; orders[13] = 1; orders[14] = -.08; orders[26] = .21;
      const wheel = new OscillatorNode(ctx, { frequency: shaft });
      wheel.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(orders.length), orders));
      idler = { pitch: wheel.frequency, gain: level(wheel, outside) };
      sources.push(wheel);
      wheel.start(now);
    }
    if (idler) {
      if (shaft) follow(idler.pitch, shaft, .018);
      follow(idler.gain, shaft ? unit(state.speed / 7) * (.011 + .006 * throttle) : 0, .022);
    }
    const mesh = gear < 0 ? Math.max(32, 13 * shaft) : ((tobi ? 13 : 16) + gear * .5) * rpm / 60;
    follow(transmission.frequency, mesh, .025);
    follow(transmission.gain, rolling * (gear < 0 ? .18 + .025 * throttle : .154 - .08 * throttle));
    follow(compressor.frequency, voice.whistle + 370 * rev + (tobi ? 1660 : 1370) * spool + 15 * wander, .076);

    const interior = state.cockpit ? 1 : 0;
    const flutter = Math.sin(time * 21.7) + .46 * Math.sin(time * 38.2);
    const gust = Math.sin(time * 1.91) + .45 * Math.sin(time * 3.17);
    const tunnel = unit(state.tunnel);
    const wet = unit(state.wet ?? 0) * (1 - .78 * tunnel);
    const rain = unit(state.rain ?? 0);
    distance += Math.max(0, state.speed) * step;
    // A wheel crosses the same patches faster as it accelerates. Spray
    // needs both water and motion, and stays low under the sound of a skid.
    const patch = .16 * Math.sin(distance * .127) + .12 * Math.sin(distance * .333) + .07 * Math.sin(distance * .77);
    const roll = Math.sqrt(speed);
    const spray = wet * unit((state.speed - 4) / 27) * (.52 + .48 * speed);
    // Only delivered overboost opens the wind band. Ordinary spool,
    // an empty accumulator and the selector's torque cut add no rush.
    const rush = speed ** 1.58 * (.176 + .014 * wander + .023 * gust) * (1 + .12 * overboost);
    follow(wind.gain, rush * (1 - interior * .43) * (1 - tunnel * .4) * (1 - .16 * spray), .12);
    follow(wind.frequency, 625 + speed * (576 + 110 * gust - 220 * tunnel + 136 * spray + 155 * overboost));
    const car = state.oncoming;
    if (car) {
      traffic ??= passingCar();
      follow(traffic.pan, car.pan, .018);
      follow(traffic.rate, car.rate, .018);
      follow(traffic.frequency, car.frequency * (1 + .37 * wet), .021);
    }
    if (traffic) {
      const presence = (car?.level ?? 0) * (1 - .36 * interior);
      follow(traffic.pipe, .13 * presence, .027);
      follow(traffic.hiss, (.32 + .042 * wet) * presence, .022);
    }
    follow(tyres.gain, roll * (.202 + .025 * patch + .012 * flutter - .025 * spray) + .076 * braking);
    follow(tyres.frequency, 218 + speed * (255 - 49 * wet));
    follow(ground.playbackRate, .48 + .83 * roll, .095);
    follow(grit.frequency, 825 + 575 * speed + 1760 * spray, .075);
    follow(contact, (.094 * roll + .193 * spray) * (1 + patch) * (1 - .61 * slip), .031);
    if (rain && !roof) {
      const patter = loop(surface(ctx, 'roof'));
      // These impacts reach the driver through the roof itself, above
      // the windscreen's cutoff. Roll off the fine spray independently.
      const panel = patter.connect(filter('bandpass', 1610, .63));
      roof = { gain: level(panel, cabin), rate: patter.playbackRate };
      patter.start(now);
    }
    if (roof) {
      follow(roof.rate, .91 + .22 * speed + .07 * rain, .25);
      follow(roof.gain, rain * (.104 + .052 * interior + .041 * speed) * (1 - .34 * slip), .031);
    }
    follow(tread.gain, .063 * braking + .35 * slip, .027);
    follow(tread.frequency, 660 + speed * 350);
    const squeal = 648 + 324 * slip + 153 * speed + 74 * flutter;
    follow(skid.gain, 1.65 * slip, .027);
    follow(skid.frequency, squeal, .024);
    follow(rubber.gain, .74 * slip * slip, .024);
    follow(rubber.frequency, squeal * 1.81 - 32 * wander, .033);
    follow(pads.gain, braking * (.23 + .17 * speed));
    follow(pads.frequency, 1300 + 690 * speed + 55 * wander);

    follow(reflection, .76 * tunnel, .078);
    follow(glass.frequency, interior ? 2080 : 15000, .052);
    follow(cabin.gain, interior ? 3.3 : 0, .06);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    const disconnect = () => {
      engine.onended = null;
      master.disconnect();
      for (const source of sources) {
        source.stop();
        source.disconnect();
      }
      fx.stop();
      walls.disconnect();
      sources.length = 0;
      targets.clear();
    };
    if (ctx.state !== 'running') return disconnect();
    const now = ctx.currentTime;
    const end = now + fade;
    const current = master.gain.value;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(current, now);
    master.gain.linearRampToValueAtTime(0, end);
    engine.onended = disconnect;
    engine.stop(end);
  }

  return { update, cue, dispose };
}
