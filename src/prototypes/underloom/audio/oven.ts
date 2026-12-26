/** Makes every sound there is, away from the frame. Told what is wanted first; sends back samples. */
import { bakeBed, bakeNote, bakeSound } from './bake.ts';
import { bank } from './bank/index.ts';
import type { Card } from './bank/kit.ts';
import { instruments } from './instruments.ts';
import { impulse, type Space } from './space.ts';

export type Order = { key: string; sort: 'sound'; name: string; take: number; long?: number } | { key: string; sort: 'note'; name: string; at: number; take: number } | { key: string; sort: 'bed'; name: string } | { key: string; sort: 'space'; name: Space; sr: number };
export type Facts = Omit<Card, 'make'>;
/** What the player has to know about each sound without having the recipes. */
export interface List {
  cards: Record<string, Facts>;
  instruments: Record<string, { every: number; takes: number; held?: boolean }>;
}
export type Tray = { list: List } | { key: string; sr: number; tapes: Float32Array[] };

export function list(): List {
  const cards: List['cards'] = {},
    played: List['instruments'] = {};
  for (const [n, { make: _, ...c }] of Object.entries(bank)) cards[n] = c;
  for (const [n, { every, takes, held }] of Object.entries(instruments)) played[n] = { every, takes, held };
  return { cards, instruments: played };
}
export function bake(o: Order): { key: string; sr: number; tapes: Float32Array[] } {
  if (o.sort === 'space') return { key: o.key, sr: o.sr, tapes: impulse(o.name, o.sr) };
  const b = o.sort === 'sound' ? bakeSound(o.name, o.take, undefined, o.long) : o.sort === 'note' ? bakeNote(o.name, o.at, o.take) : bakeBed(o.name);
  return { key: o.key, sr: b?.sr ?? 8000, tapes: b ? [b.x] : [] };
}
// Also imported as it is, where there are no workers (and by the checks): then nobody is listening.
const me = globalThis as unknown as { WorkerGlobalScope?: unknown; postMessage(m: Tray, give?: Transferable[]): void; onmessage: ((e: MessageEvent<Order>) => void) | null };
if (me.WorkerGlobalScope && typeof document === 'undefined') {
  me.postMessage({ list: list() });
  me.onmessage = ({ data }) => {
    const out = bake(data);
    me.postMessage(out, out.tapes.map((t) => t.buffer));
  };
}
