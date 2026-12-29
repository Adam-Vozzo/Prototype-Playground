import assert from 'node:assert/strict';
import test from 'node:test';
import { grove, landscape } from './slingkin-renderer.mjs';
import { campaign, journey } from '../src/prototypes/slingkin/course.ts';
import { firstContact, simulate } from '../src/prototypes/slingkin/physics.ts';
import { zoneSize } from '../src/prototypes/slingkin/progress.ts';
import { rgb } from '../src/prototypes/slingkin/stack.ts';

const score = { shots: 4, gems: 3, rescued: true, fruit: true };
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('the Orchard lanterns sway above fixed roots and the ripples stay offshore', () => {
  const garden = grove(journey.map(() => null));
  const { model } = garden.props.find(({ p }) => !p.x && !p.z);
  const poses = new Set(Array.from({ length: 90 }, (_, n) => model.pose(n / 10)));
  assert.equal(poses.size, 3);
  const roots = v => {
    const { bottom, w, data } = v.bake();
    return data.slice(0, (7 - bottom) * w * w);
  };
  for (const pose of poses) assert.deepEqual(roots(pose), roots(model));
  assert.ok(garden.water.length > 0 && garden.water.every(p => garden.land.wet(p.x, p.z)));
});

test('a perfect run adds fruit to only its own tree, including bonus levels', () => {
  const book = journey.map(() => null);
  const gold = rgb(0xffcc1c) >>> 0;
  const fruit = garden => garden.plots.map(({ tree }) => {
    const prop = garden.props.find(p => p.solid && distance(p.p, tree) < .01);
    const { data, size } = prop.model.bake();
    return data.subarray(0, size).filter(pixel => pixel === gold).length;
  });
  const zones = journey.length / zoneSize;
  const counts = Array(zones).fill(0);
  const empty = grove(book);
  assert.deepEqual(fruit(empty), counts);
  assert.equal(empty.friends.length, 0);
  book[0] = { ...score, fruit: false };
  assert.deepEqual(fruit(grove(book)), counts);
  for (let i = 0; i < zoneSize; i++) {
    book[i] = score;
    const garden = grove(book);
    const next = fruit(garden);
    assert.ok(next[0] > counts[0], 'missing fruit ' + (i + 1));
    counts[0] = next[0];
    assert.deepEqual(next, counts);
    assert.ok(garden.friends.some(p => distance(p, garden.plots[0].tree) < 2));
  }
  book[book.length - 1] = score;
  const final = fruit(grove(book));
  assert.ok(final.at(-1) > 0);
  assert.deepEqual(final.slice(0, -1), counts.slice(0, -1));
});

test('the friends by each tree match the four story rescues needed for its model', () => {
  const book = journey.map((_, i) => campaign.includes(i) ? null : score);
  assert.equal(grove(book).friends.length, 0);
  for (const i of campaign) book[i] = score;
  const { friends, plots } = grove(book);
  for (const { tree } of plots) assert.equal(friends.filter(p => distance(p, tree) < 2).length, 4);
});

test('each district faces four reachable story gates and its own landmark', () => {
  const { course, land, props, plots } = grove(journey.map(() => score));
  landscape(land, props);
  assert.equal(plots.length, journey.length / zoneSize);
  const gates = plots.flatMap(plot => plot.gates);
  for (const { arrival, angle, landmark, bonus, gates: row } of plots) {
    assert.equal(row.length, 4);
    assert.ok(land.blocked(landmark.x, landmark.y, landmark.z));
    assert.ok(gates.every(p => distance(p, bonus) > 3));
    assert.ok(!land.unsafeRest(bonus.x, bonus.y, bonus.z));
    assert.ok(course.stops.some(p => distance(p, bonus) < .01));
    assert.ok(Math.abs(distance(arrival, bonus) - distance(arrival, row[1])) < .5);
    for (const power of [.72, .8, .88]) {
      const shot = simulate(course, land, arrival, bonus.x - arrival.x, bonus.z - arrival.z, power);
      const contact = firstContact(shot);
      assert.ok(!contact.miss && distance(contact.frames.at(-1), bonus) < 1.32);
    }
    let last = -Infinity;
    for (const gate of row) {
      const x = gate.x - arrival.x, z = gate.z - arrival.z;
      const across = x * Math.cos(angle) - z * Math.sin(angle);
      const forward = -x * Math.sin(angle) - z * Math.cos(angle);
      assert.ok(across - last > 3 && forward >= 4 && forward < 6);
      last = across;
      assert.ok(gates.every(other => gate === other || distance(gate, other) > 3));
      assert.equal(gate.y, land.height(gate.x, gate.z));
      assert.ok(!land.unsafeRest(gate.x, gate.y, gate.z));
      const shot = simulate(course, land, arrival, x, z, distance(arrival, gate) / 10);
      assert.ok(shot.landed >= 0 && distance(shot.frames.at(-1), gate) < .63);
    }
  }
});

test('the central plaza reaches every district and neighbours are at most two slings apart', () => {
  const { course: { trails, stops }, plots } = grove(journey.map(() => null));
  const links = stops.map(() => []);
  for (const path of trails) {
    for (let i = 1; i < path.length; i++) {
      links[path[i - 1]].push(path[i]);
      links[path[i]].push(path[i - 1]);
    }
  }
  const reachable = new Set([0]);
  for (const index of reachable) for (const next of links[index]) reachable.add(next);
  assert.equal(reachable.size, stops.length);
  for (const [i, plot] of plots.entries()) {
    const from = stops.indexOf(plot.arrival);
    const to = stops.indexOf(plots[(i + 1) % plots.length].arrival);
    assert.ok(links[from].some(mid => mid === to || links[mid].includes(to)));
    for (const gate of plot.gates) assert.ok(stops.some(stop => distance(stop, gate) < .01));
  }
});

test('every Orchard path can be travelled both ways at every stage of growth', () => {
  for (let growth = 0; growth <= zoneSize; growth++) {
    const book = journey.map((_, i) => i % zoneSize < growth ? score : null);
    const { course, land, props, plots, friends } = grove(book);
    landscape(land, props);
    for (const { tree, arrival } of plots) {
      assert.ok(distance(tree, arrival) > 9 && distance(tree, arrival) < 10);
      assert.ok(!land.blocked(arrival.x, arrival.y, arrival.z));
      assert.ok(land.blocked(tree.x, tree.y, tree.z));
    }
    for (const p of friends) assert.ok(!land.blocked(p.x, p.y, p.z));
    const margin = [-.04, 0, .04];
    function traverse(from, to) {
      const a = course.stops[from], b = course.stops[to];
      const x = b.x - a.x, z = b.z - a.z;
      for (const turn of margin) for (const power of margin) {
        const shot = simulate(course, land, a, x - turn * z, z + turn * x, distance(a, b) / 10 + power);
        assert.ok(shot.landed >= 0 && distance(shot.frames.at(-1), b) < .63,
          `path ${from} to ${to} obstructed at growth ${growth}, turn ${turn}, power change ${power}`);
      }
    }
    for (const path of course.trails) {
      for (let i = 1; i < path.length; i++) {
        traverse(path[i - 1], path[i]);
        traverse(path[i], path[i - 1]);
      }
    }
  }
});
