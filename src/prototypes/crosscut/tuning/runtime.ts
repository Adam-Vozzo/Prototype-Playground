import { createTuning, type Setting, type Tuning } from './tuning.js';

export const TEST = import.meta.env.MODE !== 'production';
export const BUILD = TEST ? '2026-12-31-c' : '';
export const FAST = TEST && new URLSearchParams(location.search).get('timing') === 'fast';

// The reference timings are the defaults. Keep the faster experiment in Studio.
function fastSetting(setting: Setting): Setting {
  if (setting.id === 'blink.cast') return { ...setting, default: 0.02 };
  if (setting.id === 'melee.point') return { ...setting, default: 0.25 };
  return setting;
}

export function createControls(settings: Setting[], place: () => string, signal: AbortSignal): Tuning {
  const tuning = createTuning({
    // The game name keys the tuning saves. Keep both profiles on their original keys.
    game: FAST ? 'Crosscut · 1v1' : 'Crosscut · 1v1 · Reference',
    build: BUILD, test: TEST,
    settings: FAST ? settings.map(fastSetting) : settings,
  });
  if (import.meta.env.MODE !== 'production') {
    void import('./tuning-panel.js').then(({ showTuningPanel }) => {
      if (signal.aborted) return;
      const panel = showTuningPanel(tuning, { place });
      signal.addEventListener('abort', () => panel.remove(), { once: true });
    });
  }
  return tuning;
}
