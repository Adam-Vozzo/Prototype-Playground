import type { Point } from './game';

export const moteLimit = 400;
export function threshold(level: number) {
  if (level === 20) return 795;
  if (level === 40) return 2913;
  if (level < 20) return 10 * level - 5;
  if (level < 40) return 13 * level - 7;
  return 16 * level - 8;
}
type Mote = Point & {
  value: number;
  born: number;
  phase: number;
  flight: number;
  from: Point;
  previous: Point;
};
export class Experience {
  level = 1;
  xp = 0;
  motes: Mote[] = [];
  pulse = 0;
  private remaining = 0;
  private chosen = 0;
  // One random kill per quartet. Prevent both streaks and long early droughts.
  drops() {
    if (!this.remaining) {
      this.remaining = 4;
      this.chosen = Math.floor(Math.random() * 4);
    }
    return --this.remaining === this.chosen;
  }
  get cost() {
    return threshold(this.level);
  }
  drop(p: Point, value: number, time: number) {
    // Gather groups of five nearby equal motes at the newest drop.
    // Never take a mote away from the player once it starts flying.
    for (; value <= 25; value *= 5) {
      const group: Mote[] = [];
      for (const mote of this.motes) {
        if (!mote.flight && mote.value === value && (mote.x - p.x) ** 2 + (mote.y - p.y) ** 2 < 145 ** 2)
          group.push(mote);
        if (group.length === 4) break;
      }
      if (group.length < 4) break;
      this.motes = this.motes.filter((g) => !group.includes(g));
    }
    if (this.motes.length >= moteLimit) {
      let closest: Mote | undefined,
        best = Infinity;
      for (const mote of this.motes) {
        const d = (mote.x - p.x) ** 2 + (mote.y - p.y) ** 2;
        if (!mote.flight && d < best) {
          closest = mote;
          best = d;
        }
      }
      (closest ?? this.motes[0]).value += value;
      return;
    }
    const { x, y } = p;
    this.motes.push({
      x,
      y,
      value,
      born: time,
      phase: Math.random() * Math.PI * 2,
      flight: 0,
      from: { x, y },
      previous: { x, y },
    });
  }
  update(p: Point, dt: number, time: number, multiplier = 1) {
    this.pulse = Math.max(0, this.pulse - dt);
    let count = 0,
      amount = 0;
    for (const mote of this.motes) {
      if (mote.flight || (time - mote.born > 0.16 && (mote.x - p.x) ** 2 + (mote.y - p.y) ** 2 < 112 ** 2)) {
        const u = (mote.flight = Math.min(1, mote.flight + dt / 0.34));
        if (u >= 1) {
          amount += mote.value;
          continue;
        }
        mote.previous.x = mote.x;
        mote.previous.y = mote.y;
        const dx = p.x - mote.from.x,
          dy = p.y - mote.from.y;
        const bend = Math.sin(u * Math.PI) * (Math.sin(mote.phase) > 0.0 ? 0.24 : -0.24);
        const pull = u * u * (1.9 - 0.9 * u) - 0.13 * Math.sin(u * Math.PI);
        mote.x = mote.from.x + dx * pull - dy * bend;
        mote.y = mote.from.y + dy * pull + dx * bend;
      }
      this.motes[count++] = mote;
    }
    this.motes.length = count;
    if (amount) {
      this.xp += amount * multiplier * (this.level === 20 || this.level === 40 ? 2 : 1);
      this.pulse = 0.22;
    }
    return amount;
  }
  levelUp() {
    if (this.xp < this.cost) return false;
    this.xp -= this.cost;
    this.level++;
    return true;
  }
}
