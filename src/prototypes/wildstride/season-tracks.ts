import * as T from 'three';
import { ground, riverZ } from './geography';
import type { Print } from './field-feet';
import type { Weather } from './seasons';

// Boots and paws share one strip of instances. A rising wash clock lets
// passing showers or fresh snow fill the prints already on the ground.
export function fieldTracks(pup: T.Group) {
  const count = 192;
  const floor = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const stamps = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2);
  floor.setAttribute('stamp', stamps);
  const material = new T.MeshBasicMaterial({ color: 0x403025, transparent: true, depthWrite: false });
  const wash = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wash = wash;
    shader.vertexShader =
      'attribute vec2 stamp; varying vec4 printUv;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nprintUv=vec4(uv,stamp);',
      );
    shader.fragmentShader =
      'uniform float wash; varying vec4 printUv;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float age=wash-printUv.z;
        vec2 p=abs(printUv.xy-.5);
        // Broad forefoot, arch and heel. Paw pads leave a shorter impression.
        float pad=length(vec2(p.x,printUv.y-.39));
        float toe=length(vec2(p.x-.19,printUv.y-.79));
        float paw=min(pad-.33,toe-.16);
        float boot=max(p.x-.415+.14*p.y, min(abs(printUv.y-.66)-.302,abs(printUv.y-.16)-.119));
        float outline=mix(boot,paw,printUv.w);
        diffuseColor.a*=.53*(1.-smoothstep(-.06,.06,outline))*(1.-smoothstep(5.,17.,age));
        if(diffuseColor.a<.008)discard;
      `,
      );
  };
  const mesh = new T.InstancedMesh(floor, material, count);
  mesh.name = 'Boots and paws';
  mesh.frustumCulled = false;
  mesh.count = 0;
  const paws = ['Front left paw', 'Front right paw'].map((name) => pup.getObjectByName(name));
  const foot = new T.Vector3(),
    matrix = new T.Matrix4(),
    slope = new T.Matrix4();
  const ice = new T.Color(0x3c536f);
  let head = 0,
    step = -1,
    newest = -100;
  function deposit(x: number, z: number, a: number, paw: boolean) {
    if (Math.abs(z - riverZ(x)) < 9) return;
    const dx = Math.sin(a),
      dz = Math.cos(a);
    const pitch = Math.atan2(
      ground(x - 0.14 * dx, z - 0.14 * dz) - ground(x + 0.14 * dx, z + 0.14 * dz),
      0.28,
    );
    const roll = Math.atan2(
      ground(x + 0.08 * dz, z - 0.08 * dx) - ground(x - 0.08 * dz, z + 0.08 * dx),
      0.16,
    );
    matrix.makeRotationY(a).multiply(slope.makeRotationX(pitch)).multiply(slope.makeRotationZ(roll));
    matrix.scale(foot.set(paw ? 0.146 : 0.19, 1, paw ? 0.169 : 0.35));
    matrix.setPosition(x, ground(x, z) + 0.031, z);
    const i = head++ % count;
    mesh.setMatrixAt(i, matrix);
    newest = wash.value;
    stamps.setXY(i, newest, Number(paw));
    mesh.count = Math.min(count, head);
    stamps.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
  }
  function update(
    dt: number,
    weather: Weather,
    frost: number,
    prints: Print[],
    dog: { stride: number; gait: number; yaw: number },
  ) {
    wash.value += dt * (1 - 0.28 * frost + 1.89 * weather.rain + 1.63 * weather.flurry);
    material.color.setHex(0x403025).lerp(ice, frost);
    for (const fall of prints) deposit(fall.x, fall.z, fall.yaw, false);
    const n = Math.floor(dog.stride / Math.PI);
    const paw = paws[n % 2];
    if (n !== step && paw && dog.gait > 0.55 && Math.max(frost, weather.rain) > 0.18) {
      // Read the planted ankle after the leg solver has adjusted for grade.
      paw.localToWorld(foot.set(0, -0.044, -0.027));
      deposit(foot.x, foot.z, dog.yaw, true);
    }
    step = n;
    mesh.visible = wash.value - newest < 17;
  }
  return { mesh, update };
}
