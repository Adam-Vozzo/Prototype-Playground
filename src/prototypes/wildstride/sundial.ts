import { dayLength } from './pinewatch';

// A single revolution from dawn to dawn. Noon sits at the top of the bezel.
export function makeSundial() {
  const element = document.createElement('canvas');
  element.className = 'ws-sundial';
  element.width = element.height = 192;
  element.setAttribute('role', 'img');
  const c = element.getContext('2d')!;
  c.setTransform(3, 0, 0, 3, 96, 96);
  const turn = Math.PI * 2;
  const ink = '#221e27';
  const brass = '#f4c781';

  function disk(x: number, y: number, radius: number, fill: string | CanvasGradient) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, radius, 0, turn);
    c.fill();
  }
  function shape(fill: string, ...xy: number[]) {
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
    c.closePath();
    c.fill();
  }

  const metal = c.createLinearGradient(-8, -31, 8, 31);
  metal.addColorStop(0, '#ffedbb');
  metal.addColorStop(0.4, '#b88149');
  metal.addColorStop(0.66, '#fed18c');
  metal.addColorStop(1, '#93613a');
  function bezel() {
    disk(0, 0, 31, ink);
    disk(0, 0, 29.8, metal);
    disk(0, 0, 28.3, '#332933');
    disk(0, 0, 23.8, '#ba905d');
    disk(0, 0, 23, ink);
    c.save();
    for (let i = 0; i < 24; i++) {
      if (i % 6 === 0) shape(brass, 0, -28.6, 2.2, -26, 0, -23.6, -2.2, -26);
      else {
        c.fillStyle = i < 6 || i > 18 ? brass : '#bac4db';
        c.fillRect(-0.65, -27.5, 1.3, i % 3 === 0 ? 3.1 : 1.9);
      }
      c.rotate(turn / 24);
    }
    c.restore();
  }

  function landscape() {
    shape('#7c8093', -24, 3, -13, -1, -7, 5, 1, -2, 8, 5, 15, 0, 24, 4, 24, 24, -24, 24);
    shape('#f6e4ce', -5, 3, 1, -2, 5, 2, 2, 1, 0, 2, -1, 1);
    shape('#43536a', -24, 6, -10, 0, -1, 9, 10, 2, 24, 8, 24, 24, -24, 24);
    shape('#cad2db', -15, 2, -10, 0, -5, 5, -10, 2, -11, 3);
    shape('#25293a', -24, 7, -12, 9, 3, 15, 16, 8, 24, 7, 24, 24, -24, 24);
    for (const [x, y, height] of [
      [-17, -2, 13],
      [-12, 4, 9],
      [-6, 8, 6],
      [8, 6, 9],
      [14, -3, 15],
      [18, 2, 9],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(height / 10, height / 10);
      shape(
        '#202333',
        0,
        0,
        2.3,
        5,
        1.2,
        5,
        3.6,
        9,
        0.7,
        9,
        0.7,
        11,
        -0.7,
        11,
        -0.7,
        9,
        -3.6,
        9,
        -1.2,
        5,
        -2.3,
        5,
      );
      c.restore();
    }
  }

  function sky(phase: number) {
    const dusk = Math.min(1, Math.max(0, (phase - 0.4) / 0.16, 1 - phase / 0.13));
    const night = Math.min(1, Math.max(0, (phase - 0.56) / 0.1), Math.max(0, (0.91 - phase) / 0.11));
    function wash(top: string, bottom: string, opacity: number) {
      const gradient = c.createLinearGradient(0, -22, 0, 6);
      gradient.addColorStop(0, top);
      gradient.addColorStop(1, bottom);
      c.globalAlpha = opacity;
      c.fillStyle = gradient;
      c.fillRect(-23, -23, 46, 46);
    }
    wash('#416388', '#b9dae1', 1);
    wash('#88576c', '#ffb46a', dusk);
    wash('#201e45', '#466591', night);
    if (night > 0) {
      c.fillStyle = '#f1f5ff';
      for (const [x, y] of [
        [-15, -8],
        [-9, -14],
        [1, -18],
        [11, -12],
        [16, -5],
        [-6, -6],
        [6, -4],
      ]) {
        c.fillRect(x, y, 1.3, 1.3);
      }
    }

    // The two arcs overlap at twilight so one light sets as the other rises.
    for (const moon of [false, true]) {
      const a = Math.PI * (moon ? (phase - 0.57) / 0.39 : ((phase + 0.05) % 1) / 0.67);
      if (a > Math.PI + 0.3 || a < -0.3) continue;
      const x = -13 * Math.cos(a);
      const y = 2 - 13 * Math.sin(a);
      const glow = c.createRadialGradient(x, y, 4, x, y, 11);
      glow.addColorStop(0, moon ? '#aee4ff94' : '#ffd26eec');
      glow.addColorStop(1, '#ffe49f00');
      c.globalAlpha = moon ? night : 1 - night;
      disk(x, y, 11, glow);
      if (moon) {
        c.beginPath();
        c.arc(x, y, 5.8, -1.86, 0.29, true);
        c.arc(x + 2.7, y - 2.7, 5.19, 0.99, 3.72);
        c.fillStyle = '#fff7d4';
        c.fill();
      } else {
        disk(x, y, 5.1, '#fff7c2');
        for (let i = 0; i < 8; i++) {
          c.save();
          c.translate(x, y);
          c.rotate((turn * i) / 8);
          shape('#fff1a5', -1, -6.3, 0, -9, 1, -6.3);
          c.restore();
        }
      }
    }
    c.globalAlpha = 1;
    landscape();
  }

  let previous = -1;
  function update(elapsed: number) {
    const minute = Math.floor(((elapsed % dayLength) * 1440) / dayLength);
    if (minute === previous) return;
    previous = minute;
    const phase = minute / 1440;
    const time = (minute + 360) % 1440;
    const digits = (n: number) => String(n).padStart(2, '0');
    element.title = `${digits(Math.floor(time / 60))}:${digits(time % 60)}`;
    element.setAttribute('aria-label', 'Time of day ' + element.title);

    c.clearRect(-32, -32, 64, 64);
    bezel();
    c.save();
    c.beginPath();
    c.arc(0, 0, 22, 0, turn);
    c.clip();
    sky(phase);
    c.restore();
    c.save();
    c.rotate(turn * (phase - 0.25));
    shape(ink, -5, -31, 5, -31, 0, -18);
    shape('#fff1ad', -3.6, -30, 3.6, -30, 0, -21);
    shape('#e07839', 0, -29, 2.5, -29, 0, -22);
    c.restore();
  }
  update(0);
  return { element, update };
}
