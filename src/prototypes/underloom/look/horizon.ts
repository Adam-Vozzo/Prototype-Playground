import * as T from 'three';
import type { V3 } from '../game/types';

/**
 * A flat, unlit, unfogged silhouette far away: the thing that is ten times too big. Draw it in white on clear;
 * it takes `color` (usually palette.far). Add the mesh to mason.group. Upright, facing `toward`.
 */
export function farCard(
  opts: { at: V3; width: number; height: number; color: number; toward?: V3; px?: number; fade?: number },
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
): T.Mesh {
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
    uniforms: { map: { value: map }, color: { value: new T.Color(opts.color) }, fade: { value: opts.fade ?? 0.35 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `varying vec2 v; uniform sampler2D map; uniform vec3 color; uniform float fade;
      void main(){ float a = texture2D(map, v).a * smoothstep(0., max(.001, fade), v.y); if(a < .01) discard; gl_FragColor = vec4(color, a);
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(opts.width, opts.height).translate(0, opts.height / 2, 0), mat);
  mesh.position.copy(opts.at);
  const to = opts.toward ?? new T.Vector3();
  mesh.rotation.y = Math.atan2(to.x - opts.at.x, to.z - opts.at.z);
  mesh.renderOrder = -5;
  return mesh;
}
