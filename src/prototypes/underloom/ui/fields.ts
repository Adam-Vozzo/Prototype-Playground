/** Sliders, switches and rows of choices, for the settings and the workbench. */
import { h } from '../../../lib/dom';

let ids = 0;
export function slider(label: string, value: number, min: number, max: number, step: number, say: (v: number) => string, set: (v: number) => void) {
  const id = 'ul-f' + ids++;
  const out = h('output', { for: id, class: 'ul-field-val' }, say(value));
  const input = h('input', { id, type: 'range', min, max, step, value: String(value), class: 'ul-range' });
  const fill = () => input.style.setProperty('--at', String((+input.value - min) / (max - min || 1)));
  input.addEventListener('input', () => {
    out.textContent = say(+input.value);
    fill();
    set(+input.value);
  });
  fill();
  const el = h('div', { class: 'ul-field' }, h('label', { for: id }, label), out, input);
  return Object.assign(el, {
    write(v: number) {
      input.value = String(v);
      out.textContent = say(v);
      fill();
    },
    input,
  });
}
export function toggle(label: string, on: boolean, set: (on: boolean) => void) {
  const b = h(
    'button',
    {
      type: 'button',
      class: 'ul-toggle',
      role: 'switch',
      'aria-checked': String(on),
      onclick: () => {
        const now = b.getAttribute('aria-checked') !== 'true';
        b.setAttribute('aria-checked', String(now));
        set(now);
      },
    },
    h('span', {}, label),
    h('span', { class: 'ul-switch', 'aria-hidden': 'true' }, h('span', {})),
  );
  return b;
}
export function choice(label: string, options: { value: number; label: string }[], value: number, set: (v: number) => void) {
  const name = 'ul-r' + ids++;
  return h(
    'fieldset',
    { class: 'ul-seg' },
    h('legend', {}, label),
    h(
      'div',
      { class: 'ul-seg-row' },
      ...options.map((o) =>
        h(
          'label',
          {},
          h('input', { type: 'radio', name, value: String(o.value), checked: o.value === value, onchange: () => set(o.value) }),
          h('span', {}, o.label),
        ),
      ),
    ),
  );
}
