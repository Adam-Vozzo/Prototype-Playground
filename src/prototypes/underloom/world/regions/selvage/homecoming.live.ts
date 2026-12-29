/**
 * What goes on where the street comes in from the oven and the station, after each of the four has let go (docs/underloom/backlog.md, 22). Everybody who
 * comes home comes past here. One thing to each of them, with somebody at it, and a sound of its own:
 *   the Provost   three Choristers on the woodpile, singing out loud
 *   the Reader    a card on an easel, and a Nib who reads it to two others
 *   the Dyer      a tub of colour, and a Nib who goes round it with the stick
 *   the Treadler  two Nibs on a plank, up and down in turns (once the water has gone)
 * What stands still is in changes.ts (`homecoming`).
 */
import * as T from 'three';
import type { Creature } from '../../../fauna/creature';
import type { V3 } from '../../../game/types';
import type { Coat } from '../../../areas/mason';
import type { Room } from '../../types';
import { EASEL, SEESAW, TUB, WOODPILE } from './changes';

const wood: Coat = { tex: 'plank', tint: 0xb98a5c, cell: 9 };

/** One of the town's own Nibs with something to do. Carried off, or frightened, it does that first, and then comes back to it. */
async function at(r: Room, name: string, spot: V3, doing: string, does: (c: Creature, dt: number) => void) {
  const c = (await r.spawn('nib', spot, { mood: 'tame', name, den: spot, home: new T.Box3(r.p(-12, -1, 20), r.p(16, 6, 38)) })) as Creature,
    work = { c, there: false, spot };
  (c as { resident?: boolean }).resident = true;
  c.behaviours.push({
    name: doing,
    want: () => 0.6,
    run(dt) {
      work.there = Math.hypot(c.pos.x - spot.x, c.pos.z - spot.z) < (work.there ? 0.6 : 0.3);
      if (!work.there) return void c.go(spot, c.nature.pace.walk, 0.2, 'walk');
      c.halt();
      does(c, dt);
    },
    leave: () => (work.there = false),
  });
  return work;
}

export async function homecoming(r: Room): Promise<((dt: number) => void)[]> {
  const steps: ((dt: number) => void)[] = [];
  if (r.flag('#provost')) steps.push(await choir(r));
  if (r.flag('#reader')) await reading(r);
  if (r.flag('#dyer')) steps.push(await stirring(r));
  if (r.flag('#treadler')) steps.push(await turns(r));
  return steps;
}

/** Lowest first, along the edge of its roof. They sing by themselves now that nobody hushes them (fauna/chorister.ts). */
async function choir(r: Room) {
  const [x, y, z] = WOODPILE,
    perches = [-0.62, 0, 0.62].map((a) => r.p(x + a, y, z)),
    home = new T.Box3(r.p(x - 3, -1, z - 1), r.p(x + 4, 5, z + 5));
  const birds: Creature[] = [];
  for (const p of perches) birds.push((await r.spawn('chorister', p, { mood: 'tame', perches, home, den: p, yaw: 0.5 })) as Creature);
  r.read('se-choir', [x, y + 0.2, z], { title: 'Three Choristers', sort: 'OUT LOUD', text: 'For years they were told to keep it in. The Provost has let go, so they have moved down here, where people come home, and they keep nothing in at all.' }, 0.9);
  // Somebody feeds them, so they have time to sing.
  return () => birds.forEach((c) => (c.needs.hunger = Math.min(c.needs.hunger, 0.3)));
}

/** Four or five words, a look at whoever is listening, and on. At the end of a card the other two have something to say about it. */
async function reading(r: Room) {
  const { game } = r,
    [x, z, yaw] = EASEL,
    off = (side: number, front: number): V3 => r.p(x + Math.cos(yaw) * side + Math.sin(yaw) * front, 0.06, z - Math.sin(yaw) * side + Math.cos(yaw) * front),
    card = off(0, 0).setY(r.p(0, 0.9, 0).y),
    ring = off(0.15, 1.25),
    says = [1, 1.12, 0.94, 1.2, 0.86, 1.06, 0.8];
  let t = 0,
    word = 0;
  const line = 5.2;
  await at(r, 'The Reader-Out', off(-1, 0.55), 'reading aloud', (c, dt) => {
    t += dt;
    const k = t % line,
      aloud = k < 3.4 && t % (line * 4) < line * 3;
    c.watch(aloud && k > 0.7 ? ring : card, 1);
    c.play(aloud ? 'call' : 'idle');
    if (!aloud) return void (word = 0);
    if (k > 0.5 + word * 0.4 && word < says.length) game.sound.play('nib-squeak', c.pos, { gain: 0.32, pitch: says[(word++ + Math.floor(t / line) * 3) % says.length] });
  });
  for (const [i, spot] of [off(-0.35, 1.7), off(0.5, 1.5)].entries()) {
    let said = false;
    await at(r, ['Ha’penny Next', 'Go On'][i], spot, 'being read to', (c) => {
      const over = t % (line * 4) > line * 3 + 0.4 + i * 0.5 && t % (line * 4) < line * 3 + 2.6;
      c.watch(card, 1);
      c.play(over ? 'call' : 'alert');
      if (over && !said) game.sound.play('nib-squeak', c.pos, { gain: 0.5, pitch: 1.3 + i * 0.2 });
      said = over;
    });
  }
  r.read('se-reading', [x, 0.95, z], { title: 'A Card, Stood Up', sort: 'READ ALOUD, DAILY', text: 'It came down from the cliff once the Reader had let go. It says that there will be soup. They have had it read to them nine times, and each time they are pleased.' }, 1);
}

