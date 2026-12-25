import { h, useStyles } from '../../lib/dom';
import type { MountFn } from '../../types';
import { PaternosterApp } from './app';
import { openGallery } from './gallery';
import css from './style.css?inline';

/** #/paternoster?debug=1&halt=1&seed=5 — see tools/paternoster/README.md */
export const mount: MountFn = (root, { signal }) => {
  useStyles(css, signal);
  const q = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const canvas = h('canvas', { class: 'pn-view', 'aria-label': 'Paternoster' });
  const shell = h('div', { class: 'pn', 'data-bare': true }, canvas);
  root.append(shell);
  const gallery = q.get('gallery');
  if (gallery) return openGallery(shell, canvas, gallery, q, signal);

  let app: PaternosterApp;
  try {
    app = new PaternosterApp(shell, canvas, signal, { seed: q.has('seed') ? Number(q.get('seed')) : undefined });
  } catch (e) {
    // no WebGL: give the library its back link again and let it say so
    shell.remove();
    throw e;
  }
  const size = () => app.resize(shell.clientWidth || 1, shell.clientHeight || 1);
  size();
  const ro = new ResizeObserver(size);
  ro.observe(shell);
  let raf = 0;
  let last = performance.now();
  let halted = q.has('halt');
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    last = now;
    if (halted || document.hidden) return;
    const a = performance.now();
    app.frame(dt);
    app.ms += (performance.now() - a - app.ms) * 0.05;
  };
  raf = requestAnimationFrame(tick);
  addEventListener('pagehide', () => app.sim.save(), { signal });
  document.addEventListener('visibilitychange', () => document.hidden && (app.sim.save(), app.away()), { signal });
  addEventListener('blur', () => app.away(), { signal });
  if (q.has('debug')) {
    (window as unknown as Record<string, unknown>).__pn = {
      app,
      sim: app.sim,
      halt: (on = true) => (halted = on),
      /** Simulate without waiting. Draws only the last frame. */
      run(seconds: number, fps = 30) {
        for (let i = 0; i < seconds * fps; i++) app.frame(1 / fps);
      },
      png: () => {
        app.draw(0, 0);
        return canvas.toDataURL('image/png');
      },
    };
  }
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    app.dispose();
  };
};
