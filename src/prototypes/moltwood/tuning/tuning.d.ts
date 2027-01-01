export type Value = number | boolean | string;

export interface Setting {
  id: string;
  /** The section down the left, such as Movement. */
  tab: string;
  /** The group inside it, such as Roll. */
  heading?: string;
  /** Two or three plain words. */
  label: string;
  /** One sentence, shown when pointing at the name. */
  says?: string;
  /** cm, s, °, × and so on. A setting in % is kept as a fraction: 0.3, not 30. */
  unit?: string;
  /** A number, on or off, a '#rrggbb' colour, or one of `options`. */
  default: Value;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  /** Other words somebody might search for. */
  find?: string[];
}

export interface Tuning {
  readonly game: string;
  readonly build: string;
  readonly test: boolean;
  readonly settings: Setting[];
  /** The values now. Read them where they're used, every time. */
  readonly values: Record<string, any>;
  get(id: string): Value;
  set(id: string, value: Value): void;
  reset(id: string): void;
  resetAll(): void;
  readonly canUndo: boolean;
  undoReset(): void;
  changed(): Setting[];
  on(hear: (id: string, value: Value) => void): () => void;
  text(place?: string): string;
  load(text: string): { loaded: number; missing: string[] };
}

export function createTuning(options: { game: string; build?: string; test?: boolean; settings: Setting[] }): Tuning;
export function show(setting: Setting, value: Value, unit?: boolean): string;
export function read(setting: Setting, text: string): Value | null;
