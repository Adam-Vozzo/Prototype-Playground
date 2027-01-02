import { Color, Matrix4 } from 'three'
import type { MeshPhysicalMaterial } from 'three'
import type { Link } from '../freeway/layout'
import { fuelSite, placeSite } from '../freeway/service-sites'
import { districts } from '../freeway/waysides/joinery'
import { bayCentre, bayReflection } from './bay-reflection'

// The existing HDR probes describe the distant light. The near fluorescents
// need parallax, particularly along the glass and broad shoulder of the car.
// Intersect one ray with their mounting plane. Work in station coordinates
// so all fourteen ceiling units cost the same as a single rounded rectangle.
const declarations=/* glsl */`
  uniform mat4 fixtureFromView;
  uniform float localLight;
  uniform float roadLight;
  uniform float depot;
  uniform vec3 courtLight;

  float fixture(vec2 at,vec2 halfSize,float blur) {
    vec2 e=abs(at)-halfSize;
    return 1.-smoothstep(-blur,blur,max(e.x,e.y));
  }

  ${bayReflection}

  // Use the actual three nearest freeway lights, including their colour
  // and range fade. Resolve the luminous face around each point highlight.
  // The twin tunnel tubes run lengthwise, the higher mast lamps crosswise.
  vec3 roadFixture(vec3 source,vec3 colour,vec2 slope,float blur){
    vec2 offset=source.xz-source.y*slope;
    float mast=smoothstep(5.6,6.8,source.y);
    vec2 size=mix(vec2(.209,1.497),vec2(.479,.167),mast);
    float w=clamp(blur*length(source),.072,1.35);
    float core=fixture(offset,size,w);
    float spill=fixture(offset,size,3.1*w);
    return colour*(.102*core+.022*spill)*(.209/(w+.095));
  }

  // Workshop hall.ts, twin longitudinal runs at 3.19 m. Keep the broad,
  // filtered bounce in the room probe and pick out each tube separately.
  vec3 bayLights(vec3 p,vec3 r,float blur){
    float t=(3.19-p.y)/max(.07,r.y);
    vec2 bar=p.xz+t*r.xz;
    vec2 d=abs(bar)-vec2(1.91,1.47);
    d.x=abs(d.x)-.059;
    float w=clamp(blur*t,.035,.38);
    float core=fixture(d,vec2(.03,1.206),w);
    float spill=fixture(d,vec2(.09,1.219),w*2.7);
    vec3 colour=mix(vec3(.42,.85,.93),vec3(.36,.654,1.),step(0.,bar.x));
    return colour*(core*5.6+spill*.84)*(.08/(w+.038));
  }

  // Same basis and emitter centres as freeway/stations/canopy.ts. The
  // ceiling masks the open sky and the kiosk strip is behind the pumps.
  vec3 forecourt(vec3 p,vec3 r,float blur,out float cover){
    float t=(4.48-p.y)/max(.033,r.y);
    vec2 at=p.xz+t*r.xz;
    float w=clamp(t*blur,.063,1.27);
    float shade=fixture(at-vec2(0.,1.144),vec2(14.22,4.30),w*1.8);
    shade*=smoothstep(.034,.159,r.y);
    vec2 offset=vec2(at.x-4.*clamp(floor(at.x*.25+.5),-3.,3.),abs(at.y-1.575)-1.325);
    vec3 bulb=mix(vec3(.478,1.,.782),vec3(1.,.891,.657),step(1.575,at.y));
    float hot=fixture(offset,vec2(.84,.189),w);
    float veil=fixture(offset,vec2(.926,.257),w*3.36);
    vec3 ceiling=(vec3(.117,.135,.124)+bulb*(hot*4.6+veil*1.23)*(.258/(w+.138)))*shade;
    float wall=(p.z+1.38)/max(.047,-r.z);
    vec2 kiosk=p.xy+wall*r.xy;
    float shop=fixture(kiosk-vec2(0.,1.81),vec2(10.94,1.81),.19);
    shop*=step(.0,wall)*smoothstep(.053,.2,-r.z);
    cover=max(shade,shop)*localLight;
    if(shop<=0.) return ceiling*localLight;
    float width=clamp(blur*wall,.062,.65);
    float light=fixture(kiosk-vec2(0.,2.332),vec2(2.56,.061),width);
    float opening=fixture(kiosk-vec2(0.,1.67),vec2(2.66,.663),width*1.4);
    float edge=fixture(kiosk-vec2(0.,3.643),vec2(10.98,.071),width);
    vec3 booth=vec3(.034,.051,.049)+vec3(1.,.65,.29)*(.33*opening+light*3.6+edge);
    return mix(ceiling,booth,shop)*localLight;
  }
`

