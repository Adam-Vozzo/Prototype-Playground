import { lerp, mid, plus, sides, spline } from './loft'
import type { P, XY } from './loft'
import { axle, arch, bonnet, hubY, shadow, shoulder, side, smoke } from './rival-form'
import type { RivalBody } from './rival-form'
import type { RivalParts } from './rival'

// Windshield heel, roof start and end, hatch heel, roof datum, quarter glass
// end. The three-door estate carries its rear glass nearly to the tail panel.
export const stations:Record<RivalBody,[number,number,number,number,number,number]>={
  notch:[-.88,-.178,.807,1.461,1.275,1.206],
  hatch:[-1.025,-.107,.572,1.899,1.229,1.494],
  estate:[-.893,-.212,1.711,2.158,1.338,1.865],
  targa:[-.962,-.266,.667,1.532,1.196,1.102],
  gt:[-1.049,-.216,.605,1.706,1.178,1.026],
}

const sill=(z:number)=>shoulder(z)+.006
export function greenhouse(parts:RivalParts,style:RivalBody,close=false) {
  const {main,flash,trim,glass,marks}=parts
  const [foot,a,b,heel,h,quarter]=stations[style]
  const raked=style==='hatch'||style==='gt'
  const rail=style==='estate'
  const dark=style==='targa'
  const line=spline([[foot,sill(foot)],[a-.053,h-.061],[a+.087,h-.014],[(a+b)*.5,h],
    [b-.118,h-.009],[b+.03,h-.046],[heel,sill(heel)]])
  const top=(q:number,z:number):P=>{
    const y=line(z)
    return [q*(.777-(y-sill(z))*.336),y+.048*(1-.59*q*q-.41*q**8),z]
  }
  for(const s of sides) {
    const pane=(z:number,t:number,lift=0):P=>{
      const height=line(z)-sill(z)
      return [s*(.777+lift-height*.336*t+.012*Math.sin(Math.PI*t)),sill(z)+height*t,z]
    }
    const glassA=foot+.138
    for(const [left,right] of [[foot,glassA],[.491,.609],[quarter,heel]]) {
      main.skin(5,4,(u,v)=>pane(lerp(left,right,u),v))
    }
    for(const [left,right] of [[glassA,.491],[.609,quarter]]) {
      glass.skin(10,4,(u,v)=>pane(lerp(left,right,u),v))
      for(const d of [0,1])trim.rail(10,t=>pane(lerp(left,right,t),d),.013,shadow,4)
      for(const z of [left,right])trim.rail(3,t=>pane(z,t),.011,shadow,4)
    }
    if(rail) {
      trim.skin(1,4,(u,v)=>pane(1.226+.048*u+.112*(1-v),v,.013),shadow)
      trim.rail(6,t=>pane(lerp(1.22,quarter,t),.036,.009),.008,smoke)
    }
    if(close){
      // The decal is only on the quarter pane. Its two-digit number
      // matches both the door graphic and the tape in the backlight.
      const label=(u:number,v:number)=>{
        const z=.658+.153*u-.004*v
        const h=Math.max(.1,line(z)-sill(z))
        return pane(z,(.038+.093*v+.005*u)/h,.006)
      }
      marks.skin(3,2,label,0xffffff,false,undefined,(u,v)=>[s<0?u:1-u,4+v])
    }
    trim.rod(pane(-.599,.18),[s*.938,.901,-.505],.03,smoke,6)
    main.pod([s*.945,.91,-.523],[.095,.052,.063],0xfafafa,.47,8)
    trim.box([s*.945,.91,-.479],[.161,.077,.037],smoke)
    flash.box([s*.946,.91,-.457],[.143,.059,.01],0xc5cbd3)
  }
  const colour=dark?0x111823:0xffffff
  const skin=dark?glass:main
  skin.skin(14,10,(u,v)=>top(2*u-1,lerp(a,b,v)),colour)
  for(const [start,end] of [[foot,a],[b,heel]]) {
    glass.skin(14,7,(u,v)=>top(1.82*(u-.5),lerp(start,end,v)))
    for(const s of sides) {
      main.skin(2,8,(u,v)=>top(s*(.91+u*.09),lerp(start,end,v)))
      trim.rail(7,t=>top(s*.91,lerp(start,end,t)),.011,shadow,4)
    }
    for(const z of [start,end]) trim.rail(14,t=>top((2*t-1)*.91,z),.01,shadow,4)
  }

  // A fastback has a long shallow screen. Give the header a little
  // extra depth there to match the apparent height of the upright tapes.
  const header=style==='estate'?.228:dark?.263:raked?.265:.249
  const span=style==='estate'?.612:dark?.771:.898
  marks.skin(14,2,(u,v)=>{
    const q=span*(1-2*u)+(rail?-.244:dark?.082:0)
    const z=lerp(foot,a,.992-header*(1-v))
    return plus(top(q,z),[0,.012,-.01])
  },0xffffff,false,undefined,(u,v)=>[(516+500*u)/1024,1-(431+78*(1-v))/512])

  {
    // Two different-length blades tuck into the scuttle. Strips of
    // spring steel sit off the glass on curved rubber shoes.
    const screen=(q:number,t:number,d:number)=>plus(top(q,lerp(foot,a,t)),[0,d,-d*.7])
    for(const s of sides){
      const footQ=.4*s+.303,d=.012
      const pivot=screen(footQ,.025,d)
      const blade=(t:number,u:number,depth:number)=>screen(.408*s-.371+.758*t,.107+.042*t+.023*u,d+depth)
      trim.skin(close?7:4,1,(u,v)=>blade(u,v,0),0x161c23)
      trim.rod(pivot,blade(.465,.21,.016),.009,shadow,close?5:3)
      if(!close)continue
      trim.rod(plus(pivot,[0,-.027,.014]),pivot,.018,smoke,6)
      trim.skin(7,1,(u,v)=>blade(u,.39+.39*v,.005),0x545459)
      trim.rod(blade(.36,.2,.011),blade(.593,.2,.011),.009,smoke,4)
    }
  }

  // Fit the rear-window number to each screen's rake. Keep a clear strip at
  // the top of the louvres so Yuri's script is still visible when overtaken.
  const rear=(q:number,t:number,d:number)=>plus(top(q,lerp(b,heel,t)),[0,d*(rail?.47:1),d*(rail?1:.65)])
  const upper=rail?.17:.082
  marks.skin(14,3,(u,v)=>rear(1.35*(u-.5),upper+(1-v)*(rail?.421:raked?.178:.277),.009),
    0xffffff,false,undefined,(u,v)=>[u,1-lerp(426,265,v)/512])
  if(dark) {
    for(let j=0;j<5;j++){
      const z=.37+.126*j
      trim.skin(10,2,(u,v)=>rear(1.792*(u-.5),z+.107*v,.013+.048*v),(_,v)=>v===1?0x455261:0x171b21)
    }
    for(const s of sides)trim.rail(6,t=>rear(s*.765,.36+.623*t,.035),.011,0x131b25)
    // The rear hoop and short flexible aerial frame the black roof panel.
    main.skin(11,1,(u,v)=>plus(top(2*u-1,b-.137+.127*v),[0,.009,0]))
    trim.rod(bonnet(-.686,1.77),[-.641,1.398,1.922],.008,shadow,5,.004)
  }else{
    for(let i=0;i<4;i++) {
      trim.skin(11,1,(u,v)=>rear(1.8*(u-.5),.269+.189*i+.005*v,.002),0x252d38)
    }
  }
  if(rail) {
    // A low roof rack and the high hinge of the tailgate give the wagon a
    // different outline even before the vertical stop lamps come into view.
    for(const z of [.434,1.454]){
      const p=top(.79,z)
      trim.box([0,p[1]+.052,z],[1.334,.028,.065],shadow)
      for(const s of sides)trim.box([s*p[0],p[1]+.018,z],[.085,.071,.079],smoke)
    }
    trim.rod(rear(-.45,.84,.021),rear(.485,.82,.021),.013,shadow,5)
    trim.rod(rear(-.183,.974,.016),rear(.311,.83,.031),.016,shadow,5)
    main.skin(14,3,(u,v)=>{
      const p=top(2*u-1,b-.127)
      return [p[0]*(1+.052*v),p[1]+.034*v,p[2]+.311*v]
    })
    trim.skin(14,2,(u,v)=>rear(1.714*(u-.5),.035+.082*v,.018),shadow)
    for(const s of sides) {
      const bar=(u:number,v:number,d:number)=>rear(s*(.811+.11*u),.353+.613*v,d)
      trim.skin(3,5,(u,v)=>bar(u,v,.017),0x300e19)
      parts.tails.skin(3,5,(u,v)=>bar(.099+.78*u,.029+.971*v,.022),
        (u,v)=>u===0||u===1||v===0?0x981021:0xff3c21)
    }
  }
}

