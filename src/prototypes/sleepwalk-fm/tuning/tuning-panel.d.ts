import type { Tuning } from './tuning.js';

export interface PanelOptions {
  /** A KeyboardEvent.code. 'Backquote' unless you say otherwise. */
  key?: string;
  /** Where the player is, for the copied text. */
  place?: () => string;
  open?: boolean;
  parent?: HTMLElement;
  /** 'game' if the player moves with the arrow keys. */
  arrows?: 'panel' | 'game';
  large?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
}

export function showTuningPanel(tuning: Tuning, options?: PanelOptions): {
  toggle(open?: boolean): void;
  readonly isOpen: boolean;
  remove(): void;
};
