import { h } from '../../lib/dom';

// A little shore drawn on a fixed pixel grid, with open space for the cast.
export function island() {
  const canvas = h('canvas', { width: 160, height: 41, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  function rect(x: number, y: number, w: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, height);
  }
  let seed = 473;
  const roll = (n: number) => {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  };
  // Stepped shore silhouette and layers of reflected light.
  const profile = [40, 32, 21, 16, 12, 9, 8, 6, 6, 5, 5, 4, 5, 6, 6, 9, 10, 14, 18, 25, 38, 48];
  profile.forEach((x, i) => {
    rect(x - 2, 10 + i, 164 - x * 2, 2, '#141533');
    rect(x - 1, 11 + i, 162 - x * 2, 2, '#141533');
  });
  profile.forEach((x, i) => {
    const color = i < 2 ? '#abeb81' : i < 8 ? '#6cce75' : i < 12 ? '#3d9e6c' : i < 15 ? '#215960' : '#282550';
    rect(x, 11 + i, 160 - x * 2, 1, color);
    for (let k = 0; k < 7; k++) {
      const u = x + roll(151 - x * 2);
      rect(u, 11 + i, 2 + roll(6), 1, i < 9 ? '#affe8377' : '#12153688');
    }
  });
  for (let x = 12; x < 145; x += 7 + roll(4)) {
    rect(x, 23, 6, 2 + roll(3), '#2c7761');
    rect(x + 4, 23, 2, 4 + roll(5), '#23555b');
    rect(x - 1, 21, 3, 2, '#62bd67');
    rect(x - 2, 17, 2, 1, '#e0f68e');
    rect(x, 15, 1, 2, '#85e670');
  }
  for (const center of [48, 80, 112]) {
    const y = center === 80 ? 20 : 18;
    rect(center - 12, y - 1, 24, 3, '#18335080');
    rect(center - 9, y + 2, 18, 1, '#18335055');
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x = 80 + side * (51 + roll(21));
      const y = 16 + roll(5);
      const height = 3 + roll(7);
      rect(x, y - height, 3, height, '#183455');
      rect(x + side, y - height - 2, 2, 4, '#183455');
      rect(x + 1, y - height, 1, height, '#419c67');
      rect(x + side, y - height - 1, 1, 2, '#b9f378');
    }
    for (const d of [51, 60, 70]) {
      const x = 80 + side * d, y = d === 60 ? 8 : 13;
      const c = d === 60 ? '#ff9fce' : '#fff5c8';
      rect(x - 1, y + 1, 2, 7, '#2f7961');
      rect(x - 3, y - 1, 7, 3, '#251945');
      rect(x - 1, y - 3, 3, 7, '#251945');
      rect(x - 2, y - 1, 5, 3, c);
      rect(x - 1, y - 2, 3, 5, c);
      rect(x, y, 2, 2, '#fc9956');
    }
    for (let i = 0; i < 8; i++) {
      const x = 78 + side * (15 + roll(53));
      rect(x, 33 + roll(7), 3 + roll(8), 1, i % 3 ? '#91c9ffae' : '#ffd3a8');
    }
  }
  return canvas;
}