function spoiler(parts:RivalParts,style:RivalBody) {
  if(style==='estate')return
  const gt=style==='gt'
  const dark=style==='targa'||gt
  const hatch=style==='hatch'
  const height=gt?1.223:dark?1.117:hatch?1.046:.924
  const span=gt?.985:dark?.887:hatch?.832:.786
  const foil=dark?parts.trim:parts.main
  const section:XY[]=[[-.006,1.981],[.017,2.069],[.067,2.25],[.034,2.269],[-.011,2.06],[-.006,1.981]]
  const blade=(u:number,v:number):P=>{
    const [y,z]=section[Math.round(v*5)],t=2*u-1
    return [t*span,height+y+(dark?.024:.032)*t**4,z-.038*t*t+(hatch?.022:0)]
  }
  foil.skin(16,5,blade,dark?0x161c25:0xffffff)
  for(const s of sides) {
    if(style==='notch'){
      parts.main.skin(7,1,(u,v)=>mid(bonnet(.953*s*u,2.14),blade(.5+.5*s*u,.6),v))
      continue
    }
    const support=(d:number):P[]=>[
      [s*.491+d,.89,1.927],[s*.491+d,.89,2.049],
      [s*.57+d,height+.013,2.195],[s*.57+d,height+.004,2.08],
    ]
    const material=hatch?parts.main:parts.trim
    material.section(support(-.021),support(.021),hatch?0xf9fafd:smoke)
    const end=(d:number):P[]=>[
      [s*(span+d),height-.039,1.956],[s*(span+d),height+.084,1.944],
      [s*(span+d),height+(gt?.173:.107),2.237],[s*(span+d),height-.031,2.251],
    ]
    parts.trim.section(end(-.009),end(.009),smoke)
    parts.flash.skin(1,1,(u,v)=>[s*(span+.011),height+.012+.062*u+.015*v,1.989+.218*u])
  }
  if(gt){
    parts.trim.skin(13,3,(u,v)=>[(2*u-1)*span,height+.089+.05*v,2.084+.148*v],0x171a23)
    parts.flash.skin(13,1,(u,v)=>[(2*u-1)*span,height+.13+.011*v,2.234])
  }
}

