import { streetAnchor, streetVoices } from './street.ts';
import type { RoadsideSound } from '../freeway/foot/listen.ts';
import { sequence, type Contact } from './foley.ts';
import { textures, type Bank, type Texture } from './textures.ts';

export interface BayAudioState {
  x: number;
  z: number;
  /** Radians, clockwise from -Z. Positions and eye height are in metres. */
  yaw: number;
  height: number;
  speed: number;
  /** One increment per footfall. Missed frames can skip counts. */
  step: number;
  walk: boolean;
  wet: number;
  car: 0 | 1 | 2;
  /** 0 in the open air, 1 seated with the door sealed. */
  sealed?: number;
  street?: RoadsideSound;
}

export type BayCue = 'draw' | 'exhale' | 'sip' | 'lighter' | 'stub' | 'tea' | 'switch' | 'fit' | 'can' | 'handle' | 'door' | 'keys' | 'jack' | 'catch' | 'brace' | 'latch';

const unit = (n: number) => Math.max(0, Math.min(1, n));
function smooth(n: number) {
  const x = unit(n);
  return x * x * (3 - 2 * x);
}

const levels: Record<BayCue, number> = {
  draw: .038, exhale: .032, sip: .054,
  lighter: .098, stub: .062, tea: .091, switch: .094, fit: .126, can: .138, handle: .146, door: .179, keys: .059, jack: .142,
  catch: .137, brace: .089, latch: .165,
};
const doors: [number, number][] = [[.907, .025], [-.907, .025]];
// X/Z anchors from on-foot/stations.ts and calls.ts. The same 'can' gesture
// means a machine dispense at the counter or a set-down at a delivery point.
const sites: Record<BayCue, [number, number][]> = {
  draw: [], exhale: [], sip: [],
  lighter: [], stub: [], tea: [], switch: [],
  fit: [[1.37, -9.18], [0, -1.89], [0, 1.947]],
  can: [[.101, 8.949], [-2.78, 9.869], [2.024, 13.716], [-22.72, -29.359]],
  catch: [], brace: [], latch: [],
  handle: doors,
  door: doors,
  keys: [[6.798, -9.3]],
  jack: [[-9.044, 3.23], [-3.41, -2.655]],
};

/** The caller owns context, effects level and limiter. The bay never moves
 * the shared Web Audio listener, fetches assets or runs a wall-clock timer. */
