import { noiseBuffer } from '../../lib/audio';

export type Cue =
  | 'bell'
  | 'step'
  | 'roll'
  | 'chop'
  | 'mine'
  | 'berry'
  | 'eat'
  | 'swing'
  | 'howl'
  | 'bite'
  | 'hit'
  | 'shield'
  | 'start'
  | 'forge'
  | 'boss'
  | 'strike'
  | 'win'
  | 'fail'
  | 'click'
  | 'build'
  | 'rest'
  | 'travel'
  | 'pup'
  | 'catch'
  | 'wood'
  | 'stone';

export function makeSound() {
  let audio: ReturnType<typeof buildMixer> | undefined;
  let unlocked = false,
    enabled = true,
    running = false,
    disposed = false;

  function unlock() {
    unlocked = true;
    if (disposed || !enabled || typeof AudioContext === 'undefined') return;
    try {
      if (!audio) {
        audio = buildMixer(new AudioContext({ latencyHint: 'interactive' }));
        audio.wind(running);
      }
      if (audio.ctx.state !== 'running') void audio.ctx.resume().catch(() => {});
    } catch {
      /* Keep the game playable if the device has no available audio output. */
    }
  }

  return {
    unlock,
    setEnabled(on: boolean) {
      enabled = on;
      if (on && unlocked) unlock();
      if (audio) audio.master.gain.setTargetAtTime(on ? 1 : 0, audio.ctx.currentTime, 0.005);
    },
    setRunning(on: boolean) {
      running = on;
      audio?.wind(on);
    },
    environment(area: number, storm: boolean) {
      audio?.landscape(area, storm);
    },
    play(cue: Cue) {
      if (enabled) audio?.play(cue);
    },
    dispose() {
      disposed = true;
      void audio?.ctx.close().catch(() => {});
      audio = undefined;
    },
  };
}

