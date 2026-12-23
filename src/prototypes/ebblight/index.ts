// Ebblight: mount. Styles, the shell, the world sources, the game, the optional debug chunk,
// cleanup. Everything heavy is in this chunk; meta.ts is the only eager file.
import { useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import type { WorldSource } from './contracts';
import { createGame } from './core/game';
import { createInput } from './player/input';
import { createShell } from './ui/shell';
import css from './style.css?inline';
// Not named .map: Vite's dev server answers any URL ending in .map as a sourcemap (JSON).
import mapText from './world/world.layout?raw';

// The data: read as raw text here and nowhere else (ENGINE.md section 1).
const roomTexts = import.meta.glob<string>('./world/rooms/*.room', { query: '?raw', import: 'default', eager: true });

function worldSource(): WorldSource {
  const rooms: Record<string, string> = {};
  for (const [path, text] of Object.entries(roomTexts)) {
    const id = path.split('/').pop()!.replace(/\.room$/, '');
    rooms[id] = text;
  }
  return { map: mapText, rooms };
}

export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const debug = q.get('debug') === '1' || import.meta.env.DEV;
  const capture = q.get('capture') === '1';
  const seedArg = Number(q.get('seed'));
  const seed = Number.isFinite(seedArg) && q.has('seed') ? seedArg >>> 0 : 1;

  const input = createInput(signal);
  const shell = createShell(root, signal, input);
  const game = createGame(shell, worldSource(), {
    seed,
    signal,
    capture,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  });

  if (debug) {
    import('./debug/api')
      .then((m) => { if (!signal.aborted) m.install(game, signal); })
      .catch((err) => console.error('[ebblight] debug tools failed to load', err));
  }

  return () => game.dispose();
};
