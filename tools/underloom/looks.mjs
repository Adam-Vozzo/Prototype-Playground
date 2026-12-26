#!/usr/bin/env node
/**
 * The same view in two dresses, for whoever has to choose the look of the game. looks.js says what each dress is, and holds the list of views.
 *
 *   node tools/underloom/looks.mjs --out docs/underloom/score/look                 heap, road and town, soft and loud, and one sheet
 *   node tools/underloom/looks.mjs --out /tmp/x --views gate,top --looks now,soft,loud
 *
 * A run of its own for every dress, one to three minutes each. Drawn at twice the size and halved, since the machine that draws here
 * can't smooth outlines and a player's can.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)),
  opt = { views: 'heap,road,town', looks: 'soft,loud' };
for (let i = 2; i < process.argv.length; i += 2) opt[process.argv[i].slice(2)] = process.argv[i + 1];
if (!opt.out) throw new Error('looks.mjs --out folder [--views heap,road,town] [--looks soft,loud]');
mkdirSync(opt.out, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'looks-')),
  made = [];
for (const look of opt.looks.split(',')) {
  const args = ['--room', 'reed.hook', '--size', '2560x1440', '--query', `draw=1&worker=0&look=${look}&views=${opt.views}`, '--script', join(here, 'looks.js')],
    text = await new Promise((done) => {
      const p = spawn(process.execPath, [join(here, 'shot.mjs'), ...args], { stdio: ['ignore', 'pipe', 'inherit'] }),
        got = [];
      p.stdout.on('data', (b) => got.push(b));
      p.on('close', () => done(Buffer.concat(got).toString()));
    });
  if (!text.includes('[{')) throw new Error(`nothing came back for ${look}`);
  for (const s of JSON.parse(text.slice(text.indexOf('[{')).trim().split('\n')[0])) {
    const f = join(tmp, `${s.name}-${look}.jpg`);
    writeFileSync(f, Buffer.from(s.url.split(',')[1], 'base64'));
    made.push({ f, view: s.name, look });
    console.log(`${s.name} ${look}: ${s.tris}k triangles standing`);
  }
}
writeFileSync(join(tmp, 'made.json'), JSON.stringify(made));
await new Promise((done, fail) =>
  spawn('python3', ['-c', `
import json,os,sys
from PIL import Image,ImageDraw,ImageFont
tmp,out=sys.argv[1:]; M=json.load(open(tmp+'/made.json'))
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
except Exception: F=None
names={'heap':'The Heap','road':'The Toll Road','town':'The town','gate':'The gate of the town','top':'The Heap, from its top'}
views=list(dict.fromkeys(m['view'] for m in M)); looks=list(dict.fromkeys(m['look'] for m in M))
def keep(im,f,most):
    q=88
    while True:
        im.save(f,quality=q,optimize=True)
        if os.path.getsize(f)<most or q<50: return
        q-=4
W,H,B=960,540,30; sheet=Image.new('RGB',(W*len(looks)+8*(len(looks)-1),(H+B)*len(views)),(18,17,16)); d=ImageDraw.Draw(sheet)
for m in M:
    im=Image.open(m['f']).convert('RGB').resize((1280,720),Image.LANCZOS); keep(im,f"{out}/{m['view']}-{m['look']}.jpg",245000)
    x,y=looks.index(m['look'])*(W+8),views.index(m['view'])*(H+B); sheet.paste(im.resize((W,H),Image.LANCZOS),(x,y+B)); d.text((x+8,y+5),f"{names.get(m['view'],m['view'])}, {m['look']}",font=F,fill=(226,220,206))
keep(sheet,out+'/side-by-side.jpg',900000)
`, tmp, opt.out], { stdio: 'inherit' }).on('close', (c) => (c ? fail(new Error('no sheet')) : done())),
);
rmSync(tmp, { recursive: true });
console.log('wrote', opt.out);
