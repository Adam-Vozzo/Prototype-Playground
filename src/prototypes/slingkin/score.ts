import shardwood from './music/shardwood.mp3';
import glassworks from './music/glassworks.mp3';
import kilns from './music/kilns.mp3';
import rimewater from './music/rimewater.mp3';
import kiteCliffs from './music/kite-cliffs.mp3';
import bellfoundry from './music/bellfoundry.mp3';
import starwell from './music/starwell.mp3';
import honeyfen from './music/honeyfen.mp3';
import tidegarden from './music/tidegarden.mp3';
import nightMarket from './music/night-market.mp3';
import ashCrater from './music/ash-crater.mp3';
import lastOrchard from './music/last-orchard.mp3';

// The standalone build inlines these URLs. The library loads just the
// current zone's file. At most two voices are audible during a crossing.
const tracks = [
  shardwood, glassworks, kilns, rimewater, kiteCliffs, bellfoundry,
  starwell, honeyfen, tidegarden, nightMarket, ashCrater, lastOrchard,
];
type Voice = { zone: number; source: AudioBufferSourceNode; trim: GainNode };

export function createScore(ctx: AudioContext, bus: GainNode) {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(bus);
  let playing: Voice | undefined;
  let loading: AbortController | undefined;
  let requested = -1, volume = 0;

  function retire() {
    if (!playing) return;
    const { trim, source } = playing;
    const t = ctx.currentTime;
    trim.gain.setTargetAtTime(0, t, .14);
    source.stop(t + .85);
    playing = undefined;
  }

  async function change(zone: number, job: AbortController) {
    try {
      const response = await fetch(tracks[zone], { signal: job.signal });
      if (!response.ok) throw new Error('Music unavailable');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      // Decoding can finish out of order when paging quickly through the Orchard.
      if (job.signal.aborted || ctx.state === 'closed') return;
      retire();
      const source = ctx.createBufferSource(), trim = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.connect(trim).connect(level);
      source.onended = () => { source.disconnect(); trim.disconnect(); };
      trim.gain.value = 0;
      trim.gain.setTargetAtTime(1, ctx.currentTime, .22);
      source.start();
      playing = { zone, source, trim };
    } catch {
      // A cancelled crossing, network or codec failure must not interrupt play.
      if (!job.signal.aborted) retire();
    }
  }

  function set(zone: number, mix: number) {
    if (volume !== mix) {
      volume = mix;
      // Leave room for the aim, contact, pickup and reward sounds.
      level.gain.setTargetAtTime(.24 * mix, ctx.currentTime, mix ? .16 : .035);
    }
    if (requested === zone) return;
    requested = zone;
    loading?.abort();
    if (zone === -1) retire();
    else if (zone !== playing?.zone) {
      loading = new AbortController();
      void change(zone, loading);
    }
  }
  return { set, dispose: () => { loading?.abort(); retire(); } };
}
