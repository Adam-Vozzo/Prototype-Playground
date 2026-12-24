import * as T from 'three';
import type { Game } from '../game/types';

/** Draws the scene at the game's internal resolution, then to the screen. */
export function makePost(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(4, 4, { samples: 0, type: T.HalfFloatType });
  target.texture.magFilter = T.LinearFilter;
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { t: { value: target.texture }, hurt: { value: 0 } },
      depthTest: false,
      vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float hurt;
        void main(){ vec3 c = texture2D(t, v).rgb; float d = length(v - .5);
        c *= 1. - .35 * smoothstep(.45, .85, d); c = mix(c, vec3(.45,.06,.04), hurt * smoothstep(.2,.8,d));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        }`,
    }),
  );
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new T.Scene();
  scene.add(quad);
  return {
    /** Lines of vertical resolution to draw at. */
    size(w: number, h: number, lines: number) {
      const k = Math.min(1, lines / h);
      target.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    },
    render(game: Game) {
      renderer.setRenderTarget(target);
      renderer.render(game.scene, game.camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    },
    /** 0..1 red edge after a blow. */
    hurt(v: number) {
      quad.material.uniforms.hurt.value = v;
    },
    dispose() {
      target.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
export type Post = ReturnType<typeof makePost>;
