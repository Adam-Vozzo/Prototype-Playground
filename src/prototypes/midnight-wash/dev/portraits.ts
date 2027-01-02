import * as THREE from 'three';
import { fetchCar, loadCars, makeCar, type CarLook } from '../cars/cars';
import { liveriesReady } from '../cars/liveries';
import { styleOf } from '../cars/looks';
import type { CarState } from '../core/types';
import { applyMood, shared } from '../paint/materials';
import { Night } from '../paint/mood';
import { Painter } from '../paint/painter';
import { RIVALS } from '../run/rivals';
import { asLight, CARS, wears } from '../run/cars';

/**
 * The cars on their own, with nothing round them, for the menus (ui/portraits.ts). Only scripts/midnight-wash/portraits.mjs loads this.
 * The game's own painter does the work. Its last step is changed in two ways: it also says how much of each dot is car, ink or shadow,
 * and the half of an outline that lies outside the car is drawn over the car's colour, not over whatever is behind. So no edge remembers a background.
 * Shadows are painted apart, one for each body: soft all over, they'd weigh more than the cars do.
 */
export interface View { /** Picture, in CSS pixels. */ width: number; height: number; /** Device pixels each. */ scale: number; /** Pictures laid over each other, a part of a dot apart, for smooth edges. */ passes: number;
  /** Degrees off the nose; metres away; metres up; degrees of lens; where it looks: along the car (+ to the tail), up. */ turn: number; away: number; up: number; fov: number; look: [number, number];
  /** The light: minutes after 21:00, and where the car stands between the street lamps. */ clock: number; s: number; d: number; /** How strong the headlamps and the shadow are, 0–1. */ lamps: number; shadow: number }

export const bodies = (): string[] => [...new Set(everyone().map((l) => styleOf(l.look.who, l.look.id).body))];
export const everyone = (): { name: string; look: CarLook }[] => [
  ...CARS.flatMap((c) => c.paints.map((_, i) => ({ name: `${c.id}-${i}`, look: wears(c.id, i) }))),
  ...RIVALS.map((r) => ({ name: `rival-${r.id}`, look: { id: r.car, paint: asLight(r.paint), crew: r.crew, who: r.id } })),
];

const swap = (src: string, was: string, now: string): string => { if (src.split(was).length !== 2) throw new Error(`painter.ts has changed: looked for "${was}"`); return src.replace(was, now); };
/** Painter's last step, with an alpha. */
function cutOut(src: string): string {
  src = swap(src, 'uniform sampler2D tWash,', 'uniform sampler2D tColor; uniform float uShadow;\nuniform sampler2D tWash,');
  src = swap(src, '  vec4 xa = texture(', `  float inked = 0.0, own = step(0.7, g0.a);
  if (own < 0.5) { vec4 s = vec4(0.0); for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 q = vUv + vec2(i, j) * uPx; float k = step(0.7, texture(tGuide, q).a) / float(1 + i * i + j * j); s += vec4(texture(tWash, q).rgb, 1.0) * k; } c = s.a > 0.0 ? s.rgb / s.a : vec3(0.1); }
  vec4 xa = texture(`);
  src = swap(src, '    c = mix(c, c * vec3(0.34, 0.24, 0.42)', '    inked = line; if (own < 0.5) line = 1.0;\n    c = mix(c, c * vec3(0.34, 0.24, 0.42)');
  // What the shadow and the windows let through is in the scene's alpha; light counts as its square root on screen.
  return swap(src, '  o = vec4(c, 1.0);', `  if (own > 0.5) { o = vec4(c, 1.0); return; }
  float a = 1.0 - sqrt(clamp(texture(tColor, u).a, 0.0, 1.0)); vec3 p = min(texture(tWash, u).rgb, vec3(a));
  if (uShadow > 0.0) { vec2 in_ = smoothstep(vec2(0.0), vec2(0.13, 0.05), min(vUv, 1.0 - vUv)); a *= uShadow * in_.x * in_.y; p = vec3(0.05, 0.045, 0.17) * a; } // gone by the edge of the picture, and darker than any page it lies on
  o = vec4(mix(p, c, inked), mix(a, 1.0, inked));`);
}

export async function studio(v: View): Promise<(look: CarLook, shadow?: boolean) => Uint8ClampedArray> {
  await Promise.all([loadCars(), liveriesReady()]); await Promise.all(everyone().map((l) => fetchCar(l.look)));
  const painter = new Painter(document.createElement('canvas')), P = painter as unknown as { picture: THREE.ShaderMaterial; scene: THREE.WebGLRenderTarget; go(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null): void };
  painter.scale = v.scale; painter.smooth = false; painter.resize(v.width, v.height);
  const W = Math.round(v.width * v.scale), H = Math.round(v.height * v.scale), out = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  P.picture.fragmentShader = cutOut(P.picture.fragmentShader); Object.assign(P.picture.uniforms, { tColor: { value: P.scene.textures[0] }, uShadow: { value: 0 } });
  const go = P.go.bind(painter); P.go = (m, to) => go(m, to ?? out);

  applyMood(new Night().mood(v.clock, 'bayshore', { rain: 0, wet: 0, fog: 0 }, 1), 'bayshore');
  shared.uTall.value = v.height; /* so the vans carry their pictures, as they do from this far off, not their small print */ shared.uBeam.value = 0; shared.uTime.value = 0;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(v.fov, v.width / v.height, 0.2, 400), a = THREE.MathUtils.degToRad(v.turn);
  cam.position.set(Math.sin(a) * v.away, v.up, -Math.cos(a) * v.away); cam.lookAt(0, v.look[1], v.look[0]); cam.updateMatrixWorld(true);
  // Nothing at all, behind everything: black, and all of it showing.
  const none = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthWrite: false, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.9999, 1.0); }',
    fragmentShader: 'precision highp float; layout(location = 0) out vec4 o; layout(location = 1) out vec4 g; void main() { o = vec4(0.0, 0.0, 0.0, 1.0); g = vec4(0.0); }' })); none.frustumCulled = false; none.renderOrder = -1; scene.add(none);
  const state = { s: v.s, d: v.d, vs: 0, vd: 0, speed: 0, yaw: 0, steer: 0, throttle: 0, braking: false, boosting: false, slide: 0, ax: 0, ay: 0, rev: 0.12, heave: 0, scrape: 0, bite: 0, flash: 0, body: 60, stats: { bodyMax: 60 } } as unknown as CarState;

  return (look, shadow = false) => {
    const car = makeCar(look); car.power = v.lamps; scene.add(car.root); car.update(state, 1 / 60); P.picture.uniforms.uShadow!.value = shadow ? v.shadow : 0;
    car.root.traverse((o) => { if (o instanceof THREE.Mesh && (o.renderOrder === 1) !== shadow) o.visible = false; });
    const sum = new Float32Array(W * H * 4), one = new Float32Array(W * H * 4);
    for (let n = 0; n < v.passes; n++) {
      cam.setViewOffset(W, H, ((n + 0.5) / v.passes) - 0.5, ((n * 0.618034) % 1) - 0.5, W, H); painter.render(scene, cam);
      painter.renderer.readRenderTargetPixels(out, 0, 0, W, H, one); for (let i = 0; i < one.length; i++) sum[i]! += one[i]!;
    }
    scene.remove(car.root); car.dispose();
    const px = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, A = sum[i + 3]!; px[o + 3] = (A / v.passes) * 255; if (A > 0) for (let k = 0; k < 3; k++) px[o + k] = (sum[i + k]! / A) * 255; }
    return px;
  };
}
