// localStorage persistence, namespaced by the prototype's slug. Every read is
// defensive: storage can be missing (private mode), full, or hold old shapes.
import { sanitizeParts, type Parts } from './parts';

export interface SavedItem {
  id: string;
  text: string;
  /** Present when it was made in the builder, so Edit can restore the parts. */
  parts?: Parts;
  at: number;
}

export type Tab = 'library' | 'builder' | 'garden' | 'saved';

export interface BuilderState {
  parts: Parts;
  /** Hand-edited text; null means "use the parts". */
  override: string | null;
}

export function createStore(slug: string) {
  const key = (k: string) => `${slug}:${k}`;
  const read = <T>(k: string, fallback: T): T => {
    try {
      const v = localStorage.getItem(key(k));
      return v == null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  };
  /** Returns false when storage refused the write (full or blocked). */
  const write = (k: string, v: unknown): boolean => {
    try {
      localStorage.setItem(key(k), JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  };

  return {
    loadSaved(): SavedItem[] {
      const list = read<unknown>('saved', []);
      if (!Array.isArray(list)) return [];
      return list
        .filter((x): x is SavedItem => !!x && typeof x.text === 'string' && x.text.trim() !== '')
        .map((x) => ({
          id: typeof x.id === 'string' ? x.id : newId(),
          text: x.text,
          parts: x.parts ? sanitizeParts(x.parts) : undefined,
          at: typeof x.at === 'number' ? x.at : Date.now(),
        }));
    },
    saveSaved: (list: SavedItem[]) => write('saved', list),

    loadRecent(): string[] {
      const list = read<unknown>('recent', []);
      return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
    },
    saveRecent: (list: string[]) => write('recent', list),

    loadTab(): Tab {
      const t = read<unknown>('tab', 'library');
      return t === 'builder' || t === 'garden' || t === 'saved' ? t : 'library';
    },
    saveTab: (t: Tab) => write('tab', t),

    loadBuilder(): BuilderState {
      const b = read<Partial<BuilderState> | null>('builder', null);
      return {
        parts: sanitizeParts(b?.parts),
        override: typeof b?.override === 'string' ? b.override : null,
      };
    },
    saveBuilder: (b: BuilderState) => write('builder', b),

    loadGarden: <T>() => read<T | null>('garden', null),
    saveGarden: (g: unknown) => write('garden', g),
  };
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
