import { baths } from './spa';
import { surfaceMaps } from './scans';
import * as T from 'three';
import { spaSize, galleries, type Wall } from './world';
import type { Game } from './game';
import oakUrl from './oak.webp';

import { reflectedLight, dispersion } from './optics';
export function timber(scene: T.Scene, glints: { value: T.Vector4[] }) {
  const scans = surfaceMaps('oak');
  const oak = scans.map ?? new T.TextureLoader().load(oakUrl);
  oak.wrapT = scans.map ? T.RepeatWrapping : T.MirroredRepeatWrapping;
  oak.wrapS = T.RepeatWrapping;
  const clock = { value: 0 },
    sun = { value: 1 };
  const light = { value: new T.Vector3() };
  const spas = baths(scene, oak, clock, sun);
  const floor = new T.ShaderMaterial({
    defines: {
      SCAN_OAK: scans.map ? 1 : 0,
      SW_OAK_NORMAL: scans.normalMap ? 1 : 0,
      SW_OAK_ROUGHNESS: scans.roughnessMap ? 1 : 0,
    },
    uniforms: {
      baths: spas.positions,
      bathCount: spas.count,
      grainNormal: { value: scans.normalMap },
      normalY: { value: scans.normalY },
      grainRoughness: { value: scans.roughnessMap },
      glints,
      oak: { value: oak },
      clock,
      sun,
      light,
    },
    vertexShader: `
varying vec2 coord,local,span;
void main(){
vec4 p=instanceMatrix*vec4(position,1.);
coord=p.xy*vec2(1.,-1.);
local=uv;span=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
gl_Position=projectionMatrix*viewMatrix*p;
}`,
    fragmentShader: `
varying vec2 coord,local,span;
uniform sampler2D oak,grainNormal,grainRoughness;
uniform float normalY;
uniform vec2 baths[4];
uniform int bathCount;
uniform float clock,sun;
uniform vec3 light;
${reflectedLight}
${dispersion}
void main(){
vec2 p=coord;
for(int i=0;i<4;i++){
 if(i>=bathCount)break;
 if(all(lessThan(abs(p-baths[i]),vec2(${spaSize.w / 2}.,${spaSize.h / 2}.))))discard;
}
vec2 grainUV=p/vec2(270.,660.);
#if SCAN_OAK
grainUV=vec2(p.x,-p.y)/360.;
#endif
vec3 grain=texture2D(oak,grainUV).rgb;
#if SCAN_OAK
// Retain the smoked-oak value range in the amber galleries.
grain=pow(grain,vec3(1.38,1.58,1.82));
#endif
vec2 edge=min(local,1.-local)*span;
float depth=min(edge.x,edge.y);
float shafts=pow(.5+.5*sin((p.x-p.y*.54)*.014+sin(p.y*.006)),2.);
float reflection=reflectionField(p,clock,.86);
float joint=smoothstep(.0,.026,abs(fract(p.x/33.75+.5)-.5));
vec3 color=grain*vec3(.55,.47,.36);
color+=grain*vec3(.46,.55,.27)*shafts;
color+=vec3(.98,.76,.265)*reflection*(.07+.8*grain.r);
#if !SCAN_OAK
color*=.79+.21*joint;
#endif
#if SW_OAK_NORMAL
vec2 normal=texture2D(grainNormal,grainUV).rg*2.-1.;
color*=clamp(1.+dot(normal,vec2(-.35,.48*normalY)),.6,1.4);
#endif
#if SW_OAK_ROUGHNESS
color+=vec3(1.,.79,.4)*pow(1.-texture2D(grainRoughness,grainUV).r,2.)*.22*reflection;
#endif
color*=.68+.32*smoothstep(0.,37.,depth);
if(depth<3.)color=mix(vec3(.16,.093,.041),vec3(.9,.68,.31),exp(-abs(depth-1.35)*2.));
color*=mix(vec3(.51,.43,.46),vec3(1.),sun);
color+=vec3(.06,.27,.36)*light.z*exp(-length(p-light.xy)*.022);
gl_FragColor=vec4(color+boltLight(p),1.);
}`,
  });
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), floor, 48);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const matrix = new T.Matrix4();
  let key = '',
    areas: Wall[] = [];
  function update(game: Game, t: number) {
    const p = game.bot;
    const cell = [
      Math.floor((p.x + 877.5) / 1620),
      Math.floor((p.y + 367.2) / 1468.8),
      game.h,
      game.seed,
    ].join('/');
    if (key !== cell) {
      areas = galleries(p, game.h, game.seed);
      key = cell;
      mesh.count = areas.length;
      areas.forEach((a, i) =>
        mesh.setMatrixAt(i, matrix.makeScale(a.w, a.h, 1).setPosition(a.x + a.w / 2, -a.y - a.h / 2, 2.4)),
      );
      mesh.instanceMatrix.needsUpdate = true;
    }
    spas.update(game);
    clock.value = t;
    sun.value = game.wave === 3 ? 0 : 1;
    const b = game.bolts.at(-1);
    light.value.set(b?.x ?? 0, b?.y ?? 0, b ? 1 : 0);
  }
  function warmth(x: number, y: number) {
    let distance = Infinity;
    for (const a of areas)
      distance = Math.min(distance, Math.max(a.x - x, x - a.x - a.w, a.y - y, y - a.y - a.h));
    return 1 - T.MathUtils.smoothstep(distance, -65, 65);
  }
  return {
    update,
    warmth,
    clock,
    dispose() {
      spas.dispose();
      mesh.dispose();
      mesh.geometry.dispose();
      floor.dispose();
      scans.dispose();
      if (!scans.map) oak.dispose();
    },
  };
}
