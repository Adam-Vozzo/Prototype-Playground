import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import type { AreaId } from './game/types';
import { Loom } from './game/game';
import css from './style.css?inline';

/**
 * #/underloom?area=sampler&spawn=start&debug=1
 * #/underloom?area=sampler&boss=snarl&debug=1 (a plain arena to try a boss in)
 * #/underloom?room=thrums.stair&door=th-3&debug=1 (`door` may be a door, a bed or a spawn; `proof=1` adds the engine's test rooms)
 */
function query() {
  const a = new URLSearchParams(location.search),
    b = new URLSearchParams(location.hash.split('?')[1] ?? '');
  return (k: string) => b.get(k) ?? a.get(k);
}

export const mount: MountFn = async (root, { signal }) => {
  useStyles(css, signal);
  const canvas = h('canvas', { class: 'ul-view', tabindex: 0, 'aria-label': 'Underloom. A third-person game.' });
  const shell = h('div', { class: 'ul', 'data-bare': true }, canvas);
  root.append(shell);
  const get = query();
  const game = new Loom(shell, canvas, signal);
  const room = get('room');
  game.proof = !!get('proof') || !!room?.startsWith('proof.');
  if (get('pixels')) game.save.settings.pixels = +get('pixels')!;
  const fit = () => game.resize(shell.clientWidth || 2, shell.clientHeight || 2);
  const watch = new ResizeObserver(fit);
  watch.observe(shell);
  fit();
  let raf = 0,
    last = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    last = now;
    if (dt > 0 && !document.hidden) {
      game.watchPicture(dt);
      game.frame(dt);
    }
  };
  const cleanup = () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    game.dispose();
    shell.remove();
  };
  if (room) await game.start('world', `${room}:${get('door') ?? get('spawn') ?? 'start'}`);
  else await game.start((get('area') as AreaId) || undefined, get('spawn') || undefined);
  // A bare arena to try a boss in: bosses/yard.ts.
  const boss = get('boss');
  if (boss && !signal.aborted) await (await import('./bosses/yard')).yard(game, boss as never);
  if (signal.aborted) {
    cleanup();
    return;
  }
  if (get('debug') !== null) {
    // Tests drive the simulation without waiting for frames: __loom.run(seconds)
    const loom = Object.assign(game, {
      run(seconds: number, each?: () => void) {
        for (let t = 0; t < seconds - 1e-6; t += 1 / 60) {
          each?.();
          game.step(1 / 60);
        }
      },
      halt() {
        cancelAnimationFrame(raf);
      },
    });
    (window as unknown as { __loom: typeof loom }).__loom = loom;
  }
  if (get('halt') === null)
    raf = requestAnimationFrame((t) => {
      last = t;
      tick(t);
    });
  return cleanup;
};
