/**
 * What tools/underloom/drive.js can't think of in the Treadles: a lake that is a lift, wheels, a bell to ride down in, and which way is up under a lid.
 */
import { rings } from './thrums.js';

/** Stand at the n-th of the marks a shape left as wheels (given here by hand) and turn it. */
const wheel = (at, what) => async (d) => {
  if (!(await d.find([d.w.here.p(...at)], what))) return false;
  return d.use('lever');
};
/** Up between the two piers by the gallery's gap, hand to hand, and off the west one over the top of the east one: it is the lower, and the walk goes on from it. */
async function piers(d) {
  const { p } = d,
    own = () => p.pos.clone().sub(d.w.here.p(0, 0, 0));
  let to = 9.8,
    rise = 0;
  for (let n = 0; n < 900 && !(p.grounded && own().y > 22.7); n++) {
    const at = own(),
      held = p.move === 'cling' || p.move === 'ledge';
    if (held) to = at.x < 8.6 ? (at.y > 23 ? 12 : 9.8) : 7.4;
    d.lean(d.w.here.p(to, 0, -10.1), 1, false);
    // The first one off the ground is held for as long as it carries.
    if (p.grounded && at.y < 20 && n % 8 < 1) rise = 18;
    d.press('jump', held ? n % 8 < 4 : rise-- > 0);
    if (held) rise = 0;
    await d.frame();
  }
  d.still();
  return own().y > 22.7 || d.fail('not up between the piers');
}
/** Through the gap in the landing's rail, down the tall house's roof to the piece of walk that held, and in at the lit window. */
const overRoof = async (d) =>
  (await d.find([d.w.here.p(24.4, 28, 1)], 'the gap in the rail')) &&
  (await d.to(24, 25.5, -4.4, 'jump')) &&
  (await d.to(20.3, 26.7, -9.8)) &&
  (await d.to(15, 23.2, -10.2, 'jump')) &&
  d.to(22.2, 21.3, -7.8, 'dash');
const WHEELS = [[-3, 26, 10.4], [11, 19.5, 5.6], [5.4, 13, -11], [-11, 6.5, -2.6], [-10.4, 0, -1.2]],
  STOPS = [25, 18.5, 12, 5.5, 0];
const surface = (d) => {
  const z = d.g.solids.zone('water', d.w.here.p(0, 0.2, 0));
  return z ? z.box.max.y - d.w.here.p(0, 0, 0).y : 0;
};
/** The lead back on, and down to whatever is underneath. */
export const heavy = async (d) => {
  if (d.p.grounded) return true;
  if (!d.p.deep) await d.tap('crouch');
  return d.until(() => d.p.grounded, 12, 'something to stand on');
};
/** Afloat, as deep as the water lets one, to over (x, z) of the room. */
export const adrift = (x, z) => async (d) => {
  if (d.p.deep) await d.tap('crouch');
  for (let i = 0; i < 260; i++) {
    const to = d.w.here.p(x, d.at.y, z).setY(d.p.pos.y);
    if (Math.hypot(to.x - d.p.pos.x, to.z - d.p.pos.z) < 0.7) return d.still(), true;
    d.lean(to, 1);
    await d.wait(0.1);
  }
  d.still();
  return d.fail(`could not float to ${x}, ${z}`);
};
const offGate = async (d) => {
  if (!(await heavy(d))) return false;
  return d.at.y < 11 || d.to(-5.4, 2.7, -7, 'drop');
};
const stands = (n) => (d) => d.until(() => Math.abs(surface(d) - STOPS[n]) < 0.3, 14, `the water to stand at ${STOPS[n]}`);
/** From the top landing to the floor, a landing at a time, on the lake. */
const edges = [[-6, 7.6], [7.6, 5.6], [5.4, -7.6], [-7.6, -2.6]];
const ashore = (i) => async (d) => {
  const [x, z] = edges[i];
  const edge = d.w.here.p(x, 0, z);
  if (!(await d.until(() => d.lean(edge) < 0.35 && d.p.move === 'swim' && Math.abs(d.at.y - STOPS[i] + 0.66) < 0.1, 12, 'the lip of the landing'))) return false;
  d.lean(d.w.here.p(...(i ? WHEELS[i] : [-6, 26, 10])));
  d.press('jump');
  await d.wait(0.25);
  return d.to(...(i ? WHEELS[i] : [-6, 26, 10]));
};
const down = [
  // The gallery passes close enough to the bottom shutters to drain the lake.
  // If empty, the first turn fetches the water all the way back to this wheel.
  (d) => surface(d) < STOPS[0] - 0.3 ? d.go([wheel(WHEELS[0], 'wheel 1'), stands(0)]) : true,
  wheel(WHEELS[0], 'wheel 1'),
  // The chart still shows the old water level. Swim to the new ledge and pull up.
  ...[1, 2, 3].flatMap((i) => [stands(i), ashore(i), (d) => d.use('lever')]),
  stands(4),
];
/** Put down here by a script with the lake still in, one floats, and rides it down. */
const dry = (d) => d.until(() => surface(d) < 0.3 && d.p.grounded, 20, 'dry ground');
/** Let it in, and go up with it. */
const up = [dry, wheel(WHEELS[4], 'the wheel at the bottom'), [-5, 24.4, 4, 'swim'], stands(0), ashore(0), [-10.7, 26, 12]];

