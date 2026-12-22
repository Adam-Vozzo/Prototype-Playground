import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { course, type Platform } from './game';

const paint = ['#75b9e3', '#8ad5ab', '#ffcb55', '#ea8775'];
const metal = ['#607888', '#53aaa9', '#e9a641', '#528b92'];

// A unique coat of paint per obstacle. The seams, chips, safety markings
// and elevation stamps live in the same map as the grain.
function surface(p: Platform, robot: boolean) {
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d')!;
  let seed = Math.round(p.x * 47) + 1;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const w = (canvas.width = Math.round(p.w * 216)),
    h = (canvas.height = Math.round(p.d * 216));
  c.fillStyle = (robot ? metal : paint)[p.tint];
  c.fillRect(0, 0, w, h);
  const plank = p.kind === 'bridge';
  if (robot) {
    c.strokeStyle = '#132e3277';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(17, 17, w - 34, h - 34, 8);
    c.stroke();
    for (const side of [0, 1]) {
      c.save();
      c.translate(w * side, h * side);
      c.rotate(side * Math.PI);
      c.fillStyle = '#20303a';
      c.fillRect(w * 0.24, 4, w * 0.52, 22);
      c.fillStyle = '#ffbe41';
      for (let x = w * 0.24; x < w * 0.76 - 16; x += 28) {
        c.beginPath();
        c.moveTo(x, 26);
        c.lineTo(x + 9, 4);
        c.lineTo(x + 23, 4);
        c.lineTo(x + 14, 26);
        c.fill();
      }
      c.restore();
    }
    for (let i = 0; i < 55; i++) {
      const x = rand() * w,
        y = rand() * h;
      c.fillStyle = i % 3 === 0 ? '#45232235' : '#ff9b5538';
      for (let j = 0; j < 18; j++) c.fillRect(x + rand() * 13, y + rand() * 11, rand() * 6, rand() * 5);
    }
  } else {
    c.save();
    if (plank) {
      c.translate(w, 0);
      c.rotate(Math.PI / 2);
    }
    const width = plank ? h : w,
      depth = plank ? w : h;
    const count = plank ? 1 : Math.round(depth / 76);
    const spacing = depth / count;
    for (let n = 0; n < count; n++) {
      const y = n * spacing;
      const shade = c.createLinearGradient(0, y, 0, y + spacing);
      shade.addColorStop(0, '#ffffff55');
      shade.addColorStop(0.12, rand() > 0.5 ? '#fffbc90c' : '#12696b0a');
      shade.addColorStop(0.87, '#e0876505');
      shade.addColorStop(1, '#55352432');
      c.fillStyle = shade;
      c.fillRect(0, y, width, spacing);
      c.fillStyle = '#3d392e70';
      if (n) c.fillRect(0, y - 1.8, width, 2.5);
      c.fillStyle = '#fff4ddc2';
      c.fillRect(0, y + 1, width, 1.45);
      for (let j = 0; j < width * 0.39; j++) {
        const a = rand() * width,
          b = y + spacing * rand(),
          d = rand() * 80;
        c.beginPath();
        c.moveTo(a - d * 0.5, b);
        c.quadraticCurveTo(a, b + rand() * 5, a + d * 0.5, b);
        c.strokeStyle = j % 3 ? '#fff7e827' : '#633a2418';
        c.lineWidth = rand() * 1.85;
        c.stroke();
      }
      for (let j = 0; j < 19; j++) {
        c.fillStyle = j % 2 ? '#f7daa48c' : '#b7774b65';
        c.fillRect(rand() * width, y + rand() * 3 - 1, rand() * 17, rand() * 3.5);
      }
    }
    c.restore();
  }
  c.beginPath();
  c.roundRect(5, 5, w - 10, h - 10, plank ? 11 : 30);
  c.lineWidth = 5;
  c.strokeStyle = robot ? '#d5ecec70' : '#fff1cb96';
  c.stroke();
  for (let i = 0; i < (w * h) / 34; i++) {
    c.fillStyle = i % 2 ? '#2d1f1a10' : '#fffdf128';
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, rand() * 2);
  }
  if (p.kind === 'deck' && p.x > 0) {
    c.save();
    c.translate(w / 2, h / 2);
    c.lineJoin = c.lineCap = 'round';
    c.lineWidth = 13;
    c.strokeStyle = '#fffbe9e3';
    for (const x of [-32, 6]) {
      c.beginPath();
      c.moveTo(x, -39);
      c.lineTo(x + 29, 0);
      c.lineTo(x, 39);
      c.stroke();
    }
    c.restore();
  }
  if (p.kind === 'finish') {
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 18; j++) {
        c.fillStyle = (j + k) % 2 ? '#fff9ea' : '#20404c';
        c.fillRect(w * 0.2 + k * 27, (h - 486) * 0.5 + j * 27, 27.5, 27.5);
      }
  }
  if (!plank && p.kind !== 'step') {
    c.textAlign = 'center';
    c.font = '900 32px "Trebuchet MS", sans-serif';
    c.fillStyle = robot ? '#fff6de' : '#223745a8';
    c.fillText(p.y.toFixed(2) + ' m', w / 2, h - (robot ? 46 : 26));
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function plate(p: Platform, robot: boolean) {
  const b = 0.034,
    w = p.w / 2 - b,
    d = p.d / 2 - b;
  const r = robot ? 0.045 : p.kind === 'deck' || p.kind === 'finish' ? 0.155 : 0.084;
  const outline = new T.Shape();
  outline.moveTo(w, d - r);
  outline.quadraticCurveTo(w, d, w - r, d);
  outline.lineTo(-w + r, d);
  outline.quadraticCurveTo(-w, d, -w, d - r);
  outline.lineTo(-w, -d + r);
  outline.quadraticCurveTo(-w, -d, -w + r, -d);
  outline.lineTo(w - r, -d);
  outline.quadraticCurveTo(w, -d, w, -d + r);
  outline.closePath();
  const slab = new T.ExtrudeGeometry(outline, {
    depth: 0.1,
    bevelSegments: 3,
    bevelSize: b,
    bevelThickness: b,
    curveSegments: 6,
  }).rotateX(-Math.PI / 2);
  const { position, uv } = slab.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / p.w, 0.5 - position.getZ(i) / p.d);
  }
  const mesh = new T.Mesh(
    slab,
    new T.MeshStandardMaterial({
      map: surface(p, robot),
      roughness: robot ? 0.66 : 0.87,
      metalness: robot ? 0.17 : 0,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.set(p.x, p.y - 0.1 - b, p.z);
  return mesh;
}

export function makeCourse(robot: boolean) {
  const root = new T.Group();
  const parts: T.BufferGeometry[] = [];
  function add(geo: T.BufferGeometry, colour: number, x: number, y: number, z: number) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const n = g.attributes.position.count;
    const shades = new Float32Array(n * 3),
      col = new T.Color(colour);
    for (let i = 0; i < n; i++) col.toArray(shades, i * 3);
    g.setAttribute('color', new T.BufferAttribute(shades, 3));
    parts.push(g.translate(x, y, z));
  }
  function post(x: number, z: number, top: number, r: number) {
    const base = robot ? -9 : -0.015;
    add(
      new T.CylinderGeometry(r, r * 1.1, top - base, robot ? 8 : 16),
      robot ? 0x354856 : 0xbd7343,
      x,
      (top + base) / 2,
      z,
    );
    add(new T.CylinderGeometry(r * 1.16, r * 1.16, 0.07, 16), robot ? 0xc66934 : 0x945335, x, top - 0.06, z);
    if (!robot) {
      add(new T.CylinderGeometry(r * 1.07, r * 1.14, 0.05, 16), 0x875239, x, 0.026, z);
    }
  }
  const steel = 0x899195;
  for (const p of course) {
    root.add(plate(p, robot));
    const beam = p.kind === 'bridge',
      small = p.kind === 'step';
    if (!beam) {
      add(
        new T.BoxGeometry(p.w - 0.14, 0.105, p.d - 0.14),
        robot ? 0x314354 : 0x986344,
        p.x,
        p.y - 0.175,
        p.z,
      );
    }
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        const x = p.x + side * (p.w / 2 - (beam || small ? 0.105 : 0.172));
        const z = p.z + end * (p.d / 2 - 0.16);
        const radius = beam || small ? 0.04 : 0.066;
        add(new T.CylinderGeometry(radius, radius * 1.2, 0.014, 16), 0x4d4945, x, p.y + 0.003, z);
        add(new T.SphereGeometry(radius * 0.91, 12, 6).scale(1, 0.49, 1), steel, x, p.y + 0.009, z);
        add(
          new T.BoxGeometry(radius * 1.06, 0.008, 0.012).rotateY(-0.54),
          0x3e4746,
          x,
          p.y + radius * 0.47 + 0.008,
          z,
        );
        if (!beam && !small) post(x, z, p.y - 0.15, robot ? 0.104 : 0.134);
      }
    if (small) post(p.x, p.z, p.y - 0.14, 0.216);
    if (robot && !beam && !small) {
      const length = p.w - 0.344;
      for (const z of [p.z - p.d / 2 + 0.172, p.z + p.d / 2 - 0.172]) {
        for (const level of [-0.72, -2.42, -4.12, -5.82]) {
          add(new T.BoxGeometry(length + 0.15, 0.11, 0.21), 0x50767a, p.x, level, z);
          for (const side of [-1, 1]) {
            const brace = new T.BoxGeometry(Math.hypot(length, 1.7), 0.078, 0.074);
            add(brace.rotateZ(side * Math.atan2(1.7, length)), 0x4b6571, p.x, level - 0.85, z);
          }
        }
      }
    }
  }
  // The ropes dip with the bridge. Both ends are fixed to full-sized decks.
  const boards = course.filter((p) => p.kind === 'bridge');
  for (const s of [-1, 1]) {
    const points = [
      new T.Vector3(6.23, 1, -0.36 + s * 0.895),
      ...boards.map((p) => new T.Vector3(p.x, p.y - 0.11, p.z + s * 0.88)),
      new T.Vector3(10.59, 1.26, 0.35 + s * 0.895),
    ];
    for (const i of [0, points.length - 1]) {
      const v = points[i];
      post(v.x, v.z, v.y + 0.29, 0.12);
      add(new T.CylinderGeometry(0.117, 0.117, 0.024, 16), robot ? 0xfdb834 : 0xf0b578, v.x, v.y + 0.3, v.z);
      add(new T.TorusGeometry(0.13, 0.026, 6, 16).rotateX(Math.PI / 2), 0x504437, v.x, v.y + 0.165, v.z);
    }
    const path = new T.CatmullRomCurve3(points);
    add(new T.TubeGeometry(path, 64, 0.055, 9, false), robot ? 0x354251 : 0xb6834e, 0, 0, 0);
    for (let i = 0; i <= 68; i++) {
      const v = path.getPointAt(i / 68);
      add(new T.TorusGeometry(0.052, 0.012, 4, 8).rotateY(1.19), robot ? steel : 0xffd899, v.x, v.y, v.z);
    }
  }

  if (robot) {
    // A perforated catch net reveals the canyon floor through the gaps.
    const net = document.createElement('canvas');
    net.width = net.height = 64;
    const c = net.getContext('2d')!;
    c.strokeStyle = '#66757a';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(64, 64);
    c.moveTo(0, 64);
    c.lineTo(64, 0);
    c.stroke();
    const map = new T.CanvasTexture(net);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(39, 10);
    const mesh = new T.Mesh(
      new T.PlaneGeometry(12.6, 3.1).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, opacity: 0.68 }),
    );
    mesh.position.x = 7.75;
    mesh.receiveShadow = true;
    root.add(mesh);
    for (const side of [-1, 1]) {
      add(new T.BoxGeometry(12.7, 0.04, 0.04), 0xe28c32, 7.75, 0, side * 1.55);
    }
  }

  const flag = course[course.length - 1];
  for (const s of [-1, 1]) {
    const x = flag.x + 0.74,
      z = s * 1.15;
    add(new T.CylinderGeometry(0.035, 0.049, 1.31, 12), 0xfff1cb, x, flag.y + 0.65, z);
    add(new T.SphereGeometry(0.077, 16, 8), 0xf3b023, x, flag.y + 1.32, z);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        add(
          new T.BoxGeometry(0.096, 0.096, 0.03).rotateX(-0.75),
          (i + j) % 2 ? 0x284354 : 0xfff8ec,
          x + 0.048 + i * 0.096,
          flag.y + 1.21 - 0.07 * j,
          z + 0.07 * j,
        );
      }
  }
  const structure = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.63, metalness: robot ? 0.27 : 0.08 }),
  );
  if (robot) {
    // Carry the canyon mist up the trestles below the walking surfaces.
    structure.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float altitude;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\naltitude = position.y;',
        );
      shader.fragmentShader =
        'varying float altitude;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight = mix(outgoingLight,vec3(.038,.212,.219),smoothstep(0.,7.,-altitude));\n#include <opaque_fragment>',
        );
    };
  }
  structure.receiveShadow = structure.castShadow = true;
  root.add(structure);
  return root;
}
