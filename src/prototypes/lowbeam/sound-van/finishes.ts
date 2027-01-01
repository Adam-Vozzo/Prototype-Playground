import {
  DoubleSide, Float32BufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, Vector4,
} from 'three'
import { Batch } from '../cars/loft'
import { Panels } from './ranges'
import type { P, Surface, XY } from '../cars/loft'
import { rain } from '../cars/finish-detail'
import { printing, sample, wake } from './print'
import type { Tile } from './print'

export const seal=0x11151b, abs=0x252d37, coal=0x080b10, chrome=0xdcd6c9, oxblood=0x9a2230
export const axes=[-1.28,1.28] as const
export const wheelY=.315

// intensity is in linear radiance. Parking lamps stay on when the set stops.
// The two VU rows share a draw with plates, lens optics and the printed fascia.
type Bus='park'|'sign'|'bass'|'mid'|'air'|'left'|'right'
const channels:Record<Bus,number>={park:0,sign:1,bass:2,mid:3,air:4,left:5,right:6}
export type Light=[gain:number,bus?:Bus,threshold?:number]
const whiteLight:Light=[0]
class Letters extends Panels {
  private lamps:number[]=[]
  ink(tile:Tile,n:number,m:number,at:Surface,light=whiteLight,tint=0xffffff,uv?:(u:number,v:number)=>XY) {
    const base=this.vertexCount
    const tex=sample(tile)
    this.skin(n,m,at,tint,false,undefined,uv?(u,v)=>tex(...uv(u,v)):tex)
    const [gain,bus='park',threshold=0]=light
    for(let i=base;i<this.vertexCount;i++)this.lamps.push(gain,channels[bus],threshold)
  }
  label(tile:Tile,c:P,w:number,h:number,light=whiteLight,tint=0xffffff) {
    this.ink(tile,1,1,(u,v)=>[c[0]+w*(u-.5),c[1]+h*(v-.5),c[2]],light,tint)
  }
  geometry(){
    const geometry=super.geometry()
    geometry.setAttribute('bulb',new Float32BufferAttribute(this.lamps,3))
    this.lamps=[]
    return geometry
  }
}

// Local bounce from the two light pipes and the strips on the hatch, evaluated
// on the vehicle only. No per-van lights are added to the venue's shader list.
const bounce=/* glsl */`
  vec3 wagonBounce(vec3 p) {
    vec2 q=vec2(abs(p.x)-.339,p.y-.843);
    float back=smoothstep(1.70,2.01,p.z);
    float ring=abs(length(q)-.257);
    float led=1./(1.+dot(vec2(ring,p.z-2.061),vec2(ring,p.z-2.061))*226.);
    float cone=1.-smoothstep(.15,.265,length(q));
    float lid=smoothstep(1.76,1.98,p.y)*smoothstep(2.11,2.61,p.z);
    float rail=1.-smoothstep(.58,.855,abs(p.x));
    float sill=1.-smoothstep(.0,.29,abs(p.y-.529));
    float meter=1.-smoothstep(.05,.29,length(vec2(max(0.,abs(p.x)-.19),p.y-1.493)));
    vec3 heat=vec3(1.,.174,.039)*((.46*led+.105*cone+.097*sill)*(.45+.95*radio.x));
    vec3 cool=vec3(.05,.75,.88)*(.23*meter+.17*lid)*(.62+.55*radio.y);
    vec3 desk=vec3(.91,.56,.29)*.17*(1.-smoothstep(.04,.37,abs(p.y-1.619)));
    // The parking lamps and the shielded plate lights have independent
    // power. Keep this spill on the jambs, lens wells and bumper corners.
    vec3 d=vec3(abs(p.x)-.795,max(abs(p.y-.824)-.096,0.),p.z-2.158);
    vec3 tag=vec3(abs(p.x)-.102,p.y-.46,p.z-2.286);
    vec3 tail=vec3(.68,.029,.017)/(1.+dot(d,d)*234.);
    vec3 number=vec3(.32,.243,.139)*(1.-smoothstep(.459,.476,p.y))/(1.+dot(tag,tag)*189.);
    return back*(radio.w*(heat+cool+desk)*(.33+.67*rail)+tail+number);
  }
`

