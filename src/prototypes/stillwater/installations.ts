import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { quartz } from './crystal';

import type { Game } from './game';

const tau = Math.PI * 2;
// A single continuous pearl and vermilion body, arched up out of the water.
// The nose is the contact point for the lower termination of the quartz.
function offering() {
  const xyz: number[] = [],
    colors: number[] = [],
    faces: number[] = [];
  const sections = [
    [45, 0, 18, 1],
    [42, 0, 17, 6],
    [34, 0, 15, 11],
    [23, 0, 11, 13],
    [10, 2, 6, 12],
    [0, 6, 2, 10],
    [-13, 9, 0, 7],
    [-25, 8, -2, 3.4],
    [-29, 6, -3, 3],
  ];
  const n = 40;
  const color = new T.Color();
  for (let i = 0; i < sections.length - 1; i++)
    for (let k = 0; k < 10; k++) {
      const f = k / 10,
        j = i * 10 + k;
      const [x, y, z, r] = sections[i].map((v, m) => v + (sections[i + 1][m] - v) * f);
      for (let u = 0; u < n; u++) {
        const a = (tau * u) / n;
        const dx = y + r * Math.cos(a),
          dz = z + 0.84 * r * Math.sin(a);
        xyz.push(x, dx, dz);
        const patch =
          Math.sin(x * 0.235 + dx * 0.11) +
          0.6 * Math.cos(dx * 0.44 + x * 0.12) +
          0.19 * Math.sin(0.69 * x + dx);
        color.setHex(patch > 0.14 && x < 39 ? 0xc54118 : 0xe6d5b3);
        if (x < -1 && dx < 3 && dx > -1) color.setHex(0x493835);
        color.multiplyScalar(
          (0.49 + 0.32 * Math.sin(a)) *
            (0.86 + 0.11 * Math.sin(x * 2.7 + Math.cos(a * 9)) + 0.08 * Math.cos(a * 16)),
        );
        colors.push(...color.toArray());
        if (j) {
          const b = j * n + u,
            c = j * n + ((u + 1) % n);
          faces.push(b, c, b - n, c, c - n, b - n);
        }
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}
// Thin, tapered membrane with a curved edge and raised rays.
function fin(tail: boolean) {
  const positions: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= 24; i++) {
    const u = i / 24,
      span = 2 * u - 1;
    const length = tail ? 15 + 10 * Math.pow(Math.abs(span), 1.65) : 11 + 7 * Math.sin(Math.PI * u);
    const a = tail ? 0.58 * span : 0.33 + u * 0.94;
    for (let j = 0; j <= 6; j++) {
      const v = j / 6;
      positions.push(
        -Math.cos(a) * length * v,
        Math.sin(a) * length * v + span * (tail ? 2 : 3),
        Math.sin(v * 3.3) * 1.45 + v * (Math.sin(u * 16) * 0.48 - (tail ? 1 : 4)),
      );
      if (i && j) {
        const k = i * 7 + j;
        indices.push(k, k - 1, k - 7, k - 1, k - 8, k - 7);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function installations(scene: T.Scene) {
  const crystal = quartz(),
    fish = offering();
  const core = new T.Mesh(crystal.geometry, crystal.material);
  scene.add(core);
  const ceramic = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.3,
    clearcoat: 0.4,
    transparent: true,
    side: T.FrontSide,
  });
  const pearl = new T.MeshStandardMaterial({
    color: 0xe9cfa6,
    side: T.DoubleSide,
    roughness: 0.26,
    transparent: true,
    opacity: 0.64,
  });
  pearl.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 finPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfinPoint=position.xy;',
      );
    shader.fragmentShader =
      'varying vec2 finPoint;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb*=.8+.21*cos(atan(finPoint.y,finPoint.x)*74.);',
      );
  };
  const eye = new T.SphereGeometry(1.85, 12, 8);
  const pupil = new T.MeshPhysicalMaterial({ color: 0x130e09, roughness: 0.08, clearcoat: 1 });
  const lobes = fin(true),
    flipper = fin(false);
  const bronze = new T.MeshStandardMaterial({
    color: 0xb6945b,
    roughness: 0.3,
    metalness: 0.8,
    side: T.DoubleSide,
  });
  // Expose the cut glass edge below the existing metal rails, and a narrow
  // retaining lip at the former seat of the pane.
  function surround(width: number, depth: number, z: number) {
    const pieces: T.BoxGeometry[] = [];
    for (const side of [-1, 1]) {
      pieces.push(new T.BoxGeometry(132, width, depth).translate(0, side * (60 - width / 2), z));
      pieces.push(new T.BoxGeometry(width, 120 - width * 2, depth).translate(side * (66 - width / 2), 0, z));
    }
    const result = mergeGeometries(pieces);
    pieces.forEach((part) => part.dispose());
    return result;
  }
  const lining = surround(2.6, 15, -8),
    sill = surround(3.5, 1.1, -3.2);
  const cutGlass = new T.MeshStandardMaterial({ color: 0x366362, metalness: 0.34, roughness: 0.26 });
  const clock = { value: 0 };
  // Let the submerged portion transmit the moving water behind it.
  const ink = new T.MeshPhysicalMaterial({
    color: 0x141820,
    metalness: 0.35,
    roughness: 0.23,
    clearcoat: 0.9,
  });
  const gilt = new T.MeshStandardMaterial({
    color: 0xeec57e,
    side: T.DoubleSide,
    metalness: 0.6,
    roughness: 0.25,
    emissive: 0x512800,
  });
  for (const surface of [ceramic, pearl, ink, gilt]) {
    const previous = surface.onBeforeCompile.bind(surface);
    surface.onBeforeCompile = (shader, renderer) => {
      previous(shader, renderer);
      shader.uniforms.breath = clock;
      shader.vertexShader =
        'varying vec3 skin;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        skin=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`,
        );
      shader.fragmentShader =
        'varying vec3 skin; uniform float breath;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float light=sin(dot(skin.xy,vec2(.17,.3))+breath*2.)+.55*cos(dot(skin.xy,vec2(.3,-.17))+breath);
        float dry=smoothstep(-11.,8.,skin.z+light);
        diffuseColor.a*=.18+.82*dry;
        outgoingLight*=mix(vec3(.38,.62,.58),vec3(1.),dry);
        outgoingLight+=vec3(.41,.48,.39)*exp(-abs(light)*6.)*(1.-.5*dry);
        #include <opaque_fragment>`,
        );
    };
  }
  const offerings: T.Group[] = [];
  function makeFish() {
    const group = new T.Group(),
      body = new T.Group();
    const opening = new T.Mesh(lining, cutGlass);
    opening.add(new T.Mesh(sill, bronze));
    const mesh = new T.Mesh(fish, ceramic);
    mesh.castShadow = true;
    const tail = new T.Mesh(lobes, pearl);
    tail.position.set(-26, 7, -2);
    body.add(mesh, tail);
    for (const side of [-1, 1]) {
      const dot = new T.Mesh(eye, pupil);
      dot.position.set(34, side * 8.8, 20.7);
      const fin = new T.Mesh(flipper, pearl);
      fin.position.set(21, side * 9, 10);
      fin.scale.y = side;
      body.add(dot, fin);
    }
    const gem = new T.Mesh(crystal.geometry, crystal.material);
    gem.scale.setScalar(0.82);
    gem.rotation.y = 0.76;
    gem.position.set(49, 0, 35);
    group.add(opening, body, gem);
    scene.add(group);
    offerings.push(group);
    return group;
  }
  return {
    update(g: Game, t: number) {
      clock.value = t;
      const flight = g.coreFlight;
      core.visible = !!flight;
      if (flight) {
        const { x, y, u } = flight;
        core.position.set(x, -y, 38);
        core.rotation.set(0.3, 1.06, t * 2.3, 'ZYX');
        core.rotateZ(t * 1.5);
        core.scale.setScalar(1.52 * (1 - u ** 4));
      }
      let i = 0;
      for (const s of g.sites) {
        if (Math.abs(s.x - g.bot.x) > 456 || Math.abs(s.y - g.bot.y) > g.h / 2 + 160) continue;
        const available = !g.claimed.has(s.id) || g.pact?.site.id === s.id;
        if (s.kind === 'relay') {
          const group = offerings[i++] ?? makeFish();
          group.position.set(s.x, -s.y, 0);
          const body = group.children[1];

          const dark = s.black && (g.mutations.size < 3 || g.handoff?.id === s.id);
          (body.children[0] as T.Mesh).material = dark ? ink : ceramic;
          for (const j of [1, 3, 5]) (body.children[j] as T.Mesh).material = dark ? gilt : pearl;
          const release = g.handoff?.id === s.id ? g.handoff : null;
          const age = release ? g.time - release.at : available ? 0 : 2;
          const dive = T.MathUtils.smoothstep(age, 0.17, 1.1);
          const flick = Math.sin(Math.PI * dive);
          body.visible = dive < 1;
          const gem = group.children[2];
          const handoff = T.MathUtils.smoothstep(age, 0, 0.38);
          gem.visible = handoff < 1 && !release?.declined;
          const a = release?.angle ?? Math.atan2(s.y - g.bot.y, g.bot.x - s.x) + 0.038 * Math.sin(t * 1.4);
          const turn = a + 2.62 * dive;
          const reachBack = 14 * dive;
          body.position.set(
            reachBack * Math.cos(turn),
            reachBack * Math.sin(turn),
            -3 + 1.1 * Math.sin(t * 2) + 4 * Math.sin(Math.PI * handoff) - 48 * dive * dive,
          );
          body.rotation.set(0.32 * flick, 1.18 * dive - 0.13 * Math.sin(handoff * Math.PI), turn, 'ZYX');
          body.scale.setScalar(1 - T.MathUtils.smoothstep(dive, 0.53, 1));
          body.children[1].rotation.z = 0.36 * Math.sin(3 * t) + 0.82 * flick * Math.sin(17 * age);
          body.children[3].rotation.z = 0.14 * Math.sin(t * 3.5) + 0.7 * flick;
          body.children[5].rotation.z = -body.children[3].rotation.z;
          gem.rotation.set(0, 0.76, a, 'ZYX');
          gem.rotateZ(t * 0.54);
          const reach = 49 + handoff * 9;
          gem.position.set(
            Math.cos(a) * reach * (1 - handoff) + (g.bot.x - s.x) * handoff,
            Math.sin(a) * reach * (1 - handoff) + (s.y - g.bot.y) * handoff,
            31 + 1.1 * Math.sin(t * 2) + 21 * Math.sin(handoff * Math.PI),
          );
          gem.scale.setScalar(0.82 * (1 - handoff ** 3));
        }
      }
      offerings.forEach((g, k) => (g.visible = k < i));
    },
    dispose() {
      for (const a of [
        ink,
        gilt,
        crystal.geometry,
        crystal.material,
        fish,
        ceramic,
        pearl,
        eye,
        pupil,
        lobes,
        flipper,

        bronze,

        lining,
        sill,
        cutGlass,
      ])
        a.dispose();
    },
  };
}
