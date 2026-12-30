import { dreams } from './dreams';
import broadcast from './broadcast.mp3';
import type { Flock } from './flock';

function airBuffer(ctx: AudioContext) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const noise = buffer.getChannelData(0);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
  return buffer;
}

// One flutter bends the pitch and pulses the air. Both run on the audio
// clock so the trill stays in time even when the frame rate dips.
function blow(ctx: AudioContext, noise: AudioBuffer) {
  const at = ctx.currentTime;
  const pipe = ctx.createOscillator();
  pipe.setPeriodicWave(ctx.createPeriodicWave([0, 0, 0, 0], [0, 1, 0.06, 0.015]));
  pipe.frequency.setValueAtTime(920, at);
  pipe.frequency.exponentialRampToValueAtTime(1700, at + 0.052);
  pipe.frequency.exponentialRampToValueAtTime(1180, at + 0.15);
  pipe.frequency.exponentialRampToValueAtTime(1310, at + 0.76);

  const flutter = ctx.createOscillator();
  flutter.frequency.setValueAtTime(13, at);
  flutter.frequency.exponentialRampToValueAtTime(9.3, at + 0.65);
  const bend = ctx.createGain();
  bend.gain.value = 55;
  flutter.connect(bend).connect(pipe.detune);
  const pulse = ctx.createGain();
  pulse.gain.value = 0.7;
  const depth = ctx.createGain();
  depth.gain.value = 0.3;
  flutter.connect(depth).connect(pulse.gain);
  pipe.connect(pulse);

  const air = ctx.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1580;
  filter.Q.value = 4;
  air.connect(filter).connect(pulse);

  const breath = ctx.createGain();
  breath.gain.setValueAtTime(0, at);
  breath.gain.linearRampToValueAtTime(0.085, at + 0.018);
  breath.gain.setTargetAtTime(0.026, at + 0.08, 0.16);
  const gate = ctx.createGain();
  pulse.connect(breath).connect(gate).connect(ctx.destination);
  pipe.start(at);
  flutter.start(at);
  air.start(at);
  return () => {
    const end = ctx.currentTime;
    gate.gain.setTargetAtTime(0, end, 0.014);
    pipe.stop(end + 0.09);
    flutter.stop(end + 0.09);
    air.stop(end + 0.09);
  };
}

export function sound() {
  let ctx: AudioContext | undefined,
    noise: AudioBuffer | undefined,
    muted = false,
    stopWhistle: (() => void) | undefined;
  let lastToss = 0,
    lastTuned = 0,
    lastJoin = 0,
    joinTime = 0,
    alarm = false,
    stolen = 0,
    stealTime = 0;
  const music = new Audio(broadcast);
  music.loop = true;
  music.volume = 0.33;
  music.preservesPitch = false;
  music.preload = 'auto';
  function start() {
    if (muted) return;
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    if (music.paused) void music.play().catch(() => {});
  }
  // Short pitch sweeps for the pocket radio and the little answers in the field.
  function blip(
    hz: number,
    end: number,
    duration: number,
    gain: number,
    delay = 0,
    shape: OscillatorType = 'sine',
  ) {
    if (!ctx || muted) return;
    const at = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = shape;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(env);
    env.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + duration + 0.01);
  }
  function whistle(held: boolean) {
    if (held && ctx && !muted) {
      noise ??= airBuffer(ctx);
      stopWhistle ??= blow(ctx, noise);
    } else if (stopWhistle) {
      stopWhistle();
      stopWhistle = undefined;
    }
  }
  function tick(game: Flock, call: boolean) {
    if (muted || !ctx) return;
    whistle(call && !game.won);
    if (lastToss !== game.thrown) blip(465 + Math.random() * 95, 113, 0.145, 0.089);
    if (lastTuned !== game.tuned) {
      blip(115, 63, 0.2, 0.13);
      blip(980 + Math.random() * 280, 1880, 0.1, 0.043, 0.02, 'triangle');
    }
    if (game.recruited !== lastJoin && ctx.currentTime > joinTime) {
      blip(680 + Math.random() * 410, 1670, 0.12, 0.047);
      joinTime = ctx.currentTime + 0.076;
    }
    if (game.panic < 1.6 && !alarm) {
      blip(370, 150, 0.52, 0.07, 0, 'triangle');
      blip(310, 116, 0.72, 0.06, 0.26, 'triangle');
    }
    if (game.stolen > stolen && ctx.currentTime > stealTime) {
      blip(930, 320, 0.25, 0.041);
      blip(420, 215, 0.29, 0.033, 0.095);
      stealTime = ctx.currentTime + 1.4;
    }
    stolen = game.stolen;
    if (game.won) blip(1140, 46, 1.35, 0.135, 0, 'triangle');
    alarm = game.panic < 1.6;
    lastToss = game.thrown;
    lastTuned = game.tuned;
    lastJoin = game.recruited;
    const rate = dreams[game.dream].rate * (game.rush ? 1.09 : 1) * (alarm ? 0.82 : 1);
    if (music.playbackRate !== rate) music.playbackRate = rate;
  }
  return {
    start,
    tick,
    pause() {
      whistle(false);
      music.pause();
    },
    mute(value: boolean) {
      muted = value;
      if (muted) {
        whistle(false);
        music.pause();
      }
    },
    dispose() {
      whistle(false);
      music.pause();
      music.removeAttribute('src');
      music.load();
      void ctx?.close();
    },
  };
}