const lamps=/* glsl */`
  float mode=vBulb.y;
  float outputLight=1.;
  if(mode>4.5){
    float value=mode<5.5?levels.x:levels.y;
    float peak=mode<5.5?levels.z:levels.w;
    float lit=max(smoothstep(-.014,.014,value-vBulb.z),1.-smoothstep(.011,.026,abs(peak-vBulb.z)));
    diffuseColor.rgb*=.042+.958*lit*radio.w;
    outputLight=lit*radio.w;
  }else if(mode>.5) {
    float drive=mode<1.5?1.:mode<2.5?.37+radio.x:mode<3.5?.46+radio.y:.42+radio.z;
    outputLight=drive*radio.w;
    diffuseColor.rgb*=.31+.69*radio.w;
  }
  totalEmissiveRadiance+=vBulb.x*outputLight*diffuseColor.rgb;
`

export function finishVan() {
  const radio=new Vector4(0,0,0,1)
  const levels=new Vector4()
  const beads=rain(),transfer=wake(),atlas=printing()
  const base={side:DoubleSide,vertexColors:true} as const
  const paint=new MeshPhysicalMaterial({...base,color:0x1d4067,roughness:.286,metalness:.46,
    clearcoat:.87,clearcoatRoughness:.144,clearcoatNormalMap:beads})
  const glass=new MeshPhysicalMaterial({...base,color:0x31495d,roughness:.116,metalness:.45,
    clearcoat:.8,clearcoatRoughness:.11,clearcoatNormalMap:beads,
    transparent:true,depthWrite:false,forceSinglePass:true,opacity:.59})
  paint.clearcoatNormalScale.setScalar(.29)
  glass.clearcoatNormalScale.setScalar(.3)
  const trim=new MeshStandardMaterial({...base,roughness:.57,metalness:.084})
  const metal=new MeshStandardMaterial({...base,roughness:.262,metalness:.71})
  const ink=new MeshStandardMaterial({...base,roughness:.32,metalness:.185,map:atlas,alphaTest:.39})
  const paper=new MeshStandardMaterial({...base,roughness:.505,metalness:.28})

  const materials={paint,trim,metal,ink,paper,glass}
  for(const [kind,mat] of Object.entries(materials)) {
    mat.name='High Water · '+kind
    mat.customProgramCacheKey=()=>kind==='paint'?'van-coat':kind==='ink'?'van-lamps':'van-bounce'
    mat.onBeforeCompile=shader=>{
      shader.uniforms.radio={value:radio}
      shader.vertexShader='varying vec3 wagon;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n wagon=position;')
      shader.fragmentShader='varying vec3 wagon; uniform vec4 radio;\n'+bounce+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        if(wagon.z>1.70) totalEmissiveRadiance+=wagonBounce(wagon)*(diffuseColor.rgb+vec3(.025));
      `)
      if(kind==='paint'){
        shader.uniforms.transfer={value:transfer}
        shader.fragmentShader='uniform sampler2D transfer;\n'+shader.fragmentShader
          .replace('#include <color_fragment>',`
            #include <color_fragment>
            vec2 panel=vec2(wagon.z/4.48+.5,(wagon.y-.112)/.957);
            vec4 foil=texture2D(transfer,clamp(panel,0.,1.));
            float cover=foil.a*smoothstep(.77,.858,abs(wagon.x))*(1.-smoothstep(2.03,2.137,abs(wagon.z)))
              *(1.-smoothstep(1.011,1.046,wagon.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,foil.rgb,cover);
            float grime=.16*(1.-smoothstep(.19,.44,wagon.y));
            diffuseColor.rgb*=1.-grime;
          `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor+=cover*.114+grime;')
          .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor*=1.-.84*cover;')
      }else if(kind==='ink'){
        shader.uniforms.levels={value:levels}
        shader.vertexShader='attribute vec3 bulb; varying vec3 vBulb;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n vBulb=bulb;')
        shader.fragmentShader='varying vec3 vBulb; uniform vec4 levels;\n'+shader.fragmentShader.replace(
          '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n'+lamps)
      }
    }
  }
  const parts={
    paint:new Panels(paint,'Ink blue enamel',.52),
    trim:new Panels(trim,'Weatherstrips, upholstery and mouldings'),
    metal:new Panels(metal,'Spun wheels, bezels and fittings'),
    glass:new Batch(glass,'Smoked laminated glass',.48),
    ink:new Letters(ink,'Station graphics, lamps and level meters'),
  }
  parts.paint.tolerance=.002
  return {parts,paper,radio,levels,dispose(){
    for(const material of Object.values(materials))material.dispose()
    beads.dispose();transfer.dispose();atlas.dispose()
  }}
}
export type Parts=ReturnType<typeof finishVan>['parts']
