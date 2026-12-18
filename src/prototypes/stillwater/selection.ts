import { Check, Waves, Crosshair } from 'lucide';
import { icon } from '../../lib/icon';
import { upgrades, type Upgrade } from './upgrades';
import type { Game } from './game';

// Fine optical engravings. Each ability has its own rotational symmetry.
export function engraving(key: Upgrade) {
  const i = Object.keys(upgrades).indexOf(key);
  const count = [5, 8, 3, 6, 4, 9, 2, 3, 5, 4, 7, 12, 3, 2, 6, 14, 2, 3][i];
  const path = [
    'M-24 10 Q0 -25 24 10 Q0 -4 -24 10',
    'M0 0 Q-18 -15 0 -29 Q10 -18 0 0',
    'M0 -29 Q-25 4 0 14 Q25 4 0 -29',
    'M0 -28 L10 -6 L0 4 L-3 -6Z',
    'M0 -29 L9 -13 L0 0 L-9 -13Z',
    'M0 -28 L0 -6 M-6 -21 L0 -15 L6 -21',
  ][i % 6];
  return `<svg viewBox="-36 -36 72 72" aria-hidden="true"><circle r="31" opacity=".45" stroke-dasharray="1 3"/><circle r="24" opacity=".24"/>${Array.from({ length: count }, (_, n) => `<path transform="rotate(${(360 * n) / count + i * 13})" d="${path}"/>`).join('')}<circle r="3" fill="currentColor"/></svg>`;
}
export function selection(el: HTMLElement, game: Game, update: () => void) {
  const overlay = document.createElement('div');
  overlay.className = 'sw-selection';
  el.append(overlay);
  return () => {
    overlay.replaceChildren();
    if (game.state !== 'upgrade') return;
    overlay.classList.toggle('core', game.core);
    for (const role of ['attack', 'motion'] as const) {
      const half = document.createElement('section');
      half.className = 'sw-choice ' + role;
      const label = role === 'motion' ? 'Movement' : 'Attack';
      half.innerHTML = `<small>${game.core ? 'Boss core' : 'Level ' + game.experience.level} &nbsp; / &nbsp; ${label}</small><h2 aria-live="polite">Choose ${game.core ? 'an ability' : 'an upgrade'}</h2><div></div>`;
      half.querySelector('small')!.prepend(icon(role === 'motion' ? Waves : Crosshair, 15));
      const row = half.querySelector('div')!;
      const heading = half.querySelector('h2')!;
      const prompt = heading.textContent;
      for (const key of game.options[role]) {
        const tile = document.createElement('button');
        const [name, detail] = upgrades[key];
        const level = game.rank(key);
        const repeat: Partial<Record<Upgrade, string>> = {
          arc: 'Increase chain damage by 25% of a bolt.',
          jet: 'Boost trail damage and dash recharge.',
          blades: 'Increase blade damage.',
          halo: 'Increase nova damage.',
          lance: 'Increase both side bolts’ damage.',
          seeker: 'Increase pod damage.',
          aegis: 'Rebuild the shield sooner.',
          frost: 'Slow drones for 1.6s longer.',
          blast: 'Increase splash damage.',
        };
        const effect =
          key === 'tempo' && level === 3
            ? 'Convert each rifle lane into a continuous laser.'
            : key === 'tide'
              ? 'Dash cooldown drops to ' + (1.6 + 0.72 * (game.dashCooldown - 1.6)).toFixed(2) + 's.'
              : level && repeat[key]
                ? repeat[key]
                : detail;
        tile.innerHTML =
          engraving(key) +
          `<strong>${name}</strong><span>${effect}</span><b>${level ? 'Level ' + (level + 1) : game.core ? 'Equip' : 'Select'}</b>`;
        const action = tile.querySelector('b')!;
        const initial = action.textContent;
        tile.setAttribute('aria-pressed', 'false');
        const confirm = () => {
          if (tile.disabled || !tile.isConnected) return;
          const selecting = game.picked[role] !== key;
          if (!(selecting ? game.choose(role, key) : game.deselect(role, key))) return;
          half.classList.toggle('locked', selecting);
          tile.classList.toggle('selected', selecting);
          tile.setAttribute('aria-pressed', String(selecting));
          action.textContent = selecting ? 'Tap to undo' : initial;
          if (selecting) action.prepend(icon(Check, 14));
          heading.textContent = selecting ? 'Waiting for partner' : prompt;
          row.querySelectorAll('button').forEach((b) => (b.disabled = selecting && b !== tile));
          update();
        };
        // A second finger does not always produce a synthetic click on iOS.
        let pointer = -1;
        tile.onpointerdown = (e) => {
          if (tile.disabled || pointer !== -1) return;
          pointer = e.pointerId;
          tile.setPointerCapture(pointer);
        };
        tile.onpointerup = (e) => {
          if (pointer !== e.pointerId) return;
          pointer = -1;
          if (tile.contains(document.elementFromPoint(e.clientX, e.clientY))) confirm();
        };
        tile.onpointercancel = () => {
          pointer = -1;
        };
        tile.onclick = (e) => {
          if (!e.detail) confirm();
        };
        row.append(tile);
      }
      overlay.append(half);
    }
  };
}
