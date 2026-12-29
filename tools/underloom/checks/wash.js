/**
 * node tools/underloom/walk-node.mjs --room selvage.mooring --script tools/underloom/checks/wash.js --query "budget=900"
 * node tools/underloom/walk-node.mjs --room treadles.crankhall --script tools/underloom/checks/wash.js --visits 2 --query "budget=900"
 * Seconds in the room, between the two spawns. No speed inputs. For the two pumps, one order per visit.
 */
const here = g.world.here.id, mooring = here === 'selvage.mooring',
  d = await drive({ stitches: mooring ? 'running+ladder+catch+bell' : 'running+plumb', god: false }),
  times = {}, note = (what, t) => { times[what] = +(d.time - t).toFixed(2); };

if (mooring) {
  const town = 'se-mooring', head = 'ha-moor', basket = () => d.w.here.rides[0];
  await d.start(here, town);
  if (!basket().locked) d.fail('basket free before the first climb');
  const t = d.time;
  if (!await d.walk(head, town)) return d.report();
  note('first climb', t);
  if (basket().locked) d.fail('still tied up after the first climb');
  const ride = async (down, miss = false) => {
    await d.start(here, down ? head : town);
    const a = down ? 88 : 0, b = 88 - a, start = d.time, car = basket();
    const call = async () => {
      await d.go([[7.45, 0, 14.15]]);
      d.still();
      await d.wait(0.15);
      await d.tap('use');
      return d.until(() => car.stop === 1 && !car.moving, 9, 'return of the basket');
    };
    if (!down && car.stop !== 1) {
      // Come to the empty berth. There is somewhere to land even if you walked straight off.
      await d.go([[10.5, 0, 12.1], [8, 0, 12.7], [5.1, -0.58, 14.85, 'drop']]);
      if (!d.p.grounded || d.at.y < -0.7) return d.fail('missed the drip tray');
      await d.go([[7.45, 0, 14.15, 'jump']]);
      if (!await call()) return false;
    }
    if (!await d.go([[10.5, a, 12.1], [8, a, 12.7], [5.1, a, 14.85]])) return false;
    d.still();
    await d.wait(0.2);
    if (!car.aboard(d.p.pos)) return d.fail('not in the basket');
    const depart = d.time;
    await d.tap('use');
    if (miss) {
      await d.wait(1.3);
      await d.go([[8.3, 0, 12.6, 'drop']]);
      if (!await d.until(() => !car.moving && car.stop === 0, 9, 'empty basket upstairs')) return false;
      return call();
    }
    if (!await d.until(() => !car.moving && Math.abs(d.at.y - b) < 0.15, 9, 'landing')) return false;
    note(down ? 'lower' : 'raise', depart);
    if (!car.aboard(d.p.pos) || !d.p.grounded) return d.fail('lost the passenger');
    if (!await d.go([[8, b, 12.7], [10.5, b, 12.1], [down ? 14.3 : 13.3, b, 16.2]])) return false;
    note(down ? 'down' : 'up', start);
    return d.leave(down ? town : head);
  };
  if (await ride(true) && await ride(false)) await ride(false, true);
} else if (here === 'treadles.crankhall') {
  const first = visit ? '#right' : '#left', second = visit ? '#left' : '#right';
  const cross = [[20.1, 26.3], [11.3, 26.3], [4, 34.3], [-6, 39.5], [-13.6, 41.6], [-17.4, 45.5], [-18.7, 50]],
    street = [[-6, 16], [-6, 1], [-6.6, -32], [-2.6, -34.4], [1.4, -34], [5.4, -36.6], [7.6, -41], [10.6, -43.4], [12.6, -46.6], [14.3, -50.1]],
    west = [...cross.slice(3).reverse(), ...street],
    east = [cross[0], [16, 25], [11, 22], [7, 20], [1, 19.7], ...street],
    back = path => [...path].reverse().map(([x, z]) => x === -6 && z < 39 ? [-8.15, z] : [x, z]);
  const walk = async (name, path) => {
    const s = d.w.here.area.spawns[path[0][0] > 19 ? 'tr-6' : path[0][0] < 0 ? 'tr-7' : 'tr-8'];
    // A fresh breath in the existing fountain before each independent start.
    d.p.place(d.w.here.p(-6.6, 0.15, -32), 0);
    await d.wait(1.12);
    d.p.place(s.pos.clone(), s.yaw);
    await d.wait(0.1);
    if (!d.p.deep) await d.tap('crouch');
    if (!await d.until(() => d.p.grounded && d.p.deep, 12, 'standing on the street')) return;
    const t = d.time;
    let least = 1;
    d.each.push(() => { least = Math.min(least, d.p.breath ?? 1); });
    for (const [x, z] of path.slice(1)) if (!await d.reach(d.w.here.p(x, 0, z), '', null, { near: 0.8, auto: false, most: 35 })) break;
    d.each.pop();
    d.still();
    if (least <= 0) d.fail('ran out of air on ' + name);
    note(name, t);
    times[name + ' least air'] = Math.round(least * 45);
  };
  await d.start(here);
  g.done(first);
  await d.wait(1.2);
  await walk('left to right', cross);
  await walk('right to left', [...cross].reverse());
  const miss = [...cross.slice(0, 3), [3, 39], ...cross.slice(3)];
  await walk('off and back on', visit ? miss.reverse() : miss);
  g.done(second);
  await d.wait(1.5);
  const from = visit ? east : west;
  await walk('to chapel', from);
  await walk('back from chapel', back(from));
} else d.fail('start in the Mooring or Crank Hall');
return d.report({ times });
