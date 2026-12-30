import theme from './duel.ogg?url';

const titles = ['Duel Theme', 'Riptide', 'Brass Knuckles', 'Night Circuit', 'Foxfire', 'Iron Rain', 'Skyward'];
const songs = import.meta.glob<string>('./music/*.ogg', { eager: true, import: 'default', query: '?url' });
const urls = [theme, ...Object.keys(songs).sort().map(key => songs[key])];

// Keep only this song and a short head start on the next one in decoded memory.
// Vite supplies data URLs in the offline build and files in the library.
export function createPlaylist(signal: AbortSignal) {
  let ctx: AudioContext | undefined, bus: GainNode;
  let current: { source: AudioBufferSourceNode, level: GainNode, start: number } | null = null;
  let prepared: { index: number, buffer: Promise<AudioBuffer | null> } | null = null;
  let index = 0, request = 0, preparing = 0;
  let pending = false;

  const next = () => (index + 1) % urls.length;
  function prepare(id: number) {
    if (prepared?.index === id) return prepared.buffer;
    const buffer = fetch(urls[id], { signal })
      .then(response => response.arrayBuffer())
      .then(bytes => ctx!.decodeAudioData(bytes))
      .catch(error => {
        if (!signal.aborted) console.warn('Cannot play ' + titles[id], error);
        return null;
      });
    prepared = { index: id, buffer };
    return buffer;
  }

  function retire() {
    window.clearTimeout(preparing);
    if (!current || !ctx) return;
    const { source, level } = current;
    current = null;
    source.onended = null;
    const t = ctx.currentTime;
    level.gain.cancelScheduledValues(t);
    level.gain.setTargetAtTime(0, t, 0.012);
    source.stop(t + 0.075);
  }

  async function start(id: number, attempts = urls.length) {
    index = id;
    if (!ctx || signal.aborted) return;
    const token = ++request;
    pending = true;
    retire();
    const buffer = await prepare(id);
    if (signal.aborted || token !== request) return;
    pending = false;
    prepared = null;
    if (!buffer) {
      if (attempts > 1) void start(next(), attempts - 1);
      return;
    }
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    source.buffer = buffer;
    source.connect(level).connect(bus);
    const t = ctx.currentTime;
    level.gain.setValueAtTime(0, t);
    level.gain.linearRampToValueAtTime(1, t + 0.008);
    // The opening theme used to loop at full amplitude.
    if (id === 0) {
      level.gain.setValueAtTime(1, t + buffer.duration - 0.035);
      level.gain.linearRampToValueAtTime(0, t + buffer.duration);
    }
    current = { source, level, start: t };
    source.onended = () => {
      if (current?.source !== source || signal.aborted) return;
      current = null;
      void start(next());
    };
    source.start(t);
    preparing = window.setTimeout(() => { void prepare(next()); }, Math.max(0, buffer.duration - 5) * 1000);
  }

  signal.addEventListener('abort', () => {
    window.clearTimeout(preparing);
    if (current) current.source.onended = null;
    current = prepared = null;
  }, { once: true });

  return {
    connect(context: AudioContext, destination: GainNode) {
      ctx = context;
      bus = destination;
      if (!current && !pending) void start(index);
    },
    skip() { void start(next()); },
    get info() {
      const duration = current?.source.buffer?.duration ?? 0;
      const elapsed = current && ctx ? Math.min(duration, ctx.currentTime - current.start) : 0;
      return { title: titles[index], position: index + 1, count: urls.length, elapsed, duration };
    },
  };
}
