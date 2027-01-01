import { InstancedMesh, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import type { Group, Texture } from 'three'
import type { RidgeAir } from '../ridge/air'
import { forestShadeGLSL } from '../ridge/forest/shade'
import { passHardware } from './pass-hardware'
import { bridgeFrame, kiteReflectionGLSL } from './pass-kite'
import { sheetGLSL } from '../ridge/horizon/light'

// The pass has a cool upper sky, a warm eastern horizon and a forest
// silhouette which moves across the paint as the car turns. Trace two
// short crown distances against the same world-space map as the road.
const common=forestShadeGLSL+kiteReflectionGLSL+/* glsl */`
uniform vec3 passSun,passSky,passRose,passHaze;
uniform float passDawn,passDetail,passClock,passGloss;

vec3 passReflection(vec3 point, vec3 ray, out float shade) {
  vec2 p=point.xz;
  float h=max(0.,ray.y);
  vec2 sweep=ray.xz/(.426+.503*h);
  float nearTree=forestOcclusion(p+8.4*sweep);
  float direct=forestOcclusion(p+10.4*passSun.xz);
  if(passDetail>.5) {
    float farTree=forestOcclusion(p+16.2*sweep);
    nearTree=max(nearTree,.79*farTree);
    direct=max(direct,.76*forestOcclusion(p+19.7*passSun.xz));
  }
  shade=smoothstep(.036,.50,direct);
  float occlusion=smoothstep(.034,.32,nearTree);
  float east=max(0.,dot(ray,passSun));
  float horizon=1.-smoothstep(.02,.63,h);
  float dawn=smoothstep(-.04,.054,passSun.y);
  float blue=mix(.285,.422,passDawn);
  vec3 sky=mix(passSky*blue,passHaze+.736*passSky,horizon);
  // A wide band of aerosol colour arrives before the solar disc.
  // The direct sun is a separate light in the scene.
  float arc=1.-smoothstep(.006,.175,abs(ray.y-.074));
  sky+=passRose*arc*east*east*east*(.33+.71*passDawn);
  sky+=vec3(1.,.453,.183)*dawn*.007/(1.003-east);
  #ifdef PASS_CLOUDS
    // Reproject the very same cloud deck as the sky. A lookup in the
    // prefiltered optical map suffices for a slightly rough lacquer.
    if(passDetail>.5) {
      vec3 deck=texture2D(sheet,cloudUvAt(ray,point,passClock,0.),.33).rgb;
      float hot=min(deck.g,deck.r*deck.r);
      vec3 core=mix(vec3(.019,.027,.058),vec3(.074,.061,.102),passDawn);
      sky=mix(sky,core,.956*deck.g);
      sky+=vec3(1.07,.478,.203)*hot*(.493+1.49*east*east*east)*(.124+.896*dawn);
      sky+=passRose*deck.b*(.054+.14*east);
    }
  #endif
  vec3 cedar=mix(vec3(.012,.021,.037),vec3(.044,.067,.054),passDawn);
  sky=mix(sky,cedar,.923*occlusion);
  if(passDetail>.5)sky=kiteReflection(sky,point,ray);
  vec3 road=mix(vec3(.017,.019,.033),vec3(.043,.046,.055),passDawn);
  return mix(road,sky,smoothstep(-.144,.052,ray.y));
}
`

// Run after the foil, damage, rain normal and wiper paths. Feed the two
// specular lobes before Three applies Fresnel, roughness and clearcoat.
const light=/* glsl */`
  #include <lights_fragment_maps>
  #if defined( RE_IndirectSpecular ) && defined( USE_CLEARCOAT )
    // Average the drop normals for the broad reflection. Tiny beads
    // otherwise force the sky sampler to its coarsest mip on a wet car.
    vec3 passNormal=normalize(mix(geometryNormal,geometryClearcoatNormal,.292));
    vec3 passRay=reflect(-geometryViewDir,passNormal)*mat3(viewMatrix);
    vec3 passPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
    float shade;
    vec3 outdoors=passReflection(passPoint,passRay,shade)*passGloss;
    float spill=.172+.219*(1.-smoothstep(.14,.5,passDawn));
    radiance=radiance*spill+outdoors*.63;
    clearcoatRadiance=clearcoatRadiance*spill+outdoors*1.54;
    // High frequencies still catch the outlines of drops against a
    // bright sky. The wiper leaves a clean arc through these highlights.
    float glints=clamp(9.*(1.-dot(geometryNormal,geometryClearcoatNormal)),.0,1.);
    clearcoatRadiance*=1.+glints*2.3;
    // The main road survey already dims the sun as a whole. This is
    // the softer penumbra moving across a single bonnet and roof.
    float sunMask=1.-.52*shade;
    reflectedLight.directDiffuse*=sunMask;
    reflectedLight.directSpecular*=sunMask;
    clearcoatSpecularDirect*=sunMask;
    irradiance*=1.-.294*shade;
  #endif
`

type Fitting={mesh:Mesh,source:MeshStandardMaterial,coat:MeshStandardMaterial}

/** Use with the player root in the pass scene only. Release the fitting
 * with bind(null) before returning the player to the port or workshop.
 * Materials own their caches. Textures belong to the player and forest. */
export function createPassFinish(air:RidgeAir,canopy:Texture,sheet?:Texture|null) {
  const detail={value:1}
  const clouds=sheet?.image?sheet:null
  const sky=clouds?sheetGLSL+'\n#define PASS_CLOUDS\n':''
  const {rSun,rSky,rRose,rHaze,rDawn,rClock}=air.u
  const uniforms={...bridgeFrame(),passSun:rSun,passSky:rSky,passRose:rRose,passHaze:rHaze,
    passDawn:rDawn,passDetail:detail,passClock:rClock,sheet:{value:clouds},forestMap:{value:canopy}}
  const variants=new Map<MeshStandardMaterial,MeshStandardMaterial>()
  const fittings:Fitting[]=[]
  let installed:Group|null=null,children=0,disposed=false

  function release({target}: {target:MeshStandardMaterial}){
    target.removeEventListener('dispose',release)
    variants.get(target)?.dispose()
    variants.delete(target)
  }
  function lacquer(source:MeshPhysicalMaterial) {
    const coat=source.clone()
    const key=source.customProgramCacheKey()+' / Nami coat 4'+(clouds?' + sky':'')
    coat.name='Nami / '+(source.transparent?'glass':'lacquer')
    coat.customProgramCacheKey=()=>key
    coat.onBeforeCompile=(shader,renderer)=>{
      source.onBeforeCompile(shader,renderer)
      Object.assign(shader.uniforms,uniforms)
      shader.uniforms.passGloss={value:source.transparent?2.26:1}
      shader.fragmentShader=sky+common+shader.fragmentShader.replace('#include <lights_fragment_maps>',light)
    }
    coat.onBeforeRender=()=>{
      coat.color.copy(source.color)
      coat.clearcoat=source.clearcoat
      coat.clearcoatRoughness=source.clearcoatRoughness
      coat.clearcoatNormalScale.copy(source.clearcoatNormalScale)
    }
    return coat
  }
  function variant(source:MeshStandardMaterial,rubber:boolean) {
    const existing=variants.get(source)
    if(existing)return existing
    const coat=source instanceof MeshPhysicalMaterial?lacquer(source):passHardware(source,air,rubber)
    source.addEventListener('dispose',release)
    variants.set(source,coat)
    return coat
  }
  function bind(root:Group|null,quality=1){
    if(disposed)return
    detail.value=quality
    if(root===installed&&(!root||children===root.children.length))return
    for(const {mesh,source,coat} of fittings)if(mesh.material===coat)mesh.material=source
    fittings.length=0
    installed=root
    if(!root)return
    children=root.children.length
    const paint=root.getObjectByName('Painted panels')
    const glass=root.getObjectByName('Laminated glass')
    if(!(paint instanceof Mesh)||!(glass instanceof Mesh))return
    root.traverse(mesh=>{
      if(!(mesh instanceof Mesh))return
      const source=mesh.material
      if(!(source instanceof MeshStandardMaterial))return
      const rubber=mesh.name==='Tyre'
      const shield=mesh.parent===root&&!(mesh instanceof InstancedMesh)&&(
        mesh.name==='Brightwork'||mesh.name==='Smoked trim'||mesh.name==='Weatherstrip and ABS')
      if(source!==paint.material&&source!==glass.material&&!shield&&!rubber)return
      fittings.push({mesh,source,coat:variant(source,rubber)})
    })
    for(const {mesh,coat} of fittings)mesh.material=coat
  }
  function dispose(){
    if(disposed)return
    bind(null)
    disposed=true
    for(const source of variants.keys())release({target:source})
  }
  return {bind,dispose}
}
