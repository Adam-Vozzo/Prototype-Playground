/** Ravel's own copy of the cloth, and the little pieces fixed to the hat, belt and Crook.
 * Everything goes through fuse with the original model, including the moving tails. */
import * as T from 'three';
import type { Kit, Player } from '../../game/types';
import { random } from '../../look/noise';
import { pen } from '../../ui/pix';
import { Dangle } from './cloth';
import type { Share } from './fuse';
import type { Joints } from './model';
import { PINHEADS, sew, TEMPERS } from './trims';

// On Ravel's 256 square sheet (tools/underloom/Ravel/palette.json). The first
// and last columns of each sleeve meet on the back of the arm.
const repairs = [
  [193, 33, 18, 12, 165], [8, 106, 18, 17], [203, 33, 20, 12, 211], [101, 104, 18, 19],
  [69, 72, 15, 15], [32, 100, 17, 17], [84, 104, 14, 16], [25, 66, 14, 14],
  [172, 33, 19, 12, 165], [103, 94, 19, 8], [224, 32, 17, 13, 211], [7, 95, 18, 9],
  [53, 110, 21, 14], [91, 65, 18, 18], [4, 66, 17, 18], [52, 95, 15, 12],
];

export function upgrades(j: Joints, material: T.ShaderMaterial) {
  const original: T.Texture<CanvasImageSource> = material.uniforms.map.value;
  const sheet = pen(256, 256), c = sheet.c;
  const cloth = new T.CanvasTexture(sheet.canvas);
  cloth.flipY = original.flipY;
  cloth.colorSpace = original.colorSpace;
  cloth.magFilter = original.magFilter;
  cloth.minFilter = original.minFilter;
  material.uniforms.map.value = cloth;

  // Move just these parts to unused cloth. The two sleeves start out sharing
  // the same swatch and the Crook shares its brass with the fittings.
  function move(joint: T.Object3D, name: string, x: number, y: number, w: number, h: number, toX: number, toY: number) {
    const uv = (joint.getObjectByName(name) as T.Mesh).geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i) * 256, v = uv.getY(i) * 256;
      if (u >= x && u < x + w && v >= y && v < y + h) uv.setXY(i, (u - x + toX) / 256, (v - y + toY) / 256);
    }
  }
  move(j.crook, 'crook_m', 130, 210, 72, 10, 165, 3);
  move(j.crook, 'hook_m', 203, 210, 24, 10, 165, 17);
  move(j.armL, 'armL_m', 62, 164, 40, 24, 165, 29);
  move(j.armR, 'armR_m', 62, 164, 40, 24, 211, 29);

  function paint(patches: number, tempers: number, pockets: number) {
    sheet.clear();
    c.drawImage(original.image, 0, 0);
    for (const x of [165, 211]) c.drawImage(original.image, 62, 164, 40, 24, x, 29, 40, 24);
    for (const [y, w] of [[3, 72], [17, 24]]) {
      sheet.box(165, y, w, 10, TEMPERS[tempers - 1] ?? '#76442a');
      sheet.box(165, y + 8, w, 2, tempers ? '#364150' : '#45291b');
      sheet.box(165, y + 3, w, 1, tempers ? '#a8b9c5' : '#aa6e3d');
      if (!tempers) for (let x = 165; x < 165 + w; x += 13) sheet.box(x, y + 6, 8, 1, '#5d341e');
    }
    const r = random(77);
    repairs.forEach(([x, y, w, h, sleeve], i) => {
      if (i >= patches) return;
      if (!sleeve) return sew(sheet, i, patches, x, y, w, h, r);
      c.save();
      c.beginPath();
      c.rect(sleeve, 29, 40, 24);
      c.clip();
      for (const dx of [-40, 0, 40]) sew(sheet, i, patches, x + dx, y, w, h, r);
      c.restore();
    });
    // Keep the weave at noon, including the knot over the shoulder.
    c.globalCompositeOperation = 'multiply';
    sheet.box(49, 129, 144, 32, '#c4ac98');
    sheet.box(148, 164, 108, 18, '#b3a28e');
    c.globalCompositeOperation = 'source-over';
    // A new pocket leaves a binding of the same width on both scarf ends.
    for (let i = 0; i < pockets; i++) {
      const x = 240 - i * 7;
      sheet.box(x, 164, 6, 18, '#602e23');
      sheet.box(x + 1, 164, 3, 18, '#d3ac64');
      for (let y = 165; y < 181; y += 4) sheet.box(x + 3, y, 2, 2, '#ab3e1e');
    }
    cloth.needsUpdate = true;
  }

  // Use the pale bone texel, as in silk.ts. Each fitting has a joint so it can be
  // folded away at its own centre without rebuilding the skeleton.
  function fit(parent: T.Object3D, g: T.BufferGeometry, tint: string, x: number, y: number, z: number) {
    const a = g.attributes, col = new T.Color(tint).multiplyScalar(1.35), rgb = [];
    for (let i = 0; i < a.position.count; i++) {
      a.uv.setXY(i, 242 / 256, 229.5 / 256);
      rgb.push(col.r, col.g, col.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    const mesh = new T.Mesh(g, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  // A pin and its glass head, or the parts of a reel, need only one joint between them.
  const shares: Record<string, Share> = {};
  function detail(parent: T.Mesh, g: T.BufferGeometry, tint: string, y: number, z = 0) {
    const m = fit(parent, g, tint, 0, y, z);
    m.name = 'trim' + parent.id;
    shares[m.name] = () => [[parent, 1]];
    return m;
  }
  const rings = TEMPERS.map((colour, i) => fit(j.crook, new T.CylinderGeometry(0.021, 0.021, 0.027, 6), colour, 0, 0.565 - i * 0.038, 0));
  const gleam = fit(j.crook, new T.OctahedronGeometry(1).scale(0.029, 0.095, 0.029), '#ffffff', 0, 0, 0);
  detail(gleam, new T.OctahedronGeometry(1).scale(0.065, 0.012, 0.065), '#dcf7ff', 0);
  const cushion = fit(j.hat, new T.IcosahedronGeometry(0.065).scale(0.77, 0.74, 1), '#a43f31', 0.126, 0.132, -0.056);
  detail(cushion, new T.CylinderGeometry(0.059, 0.059, 0.009, 8, 1, true).scale(0.78, 1, 1), '#df993c', -0.005);
  const pins = PINHEADS.map((colour, i) => {
    const n = [0, -0.55, 0.55, -1, 1, -0.27, 0.27, 0.8][i];
    const shaft = fit(cushion, new T.CylinderGeometry(0.0038, 0.0038, 0.09, 3, 1, true), '#e6e7d8', 0.032, 0.052, n * 0.057);
    shaft.rotation.set(n * 0.7, 0, -0.55);
    detail(shaft, new T.OctahedronGeometry(0.015), colour, 0.05);
    return shaft;
  });
  // Two loops on the belt, a short cord and a longer one on each side.
  const cords: Dangle[] = [];
  const bobbins = Array.from({ length: 6 }, (_, i) => {
    const side = i % 2 ? -1 : 1, row = i >> 1, length = [0.14, 0.209, 0.235][row];
    const pivot = new T.Group();
    j.hips.add(pivot);
    pivot.position.set(side * 0.096, 0.083, -0.076);
    pivot.rotation.set(0.5, 0, side * [1.27, 0.74, 1.23][row]);
    cords.push(new Dangle(pivot, length, 230, 11, 0.42));
    const reel = fit(pivot, new T.CylinderGeometry(0.034, 0.034, 0.053, 6, 1, true), ['#d9902f', '#239b97', '#c04320'][row], 0, -length, 0);
    for (const end of [-1, 1]) detail(reel, new T.CylinderGeometry(0.043, 0.043, 0.012, 6), '#693420', end * 0.032);
    detail(reel, new T.CylinderGeometry(0.007, 0.007, length, 4, 1, true), '#a96a30', length / 2);
    return reel;
  });

  let lastPatch = -1, lastTemper = -1, lastPin = -1, lastSpool = -1, lastPocket = -1;
  return {
    shares,
    cords,
    update(kit: Kit | undefined, count: number, attack: Player['attack']) {
      const { patches = 0, tempers = 0, pockets = 0, spools = 0 } = kit ?? {};
      // A single catch of light runs up the polished shaft just as a blow lands.
      const t = tempers === TEMPERS.length && attack && attack.kind !== 'throw' ? attack.t / (attack.hitAt + 0.08) : 0;
      gleam.scale.setScalar(t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0);
      gleam.position.y = 0.13 + 0.54 * t;
      if (patches !== lastPatch || tempers !== lastTemper || pockets !== lastPocket) paint(patches, tempers, pockets);
      if (lastTemper !== tempers) rings.forEach((m, i) => m.scale.setScalar(+(i < tempers)));
      if (lastPin !== count) {
        cushion.scale.setScalar(+(count > 0));
        pins.forEach((m, i) => m.scale.setScalar(+(i < count)));
      }
      if (lastSpool !== spools) {
        bobbins.forEach((m, i) => m.scale.setScalar(+(i < spools)));
        j.spool.scale.setScalar(1 + spools * 0.06);
      }
      lastPatch = patches;
      lastTemper = tempers;
      lastPocket = pockets;
      lastPin = count;
      lastSpool = spools;
    },
    dispose: () => cloth.dispose(),
  };
}
