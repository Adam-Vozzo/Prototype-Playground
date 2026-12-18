import { icon } from '../../lib/icon';
import { ArrowLeft, SlidersHorizontal, Volume2, VolumeX, Play, RotateCcw } from 'lucide';
import { type audio, type Cue } from './sound';

const labels: Record<Cue, string> = {
  mote: 'XP mote',
  shot: 'Rifle',
  split: 'Split bolts',
  hit: 'Armour hit',
  kill: 'Drone collapse',
  dash: 'Dash',
  refract: 'Prism activation',
  hurt: 'Shield damage',
  rise: 'Manta lock',
  breach: 'Glass impact',
  reward: 'Relay',
  repair: 'Repair',
  boss: 'Boss arrival',
  won: 'Boss core',
  lost: 'Signal lost',
  select: 'Interface',
  step: 'Glass footsteps',
  wood: 'Oak footsteps',
  water: 'Pond ambience',
};
export function settings(menu: HTMLElement, sound: ReturnType<typeof audio>) {
  const main = menu.querySelector<HTMLElement>('.sw-main')!;
  const panel = menu.querySelector<HTMLElement>('.sw-panel')!;
  const tools = menu.querySelector<HTMLElement>('.sw-tools')!;
  const mute = tools.querySelector('button')!;
  const dev = tools.querySelectorAll('button')[1];
  dev.prepend(icon(SlidersHorizontal, 16));
  let previous = sound.volume('master') || 1;
  const channels = new Set<() => void>();
  function update() {
    const muted = sound.volume('master') === 0;
    mute.replaceChildren(icon(muted ? VolumeX : Volume2, 17), muted ? 'Unmute' : 'Mute');
    for (const sync of channels.values()) sync();
  }
  function row(name: Parameters<typeof sound.volume>[0], label: string, preview = false) {
    const line = document.createElement('div');
    line.className = 'sw-channel';
    const input = document.createElement('input');
    input.type = 'range';
    input.min = '0';
    input.max = '100';
    input.setAttribute('aria-label', label);
    const output = document.createElement('output');
    const caption = document.createElement('span');
    caption.textContent = label;
    const sync = () => {
      input.value = String(Math.round(sound.volume(name) * 100));
      output.textContent = input.value + '%';
      input.style.setProperty('--level', output.textContent);
    };
    channels.add(sync);
    input.oninput = () => {
      sound.setVolume(name, +input.value / 100);
      update();
    };
    line.append(caption, input, output);
    if (preview) {
      const test = document.createElement('button');
      test.append(icon(Play, 14));
      test.setAttribute('aria-label', 'Preview ' + label);
      test.onclick = () => {
        sound.enable();
        sound.preview(name as Cue);
      };
      line.prepend(test);
    }
    return line;
  }
  const basic = menu.querySelector('.sw-basic')!;
  basic.append(row('master', 'Master'), row('effects', 'Effects'), row('water', 'Ambience'));
  const list = panel.querySelector('.sw-list')!;
  const cues = Object.keys(labels) as Cue[];
  for (const cue of cues) list.append(row(cue, labels[cue], true));
  mute.onclick = () => {
    const level = sound.volume('master');
    if (level) previous = level;
    sound.setVolume('master', level ? 0 : previous);
    update();
  };
  const [back, reset] = panel.querySelectorAll('button.sw-action');
  back.prepend(icon(ArrowLeft, 16));
  reset.prepend(icon(RotateCcw, 15));
  function close() {
    panel.hidden = true;
    main.hidden = false;
  }
  back.addEventListener('click', () => {
    close();
    dev.focus();
  });
  dev.onclick = () => {
    main.hidden = true;
    panel.hidden = false;
    list.scrollTop = 0;
    (back as HTMLButtonElement).focus();
  };
  reset.addEventListener('click', () => {
    for (const cue of cues) sound.setVolume(cue, 1);
    update();
  });
  update();
  return {
    close,
    back() {
      if (panel.hidden) return false;
      close();
      dev.focus();
      return true;
    },
  };
}
