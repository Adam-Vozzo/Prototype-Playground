import * as T from 'three';

// Store one depth target per shaded pose. Orbiting can reuse the depth data,
// while a moving sleeve or head needs a new shadow for that animation sample.
export function garmentShadows() {
  const size = 1024;
  const light = new T.OrthographicCamera(-1.65, 1.65, 2.9, -2.9, 0.1, 14);
  light.layers.set(3);
  const depth = new T.MeshDepthMaterial({ side: T.BackSide, colorWrite: false });
  const maps = new Map<number, { target: T.WebGLRenderTarget; projection: T.Matrix4; version: number }>();
  let version = 0;
  const center = new T.Vector3(0, 3, 0);
  const uniforms = {
    shadowMapDepth: { value: null as T.DepthTexture | null },
    toLight: { value: new T.Matrix4() },
  };
  function apply(renderer: T.WebGLRenderer, scene: T.Scene, group: T.Group, panel: number, night: boolean) {
    group.updateMatrixWorld(true);
    let map = maps.get(panel);
    if (!map) {
      const target = new T.WebGLRenderTarget(size, size * 2, {
        depthTexture: new T.DepthTexture(size, size * 2, T.UnsignedIntType),
      });
      map = { target, projection: new T.Matrix4(), version: -1 };
      maps.set(panel, map);
    }
    if (map.version !== version) {
      const { target, projection } = map;
      if (night) light.position.set(-0.64, 1, 0.8);
      else light.position.set(0.69, 1, 1.38);
      light.position.normalize().multiplyScalar(7).applyQuaternion(group.quaternion).add(center);
      light.lookAt(center);
      light.updateMatrixWorld();
      const previous = scene.overrideMaterial;
      const destination = renderer.getRenderTarget();
      scene.overrideMaterial = depth;
      renderer.setRenderTarget(target);
      renderer.clearDepth();
      renderer.render(scene, light);
      renderer.setRenderTarget(destination);
      scene.overrideMaterial = previous;
      projection.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse).multiply(group.matrixWorld);
      map.version = version;
    }
    uniforms.shadowMapDepth.value = map.target.depthTexture;
    uniforms.toLight.value.copy(group.matrixWorld).invert().premultiply(map.projection);
  }
  return {
    uniforms,
    apply,
    invalidate() {
      version++;
    },
    dispose() {
      depth.dispose();
      for (const map of maps.values()) map.target.dispose();
      maps.clear();
    },
  };
}