/** Round and round, and the stick goes with it. */
async function stirring(r: Room) {
  const { game, m } = r,
    [x, z] = TUB,
    mid = r.p(x, 0, z),
    stick = m.place(m.part(() => m.bar([0, 0.42, 0.1], [0, 0.62, 1.12], 0.035, wood, 4)), x, 0, z).node,
    near = r.p(x, 0.06, z + 1.02);
  let a = 0,
    dips = 0;
  const nib = await at(r, 'Dip', near, 'stirring', () => {});
  r.read('se-tub', [x, 0.5, z], { title: 'Dye Tub', sort: 'ORANGE, SO FAR', text: 'Master Murrey has sent some colour up, now that he has let go. It was meant to be a green. Nobody has said so to the one with the stick.' }, 1);
  return (dt: number) => {
    const { c } = nib;
    if (!nib.there || c.dead || game.player.carrying === c) return;
    a += dt * 0.62;
    // It walks where the end of the stick is, which is what "there" means for this one.
    c.pos.set(mid.x + Math.sin(a) * 1.02, near.y, mid.z + Math.cos(a) * 1.02);
    c.vel.set(0, 0, 0);
    c.yaw = a + Math.PI / 2;
    nib.spot.copy(c.pos);
    stick.rotation.y = a;
    if (a > dips * 2.1) {
      dips++;
      game.sound.play('splash', mid, { gain: 0.14, pitch: 1.7 });
    }
  };
}

/** Left, and then right. */
async function turns(r: Room) {
  const { game, m } = r,
    [x, z] = SEESAW,
    long = 0.82,
    high = 0.3,
    tilt = 0.32,
    plank = m.place(m.part(() => m.box(0, -0.02, 0, 0.3, 0.06, long * 2 + 0.24, wood)), x, high, z).node,
    ends = [-1, 1],
    riders = [] as Awaited<ReturnType<typeof at>>[];
  for (const s of ends) riders.push(await at(r, s < 0 ? 'Left' : 'Right', r.p(x, 0.06, z + s * long), 'taking turns', (c) => c.play(up === s && age < 0.7 ? 'call' : 'alert')));
  let up = 1,
    age = 0,
    k = -1;
  r.read('se-seesaw', [x, 0.4, z], { title: 'Two Pedals', sort: 'IN TURNS', text: 'A plank over a log. The left goes down and the right comes up, and then the other way about. They have named it after the Treadler, who has let go of hers.' }, 1);
  return (dt: number) => {
    const both = riders.every((q) => q.there && !q.c.dead && game.player.carrying !== q.c);
    if (both) age += dt;
    // Down with a bump, a moment to enjoy it, and off again.
    if (age > 1.5) {
      up = -up;
      age = 0;
      game.sound.play('step-cloth', plank.position, { gain: 0.6, pitch: 1.3 });
    }
    const was = k;
    k += Math.max(-dt * 4.2, Math.min(dt * 4.2, up - k));
    if (Math.abs(k) === 1 && k !== was) game.sound.play('step-wood', plank.position, { gain: 0.9, pitch: up > 0 ? 0.72 : 0.6 });
    plank.rotation.x = -k * tilt;
    if (!both) return;
    riders.forEach(({ c }, i) => {
      const s = ends[i],
        // Whoever has just come up leaves the plank for a moment.
        hop = up === s ? Math.max(0, Math.sin((age - 0.4) * 7)) * 0.16 * Number(age > 0.4 && age < 0.85) : 0;
      c.pos.set(plank.position.x, plank.position.y + 0.04 + Math.sin(s * k * tilt) * long + hop, plank.position.z + s * long * Math.cos(tilt * k));
      c.vel.set(0, 0, 0);
      c.yaw = s > 0 ? Math.PI : 0;
    });
  };
}
