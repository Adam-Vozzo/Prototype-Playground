// Fits every Mod on its own, turned well up, and drives the same roads: does it do anything, and does anything break?
//   node scripts/midnight-wash/test-mods.mjs
import { leg, load } from './sim-kit.mjs';
const K = await load(), { Sim, Driver, Rng, BASE_STATS, neutral } = K, base = neutral(), bad = [];
const UP = { wallDamage: 0.3, hitDamage: 0.3, wallScrub: 0.2, yourDrain: 0.5, theirDrain: 1.8, hitSpirit: 0.2, slideScrub: 0.4, draftHeat: 0.2, boostCost: 0.5, boostHeat: 0.4, heatLimit: 150, notice: 0.2, jolt: 0.2, guard: 2, bully: 1, nearReach: 0.8, draftShield: 0.9, traffic: 1.8, cookedTime: 0.3, rainGrip: 1.4, rainPower: 0.3, hotPower: 0.3, hurtPower: 0.6, tunnelPower: 0.3, nervePower: 0.3, hotGrip: 0.2, draftGrip: 0.25, fastGrip: 0.2, brakeGrip: 0.25, boostGrip: 0.3, flashClears: 0.4, mend: 1, nearHeal: 2, slideHeal: 4, draftHeal: 3, nearKick: 2, nearCool: 8, nearSpirit: 4, passSpirit: 12, flashSpirit: 8, nearFree: 1, slideFree: 1.5, passFree: 3, slideCool: 12, slideSpirit: 5 };
const up = (k) => UP[k] ?? (base[k] === 0 ? 5 : base[k] * 1.8);

function drive(mods, seed) {
  const sim = new Sim({ first: leg('a', 30 + seed, ['inner', 'coast', 'touge'][seed % 3], ['duel', 'courier', 'patrol'][seed % 3], { rival: seed % 3 ? undefined : 'r', tunnels: [[500, 1000]], weather: { rain: 0.8, wet: 1, fog: 0 }, length: 2600 }), after: () => [] }, { ...BASE_STATS }, () => ({ id: 'r', top: 61, corner: 1, nerve: 0.5, spirit: 100 }), seed, { mods });
  const D = new Driver({ brave: 0.96, think: 0.15, room: 0.3, line: 0.7, slides: 1, wander: 0.4, keys: false, sight: 2.2 }, new Rng(seed)), c = sim.car; if (seed % 2) c.body = 30; // some arrive already in bits
  const sig = [0, 0, 0, 0, 0, 0, 0];
  for (let t = 0; t < 60 && !sim.over; t += 1 / 60) {
    const i = D.step(c, sim.seen(c), 1 / 60, sim.rig); i.boost = c.nerve > 20 && t % 7 < 3; i.flash = Math.round(t * 60) % 120 === 0;
    sim.advance(1 / 60, i);
    for (const k of ['s', 'd', 'vs', 'vd', 'nerve', 'heat', 'body']) if (!Number.isFinite(c[k])) return null;
    if (c.nerve < 0 || c.nerve > c.stats.nerveMax || c.heat < 0 || c.heat > mods.heatLimit + 1e-6 || c.body > c.stats.bodyMax + 1e-6 || Math.abs(c.d) > c.leg.at(c.s).half) return null;
    sig[0] += c.speed; sig[1] += c.nerve; sig[2] += c.heat; sig[3] += c.body; sig[4] += sim.duel.you; sig[5] += sim.duel.them; sig[6] += sim.cargo.health + sim.law.lost * 100;
  }
  return sig;
}
const N = 9, plain = Array.from({ length: N }, (_, i) => drive(neutral(), i));
for (const k of Object.keys(base)) {
  const out = Array.from({ length: N }, (_, i) => drive({ ...neutral(), [k]: up(k) }, i));
  if (out.some((o) => !o)) bad.push(`${k} breaks something`); else if (out.every((o, i) => o.every((v, j) => v === plain[i][j]))) bad.push(`${k} does nothing on ${N} roads`);
}
const all = neutral(); for (const k of Object.keys(all)) all[k] = up(k);
if (Array.from({ length: N }, (_, i) => drive(all, i)).some((o) => !o)) bad.push('everything at once breaks something');
if (bad.length) { console.error('BROKEN\n  ' + bad.join('\n  ')); process.exit(1); }
console.log(`${Object.keys(base).length} mods, each of them does something and none of them breaks anything.`);
