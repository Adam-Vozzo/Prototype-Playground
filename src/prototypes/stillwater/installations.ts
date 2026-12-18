import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from 'three';
import { quartz } from './crystal';
import { reflectedLight } from './optics';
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
  const lip = new T.LatheGeometry(
    [
      [60, 2.5],
      [60, 5],
      [58, 8],
      [55, 8],
      [54, 5],
      [54, -6],
    ].map(([r, z]) => new T.Vector2(r, z)),
    96,
  ).rotateX(Math.PI / 2);
  const bronze = new T.MeshStandardMaterial({
    color: 0xb6945b,
    roughness: 0.3,
    metalness: 0.8,
    side: T.DoubleSide,
  });
  const bowl = new T.LatheGeometry(
    [
      [0, 3],
      [24, 3.6],
      [33, 5],
      [41, 8],
      [47, 13],
      [50, 18],
      [52, 19],
      [56, 18],
      [58, 14],
      [60, 4],
    ].map(([r, z]) => new T.Vector2(r, z)),
    96,
  ).rotateX(Math.PI / 2);
  const glaze = new T.MeshPhysicalMaterial({
    color: 0x83b3a7,
    roughness: 0.24,
    clearcoat: 0.65,
    side: T.DoubleSide,
  });
  const halo = new T.TorusGeometry(50.4, 0.87, 6, 80);
  const brass = new T.TorusGeometry(55.5, 1.05, 6, 80);
  const luminous = new T.MeshBasicMaterial({ color: 0xaffff1 });
  const surface = new T.CircleGeometry(48, 88);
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
  for (const surface of [ceramic, pearl]) {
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
  function water() {
    return new T.ShaderMaterial({
      uniforms: { clock },

      vertexShader: `
 varying vec2 coord;
 void main(){
 coord=position.xy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
      fragmentShader: `
 varying vec2 coord;
 uniform float clock;
 ${reflectedLight}
 void main(){
 vec2 p=coord;
 float t=clock;
 float d=length(p);
 float wave=sin(p.x*.18+t)+cos(p.y*.22-t*.85);
 float a=atan(p.y,p.x);
 float crest=pow(max(0.,cos(d*.51+wave*.55-t*2.7)),9.);
 float sun=reflectionField(p*3.1+vec2(16.,0.),t,.13)*.68;

 float u=d/48.;
 float side=smoothstep(.42,1.,u);
 vec3 col=mix(vec3(.018,.26,.255),vec3(.19,.85,.77),side);
 col*=1.-.45*smoothstep(.84,1.,u);
 col*=1.-.23*side*smoothstep(.88,1.,cos(a*56.+wave*.52));
 col+=vec3(.48,.94,.84)*(sun*.82+crest*.12);
 for(int i=0;i<5;i++){
 float angle=float(i)*1.2566;
 vec2 off=p-vec2(cos(angle),sin(angle))*35.;
 float radius=mod(t*8.+float(i)*3.7,11.);
 col+=vec3(.69,.96,1.)*exp(-abs(length(off)-radius)*1.1)*.48*(1.-radius/11.);
 }
 #else
 float edge=min(66.3-abs(p.x),60.-abs(p.y));
 vec3 col=mix(vec3(.028,.17,.19),vec3(.15,.48,.45),.5+.42*sin(p.y*.047+wave*.23));
 col+=vec3(.34,.71,.65)*(sun*.84+crest*.14);
 col*=.35+.65*smoothstep(0.,15.,edge);
 vec2 axis=vec2(.78,.625);
 float shadow=length(vec2(dot(p-vec2(4.,-9.),axis)*.33,dot(p-vec2(4.,-9.),vec2(-axis.y,axis.x))));
 #ifndef EMPTY
 col*=.48+.52*smoothstep(1.,16.,shadow);
 #endif
 col+=vec3(.48,.83,.83)*exp(-abs(edge-3.+wave*.42)*1.9)*.5;
 #endif
 col+=vec3(.29,.39,.37)*pow(max(0.,cos((p.x+.62*p.y)*.113+wave*.48)),22.);
 gl_FragColor=vec4(col,1.);
 }`,
    });
  }
  const poolWater = water();
  const pools: T.Group[] = [],
    offerings: T.Group[] = [];
  function makeSpa() {
    const group = new T.Group();
    const waterMesh = new T.Mesh(surface, poolWater);
    waterMesh.position.z = 13.4;
    const glow = new T.Mesh(halo, luminous);
    glow.position.z = 18.8;
    const rim = new T.Mesh(brass, bronze);
    rim.position.z = 18.4;
    group.add(new T.Mesh(lip, bronze), new T.Mesh(bowl, glaze), waterMesh, glow, rim);
    scene.add(group);
    pools.push(group);
    return group;
  }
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
      let i = 0,
        j = 0;
      for (const s of g.sites) {
        if (Math.abs(s.x - g.bot.x) > 456 || Math.abs(s.y - g.bot.y) > g.h / 2 + 160) continue;
        const available = !g.claimed.has(s.id);
        if (s.kind === 'relay') {
          const group = offerings[i++] ?? makeFish();
          group.position.set(s.x, -s.y, 0);
          const body = group.children[1];

          if (group.userData.site !== s.id) {
            group.userData.site = s.id;
            group.userData.last = available ? t : -10;
          }
          if (available) group.userData.last = t;
          const dive = Math.min(1, (t - group.userData.last) * 1.8);
          body.visible = dive < 1;
          const gem = group.children[2];
          const handoff = Math.min(1, dive * 2.3);
          gem.visible = handoff < 1;
          body.position.set(0, 0, -3 + 1.1 * Math.sin(t * 2) - 45 * dive * dive);
          body.rotation.y = dive * 0.56;
          if (available)
            body.rotation.z = Math.atan2(s.y - g.bot.y, g.bot.x - s.x) + 0.038 * Math.sin(t * 1.4);
          body.children[1].rotation.z = 0.36 * Math.sin(3 * t);
          body.children[3].rotation.z = 0.14 * Math.sin(t * 3.5);
          body.children[5].rotation.z = -0.14 * Math.sin(t * 3.5);
          const a = body.rotation.z;
          gem.rotation.set(0, 0.76, a, 'ZYX');
          gem.rotateZ(t * 0.54);
          const reach = 49 + handoff * 9;
          gem.position.set(
            Math.cos(a) * reach * (1 - handoff) + (g.bot.x - s.x) * handoff,
            Math.sin(a) * reach * (1 - handoff) + (s.y - g.bot.y) * handoff,
            31 + 1.1 * Math.sin(t * 2) + 21 * Math.sin(handoff * Math.PI),
          );
          gem.scale.setScalar(0.82 * (1 - handoff ** 3));
        } else {
          const group = pools[j++] ?? makeSpa();
          group.position.set(s.x, -s.y, 0);
          group.children[3].visible = available;
          group.children[2].visible = available;
        }
      }
      pools.forEach((g, k) => (g.visible = k < j));
      offerings.forEach((g, k) => (g.visible = k < i));
    },
    dispose() {
      for (const a of [
        crystal.geometry,
        crystal.material,
        fish,
        ceramic,
        pearl,
        eye,
        pupil,
        lobes,
        flipper,
        lip,
        bronze,
        bowl,
        glaze,
        brass,
        halo,
        luminous,
        surface,
        lining,
        sill,
        cutGlass,
        poolWater,
      ])
        a.dispose();
    },
  };
}
