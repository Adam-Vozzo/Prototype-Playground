import {
  CanvasTexture, Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, Vector4,
} from 'three'
import type { MeshPhysicalMaterial } from 'three'
import { abrasion, wearFragment } from './wear'
import { aeroContact, basecoat, pearl } from './lacquer'
import type { Wing } from './finishes'

export type Livery = 'plain' | 'pinstripe' | 'works'

// A small tile of water beads in tangent space. Only the outer lacquer sees
// this normal, leaving the softer pearl reflection and the dry base intact.
export function rain() {
  const size=256
  const pixels = new Uint8Array(size*size*4)
  let state=17261
  const random=()=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
  for(let i=0;i<pixels.length;i+=4) {
    pixels[i]=127+random()*2
    pixels[i+1]=127+random()*2
    pixels[i+2]=pixels[i+3]=255
  }
  // At 436 mm per tile even a four-texel radius made a single droplet
  // about as wide as a door lock. Keep the large coalesced beads sparse.
  for(let i=0;i<1387;i++) {
    const r=.54+random()**2.51*2.23
    const rx=r*(.82+random()*.35),ry=r*(1+random()*.336)
    const cx=random()*size,cy=random()*size
    const stretch=(random()-.5)*.29
    for(let y=Math.floor(cy-ry);y<=cy+ry;y++) {
      for(let x=Math.floor(cx-rx-1);x<=cx+rx+1;x++) {
        const u=(x-cx+(y-cy)*stretch)/rx,v=(y-cy)/ry
        const d=u*u+v*v
        if (d>1) continue
        const k=4*(((y+size)%size)*size+(x+size)%size)
        const g=(.41+.44*d)*Math.min(1,(1-d)*9)
        pixels[k]=Math.round(127.5+127.5*u*g)
        pixels[k+1]=Math.round(127.5+127.5*v*g)
        pixels[k+2]=Math.round(127.5*(1+Math.sqrt(1-d*g*g)))
      }
    }
  }
  // Independent seed phase so the drops do not move when fitting paint.
  for(let i=3;i<pixels.length;i+=4)pixels[i]=random()*256
  const map=new DataTexture(pixels,size,size)
  map.wrapS=map.wrapT=RepeatWrapping
  map.minFilter=LinearMipmapLinearFilter
  map.magFilter=LinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

const cream='#f3ede1', ink='#132031', red='#ea4834', gold='#dfbd75'

// Paint the two sides separately so both number panels read from outside.
// The atlas is built on selection and sampled on the real panels, including
// the flared arches. This avoids a second body shell or a z-fighting decal.
function draw(g: CanvasRenderingContext2D, kind: Livery) {
  const poly=(color:string, pts:number[])=>{
    g.fillStyle=color
    g.beginPath()
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
    g.closePath()
    g.fill()
  }
  g.clearRect(0,0,2048,640)
  if(kind==='plain')return
  for(let i=0;i<2;i++){
    g.save()
    g.translate(0,320*i)
    g.beginPath()
    g.rect(0,0,2048,320)
    g.clip()
    const text=(label:string,x:number,y:number,size:number,fill:string,width?:number)=>{
      g.save()
      g.translate(x,y)
      g.transform(i===1?-1:1,0,-.23,1,0,0)
      g.font='900 '+size+'px Arial, sans-serif'
      g.fillStyle=fill
      g.textAlign='center'
      g.textBaseline='middle'
      if(width)g.fillText(label,0,0,width)
      else g.fillText(label,0,0)
      g.restore()
    }
    if(kind==='pinstripe') {
      poly(ink,[12,113,548,84,1687,47,1860,44,1836,62,564,100,12,127])
      poly(gold,[20,116,550,87,1687,50,1851,47,1838,54,564,95,20,122])
      poly(cream,[581,104,1671,67,1659,70,591,107])
      poly(ink,[783,243,1384,226,1372,257,748,272])
      poly(gold,[791,246,1377,229,1367,254,764,267])
      text('T W I N   C A M   /   2 6 R',1106,248,17,ink,306)
      for(let k=0;k<3;k++) {
        const x=1859+k*21
        poly(ink,[x,43,x+18,43,x+1,61,x-17,61])
        poly(gold,[x,47,x+10,47,x+3,54,x-6,54])
      }
    } else {
      // A rising wave cut into three swept vanes, a tournament number and a
      // lower crest. The slashes remain visible above the rear wheel opening.
      poly(ink,[0,205,718,186,1105,160,1536,81,1864,0,2021,0,1488,215,1078,282,451,300,0,270])
      poly(cream,[0,199,705,178,1073,155,1491,79,1820,0,1866,0,1504,100,1099,178,717,205,0,219])
      poly(red,[4,231,557,219,1074,183,1499,109,1904,0,1992,0,1480,155,1092,218,476,267,4,265])
      poly(cream,[610,289,1073,260,1428,187,1392,208,1075,278,626,299])
      poly(ink,[683,70,987,70,946,254,644,254])
      poly(cream,[692,78,977,78,938,244,656,244])
      poly(red,[692,78,977,78,971,103,686,103])
      text('K O G A N E',829,91,17,cream,218)
      text('26',816,176,155,ink,225)
      text('ASTER',1148,216,40,cream,177)
      for(let k=0;k<3;k++){
        const x=1576+k*78
        poly(ink,[x,0,x+43,0,x-118,105-k*19,x-159,116-k*19])
      }
    }
    g.restore()
  }
}

export type Foil=(ctx:CanvasRenderingContext2D,kind:Livery)=>void

export function graphics(paint:MeshPhysicalMaterial,alternate?:Foil,compact=false) {
  const damage=abrasion()
  const render=alternate??draw
  const artwork={value:null as CanvasTexture|null}
  const mode={value:0}
  const pedestal=new Vector4(0,0,0,0)
  function wingShade(kind:Wing) {
    const circuit=kind==='circuit'
    if(kind==='clean'||kind==='touring'&&!compact)pedestal.set(0,0,0,0)
    else if(compact)pedestal.set(.481,1.162,1.25,.019)
    else if(alternate)pedestal.set(circuit?.381:.618,1.808,.852,circuit?.044:.083)
    else pedestal.set(circuit?.407:.559,1.946,.875,circuit?.027:.042)
  }
  const foil={value:new Color(gold)}
  let selected:Livery='plain'
  const set=(kind:Livery)=>{
    if(selected===kind)return
    selected=kind
    mode.value=kind==='works'?2:kind==='pinstripe'?1:0
    foil.value.set(kind==='works'?cream:gold)
    if(kind==='plain')return
    if (!artwork.value) {
      const sheet=document.createElement('canvas')
      sheet.width=2048
      sheet.height=640
      artwork.value=new CanvasTexture(sheet)
      artwork.value.colorSpace=SRGBColorSpace
      artwork.value.anisotropy=4
    }
    render(artwork.value.image.getContext('2d')!,kind)
    artwork.value.needsUpdate=true
  }

  paint.customProgramCacheKey=()=>compact?'Tobi wrapping':alternate?'Ibis side foil 2':'Aster side foil 2'
  paint.onBeforeCompile=shader=>{
    shader.uniforms.impactLevels={value:damage.levels}
    shader.uniforms.bodyScuffs={value:damage.mask}
    shader.uniforms.raceLivery=mode
    shader.uniforms.pedestal={value:pedestal}
    shader.uniforms.trimTone=foil
    shader.uniforms.worksArt=artwork
    shader.vertexShader='varying vec3 panelMetres;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n panelMetres=uv.x>8.?vec3(0.,position.y,0.):position;')
    shader.fragmentShader=`
      varying vec3 panelMetres;
      uniform vec4 impactLevels;
      uniform sampler2D bodyScuffs;
      uniform float raceLivery;
      uniform vec4 pedestal;
      uniform vec3 trimTone;
      uniform sampler2D worksArt;
    `+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 pCoat=panelMetres${compact?'*vec3(1.129,1.027,1.211)':''};
      vec3 absCoat=abs(pCoat);
      float vinyl=0.;
      if (raceLivery>.5) {
        vec2 sideUV=vec2(pCoat.z/4.28+.5, (pCoat.y-.164)/.666);
        float bodySide=smoothstep(.767,.811,absCoat.x)
          *smoothstep(.0,.018,sideUV.y)*(1.-smoothstep(.983,1.,sideUV.y))
          *(1.-smoothstep(2.043,2.087,absCoat.z));
        sideUV.y=.5*clamp(sideUV.y,.002,.998)+(pCoat.x<0.?.5:0.);
        vec4 logo=texture2D(worksArt,sideUV);
        vinyl=logo.a*bodySide;
        diffuseColor.rgb=mix(diffuseColor.rgb,logo.rgb,vinyl);
        // Longitudinal bonnet and deck stripes wrap until the panel ends.
        float works=step(1.5,raceLivery);
        ${compact?`
          float upper=smoothstep(.639,.691,pCoat.y)*(1.-smoothstep(-1.251,-1.12,pCoat.z));
          upper*=smoothstep(-2.109,-2.043,pCoat.z);
          float dx=pCoat.x+.314;
        `:alternate?`
          float upper=smoothstep(.464,.52,pCoat.y)*(1.-smoothstep(-1.26,-1.143,pCoat.z));
          upper*=smoothstep(-2.092,-1.984,pCoat.z);
          float dx=abs(pCoat.x)-.178;
        `:`
          float upper=smoothstep(.635,.691,pCoat.y)*(1.-smoothstep(.89,.928,pCoat.y));
          upper*=1.-smoothstep(2.092,2.143,absCoat.z);
          float dx=pCoat.x-.309;
        `}
        float aa=max(.001,fwidth(dx));
        float a=1.-smoothstep(.011-aa,.011+aa,abs(dx+.067));
        float b=1.-smoothstep(.041-aa,.041+aa,abs(dx));
        float c=1.-smoothstep(.012-aa,.012+aa,abs(dx-.068));
        vec3 mark=mix(vec3(.817,.058,.028),vec3(.008,.013,.026),b);
        mark=mix(mark,trimTone,a);
        float stripe=max(max(a,b),c)*upper*works;
        diffuseColor.rgb=mix(diffuseColor.rgb,mark,stripe);
        vinyl=max(vinyl,stripe);
      }
      // Low panels pick up dirt thrown back from the tyres and less skylight.
      float kick=(1.-smoothstep(.114,.423,pCoat.y));
      float grime=kick*(.093+.096*smoothstep(.58,.9,absCoat.x));
      diffuseColor.rgb*=1.-grime;
      ${wearFragment(!!alternate&&!compact)}
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor+=vinyl*.101+grime*.46+abraded*.225+overspray*.214;
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor*=1.-.79*vinyl;
      metalnessFactor=mix(metalnessFactor*(1.-.73*overspray),.86,exposed);
    `).replace('#include <clearcoat_normal_fragment_maps>',`
      ${basecoat}
      if(impacts) {
        vec3 dx=dFdx(-vViewPosition);
        vec3 dy=dFdy(-vViewPosition);
        vec3 tx=cross(dy,normal);
        vec3 ty=cross(normal,dx);
        float det=dot(dx,tx);
        vec3 grad=(tx*dFdx(creaseDepth)+ty*dFdy(creaseDepth))*sign(det)/max(abs(det),1.e-8);
        grad*=min(1.,.285/max(.0001,length(grad)));
        normal=normalize(normal-.61*grad);
        clearcoatNormal=normalize(clearcoatNormal-grad);
      }
    `).replace('#include <lights_physical_fragment>',`
      #include <lights_physical_fragment>
      material.clearcoatRoughness+=.145*vinyl+.29*grime+.411*abraded+.162*overspray;
      material.clearcoat*=1.-.839*abraded;
      ${pearl}
    `).replace('#include <opaque_fragment>',`
      ${aeroContact}
      #include <opaque_fragment>
    `)
  }
  return {
    set, wingShade, setWear:damage.setWear,
    setScorch:(value:number)=>{damage.levels.w=value},
    dispose(){artwork.value?.dispose();damage.dispose()},
  }
}
