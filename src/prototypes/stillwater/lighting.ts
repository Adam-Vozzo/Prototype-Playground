import { masonry } from './masonry';
import { fractureField } from './fractures';
import { surfaceMaps } from './scans';
import { timber } from './timber';
import { dispersion, reflectedLight, shotLights } from './optics';
import stoneUrl from './atrium.webp';
import { frame } from './frame';
import { irradiance } from './irradiance';
import { pond } from './pond';
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Game } from './game';
export function lighting(renderer: T.WebGLRenderer, scene: T.Scene, source: HTMLCanvasElement) {
  const room = new RoomEnvironment();
  const generator = new T.PMREMGenerator(renderer);
  const env = generator.fromScene(room, 0.035);
  room.dispose();
  generator.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.55;
  const texture = new T.CanvasTexture(source);
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  const rails = frame(scene);
  const shots = shotLights();
  const wood = timber(scene, shots.glints);
  const deck = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
  );
  texture.colorSpace = T.SRGBColorSpace;
  deck.renderOrder = 2;
  scene.add(deck);
  const gi = irradiance();
  scene.add(gi.probe);
  const koi = pond(renderer);
  const underTile = surfaceMaps('pool');
  const atrium = underTile.map ?? new T.TextureLoader().load(stoneUrl);
  const damage = fractureField();
  const uniforms = {
    ...damage.uniforms,
    openings: { value: Array.from({ length: 4 }, () => new T.Vector4()) },
    openCount: { value: 0 },
    glints: shots.glints,
    atrium: { value: atrium },
    bedNormal: { value: underTile.normalMap },
    bedRoughness: { value: underTile.roughnessMap },
    bedY: { value: underTile.normalY },
    poolDepth: { value: 0 },
    wakePath: { value: Array.from({ length: 9 }, () => new T.Vector2(300, 400)) },
    prism: { value: new T.Vector3() },
    shallows: { value: koi.textures[0] },
    middle: { value: koi.textures[1] },
    depths: { value: koi.textures[2] },
    night: { value: 0 },
    migration: { value: 0 },
    giMap: { value: gi.texture },
    grid: { value: gi.origin },

    clock: { value: 0 },
    origin: { value: new T.Vector2() },
    extent: { value: new T.Vector2() },
    resolution: { value: new T.Vector2() },
    emitters: { value: Array.from({ length: 8 }, () => new T.Vector4()) },
    pulse: { value: 0 },
  };
  const surface = new T.ShaderMaterial({
    defines: {
      SW_POOL: underTile.map ? 1 : 0,
      SW_RELIEF: underTile.normalMap ? 1 : 0,
      SW_ROUGH: underTile.roughnessMap ? 1 : 0,
    },
    uniforms,
    vertexShader: `
varying vec2 vUv;
uniform float clock;
void main(){
vUv=uv;
vec3 p=position;
vec2 q=(modelMatrix*vec4(p,1.)).xy;
p.z+=.002*(sin(q.x*.054+clock)+cos(q.y*.09-clock));
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`,
    fragmentShader: `
varying vec2 vUv;
uniform sampler2D damageMap;
uniform vec4 damageWindow;
uniform bool hasDamage;
uniform vec4 openings[4];
uniform int openCount;
uniform sampler2D shallows,middle,depths,giMap,atrium;
uniform sampler2D bedNormal,bedRoughness;
uniform float bedY,poolDepth;
uniform vec2 wakePath[9];
uniform vec3 prism;
uniform vec2 resolution;
uniform vec3 grid;
uniform float night,migration;
uniform float clock,pulse;
uniform vec2 origin,extent;
uniform vec4 emitters[8];
vec2 waves(vec2 p){
return vec2(sin(p.x+clock)+cos(p.y*1.3+clock*.8),cos(p.y-clock)+sin(p.x*1.4-clock*.7));
}
${reflectedLight}
${dispersion}
// Cross three oblique wave trains. Curved folds focus at their intersections.
float tileLight(vec2 p){
vec2 q=mat2(.012,-.007,.008,.019)*p;
float t=clock*.53;
q+=.43*sin(q.yx*1.4+t)+.24*cos(q*1.7-t)+.09*sin(q.yx*3.2-t);
vec3 w=vec3(q,t*.24);
mat3 drift=mat3(-2.,-1.,2.,3.,-2.,1.,1.,2.,2.);
w=drift*w;
float a=length(.5-fract(w*.48));
w=drift*w*.39+vec3(.1,t*.12,0.);
float b=length(.5-fract(w*.51));
w=drift*w*.34;
float c=length(.5-fract(w*.49));
float fold=min(a,min(b,c));
return min(1.65,16.*pow(fold,5.));
}
void main(){
vec2 glassUV=gl_FragCoord.xy/resolution;
vec2 pos=origin+vec2(glassUV.x,1.-glassUV.y)*extent;
vec2 uv=pos*.033;
float radius=length(pos-origin-extent*.5);
vec2 n=waves(uv)+.5*waves(uv*1.8)+pulse*sin(radius*.18-clock*14.)*exp(-radius*.007);
vec2 panel=vec2(135.,122.4);
vec2 q=mod(pos+vec2(67.5,0.),panel);
vec2 margin=min(q,panel-q);
float edge=min(margin.x,margin.y);
float grain=fract(52.982*fract(dot(floor(pos*1.7),vec2(.06711,.00584))))-.5;
// An uncovered pane exposes exactly the same pond, including fish and
// floor coordinates. Only the top interface and its optical depth change.
float exposed=0.,crest=0.,fishShade=0.;
for(int i=0;i<4;i++){
 if(i>=openCount)break;
 vec2 d=pos-openings[i].xy;
 if(any(greaterThan(abs(d),panel*.5)))continue;
 exposed=1.;
 vec2 axis=openings[i].zw;
 vec2 offset=d-vec2(5.,8.);
 vec2 fish=vec2(dot(offset,axis)*.39,dot(offset,vec2(-axis.y,axis.x)));
 fishShade=exp(-dot(fish,fish)*.003)*dot(axis,axis);
 vec2 delta=d-axis*11.;
 float r=length(delta)+.78*n.x+.38*n.y;
 float phase=r*.43-clock*3.1+.55*sin(d.y*.14+clock)+.24*n.x;
 float ripple=sin(phase)*smoothstep(2.,13.,r)*(1.-smoothstep(22.,70.,r));
 ripple*=mix(.24,1.,dot(axis,axis));
 crest=pow(max(0.,ripple),5.);
 n+=delta/max(1.,r)*ripple*1.25;
}
vec2 wet=glassUV+(n*(.54+.52*exposed)+grain*.85*(1.-exposed))/extent;
vec2 relative=pos-origin-extent*.5;
vec2 tilt=vec2(0.);
float cut=0.,rim=0.,back=0.;
vec2 viewSlope=relative*poolDepth/146.;
if(hasDamage){
  vec2 coord=(pos-damageWindow.xy)/damageWindow.zw;
  vec4 facet=textureLod(damageMap,coord,clamp(log2(2.*extent.x/resolution.x),.36,1.6));
  float pane=smoothstep(.85,2.1,edge);
  float line=smoothstep(.04,.43,facet.b);
  cut=line*facet.a*pane;
  rim=smoothstep(.46,.92,facet.b)*cut;
  tilt=(facet.rg*2.-1.)*facet.a*(1.-line)*pane;
  // The lower lip sits inside the glass, displaced by the viewing angle.
  vec2 lower=q+viewSlope*7.+vec2(-.85,-1.1);
  vec2 internal=clamp(lower,vec2(1.2),panel-1.2);
  vec4 underside=textureLod(damageMap,coord+(internal-q)/damageWindow.zw,1.4);
  back=(1.-smoothstep(0.,.6,length(lower-internal)))*underside.a*smoothstep(.1,.59,underside.b)*pane;
  wet+=tilt*vec2(4.,-4.)/extent;
}
vec2 poolPos=pos+tilt*7.;
float wake=0.;
for(int k=0;k<8;k++){
vec2 a=wakePath[k],v=wakePath[k+1]-a;
float u=clamp(dot(pos-a,v)/max(dot(v,v),.001),0.,1.);
vec2 d=pos-a-u*v;
float age=(float(k)+u)/8.;
wake=max(wake,exp(-dot(d,d)/(5300.+age*2900.))*(1.-age*age));
}
// The glass scatters light over a wider area for deeper fish. Keep the
// sunlit wake clear enough to reveal individual scales and fins.
vec4 shallow=textureLod(shallows,wet,max(0.,1.13-.78*wake-exposed));
vec4 mid=textureLod(middle,wet+n*.45/extent,1.61-.95*migration-.52*wake-.87*exposed);
vec4 deep=textureLod(depths,wet+n*.96/extent,2.23-.25*wake-.78*exposed);
float polish=.25;
#if SW_POOL
// The 4 m pool scan is below the entire school. Perspective shifts the grout
// relative to the fixed glass panels. Water and frost diffuse the fine relief.
vec2 bed=(poolPos+relative*poolDepth+n*1.64)*vec2(1.,-1.)/720.;
float blur=2.24-.86*wake-1.14*exposed;
vec3 stone=textureLod(atrium,bed,blur).rgb;
float luma=dot(stone,vec3(.25,.6,.15));
vec3 base=mix(stone*vec3(.47,.65,.66)+vec3(.066,.111,.121),vec3(.39,.516,.50),.28-.18*wake);
#if SW_RELIEF
vec2 slope=textureLod(bedNormal,bed,max(0.,blur-1.)).rg*2.-1.;
base*=clamp(1.+dot(slope,vec2(-.19,.26*bedY)),.78,1.18);
#endif
#if SW_ROUGH
polish=1.-texture2D(bedRoughness,bed).g;
#endif
#else
vec2 tile=1.-abs(mod(poolPos/vec2(540.,612.),2.)-1.);
vec2 st=vec2(.142,.847)-vec2(-.716,.64)*tile;
vec3 stone=textureLod(atrium,st,3.7).rgb;
float luma=dot(stone,vec3(.25,.6,.15));
vec3 base=mix(vec3(.30,.392,.375),vec3(.65,.72,.65),smoothstep(.38,.95,luma));
base=mix(base,stone,.23);
#endif
vec2 floorPos=poolPos+relative*poolDepth+n*1.64;
float web=tileLight(floorPos);
float focus=.55+.45*sin(floorPos.x*.014+floorPos.y*.022+clock*.42);
base+=vec3(1.,.97,.69)*web*(.062+.095*focus+.39*wake+.13*exposed)*(.83+.32*polish);
vec3 pondColor=base;
base+=(deep.rgb-pondColor*deep.a)*.36;
base+=(mid.rgb-pondColor*mid.a)*mix(.48+.14*wake,.85,migration);
base+=(shallow.rgb-pondColor*shallow.a)*(.71+.22*wake);
vec4 gi=texture2D(giMap,(pos-grid.xy)/grid.z);
float slat=pos.x-pos.y*.62;
float shafts=smoothstep(.05,.52,abs(sin(slat*.066)));
float edgeLight=smoothstep(.12,.95,cos(slat*.008+.34))*(.67+.33*cos(pos.y*.007));
float sun=.62+.32*sin(pos.x*.008+pos.y*.005)+.18*cos(pos.y*.017);
base=mix(base,vec3(.57,.68,.66),.084-.035*wake);
vec3 col=base*mix(vec3(.75,.82,.85),vec3(1.09,1.02,.92),sun);
col+=vec3(.19,.157,.108)*edgeLight*shafts;
col*=1.-edgeLight*(1.-shafts)*.29;
col=mix(col,base*.93,shallow.a*wake*.44);
float caustic=reflectionField(pos,clock,.035)* .83;
float focal=clamp(.102+1.04*wake+.1*edgeLight,0.,1.);
vec3 amber=vec3(1.,.92,.68);
col+=amber*(caustic*focal+.027*wake);
col+=vec3(.86,.98,1.)*pow(caustic,2.)*focal*1.45;
col+=vec3(.2,.16,.08)*max(0.,luma-.65)*focal;
col+=vec3(.057,.095,.089)*wake;
col*=mix(vec3(1.),vec3(.32,.44,.64),night);
// Scattered moonlight catches the pale shoulders; only blue-green points emit.
col+=migration*vec3(.41,.38,.29)*max(0.,mid.r-.08*mid.a);
col+=migration*vec3(.17,.65,.56)*max(0.,mid.b-mid.r-.11*mid.a);
vec2 ray=vec2(dot(relative,prism.xy),dot(relative,vec2(-prism.y,prism.x)));
float band=ray.y/max(1.,ray.x)+.5;
float flare=smoothstep(52.,92.,ray.x)*(1.-smoothstep(108.,265.,ray.x));
col+=spectrum(band)*flare*.36*prism.z*(.67+.33*cos(length(ray)*.135));
col+=spectrum(fract(slat*.021))*edgeLight*.15*smoothstep(.78,1.,sin(pos.y*.023));
for(int i=0;i<8;i++){
vec4 emitter=emitters[i];
vec2 d=pos-emitter.xy;
float strength=max(0.,1.-dot(d,d)/9000.);
col+=mix(vec3(.025,.17,.23),vec3(.23,.09,.02),emitter.w)*strength*strength*strength*emitter.z;
}
col=col*mix(.48,1.,gi.a)+gi.rgb*.12;
float reflection=pow(max(0.,cos((pos.x+pos.y*.48)*.018)),12.);
col+=vec3(.058,.055,.048)*reflection+grain*.038;
col*=.90+.10*smoothstep(1.,7.,edge);
col+=.076*exp(-abs(edge-2.)*1.4);
if(exposed>.5){
 // Contact shade, mirrored light on the waterline and the koi's wake.
 col*=vec3(.74,.88,.9)*(.62+.38*smoothstep(1.,15.,edge))*(1.-fishShade*.46);
 float glint=pow(max(0.,cos(dot(n,vec2(.9,.72))+.23)),18.);
 float meniscus=exp(-abs(edge-4.8+.38*n.x)*1.85);
 col+=vec3(.97,1.,.95)*(.19*crest+.086*glint+.28*meniscus)*mix(1.,.46,night);
}

if(hasDamage){
  vec2 halfRay=tilt-.5*viewSlope-vec2(-.27,-.24);
  float glint=exp(-dot(halfRay,halfRay)*28.)*min(1.,length(tilt)*4.);
  float light=.68+.32*cos(dot(pos,vec2(.14,.17))+dot(viewSlope,vec2(15.,-9.))+clock*.69);
  col+=vec3(.72,.94,1.)*(glint*.43-dot(tilt,vec2(.15,.18)));
  col=mix(col,vec3(.045,.21,.24),back*.48);
  col=mix(col,vec3(.018,.12,.145),cut*.79);
  col+=rim*(vec3(.40,.69,.76)+light*vec3(.69,.61,.56));
  col+=spectrum(fract(dot(pos,vec2(.04,.023))+viewSlope.x))*rim*.24;
}
gl_FragColor=vec4(col+boltLight(pos),1.);
}`,
  });
  const water = new T.Mesh(new T.PlaneGeometry(1, 1, 40, 56), surface);
  scene.add(water);
  const pane = new T.MeshPhysicalMaterial({
    color: 0xa6dcd9,
    roughness: 0.59,
    metalness: 0.07,
    clearcoat: 1,
    clearcoatRoughness: 0.39,
    transparent: true,
    opacity: 0.075,
    depthWrite: false,
  });
  const glass = new T.InstancedMesh(new T.BoxGeometry(132.6, 120, 12), pane, 160);
  glass.frustumCulled = false;
  scene.add(glass);
  const concrete = new T.MeshStandardMaterial({ color: 0x827c70, roughness: 0.8 });
  const wallCap = new T.MeshStandardMaterial({ color: 0x988e7b, metalness: 0.44, roughness: 0.41 });
  const scans = surfaceMaps('marble');
  scans.apply(concrete);
  scans.apply(wallCap);
  // Project the 1 m marble scan in world space to preserve vein scale on
  // all faces of long and short instanced walls.
  function marbleUV(shader: { vertexShader: string }) {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 positionM=position/180.;
      vec2 stoneUV=abs(normal.z)>.5?positionM.xy:vec2(abs(normal.x)>.5?positionM.y:positionM.x,positionM.z);
      #ifdef USE_MAP
        vMapUv=stoneUV;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv=stoneUV;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv=stoneUV;
      #endif
    `,
    );
  }
  concrete.onBeforeCompile = marbleUV;
  if (scans.map) {
    wallCap.metalness = 0;
    wallCap.color.setScalar(0.62);
    concrete.color.setScalar(0.55);
  }
  // Warm marble caps pick up the same diagonal daylight as the pond.

  wallCap.onBeforeCompile = (shader) => {
    marbleUV(shader);
    shader.uniforms.woodTime = wood.clock;
    shader.vertexShader =
      'attribute float woodAmount; varying float amber;varying vec2 capPos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    amber=woodAmount;capPos=transformed.xy*vec2(1.,-1.);
    #include <project_vertex>`,
      );
    shader.fragmentShader =
      reflectedLight +
      'uniform float woodTime; varying float amber; varying vec2 capPos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 p=capPos;
    #ifndef USE_MAP
    float pores=fract(52.982*fract(dot(floor(p*1.1),vec2(.06711,.00584))));
    float seam=step(.009,fract((p.x+p.y)/87.));
    diffuseColor.rgb*=(.89+.16*pores)*(.82+.18*seam);
    #else
    vec3 median=vec3(.38,.33,.28);
    diffuseColor.rgb=max(vec3(.03),median+(diffuseColor.rgb-median)*1.72);
    #endif
    float s=p.x-.62*p.y;
    float lit=smoothstep(.05,.52,abs(sin(s*.066)));
    float stripe=smoothstep(.12,.95,cos(s*.008+.34));
    diffuseColor.rgb*=(.76+.38*stripe*lit);
    diffuseColor.rgb+=vec3(.15,.093,.034)*stripe*lit;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.43,.22,.079)+vec3(.34,.19,.038)*reflectionField(p,woodTime,.86),amber);
    `,
      );
  };
  const strip = new T.MeshBasicMaterial({ color: 0xffdf95, toneMapped: false });
  const trim = new T.MeshStandardMaterial({ color: 0xa78e60, metalness: 0.86, roughness: 0.31 });
  const reveal = new T.MeshStandardMaterial({ color: 0x393c35, metalness: 0.66, roughness: 0.34 });
  // A stepped stone sill and chamfered coping frame a recessed bronze screen.
  // All runs use their long axis as local X, including north/south walls.
  function coping() {
    const profile = new T.Shape();
    profile.moveTo(-0.5, -0.29);
    profile.lineTo(-0.46, -0.5);
    profile.lineTo(0.46, -0.5);
    profile.lineTo(0.5, -0.29);
    profile.lineTo(0.5, 0.29);
    profile.lineTo(0.46, 0.5);
    profile.lineTo(-0.46, 0.5);
    profile.lineTo(-0.5, 0.29);
    profile.closePath();
    const g = new T.ExtrudeGeometry(profile, {
      depth: 0.92,
      bevelThickness: 0.04,
      bevelSize: 0.006,
      bevelSegments: 1,
    }).translate(0, 0, -0.46);

    return g;
  }
  const cube = coping();
  const slats = new T.MeshStandardMaterial({ color: 0x624127, metalness: 0.26, roughness: 0.46 });
  const vent = new T.BoxGeometry();
  const shell = masonry(scene, [concrete, wallCap, trim, reveal]);
  const materials = [reveal, strip, trim, slats];
  const walls = materials.map((m, i) => {
    const group = new T.InstancedMesh(
      i === 0 ? cube : vent,
      m,
      i === 3 ? 600 : i === 1 || i === 2 ? 200 : 100,
    );
    group.frustumCulled = false;
    group.castShadow = i === 3;
    group.receiveShadow = i === 3;
    scene.add(group);
    return group;
  });
  const flash = new T.PointLight(0x57edff, 0, 185, 2);
  const bounce = new T.PointLight(0xffdcac, 0, 240, 2);
  scene.add(flash, bounce);
  const matrix = new T.Matrix4();
  let trailTime = 0,
    trailSeed = -1;
  return {
    warmth: wood.warmth,
    update(g: Game, t: number, x: number, y: number, altitude: number, camera: T.PerspectiveCamera) {
      damage.update(g, x, y);
      uniforms.migration.value = koi.update(g, t, camera);
      const p = g.bot;
      shots.update(g);
      wood.update(g, t);
      const path = uniforms.wakePath.value;
      if (trailSeed !== g.seed) {
        for (const pt of path) pt.set(p.x, p.y);
        trailTime = t;
        trailSeed = g.seed;
      }
      if (t - trailTime >= 0.17) {
        for (let i = path.length - 1; i > 0; i--) path[i].copy(path[i - 1]);
        trailTime = t;
      }
      path[0].set(p.x, p.y);
      uniforms.prism.value.set(Math.cos(g.angle), Math.sin(g.angle), g.splitting ? 1 : 0);
      gi.update(g);

      deck.position.set(x + 300, -y - g.h / 2, 2.5);
      deck.scale.set(600 * (1 - 2.5 / altitude), g.h * (1 - 2.5 / altitude), 1);
      uniforms.poolDepth.value = 195 / (altitude * 1.333);
      uniforms.night.value = g.wave === 3 ? 1 : 0;
      deck.visible = g.enemies.some((e) => e.kind === 'manta') || !!g.wake;
      if (deck.visible) texture.needsUpdate = true;
      uniforms.clock.value = t;
      uniforms.origin.value.set(x, y);
      uniforms.extent.value.set(600, g.h);
      renderer.getDrawingBufferSize(uniforms.resolution.value);
      uniforms.pulse.value = g.dashPulse > 0 ? 1 : 0;
      water.position.set(x + 300, -y - g.h / 2, -20);
      // Overscan the submerged plane beyond the frustum, including wave troughs.
      const overscan = 1 + 26 / altitude;
      water.scale.set(600 * overscan, g.h * overscan, 800);
      const openings = g.sites.filter(
        (s) => s.kind === 'relay' && Math.abs(s.x - p.x) < 440 && Math.abs(s.y - p.y) < g.h / 2 + 160,
      );
      uniforms.openCount.value = Math.min(openings.length, 4);
      for (let i = 0; i < uniforms.openCount.value; i++) {
        const s = openings[i],
          a = Math.atan2(p.y - s.y, p.x - s.x),
          v = g.claimed.has(s.id) ? 0 : 1;
        uniforms.openings.value[i].set(s.x, s.y, v * Math.cos(a), v * Math.sin(a));
      }
      const spas = g.sites.filter(
        (s) => s.kind === 'cache' && Math.abs(s.x - p.x) < 480 && Math.abs(s.y - p.y) < g.h / 2 + 170,
      );
      rails.update(x, y, g.h, spas);
      let panels = 0;
      for (let u = Math.floor(x / 135 + 0.5); u * 135 < x + 669; u++) {
        for (let v = Math.floor(y / 122.4); v * 122.4 < y + g.h; v++) {
          if (spas.some((s) => Math.abs(u * 135 - s.x) < 180 && Math.abs((v + 0.5) * 122.4 - s.y) < 140))
            continue;
          if (openings.some((s) => Math.abs(u * 135 - s.x) < 1 && Math.abs((v + 0.5) * 122.4 - s.y) < 1))
            continue;
          if (panels < 160)
            glass.setMatrixAt(panels++, matrix.makeTranslation(u * 135, -(v + 0.5) * 122.4, -6.5));
        }
      }
      glass.count = panels;
      glass.instanceMatrix.needsUpdate = true;
      const b = g.bolts.at(-1) ?? p;
      flash.position.set(b.x, -b.y, 47);
      flash.intensity = g.bolts.length ? 5000 + gameFlash(g) : 300;
      uniforms.emitters.value.forEach((slot, i) => {
        const bolt = g.bolts[g.bolts.length - i - 1];
        if (bolt) slot.set(bolt.x, bolt.y, 0.55, bolt.color === '#00eaff' ? 0 : 1);
        else slot.set(0, 0, 0, 0);
      });
      if (g.beams.length) {
        const b = g.beams[0];
        for (let i = 0; i < 6; i++) {
          const d = (b.length * (i + 1)) / 6;
          uniforms.emitters.value[i].set(b.x + Math.cos(b.a) * d, b.y + Math.sin(b.a) * d, 0.64, 0);
        }
        flash.position.set(b.x + Math.cos(b.a) * b.length, -b.y - Math.sin(b.a) * b.length, 41);
        flash.intensity = 5300;
      }
      const impact = g.rings.at(-1);
      if (impact && impact.age < 0.24)
        uniforms.emitters.value[7].set(
          impact.x,
          impact.y,
          1.6 * (1 - impact.age / 0.24),
          impact.color === '#fffad5' ? 1 : 0,
        );
      shell.update(g.walls, x, y, g.h, wood.warmth);
      let count = 0,
        lamps = 0,
        battens = 0,
        best = Infinity;
      for (const w of g.walls) {
        if (w.x > x + 670 || w.y > y + g.h + 70 || w.x + w.w < x - 70 || w.y + w.h < y - 70) continue;
        const cx = w.x + w.w / 2,
          cy = w.y + w.h / 2;
        const vertical = w.h > w.w;
        const joins = shell.joints.get(w) ?? 0;
        const length = vertical ? w.h : w.w,
          width = vertical ? w.w : w.h;
        function part(
          layer: number,
          index: number,
          l: number,
          d: number,
          height: number,
          z: number,
          u = 0,
          v = 0,
        ) {
          if (vertical) matrix.set(0, -d, 0, cx - v, l, 0, 0, -cy + u, 0, 0, height, z, 0, 0, 0, 1);
          else matrix.makeScale(l, d, height).setPosition(cx + u, -cy + v, z);
          walls[layer].setMatrixAt(index, matrix);
        }
        const run = Math.min(length * 0.7, 158);
        part(0, count, run, width * 0.47, 1.4, 34.5);
        for (let end = 0; end < 2; end++) {
          const side = end ? 1 : -1;
          if (!(joins & (1 << end)))
            part(
              1,
              lamps++,
              Math.min(26, length * 0.12),
              2.15,
              1.1,
              34.65,
              side * (length * 0.5 - 17),
              width * 0.3 * side,
            );
          part(2, 2 * count + end, run - 3, 1.25, 1.6, 35, 0, side * width * 0.231);
        }
        const number = 4;
        for (let j = 0; j < number; j++) {
          part(3, battens++, run - 9, width * 0.068, 2.4, 36, 0, (j - (number - 1) * 0.5) * width * 0.103);
        }
        count++;
        // Approximate a diffuse bounce from the nearest visible sunlit concrete edge.
        const qx = Math.max(w.x, Math.min(w.x + w.w, p.x)),
          qy = Math.max(w.y, Math.min(w.y + w.h, p.y));
        const d = Math.hypot(qx - p.x, qy - p.y);
        if (d < best) {
          best = d;
          bounce.position.set(qx, -qy, 48);
          bounce.intensity = (g.wave === 3 ? 600 : 3700) * (1 + 0.3 * Math.sin(t + qx * 0.02));
        }
      }

      if (!count) bounce.intensity = 0;
      for (const [layer, group] of walls.entries()) {
        group.count = layer === 3 ? battens : layer === 2 ? 2 * count : layer === 1 ? lamps : count;
        group.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      if (!underTile.map) atrium.dispose();
      for (const m of [
        water.geometry,
        glass.geometry,
        glass,
        cube,
        shell,
        vent,
        slats,
        texture,
        gi.texture,
        scans,
        underTile,
        damage,
        koi,
        rails,
        wood,
        deck.geometry,
        deck.material,
        surface,
        pane,
        concrete,
        wallCap,
        strip,
        trim,
        reveal,
        env,
        ...walls,
      ])
        m.dispose();
    },
  };
}
function gameFlash(g: Game) {
  return g.kick * 8500;
}