const nearby=/* glsl */`
  #include <lights_fragment_maps>
  #if defined(RE_IndirectSpecular) && defined(USE_CLEARCOAT)
    #if NUM_POINT_LIGHTS >= 3 && defined(USE_ENVMAP)
      float openRoad=roadLight;
      if(depot>0.) {
        vec3 p=(fixtureFromView*vec4(-vViewPosition,1.)).xyz;
        float inside=hallWeight(p);
        if(inside>0.) {
          vec3 n=normalize(mix(geometryNormal,geometryClearcoatNormal,.4));
          vec3 ray=mat3(fixtureFromView)*reflect(-geometryViewDir,n);
          float blur=.0042+.584*pow2(material.clearcoatRoughness);
          vec3 base;
          vec3 room=hallReflection(p,ray,blur,base);
          // Retain the illuminance and soft flake response from the three
          // nearest lamps. Their point highlights would double the tubes.
          float energy=dot(pointLights[0].color+pointLights[1].color+pointLights[2].color,vec3(.24,.66,.10));
          float lit=clamp(energy/57.,0.,1.38);
          openRoad*=1.-inside;
          float peak=dot(reflectedLight.directSpecular,vec3(.24,.66,.10));
          clearcoatSpecularDirect*=1.-inside;
          reflectedLight.directSpecular*=mix(1.,.66/(1.+peak*1.24),inside);
          radiance=mix(radiance,radiance*.39+base*(.34+.38*lit),inside);
          clearcoatRadiance=mix(clearcoatRadiance,room*(2.32*lit)+clearcoatRadiance*.11,inside);
        }
      }
      if(openRoad>0.) {
        // The freeway aligns the environment with the current stretch of
        // road. Keep the subtraction in view space even on distant links.
        mat3 eyeFromRoad=mat3(viewMatrix)*envMapRotation;
        vec3 n=normalize(mix(geometryNormal,geometryClearcoatNormal,.286));
        vec3 viewRay=reflect(-geometryViewDir,n);
        vec3 ray=viewRay*eyeFromRoad;
        vec2 slope=ray.xz/max(.075,ray.y);
        float blur=.012+pow2(material.clearcoatRoughness)*1.27;
        if(courtLight.g>0.) {
          vec3 p=(fixtureFromView*vec4(-vViewPosition,1.)).xyz;
          carPark(p,mat3(fixtureFromView)*viewRay,blur,courtLight,radiance,clearcoatRadiance);
        }
        vec3 field=vec3(0.);
        for(int i=0;i<3;i++) {
          vec3 source=(pointLights[i].position+vViewPosition)*eyeFromRoad;
          field+=roadFixture(source,pointLights[i].color,slope,blur);
        }
        field*=openRoad*smoothstep(.074,.237,ray.y);
        // Roll off the pinprick at the centre as the face of the fitting
        // takes over. Keep the broad diffuse pool and its colour intact.
        float peak=dot(clearcoatSpecularDirect+reflectedLight.directSpecular,vec3(.24,.66,.10));
        float share=openRoad*peak/(1.23+peak);
        clearcoatSpecularDirect*=1.-.68*share;
        reflectedLight.directSpecular*=1.-.47*share;
        radiance+=field*.266;
        clearcoatRadiance+=field*1.89;
      }
    #endif
    if(localLight!=0.) {
      vec3 p=(fixtureFromView*vec4(-vViewPosition,1.)).xyz;
      vec3 n=normalize(mix(geometryNormal,geometryClearcoatNormal,.421));
      vec3 ray=mat3(fixtureFromView)*reflect(-geometryViewDir,n);
      float blur=.014+pow2(material.clearcoatRoughness)*1.22;
      float occlusion=0.;
      vec3 field;
      if(localLight<0.) field=bayLights(p,ray,blur);
      else field=forecourt(p,ray,blur,occlusion);
      radiance=radiance*(1.-.78*occlusion)+field*.373;
      clearcoatRadiance=clearcoatRadiance*(1.-.857*occlusion)+field*1.51;
    }
  #endif
`

