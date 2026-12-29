import * as T from 'three';
import { boostPads } from './boosts';
import type { casting } from './casting';

type Point = [number, number, number];

// Walk-over LED pavers seated like the channel grilles on the apron.
// The stainless frame, compressible gasket and lens meet edge to edge.
// The 12 mm bevel is below a sole. Contact follows the roof under it.
export function treads(forms: ReturnType<typeof casting>, scene: T.Scene) {
  const position: number[] = [],
    panel: number[] = [],
    index: number[] = [];
  for (const { x, y, d, width, depth, dy } of boostPads()) {
    const trim = forms.at(d).trim;
    const at = (u: number, v: number, h: number): Point => [x + u, y + dy * v + h, -d - v];
    const rim = (inset: number, h: number) => {
      const a = width / 2 - inset;
      return [at(-a, inset, h), at(a, inset, h), at(a, depth - inset, h), at(-a, depth - inset, h)];
    };
    let outer = rim(0, -0.003);
    function seat(inset: number, h: number, color: number) {
      const inner = rim(inset, h);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        trim.face(outer[i], outer[j], inner[j], inner[i], color);
      }
      outer = inner;
    }
    seat(0.015, 0.006, 0x213030);
    seat(0.024, 0.012, 0x889591);
    seat(0.084, 0.012, 0x465052);
    seat(0.091, 0.009, 0x212c2e);
    seat(0.099, 0.009, 0x131c1b);
    seat(0.104, 0.011, 0x647771);
    // Retaining screws in the two long frame members with an inset socket.
    for (const sign of [-1, 1]) {
      const u = sign * (width / 2 - 0.054);
      for (const v of [0.14, depth * 0.35, depth * 0.65, depth - 0.14]) {
        const p = (r: number, i: number, h: number) =>
          at(u + r * Math.cos((i * Math.PI) / 9), v + r * Math.sin((i * Math.PI) / 9), h);
        for (let i = 0; i < 18; i++) {
          const face = (r: number, h: number, s: number, k: number, c: number) =>
            trim.face(p(r, i, h), p(r, i + 1, h), p(s, i + 1, k), p(s, i, k), c);
          face(0.019, 0.0118, 0.016, 0.014, 0x263333);
          face(0.016, 0.014, 0.0058, 0.014, 0x98a7a3);
          if (i % 6 === 0)
            trim.face(
              p(0.0058, i, 0.014),
              p(0.0058, i + 3, 0.014),
              p(0.0058, i + 6, 0.014),
              at(u, v, 0.014),
              0x172626,
            );
        }
      }
    }
    const base = position.length / 3;
    const columns = Math.round((width - 0.208) / 0.044);
    const rows = Math.round(((depth - 0.208) * Math.hypot(1, dy)) / 0.044);
    for (const [i, pt] of outer.entries()) {
      position.push(...pt);
      panel.push(i === 1 || i === 2 ? 1 : 0, i < 2 ? 0 : 1, columns, rows);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // One draw for every display. Resolve the square lenses where the camera
  // can see them and integrate them at grazing angles to avoid moiré.
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geo.setAttribute('panel', new T.Float32BufferAttribute(panel, 4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const clock = { value: 0 };
  const lens = new T.MeshStandardMaterial({ color: 0x1b2e2a, roughness: 0.45, metalness: 0.18 });
  lens.onBeforeCompile = (shader) => {
    shader.uniforms.pulseTime = clock;
    shader.vertexShader =
      'attribute vec4 panel; varying vec4 vPad;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPad = panel;');
    shader.fragmentShader =
      'uniform float pulseTime; varying vec4 vPad;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec2 st = vPad.xy * vPad.zw;
        vec2 cell = abs(fract(st) - .5);
        vec2 footprint = fwidth(st);
        float lod = 1. - smoothstep(.22, 1., max(footprint.x, footprint.y));
        float edge = max(cell.x, cell.y);
        float glass = mix(.76, 1. - smoothstep(.365,.485,edge), lod);
        vec2 uv = mix(vPad.xy, (floor(st) + .5) / vPad.zw, lod);
        float x = abs(uv.x - .5) * 2.;
        float row = uv.y * 3. + x * .51;
        float dist = abs(fract(row - .22) - .5);
        float margin = max(.035, fwidth(vPad.y * 3.) + fwidth(vPad.x));
        float lamp = 1. - smoothstep(.125 - margin, .18 + margin, dist);
        lamp *= 1. - smoothstep(.77, .86, x);
        float glow = exp(-4.6 * dist) * (1. - smoothstep(.7, .98, x));
        float run = .5 + .5 * cos(6.28318 * (row / 3. - pulseTime * .84));
        float power = .73 + .27 * run * run;
        diffuseColor.rgb *= .18 + 1.3 * glass;
        totalEmissiveRadiance += vec3(.058,1.,.096) * power * (lamp * (.18 + 1.52 * glass) + .21 * glow);
      `,
      );
  };
  const mesh = new T.Mesh(geo, lens);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return (time: number) => {
    clock.value = time;
  };
}
