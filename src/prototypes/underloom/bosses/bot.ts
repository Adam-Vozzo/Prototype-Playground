/**
 * Four heroes for trying a boss with, all on the real controls: 'careful' takes 0.3 s to notice a warning and then does what works,
 * hits it when it is open and mends when it can; 'middling' is the same person on an ordinary evening: plain blows and only in the plain
 * openings, a little after it opened, and every third blow they don't get out of the way of; 'masher' runs up and strikes; 'idler' stands
 * there. For tools/underloom/checks/bosses.js and boss/pace.js.
 */
import { Vector3 } from 'three';
import type { Loom } from '../game/game';
import type { Hit } from '../game/types';
import { middle, turnTo, type Fight, type PartOptions } from './fight';
import { survives, type Moment, type Plan } from './moves';

export type Style = 'careful' | 'middling' | 'masher' | 'idler';
export interface Result {
  style: Style;
  won: boolean;
  how: string;
  seconds: number;
  /** Stitches lost, and to what. */
  lost: number;
  by: Record<string, number>;
  /** Seconds spent in each phase. */
  phases: number[];
  /** Seconds in which there was something soft to hit. */
  open: number;
  /** And in which there was nothing within a jump that a blow goes into by half or more: the drag. */
  shut: number;
  /** How often each move came, phase by phase: '2.rake' 3. */
  asked: Record<string, number>;
  mended: number;
  downs: number;
}
const place = new Vector3(),
  toe = new Vector3(),
  side = new Vector3(),
  DOWN = new Vector3(0, -1, 0);
const ROUND = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);

