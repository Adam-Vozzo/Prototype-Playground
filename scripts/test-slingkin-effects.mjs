import test from 'node:test';
import assert from 'node:assert/strict';
import { completionModelStart, models, tiers, zoneModelStart } from '../src/prototypes/slingkin/wardrobe.ts';
import { zones } from '../src/prototypes/slingkin/zones.ts';
import { Camera } from '../src/prototypes/slingkin/stack.ts';
import { signatures, trail, contact, imprint } from '../src/prototypes/slingkin/signatures.ts';
import { openChest, rewardSound } from '../src/prototypes/slingkin/reward-sound.ts';
import { chargeLights, mystery, prizeCrest, seal } from '../src/prototypes/slingkin/prize-art.ts';
import { modelVoices, playVoice } from '../src/prototypes/slingkin/voices.ts';

test('Saucer has a full circular rim, upper deck and stepped canopy', () => {
  const { pieces } = models.find(model => model.name === 'Saucer');
  for (const [height, radius] of [[11, 15], [12.5, 13], [15.5, 7], [19.5, 3]]) {
    const layer = pieces.filter(([, , y, , , h]) => Math.abs(y - height) < h / 2);
    const filled = (x, z) => layer.some(([, dx, , dz, w, , d]) =>
      Math.abs(dx - x) < w / 2 && Math.abs(dz - z) < d / 2);
    for (let x = -16; x <= 16; x++) for (let z = -16; z <= 16; z++) {
      const r = Math.hypot(x, z);
      if (r <= radius) assert.ok(filled(x, z), 'gap in a disc');
      if (r >= radius + 1) assert.ok(!filled(x, z), 'square corner on a disc');
    }
  }
});

const camera = Object.assign(new Camera(), { scale: 21 });
const shown = () => false;
const jump = {
  frames: Array.from({ length: 100 }, (_, i) => ({ x: i * .08, y: .002 * i * (100 - i), z: 0 })),
  events: [], slides: [],
};

// Record pixel spans without a DOM. Different colours alone shouldn't be
// enough to distinguish a costume's takeoff, path or touchdown.
function spans(draw) {
  const pixels = [];
  draw({
    fillRect(x, y, w, h) {
      assert.ok([x, y, w, h].every(Number.isInteger) && w >= 1 && h >= 1);
      pixels.push([x, y, w, h]);
    },
  });
  return pixels;
}

test('the three completion prizes follow the twelve zone models without shifting their save IDs', () => {
  assert.equal(completionModelStart, 37);
  assert.deepEqual(models.slice(zoneModelStart, completionModelStart).map(m => m.accent), zones.map(z => z.rgb));
  assert.deepEqual(models.slice(completionModelStart).map(m => m.name), ['Bloom', 'Jackpot', 'Solstice']);
});

test('all zone and completion rewards fit the spinning wardrobe portrait', () => {
  const tilt = .36, lift = Math.sqrt(1 - tilt ** 2);
  // modelIcon centres the body half a unit above the feet. At any yaw
  // the corner furthest from the pivot gives the worst-case extent.
  const unit = .46 / 20, center = .82 - 10 * unit * lift;
  for (const { name, pieces } of models.slice(zoneModelStart)) {
    for (const [, x, y, z, w, h, d, bevel = 0] of pieces) {
      assert.ok(Math.min(w, h, d) >= 2 * bevel, name);
      const radius = Math.hypot(Math.abs(x) + w / 2, Math.abs(z) + d / 2);
      assert.ok((radius + 1) * unit < .5, name);
      assert.ok(center - ((y + h / 2) * lift + radius * tilt + 1) * unit > 0, name);
      assert.ok(center + ((h / 2 - y) * lift + radius * tilt + 1) * unit < 1, name);
    }
  }
});

