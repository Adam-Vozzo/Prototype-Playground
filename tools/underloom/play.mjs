#!/usr/bin/env node
/**
 * A copy of the game for a person to play, and a notebook that writes itself while they do.
 *
 *   node tools/underloom/play.mjs                 builds the game as it is now and serves that copy: http://127.0.0.1:5190/#/underloom?debug=1&title=1
 *   node tools/underloom/play.mjs --from HEAD     the same of a commit, without what is only on the disk: for when others are at work in the checkout
 *   node tools/underloom/play.mjs --keep          serves the copy that is there already
 *   node tools/underloom/play.mjs --report [file] what the last game (or that one) says, room by room
 *
 * What is saved in the checkout meanwhile doesn't reach the copy: nobody's game reloads or changes under their hands. Nothing of this is in the
 * published site. The notebook (play-notes.js) goes into the page on its way out of here, and writes to out/play/notes/<when>.jsonl on this machine.
 */
import { execSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { root } from './browser.mjs';

const args = process.argv.slice(2),
  value = (k) => (args.includes(k) && !args[args.indexOf(k) + 1]?.startsWith('--') ? args[args.indexOf(k) + 1] : undefined),
  home = join(root, 'out', 'play'),
  site = join(home, 'site'),
  notes = join(home, 'notes'),
  port = +(value('--port') ?? 5190);
mkdirSync(notes, { recursive: true });

if (args.includes('--report')) {
  const file = value('--report') ?? readdirSync(notes).filter((f) => f.endsWith('.jsonl')).sort().map((f) => join(notes, f)).at(-1);
  if (!file) console.log('Nobody has played yet.');
  else console.log(report(readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)), file));
  process.exit(0);
}

if (!args.includes('--keep') || !existsSync(join(site, 'index.html'))) {
  let from = root;
  if (value('--from')) {
    // Inside the checkout, so that it finds node_modules above it.
    from = join(home, 'src');
    rmSync(from, { recursive: true, force: true });
    mkdirSync(from, { recursive: true });
    execSync(`git archive --format=tar -o "${join(home, 'src.tar')}" ${value('--from')}`, { cwd: root, stdio: 'inherit' });
    execSync('tar -xf ../src.tar', { cwd: from, stdio: 'inherit' });
  }
  execSync(`npx vite build --outDir "${site}" --emptyOutDir --logLevel error`, { cwd: from, stdio: 'inherit' });
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
createServer((q, a) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (q.method === 'POST' && path === '/note') {
    // Only from our own page: any other site open in the same browser could post here too.
    if (q.headers.origin && q.headers.origin !== `http://${q.headers.host}`) return a.writeHead(403).end();
    const parts = [];
    let size = 0;
    q.on('data', (d) => ((size += d.length) > 4e6 ? q.destroy() : parts.push(d)));
    q.on('end', () => {
      try {
        const { game, rows } = JSON.parse(Buffer.concat(parts).toString()),
          name = String(game).replace(/[^\w-]/g, '').slice(0, 40);
        for (const r of rows) {
          if (r.pic) {
            const pic = `${name}-${String(Math.round(r.t)).padStart(5, '0')}.jpg`;
            writeFileSync(join(notes, pic), Buffer.from(String(r.pic).split(',')[1] ?? '', 'base64'));
            r.pic = pic;
          }
          appendFileSync(join(notes, name + '.jsonl'), JSON.stringify(r) + '\n');
          if (r.k === 'mark' || r.k === 'error') console.log(`${name} ${JSON.stringify(r)}`);
        }
        a.writeHead(204).end();
      } catch {
        a.writeHead(400).end();
      }
    });
    return;
  }
  const file = path === '/play-notes.js' ? join(root, 'tools/underloom/play-notes.js') : normalize(join(site, path === '/' ? 'index.html' : path));
  if (path !== '/play-notes.js' && !file.startsWith(site + sep)) return a.writeHead(403).end();
  if (!existsSync(file)) return a.writeHead(404).end();
  let body = readFileSync(file);
  if (path === '/') body = body.toString().replace('</head>', '<script type="module" src="/play-notes.js"></script></head>');
  a.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
}).listen(port, '127.0.0.1', () => console.log(`Play: http://127.0.0.1:${port}/#/underloom?debug=1&title=1`));

/* ---------- reading it back ---------- */

function report(rows, file) {
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`,
    out = [`# ${file}`, ''],
    seen = rows.filter((r) => r.k === 'at');
  // One line a stay, not a room: coming back is worth knowing.
  const stays = [];
  for (const r of seen) {
    const s = stays.at(-1);
    if (s?.room === r.room) s.rows.push(r);
    else stays.push({ room: r.room, rows: [r] });
  }
  for (const s of stays) {
    const a = s.rows[0],
      b = s.rows.at(-1),
      inside = rows.filter((r) => r.t >= a.t && r.t <= b.t + 1),
      hands = s.rows.filter((r) => !r.held);
    out.push(`## ${s.room}  ${clock(a.t)} to ${clock(b.t)}, ${Math.round(b.t - a.t)} s`);
    const fps = hands.map((r) => r.fps).filter(Boolean).sort((p, q) => p - q);
    if (fps.length) out.push(`- pictures a second: middle ${fps[fps.length >> 1]}, low ${fps[Math.floor(fps.length * 0.05)]}; longest wait ${Math.max(...s.rows.map((r) => r.worst))} ms`);
    // Standing and turning the head is looking. Standing and not turning it is thinking, reading, or gone for tea.
    let run = [];
    const shut = () => {
      const long = run.length ? run.at(-1).t - run[0].t : 0;
      if (long >= 2.5) {
        const turned = run.reduce((n, r) => n + r.turned, 0);
        out.push(`- ${clock(run[0].t)} stood ${long.toFixed(0)} s at ${run[0].pos.join(', ')}, ${turned > 0.35 ? `looking round (${Math.round((turned * 180) / Math.PI)}°)` : 'quite still'}, facing ${run.at(-1).yaw}`);
      }
      run = [];
    };
    for (const r of hands) r.moved < 0.25 ? run.push(r) : shut();
    shut();
    // Ground gone over again: metres walked against new squares of 3 m trodden, half a minute at a time.
    const been = new Set();
    let walked = 0,
      fresh = 0,
      from = a.t;
    for (const r of hands) {
      walked += r.moved;
      const sq = r.pos.map((n) => Math.round(n / 3)).join();
      if (!been.has(sq)) been.add(sq), fresh++;
      if (r.t - from < 30) continue;
      if (walked > 40 && fresh < 6) out.push(`- ${clock(from)} to ${clock(r.t)} walked ${Math.round(walked)} m and saw almost nothing new: lost, or playing?`);
      walked = fresh = 0;
      from = r.t;
    }
    for (const r of inside) {
      if (r.k === 'mark') out.push(`- **${clock(r.t)} THEY SAID: ${r.what}** at ${r.pos.join(', ')}${r.pic ? ` (${r.pic})` : ''}`);
      if (r.k === 'error') out.push(`- ${clock(r.t)} ERROR ${r.what}`);
      if (r.k === 'on') out.push(`- ${clock(r.t)} ${r.what}`);
      if (r.k === 'mouse') out.push(`- ${clock(r.t)} the mouse is ${r.what}`);
    }
    out.push('');
  }
  return out.join('\n');
}
