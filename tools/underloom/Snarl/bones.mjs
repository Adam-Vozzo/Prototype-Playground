#!/usr/bin/env node
/**
 * Leaves of Snarl.glb what the game uses: its bones. What is on them is rope, laid by bosses/snarl-rope.ts, so its skin and paint would be read
 * for nothing, beside a door. Run it once after build.py, which writes the whole model:   node tools/underloom/Snarl/bones.mjs
 *
 * One triangle of no size stays, hung on the first bone: without a skin there would be no skeleton. Running it again changes nothing.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../../../src/prototypes/underloom/models/Snarl.glb', import.meta.url),
  old = readFileSync(file),
  size = old.readUInt32LE(12),
  model = JSON.parse(old.toString('utf8', 20, 20 + size)),
  data = old.subarray(28 + size),
  skin = model.skins[0],
  at = model.accessors[skin.inverseBindMatrices],
  view = model.bufferViews[at.bufferView],
  from = (view.byteOffset ?? 0) + (at.byteOffset ?? 0),
  binds = data.subarray(from, from + at.count * 64);
if (at.componentType !== 5126 || (view.byteStride ?? 64) !== 64) throw new Error('The matrices are written in some other way now');

const parts = [
    // How each bone lay when it was bound.
    [binds, { componentType: 5126, count: at.count, type: 'MAT4' }],
    [Buffer.alloc(36), { componentType: 5126, count: 3, type: 'VEC3', min: [0, 0, 0], max: [0, 0, 0] }],
    [Buffer.alloc(12), { componentType: 5121, count: 3, type: 'VEC4' }],
    [Buffer.from([255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0]), { componentType: 5121, normalized: true, count: 3, type: 'VEC4' }],
  ],
  bin = Buffer.concat(parts.map(([b]) => b));
let byteOffset = 0;
const bufferViews = parts.map(([b]) => ({ buffer: 0, byteOffset: (byteOffset += b.length) - b.length, byteLength: b.length })),
  bare = {
    asset: model.asset,
    scene: model.scene,
    scenes: model.scenes,
    nodes: model.nodes,
    skins: [{ ...skin, inverseBindMatrices: 0 }],
    materials: [{ name: 'skin' }],
    meshes: [{ name: 'skin', primitives: [{ attributes: { POSITION: 1, JOINTS_0: 2, WEIGHTS_0: 3 }, material: 0 }] }],
    accessors: parts.map(([, a], bufferView) => ({ bufferView, ...a })),
    bufferViews,
    buffers: [{ byteLength: bin.length }],
  },
  text = Buffer.from(JSON.stringify(bare)),
  json = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]),
  head = (...n) => Buffer.from(new Uint32Array(n).buffer);
writeFileSync(file, Buffer.concat([head(0x46546c67, 2, 28 + json.length + bin.length, json.length, 0x4e4f534a), json, head(bin.length, 0x004e4942), bin]));
console.log(`Snarl.glb: ${skin.joints.length} bones, ${(old.length / 1024).toFixed(0)} KB, now ${((28 + json.length + bin.length) / 1024).toFixed(0)} KB`);