test('every model leaves distinct shapes on takeoff, in flight and on landing', () => {
  assert.equal(signatures.length, models.length);
  for (const phase of ['launch', 'trail', 'landing', 'reduced']) {
    const looks = new Set();
    for (const mark of signatures) {
      const pixels = spans(ctx => {
        if (phase === 'reduced') imprint(ctx, camera, shown, mark, jump.frames[0]);
        else if (phase === 'trail') trail(ctx, camera, shown, mark, jump, 62.25);
        else contact(ctx, camera, shown, mark, jump.frames[0], .29, .9, 0, phase === 'launch');
      });
      assert.ok(pixels.length > 0 && pixels.length < 320);
      looks.add(JSON.stringify(pixels));
    }
    assert.equal(looks.size, models.length, phase);
  }
});

test('particles respect depth and a portal starts a new trail at the exit', () => {
  const shot = {
    ...jump,
    events: [{ kind: 'portal', frame: 29 }],
    frames: jump.frames.map((p, i) => i < 30 ? p : { ...p, x: p.x + 20 }),
  };
  for (const mark of signatures) {
    const portal = spans(ctx => trail(ctx, camera, shown, mark, shot, 48));
    assert.ok(portal.length > 0 && portal.every(([x]) => x > 20 * camera.scale));
    const blocked = () => true;
    assert.deepEqual(spans(ctx => {
      trail(ctx, camera, blocked, mark, shot, 48);
      imprint(ctx, camera, blocked, mark, jump.frames[0]);
      contact(ctx, camera, blocked, mark, jump.frames[0], .16, 1, 0, true);
      contact(ctx, camera, blocked, mark, jump.frames[0], .24, .7, 0, false);
    }), []);
  }
});

test('a glide sheds low flecks and stops emitting as it slows', () => {
  const shot = {
    frames: jump.frames.map((_, i) => ({ x: Math.min(i, 60) * .05, y: 0, z: 0 })),
    slides: [{ start: 5, end: 99 }], events: [],
  };
  for (const mark of signatures) {
    const fast = spans(ctx => trail(ctx, camera, shown, mark, shot, 59));
    assert.ok(fast.length > 0 && fast.every(([, , w, h]) => w <= 2 && h <= 2));
    assert.deepEqual(spans(ctx => trail(ctx, camera, shown, mark, shot, 94)), []);
  }
});

// Capture the synthesis parameters before the browser mixer adds tiny
// variations. This also checks the layer timing on a silent test machine.
test('each model has a distinct pull, release and impact with power-sensitive voices', () => {
  assert.equal(modelVoices.length, models.length);
  const pulls = new Set(), gestures = new Set();
  const timbres = ['sine', 'triangle', 'air', 'chip', 'rumble'];
  for (const [id, model] of models.entries()) {
    const [pull] = modelVoices[id];
    assert.ok(pull >= 20 && pull <= 2000, model.name);
    pulls.add(pull);
    for (const phase of ['launch', 'land']) {
      const label = model.name + ' ' + phase;
      const sample = strength => {
        const layers = [];
        playVoice((from, to, length, peak, delay = 0, type = 'sine', attack = .004, pan = 0) => {
          assert.ok([from, to].every(f => f >= 20 && f <= 16000), label);
          assert.ok(attack > 0 && attack < length && delay >= 0 && length + delay < 1, label);
          assert.ok(peak > .0001 && peak < 1 && Math.abs(pan) <= 1, label);
          assert.ok(timbres.includes(type), label);
          layers.push({ from, to, length, peak, delay, type });
        }, id, phase, strength);
        assert.ok(layers.length >= 2, label);
        assert.ok(layers.reduce((sum, layer) => sum + layer.peak, 0) < 1, label);
        return layers;
      };
      const soft = sample(0), loud = sample(1);
      assert.equal(soft.length, loud.length, label);
      loud.forEach(({ from, to, peak }, i) => {
        assert.ok(soft[i].from < from && soft[i].to < to && soft[i].peak < peak, label);
      });
      gestures.add(JSON.stringify(loud.map(({ from, to, length, delay, type }) => [from, to, length, delay, type])));
    }
  }
  assert.equal(pulls.size, models.length);
  assert.equal(gestures.size, models.length * 2);
});

