import { ArrowRight, Check, ChevronsRight } from 'lucide';
import { h } from '../../lib/dom';
import { icon } from '../../lib/icon';

type Ceremony = {
  panel: HTMLDivElement;
  controls: HTMLElement;
  canvas: HTMLCanvasElement;
  draw: (time: number) => void;
  reveal: number;
  accept: (wear: boolean) => void;
  present: () => void;
  start?: () => void;
  beat?: (seconds: number, previous: number) => void;
  unlock?: () => void;
  startLabel?: string;
};

// Both kinds of guaranteed prize share focus, skip and resume behaviour.
// The model is already saved. Only acknowledging it advances the queue.
export function celebrate(scene: Ceremony) {
  const { panel, controls, canvas, draw, reveal, accept, unlock } = scene;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const forward = (text: string, onclick: () => void, primary = false) =>
    h('button', { type: 'button', class: primary ? 'sk-btn sk-primary' : 'sk-btn', onclick }, text, icon(ArrowRight, 18));
  let shown = false, start = 0, previous = 0;
  function present() {
    if (shown) return;
    shown = true;
    canvas.removeEventListener('click', skip);
    panel.dataset.revealed = 'true';
    scene.present();
    const equip = h('button', { type: 'button', class: 'sk-btn sk-primary', onclick: () => accept(true) },
      icon(Check, 20), 'Equip now');
    controls.replaceChildren(equip, forward('Continue', () => accept(false)));
    if (panel.isConnected) equip.focus({ preventScroll: true });
  }
  function skip() {
    previous = reveal + 1;
    start = performance.now() - previous * 1000;
    present();
    draw(previous);
  }
  function animate(now: number) {
    if (!panel.isConnected || !panel.closest('dialog[open]')) return;
    if (still.matches) { skip(); return; }
    if (!start) start = now;
    const t = Math.max(previous, (now - start) / 1000);
    if (!shown) {
      if (t >= reveal) present();
      else scene.beat?.(t, previous);
    }
    draw(t);
    previous = t;
    requestAnimationFrame(animate);
  }
  function begin() {
    if (still.matches) { skip(); return; }
    const jump = h('button', { type: 'button', class: 'sk-btn sk-skip', onclick: skip }, icon(ChevronsRight, 19), 'Skip');
    controls.replaceChildren(jump);
    canvas.addEventListener('click', skip, { once: true });
    draw(0);
    scene.start?.();
    requestAnimationFrame(animate);
    if (panel.isConnected) jump.focus({ preventScroll: true });
  }
  // A saved prize can precede the first gesture that allows sound.
  if (unlock) {
    draw(reveal - .04);
    const play = () => {
      canvas.removeEventListener('click', play);
      unlock();
      begin();
    };
    canvas.addEventListener('click', play, { once: true });
    controls.append(forward(scene.startLabel ?? 'Reveal model', play, true));
  } else begin();
  return panel;
}
