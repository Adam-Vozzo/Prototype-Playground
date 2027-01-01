import type { makeBank, Texture } from './textures.ts';

/** Everything downstream of the two filters belongs to this visit. The
 * caller keeps the shared listener, effects fader and audio clock. */
export function field(ctx: AudioContext, bus: AudioNode, bank: ReturnType<typeof makeBank>) {
  const master = ctx.createGain();
  const outside = ctx.createBiquadFilter(), floor = ctx.createBiquadFilter();
  outside.Q.value = floor.Q.value = -2;
  outside.connect(master).connect(bus);
  floor.connect(master);
  const playing = new Set<ReturnType<typeof voice>>();
  let closed = false, cabin: boolean | undefined, lastDeck = 0;

  function seat(inside: boolean, speed: number, wet: number) {
    // Rolling slowly across the same lip spreads the edge over more time.
    // The body vibration still reaches the seat through the floor.
    const air = inside ? 1490 : 7900;
    const deck = Math.min(inside ? 2480 : 8800, 1120 + speed * (161 - 32 * wet));
    if (cabin === undefined) {
      outside.frequency.value = air;
      floor.frequency.value = deck;
    } else {
      if (inside !== cabin) outside.frequency.setTargetAtTime(air, ctx.currentTime, .045);
      if (Math.abs(deck - lastDeck) < 48 && inside === cabin) return;
      floor.frequency.setTargetAtTime(deck, ctx.currentTime, .04);
    }
    lastDeck = deck;
    cabin = inside;
  }

  function voice(buffer: AudioBuffer, surface: boolean, at: number, gain: number, pan: number,
    rate: number, phase?: number) {
    const src = ctx.createBufferSource(), amp = ctx.createGain(), side = ctx.createStereoPanner();
    src.buffer = buffer;
    src.loop = phase !== undefined;
    src.playbackRate.value = rate;
    amp.gain.value = gain;
    side.pan.value = pan;
    src.connect(amp).connect(side).connect(surface ? floor : outside);
    const v = { src, amp: amp.gain, pan: side.pan, at };
    playing.add(v);
    src.onended = () => {
      src.onended = null;
      src.disconnect();
      amp.disconnect();
      side.disconnect();
      playing.delete(v);
      if (closed && !playing.size) release();
    };
    src.start(at, (phase ?? 0) * buffer.duration);
    return v;
  }

  // Only the beds in earshot run. A short release keeps a dash, a lift or
  // a moment at the edge of the forest from repeatedly starting a source.
  function bed(kind: Texture, phase: number, lag: number) {
    let v: ReturnType<typeof voice> | undefined;
    let level = 0, bearing = 0, pitch = 1, quiet = 0;
    return (gain: number, pan: number, rate = 1) => {
      const now = ctx.currentTime;
      if (gain < .0001) {
        if (!v) return;
        if (level) {
          v.amp.setTargetAtTime(0, now, lag);
          quiet = now;
          level = 0;
        } else if (now - quiet > Math.max(.45, 7 * lag)) {
          v.src.stop();
          v = undefined;
        }
        return;
      }
      if (!v) {
        v = voice(bank.bed(kind), kind === 'steel' || kind === 'paint', now, 0, pan, rate, phase);
        bearing = pan;
        pitch = rate;
      }
      if (!level || Math.abs(gain - level) > .00012) {
        v.amp.setTargetAtTime(gain, now, lag);
        level = gain;
      }
      if (Math.abs(pan - bearing) > .004) {
        v.pan.setTargetAtTime(pan, now, .033);
        bearing = pan;
      }
      if (Math.abs(rate - pitch) > .003) {
        v.src.playbackRate.setTargetAtTime(rate, now, .051);
        pitch = rate;
      }
    };
  }

  // A seek may land between axles. Cancel any outstanding one-shot,
  // including a contact whose sub-frame start time is still in the future.
  function seek() {
    const now = ctx.currentTime;
    for (const { src, amp, at } of playing) if (!src.loop) {
      if (at >= now) src.stop(now);
      else {
        amp.setTargetAtTime(0, now, .002);
        src.stop(now + .015);
      }
    }
  }

  function release() {
    ctx.removeEventListener('statechange', suspended);
    for (const { src } of playing) {
      src.onended = null;
      src.stop();
      src.disconnect();
    }
    playing.clear();
    outside.disconnect();
    floor.disconnect();
    master.disconnect();
  }
  function suspended() {
    if (ctx.state !== 'running') release();
  }
  function leave() {
    closed = true;
    if (ctx.state !== 'running' || !playing.size) return release();
    const now = ctx.currentTime;
    master.gain.setTargetAtTime(0, now, .004);
    ctx.addEventListener('statechange', suspended);
    for (const { src, at } of playing) src.stop(at > now ? now : now + .032);
  }
  return { bed, voice, seat, seek, leave, release };
}
