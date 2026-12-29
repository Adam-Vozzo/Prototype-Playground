import test from 'node:test';
import assert from 'node:assert/strict';
import { contact, deckZ, freightService, lampGap } from '../src/prototypes/wildstride/freight.ts';
import { convoySeconds } from '../src/prototypes/wildstride/roads.ts';

for (const route of ['lift', 'ferry']) {
  const ferry = route === 'ferry';
  const x = ferry ? -32 : 32;
  const north = ferry ? 6.5 : 4.5;
  test(`${route} passengers keep their berths and clear the guide lights on the journey south`, () => {
    const stops = ferry ? [36, 39, 42] : [25.3, 29, 32.7, 36.4, 40];
    const previous = [];
    const journeys = [0, 0, 0, 0];
    for (let frame = 0; frame <= convoySeconds * 30; frame++) {
      const t = frame / 30;
      const now = 718 + t;
      const deck = deckZ(ferry, t);
      const positions = [];
      for (let id = 0; id < 4; id++) {
        const p = contact(ferry, t, id, now);
        const last = previous[id];
        if (last) {
          assert.ok(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) < 2.2 / 30);
          assert.ok(Math.abs(last.yaw - p.yaw) < 1.1 / 30);
          if (p.aboard && !last.aboard) journeys[id]++;
        }
        for (const other of positions) assert.ok(Math.hypot(p.x - other.x, p.z - other.z) >= 1.21);
        for (const z of stops) {
          const offset = Math.abs(p.x - x) - lampGap(ferry, z);
          assert.ok(Math.hypot(offset, p.z - z) > 1);
        }
        if (p.aboard) {
          assert.equal(p.walk, 0);
          assert.ok(Math.abs(p.x - x) < 1);
          assert.ok(Math.abs(p.z - deck - (id % 2 ? -0.62 : 1.02)) < 1e-6);
          const y = ferry
            ? -3.99 + 0.025 * Math.sin(now * 1.714) + 0.011 * Math.sin(now * 0.937) * (p.x - x)
            : 1.5;
          assert.ok(Math.abs(p.y - y) < 0.001);
        }
        positions.push(p);
        previous[id] = p;
      }
    }
    assert.deepEqual(journeys, [1, 1, 1, 1]);
    assert.ok(previous.every((p) => p.z > 33 && p.walk === 0));
  });

  test(`${route} regular freight waits for the ranger and leaves the platform free on return`, () => {
    const service = freightService();
    for (let i = 0; i < 2000; i++) {
      const run = service(i / 10, ferry, x, north - 5);
      assert.equal(run.active, false);
      assert.equal(run.t, convoySeconds);
    }
    const depart = service(200, ferry, x, north - 66.01);
    assert.equal(depart.active, true);
    let onDeck = 0;
    for (let frame = 1; frame < 1200; frame++) {
      const t = frame / 30;
      const rangerZ = north - 66.01 + t * 1.93 * 1.12;
      const run = service(200 + t, ferry, x, rangerZ);
      const p = contact(ferry, run.t, 3, t);
      if (p.aboard) {
        onDeck++;
        assert.equal(run.active, true);
      }
      if (run.active) assert.ok(rangerZ < north - 10);
    }
    assert.ok(onDeck > 200);
  });
}
