import type { Place } from '../navigation.ts';

/** Small screen-printed travel posters. The left third stays dark for the
 * driver's directions. The designs share the view across the harbour. */
export function marquee(canvas: HTMLCanvasElement, place: Place) {
  const c = canvas.getContext('2d')!;
  c.setTransform(2, 0, 0, 2, 0, 0);
  const black = '#090f20', coral = '#ff7653', ice = '#8cf9da', cream = '#ffe5a8';
  const fill = (ink: string, d: string) => { c.fillStyle = ink; c.fill(new Path2D(d)); };
  const line = (ink: string, width: number, d: string) => {
    c.lineWidth = width; c.strokeStyle = ink; c.stroke(new Path2D(d));
  };
  // Repeat the number boards a driver will meet at the door or pump.
  function board(number: string, x: number, y: number, light: string) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#093444'; c.fillRect(-14, -10, 28, 20);
    c.strokeStyle = light; c.lineWidth = 1.3; c.strokeRect(-13, -9, 26, 18);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 16px Arial, sans-serif'; c.fillStyle = light;
    c.fillText(number, 0, 1, 22);
    c.restore();
  }
  let seed = place.id + 84;
  const dice = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const { kind } = place;
  const sky = c.createLinearGradient(0, 0, 0, 90);
  sky.addColorStop(0, '#141c40'); sky.addColorStop(.45, '#765374');
  sky.addColorStop(.8, '#ff935c'); sky.addColorStop(1, '#342a4f');
  c.fillStyle = sky; c.fillRect(0, 0, 360, 112);
  c.fillStyle = cream;
  c.beginPath(); c.arc(288, 38, 25, 0, 2 * Math.PI); c.fill();
  fill('#dd836f', 'M252 37L331 31L319 35ZM271 49L354 43L361 50ZM197 23L307 31L188 28Z');
  for (let x = 108; x < 360; ) {
    const w = Math.floor(5 + dice() * 17), y = Math.floor(33 + dice() * 35);
    c.fillStyle = dice() < .4 ? '#4a385a' : '#252344';
    c.fillRect(x, y, w, 78 - y); c.fillRect(x + 2, y - 4, w / 3, 6);
    for (let v = y + 3; v < 76; v += 4) for (let u = x + 2; u < x + w - 2; u += 4) {
      c.fillStyle = dice() < .15 ? cream : '#c2828f66';
      c.fillRect(u, v, 2.1, 1.2);
    }
    x += w + 1;
  }
  fill('#122038', 'M0 74H360V112H0Z');
  for (let i = 0; i < 52; i++) {
    c.fillStyle = i % 7 ? '#66536b' : '#ffac7d';
    c.fillRect(195 + 165 * dice(), 77 + 33 * dice(), dice() * 20 + 2, .85);
  }
  if (kind === 'vista' || kind === 'meet') {
    line(black, 4, 'M115 81L360 49M214 90L232 26L245 83M307 67L328 3L350 68M321 23H334');
    line(cream, 1.1, 'M120 78L360 46');
    for (let i = 0; i < 4; i++) {
      line(black, .95, 'M' + (239 + 16 * i) + ' 63L328 ' + (6 + 6 * i) + 'L' + (373 - i * 6) + ' 48');
      line(black, .9, 'M' + (181 + i * 8) + ' 71L232 ' + (27 + 5 * i) + 'L' + (276 - i * 8) + ' 60');
    }
    fill(coral, 'M326 0H330V4H326ZM230 22H234V26H230Z');
  }
  if (kind === 'meet') {
    // Look out through the lit arcade towards the suspension bridge.
    fill(black, 'M204 0H360V76H347V14L221 37Z');
    fill('#145064', 'M219 21L357 0V12L222 34Z');
    line(ice, 2, 'M236 34L279 27M296 24L348 15V59');
    board('07', 326, 24, '#ffc366');
    fill(black, 'M85 106L239 85L245 76L263 73L278 62L312 61L329 71L351 74L356 95L335 99L308 97L232 109Z');
    fill('#5c5174', 'M245 77L278 62L312 61L329 71L351 74L307 74L289 78Z');
    fill(black, 'M259 74L279 64L285 64L278 72ZM283 72L289 64L310 63L323 70Z');
    line('#eba690', 1.7, 'M247 77L288 78L308 74L351 74M255 86L302 79');
    line(coral, 4, 'M305 82L323 80M333 80L350 80');
    line('#ffe5b1', 1, 'M305 81L323 79M333 79L350 79');
    fill(cream, 'M323 85H334V91H323Z');
    fill('#ad493f', 'M288 108L321 98L312 109ZM326 102L353 98L350 105Z');
  } else if (kind === 'sprint' || kind === 'toll') {
    fill(black, 'M30 112L260 65L285 64L360 81V112Z');
    fill('#2b3149', 'M107 112L262 66H280L360 86V112Z');
    line('#ffc977', 1.4, 'M139 112L267 66M358 104L279 66');
    line(cream, 1.8, 'M255 112L267 82M271 74L273 68M302 112L283 79');
    line('#f95144', 3, 'M359 104Q296 74 276 72M345 107L286 77');
    line(black, 4, 'M213 85V41L322 26V81M216 47L322 32');
    if (kind === 'toll') {
      fill('#131e36', 'M209 35L339 17L351 28L211 49ZM232 48L239 47V76H232ZM307 37L314 36V77H307Z');
      line(ice, 3, 'M247 50L268 47M281 46L302 43M336 39L348 37');
      line(cream, 2, 'M217 44L345 26');
    } else {
      for (let i = 0; i < 16; i++) for (let j = 0; j < 3; j++) {
        c.fillStyle = (i + j) % 2 ? black : cream;
        c.fillRect(221 + i * 6, 23 - i * .8 + j * 6, 6.3, 6.3);
      }
    }
  } else if (kind === 'fuel') {
    // A lamp-lit forecourt. The petrol-blue fascia is repeated on the pins.
    const neon = '#98efff';
    fill('#18233a', 'M128 112L241 81L360 74V112Z');
    fill('#296079', 'M198 112L250 83L308 81L261 112ZM279 112L317 84L330 83L311 112Z');
    line('#75d9ef', 1, 'M178 110L233 95M229 109L267 96M311 108L320 97');
    fill('#19253e', 'M163 51L329 15L360 25L360 44L228 61Z');
    fill('#306382', 'M169 53L324 30L360 38L360 44L228 61Z');
    line(neon, 4, 'M164 45L329 12L363 21M164 52L329 20L363 29');
    line('#f8ffff', 2, 'M205 54L231 50M270 42L313 35M330 34L355 39');
    line(black, 8, 'M238 55V87M306 39V91');
    line(neon, 1.6, 'M242 55V87M310 39V91');
    board('02', 312, 47, neon);
    for (const x of [248, 307]) {
      c.save();
      c.translate(x, x === 248 ? 84 : 92);
      if (x === 248) c.scale(.72, .72);
      fill(black, 'M-16 2H31L36 8H-26ZM-5 4V-30H15V4Z');
      fill('#348bab', 'M-4 0V-26H13V0Z');
      fill(neon, 'M-5 -32H14V-19H-5ZM-5 -3H13V0H-5Z');
      fill(black, 'M-2 -29H11V-23H-2Z');
      line('#0a1021', 3, 'M13 -16C24 -16 15 -3 23 -4Q26 -4 26 -10V-27L19 -33');
      line(cream, 1.4, 'M23 -29L25 -25V-20');
      c.restore();
    }
  } else if (kind === 'rest' || kind === 'garage') {
    fill('#0e1629', 'M158 72L248 20L342 28L366 53V108L202 96Z');
    fill('#182340', 'M229 43L340 49V101L229 95Z');
    line(coral, 4, 'M211 43L248 20L344 28');
    line(cream, 2, 'M216 50L340 56');
    if (kind === 'rest') {
      c.fillStyle = '#f3bc78';
      for (let i = 0; i < 3; i++) c.fillRect(240 + i * 32, 60 + i, 29, 30);
      line('#6c373e', 2, 'M239 72L336 76M256 62V90M317 63V90');
      for (let i = 0; i < 6; i++) {
        c.beginPath(); c.ellipse(250 + i * 14, 55 + i, 5, 8, 0, 0, 2 * Math.PI);
        c.fillStyle = coral; c.fill();
      }
    } else {
      // Raised shutter, work lights receding into the bay, apron outside.
      fill(black, 'M237 56L321 60V95L237 91Z');
      fill('#294451', 'M237 56L321 60L292 73H256Z');
      fill('#266072', 'M256 82L292 83L354 112H189Z');
      line('#c0fff1', 2, 'M246 60L308 63M253 65L298 67M260 70L289 71');
      line(coral, 3, 'M237 91V56M321 60V95M261 78H272');
      line(cream, 1.5, 'M242 85V64M316 68V89M224 110L265 84M329 110L285 85');
      line(ice, 1.5, 'M252 99L282 100M239 106L290 108');
      board('06', 300, 41, cream);
    }
  }
}