export function createBayAudio(ctx: AudioContext, bus: AudioNode) {
  const random = sequence(7139);
  let active: ReturnType<typeof open> | undefined;
  let retiring: (() => void) | undefined;
  let disposed = false;
  let clock = 0;

  function open(bank: Bank) {
    const sum = new GainNode(ctx, { gain: 0 });
    sum.connect(bus);
    // Closing the door shades exterior sound and reflected energy. The
    // latch, keys and other close contacts still reach the occupant directly.
    const exterior = new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 730, gain: 0 });
    const bed = new GainNode(ctx, { gain: 0 });
    bed.connect(exterior).connect(sum);
    const send = new GainNode(ctx, { gain: 1 });
    const walls = new ConvolverNode(ctx, { buffer: bank.room, disableNormalization: true });
    send.connect(walls).connect(new BiquadFilterNode(ctx, {
      type: 'lowpass', frequency: 3870, Q: -2,
    })).connect(exterior);
    const loops: AudioBufferSourceNode[] = [];
    const shots = new Set<AudioBufferSourceNode>();
    let swing: GainNode | undefined;
    const last = new Map<BayCue, number>();
    const targets = new Map<AudioParam, number>();
    const entered = ctx.currentTime;
    let now = entered;
    let x = 0, y = 0, z = 0, rightX = 1, rightZ = 0;
    let walking = false, step = 0, take = 0, car = 0;

    function follow(param: AudioParam, value: number, lag = .044) {
      if (targets.get(param) === value) return;
      targets.set(param, value);
      param.setTargetAtTime(value, now, lag);
    }

    // Each moving perspective uses a mono direct path. Round off the bearing
    // overhead or at arm's length, and shade the top end behind the head.
    function source(name: Texture, pitch: number, radius: number) {
      const phase = random();
      let running: AudioBufferSourceNode | undefined;
      const volume = new GainNode(ctx, { gain: 0 });
      const pan = ctx.createStereoPanner();
      const tone = new BiquadFilterNode(ctx, { type: 'lowpass', Q: -2 });
      tone.connect(volume).connect(pan).connect(bed);
      return (sx: number, sy: number, sz: number, level: number, cutoff = 8900, speed = 1) => {
        if (!running) {
          const buffer = bank.ready[name];
          if (!buffer || !level) return;
          const loop = new AudioBufferSourceNode(ctx, { buffer, playbackRate: pitch, loop: true });
          loop.connect(tone);
          loops.push(loop);
          loop.start(now, (buffer.duration * phase + (now - entered) * pitch) % buffer.duration);
          running = loop;
        }
        if (level === 0) { follow(volume.gain, 0); return; }
        follow(running.playbackRate, pitch * speed, .028);
        const dx = sx - x, dy = sy - y, dz = sz - z;
        const square = dx * dx + dy * dy + dz * dz;
        const inv = 1 / Math.sqrt(.72 + square);
        const behind = Math.max(0, (dz * rightX - dx * rightZ) * inv);
        const direct = 1 / (1 + square / (radius * radius));
        follow(volume.gain, level * direct * (1 - .14 * behind));
        follow(pan.pan, .84 * (dx * rightX + dz * rightZ) * inv, .024);
        follow(tone.frequency, cutoff * (.44 + .56 * direct) * (1 - .54 * behind));
      };
    }

    let road: ReturnType<typeof streetVoices> | undefined;
    let street: RoadsideSound | undefined;
    const fast = source('fan', 1, 3.74);
    const slow = source('fan', .774, 3.23);
    const cooler = source('vending', 1, 2.46);
    const bench = source('ballast', 1, 1.93);
    const left = source('ballast', .999, 2.29);
    const right = source('ballast', 1.001, 2.29);
    const mouth = source('duct', 1.13, 5.8);
    const shaft = source('duct', .84, 8.7);
    const quay = source('wash', .84, 11);
    const wake = source('wash', 1.06, 12);
    const drip = source('rain', .91, 8.1);
    const spray = source('rain', 1.05, 10.7);
    const basin = source('duct', .69, 36);

    function play(kind: Contact, level: number, side: number, pitch: number, variation = 0, output: AudioNode = sum) {
      if (shots.size >= 12 || level < .0005) return;
      const buffer = bank.contact(kind, variation);
      const clip = new AudioBufferSourceNode(ctx, { buffer, playbackRate: pitch });
      const gain = new GainNode(ctx, { gain: level });
      const pan = new StereoPannerNode(ctx, { pan: side });
      clip.connect(gain).connect(pan).connect(output);
      gain.connect(send);
      shots.add(clip);
      if (kind === 'handle') swing = gain;
      clip.onended = () => {
        if (swing === gain) swing = undefined;
        shots.delete(clip);
        clip.disconnect();
        gain.disconnect();
        pan.disconnect();
      };
      clip.start();
    }

    function side(sx: number, sz: number) {
      return ((sx - x) * rightX + (sz - z) * rightZ) / Math.hypot(sx - x, sz - z, 1);
    }

    function cue(kind: BayCue) {
      const t = ctx.currentTime;
      if (t - (last.get(kind) ?? -1) < .12) return;
      last.set(kind, t);
      // Skipping or reversing midway through boarding must not leave the
      // hinge stop playing after the door has already latched.
      if (swing && (kind === 'door' || kind === 'handle')) {
        swing.gain.setTargetAtTime(0, t, .006);
        swing = undefined;
      }
      const pitch = kind === 'door' ? [1, 1.061, 1.133][car] : kind === 'handle' ? 1 + .018 * car : 1;
      let pan = kind === 'lighter' ? -.23 : kind === 'draw' ? -.09 : kind === 'exhale' ? 0 : .08, best = Infinity, setDown = false;
      const anchor=street && streetAnchor(street, kind, car);
      if (anchor) pan = .56 * side(anchor[0], anchor[1]);
      if (walking && !street) for (const [i, [sx, sz]] of sites[kind].entries()) {
        const distance = Math.hypot(sx - x, sz - z);
        const facing = (sx - x) * rightZ - (sz - z) * rightX;
        const score = distance - .46 * facing;
        if (distance > 3.5 || score >= best) continue;
        best = score;
        pan = .47 * side(sx, sz);
        setDown = kind === 'can' && i > 0;
      }
      if (!street && (kind === 'catch' || kind === 'brace' || kind === 'latch')) {
        pan = .61 * side(0, [-2.04, 1.74, -1.63][car]);
      }
      const trim = levels[kind] * (walking ? 1 : .77) / (1 + .1 * Math.max(0, shots.size - 2));
      play(kind, trim * (setDown ? .69 : .94 + .12 * random()), pan, pitch * (.95 + .1 * random()), setDown ? 1 : 0);
    }

    let bleed = clock + 4 + 9 * random();
    let tick = clock + 1 + 6 * random();
    let mooring = clock + 3 + 13 * random();
    let cycling: boolean | undefined;

    function update(s: BayAudioState) {
      bank.prepare();
      now = ctx.currentTime;
      x = s.x;
      y = s.height;
      z = s.z;
      car = s.car;
      rightX = Math.cos(s.yaw);
      rightZ = Math.sin(s.yaw);
      const wet = unit(s.wet);
      const sealed = unit(s.sealed ?? 0);
      follow(sum.gain, 1, .022);
      follow(bed.gain, (s.walk ? 1 : .29) * (1 - .34 * sealed), .078);
      follow(exterior.gain, -19 * sealed, .038);
      street = s.street;
      let tread = false;
      let film = wet * smooth((z - 9.39) / 1.18);
      if (street) {
        const surface = (road ??= streetVoices(source))(street, clock, x, z, wet);
        follow(send.gain, surface.echo, .061);
        tread = surface.tread;
        film = surface.wetness;
      } else quayRoom(s,wet);

      // Baseline on entry or reset. A late frame only plays the newest foot.
      if (s.walk && walking && s.step > step) {
        take = (take + 1 + Math.floor(random() * 5)) % 6;
        const pace = unit(s.speed / 3.6);
        const pitch = .892 + .139 * pace + .114 * random();
        const level = (.062 + .053 * pace) * (.89 + .22 * random());
        const foot = s.step % 2 === 0 ? -.108 : .108;
        play('sole', level * (street ? .55 : 1) * (1 - .18 * film), foot, pitch * (street ? .94 : 1), take);
        if (tread) play('grate', level * .42, foot, pitch, take);
        if (film > .01) play('splash', level * film * (street ? .31 : .51), foot * 1.29, pitch, take);
      }
      step = s.step;
      walking = s.walk;
    }

    function quayRoom(s: BayAudioState,wet: number) {
      const apron = s.walk ? smooth((z - 8.85) / 2.75) : 0;
      const lane = s.walk ? smooth((-z - 9.2) / 3.1) : 0;
      const hall = 1 - .91 * apron - .75 * lane;
      follow(send.gain, .59 - .54 * apron + .37 * lane, .061);

      // Five vanes apiece, at workshop/air.ts's two angular velocities.
      const flutter = Math.sin(clock * 1.84 * 5);
      fast(9.05, 1.604, -4.39, hall * (.088 + .018 * flutter + .006 * Math.sin(clock * 1.84)));
      slow(9.05, 1.604, -3.078, hall * (.059 + .015 * Math.sin(clock * .69 * 5)));
      const duty = Math.sin(clock * .147 + 1.15) + .4;
      cooler(.124, .47, 9.11, hall * (.024 + .065 * smooth(duty * 3 + .5)));
      bench(1.424, 2.011, -9.506, hall * .048);
      left(-1.91, 3.19, -1.47, hall * (.023 + .004 * Math.sin(clock * 1.467)));
      right(1.91, 3.19, 1.47, hall * .025);
      // The lane bends left through the opening at (-6.82, -10).
      mouth(-6.82 - 2.4 * lane, 2.87, -10 - 3 * lane, .072 + .014 * Math.sin(clock * .83));
      shaft(-19.86, 2.92, -26.37, lane * (.085 + .019 * Math.sin(clock * .54)));

      // The shutter is 5.86 m across. Inside, hear the sea through that
      // aperture. Outside, separate the two wave fronts along the quay edge.
      const edge = smooth((Math.abs(x - 5.49) - 2.67) / 3.2);
      const port = (1 - .88 * lane) * (1 - .74 * edge * (1 - apron));
      const swell = Math.sin(clock * 1.197) + .61 * Math.sin(clock * .552);
      const open = smooth((z - 5) / 6);
      const cutoff = 1230 + 4520 * open;
      const water = port * (.017 + .034 * apron + .008 * open);
      quay(3.65 - 2.6 * apron, -.25, 10.38 + 9.8 * apron, water * (1 + .26 * swell), cutoff);
      wake(7.52 + 3.3 * apron, -.41, 10.59 + 9.9 * apron, water * (.91 - .18 * swell), cutoff);
      const rain = port * wet * (.014 + .013 * open + .021 * apron);
      drip(3.17, .27, 10.36 + 2.5 * apron, rain, cutoff);
      spray(7.86 + 3.67 * apron, .14, 10.92 + 4.1 * apron, rain, cutoff);
      basin(19.95, 2, 41.37, port * (.01 + .063 * apron + .013 * open) * (1 + .15 * swell), 837);

      function detail(kind: Contact, sx: number, sz: number, level: number) {
        const distance = Math.hypot(sx - x, sz - z);
        const direct = level * (s.walk ? 1 : .29) / (1 + (distance / 4) ** 2);
        play(kind, direct, .77 * side(sx, sz), .89 + random() * .22, 0, exterior);
      }
      if (cycling !== undefined && cycling !== (duty > 0)) detail('relay', .124, 9.11, .036 * hall);
      cycling = duty > 0;
      if (clock >= bleed) {
        detail('bleed', 3.85, -9.4, .026 * hall);
        bleed = clock + 14 + 17 * random();
      }
      if (clock >= tick) {
        detail('tick', .36, car === 1 ? 1.3 : -1.38, .017 * hall);
        tick = clock + 4 + 11 * random();
      }
      if (clock >= mooring) {
        detail('mooring', 6.65, 19.59, .054 * port);
        mooring = clock + 9 + 21 * random();
      }
    }

    function close(leaving = false) {
      retiring?.();
      function onState() {
        if (ctx.state !== 'running') release();
      }
      function release() {
        ctx.removeEventListener('statechange', onState);
        retiring = undefined;
        sum.disconnect();
        bed.disconnect();
        exterior.disconnect();
        send.disconnect();
        walls.disconnect();
        for (const clip of [...loops, ...shots]) {
          clip.onended = null;
          clip.stop();
          clip.disconnect();
        }
        shots.clear();
        loops.length = 0;
        targets.clear();
      }
      if (ctx.state !== 'running'||!loops.length) return release();
      // Cutting straight to free drive can happen on the very next frame.
      // Fade the air immediately but preserve the seal or turn of the keys.
      const t = ctx.currentTime;
      const hold = leaving ? Math.max(t, (last.get('door') ?? -1) + .094, (last.get('keys') ?? -1) + .113) : t;
      const end = hold + (hold > t ? .092 : .028);
      const fade = (param: AudioParam, from: number, until: number) => {
        const gain = param.value;
        param.cancelScheduledValues(t);
        param.setValueAtTime(gain, t);
        param.setValueAtTime(gain, from);
        param.linearRampToValueAtTime(0, until);
      };
      fade(bed.gain, t, t + .028);
      fade(sum.gain, hold, end);
      retiring = release;
      ctx.addEventListener('statechange', onState);
      loops[0].onended = release;
      for (const loop of loops) loop.stop(end);
    }
    return { update, cue, close };
  }

  function update(dt: number, state: BayAudioState | null) {
    if (disposed) return;
    if (!state) {
      active?.close(true);
      active = undefined;
      return;
    }
    clock += Math.min(.25, Math.max(0, dt));
    (active ??= open(textures(ctx))).update(state);
  }

  function dispose() {
    active?.close();
    active = undefined;
    if (ctx.state !== 'running') retiring?.();
    disposed = true;
  }

  return { update, cue: (kind: BayCue) => active?.cue(kind), dispose };
}
