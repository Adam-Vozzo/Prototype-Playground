// Vite emits individual URLs in the library and embeds them in the offline IIFE.
// Only the current song is ever passed to the browser's media decoder.
const files = import.meta.glob<string>('./album/*.mp3', { eager: true, query: '?url', import: 'default' });
export const songs = [
  'Sun on the Sills',
  'Slipstream',
  'Ferry Windows',
  'Pressure Garden',
  'Cut Across',
  'Open Circuit',
  'Shallow End',
  'Service Lift',
  'Salt on the Lens',
  'Floodgate',
  'Daybreak Relay',
  'Water Level',
].map((title, index) => {
  const number = String(index + 1).padStart(2, '0');
  return { label: number + ' · ' + title, url: files['./album/' + number + '.mp3'] };
});

export function soundtrack(
  ctx: AudioContext,
  signal: AbortSignal,
  onTrack: (index: number) => void,
  onError: () => void,
) {
  const player = new Audio();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  ctx.createMediaElementSource(player).connect(gain).connect(ctx.destination);
  let current = -1;
  let active = false;
  let failures = 0;

  function play(index: number) {
    if (index !== current || player.error) {
      current = index;
      player.src = songs[current].url;
      onTrack(current);
    }
    void player.play().catch((error: DOMException) => {
      // pause() and a quick second skip both cancel in-flight play requests.
      if (active && error.name === 'NotAllowedError') onError();
    });
  }
  function next() {
    if (active) play((current + 1) % songs.length);
  }
  player.onended = next;
  player.onplaying = () => { failures = 0; };
  player.onerror = () => {
    if (!active) return;
    if (++failures < songs.length) next();
    else onError();
  };
  signal.addEventListener('abort', () => {
    active = false;
    player.onplaying = player.onended = player.onerror = null;
    player.pause();
    player.removeAttribute('src');
    player.load();
    gain.disconnect();
  }, { once: true });
  return {
    next,
    pause() {
      active = false;
      player.pause();
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(0, ctx.currentTime);
    },
    resume(index: number, volume: number) {
      if (volume <= 0 || signal.aborted) return;
      active = true;
      failures = 0;
      // At the default 50%, sit just beneath the rush of air and footfalls.
      gain.gain.setTargetAtTime(0.54 * (volume / 100) ** 2, ctx.currentTime, 0.035);
      play(index);
    },
  };
}