test('the opening rings are monochrome and fade before the chest opens', () => {
  let previous = -1;
  for (const tier of Object.keys(tiers)) {
    const ring = spans(ctx => {
      Object.defineProperty(ctx, 'fillStyle', {
        set(colour) {
          assert.match(colour, /^#([0-9a-f]{1,2})\1\1$/i);
        },
      });
      seal(ctx, tier, 176, 1, 0);
      assert.equal(ctx.globalAlpha, 1);
    });
    assert.ok(ring.length > previous, tier);
    previous = ring.length;
    assert.deepEqual(spans(ctx => seal(ctx, tier, 176, 1, .5)), []);
  }
});

test('each tier adds motion and a larger silhouette without clipping the chest canvas', () => {
  const w = 352, h = 226, cx = w / 2, cy = 66;
  let lastArea = -1;
  for (const tier of Object.keys(tiers)) {
    const { rank, peak } = tiers[tier];
    const pixels = new Set();
    const ctx = {
      fillRect(x, y, width, height) {
        assert.ok([x, y, width, height].every(Number.isInteger));
        if (width < 0) { x += width; width = -width; }
        assert.ok(x >= 2 && x + width <= w - 2 && y >= 2 && y + height <= h - 2, tier);
        for (let i = x; i < x + width; i++) for (let j = y; j < y + height; j++) {
          if (Math.abs(i - cx) > 55) pixels.add(j * w + i);
        }
      },
    };
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      seal(ctx, tier, cx, 1, t);
      chargeLights(ctx, cx, t, t - 1, 0);
      chargeLights(ctx, cx, 1, t * 8, Math.max(0, t * 10 - 9));
      mystery(ctx, cx, cy, Math.round(86 * t));
      prizeCrest(ctx, tier, cx, cy, t * 4);
    }
    const frame = t => {
      pixels.clear();
      prizeCrest(ctx, tier, cx, cy, t);
      return new Set(pixels);
    };
    const settled = frame(2.2);
    assert.ok(settled.size > lastArea, tier);
    if (rank) {
      assert.notDeepEqual(frame(peak), settled);
      assert.deepEqual(frame(2.2), settled, 'Skip and reduced motion must give the same artwork');
    }
    lastArea = settled.size;
  }
});

test('tier sounds rise on reveal, skip and either confirmation, with a bigger finish at each tier', () => {
  for (const { tier } of models) assert.ok(tiers[tier]);
  const pool = models.slice(1, zoneModelStart);
  const counts = Object.keys(tiers).map(tier => pool.filter(m => m.tier === tier).length);
  assert.deepEqual(counts, [10, 7, 5, 2]);
  for (const mode of ['reveal', 'skip', 'collect']) {
    let lastPeak = 0, lastCount = 0;
    for (const tier of Object.keys(tiers)) {
      let peak = 0, count = 0;
      rewardSound((from, to, duration, volume, delay = 0, wave = 'sine', attack = .004) => {
        assert.ok(to >= from && duration > attack && volume > 0);
        if (wave === 'air') return;
        assert.ok(to < 10000);
        peak = Math.max(peak, to);
        count++;
      }, tier, mode);
      assert.ok(count > lastCount && peak > lastPeak, tier + ' ' + mode);
      lastCount = count;
      lastPeak = peak;
    }
  }
});

test('the shared chest roll builds over eight beats without low buzzing or falling sweeps', () => {
  const beat = (3.62 - 1.09) / 8;
  const strikes = Array(8).fill(0);
  openChest((from, to, time, level, delay = 0, wave = 'sine', attack = .004) => {
    assert.ok(from >= 180 && to >= from);
    assert.ok(level < .4 && time > attack && delay < 8 * beat);
    assert.ok(['sine', 'triangle', 'air'].includes(wave));
    strikes[Math.floor(delay / beat + 1e-6)]++;
  }, beat);
  // The first beat also has the hinge impact and coin shower.
  assert.ok(strikes[1] < strikes[3] && strikes[3] < strikes[5] && strikes[5] < strikes[7]);
});