function buildMixer(ctx: AudioContext) {
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const noise = noiseBuffer(ctx, 3);

  // A low breeze with a slowly shifting centre frequency, independent of menu effects.
  const air = ctx.createBufferSource(),
    leaves = ctx.createBiquadFilter(),
    level = ctx.createGain();
  air.buffer = noise;
  air.loop = true;
  leaves.type = 'bandpass';
  leaves.frequency.value = 465;
  level.gain.value = 0;
  air.connect(leaves).connect(level).connect(master);
  const gust = ctx.createOscillator(),
    range = ctx.createGain();
  gust.frequency.value = 0.083;
  range.gain.value = 225;
  gust.connect(range).connect(leaves.frequency);
  gust.start();
  air.start();

  let place = -2,
    howling = false;
  function landscape(area: number, storm: boolean) {
    if (place === area && howling === storm) return;
    place = area;
    howling = storm;
    const now = ctx.currentTime;
    const tone = [570, 330, 845, 280, 690, 525, 760, 405][area] ?? 465;
    leaves.frequency.setTargetAtTime(tone + (storm ? 142 : 0), now, 0.74);
    gust.frequency.setTargetAtTime(area === 1 ? 0.16 : storm ? 0.123 : 0.083, now, 0.89);
    range.gain.setTargetAtTime(Math.min(tone * 0.71, storm ? 382 : 219), now, 0.6);
  }
  function wind(on: boolean) {
    level.gain.setTargetAtTime(on ? 0.044 : 0, ctx.currentTime, on ? 0.34 : 0.04);
  }

  // All transients are scheduled on the audio clock, including the secondary impacts.
  const last: Partial<Record<Cue, number>> = {};
  function play(cue: Cue) {
    const now = ctx.currentTime;
    const gap = cue === 'howl' ? 0.85 : cue === 'step' ? 0.095 : 0.034;
    if (now - (last[cue] ?? -1) < gap) return;
    last[cue] = now;
    const pitch = 0.93 + Math.random() * 0.14;
    function envelope(start: number, duration: number, peak: number, attack: number) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      gain.connect(master);
      return gain;
    }
    function tone(
      from: number,
      to: number,
      seconds: number,
      peak: number,
      delay = 0,
      type: OscillatorType = 'sine',
      attack = 0.004,
    ) {
      const osc = ctx.createOscillator(),
        start = now + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(to, start + seconds * 0.55);
      osc.connect(envelope(start, seconds, peak, attack));
      osc.start(start);
      osc.stop(start + seconds);
    }
    function rush(from: number, to: number, seconds: number, peak: number, attack = 0.004, delay = 0) {
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        start = now + delay;
      src.buffer = noise;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(from, start);
      filter.frequency.exponentialRampToValueAtTime(to, start + seconds * 0.58);
      src.connect(filter).connect(envelope(start, seconds, peak, attack));
      src.start(start, Math.random());
      src.stop(start + seconds);
    }
    // The upper partials of the forged metal decay sooner than the body.
    function ring(hz: number, seconds: number, peak: number, delay = 0) {
      tone(hz, hz * 0.997, seconds, peak, delay);
      tone(hz * 2.34, hz * 2.33, seconds * 0.49, peak * 0.31, delay);
      tone(hz * 3.81, hz * 3.8, seconds * 0.21, peak * 0.12, delay);
    }

    switch (cue) {
      case 'bell':
        rush(1840, 320, 0.135, 0.065);
        ring(294 * pitch, 3.91, 0.166);
        tone(305 * pitch, 303 * pitch, 2.1, 0.041);
        tone(152 * pitch, 151 * pitch, 2.98, 0.069);
        break;
      case 'step':
        rush(1650 * pitch, 370, 0.105, 0.086);
        tone(128 * pitch, 64, 0.12, 0.032);
        break;
      case 'roll':
        rush(2200, 210, 0.39, 0.16, 0.055);
        rush(840, 180, 0.46, 0.13, 0.14, 0.052);
        tone(127, 54, 0.19, 0.091, 0.21);
        break;
      case 'chop':
        tone(221 * pitch, 78, 0.28, 0.157, 0, 'triangle');
        tone(456 * pitch, 310, 0.102, 0.087);
        rush(2900, 420, 0.19, 0.203);
        rush(4000, 1700, 0.12, 0.066, 0.003, 0.043);
        break;
      case 'mine':
        tone(185, 62, 0.22, 0.147);
        rush(4300, 720, 0.226, 0.198);
        ring(881 * pitch, 0.41, 0.092);
        rush(3300, 1200, 0.17, 0.094, 0.014, 0.067);
        break;
      case 'berry':
        rush(2700, 4800, 0.15, 0.067, 0.025);
        tone(450 * pitch, 950, 0.127, 0.075, 0.022);
        break;
      case 'eat':
        for (const delay of [0, 0.056, 0.148]) {
          rush(3000 * Math.random() + 1700, 630, 0.112, 0.127, 0.007, delay);
          tone(267 * pitch, 137, 0.095, 0.057, delay, 'triangle');
        }
        tone(202, 420, 0.301, 0.04, 0.208, 'sine', 0.039);
        break;
      case 'swing':
        rush(360, 2300 * pitch, 0.23, 0.183, 0.065);
        rush(1640 * pitch, 160, 0.26, 0.145, 0.02, 0.089);
        break;
      case 'howl': {
        // A breathy onset into a rising call, with a wavering fall at the tail.
        rush(290, 760, 0.88, 0.12, 0.164);
        const call = ctx.createOscillator();
        call.type = 'triangle';
        call.frequency.setValueAtTime(159 * pitch, now);
        call.frequency.exponentialRampToValueAtTime(445 * pitch, now + 0.29);
        call.frequency.linearRampToValueAtTime(399 * pitch, now + 0.44);
        call.frequency.linearRampToValueAtTime(418 * pitch, now + 0.57);
        call.frequency.exponentialRampToValueAtTime(219 * pitch, now + 1.05);
        call.connect(envelope(now, 1.28, 0.069, 0.4));
        call.start(now);
        call.stop(now + 1.28);
        break;
      }
      case 'bite':
        rush(460, 1850, 0.204, 0.19, 0.039);
        tone(122 * pitch, 55, 0.24, 0.104, 0, 'triangle');
        rush(3270, 300, 0.18, 0.189, 0.002, 0.065);
        tone(370, 153, 0.084, 0.091, 0.066, 'triangle');
        break;
      case 'pup':
        tone(490 * pitch, 920 * pitch, 0.1, 0.039, 0, 'triangle', 0.022);
        tone(870 * pitch, 425 * pitch, 0.17, 0.045, 0.072, 'triangle', 0.018);
        rush(1240, 530, 0.25, 0.052);
        break;
      case 'catch':
        rush(620, 3800, 0.23, 0.23, 0.03);
        rush(2600, 430, 0.69, 0.18, 0.06, 0.085);
        for (let i = 0; i < 8; i++)
          tone(350 + Math.random() * 300, 840 + Math.random() * 400, 0.047, 0.036, 0.04 + i * 0.035);
        break;
      case 'wood':
        tone(415 * pitch, 250, 0.14, 0.096, 0, 'triangle');
        tone(660 * pitch, 430, 0.115, 0.054, 0.046, 'triangle');
        rush(2300, 1050, 0.1, 0.087);
        break;
      case 'stone':
        rush(3450, 880, 0.13, 0.14);
        ring(705 * pitch, 0.19, 0.07);
        ring(1140 * pitch, 0.14, 0.048, 0.048);
        break;
      case 'build':
        for (const delay of [0, 0.101, 0.253]) {
          tone(230 * pitch, 82, 0.24, 0.109, delay, 'triangle');
          rush(2360, 390, 0.133, 0.137, 0.004, delay);
        }
        ring(1036, 0.41, 0.05, 0.253);
        break;
      case 'rest':
        rush(550, 103, 1.67, 0.165, 0.22);
        for (const delay of [0.013, 0.172, 0.197, 0.51, 0.87]) {
          rush(1740 + Math.random() * 2900, 530, 0.146, 0.085, 0.002, delay);
        }
        break;
      case 'travel':
        rush(190, 1860, 1.03, 0.218, 0.37);
        rush(1800, 220, 0.73, 0.138, 0.037, 0.447);
        ring(869, 1.04, 0.048, 0.42);
        tone(131, 46, 0.51, 0.105, 0.45);
        break;
      case 'hit':
        tone(178, 42, 0.42, 0.196, 0, 'triangle');
        rush(1820, 85, 0.41, 0.31);
        break;
      case 'shield':
        rush(3900, 510, 0.33, 0.15);
        ring(431, 0.72, 0.12);
        break;
      case 'start':
        rush(140, 1280, 0.69, 0.185, 0.19);
        tone(180, 58, 0.52, 0.128);
        break;
      case 'forge':
        tone(160, 68, 0.29, 0.148);
        rush(4650, 580, 0.24, 0.197);
        ring(632, 1.06, 0.128);
        rush(1150, 4900, 0.81, 0.08, 0.22, 0.052);
        break;
      case 'boss':
        rush(165, 890, 0.94, 0.38, 0.31);
        rush(700, 105, 1.3, 0.47, 0.15, 0.21);
        tone(118, 38, 1.53, 0.152, 0.08, 'triangle', 0.24);
        tone(126, 51, 1.27, 0.107, 0.096, 'triangle', 0.21);
        break;
      case 'strike':
        rush(890, 4510, 0.23, 0.16, 0.046);
        rush(1850, 110, 0.49, 0.32, 0.006, 0.063);
        tone(195, 46, 0.45, 0.188, 0.063);
        ring(536 * pitch, 0.39, 0.071, 0.062);
        break;
      case 'win':
        rush(410, 3150, 1.14, 0.156, 0.25);
        tone(84, 46, 1.1, 0.143);
        ring(762, 1.68, 0.104, 0.128);
        ring(1530, 1.2, 0.042, 0.16);
        break;
      case 'fail':
        rush(1160, 70, 1.28, 0.18, 0.095);
        tone(230, 41, 1.12, 0.104, 0, 'triangle', 0.04);
        break;
      case 'click':
        tone(583, 320, 0.078, 0.051, 0, 'triangle');
        break;
    }
  }
  return { ctx, master, wind, play, landscape };
}
