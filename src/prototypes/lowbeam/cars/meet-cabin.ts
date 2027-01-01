import { DoubleSide, MeshStandardMaterial } from 'three'
import { lerp, plus, sides, tau } from './loft'
import { shoulder } from './rival-form'
import { stations } from './rival-roof'
import type { P } from './loft'
import type { RivalBody } from './rival-form'
import type { RivalParts } from './rival'

// The shared Orca interior sits in the cut-out of the upper shell. Only
// the parked car carries these seats, wheel and illuminated receiver.
export function showCabin(parts:RivalParts,style:RivalBody) {
  const [foot,a,,heel,h]=stations[style]
  const {trim,lamps}=parts
  const tint={notch:0x9a5240,hatch:0x355578,estate:0x8d6742,targa:0x783946,gt:0xb53232}[style]
  const bucket=style==='targa'||style==='gt'
  const cloth=bucket?0x22242a:style==='estate'?0x4c4240:0x333944
  const shell=0x171b23,graphite=0x2d3039
  // Carpet, centre console and rear parcel shelf. The bench terminates
  // before the wheel tub starts to narrow inside the rear side panel.
  trim.box([0,.511,.023],[.225,.273,.864],shell)
  trim.box([0,.653,.212],[.224,.053,.349],graphite)
  trim.rod([0,.641,-.076],[0,.746,-.098],.013,0x87877e,6)
  trim.pod([0,.755,-.098],[.037,.041,.038],shell,.67,7)
  trim.box([0,.666,.732],[1.272,.136,.534],cloth)
  trim.box([0,.734,.947],[1.18,.31,.137],graphite,-.23)
  const parcel=(u:number,v:number):P=>{
    const z=lerp(.996,heel-.073,v)
    return [.664*(2*u-1),shoulder(z)+.034-.008*(2*u-1)**4,z]
  }
  trim.skin(5,4,parcel,shell)
  trim.skin(5,1,(u,v)=>plus(parcel(u,0),[0,-.142*v,0]),graphite)
  for(const s of sides){
    trim.pod([s*.329,.489,-.016],[.249,.102,.247],cloth,.43,10)
    trim.box([s*.329,.592,-.052],[.287,.012,.309],graphite)
    for(const k of sides)trim.box([s*.329+.165*k,.599,-.052],[.019,.01,.354],tint)
    trim.box([s*.635,.653,.056],[.11,.077,.487],shell)
    trim.box([s*.646,.746,-.177],[.027,.028,.163],0x6a6b6f)
  }
  // Top of the right-hand dash and padded binnacle.
  const cowl=(u:number,v:number):P=>{
    const q=2*u-1
    const z=lerp(foot+.219,-.278,v)
    return [.66*q,.873-.031*q*q+.024*v-.013*v*v,z-.047*q*q]
  }
  trim.skin(10,3,cowl,graphite)
  // The defroster slots and dashboard speakers keep the long expanse
  // of soft-touch vinyl readable through the screened windscreen.
  for(const s of sides){
    const dash=(u:number,v:number,z=.003)=>plus(cowl(.5+.5*s*u,v),[0,z,0])
    for(const j of [0,1,2]){
      trim.skin(4,1,(u,v)=>dash(.052+.614*u,.132+.038*j+.019*v),0x111318)
    }
    const grille=(u:number,v:number)=>dash(.758+.172*u,.203+.334*v)
    trim.skin(3,1,grille,0x15171b)
    for(const k of [1,2,3,4])trim.skin(1,1,(u,v)=>plus(grille(u,.185*k+.053*v),[0,.003,0]),0x35393f)
    const rear=(u:number,v:number)=>plus(parcel(.5+s*(.136+.249*u),.114+.232*v),[0,.004,0])
    trim.skin(3,2,rear,0x0e1219)
    for(const j of [1,2,3])trim.skin(3,1,(u,v)=>plus(rear(u,.22*j+.061*v),[0,.002,0]),0x282b33)
  }
  trim.box([0,.891,-.413],[.19,.019,.081],0x12151b)
  trim.box([0,.902,-.413],[.162,.004,.067],0x40444a)
  trim.skin(10,1,(u,v)=>plus(cowl(u,1),[0,-.261*v,-.042*v]),shell)
  trim.skin(10,1,(u,v)=>plus(cowl(u,0),[0,-.091*v,-.201*v]),graphite)
  trim.rod([.326,.849,-.423],[.326,.895,-.124],.043,shell,8)
  trim.box([0,.753,-.301],[.235,.231,.131],graphite,.108)
  for(const x of [-.082,.082])trim.rod([x,.781,-.25],[x,.781,-.216],.017,shell,6)
  for(const y of [.696,.705,.803,.819])trim.box([0,y,-.233],[.198,.008,.025],shell)
  trim.pod([.326,.903,-.346],[.19,.063,.146],shell,.51,10)
  trim.skin(5,1,(u,v)=>[.201+.239*u,.892+.039*v,-.196],0x11131c)
  const rim=(u:number,r=.158):P=>[.326+r*Math.cos(u*tau),.893+r*Math.sin(u*tau),-.115-.05*Math.sin(u*tau)]
  trim.rail(18,u=>rim(u),.016,shell,5)
  trim.rail(2,u=>rim(.228+.044*u),.0168,tint,5)
  const hub:P=[.326,.897,-.116]
  for(const t of [.031,.469,.75])trim.rod(hub,rim(t),.021,graphite,4,.013)
  trim.pod(hub,[.063,.047,.043],shell,.56,8)
  // Small dim tell-tales on the centre stack remain visible through the
  // side glass. Their luminance is packed with the existing emitter draw.
  trim.box([0,.886,-.312],[.211,.059,.077],shell)
  lamps.skin(1,1,(u,v)=>[.13*(u-.5),.884+.013*v,-.271],0x26493c)
  trim.rod([0,h+.003,a],[0,h-.079,a+.06],.012,shell,5)
  trim.pod([0,h-.077,a+.058],[.119,.037,.021],shell,.46,8)
  trim.box([0,h-.075,a+.077],[.214,.053,.006],0x7a8187)
  trim.box([0,h-.084,a+.035],[.052,.027,.013],graphite)
  for(const s of sides){
    const base=.5
    const back=(t:number,v:number,d=0):P=>{
      const c=Math.cos(t*tau),q=Math.sign(c)*Math.abs(c)**.6
      const u=Math.sin(t*tau)
      const hw=.209+.023*Math.sin(Math.PI*v)-.043*v**4
      const height=bucket?h-base-.097:h-base-.213
      return [.34*s+q*hw,base+v*height,
        .126+.188*v+.073*Math.sign(u)*Math.abs(u)**.57-(bucket?.094:.058)*q**4-d]
    }
    // Woven inserts and piping. A single row of contrasting thread
    // continues behind each harness, with an extra repeat on the estate.
    trim.skin(16,8,back,(u,v)=>{
      if(u<.625||u>.875)return cloth
      if(u===.625||u===.875||v===.75||style==='estate'&&v===.5)return tint
      return bucket?0x393941:style==='estate'?0x6c5d4c:0x40444a
    })
    trim.skin(16,1,(u,v)=>v===0?back(u,1):[.34*s,back(u,1)[1]+.006,.277],graphite)
    if(bucket){
      for(const k of sides){
        trim.box([s*.34+.097*k,h-.201,.194],[.104,.047,.043],0x161a21)
        trim.box([s*.34+.097*k,h-.198,.169],[.093,.022,.009],0x0c1017)
      }
    }else{
      trim.pod([s*.335,.914,.914],[.146,.059,.067],graphite,.57,8)
    }
    for(const edge of [.559,.923]){
      trim.skin(1,5,(u,v)=>back(edge+.014*u,v,.006),tint)
    }
    if(bucket){
      for(const d of sides){
        const belt=(u:number,v:number):P=>[
          s*.34+d*(.048+.047*u+.027*v),base+v*(h-base)*.801,
          .041+.181*v-.015*u,
        ]
        trim.skin(1,3,belt,tint)
        trim.skin(1,1,(u,v)=>plus(belt(u,.916+.084*v),[0,0,-.002]),0xddd1ae)
      }
    }else{
      for(const d of sides)trim.rod([s*.34+d*.067,h-.226,.292],[s*.34+d*.067,h-.092,.334],.009,0x92979a,5)
    }
    const radius=bucket?.078:.083
    trim.pod([s*.34,h-.111,.331],[.143,radius,.077],cloth,.49,10)
    trim.box([s*.34,h-.101,.255],[.121,.016,.008],bucket?tint:graphite)
  }
}

// A single smoke-glass pass. Fade its transmission away before switching
// to the distant shell. Keep the reflected night sky at full strength.
export function smokedGlass() {
  const panes=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,color:0x15202d,
    metalness:.58,roughness:.13,transparent:true,opacity:1,depthWrite:true})
  panes.forceSinglePass=true
  panes.customProgramCacheKey=()=> 'Orca / smoke glass'
  panes.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float incidence = max(dot(normal, normalize(vViewPosition)), 0.);
      diffuseColor.a = mix(1., diffuseColor.a, smoothstep(.08,.74,incidence));
      outgoingLight /= max(diffuseColor.a, .48);
      #include <opaque_fragment>`)
  }
  return panes
}