export function localReflections(paint:MeshPhysicalMaterial,glass:MeshPhysicalMaterial) {
  const toStation=new Matrix4()
  const toCourt=new Matrix4()
  const fascia=new Color(),off=new Color(0)
  const courtLight={value:off}
  const fixtureFromView={value:new Matrix4()}
  const localLight={value:0}
  const roadLight={value:0}
  const depot={value:0}
  let current:Link|undefined
  let station:number|undefined
  let workshop:number|undefined
  let court:number|undefined
  let weight=0

  function setCanopy(link?:Link,s=0) {
    if(link!==current){
      current=link
      station=link&&fuelSite(link.id)?.s
      const site=link&&placeSite(link.id)
      workshop=site?.kind==='garage'?site.s:undefined
      court=site?.kind==='rest'?site.s:undefined
      if(link&&court!==undefined){
        const {f,u,r}=link.frame(court)
        toCourt.makeBasis(f,u,r).setPosition(link.at(court)).invert()
        fascia.setHex(districts.find(d=>d.name===site?.name)?.accent??0xffdeb0)
      }
      const origin=workshop??station
      if(link&&origin!==undefined) {
        const {f,u,r}=link.frame(origin)
        toStation.makeBasis(f,u,r).setPosition(link.at(origin,workshop===undefined?-12:bayCentre,0)).invert()
      }
    }
    const k=station===undefined?0:Math.max(0,Math.min(1,(43-Math.abs(s-station))/21))
    weight=k*k*(3-2*k)
    localLight.value=weight
    roadLight.value=link?1-weight:0
    depot.value=workshop!==undefined&&Math.abs(s-workshop)<26?1:0
    courtLight.value=court!==undefined&&Math.abs(s-court)<49?fascia:off
  }
  for(const source of [paint,glass]){
    const pending=source.onBeforeCompile
    const key=source.customProgramCacheKey()+' / local fixtures'
    source.customProgramCacheKey=()=>key
    source.onBeforeRender=(_,scene,camera)=>{
      const inBay=scene.environment?.name.startsWith('Workshop ')
      localLight.value=inBay?-1:weight
      // Cancel the kilometre-scale offsets at CPU precision. Direct and
      // reflected views have different origins even when the car is still.
      if(inBay)fixtureFromView.value.copy(camera.matrixWorld)
      else if(courtLight.value!==off)fixtureFromView.value.multiplyMatrices(toCourt,camera.matrixWorld)
      else if(weight>0||depot.value)fixtureFromView.value.multiplyMatrices(toStation,camera.matrixWorld)
    }
    source.onBeforeCompile=(shader,renderer)=>{
      pending.call(source,shader,renderer)
      shader.uniforms.fixtureFromView=fixtureFromView
      shader.uniforms.localLight=localLight
      shader.uniforms.roadLight=roadLight
      shader.uniforms.depot=depot
      shader.uniforms.courtLight=courtLight
      shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <lights_fragment_maps>',nearby)
    }
  }
  return setCanopy
}
