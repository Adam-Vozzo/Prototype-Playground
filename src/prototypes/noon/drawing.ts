/** Placeholder until the real thing lands. */
import type { Save } from './save';

export interface Drawing {
  /** Goes inside the map panel. */
  el: HTMLElement;
  /** Redraw from the save. Called when the panel opens, and at the end. */
  draw(save: Save, at: { day: number; x: number; z: number; yaw: number }): void;
  /** The finished picture as a PNG, for keeping. */
  png(save: Save): Promise<Blob>;
}
export function createDrawing(_signal: AbortSignal, _go: (momentId: string) => void): Drawing {
  return { el: document.createElement('div'), draw() {}, png: async () => new Blob() };
}
