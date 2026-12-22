// node scripts/test-four-paws-park.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import { Walk, rest } from '../src/prototypes/four-paws/game.ts';
import { dryStones, hillside, mudHill, seesaw, slideX, spinner, treats } from '../src/prototypes/four-paws/hillside.ts';

const north = -Math.PI / 2,
  west = -Math.PI;

function team(hz) {
  const game = new Walk(hillside);
  const biscuits = () => [...game.found].map((index) => treats[index].name);
  function tick(seconds) {
    for (let n = 0; n < Math.ceil(seconds * hz); n++) game.update(1 / hz);
  }

  // Only send finger displacements, including when turning in place.
  // The simulation must move the body itself.
  function step(legs, x, z, heading) {
    plant(legs, (i) => {
      const offset = rest[i];
      return {
        x: x + offset.x * Math.cos(heading) - offset.z * Math.sin(heading),
        z: z + offset.x * Math.sin(heading) + offset.z * Math.cos(heading),
      };
    });
  }

  function plant(legs, target) {
    for (const i of legs) {
      const foot = game.feet[i],
        next = target(i);
      assert(game.lift(i));
      game.move(i, next.x - foot.x, next.z - foot.z);
      assert(game.legs[i].safe, `Leg ${i} cannot land at ${foot.x}, ${foot.z}`);
    }
    tick(0.15);
    for (const i of legs) game.release(i);
    tick(0.58);
  }

  // Alternate diagonal pairs towards a stance on the paths.
  function walk(x, z, heading = 0, stride = 0.55) {
    const from = game.body.clone(),
      yaw = game.yaw;
    const distance = Math.hypot(x - from.x, z - from.z) + rest[0].length() * Math.abs(heading - yaw);
    const count = Math.ceil(distance / stride);
    for (let n = 1; n <= count; n++) {
      const t = n / count,
        a = yaw + (heading - yaw) * t;
      const cx = from.x + (x - from.x) * t,
        cz = from.z + (z - from.z) * t;
      for (const pair of [
        [1, 2],
        [0, 3],
      ]) {
        step(pair, cx, cz, a);
        if (game.won) return;
      }
      assert(Math.hypot(game.body.x - cx, game.body.z - cz) < 0.06, 'Failed to reach stance');
    }
  }
  function climb(rows) {
    const stone = (row, i) => dryStones[2 * row + (i < 2 ? 0 : 1)] ?? {
      x: row < 0 ? 7.55 : mudHill.crest + 0.32 + 1.26 * (row - 5),
      z: mudHill.z + rest[i].z,
    };
    for (let row = 0; row < rows; row++) {
      // Shuffle onto the uphill lips before the longest gaps. Stagger
      // the front pair so the first landing extends the other paw's reach.
      if (row === 3 || row === 4) {
        for (const pair of [[0, 3], [1, 2]]) {
          plant(pair, (i) => {
            const p = stone(row - (i % 2 ? 1 : 2), i);
            return { x: p.x + 0.16, z: p.z };
          });
        }
      }
      for (const batch of row < 2 ? [[1, 3]] : [[1], [3]]) plant(batch, (i) => stone(row, i));
      plant([0, 2], (i) => stone(row - 1, i));
    }
  }
  return { game, step, walk, tick, biscuits, climb };
}

