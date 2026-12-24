import * as T from 'three';
import type { V3 } from '../game/types';
import { air, calm, skyPars } from './air';
import { random } from './noise';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export interface FarOpts {
  at: V3;
  width: number;
  height: number;
  color: number;
  toward?: V3;
  /** Width of the drawing in texels. Coarse is right: it's far away. */
  px?: number;
  /** How much of it, from the bottom, is lost in the fog. */
  fade?: number;
}

/**
 * A flat, unlit silhouette far away: the thing that is ten times too big. Draw it in white on clear, half-clear for
 * the parts further back; it takes `color` (usually palette.far). Add the mesh to mason.group. Upright, facing `toward`.
 */
export function farCard(opts: FarOpts, draw: Draw): T.Mesh {
  const w = opts.px ?? 512,
    h = Math.round((w * opts.height) / opts.width);
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d')!;
  c.fillStyle = c.strokeStyle = '#fff';
  draw(c, w, h);
  const map = new T.CanvasTexture(el);
  const mat = new T.ShaderMaterial({
    uniforms: { ...air, map: { value: map }, color: { value: new T.Color(opts.color) }, fade: { value: opts.fade ?? 0.35 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v; varying vec3 at; void main(){ v = uv; vec4 w = modelMatrix * vec4(position, 1.); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      varying vec2 v; varying vec3 at; uniform sampler2D map; uniform vec3 color; uniform float fade;
      ${skyPars}
      void main(){
        // Its feet dissolve in wisps, not along a ruler.
        float foot = v.y + (airNoise(v * vec2(9., 26.) + uTime * .02) - .5) * fade * .5;
        float a = texture2D(map, v).a * smoothstep(0., max(.001, fade), foot);
        if(a < .01) discard;
        vec3 to = at - cameraPosition;
        vec3 c = drained(misted(color, normalize(to), length(to)));
        gl_FragColor = vec4(c * (1. - uBeat * .5), a);
        #include <colorspace_fragment>
      }`,
  });
  mat.addEventListener('dispose', () => map.dispose());
  const mesh = new T.Mesh(new T.PlaneGeometry(opts.width, opts.height).translate(0, opts.height / 2, 0), mat);
  mesh.position.copy(opts.at);
  const to = opts.toward ?? new T.Vector3();
  mesh.rotation.y = Math.atan2(to.x - opts.at.x, to.z - opts.at.z);
  mesh.renderOrder = -5;
  return mesh;
}

/** `k` 0..1: solid in front, thinner behind. */
const back = (c: CanvasRenderingContext2D, k: number, fn: () => void) => {
  c.save();
  c.globalAlpha = k;
  fn();
  c.restore();
};
const path = (c: CanvasRenderingContext2D, pts: [number, number][]) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};

/**
 * Ready-made drawings for `farCard`, each filling the card it's given. All of them are loom parts at the size of
 * mountains. `giants.heddles(c, w, h)`, or pass one straight in: `farCard(opts, giants.heddles)`.
 */
export const giants = {
  /** Two frames of wires a kilometre tall, one lifted. Wide card, about 4:3. */
  heddles(c: CanvasRenderingContext2D, w: number, h: number) {
    const r = random(11);
    for (const [k, dx, dy] of [
      [0.5, 0.06, -0.1],
      [1, -0.04, 0],
    ])
      back(c, k, () => {
        c.translate(w * dx, h * dy);
        const top = h * 0.14,
          beam = h * 0.045;
        c.fillRect(w * 0.1, top, w * 0.8, beam);
        c.fillRect(w * 0.1, h * 0.74, w * 0.8, beam * 0.8);
        for (const x of [0.1, 0.86]) c.fillRect(w * x, top - h * 0.03, w * 0.04, h * 0.95);
        // Hangers go up out of the picture.
        for (const x of [0.27, 0.72]) {
          c.fillRect(w * x, 0, w * 0.008, top);
          path(c, [
            [w * (x - 0.03), top],
            [w * (x + 0.004), top - h * 0.05],
            [w * (x + 0.038), top],
          ]);
        }
        for (let i = 0; i < 44; i++) {
          if (r() < 0.12) continue; // lost wires
          const x = w * (0.16 + (i / 43) * 0.68),
            eye = h * (0.44 + (i % 2) * 0.03),
            cut = r() < 0.08 ? 0.3 + r() * 0.3 : 1;
          c.fillRect(x, top, Math.max(1, w * 0.0025), (h * 0.74 - top) * cut);
          if (cut === 1) {
            c.beginPath();
            c.ellipse(x + 0.5, eye, w * 0.004, h * 0.014, 0, 0, 7);
            c.fill();
          }
        }
      });
  },
  /** A wound tower with a waist of thread and a cracked flange. Tall card, about 2:3. */
  bobbin(c: CanvasRenderingContext2D, w: number, h: number) {
    const r = random(23),
      mid = w / 2;
    const flange = (y: number, half: number, thick: number) => {
      path(c, [
        [mid - half, y],
        [mid - half * 0.9, y - thick],
        [mid + half * 0.9, y - thick],
        [mid + half, y],
        [mid + half * 0.72, y + thick * 0.8],
        [mid - half * 0.72, y + thick * 0.8],
      ]);
    };
    c.fillRect(mid - w * 0.05, 0, w * 0.1, h);
    c.fillRect(mid - w * 0.012, 0, w * 0.024, h);
    flange(h * 0.16, w * 0.4, h * 0.025);
    // Thread, wound in uneven courses, so the outline wavers.
    let half = w * 0.2;
    for (let y = h * 0.18; y < h * 0.86; y += h * 0.012) {
      half += (w * (0.27 + 0.07 * Math.sin((y / h) * 9)) - half) * 0.3 + (r() - 0.5) * w * 0.02;
      c.fillRect(mid - half, y, half * 2, h * 0.013);
    }
    flange(h * 0.88, w * 0.47, h * 0.03);
    // Loose ends leave it for somewhere off the card.
    c.lineWidth = Math.max(1, w * 0.006);
    for (const [y, s] of [
      [0.3, 1],
      [0.42, 1],
      [0.55, -1],
    ]) {
      c.beginPath();
      c.moveTo(mid + s * w * 0.28, h * y);
      c.quadraticCurveTo(mid + s * w * 0.4, h * (y + 0.12), mid + (s * w) / 2, h * (y + 0.02));
      c.stroke();
    }
    // Lived in: a stair of little balconies.
    for (let i = 0; i < 9; i++) c.fillRect(mid + (i % 2 ? 1 : -1) * w * 0.31 - w * 0.03, h * (0.24 + i * 0.065), w * 0.06, h * 0.006);
  },
  /** A thimble-bell on a chain as thick as a street. Tall card. */
  bell(c: CanvasRenderingContext2D, w: number, h: number) {
    const mid = w / 2;
    for (let y = 0; y < h * 0.34; y += h * 0.05) {
      c.lineWidth = w * 0.022;
      c.beginPath();
      c.ellipse(mid, y + h * 0.025, w * (Math.round(y / (h * 0.05)) % 2 ? 0.012 : 0.036), h * 0.03, 0, 0, 7);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(mid - w * 0.36, h * 0.84);
    c.bezierCurveTo(mid - w * 0.28, h * 0.62, mid - w * 0.25, h * 0.36, mid, h * 0.35);
    c.bezierCurveTo(mid + w * 0.25, h * 0.36, mid + w * 0.28, h * 0.62, mid + w * 0.36, h * 0.84);
    c.closePath();
    c.fill();
    c.fillRect(mid - w * 0.4, h * 0.83, w * 0.8, h * 0.035);
    // The dimples of a thimble let the sky through.
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = 0.35;
    for (let j = 0; j < 7; j++)
      for (let i = -4; i <= 4; i++) {
        const wide = w * (0.17 + j * 0.02);
        if (Math.abs(i + (j % 2) / 2) > 4) continue;
        c.beginPath();
        c.ellipse(mid + ((i + (j % 2) / 2) / 4.4) * wide, h * (0.44 + j * 0.05), w * 0.01, h * 0.008, 0, 0, 7);
        c.fill();
      }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.fillRect(mid - w * 0.012, h * 0.86, w * 0.024, h * 0.08);
    path(c, [
      [mid - w * 0.05, h * 0.94],
      [mid, h * 0.91],
      [mid + w * 0.05, h * 0.94],
      [mid, h * 0.99],
    ]);
  },
  /** A town's worth of arches carrying something that no longer runs. Very wide card. */
  bridge(c: CanvasRenderingContext2D, w: number, h: number) {
    const r = random(41),
      deck = h * 0.34,
      n = 7;
    c.fillRect(0, deck, w, h * 0.07);
    c.fillRect(0, deck - h * 0.03, w, h * 0.012);
    for (let i = 0; i <= n * 4; i++) c.fillRect((i / (n * 4)) * w, deck - h * 0.03, Math.max(1, w * 0.002), h * 0.04);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * w,
        pier = (w / n) * 0.2;
      path(c, [
        [x - pier * 0.5, deck],
        [x + pier * 0.5, deck],
        [x + pier * 0.8, h],
        [x - pier * 0.8, h],
      ]);
      // The haunches of the arch either side of a pier.
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + s * pier * 0.4, deck);
        c.lineTo(x + (s * w) / n / 2, deck);
        c.lineTo(x + (s * w) / n / 2, deck + h * 0.09);
        c.quadraticCurveTo(x + s * (w / n) * 0.2, deck + h * 0.12, x + s * pier * 0.55, deck + h * 0.42);
        c.closePath();
        c.fill();
      }
      // Somebody built on top of it.
      let at = x - pier;
      while (at < x + pier) {
        const bw = pier * (0.3 + r() * 0.5),
          bh = h * (0.05 + r() * 0.13);
        c.fillRect(at, deck - bh, bw, bh);
        path(c, [
          [at - bw * 0.1, deck - bh],
          [at + bw / 2, deck - bh - h * 0.05],
          [at + bw * 1.1, deck - bh],
        ]);
        at += bw;
      }
    }
  },
  /** The comb that beats: a wall of teeth with gaps where it has lost some. */
  reed(c: CanvasRenderingContext2D, w: number, h: number) {
    const r = random(67);
    c.fillRect(0, h * 0.06, w, h * 0.09);
    c.fillRect(0, 0, w, h * 0.03);
    for (let i = 0; i < 72; i++) {
      if (r() < 0.07) continue;
      const x = (i / 72) * w,
        long = r() < 0.06 ? 0.3 + r() * 0.4 : 1;
      c.fillRect(x, h * 0.1, (w / 72) * 0.45, h * 0.9 * long);
    }
  },
  /** Boat-shaped, hollow, with its quill still in it. Wide card. */
  shuttle(c: CanvasRenderingContext2D, w: number, h: number) {
    c.beginPath();
    c.moveTo(0, h * 0.42);
    c.bezierCurveTo(w * 0.2, h * 0.16, w * 0.35, h * 0.1, w * 0.5, h * 0.1);
    c.bezierCurveTo(w * 0.65, h * 0.1, w * 0.8, h * 0.16, w, h * 0.42);
    c.bezierCurveTo(w * 0.8, h * 0.8, w * 0.65, h * 0.9, w * 0.5, h * 0.9);
    c.bezierCurveTo(w * 0.35, h * 0.9, w * 0.2, h * 0.8, 0, h * 0.42);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.ellipse(w / 2, h * 0.44, w * 0.23, h * 0.2, 0, 0, 7);
    c.fill();
    c.globalCompositeOperation = 'source-over';
    c.fillRect(w * 0.27, h * 0.4, w * 0.46, h * 0.07);
    c.beginPath();
    c.ellipse(w * 0.48, h * 0.44, w * 0.13, h * 0.13, 0, 0, 7);
    c.fill();
    // Lamps of whoever lives along the keel.
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 12; i++) c.fillRect(w * (0.3 + i * 0.035), h * 0.74, Math.max(1, w * 0.004), Math.max(1, h * 0.03));
    c.globalCompositeOperation = 'source-over';
  },
};

/**
 * A shuttle the size of a cathedral, crossing behind everything once every few minutes. Add `mesh` to mason.group and
 * call `update(dt)`. It goes from `a` to `b`, waits out of sight, and comes back.
 */
export function passing(a: V3, b: V3, length: number, color: number, seconds = 90) {
  const mesh = farCard({ at: a, width: length, height: length * 0.24, color, px: 256, fade: 0.01, toward: new T.Vector3() }, giants.shuttle);
  let t = seconds * 0.3;
  const trip = seconds * 1.5;
  return {
    mesh,
    update(dt: number) {
      t = (t + dt) % (trip * 2);
      const back_ = t > trip,
        k = Math.min(1, (back_ ? t - trip : t) / seconds),
        // Thrown, not driven: quick away, slow to arrive.
        s = 1 - (1 - k) ** 1.6;
      mesh.position.lerpVectors(back_ ? b : a, back_ ? a : b, s);
      if (!calm) mesh.position.y += Math.sin(t * 0.21) * length * 0.01;
      mesh.visible = k < 1;
    },
  };
}
