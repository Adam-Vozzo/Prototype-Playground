import { modelVoices, playVoice, type Sweep } from './voices';
import { models, zoneModelStart } from './wardrobe';
import { playFanfare, type CompletionCue } from './fanfare';
import { openChest, rewardSound } from './reward-sound';
import { createScore } from './score';
import { rollBeat } from './reveal';
import { noiseBuffer } from '../../lib/audio';
import type { Pad } from './course';
import type { ChestCue } from './chest';

export function createSound(signal: AbortSignal) {
  let audio: ReturnType<typeof mixer> | undefined;
  let enabled = true, pulled = 0, lastTick = -1, lastPreview = -1;

  function unlock() {
    if (!enabled || signal.aborted || typeof AudioContext === 'undefined') return;
    try {
      audio ??= mixer(new AudioContext({ latencyHint: 'interactive' }));
      if (audio.ctx.state !== 'running') void audio.ctx.resume().catch(() => {});
    } catch {
      // Audio output is optional.
    }
  }

  signal.addEventListener('abort', () => {
    audio?.score.dispose();
    void audio?.ctx.close().catch(() => {});
    audio = undefined;
  }, { once: true });

  function play() {
    return enabled ? audio : undefined;
  }

  return {
    unlock,
    music(zone: number, mix: number) {
      audio?.score.set(enabled ? zone : -1, mix);
    },
    enable(on: boolean) {
      enabled = on;
      if (on) unlock();
      if (audio) audio.bus.gain.setTargetAtTime(on ? 1 : 0, audio.ctx.currentTime, 0.006);
      pulled = 0;
    },
    preview(id: number) {
      unlock();
      if (!audio || !enabled || audio.ctx.currentTime - lastPreview < .095) return;
      lastPreview = audio.ctx.currentTime;
      playVoice(audio.sweep, id, 'launch', .69);
    },
    pull(power: number, id: number) {
      // Space the creaks by both pull distance and time so a held aim stays silent.
      if (!enabled || !audio || Math.abs(power - pulled) < 0.085) return;
      const now = audio.ctx.currentTime;
      if (now - lastTick < 0.038) return;
      const pitch = (210 + modelVoices[id][0] * .75) * (1 + 1.45 * power);
      audio.sweep(pitch, pitch * (power > pulled ? 1.13 : .975), 0.048, 0.045, 0, 'triangle');
      pulled = power;
      lastTick = now;
    },
    cancel() {
      if (pulled) play()?.sweep(320, 105, 0.1, 0.045);
      pulled = 0;
    },
    launch(power: number, id: number) {
      pulled = 0;
      const out = play();
      if (!out) return;
      out.sweep(245, 294, .083, .051 + power * .043);
      out.sweep(630, 3100, .16 + .15 * power, .09, .035, 'air');
      playVoice(out.sweep, id, 'launch', power);
    },
    pad(kind: Pad, chain: number) {
      // Let later launches in an uninterrupted crossing build in pitch.
      const out = play();
      if (out && chain && kind !== 'thorn' && kind !== 'brake') {
        const lift = Math.min(4, chain);
        const pitch = 485 + lift * 169;
        out.sweep(pitch * .7, pitch, .29, .068, .058, 'triangle', .015);
        out.sweep(pitch * 2.12, pitch * 2.07, .4, .04, .103);
        if (lift >= 3) out.sweep(294, 392, .24, .103);
      }
      switch (kind) {
        case 'spring':
          play()?.sweep(393, 1270, .199, .105);
          play()?.sweep(1217, 1590, .139, .06, .128);
          break;
        case 'fan':
          play()?.sweep(330, 3900, .47, .2, 0, 'air');
          play()?.sweep(480, 1130, .32, .063);
          break;
        case 'bank':
          play()?.sweep(271, 244, .126, .112);
          for (const pitch of [698, 1581, 2400]) play()?.sweep(pitch * 1.03, pitch, .46, .054);
          break;
        case 'ice':
          play()?.sweep(4550, 1230, .47, .19, 0, 'air');
          play()?.sweep(2100, 1470, .27, .027);
          break;
        case 'brake':
          play()?.sweep(320, 268, .121, .111);
          play()?.sweep(1770, 470, .183, .146, .02, 'air');
          break;
        case 'portal':
          play()?.sweep(1140, 369, .17, .094);
          play()?.sweep(410, 1710, .264, .085, .115);
          play()?.sweep(4200, 230, .4, .17, 0, 'air');
          break;
        case 'thorn':
          play()?.sweep(3800, 300, .08, .24, 0, 'air');
          break;
      }
    },
    rescue() {
      play()?.sweep(490, 1330, .14, .085, 0, 'triangle');
      play()?.sweep(940, 1800, .24, .065, .098, 'triangle');
    },
    land(strength: number, id: number) {
      const out = play();
      if (!out) return;
      out.sweep(202, 173, .094, .06 + strength * .063);
      out.sweep(1850, 320, .1, .04 + strength * .065, 0, 'air');
      playVoice(out.sweep, id, 'land', strength);
    },
    catch() {
      const out = play();
      if (!out) return;
      out.sweep(2600, 720, .054, .09, 0, 'air');
      out.sweep(742, 988, .085, .07, .004, 'sine');
      out.sweep(1478, 1482, .078, .03, .043, 'sine');
    },
    gem(index: number) {
      const pitch = 1000 + 150 * index;
      play()?.sweep(pitch * 0.65, pitch, 0.065, 0.07);
      play()?.sweep(pitch * 1.56, pitch * 1.5, 0.27, 0.058, 0.035);
    },
    miss() {
      play()?.sweep(552, 295, .308, .062);
      play()?.sweep(2610, 642, .32, .149, .033, 'air');
    },
    win(big: boolean, zone: number, finale: boolean) {
      const out = play();
      if (!out) return;
      // Later zone finishes send answering fireworks across the valley.
      if (big) {
        out.sweep(217, 197, .217, .121);
        out.sweep(680, 4400, .45, .15, .21, 'air');
        for (let i = 0; i < Math.floor((zone + 1) / 4); i++) {
          const pan = i % 2 ? .57 : -.57, delay = .16 + i * .123;
          out.sweep(740, 3050, .155, .085, delay, 'sine', .025, pan);
          out.sweep(3800, 700, .38, .26, delay + .13, 'air', .012, pan);
          out.sweep(326, 295, .144, .084, delay + .13, 'sine', .005, pan);
        }
      }
      if (finale) {
        out.sweep(110, 2350, .89, .37, .15, 'air', .68);
        out.sweep(218, 223, .733, .11, .84);
        for (const p of [446, 916, 1313, 2090]) out.sweep(p * 1.05, p, 1.35, .063, .85);
      }
      // A confetti pop followed by a short, irregular shower of sparks.
      out.sweep(200, 1700, 0.32, 0.16, 0, 'air');
      for (const t of [0, 0.06, 0.101, 0.18, 0.25, 0.38]) {
        const pitch = 700 + Math.random() * 1200;
        out.sweep(pitch, pitch * 1.45, 0.15, 0.055, t);
      }
    },
    completion(id: number, cue: CompletionCue) {
      unlock();
      const out = play();
      if (!out) return;
      out.closeChest();
      playFanfare(out.treasure, id, cue);
    },
    reunion(id: number, friend?: number) {
      if (navigator.userActivation?.isActive) unlock();
      const out = play();
      if (!out) return;
      // Each zone has its own tuning. The four friends call from their
      // positions on stage before the group answers in harmony.
      const root = [392, 440, 330, 494, 466, 349, 415, 370, 523, 554, 311, 587][id - zoneModelStart];
      const hit = out.treasure;
      if (friend !== undefined) {
        const f = root * [1, 1.25, 1.5, 2][friend], pan = [-.72, .72, -.42, .42][friend];
        hit(f * .88, f, .119, .092, 0, 'triangle', .006, pan);
        hit(f * 1.5, f * 2, .18, .061, .034, 'sine', .018, pan);
        hit(f * 2, f * 2.01, .33, .04, .086, 'sine', .009, pan);
        if (friend === 3) hit(1580, 6300, .61, .18, 0, 'air', .49);
        return;
      }
      out.closeChest();
      hit(1520, 6500, .48, .22, 0, 'air', .028);
      hit(root * .5, root * .5, .67, .116);
      for (const [i, ratio] of [1, 1.5, 2, 2.5, 3, 4].entries()) {
        const f = root * ratio, time = [0, .072, .144, .26, .335, .43][i];
        const pan = i % 2 ? .37 : -.37;
        hit(f * .99, f, .74, .094 - .006 * i, time, 'sine', .009, pan);
        hit(f * 1.994, f * 2, .38, .034, time, 'sine', .005, -pan);
        if (i < 4) hit(f * .5, f * .5, .92, .062, time + .398, 'triangle', .037, -pan);
      }
      for (const pan of [-.74, .74]) {
        hit(1850, 7130, .53, .124, .38, 'air', .055, pan);
        hit(root * 5, root * 5.01, .72, .029, .56 + .06 * pan, 'sine', .005, pan);
      }
    },
    chest(cue: ChestCue, model: number, progress = 0) {
      // A restored chest may be the first interaction after a reload.
      if (cue === 'skip' && navigator.userActivation?.isActive) unlock();
      const out = play();
      if (!out) return;
      // Cut the wind-up to silence on the latch, skip or reveal. In particular,
      // skipping a long swell must never play its peak over the next level.
      if (cue === 'lock' || cue === 'reveal' || cue === 'skip') out.closeChest();
      const hit = out.treasure;
      switch (cue) {
        case 'drop':
          // Two wood contacts followed by loose metal on the lid.
          hit(273, 278, .187, .117);
          hit(880, 1290, .099, .16, 0, 'rumble');
          hit(556, 561, .086, .079, .068, 'triangle');
          hit(2750, 5800, .09, .171, 0, 'air', .006);
          for (const [i, t] of [.062, .121, .175].entries()) {
            const f = 1520 + i * 397;
            hit(f, f * 1.01, .19, .055, t, 'sine', .005, i % 2 ? .34 : -.34);
          }
          break;
        case 'charge':
          hit(1250, 5950, .513, .196, 0, 'air', .445);
          for (const [i, f] of [392, 490, 588, 784, 980, 1176].entries()) {
            const t = [.01, .129, .24, .331, .401, .456][i];
            hit(f * .985, f, .182, .081, t, 'triangle');
            hit(f * 2, f * 2, .129, .04, t, 'sine', .004);
          }
          break;
        case 'open':
          openChest(hit, rollBeat);
          break;
        case 'tick': {
          const pan = Math.sin(progress * 23) * .55;
          hit(985 + 890 * progress, 1150 + 990 * progress, .045, .047, 0, 'triangle', .003, pan);
          hit(3280, 6800, .04, .116, 0, 'air', .004, pan);
          break;
        }
        case 'lock':
          hit(1465, 1470, .109, .083, 0, 'triangle');
          hit(1900, 5320, .086, .188, 0, 'air');
          hit(1942, 1960, .132, .066, .049);
          break;
        case 'skip':
        case 'reveal':
          rewardSound(hit, models[model].tier, cue);
          break;
      }
    },
    collect(id: number) {
      unlock();
      const out = play();
      if (!out) return;
      out.closeChest();
      rewardSound(out.treasure, models[id].tier, 'collect');
    },
    tap() {
      play()?.sweep(605, 315, 0.059, 0.059, 0, 'triangle');
    },
  };
}

