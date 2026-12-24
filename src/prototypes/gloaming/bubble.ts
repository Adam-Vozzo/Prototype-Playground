import * as T from 'three';
import { h } from '../../lib/dom';
import { quayFrames } from '../characters/landing';
import type { Speaking } from './encounters';
import type { Line } from './voice';

export function bubble(shell: HTMLElement, next: () => void) {
  const stamp = h('b', {}),
    spoken = h('span', {}),
    rest = h('span', { 'aria-hidden': 'true', class: 'gm-unsaid' });
  const words = h('span', { class: 'gm-words', 'aria-hidden': 'true' }, spoken, rest);
  const button = h('button', { type: 'button', class: 'gm-bubble', title: 'Next line' }, stamp, words);
  const reader = h('span', { class: 'gm-reader', 'aria-live': 'polite', 'aria-atomic': 'true' });
  button.onclick = next;
  button.hidden = true;
  shell.append(button, reader);
  let line: Line | undefined;
  const ndc = new T.Vector3();
  return (s: Speaking | undefined, camera: T.Camera, width: number, height: number) => {
    if (s) {
      const { person } = s;
      const frame = quayFrames[person.name];
      const top = person.route.size * (frame.center[1] + frame.span * 0.452);
      ndc.copy(person.node.position);
      ndc.y = top;
      ndc.project(camera);
      if (!person.node.visible || ndc.z > 1 || Math.abs(ndc.x) > 1.12 || Math.abs(ndc.y) > 1.46) s = undefined;
    }
    button.hidden = !s;
    if (!s) {
      line = undefined;
      return;
    }
    if (line !== s.line) {
      line = s.line;
      stamp.textContent = line.speaker;
      reader.textContent = line.speaker + ' · ' + line.text;
      button.setAttribute('aria-label', reader.textContent + '. Next line');
      button.dataset.speaker = line.speaker;
    }
    spoken.textContent = line.text.slice(0, s.count);
    rest.textContent = line.text.slice(s.count);
    const x = width * (0.5 + 0.5 * ndc.x),
      y = height * (0.5 - 0.5 * ndc.y);
    const w = button.offsetWidth,
      d = button.offsetHeight;
    const offset = T.MathUtils.clamp(x - w / 2, 9, width - w - 9);
    let above = Math.min(y - 17 - d, height - d - 109);
    const centered = offset > width * 0.032 + 151 && offset + w < width * 0.97 - 308;
    const minTop = centered ? 10 : Math.min(88, height * 0.042 + 57);
    if (above < minTop && height > 450) {
      // When the hat is close to the top controls, move into free sky on its side.
      const right = x < width * 0.5;
      const side = right ? x + 38 : x - 38 - w;
      if (side >= 8 && side + w <= width - 8) {
        button.style.transform = 'translate(' + Math.round(side) + 'px,' + Math.round(minTop) + 'px)';
        button.dataset.tail = right ? 'left' : 'right';
        return ndc.x;
      }
    }
    above = Math.max(minTop, above);
    button.dataset.tail = 'bottom';
    button.style.setProperty('--tail', T.MathUtils.clamp(x - offset, 21, w - 21) + 'px');
    button.style.transform = 'translate(' + Math.round(offset) + 'px,' + Math.round(above) + 'px)';
    return ndc.x;
  };
}
