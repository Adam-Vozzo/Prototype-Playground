import * as T from 'three';
import { bounds, creek, ground, mudEdge, mudHill, picnicX, seesaw, slideX, spinner, stairs } from './hillside';

const tau = 2 * Math.PI;
const left = Math.floor(bounds.west) - 10,
  right = Math.ceil(bounds.east) + 10,
  w = right - left,
  d = 35;

// Painted rubber aprons and chalk shapes leave a visible route from the
// slide to each ride, even when only one fits in the phone's field of view.
function playMats(c: CanvasRenderingContext2D) {
  c.save();
  c.translate(seesaw.x, seesaw.z);
  const mat = new Path2D();
  const length = seesaw.half + 0.65,
    depth = seesaw.width / 2 + 0.56;
  mat.roundRect(-length, -depth, length * 2, depth * 2, 1.28);
  c.lineWidth = 0.09;
  c.strokeStyle = '#67633880';
  c.stroke(mat);
  c.clip(mat);
  c.fillStyle = '#db7869';
  c.fill(mat);
  c.lineWidth = 0.055;
  c.strokeStyle = '#ffdfaf';
  for (const sign of [-1, 1]) {
    c.beginPath();
    c.arc(4.57 * sign, -0.5 * sign, 2.33, 0, tau);
    c.fillStyle = sign < 0 ? '#ebad5c' : '#58b4af';
    c.fill();
    c.stroke();
  }
  c.setLineDash([0.16, 0.11]);
  c.lineWidth = 0.038;
  c.beginPath();
  c.roundRect(-length + 0.2, -depth + 0.2, 2 * length - 0.4, 2 * depth - 0.4, 1.12);
  c.stroke();
  c.restore();

  c.save();
  c.translate(spinner.x, spinner.z);
  const r = spinner.r + 0.55;
  c.beginPath();
  c.arc(0, 0, r, 0, tau);
  c.lineWidth = 0.09;
  c.strokeStyle = '#67633880';
  c.stroke();
  c.fillStyle = '#4da4bc';
  c.fill();
  // Curved chalk arrows follow the wheel's rim.
  c.strokeStyle = '#fff1bc';
  c.lineCap = c.lineJoin = 'round';
  c.lineWidth = 0.054;
  for (let i = 0; i < 3; i++) {
    c.rotate(tau / 3);
    c.beginPath();
    c.arc(0, 0, r - 0.25, -1.36, 0);
    c.lineTo(r - 0.39, -0.17);
    c.moveTo(r - 0.25, 0);
    c.lineTo(r - 0.13, -0.19);
    c.stroke();
  }
  c.restore();
}

function pawPrint(c: CanvasRenderingContext2D, x: number, z: number, yaw: number, ink = '#fffbdfc4') {
  c.save();
  c.translate(x, z);
  c.rotate(yaw);
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(0, 0.043, 0.087, 0.065, 0, 0, tau);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const dx = k * 0.067,
      dz = -0.114 + k * k * 0.02;
    c.moveTo(dx, dz);
    c.ellipse(dx, dz, 0.029, 0.046, k * 0.38, 0, tau);
  }
  c.fill();
  c.restore();
}