export async function play(g: Loom & { run(s: number, each?: () => void): void }, f: Fight, style: Style, most = 300, each?: () => void, film?: () => Promise<void>): Promise<Result> {
  const { input, player: p, rigging } = g,
    out: Result = { style, won: false, how: 'time ran out', seconds: 0, lost: 0, by: {}, phases: [], open: 0, shut: 0, asked: {}, mended: 0, downs: 0 },
    v = input.virtual;
  const plain = style === 'middling';
  let hp = p.hp,
    counted = 0,
    plan: Plan | null = null,
    of = '',
    line: number | null = null,
    since = 0,
    tapped = 0,
    leapt = 0,
    aimed = 0,
    seen = '',
    was = '',
    died = false,
    fell = 0,
    heard = 0,
    airing = false,
    sank = 0;
  const stop = () => {
    v.x = v.y = 0;
    v.down.clear();
  };
  /** Is there a floor, that far off in that direction? */
  const footing = (a: number, far: number) => !p.grounded || !!g.solids.ray(toe.set(p.pos.x + Math.sin(a) * far, p.pos.y + 0.7, p.pos.z + Math.cos(a) * far), DOWN, 3.4);
  /** And no wall before that. */
  const free = (a: number, far: number) => !g.solids.ray(toe.set(p.pos.x, p.pos.y + 0.6, p.pos.z), side.set(Math.sin(a), 0, Math.cos(a)), far + p.radius);
  const go = (heading: number, pace = 1) => {
    if (!footing(heading, 0.75)) {
      // Not over the edge. Back towards the middle.
      const home = middle(f.ring, f.plan.id).at;
      heading = Math.atan2(home.x - p.pos.x, home.z - p.pos.z);
    }
    const a = heading - rigging.yaw;
    v.y = Math.cos(a) * pace;
    v.x = -Math.sin(a) * pace;
  };
  const tap = (every: number) => {
    // Down for one step in so many.
    tapped += 1 / 60;
    v.down.delete('strike');
    if (tapped > every) {
      tapped = 0;
      v.down.add('strike');
    }
  };
  /** The best thing to hit, and how. */
  const target = () => {
    let best: { o: PartOptions; e: Fight['parts'][0]['e']; how: 'strike' | 'plunge'; worth: number; d: number } | null = null;
    for (const { e, o } of f.parts) {
      if (!e.hit || (plain && (!f.open || o.name.startsWith('pot')))) continue;
      const d = Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - e.radius,
        ask = (kind: Hit['kind']) => (o.soft ? o.soft({ kind, damage: 5, from: p, at: e.pos, dir: e.pos, knock: 1 }) : f.open ? 1 : 0.34);
      const low = e.pos.y - f.floor,
        top = low + e.height;
      const tries: ['strike' | 'plunge', boolean][] = [
        ['strike', low < 2],
        ['plunge', !plain && o.pogo !== false && top < 2.6],
      ];
      for (const [how, can] of tries) {
        if (!can) continue;
        const worth = ask(how) * (how === 'plunge' ? 0.8 : 1) - d * 0.03;
        if (ask(how) > 0 && (!best || worth > best.worth)) best = { o, e, how, worth, d };
      }
    }
    return best;
  };
  /** Would a blow go into anything just now that one can get at from where one stands? */
  const gives = () =>
    f.parts.some(({ e, o }) => {
      if (!e.hit || o.name.startsWith('pot')) return false;
      const ask = (kind: Hit['kind']) => (o.soft ? o.soft({ kind, damage: 5, from: p, at: e.pos, dir: e.pos, knock: 1 }) : f.open ? 1 : 0.34),
        low = e.pos.y - Math.max(f.floor, p.grounded ? p.pos.y : f.floor);
      return (low < 2 && ask('strike') >= 0.5) || (o.pogo !== false && low + e.height < 2.2 && ask('plunge') >= 0.5);
    });
  /** To get to the far side of it one goes round it, not through it. Null: nothing is in the way. */
  const round = (to: { x: number; z: number }, near: number) => {
    const a = Math.atan2(p.pos.x - f.at.x, p.pos.z - f.at.z),
      b = Math.atan2(to.x - f.at.x, to.z - f.at.z),
      off = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return Math.abs(off) > near ? a + Math.sign(off) * (Math.PI / 2 + (f.apart > 5 ? 0.35 : f.apart < 3.6 ? -0.25 : 0)) : null;
  };
  const attack = () => {
    const b = target();
    if (!b) return stop();
    const about = b.e !== f.body.core && Math.hypot(b.e.pos.x - f.at.x, b.e.pos.z - f.at.z) > 0.6 && b.d > 1.2 ? round(b.e.pos, 0.9) : null,
      to = about ?? Math.atan2(b.e.pos.x - p.pos.x, b.e.pos.z - p.pos.z);
    v.down.delete('jump');
    if (b.how === 'plunge') {
      if (b.d > 0.5) go(to);
      else go(to, 0.5);
      if (p.grounded && b.d < 0.9 && leapt <= 0) {
        v.down.add('jump');
        leapt = 0.45;
      } else if (!p.grounded) {
        if (p.vel.y > 1 && leapt > 0) v.down.add('jump');
        v.down.delete('strike');
        if (p.vel.y < 4 && p.pos.y > b.e.pos.y + b.e.height * 0.9 && p.move !== 'plunge') {
          tap(0.05);
          // Down is said with the other hand: without it, so near to it, the button is a swing.
          if (!p.deep) v.down.add('crouch');
        } else v.down.delete('crouch');
      }
      leapt -= 1 / 60;
      return;
    }
    if (b.d > 1.1) go(to);
    else go(to, 0.12);
    if (b.d < 1.7) tap(style === 'masher' ? 0.12 : plain ? 0.3 : 0.18);
    else v.down.delete('strike');
  };
  /**
   * Which way it is going to come. What comes with its whole body goes through the spot it aimed at from wherever it is by now, and it may have moved since it
   * made up its mind (the Snarl swings out to one side first). Once it is past the spot, it goes on as it came.
   */
  const comes = () => {
    if (!f.move.danger.some((d) => d.kind === 'body')) return f.way;
    const x = f.aim.x - f.at.x,
      z = f.aim.z - f.at.z,
      to = Math.atan2(x, z);
    if (Math.hypot(x, z) > 0.6 && Math.abs(turnTo(line ?? f.way, to)) < Math.PI / 2) line = to;
    return line ?? f.way;
  };
  /** What to do about the move being made. */
  const answer = () => {
    const m = f.move,
      now: Moment = { t: f.stage === 'blow' ? f.dur0 + f.t : f.t, it: f.at, way: comes(), aim: f.aim, hero: p.pos, tell: f.stage === 'blow' ? f.dur0 : f.dur, floor: f.floor },
      left = f.stage === 'warn' ? f.dur - f.t : 0,
      home = middle(f.ring, f.plan.id).at,
      // Rather back into the middle than into a corner.
      ways = ROUND.map((a) => ({ a, cost: Math.hypot(p.pos.x + Math.sin(a) * 3 - home.x, p.pos.z + Math.cos(a) * 3 - home.z) })).sort((a, b) => a.cost - b.cost).filter(({ a }) => footing(a, 1.7) && free(a, 1)),
      far = ways.filter(({ a }) => footing(a, 3.1));
    const slack = { ...m, danger: m.danger.map((d) => ({ ...d, ...('r' in d && { r: d.r + 0.25 }), ...('wide' in d && { wide: d.wide + 0.4 }), high: d.high + 0.1 })) } as typeof m,
      ok = (q: Plan) => survives(slack, now, q, f.plan.legs);
    if (!p.grounded) return plan;
    if (ok({ run: null })) return { run: null };
    // Strike as it falls: the Crook takes 0.06 s to arrive.
    if (m.beat && left < m.beat * 0.7 && f.apart < 3.4) return null;
    // Jump at the last good moment, not the first.
    if (m.answers.includes('jump')) {
      const later = [0.07, 0.1, 0.2, 0.35, 0.6].filter((s) => ok({ run: null, leap: now.t + s }));
      if (ok({ run: null, leap: now.t }) && later[0] !== 0.07) return { run: null, leap: now.t };
      if (later.length > 1 || (later.length && !ok({ run: null, leap: now.t }))) return { run: null };
      if (later.length) return { run: null, leap: now.t };
    }
    if (m.answers[0] === 'duck' && ok({ run: null, duck: true })) return { run: null, duck: true };
    if (plan && plan.run !== null && plan.leap === undefined && ok({ run: plan.run })) return { run: plan.run };
    for (const { a } of ways) if (ok({ run: a })) return { run: a };
    if (p.has('running')) for (const { a } of far) if (ok({ run: a, dash: now.t })) return { run: a, dash: now.t };
    for (const { a } of ways) if (ok({ run: a, leap: now.t })) return { run: a, leap: now.t };
    return { run: ways.length ? ways[ways.length - 1].a : null };
  };
  const careful = () => {
    const key = f.id + f.moves;
    if (key !== of) {
      of = key;
      since = 0;
      plan = null;
      line = null;
    }
    since += 1 / 60;
    if (p.seizedBy) {
      stop();
      if (Math.floor(out.seconds * 9) % 2) v.down.add('strike');
      return;
    }
    if (f.stage === 'warn' || f.stage === 'blow') {
      p.lock = null;
      aimed = 0;
      v.down.clear();
      if (since < 0.3 || (plain && f.moves % 3 === 0)) return void (v.x = v.y = 0);
      if (f.stage === 'warn' && f.dur - f.t > (f.move.sure ?? 0.25) && f.body.baits?.(f.id)) {
        // It wants to come here. Let it make up its mind.
        const spot = f.body.stand?.(place);
        plan = null;
        if (spot && Math.hypot(spot.x - p.pos.x, spot.z - p.pos.z) > 0.7) go(Math.atan2(spot.x - p.pos.x, spot.z - p.pos.z));
        else v.x = v.y = 0;
        return;
      }
      if (!plain && f.stage === 'warn' && f.move.beat && f.move.daze) {
        // One that lies there for longer than usual when it is beaten back: worth standing in front of, and waiting for the moment.
        const c = f.body.core.pos,
          d = Math.hypot(c.x - p.pos.x, c.z - p.pos.z) - f.body.core.radius,
          to = Math.atan2(c.x - p.pos.x, c.z - p.pos.z),
          now = f.dur - f.t < f.move.beat * 0.7;
        plan = null;
        if (d < 2 || !now) {
          if (d > 0.9) go(to);
          else go(to, 0.12);
          if (now) tap(0.18);
          else v.down.delete('strike');
          return;
        }
      }
      if (Math.round(since * 60) % 3 === 0 || !plan) plan = answer();
      if (!plan) return attack();
      if (plan.run === null || plan.run === 'in') v.x = v.y = 0;
      else go(plan.run);
      if (plan.duck) v.down.add('crouch');
      // Under water, holding on to a jump past its top means wanting to go up.
      if (plan.leap !== undefined && !(p.deep && !p.grounded && p.vel.y < 0.5)) v.down.add('jump');
      if (plan.dash !== undefined) v.down.add('dash');
      return;
    }
    const time = f.stage === 'roam' ? f.now.rest - f.t + 0.45 : f.dur - f.t;
    if (p.hp <= Math.max(1, p.hpMax - 3) && p.hp < p.hpMax && p.thread >= 6 && p.grounded && ((p.mending ?? 0) > 0 || time > 1.2 || (f.stage === 'roam' && f.apart > 5))) {
      stop();
      v.down.add('mend');
      return;
    }
    v.down.delete('mend');
    // Out of breath: to where the bubbles come up.
    if (p.deep && (p.breath ?? 1) < (airing ? 0.97 : p.pos.y > f.floor + 3 && f.phase === 2 ? 0.1 : 0.4)) {
      const at = g.solids.zones.filter((z) => z.kind === 'air' && z.box.min.y < p.pos.y + 1.2 && z.box.max.y > p.pos.y + 0.6).map((z) => z.box.getCenter(new Vector3())).sort((a, b) => a.distanceTo(p.pos) - b.distanceTo(p.pos))[0];
      if (at) {
        airing = true;
        v.down.clear();
        if (Math.hypot(at.x - p.pos.x, at.z - p.pos.z) > 0.4) go(Math.atan2(at.x - p.pos.x, at.z - p.pos.z));
        else v.x = v.y = 0;
        return;
      }
    }
    airing = false;
    // Something to pin: look at it, hold, let go.
    const want = p.has('tacking') && f.stage !== 'down' ? f.body.pin?.() : null,
      // Not through the machine. And with none in the hand, the same button calls one back.
      mark = want && f.apart < 13 && round(want.pos, 1.3) === null ? want : null;
    if (mark && (aimed > 0 || p.pos.distanceTo(mark.pos) < 14)) {
      p.lock = mark;
      stop();
      if ((aimed += 1 / 60) < 0.25) v.down.add('aim');
      else aimed = -0.6;
      if (aimed > 0) return;
    } else if (aimed > 0) aimed = 0;
    if (aimed < 0) aimed = Math.min(0, aimed + 1 / 60);
    if (!plain && p.has('toll') && p.grounded && f.body.rings?.()) {
      stop();
      if (Math.floor(out.seconds * 60) % 20 === 0) v.down.add('toll');
      return;
    }
    v.down.delete('toll');
    const step = f.body.climb?.(place);
    if (step) {
      // Up to the foot of it, and up.
      v.down.clear();
      const far = Math.hypot(step.x - p.pos.x, step.z - p.pos.z);
      if (far > 0.25) go(Math.atan2(step.x - p.pos.x, step.z - p.pos.z));
      else v.x = v.y = 0;
      if (p.grounded && step.y > p.pos.y + 0.35 && far < 2.4) leapt = p.deep ? 1 : 0.5;
      if (leapt > 0 && !(p.deep && !p.grounded && p.vel.y < 0.4)) v.down.add('jump');
      leapt -= 1 / 60;
      return;
    }
    v.down.delete('aim');
    if (plain && f.open && f.t < 0.3) return stop();
    if (f.open || (!plain && (target()?.worth ?? 0) > 0.6)) return attack();
    // Between moves: stay near enough to come in.
    v.down.clear();
    const to = Math.atan2(f.at.x - p.pos.x, f.at.z - p.pos.z),
      spot = f.body.stand?.(place);
    if (spot && f.body.core.pos.y - f.floor > 2.4) {
      // Nothing in the way: it is up there.
      if (Math.hypot(spot.x - p.pos.x, spot.z - p.pos.z) > 0.7) go(Math.atan2(spot.x - p.pos.x, spot.z - p.pos.z));
      else v.x = v.y = 0;
      return;
    }
    if (spot) {
      const way = round(spot, 0.3);
      if (way !== null) return go(way);
    }
    if (f.apart > 5) go(to);
    else if (f.apart < 3) go(to + Math.PI);
    else v.x = v.y = 0;
  };
  stop();
  let there = false;
  const step = () => {
    out.seconds += f.on || f.stage === 'turns' ? 1 / 60 : 0;
    if (f.open) out.open += 1 / 60;
    if ((f.on || f.stage === 'turns') && !(f.on && gives())) out.shut += 1 / 60;
    if (f.on && f.moves !== counted) {
      counted = f.moves;
      const key = `${f.phase + 1}.${f.id}`;
      out.asked[key] = (out.asked[key] ?? 0) + 1;
    }
    if (f.stage !== was) {
      if (f.stage === 'down') out.downs++;
      was = f.stage;
    }
    if (f.on) out.phases[f.phase] = (out.phases[f.phase] ?? 0) + 1 / 60;
    if (f.on) seen = `${f.phase + 1}.${f.id}`;
    fell = p.pos.y < f.floor - 1 ? 0.8 : fell - 1 / 60;
    if (fell > 0) seen = 'a fall';
    if (p.hp < hp) {
      out.lost += hp - p.hp;
      out.by[seen] = (out.by[seen] ?? 0) + hp - p.hp;
    } else if (p.hp > hp) out.mended += p.hp - hp;
    hp = p.hp;
    if (f.stage === 'talks') {
      // Somebody is speaking: hear them out, and say the first thing there is to say.
      v.down.clear();
      v.x = v.y = 0;
      if (!film && ++heard % 50 === 0) {
        const seen = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].find((o) => !o.closest('[hidden]'));
        (seen('.ul-answer') ?? seen('.ul-talk-more'))?.click();
      }
    } else if (p.move === 'swim') {
      // Lead on, and down.
      v.down.clear();
      if (++sank % 24 < 3 && p.has('plumb')) v.down.add('crouch');
    } else if (f.stage === 'asleep' || f.stage === 'wakes') {
      v.down.clear();
      const mid = middle(f.ring, f.plan.id).at,
        one = f.stage === 'asleep' && f.body.sleeps?.() ? f.parts.map((q) => q.e).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0] : null;
      if (one) {
        // Let sleeping mothers lie. But this is what they are here for.
        go(Math.atan2(one.pos.x - p.pos.x, one.pos.z - p.pos.z));
        if (Math.hypot(one.pos.x - p.pos.x, one.pos.z - p.pos.z) < one.radius + 1.6) tap(0.4);
      } else if (Math.hypot(mid.x - p.pos.x, mid.z - p.pos.z) > 7) go(Math.atan2(mid.x - p.pos.x, mid.z - p.pos.z));
      else v.x = v.y = 0;
    } else if (style === 'careful' || plain) careful();
    else if (style === 'masher') {
      if (p.seizedBy) tap(0.12);
      else {
        const near = f.parts.filter((q) => q.e.hit).sort((a, b) => a.e.pos.distanceTo(p.pos) - b.e.pos.distanceTo(p.pos))[0]?.e;
        if (near) {
          go(Math.atan2(near.pos.x - p.pos.x, near.pos.z - p.pos.z));
          tap(0.12);
        }
      }
    } else {
      // Walks up to it, and then does nothing whatever.
      const mid = middle(f.ring, f.plan.id).at;
      if (!there && Math.hypot(mid.x - p.pos.x, mid.z - p.pos.z) > 5) go(Math.atan2(mid.x - p.pos.x, mid.z - p.pos.z));
      else {
        there = true;
        stop();
      }
    }
    each?.();
  };
  for (let n = 0; n < most * 2; n++) {
    if (film) {
      for (let i = 0; i < 30; i++) {
        g.run(1 / 60, step);
        await film();
      }
    } else g.run(0.5, step);
    if (n % 20 === 19) await new Promise((r) => setTimeout(r));
    // The curtain after a fall takes its time by the clock on the wall, and nobody can move before it is up. A player loses half a second by that, not the fight.
    for (let i = 0; i < 40 && fell > 0 && input.blocked; i++) await new Promise((r) => setTimeout(r, 20));
    died = f.stage === 'lost' || p.hp <= 0;
    if (f.stage === 'over' || died) break;
    if (out.seconds > most) break;
  }
  stop();
  // Dead: wait to be put back, as anybody would.
  if (p.hp <= 0) for (let n = 0; n < 60 && p.hp <= 0; n++) {
    g.run(0.25);
    await new Promise((r) => setTimeout(r, 35));
  }
  out.won = f.stage === 'over';
  if (f.stage === 'over') out.how = 'won';
  else if (died) out.how = `died to ${seen}`;
  out.seconds = +out.seconds.toFixed(1);
  out.open = +out.open.toFixed(1);
  out.shut = +out.shut.toFixed(1);
  out.phases = out.phases.map((n) => +n.toFixed(1));
  return out;
}
