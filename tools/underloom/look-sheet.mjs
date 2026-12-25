#!/usr/bin/env node
/**
 * Judge how Underloom looks: frames from every area with their light measured against the targets in
 * docs/underloom/research-art.md, and one sheet of every painted texture.
 *
 *   node tools/underloom/look-sheet.mjs --out out/look                   writes look-selvage.png, look-sampler.png, look-textures.png
 *   node tools/underloom/look-sheet.mjs --out out/look --only textures   (or selvage, sampler)
 *   node tools/underloom/look-sheet.mjs --out out/look --ref my-refs   puts your own reference frames (jpg, png) under ours
 *
 * Numbers: L is luma 0..255 at the 2nd, 50th and 98th percentile; `sat` the median saturation; `hot` the share of pixels
 * both strong and bright. A * marks one outside the target for foggy exteriors; near walls and shade run darker. Reference frames are only read, never saved into the repo.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!args.out) throw new Error('--out <path without extension> is needed');
const here = dirname(fileURLToPath(import.meta.url)),
  look = '/src/prototypes/underloom/look/';

/** Camera, target. Places a player really stands, plus one from above. */
const views = {
  selvage: ['0,1.9,14>0,2.2,0', '4,1.7,8>14,2.4,2', '-6,2,4>-14,3,-8', '0,14,30>0,4,-20', '8,2,-6>-2,2.5,-22', '-14,5,4>0,2,0'],
  sampler: ['0,2.2,48>0,2,20', '10,8,40>0,2,0', '30,4,24>36,-1,4', '-30,14,30>0,4,-20', '0,2,20>0,3,-30', '-20,2.5,0>-50,4,-6'],
};
const refs = args.ref
  ? readdirSync(args.ref)
      .filter((f) => /\.(jpe?g|png)$/i.test(f))
      .slice(0, 9)
      .map((f) => `data:image/${extname(f) === '.png' ? 'png' : 'jpeg'};base64,${readFileSync(join(args.ref, f)).toString('base64')}`)
  : [];

const frames = (list) => /* js */ `
  const W = 640, H = 360, B = 26, cols = 3, list = ${JSON.stringify(list)}, refs = ${JSON.stringify(refs)};
  const sheet = document.createElement('canvas');
  sheet.width = W * cols;
  sheet.height = (H + B) * (Math.ceil(list.length / cols) + Math.ceil(refs.length / cols));
  const c = sheet.getContext('2d', { willReadFrequently: true }), told = [];
  c.fillStyle = '#111';
  c.fillRect(0, 0, sheet.width, sheet.height);
  const put = (i, image, name) => {
    const x = (i % cols) * W, y = Math.floor(i / cols) * (H + B);
    c.drawImage(image, x, y, W, H);
    const d = c.getImageData(x, y, W, H).data, L = [], S = [];
    let hot = 0;
    for (let k = 0; k < d.length; k += 4) {
      const l = d[k] * .299 + d[k + 1] * .587 + d[k + 2] * .114, hi = Math.max(d[k], d[k + 1], d[k + 2]), s = hi ? (hi - Math.min(d[k], d[k + 1], d[k + 2])) / hi : 0;
      L.push(l);
      S.push(s);
      if (s > .5 && l > 40) hot++;
    }
    L.sort((a, b) => a - b);
    S.sort((a, b) => a - b);
    const at = (a, p) => a[Math.floor((a.length - 1) * p)], mark = (v, a, b, n = 0) => v.toFixed(n) + (v < a || v > b ? '*' : '');
    const text = name + '   L ' + mark(at(L, .02), 27, 55) + ' / ' + mark(at(L, .5), 63, 148) + ' / ' + mark(at(L, .98), 171, 235) +
      '   sat ' + mark(at(S, .5), .1, .31, 2) + '   hot ' + mark(hot / L.length * 100, 0, 3, 1) + '%';
    c.fillStyle = '#ddd';
    c.font = '14px monospace';
    c.fillText(text, x + 8, y + H + 18);
    told.push(text);
  };
  g.run(0.6);
  for (const [i, v] of list.entries()) {
    const [cam, to] = v.split('>').map((s) => s.split(',').map(Number));
    g.camera.position.set(...cam);
    g.camera.lookAt(...to);
    g.camera.updateMatrixWorld();
    g.draw();
    put(i, g.renderer.domElement, v);
  }
  for (const [i, src] of refs.entries()) {
    const im = new Image();
    im.src = src;
    await im.decode();
    put(Math.ceil(list.length / cols) * cols + i, im, 'reference');
  }
  // Count at the driver, so every pass is in: scene, bloom, grade, interface.
  const gl = g.renderer.getContext(), most = [0, 0];
  let now = [0, 0];
  for (const [k, many] of [['drawElements', 1], ['drawArrays', 1], ['drawElementsInstanced', 4]]) {
    const real = gl[k];
    gl[k] = function (...a) {
      now[0]++;
      now[1] += ((k === 'drawArrays' ? a[2] : a[1]) / 3) * (many === 4 ? a[4] : 1);
      return real.apply(this, a);
    };
  }
  for (const v of list) {
    const [cam, to] = v.split('>').map((s) => s.split(',').map(Number));
    g.camera.position.set(...cam);
    g.camera.lookAt(...to);
    g.camera.updateMatrixWorld();
    now = [0, 0];
    g.draw();
    if (now[0] > most[0]) most[0] = now[0];
    if (now[1] > most[1]) most[1] = now[1];
  }
  g.renderer.domElement.toDataURL = () => HTMLCanvasElement.prototype.toDataURL.call(sheet);
  return told.join('\\n') + '\\nheaviest view: ' + most[0] + ' draw calls, ' + Math.round(most[1]) + ' triangles; ' + g.renderer.info.memory.textures + ' textures in memory';`;

