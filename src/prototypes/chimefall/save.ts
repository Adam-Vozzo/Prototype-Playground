import { COLUMNS, HEAT_LIMIT, Foundry, MAX_FLYING, PEAL_LEAD, PEAL_SPAN } from './world.ts';
import { items, peaks, tools } from './catalogue.ts';
import { loadLedger } from './ledger.ts';
import {readReceipt} from './shift.ts';
import type { Settings } from './sound.ts';

export const KEY = 'chimefall.v1';
const count = (n: unknown, high = 1e25): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= high;

export function exportSave(w: Foundry, s: Settings, now = Date.now()) {
  const { gold, total, strikes, delivered, peals, dawns, age, charge, choices, levels,
    pile, drops, crew, ramClock, blastClock } = w;
  const { railTime, freight, trainBoost, railTrips, signals, lastFare } = w;
  return JSON.stringify({ now, checkpoint:w.checkpoint(), reserve:w.reserve, hand:w.hand, wave:w.wave, journey:w.journey, yard:w.yard.open ? w.yard : undefined, income:w.income, relay:w.relay, pulses:w.pulses, gold, total, strikes, delivered, peals, dawns, age, charge, choices, levels,
    railTime, freight, trainBoost, gate:w.gate, hopper:w.hopper, gateFraction:w.gateFraction, railTrips, signals, lastFare, perfect: w.perfect, rush: w.rush,
    pile, drops, crew, ramClock, blastClock, scoop:w.scoop, receipt:w.receipt, settings: s });
}

export function importSave(json: string, s: Settings) {
  const data = JSON.parse(json);
  if (!data || !count(data.now,8.64e15) || !Number.isSafeInteger(data.now) || !count(data.gold) || !count(data.total) || data.gold > data.total
    || !count(data.age,1e10) || !count(data.dawns, 1e6) || !Number.isInteger(data.dawns) || !count(data.strikes) || !count(data.delivered)
    || !count(data.charge, 100) || !count(data.peals)
    || !data.levels || !items.every(item => Number.isInteger(data.levels[item])
      && data.levels[item] >= tools[item].initial && data.levels[item] <= tools[item].limit)
    || !Array.isArray(data.choices) || data.choices.length > peaks.length
    || !data.choices.every((v: unknown) => v === 0 || v === 1)
    || !Array.isArray(data.pile) || data.pile.length !== COLUMNS
    || !data.pile.every((v: unknown) => count(v) && Number.isInteger(v))
    || !Array.isArray(data.drops) || data.drops.length > MAX_FLYING
    || !Array.isArray(data.crew) || data.crew.length !== data.levels.porter + data.levels.moth
    || !count(data.ramClock,1) || !count(data.blastClock,1)) throw Error('Save data is incomplete.');
  const w = new Foundry();
  w.restoreCheckpoint(data.checkpoint);
  w.gold = data.gold; w.total = data.total; w.strikes = data.strikes; w.delivered = data.delivered;
  if (count(data.hand,1)) w.hand = data.hand;
  if (count(data.scoop,.5)) w.scoop = data.scoop;
  if (count(data.wave,1)) w.wave = data.wave;
  w.income = loadLedger(data.income,w.total);
  w.receipt=readReceipt(data.receipt);
  if (count(data.relay,3) && Number.isInteger(data.relay)) w.relay = data.relay;
  if (Array.isArray(data.pulses) && data.pulses.length <= 64 && data.pulses.every((n:unknown) => count(n,1))) w.pulses = data.pulses;
  w.dawns = data.dawns; w.age = data.age; w.peals = data.peals; w.charge = data.charge;
  w.choices = data.choices; w.levels = data.levels;
  w.journey.restore(data.journey,w.choices,w.dawns,w.age);
  if (w.won) {
    w.yard.load(data.yard);
    if (w.yard.open && (!w.yard.started || w.yard.started>w.age)) w.yard.started=w.journey.finished;
  }
  w.pile = data.pile;
  w.waiting = w.pile.reduce((a,b) => a + b,0);
  w.reserve=Math.min(HEAT_LIMIT,count(data.reserve,w.delivered)&&Number.isInteger(data.reserve)?data.reserve:Math.min(w.delivered,w.waiting));
  w.ramClock = data.ramClock; w.blastClock = data.blastClock;
  if (count(data.railTime,13)) w.railTime = data.railTime;
  if (count(data.freight,w.carriage) && Number.isInteger(data.freight)) w.freight = data.freight;
  if (w.railway) {
    w.gate = data.gate === true;
    if (count(data.hopper,w.carriage-w.freight) && Number.isInteger(data.hopper)) w.hopper = data.hopper;
    if (count(data.gateFraction,1)) w.gateFraction = data.gateFraction;
  }
  if (count(data.trainBoost,2) && Number.isInteger(data.trainBoost)) w.trainBoost = data.trainBoost;
  if (count(data.railTrips)) w.railTrips = data.railTrips;
  if (count(data.signals)) w.signals = data.signals;
  if (count(data.rush,w.rushDuration)) w.rush = data.rush;
  if (count(data.perfect)) w.perfect = data.perfect;
  if (count(data.lastFare)) w.lastFare = data.lastFare;
  w.drops = data.drops; w.crew = data.crew;
  for (const d of w.drops) {
    if (!d || ![d.x,d.y,d.vx,d.vy].every(v=>Number.isFinite(v) && Math.abs(v) <= 1600) || typeof d.bounce !== 'boolean'
      || !count(d.n) || !Number.isInteger(d.n) || d.n === 0 || !count(d.age,5) || !count(d.flight,3)
      || d.hot!==undefined && (d.kind!=='peal'||!count(d.hot,d.n)||!Number.isInteger(d.hot))
      || d.release!==undefined&&(d.kind!=='peal'||!count(d.release,PEAL_LEAD+PEAL_SPAN)||d.flight-d.release<.3)
      || !['rain','sweep','auto','peal','magnet'].includes(d.kind)) throw Error('Invalid drop.');
  }
  const members = new Set<string>();
  for (const a of w.crew) {
    if (!a || !count(a.x,360) || !count(a.cargo) || !Number.isInteger(a.cargo)
      || !count(a.speed,2) || a.speed < .1 || !Number.isInteger(a.slot) || a.slot < -1 || a.slot >= COLUMNS
      || !count(a.lane,3) || !Number.isInteger(a.lane) || typeof a.wing !== 'boolean'
      || !count(a.id,(a.wing ? w.levels.moth : w.levels.porter)-1) || !Number.isInteger(a.id)
      || !count(a.phase) || !Number.isFinite(a.rest) || Math.abs(a.rest) > 2) throw Error('Invalid sootling.');
    members.add((a.wing ? 'm' : 's') + a.id);
  }
  if (members.size !== w.crew.length) throw Error('Duplicate crew member.');
  if (data.settings) {
    for (const key of ['effects','music'] as const) if (count(data.settings[key],100)) s[key] = data.settings[key];
    for (const key of ['reduced','toggle','mute'] as const) if (typeof data.settings[key] === 'boolean') s[key] = data.settings[key];
  }
  return { world: w, time: data.now as number };
}

export { sleepShift } from './sleep.ts';
