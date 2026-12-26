/**
 * node tools/underloom/shot.mjs --room thrums.combings --script tools/underloom/checks/firstbeds.js --resume --visits 7
 * One save from each room. After each real reload, die in that room too. A lethal hit is supplied where there is no enemy.
 */
const d = await drive({ god: false, manual: true, budget: 90 }), { p, w } = d,
  rooms = ['thrums.combings', 'thrums.stair', 'thrums.knot', 'thrums.slipway', 'thrums.tollroad', 'selvage.town'],
  doors = ['th-1', 'th-2', 'th-3', 'th-4', 'th-5', 'th-gate'],
  expect = (ok, why) => { if (!ok) d.fail(why); },
  atBed = (i) => {
    const id = i ? 'thrums.stair' : rooms[0];
    return w.here.id === id && p.pos.distanceTo(w.here.area.spawns[i ? 'stair' : 'start'].pos) < 1.5;
  };
const notes = [];
if (visit) {
  const i = visit - 1;
  notes.push('reload from ' + rooms[i] + ' in ' + w.here.id);
  expect(atBed(i) && p.hp === 3 && g.save.seen[rooms[i]], 'resume with health and room remembered');
  expect(p.has('running') === (i >= 3) && !!g.save.events['#snarl'] === (i >= 3), 'stitch and Snarl');
  if (i >= 3) expect(g.save.rooms['thrums.slipway']['burst:end'], 'lint wall stays open');
  await d.start(rooms[i], doors[i]);
  for (let n = 0; n < 5 && p.hp; n++) {
    p.hit({ kind: 'bite', at: p.pos.clone(), dir: new T.Vector3(0, -1, 0), from: null, damage: 2, knock: 0 }, g);
    if (p.hp) await d.wait(1.4);
  }
  expect(p.hp === 0, 'death in ' + rooms[i]);
  for (let k = 0; k < 300 && (p.hp <= 0 || g.moving); k++) {
    await d.frame();
    await new Promise((r) => setTimeout(r, 20));
  }
  await d.wait(0.5);
  notes.push('death in ' + rooms[i] + ', woke in ' + w.here.id);
  expect(atBed(i) && p.hp === p.hpMax && !p.seizedBy && !g.moving, 'awake at the right bed');
}
if (visit < rooms.length) {
  if (!visit) {
    p.lent = false;
    p.stitches.clear();
    g.save.stitches = [];
  }
  if (visit === 1) {
    await d.start(rooms[visit], 'stair');
    p.food = p.foodMax;
    await d.tap('use');
    for (let n = 0; !g.save.flags.nights && n < 120; n++) {
      await d.frame();
      await new Promise((r) => setTimeout(r, 25));
    }
    expect(g.save.flags.nights && g.save.bedRoom === 'thrums.stair', 'made the bed');
  }
  if (visit === 3) {
    g.done('#snarl');
    p.stitches.add('running');
    g.save.stitches = [...p.stitches];
    await d.start(rooms[visit], [-3.9, 27.2, 6.6]);
    d.lean(w.here.p(-9, 26, 6.6));
    await d.tap('dash');
    d.still();
    expect(g.save.rooms[rooms[visit]]['burst:end'], 'through from a standing start');
  }
  await d.start(rooms[visit], doors[visit]);
  p.hp = 3;
  g.persist();
}
return d.report({ visit, notes });
