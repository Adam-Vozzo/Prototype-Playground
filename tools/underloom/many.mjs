#!/usr/bin/env node
/**
 * Several scripts for shot.mjs in one run of the browser, as starting it costs more than most of them:
 *
 *   node tools/underloom/many.mjs out/all.js staged=tools/underloom/checks/staged.js room:dye.madder=tools/underloom/meet.js
 *   node tools/underloom/shot.mjs --area sampler --blind --script out/all.js --query "sp=mordant"
 *
 * Each gets a function of its own; `room:<id>` goes to that room first. Checks that empty the area (pen.ts) come before the rooms.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { into } from './browser.mjs';

const [, , out, ...parts] = process.argv;
if (!parts.length) throw new Error('many.mjs <out.js> name=script.js [room:<id>=script.js ...]');
const list = parts.map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]);
writeFileSync(
  into(out),
  `const all = {};
const go_to = async (id) => { g.go('world', id); for (let i = 0; i < 900; i++) { g.frame(1 / 30); await new Promise((r) => setTimeout(r, 4)); if (g.world?.here?.id === id && i > 30) break; } };
${list
  .map(([name, file]) => {
    const key = JSON.stringify(name),
      room = name.startsWith('room:') ? `await go_to(${JSON.stringify(name.slice(5))});\n` : '';
    return `try {\n${room}all[${key}] = await (async () => {\n${readFileSync(file, 'utf8')}\n})(); } catch (e) { all[${key}] = String((e && e.stack) || e); }`;
  })
  .join('\n')}
return all;
`,
);