for (const hz of [30, 60, 120]) {
  const { game, step, walk, tick, biscuits, climb } = team(hz);
  const cues = [];
  game.cue = (event) => cues.push(event);

  // Cross the shallow creek and reach the high rock via its western neighbour.
  walk(-1.6, 2.55);
  walk(-3.5, 2.55);
  walk(-3.5, 4.04);
  walk(-2.3, 4.04);
  walk(-1.47, 4.25, 0, 0.9);
  assert.deepEqual(biscuits(), ['Creek rock']);

  // Back down, turn north, climb the slide and miss the east edge of the tower.
  walk(-2.3, 4.04, 0, 0.9);
  walk(slideX, 4.04);
  walk(slideX, 2.55, north);
  walk(slideX, -1.38, north);
  assert.deepEqual(biscuits(), ['Creek rock', 'Play tower']);
  const deck = game.body.clone();
  for (const i of [2, 3]) {
    assert(game.lift(i));
    game.move(i, 0.85, 0);
    assert(!game.legs[i].safe && !game.legs[i].blocked);
  }
  tick(0.2);
  game.release(2);
  game.release(3);
  tick(0.55);
  assert(game.falling);
  tick(1.4);
  assert(!game.falling && !game.won);
  assert(game.body.y < deck.y - 0.8 && game.body.x > deck.x && game.body.x < -0.5);
  assert(game.legs.every((leg) => leg.state === 'planted' && Math.abs(leg.pos.y - leg.floor) < 1e-6));
  assert.deepEqual(biscuits(), ['Creek rock', 'Play tower']);

  // Walk the lower lawn and regain the same deck via the opposite staircase.
  walk(game.body.x, -5, north);
  walk(slideX, -5, north);
  walk(slideX, -1.38, north);
  assert(game.body.distanceTo(deck) < 0.05);

  // The long hillside route leads to the eastern picnic bench.
  walk(slideX, -5, north);
  walk(6.48, -5, west);
  walk(6.48, -0.25, west);
  walk(5.83, -0.25, west);
  assert.deepEqual(biscuits(), ['Creek rock', 'Play tower', 'Picnic table']);
  assert(!game.won);

  // Approach from the picnic path, then hover a forepaw over wet ground.
  walk(6.48, -0.25, west);
  walk(6.65, -3.5, west);
  walk(6.65, -3.5, 0);
  walk(6.65, mudHill.z);
  climb(4);
  const high = game.body.clone();
  assert(game.lift(1));
  game.move(1, 0.38, 0.3);
  tick(1);
  assert(game.legs[1].muddy && !game.legs[1].safe && !game.falling);
  game.release(1);
  tick(0.36);
  assert(game.falling && !game.lift(0));
  tick(0.55);
  assert(game.body.x < high.x - 0.32 && game.body.y < high.y && game.falling);
  tick(1.2);
  assert(!game.falling && game.feet.every((p) => p.x < mudHill.start));
  assert(game.legs.every((leg) => leg.state === 'planted' && leg.pos.y === leg.floor));
  assert.deepEqual(biscuits(), ['Creek rock', 'Play tower', 'Picnic table']);

  game.balanceMode = true;
  climb(7);
  game.balanceMode = false;
  assert.deepEqual(biscuits(), ['Creek rock', 'Play tower', 'Picnic table', 'Muddy hill']);
  assert(game.feet.every((p) => p.x > mudHill.crest));
  // A slide makes a quick return route that keeps the summit reward.
  assert(game.lift(0));
  game.move(0, -0.61, 0.62);
  tick(0.18);
  assert(game.legs[0].muddy);
  game.release(0);
  tick(2.6);
  assert(!game.falling && game.body.x < mudHill.start);
  assert.equal(cues.filter((cue) => cue === 'skid').length, 2);
  assert.equal(game.found.size, 4);
  walk(6.65, -3.5);
  walk(6.65, -3.5, west);

  // Approach the blue seat from the north path. Loading that end raises
  // the biscuit at the far end. Balance over the pivot, then lift both
  // front paws: their weight must stop contributing to the torque.
  const park = game.park;
  const seat = park.treats.find((t) => t.ride === 'beam');
  walk(6.48, -5.3, west);
  walk(-5.75, -5.3, west);
  walk(-5.75, seesaw.z, west);
  walk(seesaw.x + 1.4, seesaw.z, west);
  assert(park.tilt < -0.1 && seat.y > seesaw.y + 0.2);
  walk(seesaw.x, seesaw.z, west);
  tick(2);
  assert(Math.abs(park.tilt) < 0.01);
  for (const i of [1, 3]) assert(game.lift(i));
  tick(0.45);
  assert(park.tilt < -0.08 && game.feet[0].y < seesaw.y - 0.06);
  for (const i of [1, 3]) game.release(i);
  tick(2);
  assert(Math.abs(park.tilt) < 0.01);
  walk(seesaw.x - 1.16, seesaw.z, west);
  assert(park.tilt > 0.1 && seat.y < seesaw.y - 0.2);
  assert(game.legs.every((l) => Math.abs(l.pos.y - l.floor) < 1e-6));
  assert.deepEqual(biscuits(), ['Creek rock', 'Play tower', 'Picnic table', 'Muddy hill', 'Seesaw']);

  // Sidestep onto the roundabout. The pair on the spinning rim rides
  // along with the biscuit while the pair on grass stays put.
  walk(seesaw.x - 1.16, -1.9, west);
  walk(spinner.x, -1.9, west);
  assert(Math.abs(park.tilt) < 0.01);
  step([0, 1, 2, 3], spinner.x, -1, west);
  const snack = park.treats.find((t) => t.ride === 'wheel');
  const distance = () => Math.hypot(game.feet[0].x - snack.x, game.feet[0].z - snack.z);
  const before = distance(),
    feet = game.feet.map((p) => p.clone());
  tick(0.28);
  assert(Math.abs(park.spin) > 0.1 && Math.abs(snack.z - spinner.z) > 0.1);
  for (const i of [0, 1]) assert(game.feet[i].distanceTo(feet[i]) > 0.04);
  for (const i of [2, 3]) assert(game.feet[i].equals(feet[i]));
  assert(Math.abs(distance() - before) < 1e-6);
  step([0, 1, 2, 3], spinner.x, -0.18, west);
  assert.deepEqual(biscuits(), ['Creek rock', 'Play tower', 'Picnic table', 'Muddy hill', 'Seesaw', 'Roundabout']);
  assert.equal(game.slips, 3);
  assert(game.won && !game.lift(1));
  tick(1);
  assert.equal(cues.filter((cue) => cue === 'biscuit').length, 6);
  assert.equal(cues.filter((cue) => cue === 'finish').length, 1);

  const replay = new Walk(hillside);
  assert(!replay.won && !replay.found.size);
  assert.equal(replay.park.spin, 0);
  assert.equal(replay.park.tilt, 0);
  assert.deepEqual(replay.park.treats, treats);
}

{
  const { game, walk, tick, biscuits } = team(60);
  // A direct step up the retaining wall should be refused without a fall.
  walk(0.78, -1.02);
  const origin = game.feet[3].clone();
  assert(game.lift(3));
  game.move(3, 1, 0);
  assert(game.legs[3].blocked);
  tick(0.2);
  game.release(3);
  tick(0.6);
  assert(game.feet[3].equals(origin));

  // Take the short stone stairs instead. A forepaw on the table isn't
  // sufficient until the team turns the dog's nose towards the biscuit.
  walk(0, 0);
  walk(0, 1.31);
  walk(2.55, 1.31, 0, 0.43);
  walk(4.42, 1.31, 0, 0.43);
  assert.equal(game.feet[1].y, treats[0].y);
  assert.deepEqual(biscuits(), []);
  walk(4.42, 1.31, north, 0.22);
  assert(Math.abs(game.yaw - north) < 0.01);
  assert.deepEqual(biscuits(), ['Picnic table']);
  assert(!game.won && game.slips === 0);
}

console.log(
  'Four Paws park passed both picnic routes, muddy climb, slide recovery, rides, six biscuits and replay.',
);
