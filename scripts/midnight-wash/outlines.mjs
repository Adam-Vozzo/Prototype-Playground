// The outlines of every car in the mystery box, on one small sheet: ui/outlines.webp, and who's where on it, ui/outlines.json.
//   node scripts/midnight-wash/outlines.mjs      after the portraits (portraits.mjs runs it by itself); needs the dev server and Python with Pillow
// The box shows all of them at once, as shadows, so it mustn't fetch a full picture of each.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { URL_BASE, withPage } from './browser.mjs';

const ui = fileURLToPath(new URL('../../src/prototypes/midnight-wash/ui/', import.meta.url)), COLS = 5, W = 320, H = 207;
const { box, body } = await withPage({}, async (page) => {
  await page.route('**/outlines.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Outlines</title>' })); await page.goto(`${URL_BASE}outlines.html`);
  return page.evaluate(async () => { const at = '/src/prototypes/midnight-wash/', { CARS } = await import(at + 'run/cars.ts'), { STYLES } = await import(at + 'cars/looks.ts'); return { box: CARS.filter((c) => c.box).map((c) => c.id), body: Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [k, v.body])) }; });
});
const have = (n) => existsSync(`${ui}portraits/${n}.webp`) && `${ui}portraits/${n}.webp`, all = readdirSync(`${ui}portraits`);
// A car nobody has painted yet borrows whoever has the same body, the way the menus do.
const files = box.map((id) => have(`${id}-0`) || Object.keys(body).filter((k) => body[k] === body[id]).map((k) => have(`${k}-0`) || have(`rival-${k}`)).find(Boolean) || `${ui}portraits/${all.find((f) => f.startsWith('hachi-0'))}`);
execFileSync('python3', ['-c', `
import sys; from PIL import Image
out,cols,w,h,*fs=sys.argv[1:]; cols,w,h=int(cols),int(w),int(h); sheet=Image.new('L',(cols*w,-(-len(fs)//cols)*h))
for i,f in enumerate(fs): sheet.paste(Image.open(f).convert('RGBA').getchannel('A').resize((w,h),Image.LANCZOS).point(lambda a: max(0,min(255,(a-40)*255//150))),((i%cols)*w,(i//cols)*h))
o=Image.new('RGBA',sheet.size,(18,15,48,0)); o.putalpha(sheet); o.save(out,quality=40,alpha_quality=70,method=6,exact=False)`, `${ui}outlines.webp`, String(COLS), String(W), String(H), ...files]);
writeFileSync(`${ui}outlines.json`, JSON.stringify({ cols: COLS, w: W, h: H, cars: box })); console.log(`${box.length} outlines, ${Math.round(statSync(`${ui}outlines.webp`).size / 1000)} kB`);
