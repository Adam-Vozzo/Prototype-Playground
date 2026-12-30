// The standalone studies replace this module at build time. They use the
// same input handling, simulation, audio and tuning as the normal game.
export { Camera } from './camera';
export { createView } from './view';
export { abilityIcon } from './sigils';
export { default as css } from './style.css?inline';

export function labelText(el: HTMLElement, text: string, _color?: string, _size?: number) {
  if (el.textContent !== text) el.textContent = text;
}
