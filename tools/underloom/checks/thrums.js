/**
 * What there is to do in the Thrums off the road from door to door. The doors themselves: checks/through.js with rooms=thrums, and ways/thrums.js.
 *
 *   node tools/underloom/shot.mjs --room thrums.heap --script tools/underloom/checks/thrums.js --query "part=hole,cups"
 *
 * `failed` should say 'nothing'.
 */
const { rings } = await import('/tools/underloom/ways/thrums.js');
const q = new URLSearchParams(location.hash.split('?')[1]),
  parts = {
    // Loose boards over the Treadles.
    hole: ['catch', 'weights', [-3, 0, 2], [[-6, 0, -2], async (d) => {
      for (let i = 0; i < 6 && d.w.here.id === 'thrums.weights'; i++) (await d.tap('jump')), await d.wait(1);
      return d.until(() => d.w.here.id !== 'thrums.weights', 6, 'the boards to give');
    }]],
    // Eleven teacups.
    cups: ['catch', 'garden', 'th-14', [[2, 0, 13], rings([[cup(0)[0], 7.4, cup(0)[2]]], cup(0)), ...Array.from({ length: 11 }, (_, i) => cup(i))]],
    // The corner of the Warrens one has to slide into.
    pocket: ['running', 'warrens', 'th-6', [[-8, 0.6, 11], (d) => d.find([d.w.here.p(2, 0.4, -15.6)], 'the back of the den'), [6.4, 0.4, -14, 'slide'], [13.6, 0.4, -14, 'slide']]],
    // Off the rope and on to the bob's shoulder.
    bob: ['catch', 'ropewalk', 'th-9', [[-16, 34, -3], rings([[-4.2, 31, 4.4]], [-2, 25.8, 4.6]), [0, 25.8, 5.6]]],
  };
function cup(i) {
  const a = i * 0.92 + 0.5,
    r = 6.6 - (i % 2) * 0.8,
    wide = 4.2 - (i % 3) * 0.35;
  return [Math.sin(a) * r, 0.9 + i * 2.35 + wide * 0.6 - (i === 10 ? 2.2 : 0), Math.cos(a) * r];
}
const all = [];
for (const name of (q.get('part') ?? Object.keys(parts).join(',')).split(',')) {
  const [stitches, room, at, way] = parts[name],
    d = await drive({ stitches, tell: !!q.get('tell') });
  await d.start('thrums.' + room, at);
  await d.go(way);
  all.push({ name, ...d.report() });
}
return all;
