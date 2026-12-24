import * as T from 'three';
import type { Mason } from '../areas/mason';
import { air } from './materials';

/** STAND-IN water: a flat tinted sheet plus the zone that makes it swimmable. `y` is the surface, `depth` goes down. */
export function water(m: Mason, x: number, y: number, z: number, w: number, d: number, depth: number, color = 0x3f5f5c) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { ...air, color: { value: new T.Color(color) } },
      transparent: true,
      vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform vec3 color; void main(){ gl_FragColor = vec4(color, .8);
        #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.position.copy(m.world(x, y, z));
  m.group.add(mesh);
  return m.zone('water', x, y - depth, z, w, depth, d);
}
