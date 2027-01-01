import type { MeetSoundState } from './index.ts';

type Kind = 'bed' | 'point' | 'event' | 'hit';

/** A private stereo field. The van, the workshop and the motor share a
 * context, so this room never takes possession of its listener. */
export function stage(ctx: AudioContext, out: AudioNode) {
  const sum = ctx.createGain(), air = ctx.createGain();
  air.connect(sum).connect(out);
  const playing = new Map<AudioBufferSourceNode, () => void>();
  let x = 0, y = 0, z = 0, c = 1, s = 0;
  let closed = false, shots = 0;

  function listen(state: MeetSoundState) {
    x = state.x;
    y = state.height;
    z = state.z;
    c = Math.cos(state.yaw);
    s = Math.sin(state.yaw);
  }

  function side(sx: number, sz: number) {
    return ((sx - x) * c + (sz - z) * s) / Math.hypot(sx - x, sz - z, 1);
  }

  function voice(buffer: AudioBuffer, rate = 1, phase = 0, kind: Kind = 'bed') {
    const loop = kind === 'bed' || kind === 'point', close = kind === 'hit';
    const src = ctx.createBufferSource(), amp = ctx.createGain(), pan = ctx.createStereoPanner();
    const tone = kind === 'point' || kind === 'event' ? ctx.createBiquadFilter() : undefined;
    if (tone) {
      tone.Q.value = -2;
      src.connect(tone).connect(amp);
    } else src.connect(amp);
    amp.connect(pan).connect(close ? sum : air);
    src.buffer = buffer;
    src.loop = loop;
    src.playbackRate.value = rate;
    amp.gain.value = 0;
    function disconnect() {
      src.onended = null;
      src.disconnect();
      tone?.disconnect();
      amp.disconnect();
      pan.disconnect();
    }
    playing.set(src, disconnect);
    if (close) shots++;
    src.onended = () => {
      playing.delete(src);
      if (close) shots--;
      disconnect();
      if (closed && !playing.size) release();
    };
    let first = true, lastPan = 0, lastGain = 0, lastHz = 0;

    function mix(gain: number, bearing: number, lag = .038, pitch = rate, hz = 6000) {
      const now = ctx.currentTime;
      if (first) {
        // Set the initial bearing and attack before the first audio quantum.
        pan.pan.value = bearing;
        if (tone) tone.frequency.value = hz;
        if (!loop) amp.gain.value = gain;
        src.playbackRate.value = pitch;
        src.start(now, phase * buffer.duration);
      } else {
        if (bearing !== lastPan) pan.pan.setTargetAtTime(bearing, now, .022);
        if (tone && hz !== lastHz) tone.frequency.setTargetAtTime(hz, now, .042);
        if (pitch !== rate) src.playbackRate.setTargetAtTime(pitch, now, .028);
      }
      if (gain !== lastGain && (!first || loop)) amp.gain.setTargetAtTime(gain, now, lag);
      first = false;
      lastGain = gain;
      lastPan = bearing;
      lastHz = hz;
      rate = pitch;
    }

    function at(sx: number, sy: number, sz: number, level: number, radius: number, pitch = rate, hz = 6000, lag = .038) {
      const dx = sx - x, dy = sy - y, dz = sz - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      const inv = 1 / Math.sqrt(.68 + d2);
      const back = Math.max(0, (dz * c - dx * s) * inv);
      const near = 1 / (1 + d2 / (radius * radius));
      mix(level * near * (1 - .16 * back), .86 * (dx * c + dz * s) * inv,
        lag, pitch, hz * (.42 + .58 * near) * (1 - .48 * back));
    }
    function stop() {
      amp.gain.setTargetAtTime(0, ctx.currentTime, .005);
      src.stop(ctx.currentTime + .035);
    }
    return { mix, at, stop, get live() { return playing.has(src); } };
  }

  function hit(buffer: AudioBuffer, gain: number, pan: number, pitch = 1) {
    if (shots < 12 && gain > .0005) voice(buffer, pitch, 0, 'hit').mix(gain, pan);
  }

  function release() {
    ctx.removeEventListener('statechange', suspended);
    for (const [src, disconnect] of playing) {
      disconnect();
      src.stop();
    }
    playing.clear();
    air.disconnect();
    sum.disconnect();
  }
  function suspended() {
    if (ctx.state !== 'running') release();
  }
  function leave(holdUntil: number) {
    closed = true;
    if (ctx.state !== 'running' || !playing.size) return release();
    const now = ctx.currentTime, hold = Math.max(now, holdUntil);
    air.gain.setTargetAtTime(0, now, .005);
    sum.gain.setTargetAtTime(0, hold, .006);
    ctx.addEventListener('statechange', suspended);
    for (const src of playing.keys()) src.stop(hold + .043);
  }
  return { listen, side, voice, hit, leave, release };
}

export type Stage = ReturnType<typeof stage>;
export type Voice = ReturnType<Stage['voice']>;
