/** The living half of Mothwood. What stands is in shapes.ts; what moves by itself is in things.ts. */
import { Vector3 } from 'three';
import { boss, bosses, type BossId } from '../../../bosses';
import { bed as sow, mushroom } from '../../../fauna/crop';
import { made } from '../../../fauna/fauna';
import type { Creature } from '../../../fauna/creature';
import { post, stall, ware, type Swap } from '../../../fauna/trade';
import type { Entity, Species, V3 } from '../../../game/types';
import { person, scene } from '../../../story';
import { SUN } from '../../../look/sun';
import { mists } from '../../../look/air';
import { seal } from '../../../sim/goods/seals';
import { china } from '../../../sim/goods/china';
import type { Lives, Room } from '../../types';
import { SERVICE, things } from './larder';
import { MOON } from './moon';
import { glass } from './glass';
import { gossamer } from './stocking';
import { beam, breath, climber, cup, drips, diver, leader, local, petals, rested, rising, sleeper, snuffer, swarm } from './things';
import { shuttleStop } from '../selvage/stop';

/** The planned things that need nothing but to stand where the shape left a mark of the same name. */
const lay = (r: Room) => {
  for (const it of r.plan.items ?? []) if (r.has(it.id)) r.item(it.id, r.mark(it.id).at);
};
const bed = (r: Room) => {
  const b = r.mark('bed');
  r.bed(b.at, { yaw: b.yaw });
};
const spots = (r: Room, name: string): V3[] => (r.has(name) ? r.marks(name).map((q) => q.at) : []);
/** Daylight through the holes: it comes the way the sun does, from the south-west and down, and stands where the shape said. */
const shafts = (r: Room) => {
  for (const [n, at] of spots(r, 'shine').entries()) {
    const long = Math.min(34, r.box.max.y - at.y - 1),
      from = at.clone().add(new Vector3(-0.32, 1, 0.34).multiplyScalar(long));
    from.x = Math.max(r.box.min.x + 1, from.x);
    from.z = Math.min(r.box.max.z - 1, from.z);
    beam(r, from, at.clone().sub(from), from.distanceTo(at) * 1.02, 1.6 + (n % 3) * 0.9, 0xcfe2f6, 0.2 + (n % 2) * 0.07);
  }
  // Where the shape has cut a real hole for it: straight back from the pool to the south side or the roof, the way the sun does stand.
  const sun = new Vector3(...SUN).normalize();
  for (const [n, at] of spots(r, 'ray').entries()) {
    const long = Math.min((r.box.max.z - 0.9 - at.z) / sun.z, (r.box.max.y - 1.5 - at.y) / sun.y, (at.x - r.box.min.x - 0.7) / -sun.x);
    beam(r, at.clone().addScaledVector(sun, long), sun.clone().negate(), long, 1.5 + (n % 2) * 0.5, r.flag('#tinea') ? 0xffdc9c : 0xffeed2, r.flag('#tinea') ? 0.6 : 0.34);
  }
  for (const at of spots(r, 'fall')) beam(r, at.clone().setY(r.box.max.y - 1.8), new Vector3(0, -1, 0), r.box.max.y - 1.8 - at.y, 1.5, 0xdfe2f6, 0.24);
};
/** Whatever the plan has living here, by the marks it left: dens, cases for grubs, somewhere up in the light for moths. */
const life = (r: Room, more: Parameters<Room['life']>[0] = {}) => {
  const den = spots(r, 'den'),
    cases = spots(r, 'case'),
    moth = spots(r, 'moth'),
    dens: Partial<Record<Species, V3[]>> = {};
  if (den.length) for (const s of ['linkman', 'nib', 'tangle', 'tatter'] as const) dens[s] = den;
  if (cases.length) dens.grub = cases;
  if (moth.length) dens.moth = moth;
  const glim = spots(r, 'glim');
  if (glim.length) dens.glim = glim;
  const crumbs = [...spots(r, 'crumb'), ...spots(r, 'lure')];
  shafts(r);
  return r.life({ dens, haunts: crumbs.length ? crumbs : den, lint: spots(r, 'crumb'), ...(moth.length ? { perches: moth } : {}), ...more });
};
/** Tatters with something to do, each by its own mark. Made by hand, not by `life`, so that the right one is behind the right table. */
async function tatters(r: Room, mark: string, names: string[]): Promise<Creature[]> {
  if (!made('tatter')) return [];
  const all: Creature[] = [];
  for (const [i, q] of r.marks(mark).entries()) {
    all.push((await r.spawn('tatter', q.at, { den: q.at, name: names[i % names.length] })) as Creature);
    await r.breath();
  }
  return all;
}