// Bake the wet soil into the lawn. The ruts run downhill, with pools of
// reflected sky and small flecks of mud thrown onto the dry path at the foot.
function mud(c: CanvasRenderingContext2D, random: () => number) {
  const { start, crest, z } = mudHill;
  const run = crest - start;
  const bank = new Path2D();
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 96; i++) {
      const x = side === -1 ? start + run * i / 96 : crest - run * i / 96;
      bank.lineTo(x, mudEdge(x, side));
    }
    const x = side === -1 ? crest : start;
    const from = mudEdge(x, side), to = mudEdge(x, -side);
    for (let i = 1; i < 48; i++) {
      bank.lineTo(x - side * (0.05 * Math.sin(i * 0.56) + random() * 0.048), from + (to - from) * i / 48);
    }
  }
  bank.closePath();
  c.save();
  c.strokeStyle = '#69432175';
  c.lineWidth = 0.15;
  c.stroke(bank);
  const earth = c.createLinearGradient(start, z, crest, z);
  earth.addColorStop(0, '#7a462f');
  earth.addColorStop(0.23, '#955637');
  earth.addColorStop(0.85, '#b17049');
  earth.addColorStop(1, '#c58553');
  c.fillStyle = earth;
  c.fill(bank);
  c.clip(bank);
  for (let i = 0; i < 86; i++) {
    const x = start - 1 + random() * (run + 1), y = z + (random() - 0.5) * 5.3;
    const end = x + 0.45 + random() * 2.8;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + 0.58, y - 0.23, end - 0.51, y + 0.29, end, y - 0.08);
    c.lineWidth = random() * 0.19 + 0.023;
    c.strokeStyle = i % 2 ? '#52263341' : '#f3b26042';
    c.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const x = start + run * random(), y = z + (i % 3 - 1) * 1.48 + (random() - 0.5) * 0.4;
    c.save();
    c.translate(x, y);
    c.rotate((random() - 0.5) * 0.39);
    c.scale(0.18 + random() * 0.37, 0.08 + random() * 0.1);
    c.beginPath();
    c.moveTo(-1, 0);
    c.bezierCurveTo(-0.75, -1.72, -0.48, -0.32, 0.14, -0.81);
    c.bezierCurveTo(1.17, -1.41, 1.41, 0.48, 0.36, 0.49);
    c.bezierCurveTo(-0.12, 0.5, -0.68, 1.2, -1, 0);
    const sheen = c.createLinearGradient(0, -1, 0, 1);
    sheen.addColorStop(0, '#542b2b');
    sheen.addColorStop(0.32, '#744035');
    sheen.addColorStop(1, '#d59a73');
    c.fillStyle = sheen;
    c.fill();
    c.beginPath();
    c.ellipse(0.41, -0.46, 0.34, 0.118, -0.16, 0, tau);
    c.ellipse(-0.49, -0.18, 0.14, 0.115, 0, 0, tau);
    c.fillStyle = '#ffe9cec9';
    c.fill();
    c.restore();
  }
  c.restore();
  for (let i = 0; i < 610; i++) {
    const x = start - 0.44 + random() * (run + 0.68);
    const y = mudEdge(x, -1) - 0.14 + random() * (mudEdge(x, 1) - mudEdge(x, -1) + 0.28);
    c.beginPath();
    c.ellipse(x, y, 0.012 + random() * 0.055, 0.01 + random() * 0.032, random(), 0, tau);
    c.fillStyle = i % 4 ? '#592b2375' : '#ffcd8e91';
    c.fill();
  }
  pawPrint(c, crest + 0.21, z - 0.15, 1.32, '#682d20c0');
  pawPrint(c, crest + 0.62, z + 0.11, 1.76, '#682d209f');
  pawPrint(c, crest + 1.05, z - 0.06, 1.57, '#682d207b');
}

