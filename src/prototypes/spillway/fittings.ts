import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type Point = [number, number, number];
type Section = [number, number];

// A small static probe, prefiltered by the renderer. These are service
// fittings in covered galleries. The adjacent wall and the open bays
// break up the sky reflection, especially on cylinders and the bowl.
function gallery(front: number) {
  const w = 256,
    h = 128;
  const data = new Uint16Array(w * h * 4);
  const colour = new T.Color();
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const elevation = (j / h - 0.5) * Math.PI,
        azimuth = (i / w - 0.5) * 2 * Math.PI,
        y = Math.sin(elevation),
        x = front * Math.cos(azimuth) * Math.cos(elevation),
        z = Math.sin(azimuth) * Math.cos(elevation);
      const behind = x < -0.26 && Math.abs(z) < -3 * x;
      const pier = Math.abs(Math.cos(azimuth * 5 + 0.7)) < 0.18;
      const roof = y > 0.73 || (y > 0.2 && x < -0.1);
      if (y < -0.25) {
        colour.setRGB(0.38, 0.39, 0.39).multiplyScalar(y < -0.74 || behind ? 0.48 : 1.3);
      } else if (behind) {
        colour.setRGB(0.032, 0.055, 0.056);
      } else if (roof) {
        const strip = Math.abs(x - 0.25) < 0.07 || Math.abs(x - 0.58) < 0.06;
        colour.setRGB(0.11, 0.13, 0.14).multiplyScalar(strip ? 12 : 0.72);
      } else if (pier || y < 0.096) {
        colour.setRGB(0.32, 0.33, 0.34).multiplyScalar(pier || y < -0.12 ? 0.81 : 0.19);
      } else {
        colour.setRGB(1.43, 1.59, 1.79).multiplyScalar(y < 0.31 ? 0.93 : 1.23);
      }
      const k = 4 * (i + w * j);
      data[k] = T.DataUtils.toHalfFloat(colour.r);
      data[k + 1] = T.DataUtils.toHalfFloat(colour.g);
      data[k + 2] = T.DataUtils.toHalfFloat(colour.b);
      data[k + 3] = T.DataUtils.toHalfFloat(1);
    }
  const texture = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

// One draw per nearby group, independently culled on long runs. Keep the
// recessed seals dark and vary the polish between spun and brushed parts.
export function fittings(scene: T.Scene, front = 1) {
  const parts: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, at: Point, tint = 0xdededa, axis: Point = [0, 1, 0]) {
    if (axis[1] !== 1)
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...axis).normalize()),
      );
    g.translate(...at);
    const c = new T.Color(tint);
    const n = g.getAttribute('position').count;
    const attr = new T.Float32BufferAttribute(new Float32Array(n * 3), 3);
    for (let i = 0; i < n; i++) attr.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute('color', attr);
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  function turn(at: Point, profile: Section[], axis: Point = [0, 1, 0], tint?: number, n = 32) {
    add(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        n,
      ),
      at,
      tint,
      axis,
    );
  }
  function round(at: Point, width: number, height: number, depth: number, r: number, tint?: number) {
    add(new RoundedBoxGeometry(width, height, depth, 2, r), at, tint);
  }
  function rod(a: Point, b: Point, r: number, tint?: number, sides = 24) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const mid = start.clone().lerp(end, 0.5);
    add(
      new T.CylinderGeometry(r, r, start.distanceTo(end), sides),
      mid.toArray(),
      tint,
      end.sub(start).normalize().toArray(),
    );
  }
  function bend(points: Point[], r: number, tint?: number) {
    const path = new T.CatmullRomCurve3(points.map((pt) => new T.Vector3(...pt)));
    add(new T.TubeGeometry(path, 42, r, 28), [0, 0, 0], tint);
  }
  function build() {
    if (!parts.length) return;
    const geometry = mergeGeometries(parts);
    parts.length = 0;
    const material = new T.MeshStandardMaterial({
      metalness: 0.94,
      roughness: 0.19,
      envMap: gallery(front),
      envMapIntensity: 0.89,
      vertexColors: true,
    });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 vSteel;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSteel=position;');
      shader.fragmentShader =
        'varying vec3 vSteel;\n' +
        shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `
        // Fine directional brush marks. Suppress subpixel scratches in motion.
        vec2 st=vec2(vSteel.z*55.+vSteel.y*12.,vSteel.x*755.+vSteel.y*547.);
        vec3 cell=fract(floor(st).xyx*vec3(.1031,.103,.0973));
        cell+=dot(cell,cell.yzx+33.33);
        float grain=fract((cell.x+cell.y)*cell.z)-.5;
        grain*=1.-smoothstep(.28,1.03,length(fwidth(st)));
        float roughnessFactor=roughness+.042*grain;
        diffuseColor.rgb*=1.+grain*.04;
      `,
        );
    };
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return { add, rod, turn, round, bend, build };
}