function mixer(ctx: AudioContext) {
  const noise = noiseBuffer(ctx, 2.5);
  const bus = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 5;
  limiter.ratio.value = 8;
  limiter.attack.value = .002;
  limiter.release.value = .11;
  bus.connect(limiter).connect(ctx.destination);
  let chestBus: GainNode | undefined;

  function channel(chest: boolean): Sweep {
    return (from, to, length, peak, delay = 0, type = 'sine', attack, pan = 0) => {
      if (chest && !chestBus) {
        chestBus = ctx.createGain();
        chestBus.connect(bus);
      }
      const start = ctx.currentTime + delay, end = start + length;
      const level = ctx.createGain();
      const rise = attack ?? (type === 'air' ? .016 : .004);
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(peak * (.95 + Math.random() * .1), start + rise);
      // Give longer glides enough body for their pitch change to read.
      if (length > .12 && rise < length * .3) {
        const sustain = chest ? .30 : .48;
        level.gain.exponentialRampToValueAtTime(peak * sustain, start + length * .36);
      }
      level.gain.exponentialRampToValueAtTime(.0001, end);
      const destination = chest ? chestBus! : bus;
      if (pan && ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        level.connect(panner).connect(destination);
      } else level.connect(destination);
      let source: AudioScheduledSourceNode, pitch: AudioParam;
      if (type === 'air' || type === 'rumble') {
        const puff = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
        puff.buffer = noise;
        filter.type = type === 'air' ? 'bandpass' : 'lowpass';
        filter.Q.value = type === 'air' ? 1.05 : 4;
        puff.connect(filter).connect(level);
        source = puff;
        pitch = filter.frequency;
      } else {
        const voice = ctx.createOscillator();
        if (type === 'chip') {
          const filter = ctx.createBiquadFilter();
          filter.frequency.value = 3150;
          voice.type = 'square';
          voice.connect(filter).connect(level);
        } else {
          voice.type = type;
          voice.connect(level);
        }
        source = voice;
        pitch = voice.frequency;
      }
      // Keep layered reward partials in tune with one another.
      const variation = chest ? 1 : .97 + Math.random() * .06;
      pitch.setValueAtTime(from * variation, start);
      pitch.exponentialRampToValueAtTime(to * variation, end);
      source.start(start);
      source.stop(end);
    };
  }
  function closeChest() {
    if (!chestBus) return;
    chestBus.gain.setTargetAtTime(0, ctx.currentTime, .009);
    chestBus = undefined;
  }
  return { ctx, bus, score: createScore(ctx, bus), sweep: channel(false), treasure: channel(true), closeChest };
}
