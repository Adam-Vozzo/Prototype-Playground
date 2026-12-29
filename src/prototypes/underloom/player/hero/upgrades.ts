/** Ravel's own copy of the cloth, and the little pieces fixed to the hat, belt and Crook.
 * Everything goes through fuse with the original model, including the moving tails. */
import * as T from 'three';
import type { Kit } from '../../game/types';
import { random } from '../../look/noise';
import { pen } from '../../ui/pix';
import type { Share } from './fuse';
import type { Joints } from './model';
import { PINHEADS, sew, TEMPERS } from './trims';

// On Ravel's 256 square sheet (tools/underloom/Ravel/palette.json). Both panels wrap at
// the spine. Leave the front fastenings and the old rust patch on the back intact.
const repairs = [
  [6, 67, 13, 13], [105, 104, 13, 14], [35, 99, 13, 13], [91, 64, 12, 11],
  [6, 118, 11, 6], [72, 74, 11, 12], [87, 108, 13, 13], [34, 65, 12, 11],
  [110, 94, 11, 7], [24, 105, 8, 11], [62, 105, 12, 11], [95, 78, 12, 9],
  [34, 115, 12, 10], [21, 80, 13, 8], [51, 116, 8, 9], [119, 112, 7, 12],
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

  // Give the Crook two spare strips so tempering it leaves the brass elsewhere alone.
  function metal(name: string, x: number, y: number, w: number) {
    const uv = (j.crook.getObjectByName(name) as T.Mesh).geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i) * 256, v = uv.getY(i) * 256;
      if (u >= x && u < x + w && v >= 210 && v < 220) uv.setXY(i, (u - x + 165) / 256, (v - 210 + y) / 256);
    }
  }
  metal('crook_m', 130, 3, 72);
  metal('hook_m', 203, 17, 24);

  function paint(patches: number, tempers: number, pockets: number) {
    sheet.clear();
    c.drawImage(original.image, 0, 0);
    c.drawImage(original.image, 130, 210, 72, 10, 165, 3, 72, 10);
    c.drawImage(original.image, 203, 210, 24, 10, 165, 17, 24, 10);
    if (tempers) {
      c.globalAlpha = 0.74;
      for (const [y, w] of [[3, 72], [17, 24]]) {
        sheet.box(165, y, w, 10, TEMPERS[tempers - 1]);
        sheet.box(165, y + 3, w, 1, '#fff4d6');
        sheet.box(165, y + 8, w, 2, '#46362c');
      }
      c.globalAlpha = 1;
    }
    const r = random(77);
    repairs.forEach(([x, y, w, h], i) => {
      if (i < patches) sew(sheet, i, patches, x, y, w, h, r);
    });
    // A new pocket leaves a binding of the same width on both scarf ends.
    for (let i = 0; i < pockets; i++) {
      const x = 241 - i * 6;
      sheet.box(x, 165, 4, 16, '#713e27');
      sheet.box(x, 165, 2, 16, '#fff0a4');
      for (let y = 166; y < 181; y += 4) sheet.box(x + 1, y, 2, 2, '#ae502f');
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
  const cushion = fit(j.hat, new T.IcosahedronGeometry(0.065).scale(0.77, 0.74, 1), '#a43f31', 0.126, 0.132, -0.056);
  detail(cushion, new T.CylinderGeometry(0.059, 0.059, 0.009, 8, 1, true).scale(0.78, 1, 1), '#df993c', -0.005);
  const pins = PINHEADS.map((colour, i) => {
    const n = [0, -0.55, 0.55, -1, 1, -0.27, 0.27, 0.8][i];
    const shaft = fit(cushion, new T.CylinderGeometry(0.0038, 0.0038, 0.09, 3, 1, true), '#e6e7d8', 0.032, 0.052, n * 0.057);
    shaft.rotation.set(n * 0.7, 0, -0.55);
    detail(shaft, new T.OctahedronGeometry(0.015), colour, 0.05);
    return shaft;
  });
  // Bobbins threaded on a cord from the tool pouch. Turn the row round the hip.
  const bobbins = Array.from({ length: 6 }, (_, i) => {
    const angle = 0.31 + (i % 3) * 0.35, row = Math.floor(i / 3), radius = 0.167 + row * 0.019;
    const reel = fit(j.hips, new T.CylinderGeometry(0.023, 0.023, 0.041, 6, 1, true), '#d9902f', -radius * Math.sin(angle), 0.054 - row * 0.06, -radius * Math.cos(angle));
    reel.rotation.set(0.14, angle, -0.12);
    for (const end of [-1, 1]) detail(reel, new T.CylinderGeometry(0.028, 0.028, 0.009, 6), '#864623', end * 0.023);
    detail(reel, new T.CylinderGeometry(0.006, 0.006, 0.088, 4, 1, true), '#784027', 0.035, 0.024).rotation.x = 0.8;
    return reel;
  });

  let lastPatch = -1, lastTemper = -1, lastPin = -1, lastSpool = -1, lastPocket = -1;
  return {
    shares,
    update(kit: Kit | undefined, count: number) {
      const { patches = 0, tempers = 0, pockets = 0, spools = 0 } = kit ?? {};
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
