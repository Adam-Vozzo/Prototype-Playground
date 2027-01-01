import { KEY, exportSave, importSave } from './save.ts';
import type { Settings } from './sound.ts';
import type { Foundry } from './world.ts';

type Location = 'localStorage' | 'sessionStorage';
type StorageState = 'local' | 'tab' | 'none' | 'corrupt';
const stores: Location[] = ['localStorage','sessionStorage'];

export const saveAdvice: Record<StorageState,string> = {
  local:'Progress saves on this device. Keep a copy if you change browsers or move the game.',
  tab:'Progress is only saved in this tab. Save a copy before closing it.',
  none:'Storage is unavailable. Save a copy before closing the game.',
  corrupt:'The previous save could not be read. Start a new game or restore a copy to resume saving.',
};

export class SaveStore {
  state: StorageState = 'local';
  slot?: Location;
  private lastTime = 0;
  private lastBody = '';
  private observed = new Map<Location,string|null>();

  read(settings: Settings) {
    let best: {save:ReturnType<typeof importSave>,settings:Settings,slot:Location} | undefined;
    let hadInvalid = false;
    let readable: Location | undefined;
    for (const slot of stores) {
      let raw: string | null;
      try {
        raw = window[slot].getItem(KEY);
        readable ??= slot;
        this.observed.set(slot,raw);
      } catch { continue; }
      if (!raw) continue;
      try {
        // A browser can still read an old local save after its quota fills.
        // Validate both copies independently. A newer reset also wins, even
        // though its age, earnings and milestones are all smaller.
        const draft={...settings};
        const save=importSave(raw,draft);
        if (!best || save.time>best.save.time) best={save,settings:draft,slot};
      } catch { hadInvalid = true; }
    }
    this.slot = best?.slot;
    if (best) {
      this.state = best.slot === 'localStorage' ? 'local' : 'tab';
      this.lastTime = best.save.time;
      Object.assign(settings,best.settings);
      this.lastBody = exportSave(best.save.world,settings,0);
      return best.save;
    }
    this.state = hadInvalid ? 'corrupt' : readable === 'localStorage' ? 'local' : readable ? 'tab' : 'none';
  }

  // The session mirror belongs to this tab. A changed device slot can
  // contain progress (including a fresh start) from another window.
  newer(settings: Settings) {
    if (!this.observed.size) return;
    let raw: string|null;
    try { raw=window.localStorage.getItem(KEY); } catch { return; }
    if (this.observed.get('localStorage') === raw) return;
    this.observed.set('localStorage',raw);
    if (!raw) return;
    const draft={...settings};
    try {
      const save=importSave(raw,draft);
      if (save.time<this.lastTime) return;
      this.state='local';
      this.slot='localStorage';
      this.lastTime=save.time;
      this.lastBody=exportSave(save.world,draft,0);
      Object.assign(settings,draft);
      return save;
    } catch { return; }
  }

  write(w: Foundry, settings: Settings, replace = false) {
    if (this.state === 'corrupt' && !replace) return;
    const remote = this.newer(replace?{...settings}:settings);
    if (remote && !replace) return remote;
    // A background page can receive pagehide or teardown hours after it
    // stopped stepping. Preserve the timestamp of its last real change.
    const body = exportSave(w,settings,0);
    if (!replace && this.lastBody===body && this.state!=='none') return;
    // Two choices can be committed within the same clock millisecond.
    const now = Math.max(Date.now(),this.lastTime+1);
    const save = exportSave(w,settings,now);
    let written: Location | undefined;
    // Keep a mirror for file URLs. A browser may recreate its local storage
    // during navigation while preserving the current tab's session storage.
    for (const slot of stores) {
      try {
        window[slot].setItem(KEY,save);
        written ??= slot;
        this.observed.set(slot,save);
      } catch { /* One or both stores may be unavailable, including in private tabs. */ }
    }
    this.slot = written;
    if (written) {
      this.lastTime = now;
      this.lastBody = body;
    }
    this.state = written === 'localStorage' ? 'local' : written ? 'tab' : 'none';
  }
}

export function saveFile(w: Foundry, settings: Settings) {
  const a = document.createElement('a');
  const data = new Blob([exportSave(w,settings)],{type:'application/json'});
  const url = URL.createObjectURL(data);
  a.href = url;
  a.download = 'chimefall-' + new Date().toISOString().slice(0,10) + '.json';
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export async function loadFile(file: File, current: Settings) {
  if (file.size > 524288) throw Error('That file is too large to be a Chimefall save.');
  try {
    const settings = {...current};
    const { world, time } = importSave(await file.text(),settings);
    return { world, time, settings };
  } catch {
    throw Error('That file is not a readable Chimefall save. Your progress is unchanged.');
  }
}