export default {
  'treadles.drygallery': {
    // Between the two piers, and along the piece of walk that held to the window. With a line, by the eyes. With neither, from the landing over the rail.
    '>tr-1': [
      // Put down here by a script from the hole overhead, one stands on the boards beside it. What people do is come through it.
      async (d) => {
        if (d.at.y < 38) return true;
        d.p.place(d.w.here.p(6, 37.4, 4), 0);
        if (!(await d.until(() => d.p.move === 'swim', 8, 'the water'))) return false;
        await d.wait(1.5);
        return d.to(-0.4, 16.4, 7.6, 'swim');
      },
      async (d) => {
        const inside = d.at.x > 21.2 && d.at.y < 24 && d.at.z < -4.4 && d.at.y > 15.8;
        if (inside) return true;
        const climbs = d.p.has('ladder');
        if (!climbs && !d.p.has('catch')) return overRoof(d);
        if (!(await d.find([d.w.here.p(9, 15.7, -8.2)], 'the end of the walk'))) return false;
        if (!climbs) return rings([[14, 24.6, -6.4], [17.6, 23.2, -7.5]], [22.4, 21.2, -7.5])(d);
        return (await piers(d)) && (await d.to(15.4, 23.2, -10)) && d.to(22.2, 21.3, -7.8, 'dash');
      },
      'tr-1',
    ],
  },
  'treadles.windlass': {
    'tr-1>tr-2': [...down, (d) => d.walk('tr-2', 'walk')],
    'tr-1>tr-3': [...down, (d) => d.walk('tr-3', 'walk')],
    // Put down here by a script with the lake still in, one floats, and rides it down. From the Lamp Room or the bell it is dry at once.
    'tr-2>tr-3': [dry, 'tr-3'],
    'tr-3>tr-2': [dry, 'tr-2'],
    'tr-2>tr-1': [...up, 'tr-1'],
    'tr-3>tr-1': [...up, 'tr-1'],
  },
  'treadles.crankhall': {
    // It goes round on the wheel, once a minute, and passes the top of the low water twice. Float beside it and take it as it comes by.
    '>tr-patch-crank': [
      async (d) => {
        if (!(await heavy(d)) || !(await d.find([d.w.here.p(-7.5, 0, 31), d.w.here.p(-7.5, 0, 24)], 'the street below the wheel'))) return false;
        return adrift(-10.6, 29.8)(d);
      },
      async (d) => {
        const it = [...d.g.things.all].find((e) => e.planned === 'tr-patch-crank');
        for (let i = 0; i < 700 && !d.g.save.taken['tr-patch-crank']; i++) {
          const z = it ? it.pos.z - d.w.here.p(0, 0, 0).z : 29.8;
          d.lean(d.w.here.p(-11, d.at.y, z > 27 ? z : 29.8), 0.6);
          await d.wait(0.1);
        }
        d.still();
        return !!d.g.save.taken['tr-patch-crank'] || d.fail('the wheel has gone round and brought nothing');
      },
    ],
  },
  'treadles.divingbell': {
    // The soles are inside the bell. Drop through the hole in its floor, then sink.
    'tr-3>tr-4': [
      async (d) => {
        if (d.at.x > 0 && !(await d.go([[9, 12, 0], [0, 12, 0]]))) return false;
        // Down with the bell already? Then one is in its hole, and only has to sink out of it.
        if (d.at.y > 5 && !(await d.to(-3, 7.7, 0, 'drop swim'))) return false;
        if (!(await d.until(() => d.p.move === 'swim' || d.p.grounded, 2, 'water or floor'))) return false;
        if (!d.p.grounded) await d.tap('crouch');
        return d.until(() => d.p.grounded, 5, 'the floor beneath the bell');
      },
      [1.3, 0, 12],
    ],
  },
  'treadles.eelrace': {
    // The race has him before a script has let go of him, and sets him down on the wound-up gate of the third pier.
    'tr-11>tr-9': [offGate, (d) => d.walk('tr-9', 'walk')],
    'tr-11>tr-10': [offGate, (d) => d.walk('tr-10', 'walk')],
  },
  'treadles.chapel': {
    // In at the top of the tower there is a window to the nave: with the soles on, a hop on to its sill, and down behind the last pew. When the nave has run
    // out there is glass in it, and one goes down inside.
    'tr-8>tr-13': [
      async (d) => {
        if (surface(d) < 20) return true;
        if (!(await heavy(d))) return false;
        return d.go([[-13.7, 10.8, 6.3], [-13.7, 0, 3.4, 'drop']]);
      },
      (d) => d.walk('tr-13', 'walk'),
    ],
    // The tower is full whatever the nave is: in at its foot, let go of the lead, and up.
    'tr-13>tr-8': [
      (d) => d.find([d.w.here.p(-13.7, 0, 7.6)], 'the foot of the tower'),
      async (d) => {
        if (d.p.deep) await d.tap('crouch');
        return d.until(() => d.at.y > 18.4, 20, 'the top of the tower');
      },
      adrift(-13.7, 11.2),
      heavy,
      'tr-8',
    ],
  },
  'treadles.left': {
    // Off the pedal, once it has come up: it moves, so the walker finds no floor on it. Afloat to the sluice, round the chock, and down.
    'tr-6>dy-sluice': [async (d) => (d.at.y > 20 && d.at.x < 10 ? (await adrift(4, -16.5)(d)) && (await adrift(17.5, -16.5)(d)) && (await adrift(17.5, -8.4)(d)) && heavy(d) : true), (d) => d.walk('dy-sluice', 'walk')],
  },
  'treadles.right': {
    // Low water: up under the lifted lid, over the pavement to the corner, and up the wall there by three ledges.
    'tr-7>tr-17': [
      async (d) => {
        if (!d.g.save.events['#treadler']) return d.walk('tr-17', 'walk');
        // Along the floor and up at the far end: next to the hinge the lid is so low over the water that a hat stays in it.
        if (!(await heavy(d)) || !(await d.find([d.w.here.p(-20, 0, 5)], 'the floor'))) return false;
        for (const [x, z] of [[-19, 8], [-21.4, 14], [-22, 17.5]]) if (!(await adrift(x, z)(d))) return false;
        return d.go([[-24.2, 24.9, 17.5], [-24.2, 26.8, 15.1], [-24.2, 28.6, 12.6], [-23.4, 30, 16.4], 'tr-17']);
      },
    ],
    // The raised lid looks shorter to the walker. It can sink beside
    // it, then swim straight back up and strand itself on the iron.
    // Keep the soles on round the steps. Float up at the door instead.
    'tr-17>tr-7': [
      async (d) => {
        if (d.g.save.events['#treadler']) return true;
        if (!(await adrift(-21, 13.6)(d)) || !(await heavy(d))) return false;
        if (!d.g.save.events['#right']) return true;
        return (await d.go([[-20, 0, 5], [-20, 0, -12], [11, 0, -12]])) && (await adrift(16, -14)(d)) && heavy(d);
      },
      (d) => d.walk('tr-7', 'walk'),
    ],
  },
  'treadles.climb': {
    // Drop beside the cage, clear of the two intermediate landings.
    'tr-climb>tr-14': [[-6, 192, 5.4], [-6, 0, 0, 'drop'], [-8.4, 0, 0.3]],
  },
  'treadles.firstsump': {
    // After the lake drops, come out on the half step by the lamp.
    'tr-5>tr-4': [(d) => surface(d) > 20
      ? d.walk('tr-4', 'walk')
      : d.go([
          async (d) => {
            if (d.p.deep) await d.tap('crouch');
            // Up under the ring of the breach, and out along it.
            await d.until(() => d.at.y > 7.5, 6, 'the underside of the ring');
          },
          [12.6, 17.2, 0, 'swim'],
          [-14.6, 17.3, 0.4, 'swim'], [-14.6, 18.4, -1.5, 'swim'], [-14.6, 20, -6], [-14, 20, -12],
          [-13.5, 22, -15.6], [-10, 24, -15.6], [-4.7, 24, -16],
        ])],
  },
};
