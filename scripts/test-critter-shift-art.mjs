// node --test scripts/test-critter-shift-art.mjs (Node 22.18+)
import assert from 'node:assert/strict';
import test from 'node:test';
import { species, sprite, spriteFrames } from '../src/prototypes/critter-shift/creatures.ts';
import { idle, idleTiming } from '../src/prototypes/critter-shift/poses.ts';
import { maxLevel, milestones, ranks } from '../src/prototypes/critter-shift/scoring.ts';

const levels = Array.from({ length: maxLevel }, (_, i) => i + 1);
const decode = url => decodeURIComponent(url.split(',')[1]);
const swatches = svg => new Set([...svg.matchAll(/fill="#([0-9a-f]{6})"/g)].map(match => match[1]));

test('each evolution has distinct artwork in the original species palette, even in legacy saves', () => {
  const drawings = new Set();
  assert.equal(maxLevel, 12);
  for (const value of ranks) {
    const name = species[value].name;
    assert.equal(sprite(value), sprite(value, false, false, 1));
    assert.equal(milestones(value).length, maxLevel - 1);
    const original = swatches(decode(sprite(value)));
    for (const motion of [false, true]) {
      for (const stage of levels) {
        const url = sprite(value, false, motion, stage);
        assert.equal(sprite(value, true, motion, stage), url);
        assert.match(url, /^data:image\/svg\+xml,/);
        const svg = decode(url);
        assert.doesNotMatch(svg, /undefined|NaN/);
        assert.equal(svg.includes('<animate '), motion);
        assert.ok(!drawings.has(svg), name + ' stage ' + stage);
        drawings.add(svg);
        assert.ok(svg.includes('viewBox="0 0 42 42"'), name + ' level ' + stage);
        const colors = swatches(svg);
        // New forms may retire an accent, but most hatchling colors remain.
        assert.ok([...original].filter(x => colors.has(x)).length >= original.size * .6, name);
      }
    }
  }
});

function face({rows, eyes:[l,r,y,lid]}) {
  return [
    ...[l,r].map(x => rows.slice(y,y+lid.length).map(row => row.slice(x,x+4))),
    rows.slice(y+3,y+6).map(row => row.slice(l+4,r)),
  ];
}

test('all forms have moving parts, aligned blinks and room to animate', () => {
  for (const value of ranks) {
    const name = species[value].name;
    const { eyes: [left, right, top, lid], poses } = idle[value];
    assert.ok(left >= 0 && right > left + 4 && right + 4 <= 32, name);
    assert.ok(top >= 0 && top + lid.length <= 32, name);
    const { times, sequence, blinkTimes, blinkSequence } = idleTiming(value);
    assert.equal(sequence.length, times.split(';').length, name);
    assert.equal(blinkSequence.length, blinkTimes.split(';').length, name);
    assert.deepEqual(new Set(sequence), new Set(['0','1','2','3']), name);
    assert.equal(poses.length, 3, name);
    for (const [x, y, patch] of poses.flat()) {
      const rows = patch.trim().split(/\s+/);
      assert.ok(y >= 0 && y + rows.length <= 32, name);
      assert.ok(x >= 0 && rows.every(row => x + row.length <= 32), name);
    }
    const original = spriteFrames(value,1);
    for (const stage of levels.slice(1)) {
      const id = name + ' level ' + stage;
      const frames = spriteFrames(value,stage);
      const size = frames[0].rows.length;
      assert.equal(new Set(frames.map(frame => frame.rows.join(''))).size, 4, id);
      for (const [i,{ rows, eyes }] of frames.entries()) {
        assert.deepEqual(eyes, frames[0].eyes, id);
        const [l, r, y, skin] = eyes;
        assert.ok(l >= 0 && r > l + 4 && r + 4 <= size && y >= 0 && y + skin.length <= size, id);
        assert.equal(rows.length, size, id);
        assert.ok(rows.every(row => row.length === size), id);

        // Ears, collars and tails must never paint over the eyes or mouth,
        // including the accent frame of each hatchling's expression.
        assert.deepEqual(face(frames[i]), face(original[i]), id + ' pose ' + i);
        // Inks 1–5 and a–e are the species' own body and accent ramps.
        const pixels = rows.join('');
        assert.ok(new Set(pixels.match(/[1-5]/g)).size >= 3, id);
        assert.ok(new Set(pixels.match(/[a-e]/g)).size >= 2, id);
      }
    }
  }
});

test('the body and all growing features stay connected to the face during animation', () => {
  for (const value of ranks) {
    for (const level of levels) {
      for (const {rows,eyes:[left,,top]} of spriteFrames(value,level)) {
        const remaining = rows.map(row => [...row]);
        const pending = [[left+1,top+1]];
        while (pending.length) {
          const [x,y] = pending.pop();
          if (!remaining[y]?.[x] || remaining[y][x] === '.') continue;
          remaining[y][x] = '.';
          for (let j = y-1; j <= y+1; j++) {
            for (let i = x-1; i <= x+1; i++) {
              if (remaining[j]?.[i] && remaining[j][i] !== '.') pending.push([i,j]);
            }
          }
        }
        // Only highlights, bubbles and sparks may float outside the outline.
        assert.match(remaining.flat().join(''), /^[.yYwWLl5]*$/, species[value].name + ' level ' + level);
      }
    }
  }
});

// All portraits now use the same pixel scale. Measure the painted area of
// each pose directly so an ear lifted during an idle loop can't mask a loss
// of body mass. At rest, count changes of ink as a proxy for hand-drawn detail.
function measure({rows}) {
  const pixels = rows.join('');
  return {
    mask: pixels.replace(/[^.]/g,'#'),
    area: pixels.replaceAll('.','').length,
    width: [...rows[0]].filter((_,x) => rows.some(row => row[x] !== '.')).length,
    height: rows.filter(row => /[^.]/.test(row)).length,
    detail: rows.reduce((count,row) => count + [...row.matchAll(/([^.])\1*/g)].length, 0),
  };
}

test('growth adds to each silhouette without shrinking the critter or losing detail', () => {
  for (const value of ranks) {
    const hatchling = spriteFrames(value,1).map(measure);
    let previous = hatchling;
    for (const stage of levels.slice(1)) {
      const id = species[value].name + ' level ' + stage;
      const current = spriteFrames(value,stage).map(measure);
      for (const [i,pose] of current.entries()) {
        assert.ok(pose.area > previous[i].area, id + ' pose ' + i + ' lost size');
      }
      const before = previous[0], after = current[0];
      assert.ok(after.width >= before.width && after.height >= before.height, id + ' shrank');
      assert.ok(after.detail > before.detail, id + ' lost detail');
      // A change should read on a tile. Filling one hole or swapping colors
      // doesn't count, but gaining a leaf without losing a paw does.
      const changed = [...after.mask].filter((pixel,i) => pixel !== before.mask[i]);
      assert.ok(changed.length >= 30, id + ' barely changed outline');
      previous = current;
    }
    const first = hatchling[0], last = previous[0];
    assert.ok(last.area >= first.area * 1.6, species[value].name + ' needs a larger final form');
    assert.ok(last.detail >= first.detail * 1.6, species[value].name + ' needs a richer final form');
  }
});

test('tiles beyond 2048 keep the Solstice artwork and motion', () => {
  for (const motion of [false, true]) {
    for (const stage of levels) {
      assert.equal(sprite(4096, false, motion, stage), sprite(2048, false, motion, stage));
    }
  }
});
