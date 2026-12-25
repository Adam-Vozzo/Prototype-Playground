/** Cold comes in at the corners of the glass and creeps towards the middle. When it has a hold, thread stops coming back. */
import { h } from '../../../lib/dom';
import { pen } from './pix';

const N = 120;
/** One corner: needles of ice that branch as they go, longest where the corner is. */
function corner() {
  const p = pen(N, N);
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grow = (x: number, y: number, a: number, len: number, depth: number) => {
    for (let i = 0; i < len; i++) {
      const far = Math.hypot(x, y) / N;
      if (x < -1 || y < -1 || far > 1) return;
      p.dot(Math.round(x), Math.round(y), `rgba(214,228,230,${(0.95 * (1 - far) ** 0.7).toFixed(2)})`);
      if (depth && i % 6 === 4) for (const s of [-1, 1]) grow(x, y, a + s * 1.05, (len - i) * (0.22 + r() * 0.24), depth - 1);
      x += Math.cos(a);
      y += Math.sin(a);
      a += (r() - 0.5) * 0.06;
    }
  };
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    // along both edges, all leaning towards the middle
    if (i % 2) grow(t * 84, 0, 0.5 + r() * 0.9, 20 + (1 - t) * 74 * r(), 2);
    else grow(0, t * 84, 0.2 + r() * 0.9, 20 + (1 - t) * 74 * r(), 2);
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const v = 1 - Math.hypot(x, y) / 62;
      if (v > 0 && (x + y) % 2 && r() < v) p.dot(x, y, `rgba(190,210,214,${(v * 0.5).toFixed(2)})`);
    }
  return p.url();
}

export function makeFrost(host: HTMLElement) {
  const el = h('div', { class: 'ul-frost', 'aria-hidden': 'true' });
  host.prepend(el);
  let shown = 0,
    made = false;
  return {
    update(cold: number) {
      const v = Math.max(0, (cold - 0.08) / 0.92);
      if (Math.abs(v - shown) < 0.004 && !(v === 0 && shown > 0)) return;
      if (v && !made) {
        made = true;
        const url = corner();
        for (let i = 0; i < 4; i++) el.append(h('span', { style: `background-image:url(${url})` }));
      }
      shown = v;
      el.style.setProperty('--cold', v.toFixed(3));
      el.classList.toggle('is-in', v > 0);
    },
    dispose: () => el.remove(),
  };
}
