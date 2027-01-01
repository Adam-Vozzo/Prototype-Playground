import impactBank from './bodywork.wav?url';
import { buffers } from './buffers';

export type MotorCue = 'shift' | 'pass' | 'hit' | 'scrape' | 'start' | 'finish' | 'boost';
type Sound = MotorCue | 'vent' | 'burble';
const spacing: Record<Sound, number> = {
  shift: .125, pass: .126, hit: .138, scrape: .09, start: .88, finish: .92, boost: .28, vent: .19, burble: .34,
};

// Three panel strikes and two sideswipes. The procedural contact works while
// this small bank is loading, and by itself if the asset is unavailable.
const cuts = [0, .44, 1, 1.6, 2.12, 2.88];
const panels = new WeakMap<AudioContext, Promise<AudioBuffer | null>>();
function panelSounds(ctx: AudioContext) {
  let loading = panels.get(ctx);
  if (!loading) {
    loading = fetch(impactBank)
      .then(response => response.arrayBuffer())
      .then(bytes => ctx.decodeAudioData(bytes))
      .catch(() => null);
    panels.set(ctx, loading);
  }
  return loading;
}

// A short voice owns all its sources. No timeouts, even on a suspended tab.
export function contacts(ctx: AudioContext, output: AudioNode) {
  const { crank, noise } = buffers(ctx);
  const active = new Set<AudioScheduledSourceNode>();
  const last = new Map<string, number>();
  let steel: AudioBuffer | null = null;
  let hit = -1;
  let rail = 4;
  panelSounds(ctx).then(bank => { steel = bank; });

  function play(kind: Sound, force: number, side: number) {
    const now = ctx.currentTime;
    const key = kind === 'pass' ? kind + Math.sign(side) : kind;
    const elapsed = now - (last.get(key) ?? -1);
    if (!force || elapsed < spacing[kind] || active.size > (kind === 'hit' ? 36 : 28)) return false;
    last.set(key, now);
    force /= 1 + .072 * Math.max(0, active.size - 6);
    const pitch = .94 + Math.random() * .12;
    const pan = new StereoPannerNode(ctx, { pan: side });
    pan.connect(output);
    let layers = 0;

    function track(source: AudioScheduledSourceNode) {
      layers++;
      active.add(source);
      source.onended = () => {
        active.delete(source);
        source.disconnect();
        if (!--layers) pan.disconnect();
      };
    }

    function contact(index: number, gain: number, trim = 0) {
      if (!steel) return;
      const sample = new AudioBufferSourceNode(ctx, { buffer: steel, playbackRate: pitch });
      const start = cuts[index] + trim;
      const amp = new GainNode(ctx, { gain: gain * force });
      if (trim) {
        amp.gain.setValueAtTime(0, now);
        amp.gain.linearRampToValueAtTime(gain * force, now + .01);
      }
      sample.connect(amp).connect(pan);
      track(sample);
      sample.start(now, start, cuts[index + 1] - start);
    }

    function layer(offset: number, duration: number, gain: number, from: number, to: number,
      q = 0, attack = .003, vehicle = false) {
      const t = now + offset;
      const env = ctx.createGain();
      const peak = gain * force * (.94 + Math.random() * .12);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(peak, t + attack);
      env.gain.exponentialRampToValueAtTime(peak * (q || vehicle ? .17 : .045), t + duration * .65);
      env.gain.linearRampToValueAtTime(0, t + duration);
      env.connect(pan);
      let source: AudioScheduledSourceNode;
      let frequency: AudioParam;
      if (vehicle) {
        const car = new AudioBufferSourceNode(ctx, { buffer: crank, loop: true });
        const muffler = new BiquadFilterNode(ctx, {
          type: 'lowpass', frequency: 1570, channelCount: 1, channelCountMode: 'explicit',
        });
        car.connect(muffler).connect(env);
        frequency = car.playbackRate;
        source = car;
        car.start(t, Math.random() * crank.duration);
      } else if (q) {
        const rush = new AudioBufferSourceNode(ctx, { buffer: noise, loop: true });
        const filter = new BiquadFilterNode(ctx, { type: 'bandpass', Q: q });
        rush.connect(filter).connect(env);
        frequency = filter.frequency;
        source = rush;
        rush.start(t, Math.random() * noise.duration);
      } else {
        const ring = ctx.createOscillator();
        ring.connect(env);
        frequency = ring.frequency;
        source = ring;
        ring.start(t);
      }
      frequency.setValueAtTime(from * pitch, t);
      frequency.exponentialRampToValueAtTime(to * pitch, t + duration * .72);
      track(source);
      source.stop(t + duration);
    }

    switch (kind) {
      case 'shift':
        // Linkage, then the prop shaft taking up the slack on clutch release.
        layer(0, .075, .44, 1560, 460, .72);
        layer(0, .12, .19, 157, 68);
        layer(.058, .11, .42, 570, 286, .67);
        layer(.063, .14, .155, 103, 56);
        break;
      case 'pass':
        // The pressure wave arrives first. Tyres hiss, then a receding motor.
        layer(0, .62, .72, 448, 117, .59, .085);
        layer(.012, .52, .28, 2480, 480, .84, .072);
        layer(.008, .73, .68, 1.58, .53, 0, .088, true);
        pan.pan.setValueAtTime(side * .57, now);
        pan.pan.linearRampToValueAtTime(side, now + .069);
        pan.pan.setTargetAtTime(side * .33, now + .106, .156);
        break;
      case 'hit':
        hit = force < .58 && hit !== 0 ? 0 : hit === 1 ? 2 : 1;
        contact(hit, 1.25);
        layer(0, .32, .36, 111, 38);
        layer(0, .23, steel ? .53 : .95, 525, 133, .58);
        layer(.036, .21, steel ? .26 : .62, 1290, 340, .68);
        layer(.112, .29, .23, 4280, 2380, 1.42);
        break;
      case 'scrape':
        rail = rail === 4 ? 3 : 4;
        contact(rail, elapsed < .24 ? 1.52 : .96, elapsed < .24 ? .135 + .12 * Math.random() : 0);
        layer(0, .32, .36, 1070, 720, .57, .016);
        layer(0, .39, .28, 3830, 2120, 2.4, .013);
        layer(.008, .46, .66, 1670, 1140, 17, .068);
        layer(.059, .11, .27, 2340, 1430, 4.6);
        layer(.12, .34, .48, 1980, 2350, 27, .045);
        break;
      case 'vent':
        // Waste air first hisses, then pulses as manifold pressure falls.
        layer(0, .61, .41, 3640, 1030, 1.67, .031);
        layer(.012, .29, .023, 1650, 820, 0, .014);
        for (let i = 0; i < 4; i++) {
          const f = 2080 - i * 188;
          layer(.047 + .073 * i + .006 * i * i, .11, .74 - .123 * i, f, f * .65, 8.5, .01);
        }
        break;
      case 'burble':
        // A staggered pair of exhaust pops, behind the air valve's attack.
        layer(.046, .135, .15, 146, 57);
        layer(.046, .103, .43, 1000, 290, .55);
        layer(.154 * pitch, .132, .31, 698, 254, .71);
        layer(.154 * pitch, .118, .115, 118, 61);
        break;
      case 'start':
        layer(0, .095, .4, 990, 240, .77);
        layer(.01, .23, .18, 126, 54);
        layer(.031, .32, .42, 480, 1130, 4.1, .037);
        layer(.047, .55, .59, .38, .97, 0, .072, true);
        break;
      case 'finish':
        layer(0, .85, .76, 460, 120, .61, .085);
        layer(.044, .94, .38, 3540, 630, 1.1, .082);
        layer(.056, .78, .26, 102, 38, 0, .058);
        break;
      case 'boost':
        layer(0, .61, .71, 320, 1440, .82, .047);
        layer(.04, .52, .34, 1450, 3920, 1.82, .065);
        layer(.008, .34, .17, 128, 65);
        break;
    }
    return true;
  }

  return {
    play,
    stop() {
      for (const source of active) {
        source.stop();
        source.disconnect();
      }
      active.clear();
    },
  };
}
