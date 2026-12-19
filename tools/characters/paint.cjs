// Run with Node and playwright-core (Chrome) to regenerate the packed artwork.
const { chromium } = require('playwright-core'),
  fs = require('node:fs');
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await b.newPage();
    for (const id of ['Lumi', 'Vesper', 'Shell']) {
      const { open, atlas } = await page.evaluate((id) => {
        const c = document.createElement('canvas'),
          p = c.getContext('2d');
        c.width = 2048;
        c.height = 1024;
        p.translate(1024, 0);
        p.scale(2, 2);
        // Move the eyelid contours over a stationary iris. Keep the Bézier
        // segments in matching order on the open and closed contours.
        let closure = 0;
        function lid(open, shut) {
          if (!closure) return open;
          const coords = /[\d.]+/g;
          const end = shut.match(coords);
          let i = 0;
          return open.replace(coords, (v) => Number(v) * (1 - closure) + closure * end[i++]);
        }
        function path(color, d) {
          p.fillStyle = color;
          p.fill(new Path2D(d));
        }
        function dot(color, x, y, w, h = w, a = 0) {
          p.fillStyle = color;
          p.beginPath();
          p.ellipse(x, y, w, h, a, 0, Math.PI * 2);
          p.fill();
        }
        function mirror(f) {
          for (let s of [-1, 1]) {
            p.save();
            p.scale(s, 1);
            f(s);
            p.restore();
          }
        }
        function paintVesper() {
          const ink = '#09151c';
          const g = p.createLinearGradient(0, 60, 0, 498);
          g.addColorStop(0, '#947c89');
          g.addColorStop(0.45, '#f5d9d4');
          g.addColorStop(1, '#e8bcbc');
          p.fillStyle = g;
          p.fillRect(-512, 0, 1024, 512);
          mirror(() => {
            const cheek = p.createRadialGradient(124, 329, 0, 124, 329, 67);
            cheek.addColorStop(0, '#bb596439');
            cheek.addColorStop(1, '#e9998f00');
            dot(cheek, 124, 329, 68, 31);
            path(ink, lid(
              'M43 216Q79 183 117 186L133 193Q79 191 43 216 M41 248Q96 208 142 220L168 185 164 216 186 213 168 236 182 254 165 254 163 286 142 278 147 318 126 295 118 329 106 301 85 317 83 295 62 309 62 291 43 297 46 280 33 281Z',
              'M43 216Q79 183 117 186L133 193Q79 191 43 216 M41 254Q96 280 142 251L168 225 164 246 185 237 167 261 182 272 160 273 164 291 141 281 144 307 124 290 118 314 105 292 85 304 83 285 62 293 62 277 43 281 46 268 33 268Z',
            ));
            path(ink, lid(
              'M47 270L32 290 57 287 68 298 75 280 105 300 137 312 137 262Z',
              'M47 263L34 273 57 273 68 284 75 275 105 284 137 288 137 266Z',
            ));
            const eye = new Path2D(lid(
              'M42 250Q91 218 120 240Q143 258 124 285Q110 302 49 269Z',
              'M46 261Q83 280 124 270Q124 270 124 270Q83 280 46 261Z',
            ));
            p.fillStyle = '#ffe7e7';
            p.fill(eye);
            p.save();
            p.clip(eye);
            const x = 87,
              y = 250;
            const iris = p.createLinearGradient(0, 223, 0, 294);
            iris.addColorStop(0, ink);
            iris.addColorStop(0.55, '#aa1231');
            iris.addColorStop(1, '#f5304f');
            dot(ink, x, y, 23, 24);
            dot(iris, x, y, 19, 20);
            dot(ink, x, y - 5, 10, 11);
            dot('#ffd5ba', x - 7, y - 7, 5, 4);
            dot('#fff7e6', x + 13, y + 20, 3, 4);
            p.restore();
            path(ink, lid(
              'M32 245Q59 209 127 211Q142 212 158 185Q161 213 148 232Q80 215 32 245',
              'M32 250Q76 275 127 254Q145 246 158 231Q159 253 148 264Q80 288 32 250',
            ));
          });
          path('#503a44', 'M-17 317L-10 277 -2 326Z M-20 392Q-8 366 11 380L-4 379Z');
          path('#f7d4c7', 'M-12 315L-10 294 -5 319Z');
        }
        function paintShell() {
          const green = '#bedb5e',
            dark = '#171817',
            gray = '#414342',
            light = '#fffef5';
          p.fillStyle = '#303037';
          p.fillRect(-512, 0, 1024, 512);
          mirror(() => {
            path(green, 'M-1 0H230L219 193Q85 190 41 245L28 291H-1Z');
            path(gray, 'M31 240Q66 200 185 192L180 373 136 432 52 463Z');
            path(gray, 'M49 106Q55 49 95 12Q190 44 188 159Q185 179 92 164Q41 154 49 106');
            path(dark, 'M50 122Q95 67 123 85Q151 99 87 163Q49 156 50 122');
            dot(light, 103, 108, 14, 17, 0.55);
            path(dark, 'M36 230Q54 210 91 208Q151 298 105 308Q66 318 36 230');
            dot(light, 89, 272, 17, 14, 0.37);
            path(dark, 'M87 320L98 307 145 341 181 351 177 368 137 354Z');
            dot('#354126', 27, 143, 7.5, 10, 0.3);
            dot('#354126', 28, 195, 7.5, 10, -0.4);
          });
          dot('#354126', 0, 170, 9);
          path(gray, 'M-30 287H30V419H-30Z');
          for (let i = 0; i < 3; i++) {
            p.fillStyle = i === 1 ? '#f66a40' : light;
            p.beginPath();
            p.roundRect(-11, 303 + i * 37, 22, 24, i === 1 ? 12 : 4);
            p.fill();
          }
        }
        function paintLumi() {
          const ink = '#281e28';
          const g = p.createLinearGradient(0, 60, 0, 498);
          g.addColorStop(0, '#c399ad');
          g.addColorStop(0.45, '#ffffef');
          g.addColorStop(1, '#fffff3');
          p.fillStyle = g;
          p.fillRect(-512, 0, 1024, 512);
          mirror((s) => {
            p.translate(s < 0 ? -10 : 13, s < 0 ? 5 : 7);
            const cheek = p.createRadialGradient(124, 329, 0, 124, 329, 67);
            cheek.addColorStop(0, '#efa08209');
            cheek.addColorStop(1, '#e9998f00');
            dot(cheek, 124, 329, 68, 31);
            if (s > 0) {
              path('#d8bdcb', 'M-14 0H265V308L162 291 115 261 67 265 1 248 -8 216Z');
              path('#d6bec9', 'M-21 421Q115 421 179 341L291 288V520H-21Z');
            } else {
              path('#d9c2cf', 'M0 0H300V256L213 258 184 216 90 194 0 220Z');
              path('#ddc3cd', 'M-5 425Q114 419 186 362L300 298V520H-5Z');
            }
            path(s < 0 ? '#777669' : '#5c5360', 'M25 163Q113 123 157 159L148 184Q115 151 28 192Z');
            const eye = new Path2D(lid(
              'M35 235Q82 209 154 225Q127 290 91 289Q68 292 35 235Z',
              'M35 251Q90 292 154 254Q122 273 92.25 272.25Q62.5 271.5 35 251Z',
            ));
            p.fillStyle = '#ffe6a5';
            p.fill(eye);
            p.save();
            p.clip(eye);
            const x = 98, y = 251;
            const iris = p.createLinearGradient(0, 223, 0, 294);
            iris.addColorStop(0, ink);
            iris.addColorStop(0.55, '#bb8c52');
            iris.addColorStop(1, '#fff598');
            dot('#ffd784', x + 8, y - 8, 57, 56);
            dot(ink, x, y, 37, 40);
            dot(iris, x, y, 35, 39);
            dot(ink, x, y - 5, 26, 35);
            dot(s < 0 ? '#ffffff' : '#d8c9ee', x - 6, y + 4, 13, 18);
            dot('#fff7e6', x + 13, y + 20, 1, 1);
            p.restore();
            path(ink, lid(
              'M33 234Q93 191 184 225L174 231 163 227 176 239 160 233 166 242 150 233Q96 211 33 239',
              'M33 248Q93 284 184 238L176 252 163 254 177 258 159 263 169 269 150 267Q96 301 33 252',
            ));
            for (let i = 0; i < 3; i++) dot(ink, 91 + i * 20, 300 - i * i * 2, 2.1, 3.2);
          });
          path('#e4bca0', 'M-40 374Q-43 364 -26 365Q1 364 -3 373Q-20 370 -40 374Z');
        }
        const paint = id === 'Shell' ? paintShell : id === 'Vesper' ? paintVesper : paintLumi;
        paint();
        const open = c.toDataURL().split(',')[1];
        if (id === 'Shell') return { open };
        const strip = document.createElement('canvas');
        const w = 432, h = 176;
        strip.width = 3 * w;
        strip.height = 4 * h;
        const ctx = strip.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        for (let i = 0; i < 12; i++) {
          closure = (i + 1) / 12;
          paint();
          ctx.drawImage(c, 296 * 2, 168 * 2, w * 2, h * 2, (i % 3) * w, Math.floor(i / 3) * h, w, h);
        }
        return { open, atlas: strip.toDataURL().split(',')[1] };
      }, id);
      if (!process.argv.includes('--blink-only'))
        fs.writeFileSync(__dirname + '/' + id + '.png', Buffer.from(open, 'base64'));
      if (atlas) {
        const target = __dirname + '/../../src/prototypes/characters/' + id + '.blink.png';
        fs.writeFileSync(target, Buffer.from(atlas, 'base64'));
      }
    }
  } finally {
    await b.close();
  }
})();