// Draw paths, worn edges, ground contact and leaf shade in metres. One
// colour map wraps the retaining bank, its approaches and the stream bed.
export function lawn(root: T.Group, random: () => number) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 320;
  const brush = tile.getContext('2d')!;
  brush.fillStyle = '#9cc85e';
  brush.fillRect(0, 0, 320, 320);
  for (let i = 0; i < 6800; i++) {
    brush.fillStyle = ['#cfe56e90', '#29742c43', '#fbfbc764', '#43853242'][i % 4];
    brush.beginPath();
    brush.ellipse(
      random() * 320,
      random() * 320,
      0.65 + random() * 0.48,
      1 + random() * 2,
      random() * Math.PI,
      0,
      tau,
    );
    brush.fill();
  }
  const image = document.createElement('canvas');
  image.width = 2560;
  image.height = Math.round((image.width * d) / w);
  const c = image.getContext('2d')!;
  c.fillStyle = c.createPattern(tile, 'repeat')!;
  c.fillRect(0, 0, image.width, image.height);
  c.setTransform(image.width / w, 0, 0, image.height / d, (-left * image.width) / w, image.height / 2);
  function spot(x: number, z: number, a: number, b: number, colour: string) {
    c.save();
    c.translate(x, z);
    c.scale(a, b);
    const g = c.createRadialGradient(0, 0, 0.08, 0, 0, 1);
    g.addColorStop(0, colour);
    g.addColorStop(1, colour.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  for (let i = 0; i < 1120; i++) {
    const r = 0.28 + random() * 1.74;
    spot(
      random() * w + left,
      random() * d - d / 2,
      r,
      r * 0.71,
      ['#37703655', '#f8e86153', '#1d813642'][i % 3],
    );
  }
  function trail(path: Path2D, scale = 1) {
    c.lineCap = c.lineJoin = 'round';
    for (const [width, colour] of [
      [1.66, '#98784026'],
      [1.55, '#d9ac6280'],
      [1.43, '#dcaf73'],
      [1.31, '#efc98a'],
    ] as const) {
      c.lineWidth = width * scale;
      c.strokeStyle = colour;
      c.stroke(path);
    }
  }
  const loop = new Path2D();
  loop.moveTo(0.2, -4.38);
  loop.bezierCurveTo(-1.76, -4.08, -2.13, -5.37, -3.93, -5.33);
  loop.bezierCurveTo(-5.59, -5.3, -5.02, -3.72, -7, -3.55);
  loop.lineTo(-11.2, -3.55);
  loop.bezierCurveTo(-13.36, -3.65, -12.42, 0.77, -11.52, 1.8);
  loop.bezierCurveTo(-10.43, 3.1, -9.26, 2.37, -7.74, 2.64);
  loop.bezierCurveTo(-5.62, 3.03, -4.02, 1.97, -1.56, 3.2);
  loop.moveTo(-11.83, -2.21);
  loop.bezierCurveTo(-10.14, -0.5, -7.74, -3.1, -5.47, -0.55);
  trail(loop, 0.77);
  playMats(c);
  const play = new Path2D();
  play.moveTo(-2.09, -2.65);
  play.bezierCurveTo(-1.5, -1.32, -1.65, 0.34, -2, 1.67);
  play.bezierCurveTo(-2.48, 3.24, -5.56, 2.86, -6.37, 1.5);
  play.bezierCurveTo(-7.67, -0.66, -6.58, -4.53, -4.99, -4.91);
  play.bezierCurveTo(-3.35, -5.3, -2.4, -4.93, -2.09, -2.65);
  play.closePath();
  c.lineWidth = 0.098;
  c.strokeStyle = '#6e7c3a85';
  c.stroke(play);
  c.save();
  c.clip(play);
  c.fillStyle = '#de7d66';
  c.fillRect(-8, -6, 7, 9);
  c.beginPath();
  c.moveTo(-7.6, -1.6);
  c.bezierCurveTo(-6, -2.3, -5.24, -0.1, -3.75, 0.46);
  c.bezierCurveTo(-2.5, 0.97, -1.67, 0.26, -1.35, -0.4);
  c.lineTo(-1.35, 3.9);
  c.lineTo(-7.6, 3.9);
  c.fillStyle = '#52a9c5';
  c.fill();
  c.lineWidth = 0.063;
  c.strokeStyle = '#ffdeb4';
  c.stroke();
  c.fillStyle = '#f9b66f';
  c.beginPath();
  c.arc(-5.15, 2.94, 1.82, 0, tau);
  c.fill();
  // Chalk game on the open rubber beside the slide.
  c.translate(-5.48, -0.35);
  c.rotate(0.14);
  c.strokeStyle = '#fff8dcba';
  c.fillStyle = c.strokeStyle;
  c.textAlign = 'center';
  c.font = 'bold 0.2px sans-serif';
  c.lineWidth = 0.026;
  let n = 0;
  for (const [j, cols] of [1, 2, 1, 2, 1, 2].entries()) {
    for (let i = 0; i < cols; i++) {
      const x = (i - cols / 2) * 0.4,
        z = 0.93 - j * 0.39;
      c.strokeRect(x, z, 0.38, 0.375);
      c.fillText(String(++n), x + 0.19, z + 0.255);
    }
  }
  c.restore();

  const path = new Path2D();
  path.moveTo(0.12, 2.86);
  path.bezierCurveTo(0.82, 1.4, 0.32, 0.83, -0.14, 0.11);
  path.bezierCurveTo(-1.3, -1.55, -1.61, -4.28, 0.25, -4.38);
  path.bezierCurveTo(2.85, -4.62, 5.57, -4.03, 6.44, -2.07);
  path.bezierCurveTo(7.6, 0.54, 6.06, 1.56, 6.72, 3.7);
  path.moveTo(0.2, -4.39);
  path.quadraticCurveTo(-0.06, -5.3, 0, -6.48);
  path.moveTo(-0.83, -1.17);
  path.quadraticCurveTo(-0.41, 0.61, 1.51, 1.28);
  path.moveTo(-1.56, 3.2);
  path.quadraticCurveTo(0.04, 3.42, 0.37, 1.74);
  path.moveTo(-0.22, -0.09);
  path.quadraticCurveTo(-0.97, -0.25, -1.79, -0.12);
  path.moveTo(3.51, -4.14);
  path.quadraticCurveTo(3.02, -3.61, 3.46, -2.12);
  path.moveTo(6.44, -2.07);
  path.quadraticCurveTo(7.09, mudHill.z, mudHill.start, mudHill.z);
  trail(path);
  for (const [x, z, yaw] of [
    [6.61, -2.05, 2.21],
    [6.93, -1.55, 2.08],
    [7.28, -1.81, 1.65],
    [7.64, -1.51, 1.55],
    [-5.3, 1.49, -1.25],
    [-5.72, 1.13, -1.15],
    [-6.2, 1.21, -1.34],
    [-6.59, 0.93, -1.52],
    [-5.31, -1.95, -0.14],
    [-5.57, -2.38, -0.45],
    [-5.63, -2.9, -0.79],
    [-6.1, -3.08, -1.1],
  ]) {
    pawPrint(c, x, z, yaw);
  }
  for (let i = 0; i < 8000; i++) {
    const x = random() * w + left,
      z = random() * d - d / 2;
    c.fillStyle = i % 2 ? '#fff0b038' : '#7542291a';
    c.beginPath();
    c.ellipse(x, z, 0.018 + random() * 0.044, 0.007 + random() * 0.017, random() * Math.PI, 0, tau);
    c.fill();
  }
  // The visible gravel shallows are a playable route all the way around
  // the south face of the bluff. Their blue bed follows the height field.
  const stream = new Path2D();
  for (let i = left * 25; i <= right * 25; i++) stream.lineTo(i / 25, creek(i / 25));
  for (const [width, colour] of [
    [2.34, '#dbbc78'],
    [2.16, '#f5d29b'],
    [1.77, '#a5dfc6'],
    [1.59, '#74ccc0'],
    [1.34, '#45bbc0'],
    [0.99, '#3cabb7'],
  ] as const) {
    c.lineWidth = width;
    c.strokeStyle = colour;
    c.stroke(stream);
  }
  for (let i = 0; i < 670; i++) {
    const x = random() * w + left,
      z = creek(x) + random() * 1.8 - 0.9;
    c.fillStyle = i % 2 ? '#e9ffec49' : '#21747d40';
    c.beginPath();
    c.ellipse(x, z, 0.02 + random() * 0.08, 0.012 + random() * 0.03, 0.3 * Math.cos(x), 0, tau);
    c.fill();
  }

  mud(c, random);
  for (let x = mudHill.start; x < bounds.east + 1; x += 0.22) {
    for (const side of [-1, 1])
      spot(x, mudEdge(x, side) + side * 0.19, 0.49, 0.35, '#49282c5b');
  }
  spot(slideX, -1.24, 1.84, 1.75, '#48293f97');
  spot(slideX, 0.95, 1.24, 2.3, '#3f2a3c9b');
  spot(picnicX, -0.51, 2.28, 2.36, '#341c289e');
  spot(2.25, -1.4, 1.03, 2.12, '#2c4526a1');
  spot(4.07, 2.45, 2.59, 0.81, '#20402ca8');
  spot(1.78, 1.54, 1.35, 1.76, '#49282c6f');
  spot(seesaw.x, seesaw.z, seesaw.half + 0.51, seesaw.width * 0.86, '#48293f86');
  spot(spinner.x, spinner.z, spinner.r + 0.48, spinner.r + 0.48, '#33233cbd');
  for (const [cx, cz] of [
    [-11.6, -4.68],
    [-13.1, 0.4],
    [-9.32, 2.29],
    [-6.8, -4.1],
    [-4.3, -5.2],
    [1.3, -4.72],
    [6.4, -2.1],
    [10.7, -4.22],
    [13.68, 0.33],
    [15.5, -3.46],
    [5.2, 2.95],
    [-5.6, 2.39],
    [-1.9, 5.6],
    [6.5, 5.8],
    [-1.08, -1.92],
  ]) {
    spot(cx, cz, 2, 1.74, '#243b5726');
    for (let n = 0; n < 31; n++) {
      const px = cx + random() * 3.46 - 1.73,
        pz = cz + random() * 2.32 - 1.16;
      for (let j = 0; j < 8; j++)
        spot(
          px + random() * 0.58,
          pz + random() * 0.46,
          0.074 + random() * 0.15,
          0.09 + random() * 0.12,
          '#18284221',
        );
    }
  }
  function mesh() {
    const speckle = brush.createImageData(320, 320);
    for (let i = 0; i < speckle.data.length; i += 4) {
      speckle.data[i] = speckle.data[i + 1] = speckle.data[i + 2] = random() * 255;
      speckle.data[i + 3] = 255;
    }
    const noise = document.createElement('canvas');
    noise.width = noise.height = 320;
    noise.getContext('2d')!.putImageData(speckle, 0, 0);
    c.resetTransform();
    c.globalAlpha = 0.115;
    c.globalCompositeOperation = 'overlay';
    c.fillStyle = c.createPattern(noise, 'repeat')!;
    c.fillRect(0, 0, image.width, image.height);
    // One uninterrupted surface carries the creek and turf past the bridges.
    // Keep fine spacing on the hills and banks, coarser on the flat western lawn.
    const xs: number[] = [],
      zs: number[] = [];
    for (let x = left; x < -5; x += 0.5) xs.push(x);
    for (let i = -5 * 11; i < 9 * 11; i++) xs.push(i / 11);
    const edge = Math.ceil(bounds.east) + 1;
    for (let i = 9 * 7; i < edge * 7; i++) xs.push(i / 7);
    for (let x = edge; x <= right; x++) xs.push(x);
    for (let z = -d / 2; z < -7.5; z++) zs.push(z);
    for (let i = 0; i < 15 * 11; i++) zs.push(i / 11 - 7.5);
    for (let z = 7.5; z <= d / 2; z++) zs.push(z);
    const banks = [-1, 1].map((side) => {
      const row = zs.findIndex((z) => z > mudEdge(mudHill.start, side));
      return { side, low: zs[row - 1], high: zs[row] };
    });
    const geo = new T.PlaneGeometry(w, d, xs.length - 1, zs.length - 1);
    const { position: pos, uv } = geo.attributes;
    for (let i = 0; i < pos.count; i++) {
      const x = xs[i % xs.length];
      let z = zs[Math.floor(i / xs.length)];
      // Bend the two adjacent grid rows onto either side of each abrupt
      // bank. A regular grid would leave sawtooth triangles along the drop.
      if (x >= mudHill.start - 0.1) {
        const { side, low, high } = banks[z < mudHill.z ? 0 : 1];
        const row = z <= low ? low : high;
        const weight = Math.max(0, 1 - Math.abs(z - row));
        z += weight * (mudEdge(x, side) + (z <= low ? -0.002 : 0.002) - row);
      }
      uv.setXY(i, (x - left) / w, 0.5 - z / d);
      let height = ground(x, z);
      for (const s of stairs) {
        if (Math.abs(x - s.x) <= s.w / 2 + 0.04 && Math.abs(z - s.z) <= s.d / 2 + 0.04)
          height = Math.min(height, s.y - 0.06);
      }
      pos.setXYZ(i, x, height, z);
    }
    geo.computeVertexNormals();
    const map = new T.CanvasTexture(image);
    map.colorSpace = T.SRGBColorSpace;
    const floor = new T.Mesh(geo, new T.MeshLambertMaterial({ map }));
    floor.receiveShadow = floor.castShadow = true;
    root.add(floor);
  }
  return { mesh, spot };
}
