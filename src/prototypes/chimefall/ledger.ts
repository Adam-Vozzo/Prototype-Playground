export const routes = {
  porter: ['Sootlings','#ef9d57'],
  moth: ['Moonmoths','#a3e7b5'],
  magnet: ['Lodestone','#59cad2'],
  auto: ['Blast pipe','#ea6470'],
  sweep: ['Hand sweeps','#a59ce4'],
  peal: ['Peals','#ffd574'],
  rail: ['Freight','#73b4da'],
  tern: ['Tide tern','#6ccdd8'],
  away: ['Away shift','#b399ba'],
  earlier: ['Earlier work','#b399ba'],
} as const;
export type Route = keyof typeof routes;
export type Ledger = Record<Route,number>;
export type Delivery = Exclude<Route,'away' | 'earlier'>;
export const routeIds = Object.keys(routes) as Route[];

export function clearLedger(): Ledger {
  return { porter:0, moth:0, magnet:0, auto:0, sweep:0, peal:0, rail:0, tern:0, away:0, earlier:0 };
}

export function loadLedger(raw: unknown, total: number) {
  const ledger = clearLedger();
  let remaining = total;
  if (typeof raw === 'object' && raw) {
    for (const key of routeIds) {
      const value = (raw as Record<string,unknown>)[key];
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= remaining) {
        ledger[key] = value;
        remaining -= value;
      }
    }
  }
  // An earlier save can have a balance but no breakdown.
  ledger.earlier += remaining;
  return ledger;
}

export function airIncome(ledger: Ledger) {
  return ledger.moth + ledger.magnet + ledger.auto + ledger.sweep;
}
