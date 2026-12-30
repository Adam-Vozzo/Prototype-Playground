import { mountDuel } from './duel';
import * as court from './presentation';
import { BUILD, FAST } from './tuning/runtime';

const root = document.querySelector<HTMLElement>('#arena')!;
const look = import.meta.env.VITE_CROSSCUT_LOOK;
if (BUILD) {
  const title = look === 'pixel' ? 'Crosscut · Pixel' : look === 'three' ? 'Crosscut · 3D' : 'Crosscut';
  document.title = title + (FAST ? ' · Fast · ' : ' · Reference · ') + BUILD;
}
const session = new AbortController();

async function start() {
  const cleanup = mountDuel(root, { signal: session.signal, slug: 'crosscut' }, court);
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    session.abort();
    void cleanup?.();
  });
}

void start().catch((error) => {
  root.textContent = 'Crosscut could not start. Reload to try again.';
  console.error(error);
});
