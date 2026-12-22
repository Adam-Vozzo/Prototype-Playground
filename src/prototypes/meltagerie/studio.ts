import {
  ACESFilmicToneMapping, Color, DataTexture, EquirectangularReflectionMapping,
  FloatType, PCFShadowMap, PMREMGenerator, RGBAFormat, Vector3,
} from 'three';
import type { Scene, WebGLRenderer } from 'three';

// Long softboxes, overhead scrim and a pair of narrow light strips.
// Bake the lights at HDR intensity so polished metal and a wet film
// reflect the same studio, even when viewed from the opposite side.
function lightTent() {
  const width = 768, height = 384;
  const data = new Float32Array(width * height * 4);
  const d = new Vector3(), col = new Color();
  function panel(x: number, y: number, z: number, w: number, h: number, tint: number, power: number) {
    const axis = new Vector3(x, y, z).normalize();
    const right = new Vector3(-z, 0, x).normalize(), up = axis.clone().cross(right);
    const rad = new Color(tint).multiplyScalar(power);
    return () => {
      const t = d.dot(axis);
      if (t < 0.18) return;
      const dx = Math.abs(right.dot(d) / (w * t)), dy = Math.abs(up.dot(d) / (h * t));
      const v = Math.max(0, Math.min(1, (1.02 - Math.max(dx, dy)) * 28));
      if (v > 0) {
        const f = v * (1 - 0.25 * dy);
        col.r += rad.r * f;
        col.g += rad.g * f;
        col.b += rad.b * f;
      }
    };
  }
  const lights = [
    panel(-5, 7, 3, 0.49, 0.27, 0xfff3e3, 9),
    panel(-5, 7, 3, 0.41, 0.17, 0xfff4ee, 3),
    panel(4, 3, -5, 0.61, 0.11, 0xb8ddff, 12),
    panel(-4, 0.7, -5, 0.085, 0.52, 0xff925a, 11),
    panel(3, 0.2, 2, 0.055, 0.64, 0xffd3ab, 5),
    panel(0.8, 7, 0.4, 0.25, 0.85, 0xeacfc1, 1.7),
    panel(1, -0.7, -5, 0.71, 0.025, 0xd1e5ff, 3.5),
  ];
  for (let y = 0; y < height; y++) {
    const el = Math.PI * ((y + 0.5) / height - 0.5);
    const grey = 0.009 + 0.14 * Math.max(0, Math.sin(el));
    for (let x = 0; x < width; x++) {
      const az = Math.PI * 2 * ((x + 0.5) / width - 0.5);
      d.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      col.setRGB(1.05 * grey, grey, 0.97 * grey);
      for (const light of lights) light();
      const i = (y * width + x) * 4;
      col.toArray(data, i);
      data[i + 3] = 1;
    }
  }
  const map = new DataTexture(data, width, height, RGBAFormat, FloatType);
  map.mapping = EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

export function studio(scene: Scene, renderer: WebGLRenderer) {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const generator = new PMREMGenerator(renderer);
  const map = lightTent();
  const target = generator.fromEquirectangular(map);
  scene.environment = target.texture;
  scene.background = new Color('#161416');
  map.dispose();
  generator.dispose();
  return () => target.dispose();
}