/** Nobody leaves over the top. It lets light through, being there only for whoever climbs, so it isn't in the shape. */
const lid = (r: Room) => {
  const [w, h, d] = r.plan.size!,
    over = r.m.part(() => {
      r.m.clip(0, h - 0.3, 0, w, 0.3, d, 'glass');
      // Above the highest door on each side the sheets may stop short; the air there doesn't let go of you either.
      for (const [x, z, a, b, face] of [[0, -d / 2 + 0.15, w, 0.3, 'n'], [0, d / 2 - 0.15, w, 0.3, 's'], [-w / 2 + 0.15, 0, 0.3, d, 'w'], [w / 2 - 0.15, 0, 0.3, d, 'e']] as const) {
        const from = Math.max(4, ...Object.values(r.doors).map((q) => (q.face === face ? q.at[1] + q.high + 0.5 : 0)));
        if (from < h - 1) r.m.clip(x, from, z, a, h - from, b, 'glass');
      }
    }, true);
  r.m.place(over, 0, 0, 0);
};

const rooms: Lives = {
  async hem(r) {
    r.read('mo-hem', r.p(-10, 10, -7), { title: 'Number 210', sort: 'THE NORTH-WEST POST', text: 'The sheet was pinned to it so that it wouldn’t slip. It has slipped. The numbers go on down.' }, 1.6);
    sow(r.game, spots(r, 'crop'), r.rand);
    if (!r.flag('#tinea')) leader(r, r.marks('lead').map((q) => q.at));
    await life(r);
  },
  async firstfold(r) {
    lay(r);
    // One glance on the way up from the sprung button. Leave the view
    // alone if the player turns, and on every bounce after the first.
    const { player, input, rigging } = r.game, eye = r.p(-13.2, 12.1, -0.2);
    let looking = false, left = 0.86;
    r.every(dt => {
      if (left <= 0) return;
      if (!looking && player.pos.distanceTo(eye) < 1.65) looking = true;
      if (!looking) return;
      if (input.look.x || input.look.y || player.pos.distanceTo(eye) > 6) return void (left = 0);
      const angle = -2.11 - rigging.yaw, ease = 1 - Math.exp(-dt * 5);
      rigging.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * ease;
      rigging.pitch += (0.88 - rigging.pitch) * ease;
      left -= dt;
    });
    r.read('mo-wicks', eye, { title: 'The Two Low Lights', text: 'Two of the lights below have stalks. Nobody has had to go down the ladder to fill them since the rain.' }, 2.6);
    if (r.flag('#tinea')) {
      // Down where one walks, and round the lamp in the napkin.
      swarm(r, 46, 2, 8.5, { at: r.p(-18, 0, 1), w: 13, d: 11, big: 0.7 });
      swarm(r, 9, 2.7, 5, { at: r.p(-7.44, 0, -12.55), w: 1.7, d: 1.7, big: 0.55 });
    }
    // The gathered cloth hides different letters on the way down. One page for the whole inscription.
    for (const x of [-13, -5, 6, 14])
      r.read('mo-mark', r.p(x, 22.5, 14), { title: 'Laundry Mark', sort: 'CROSS-STITCH, FORTY METRES', text: 'BEST 12: the good tablecloth, the one for twelve. Not to be used. The whole wood is in the folds of it, and so are you.' }, 5);
    await life(r);
  },
  async lantern(r) {
    bed(r);
    lay(r);
    await life(r, { haunts: [r.mark('bell').at.clone().setY(r.mark('bell').at.y + 5)] });
  },
  async garden(r) {
    lay(r);
    r.read('mo-beds', r.p(-7.2, 1, -8.4), { title: 'Mushroom Beds', sort: 'KEPT IN ROWS', text: 'Nobody here owns a clock, a word or a fence. Walk between them.' }, 1.4);
    for (const at of spots(r, 'ring')) r.prop('ring', at);
    // The crop. What is picked comes up again, and they count.
    const rows = r.marks('row').flatMap((q) => [-1.1, 0, 1.1].map((x) => q.at.clone().setX(q.at.x + x)));
    sow(r.game, rows, r.rand);
    await life(r, { dens: { tatter: spots(r, 'row'), grub: spots(r, 'case') }, haunts: rows });
  },
  async market(r) {
    // Three swaps along a chain that starts with a mushroom. The third is worth it.
    const g = r.game,
      [a, b, c] = await tatters(r, 'trader', ['Thumb', 'Selvedge Jack', 'The Weigher']),
      at = (i: number) => r.marks('trader')[i];
    if (a && b && c) {
      const swap = (gives: Swap['gives'], wants: Swap['wants'], more: Partial<Swap> = {}): Swap => ({ gives, wants, times: 9, ...more });
      stall(a, at(0).at, at(0).yaw, [swap(ware('oil', 'a jar of lamp oil'), ware('mushroom', 'a mushroom'))]);
      stall(b, at(1).at, at(1).yaw, [swap(ware('spark', 'a bulb with a spark in it'), ware('oil', 'a jar of lamp oil'))]);
      if (!g.save.taken['mo-pin-market']) {
        let shown: Entity | null = null;
        // It stands on the table for everybody to see, stuck in a bun of wool, and says what it costs.
        const pin = r.mark('pin-shown'),
          [x, y, z] = local(r, pin),
          ware3 = r.m.part(() => {
            r.m.lathe(0, 0, 0, [[0, 0.3], [0.14, 0.34], [0.28, 0.2], [0.32, 0.04]], 9, { tex: 'wool', tint: 0xc4605a, solid: false, cell: 99 });
            r.m.bar([0, 0.2, 0], [0.16, 1.5, 0.05], 0.035, { tex: 'iron', tint: 0xdfe4ee, solid: false, cell: 99, glow: 0.2 }, 6);
            r.m.lathe(0.16, 1.44, 0.05, [[0, 0.03], [0.07, 0.13], [0.15, 0.15], [0.24, 0.1], [0.28, 0.01]], 9, { tex: 'plain', tint: 0xf6ecdc, solid: false, cell: 99, glow: 0.35 });
          });
        r.m.place(ware3, x, y, z);
        r.read('mo-price', pin.at.clone().setY(pin.at.y + 0.8), { title: 'A Long Pin', sort: 'FOR SWAPS ONLY', text: 'Trade a lit bulb for the pin. Selvedge Jack has one, and would like lamp oil. Thumb has oil, and is fond of mushrooms. There is one by the big button.' }, 1.4);
        stall(c, at(2).at, at(2).yaw, [
          {
            wants: ware('spark', 'a bulb with a spark in it'),
            gives: ware('bobbin', 'a long pin', 1, { make: (_g, p) => (shown = r.prop('bobbin', p.clone())) }),
            done() {
              const p = shown?.pos.clone() ?? r.mark('mo-pin-market').at;
              if (shown) shown.gone = true;
              ware3.node.visible = false;
              r.item('mo-pin-market', p);
            },
          },
        ]);
      }
    }
    // One lies about by the door, for whoever has come without.
    mushroom(g, r.mark('goer').at.clone(), {});
    await r.breath();
    const two = await person(r, 'threes', r.mark('stall'));
    scene(r, 'farthing.home', { on: 'enter', who: two });
    await life(r, { dens: { tatter: spots(r, 'goer') }, haunts: spots(r, 'goer') });
  },
  async casemakers(r) {
    bed(r);
    lay(r);
    // It is learning in front of you. When the real ones are made, `habit` has one that does it better.
    if (r.has('grub')) climber(r, r.mark('grub'), 5);
    r.read('mo-grub', r.mark('grub').at.clone().setY(r.mark('grub').at.y + 1.5), { title: 'A Grub, Practising', sort: 'CASE-MAKER', tone: 'alive', text: 'Reach, hook a stitch in the cloth, wedge, slip. Reach. It isn’t strong. It just doesn’t come down as far as it went up.' }, 1);
    await life(r);
  },
  async silkshaft(r) {
    rising(r, 2, 70, r.mark('light').at, gossamer(r));
    // What day there is comes down the middle of it.
    beam(r, r.p(0.6, 87, -0.6), new Vector3(0.02, -1, 0.03), 74, 5.2, 0xdce8ff, 0.3);
    await life(r, { counts: { moth: 3 } });
  },
  async hall(r) {
    lay(r);
    petals(r);
    const top = r.mark('table').at;
    r.read('mo-guests', r.p(-1.5, 2.6, -14), { title: 'The Guests', sort: 'WOVEN, THEN EATEN', text: 'Everybody is here, in their best. The grubs liked the people and left the room. You may go through.' }, 2.6);
    r.read('mo-table', top.clone().setY(top.y + 1.2), { title: 'Top Table', sort: 'LAID FOR FOUR', text: 'Four places, and two chairs drawn up at one of them.' }, 1.8);
    r.read('mo-chair', r.p(5.4, 0.9, -26), { title: 'A Chair by the Door', sort: 'BLACK OAK', text: 'It faces the way you came in. The seat is worn, and the others aren’t.' }, 1);
    // The Larder's front door, seen from inside.
    const lid = local(r, r.mark('plate').at);
    china(r, { id: 'plate', form: 'lid', face: SERVICE, at: lid, wide: 3.7, high: 3.25, title: 'Somebody’s Best Plate', text: 'Laid over the hole so that nobody should fall down it. It is cracked right across, and a lamp shows through from underneath, so there is a down to fall. The mends are older than the crack.' });
    await life(r);
  },
  async gully(r) {
    lay(r);
    // Unpick a single bulb on the way back to Farthing. It is an ordinary
    // piece of stock, like the ones Jack gives for oil.
    if (!r.get('lining')) r.add(seal(r.game, 'thread', r.p(-10.54, 14, -11.96), {
      wide: 1.8, high: 1.36, solid: false,
      open() {
        r.set('lining', 1);
        r.prop('spark', [-10.54, 14.46, -11.4]);
      },
    }));
    // It is still alight when one stands by it, so that from the bottom one sees the two of them: its own, cold, and the warm one over the lip.
    if (!r.flag('#tinea')) leader(r, r.marks('lead').map((q) => q.at), 3);
    else {
      // She is awake, and nobody has to be led anywhere. It has lain down with those who came.
      const rest = r.mark('rest').at;
      rested(r, rest);
      swarm(r, 9, 0.2, 2.6, { at: rest, w: 1.9, d: 1.9, big: 0.6 });
      r.read('mo-rest', rest, { title: 'A Light, Put Down', sort: 'NOBODY IS HOLDING IT', text: 'It isn’t going anywhere. If one comes close it gets up, and bows, and lies down again.' }, 1.8);
    }
    // The air that comes up on both sides of the standing cloth. By it one gets over, with something to hold it in.
    const feet = r.marks('breath').map((q) => q.at);
    breath(r, feet, 13.4, r.marks('end').map((q, i) => ({ at: q.at, tint: i % 3 === 1 ? 0xf4e8d0 : 0xff3c88, long: 2.3 + ((i * 7) % 5) * 0.42 })));
    for (const [i, x] of [1.2, 1.6].entries()) {
      const from = r.p(x, 25.6, -23 - i);
      beam(r, from, feet[i].clone().sub(from), from.distanceTo(feet[i]), 1.7, 0xdcf4dc, i ? 0.26 : 0.4);
    }
    const bones = r.marks('den')[0].at;
    r.read('mo-bones', bones.clone().setY(bones.y + 0.4), { title: 'Bones', sort: 'SMALL, SEVERAL', text: 'They were shown the way. All of them had very good manners, by the look of it: they are lying in a queue.' }, 1.8);
    await life(r);
  },
  async moonroom(r) {
    shuttleStop(r, [-7.48, 0, -3.06], [-9.37, 0, -4.73], 1.18, [-9.64, 1.24, -1.32, -2.08]);
    bed(r);
    lay(r);
    // The day comes in by it. Nobody goes out: it is a long way down, and there is nothing to land on.
    r.m.clip(17.55, 0, MOON.z, 0.4, 27, 2 * MOON.r + 2);
    const q = r.mark('moonbeam').at;
    // In by the hole, from the lamp on the heddle, and across the room to where it lies.
    const from = r.p(17, MOON.y, MOON.z);
    beam(r, from, q.clone().sub(from), from.distanceTo(q) * 1.3, 10.5, 0xdcecff, 0.4);
    await life(r);
  },
  larder: things,
  async farthing(r) {
    const g = r.game,
      at = r.mark('cup'),
      out = r.flag('#farthing'),
      who = out ? null : await person(r, 'farthing', r.mark('farthing')),
      freed = who && !out ? scene(r, 'farthing.out', { who }) : null,
      guards = out ? [] : await tatters(r, 'guard', ['The Guard', 'The Other Guard']);
    const c = cup(r, at, {
      w: 6,
      open: out,
      // Before the visit to town the trap is still empty.
      empty: () => !who?.entity,
      free() {
        for (const t of guards) post(t, null);
        g.sound.play('jar-break', at.at, { gain: 0.35, pitch: 0.6 });
        if (who?.entity && freed) void freed.play().then((ok) => ok || r.done('#farthing'));
        else if (who?.entity) r.done('#farthing');
      },
    });
    for (const t of guards) post(t, { at: at.at, radius: 3.6 });
    // Or pay. It will look the other way, and help you lift.
    if (guards[1])
      stall(guards[1], r.marks('guard')[1].at, r.marks('guard')[1].yaw, [
        {
          wants: ware('mushroom', 'a mushroom'),
          gives: ware('bobbin', 'five minutes of not looking'),
          done() {
            for (const t of guards) post(t, null);
            c.help();
          },
        },
      ]);
    mushroom(g, r.p(-7.4, 0.1, 3.4), {});
    // What was in there with them, once they are out.
    let laid = false;
    r.every(() => {
      if (laid || !r.flag('#farthing')) return;
      laid = true;
      r.item('mo-pocket-cup', r.mark('mo-pocket-cup').at);
    });
  },
  async tinea(r) {
    const g = r.game,
      at = r.mark('tinea');
    // What day there is, comes straight down on her.
    beam(r, at.at.clone().setY(r.box.max.y - 2.4), new Vector3(0, -1, 0), r.box.max.y - 2.4 - at.at.y, 4.6, 0xeee0ff, 0.3);
    let laid = false;
    const after = () => {
      if (laid) return;
      laid = true;
      lay(r);
    };
    if ((bosses as string[]).includes('tinea')) {
      // On the first visit the boss offers both prizes together. On
      // returning it puts back only the patch, so put back the Puffball too.
      if (r.flag('#tinea')) r.item('mo-notion-spore', r.mark('mo-notion-spore').at);
      const before = new Set(mists);
      const fight = await boss(r, 'tinea' as BossId, { item: 'mo-patch-tinea' });
      // Her own dust, not the neighbouring rooms'. The near wing fans
      // it away from the player. It hangs against the lining behind her.
      const dust = mists.find((m) => !before.has(m) && m.box.containsPoint(at.at));
      if (fight && dust) {
        const bounds = dust.box.clone();
        r.every(() => {
          const eye = g.camera.position, centre = fight.at;
          dust.box.copy(bounds);
          if (g.world?.here?.id !== r.id) return;
          const d = Math.max(0.5, Math.hypot(eye.x - centre.x, eye.z - centre.z));
          for (const axis of ['x', 'z'] as const) {
            const toward = (eye[axis] - centre[axis]) / d;
            const edge = toward < 0 ? dust.box.min : dust.box.max;
            const part = Math.min(1, Math.max(0, (Math.abs(toward) - 0.18) * 2));
            const lee = centre[axis] - toward * (fight.stage === 'spent' || fight.stage === 'down' ? 2.4 : 0.5);
            edge[axis] += (lee - edge[axis]) * part;
          }
        });
      }
      return void (await life(r));
    }
    if (r.flag('#tinea')) return after();
    // Until her fight is made there is the other way to end it, which is the better one: put out every light and sit with her.
    const her = sleeper(r, at),
      lamps = r.marks('lamp').map((q) => snuffer(r, q, true, () => undefined)),
      wakes = scene(r, 'tinea.wakes', { who: { entity: her, settle: async () => her } });
    let still = 0;
    r.every((dt) => {
      if (r.flag('#tinea')) return after();
      const dark = lamps.every((l) => !l.lit),
        near = Math.hypot(g.player.pos.x - r.mark('sit').at.x, g.player.pos.z - r.mark('sit').at.z) < 4;
      still = dark && near && g.player.vel.length() < 0.3 ? still + dt : 0;
      if (still > 6) {
        still = -99;
        void wakes.play().then((ok) => ok || r.done('#tinea'));
      }
    });
    await life(r);
  },
  async rootdrop(r) {
    r.read('mo-drip', r.p(-9.9, 33, 3), { title: 'The Ravelled Root', sort: 'WARP ENDS, LOOSE', text: 'It has been drinking since the wet came up. The drops go the wrong way, and don’t seem to mind.' }, 1.6);
    // Down there, over the way out.
    diver(r, r.marks('dive').map((q) => q.at));
    drips(r, 46, r.flag('#treadler') ? 10.1 : 21.1, 70, [[-6, 2], [5, -5], [9, 6], [-3, 10], [2, -2]]);
    await life(r);
  },
  hole(r) {
    lay(r);
    r.read('mo-sewn', r.mark('sewn').at.clone().setY(r.mark('sewn').at.y + 1.6), { title: 'A Door, Sewn Shut', sort: 'MADDER THREAD, DOUBLED', text: 'Open the door with Unpick or get past Tinea. Small, even stitches, and a great many of them. The grubs have eaten up to the red all the way round, and stopped.' }, 1.6);
  },
};
/** Rooms with somebody's own lamp in them, or too small: the wings stay outside. */
const warm = new Set(['lantern', 'market', 'larder', 'farthing']);
const lives: Lives = Object.fromEntries(
  Object.entries(rooms).map(([id, live]) => [
    id,
    (r: Room) => {
      lid(r);
      glass(r);
      const [w, h, d] = r.plan.size!;
      if (r.flag('#tinea') && !warm.has(id)) swarm(r, Math.min(70, Math.round((w * d) / 34)), 4, h - 4);
      return live(r);
    },
  ]),
);
export default lives;
