import type { Foundry } from './world.ts';

export const items = ['porter', 'ram', 'basket', 'alloy', 'moth', 'wheel', 'magnet', 'flue'] as const;
export type Item = typeof items[number];
export type Levels = Record<Item, number>;

type Gifts = readonly number[];
export const basketLoad = (level: number, gifts: Gifts) => (3 + level*3) * (gifts[1]===1 ? 2 : 1);
export const mothLoad = (level: number, gifts: Gifts) => (7 + level*2) * (gifts[1]===0 ? 3 : 1);
export const showerSize = (level: number, gifts: Gifts) => (6 + level*2) * (gifts[3]===1 ? 2 : 1);
export const catchRate = (level: number, gifts: Gifts) => .06*level + (gifts[3]===0 ? .25 : 0);
export const carriageSize = (basket: number, ram: number, gifts: Gifts) => 30 + 8*basketLoad(basket,gifts) + 7*ram;

interface Tool {
  name: string;
  cost: number;
  growth: number;
  limit: number;
  initial: number;
  benefit: (n: number, gifts: Gifts) => string;
}

export const tools: Record<Item, Tool> = {
  porter: { name: 'Sootling', cost: 4, growth: 1.36, limit: 44, initial: 2, benefit: n => recruits('porter',n)>1 ? 'Hire ' + recruits('porter',n) + ' gold carriers' : 'Carry gold to the forge' },
  ram: { name: 'Ringer', cost: 8, growth: 1.52, limit: 32, initial: 0, benefit: () => 'Strike the bell for you' },
  basket: { name: 'Baskets', cost: 16, growth: 3.7, limit: 10, initial: 0, benefit: (n,gifts) => 'Carry ' + basketLoad(n+1,gifts) + ' drops per trip' },
  alloy: { name: 'Gold leaf', cost: 62, growth: 4.9, limit: 10, initial: 0, benefit: () => 'Double every payout' },
  moth: { name: 'Moonmoth', cost: 120, growth: 2.05, limit: 18, initial: 0, benefit: n => recruits('moth',n)>1 ? 'Hire two flying carriers' : 'Fly gold out of the heap' },
  wheel: { name: 'Flywheel', cost: 240, growth: 4, limit: 9, initial: 0, benefit: (n,gifts) => '+' + (showerSize(n+1,gifts)-showerSize(n,gifts)) + ' drops per strike' },
  magnet: { name: 'Lodestone', cost: 520, growth: 4.8, limit: 7, initial: 0, benefit: () => 'Catch 6% more in midair' },
  flue: { name: 'Blast pipe', cost: 1100, growth: 3.8, limit: 8, initial: 0, benefit: () => 'Fire surplus gold home' },
};

export function recruits(item: Item,count:number) {
  const size=item==='porter' && count>=8 ? 3 : item==='moth' && count>=6 ? 2 : 1;
  return Math.min(size,tools[item].limit-count);
}

export function price(levels: Levels, item: Item) {
  const t = tools[item], count = levels[item];
  if (count>=t.limit) return Infinity;
  let cost=0;
  const n=recruits(item,count);
  for(let i=0;i<n;i++) cost+=Math.ceil(t.cost*t.growth**(count+i-t.initial));
  return cost;
}

export const peaks = [
  { name: 'Ember Hill', goal: 180, left: ['Hotfoot', 'Sootlings run twice as fast. Every fourth walking delivery rings the bell.'], right: ['Twin strike', 'Every third blow releases two showers.'] },
  { name: 'Moonrise', goal: 2_250, left: ['Gilded wings', 'Moonmoths carry triple loads. Every pair of drops earns one extra.'], right: ['Deep pockets', 'Baskets hold twice as much.'] },
  { name: 'Spindle', goal: 28_000, left: ['Echo chamber', 'Peals recharge twice as fast.'], right: ['Flare', 'Hot drops and bonus drops pay fourfold on a peal.'] },
  { name: 'Blue Quarry', goal: 300_000, left: ['Sun catch', 'Catch an extra quarter of the shower. All midair catches pay quadruple.'], right: ['Windfall', 'Ring twice as many drops out of the bell.'] },
  { name: 'Hollow Crown', goal: 3_500_000, left: ['Toll stamps', 'Sootlings earn fourfold. Freight pays double.'], right: ['Sky tax', 'Moonmoths, sweeps, pipes and magnets pay double.'] },
  { name: 'Morning Star', goal: 27_000_000, left: ['Eternal fire', 'The blast pipe fires four times as often. Its cargo earns 12×.'], right: ['Overdrive', 'Automatic ringers swing twice as often.'] },
  { name: 'Dawnspire', goal: 185_000_000, left: ['Sunrise', 'Wake the valley.'], right: ['Sunrise', 'Wake the valley.'] },
] as const;

// Quantities use the current crew and purchases. A gift cannot be taken
// twice, so the candidate lives one slot beyond the existing selection.
export function giftEffect(w:Foundry,side:0|1) {
  const gifts=[...w.choices,side];
  switch(w.choices.length){
    case 0:return side?'Every third blow releases two showers of '+w.shot+' drops.':w.goal.left[1];
    case 1:return side?'Double basket capacity from '+w.load+' to '+basketLoad(w.levels.basket,gifts)+' drops.'
      :'Moonmoths carry triple loads ('+mothLoad(w.levels.basket,gifts)+' drops). Each pair of drops earns one more.';
    case 3:return side?'Double each shower from '+w.shot+' to '+showerSize(w.levels.wheel,gifts)+' drops.'
      :'Raise midair catches from '+Math.round(100*w.catchChance)+'% to '+Math.round(100*catchRate(w.levels.magnet,gifts))+'%. They pay 4×.';
    case 5:if(side&&w.ramRate)return 'Double the ringer rate to '+(w.ramRate*2).toFixed(1)+' blows per second.';
  }
  return (side?w.goal.right:w.goal.left)[1];
}

export const fmt = (n: number): string => {
  if (!Number.isFinite(n)) return 'Max';
  if (n < 10_000) return Math.floor(n).toLocaleString('en-US');
  const index = Math.min(5, Math.floor(Math.log10(n) / 3));
  const v = n / 1000 ** index;
  return parseFloat(v.toFixed(v < 10 ? 2 : 1)) + ['', 'K', 'M', 'B', 'T', 'Q'][index];
};

export function startLevels(): Levels {
  return { porter: 2, ram: 0, basket: 0, alloy: 0, moth: 0, wheel: 0, magnet: 0, flue: 0 };
}

export const timeTxt = (s: number) => Math.floor(s / 60) + 'm ' + Math.floor(s % 60) + 's';
export const flightTxt = (s: number) => {
  const ticks=Math.round(s*10);
  return Math.floor(ticks/600)+'m '+((ticks%600)/10).toFixed(1)+'s';
};