const textures = /* js */ `
  const { texture, textureNames, metres } = await import('${look}paint.ts');
  const S = 236, B = 20, cols = 8, names = textureNames();
  const sheet = document.createElement('canvas');
  sheet.width = S * cols;
  sheet.height = (S + B) * Math.ceil(names.length / cols);
  const c = sheet.getContext('2d'), told = [];
  c.fillStyle = '#3a3f46';
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.imageSmoothingEnabled = false;
  let bytes = 0;
  names.forEach((name, i) => {
    const t0 = performance.now(), image = texture(name).image, ms = performance.now() - t0, { width, height } = image;
    // Most are texels in an array, bottom row first; the areas' own signs and posters are canvases.
    const flat = !image.data, data = image.data ?? image.getContext('2d').getImageData(0, 0, width, height).data;
    bytes += width * height * 4 * 4 / 3;
    const one = document.createElement('canvas');
    one.width = width;
    one.height = height;
    const px = one.getContext('2d'), im = px.createImageData(width, height);
    let n = 0, a = 0, q = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const s = ((flat ? y : height - 1 - y) * width + x) * 4, d = (y * width + x) * 4;
      for (let k = 0; k < 4; k++) im.data[d + k] = data[s + k];
      if (data[s + 3] < 128) continue;
      const l = data[s] * .299 + data[s + 1] * .587 + data[s + 2] * .114;
      n++; a += l; q += l * l;
    }
    px.putImageData(im, 0, 0);
    // Twice over each way, so a bad seam shows.
    const k = S / Math.max(width, height) / (metres[name] ? 1.5 : 1), x0 = (i % cols) * S, y0 = Math.floor(i / cols) * (S + B);
    c.save();
    c.beginPath();
    c.rect(x0 + 2, y0 + 2, S - 4, S - 4);
    c.clip();
    for (let v = 0; v < (metres[name] ? 3 : 1); v++) for (let u = 0; u < (metres[name] ? 3 : 1); u++) c.drawImage(one, x0 + u * width * k, y0 + v * height * k, width * k, height * k);
    c.restore();
    const text = name + ' ' + width + 'x' + height + (n ? ' L' + Math.round(a / n) + ' ±' + Math.sqrt(q / n - (a / n) ** 2).toFixed(0) : ' empty') + ' ' + ms.toFixed(0) + 'ms';
    c.fillStyle = '#ddd';
    c.font = '12px monospace';
    c.fillText(text, x0 + 4, y0 + S + 14);
    told.push(text);
  });
  g.renderer.domElement.toDataURL = () => HTMLCanvasElement.prototype.toDataURL.call(sheet);
  return told.join('\\n') + '\\n' + names.length + ' textures, ' + (bytes / 1048576).toFixed(1) + ' MB with mips if all were used';`;

const dir = mkdtempSync(join(tmpdir(), 'look-'));
try {
  for (const what of args.only ? args.only.split(',') : ['selvage', 'sampler', 'textures']) {
    const file = join(dir, what + '.js');
    writeFileSync(file, what === 'textures' ? textures : frames(views[what]));
    const area = what === 'sampler' ? 'sampler' : 'selvage';
    execFileSync(process.execPath, [join(here, 'shot.mjs'), '--area', area, '--script', file, '--out', `${args.out}-${what}.png`], { stdio: ['ignore', 'inherit', 'inherit'] });
  }
} finally {
  rmSync(dir, { recursive: true });
}
