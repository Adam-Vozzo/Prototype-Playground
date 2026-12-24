import * as T from 'three';
import type { Walker } from './walk';

// Unlit, hand-painted GLBs. Render only the figures to a small overhead
// matte and shear it toward the quay. A single receiver keeps shadows
// translucent even where arms, coat tails and feet overlap.
export function castShadows(scene: T.Scene, cast: Walker[], renderer: T.WebGLRenderer) {
  const still = new T.WebGLRenderTarget(1760, 880, { minFilter: T.LinearFilter });
  const map = new T.WebGLRenderTarget(1280, 640, { minFilter: T.LinearFilter });
  const sun = new T.OrthographicCamera(-18, 18, 9, -9, 0.1, 25);
  sun.position.set(4, 17, 1);
  sun.rotation.x = -Math.PI / 2;
  sun.layers.set(2);
  sun.projectionMatrix.multiply(new T.Matrix4().set(1, 0, 0.43, 7.31, 0, 1, -0.27, -4.59, 0, 0, 1, 0, 0, 0, 0, 1));
  sun.projectionMatrixInverse.copy(sun.projectionMatrix).invert();
  // Capture the architecture once. Set the far plane just above the quay
  // to exclude the pavement while preserving the cutouts in trees and railings.
  scene.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent && o.material.fog) o.layers.enable(3);
  });
  const bake = new T.OrthographicCamera(-22, 22, 11, -11, 0.1, 16.94);
  bake.position.copy(sun.position);
  bake.rotation.copy(sun.rotation);
  bake.projectionMatrix.multiply(
    new T.Matrix4().set(1, 0, 0.43, 7.31, 0, 1, -0.27, -4.59, 0, 0, 1, 0, 0, 0, 0, 1),
  );
  bake.projectionMatrixInverse.copy(bake.projectionMatrix).invert();
  bake.layers.set(3);
  for (const person of cast)
    person.node.traverse((child) => {
      child.layers.disable(3);
      if (child instanceof T.Mesh && !child.material.transparent) child.layers.enable(2);
    });
  renderer.setRenderTarget(still);
  renderer.setClearColor(0, 0);
  renderer.render(scene, bake);
  renderer.setRenderTarget(null);
  renderer.setClearColor(0, 1);
  const penumbra = new T.MeshBasicMaterial({
    map: still.texture,
    transparent: true,
    depthWrite: false,
    opacity: 0.37,
    color: 0x14142b,
  });
  penumbra.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 p=vec2(.00094,.00188);
      diffuseColor.a*=(texture2D(map,vMapUv).a * .4 +
        (texture2D(map,vMapUv+p).a + texture2D(map,vMapUv-p).a+
         texture2D(map,vMapUv+vec2(p.x,-p.y)).a+texture2D(map,vMapUv+vec2(-p.x,p.y)).a)*.15);
    `,
    );
  };
  const ground = new T.Mesh(new T.PlaneGeometry(44, 22), penumbra);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(4, -0.003, 1);
  scene.add(ground);
  // Use only texture alpha from the matte, independent of the original dyes.
  const shade = new T.MeshBasicMaterial({
    map: map.texture,
    transparent: true,
    depthWrite: false,
    opacity: 0.41,
    color: 0x25142b,
  });
  shade.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.a *= texture2D(map,vMapUv).a;',
    );
  };
  const receiver = new T.Mesh(new T.PlaneGeometry(36, 18), shade);
  receiver.position.set(4, 0.004, 1);
  receiver.rotation.x = -Math.PI / 2;
  scene.add(receiver);
  return {
    draw() {
      renderer.setRenderTarget(map);
      renderer.setClearColor(0, 0);
      renderer.render(scene, sun);
      renderer.setRenderTarget(null);
      renderer.setClearColor(0, 1);
    },
    dispose() {
      still.dispose();
      map.dispose();
    },
  };
}
