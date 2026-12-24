import * as T from 'three';
import { crowns, loadStudy, type Subject } from '../../src/prototypes/characters/study';

// Upper body in glTF coordinates. Keep the same centre and scale as the
// camera moves, including when a prop or the far arm crosses the frame.
type Orbit = { center: [number, number, number]; span: number };
const shoulders: Record<Subject, [Orbit, Orbit?]> = {
  Brine: [{ center: [0, 2.83, 0], span: 2.5 }],
  Wick: [{ center: [0, 5.36, 0], span: 2.83 }],
  Mirren: [{ center: [0, 4.75, 0], span: 2.73 }],
  Sable:   [{ center: [0, 5.18, 0], span: 2.28 }],
  Marrow:  [{ center: [0, 3.97, .64], span: 3.9 }],
  Rook:    [{ center: [0, 5.06, 0], span: 3.45 }],
  Vey:     [{ center: [0, 4.04, 0], span: 2.2 }],
  Static:  [{ center: [-.27, 4.53, 0], span: 1.83 }],
  Kagari:  [{ center: [-.07, 4.38, .1], span: 1.86 }],
  Saffron: [{ center: [-.32, 4.06, 0], span: 2.65 }, { center: [0, 4.48, 0], span: 2.33 }],
  Nacre:   [{ center: [.04, 4.14, 0], span: 1.94 }],
  Rin:     [{ center: [.02, .98, .7], span: 2.35 }, { center: [0, 1.27, 0], span: 2.35 }],
  Noa:     [{ center: [0, 4.06, 0], span: 1.86 }],
  Lyra:    [{ center: [.12, 5.14, -.4], span: 2.08 }, { center: [0, 5.37, 0], span: 2.08 }],
  Yuki:    [{ center: [0, 4.56, 0], span: 1.9 }],
};