export function aerokit(parts:RivalParts,style:RivalBody) {
  spoiler(parts,style)
  if(style==='notch'||style==='estate')return
  for(const s of sides){
    if(style==='gt'){
      for(const z of axle){
        const edge=(t:number,k:number)=>{
          const a=(t-.5)*Math.PI,r=arch+.069*k
          return side(s,z+r*Math.sin(a),hubY+r*Math.cos(a),.067*(1-k)+.011)
        }
        parts.main.skin(13,3,edge)
        parts.trim.skin(13,1,(u,v)=>plus(edge(u,0),[-s*.089*v,0,0]),smoke)
        for(const d of sides)parts.main.skin(3,1,(u,v)=>plus(edge((d+1)/2,u),[0,-.192*v,0]))
      }
      for(const d of [.282,.41,.544]){
        parts.trim.box([s*d,.124,2.121],[.014,.115,.388],shadow,.12)
      }
    }
    const gap=style==='gt'?.066:style==='targa'?.037:.021
    parts.trim.skin(8,1,(u,v)=>side(s,lerp(-.973,.939,u),.093+.037*v,.046+gap),0x1a2028)
    parts.flash.skin(7,1,(u,v)=>side(s,lerp(-.918,.833,u),.115+.009*v,.048+gap))
  }
}