/** Build comparison frames with the same lights and materials as the live viewer. */
export async function capture(name: Subject, model: string, reference: string, full: boolean, details: Record<string, number[]>) {
  const study = await loadStudy(name, model);
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.autoClear = false;
  const image = new Image();
  image.src = reference;
  await image.decode();
  const w = name === 'Yuki' ? 550 : image.width;
  const h = image.height;
  const outputs: Record<string, string> = {};
  function save(key: string, canvas = renderer.domElement) {
    outputs[key] = canvas.toDataURL('image/png').split(',')[1];
  }
  function render(width: number, height: number, mode: Parameters<typeof study.draw>[2], turn = 0, tilt = 0, zoom = 1) {
    renderer.setSize(width, height, false);
    study.draw(renderer, new DOMRect(0, 0, width, height), mode, turn, tilt, zoom);
    return renderer.domElement;
  }
  study.animate(0, 0);
  const pair = document.createElement('canvas');
  pair.width = w * 2;
  pair.height = h;
  const ctx = pair.getContext('2d')!;
  ctx.drawImage(image, 0, 0, w, h, 0, 0, w, h);
  ctx.drawImage(render(w, h, 'reference'), w, 0);
  save('model');
  save('pair', pair);
  // Multisampling translucent layers can round a few edge pixels differently
  // even in consecutive, motionless frames. Use a single-sample target for
  // this byte comparison and keep full antialiasing in the published stills.
  const check = full && name === 'Nacre' ? new T.WebGLRenderer({ preserveDrawingBuffer: true }) : null;
  function checkFrame() {
    if (!check) return render(w, h, 'reference').toDataURL('image/png').split(',')[1];
    check.autoClear = false;
    check.setSize(w, h, false);
    study.draw(check, new DOMRect(0, 0, w, h), 'reference');
    return check.domElement.toDataURL('image/png').split(',')[1];
  }
  const original = check ? checkFrame() : outputs.model;
  if (full) {
    const tile = document.createElement('canvas');
    const magnifier = tile.getContext('2d')!;
    for (const [key, [x, y, width, height]] of Object.entries(details)) {
      const scale = width < 170 ? 4 : width < 280 ? 3 : 2;
      const size = width * scale;
      tile.width = size * 2 + 4;
      tile.height = height * scale;
      magnifier.fillStyle = '#161923';
      magnifier.fillRect(0, 0, tile.width, tile.height);
      for (let side = 0; side < 2; side++)
        magnifier.drawImage(pair, x + w * side, y, width, height, side * (size + 4), 0, size, tile.height);
      save(key, tile);
    }
  }
  if (['Saffron', 'Nacre', 'Kagari', 'Static'].includes(name)) {
    const strip = document.createElement('canvas');
    strip.width = 1536;
    strip.height = 1024;
    const brush = strip.getContext('2d')!;
    for (const [i, angle] of [0, -Math.PI / 2, Math.PI].entries())
      brush.drawImage(render(512, 1024, 'figure', angle, 0, 1.04), i * 512, 0);
    save('angles', strip);
  }
  if (name === 'Yuki') {
    const sheet = document.createElement('canvas');
    sheet.width = image.width;
    sheet.height = image.height;
    const paper = sheet.getContext('2d')!;
    paper.fillStyle = '#999';
    paper.fillRect(0, 0, sheet.width, sheet.height);
    paper.drawImage(renderer.domElement, 0, 0);
    study.setPose(true);
    for (const [i, x] of [558, 876].entries()) {
      const angle = i * Math.PI;
      paper.drawImage(render(636, 828, 'atlasPaint', angle), x, 0, 318, 414);
      paper.drawImage(render(636, 828, 'atlasWire', angle), x, 414, 318, 414);
    }
    // This atlas comes from the GLB's embedded image texture.
    if (study.atlasImage) paper.drawImage(study.atlasImage as CanvasImageSource, 790, 294, 180, 180);
    save('sheet', sheet);
    study.setPose(false);
  }
  if (full) {
    if (!study.hasPose) throw new Error(name + ' needs a T-pose on the exported character');
    // Look under both armholes and along both shoulder seams. A smooth
    // normal field can still be spoiled by light baked into vertex paint.
    const seams = document.createElement('canvas');
    seams.width = 2 * 4 * 336;
    seams.height = 4 * 252;
    function inspectJoins(neutral: boolean) {
      const [posed, level] = shoulders[name];
      const focus = neutral && level ? level : posed;
      const width = 512, height = 384;
      const sheet = document.createElement('canvas');
      sheet.width = 4 * width;
      sheet.height = 4 * height;
      const pen = sheet.getContext('2d')!;
      renderer.setSize(width, height, false);
      const rect = new DOMRect(0, 0, width, height);
      for (let i = 0; i < 8; i++) {
        const yaw = i * Math.PI / 4;
        const tilt = [0, .38, -.52, .38, 0, .38, -.52, .38][i];
        for (const [j, mode] of (['raw', 'clay'] as const).entries()) {
          study.draw(renderer, rect, mode, yaw, tilt, 1, false, focus);
          pen.drawImage(renderer.domElement, (i % 4) * width, (Math.floor(i / 4) * 2 + j) * height);
        }
      }
      save(neutral ? 'neutral-joins' : 'joins', sheet);
      // Pack only the smaller comparison in the offline viewer. Retain
      // both full-resolution sheets alongside the other inspection files.
      seams.getContext('2d')!.drawImage(sheet, neutral ? seams.width / 2 : 0, 0, seams.width / 2, seams.height);
    }
    inspectJoins(false);
    save('raw', render(w, h, 'raw'));
    pair.width = 4 * 390;
    pair.height = 2 * 628;
    for (const [i, a] of [0, -Math.PI / 2, Math.PI, Math.PI / 2].entries()) {
      ctx.drawImage(render(390, 628, 'figure', a), i * 390, 0);
      ctx.drawImage(render(390, 628, 'clay', a), i * 390, 628);
    }
    save('turns', pair);
    save('detail', render(720, 850, 'portrait'));
    // A frontal still can hide an arm penetrating the shirt or a detached lock.
    // Review the same four oblique views in paint and clay, including the soles.
    for (const [i, [angle, tilt]] of [[-0.68, -0.36], [0.68, -0.36], [2.36, 0.3], [0, -1.45]].entries()) {
      ctx.drawImage(render(390, 628, 'raw', angle, tilt, 0.86), i * 390, 0);
      ctx.drawImage(render(390, 628, 'clay', angle, tilt, 0.86), i * 390, 628);
    }
    save('oblique', pair);
    if (!study.idleDuration) throw new Error(name + ' is missing the Idle clip');
    for (let i = 0; i < 4; i++) {
      study.animate(i ? study.idleDuration / 4 : 0, 1);
      ctx.drawImage(render(390, 628, 'figure'), i * 390, 0);
      ctx.drawImage(render(390, 628, 'raw', i % 2 ? 0.68 : -0.68, -0.25, 0.86), i * 390, 628);
      if (i === 2) save('idle', render(600, 840, 'figure'));
    }
    save('motion', pair);
    study.animate(0, 0);
    study.setPose(true);
    inspectJoins(true);
    save('seams', seams);
    const crown = crowns[name];
    if (crown) {
      // The crown normal is vertical in the T-pose. Keep each angle at
      // the same location on both halves for linked zoom and overlay.
      const views = [
        [0, 90], [-38, 62], [145, 55],
        [0, 0], [-90, 0], [180, 0],
        [90, 0], [38, -35], [-145, -32],
      ];
      const width = 448, height = 420;
      const rect = new DOMRect(0, 0, width, height);
      pair.width = 6 * width;
      pair.height = 3 * height;
      renderer.setSize(width, height, false);
      for (const [i, [yaw, tilt]] of views.entries()) {
        for (const [column, mode] of (['raw', 'clay'] as const).entries()) {
          study.draw(renderer, rect, mode, T.MathUtils.degToRad(yaw), T.MathUtils.degToRad(tilt), 1, false, crown);
          const x = (column * 3 + i % 3) * width, y = Math.floor(i / 3) * height;
          ctx.drawImage(renderer.domElement, x, y);
          ctx.strokeStyle = '#191d26';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, width, height);
        }
      }
      save('crown-orbit', pair);
    }
    save('wire', render(640, 940, 'wire'));
    save('back', render(640, 940, 'wire', Math.PI));
    // Identical, level orthographic framing makes bilateral comparisons meaningful.
    pair.width = 3 * 640;
    pair.height = 2 * 780;
    for (const mode of ['figure', 'clay', 'wire'] as const) {
      for (const [i, angle] of [0, -Math.PI / 2, Math.PI / 2, Math.PI, -0.78, 0.78].entries())
        ctx.drawImage(render(640, 780, mode, angle), (i % 3) * 640, Math.floor(i / 3) * 780);
      save('neutral-' + mode, pair);
    }
    study.setPose(false);
    study.animate(0, 0);
    const restored = checkFrame();
    check?.dispose();
    if (restored !== original) throw new Error(name + ' changed after returning from its T-pose');
  }
  study.dispose();
  renderer.dispose();
  return outputs;
}
