import { plateFit } from './plate-fit'
import { rolledTip } from './rolled-tip'
import { badge } from './insignia'
import { IBIS_BODY, IBIS_HEAD, IBIS_TAIL } from './ibis-spec'
import { louvreUV, ringV } from './ibis-finish'
import { reflector } from './lamp-glass'
import { coal, deck, face, finish, flank, intakeEdge, iron, seal, start } from './ibis-panels'
import { lerp, mid, plus, sides, step, tau } from './loft'
import type { P } from './loft'
import type { Parts } from './finishes'

function letters({metal}:Parts) {
  const glyphs=[
    [[2,0,2,5]],[[0,0,0,5,3.5,5,4,4,4,3,3,2.5,0,2.5],[3,2.5,4,2,4,.6,3.5,0,0,0]],
    [[2,0,2,5]],[[4,5,0,5,0,2.5,4,2.5,4,0,0,0]],
  ]
  for(let i=0;i<glyphs.length;i++){
    for(const run of glyphs[i]) {
      const p=(j:number)=>face(1,(i-1.5)*.068+(run[j]-2)*.0088,.679+run[j+1]*.009,.024)
      for(let j=0;j<run.length-2;j+=2)metal.rod(p(j),p(j+2),.0039,0xc8d1d4,6)
    }
  }
  const series=[
    [[0,0,0,5,2,2.5,4,5,4,0]],
    [[0,5,4,5,4,0,0,0],[0,2.5,4,2.5]],
    [[4,5,0,5,0,0,4,0,4,2.5,0,2.5]],
  ]
  for(let i=0;i<series.length;i++){
    for(const run of series[i]) {
      const p=(j:number)=>face(1,(i-1)*.034+(run[j]-2)*.0055,.627+run[j+1]*.0058,.024)
      for(let j=0;j<run.length-2;j+=2)metal.rod(p(j),p(j+2),.0029,0xe3a67a,5)
    }
  }
}

function tail({trim,tail,stop,black,metal}:Parts,s:number) {
  const x=.592,y=IBIS_TAIL.y
  const oval=(u:number,rx:number,ry:number,depth:number):P=>
    face(1,s*(x+rx*Math.cos(tau*u)),y+ry*Math.sin(tau*u),depth)
  trim.skin(42,3,(u,v)=>oval(u,.271-.011*v,.105-.01*v,.013+.014*v+.002*Math.sin(v*Math.PI)),
    (_,v)=>v<.34?0x18131c:v<.7?0x54303d:0x36101a)
  metal.skin(42,1,(u,v)=>oval(u,.265-.002*v,.099-.002*v,.024+.002*v),0x906d70)
  tail.skin(42,6,(u,v)=>oval(u,.261*v,.095*v,.027+.007*(1-v*v)),
    0xffffff,false,undefined,(u,v)=>[.5+.5*v*Math.cos(tau*u),ringV(.5+.5*v*Math.sin(tau*u))])
  // Independent brake inserts preserve the two distinct rings at cruising speed.
  trim.skin(32,2,(u,v)=>oval(u,.178-.012*v,.042-.009*v,.033+.004*v),
    (_,v)=>v===.5?0x922032:0x260913)
  stop.skin(32,3,(u,v)=>oval(u,.168*v,.034*v,.041-.004*v*v))
  for(const d of sides) {
    black.skin(9,1,(u,v)=>face(1,s*(x+.136*(2*u-1)),y+.013*d+.0024*v,.0412),0x520f19)
  }
  const marker=(u:number,v:number)=>flank(s,lerp(1.791+.089*v,finish+.012,u),.573+.219*v+.006*u,.007)
  trim.skin(7,5,marker,0x17141b)
  trim.skin(3,6,(u,v)=>{
    const p=face(1,s*.842,lerp(.571,.808,v),.012)
    return plus(mid(marker(1,v),p,u),[.005*s*Math.sin(u*Math.PI),0,.009*Math.sin(u*Math.PI)])
  },0x111319)
  // Return the outer ring around the rounded flank. Leave the narrow
  // ribs on top of the bowed acrylic so they catch passing lights.
  const lip=(u:number,v:number)=>marker(.088+.912*u,.313+.347*v)
  const lens=(u:number,v:number)=>plus(lip(u,v),[s*(.003+.005*(1-(2*v-1)**2)*(1-(2*u-1)**4)),0,0])
  tail.skin(8,4,lens,
    0xffffff,false,undefined,(u,v)=>[.397+.194*u,ringV(.067+.147*v)])
  for(const k of [0,1]){
    trim.skin(8,2,(u,v)=>mid(marker(.051+.949*u,.283+.407*k),lens(u,k),v),
      (_,v)=>v===.5?0x803347:0x3e1120)
    trim.skin(4,1,(u,v)=>mid(lip(k,u),lens(k,u),v),0x401824)
  }
  for(const k of [.342,.693]) {
    trim.skin(1,4,(u,v)=>plus(lens(k+.024*u,v),[.0017*s,0,0]),0x401824)
  }
}

function outlets({metal,ember,black}:Parts,s:number) {
  const out=IBIS_BODY.exhaust
  const form=(p:number,r:number,u:number):P=>[
    s*(out.x-.011*(1-p))+Math.cos(tau*u)*r,
    out.y+.011*(1-p)+Math.sin(tau*u)*r,
    lerp(1.902,out.z,p),
  ]
  metal.skin(30,2,(u,v)=>form(v,.081-.012*v,u),0x7d858d)
  metal.skin(30,5,(u,v)=>form(.686+.314*v,.074-.004*v,u),
    (_,v)=>[0x8c8073,0xab8a76,0x785c76,0x537795,0x88a8b9,0xc9d4d3][Math.round(v*5)])
  const length=out.z-1.902
  rolledTip(metal,30,(u,z,r)=>form(1+z/length,r,u),.07,.062)
  black.skin(30,1,(u,v)=>form(.595+(.405-.005/length)*v,.062,u),0x08090d)
  ember.skin(24,1,(u,v)=>form(.685,.062*v,u))
}

function diffuser(parts:Parts) {
  const {black,trim,paint}=parts
  black.skin(36,8,(u,v)=>{
    const x=lerp(-.606,.606,u),t=Math.abs(x)/.769
    const y=lerp(.108+.035*t,.254+.09*step(.39,.13,t),v)
    const p=face(1,x,Math.max(y,.208),.014)
    return [x,y,p[2]-.092*(1-step(.101,.221,y))**2]
  },0x171e26)
  for(const s of sides) {
    for(const x of [.286,.429,.566]) {
      const end=face(1,s*x,.232,.011)[2]
      const rib=(d:number):P[]=>[[s*x+d,.092,1.721],[s*x+d,.11,end-.048],
        [s*x+d,.206,end],[s*x+d,.23,1.759]]
      trim.section(rib(-.007),rib(.007),iron)
    }
    const spat=(u:number,v:number)=>flank(s,lerp(1.584,finish,u),
      .127+.045*u+.181*v,.03*(1-v**2)+.005*Math.sin(v*Math.PI))
    const turn=(u:number,v:number):P=>{
      const p=spat(1,v)
      const x=Math.abs(flank(s,finish,p[1])[0])
      const q=face(1,s*lerp(x,.604,u*u),p[1],.017*(1-v**2)*step(0,.5,u))
      return [q[0]+(p[0]-s*x)*(1-u)**2,q[1],q[2]]
    }
    paint.skin(12,6,spat,0xe9e9ec)
    paint.skin(12,6,turn,0xe9e9ec)
    trim.skin(12,1,(u,v)=>plus(spat(u,0),[.002*s,-.021*v,0]),iron)
    trim.skin(12,1,(u,v)=>plus(turn(u,0),[.002*s,-.021*v,.002]),iron)
    black.skin(1,6,(u,v)=>plus(spat(0,v),[-.21*u*s,0,.001]),coal)
    // Fold the stepped lip inward until it meets the wheelhouse and rear
    // floor. At axle height the rear camera sees beneath both corners.
    const returnAt=(t:number):P=>t<1?plus(spat(t,0),[.002*s,-.021,0]):plus(turn(t-1,0),[.002*s,-.021,.002])
    black.skin(24,1,(u,v)=>mid(returnAt(2*u),[s*.519,.116,lerp(1.59,1.925,u)],v),coal)
    black.skin(1,1,(u,v)=>plus(returnAt(2),[-.056*s*u,.088*v,-.073*u]),coal)
    const vent=(u:number,v:number,z:number)=>face(1,s*lerp(.317+.045*v,.769,u),.301+.093*v+.057*u,z)
    black.skin(9,3,(u,v)=>vent(u,v,.007),seal)
    for(const k of [.21,.51,.81]){
      trim.skin(8,1,(u,v)=>vent(.018+.964*u,k+.055*v,.011),0x49525b)
    }
    reflector(trim,(u,v,d)=>face(1,s*(.553+.218*u),.472+.034*v,.003+d))
    outlets(parts,s)
  }
}

function rear(parts:Parts) {
  const {black,trim,plate}=parts
  trim.skin(40,8,(u,v)=>{
    const q=2*u-1
    const y=lerp(.588-.017*step(.252,.396,Math.abs(q)),.796+.012*q*q,v)
    return face(1,q*.849,y,.012)
  },0x15151e)
  for(const k of [0,1]){
    black.rail(35,t=>face(1,(2*t-1)*.842,k?.797:.579,.014),.005,coal)
  }
  for(const s of sides){
    tail(parts,s)
    for(let i=0;i<4;i++){
      const y=.631+.039*i
      trim.skin(4,1,(u,v)=>face(1,s*(.148+.174*u),y+.009*v,.018),0x343843)
      if(i===1||i===2){
        const lens=(u:number,v:number,d:number)=>face(1,s*(.194+.11*u),y-.005+.021*v,d)
        trim.skin(6,4,(u,v)=>lens(1.09*u-.045,1.48*v-.24,.019+.002*Math.sin(Math.PI*v)),
          (_,v)=>v===0||v===1?0x11141b:0x79818c)
        parts.tail.skin(6,4,(u,v)=>lens(u,v,.022+.0035*(1-(2*v-1)**2)*(1-(2*u-1)**4)),
          0xffffff,false,undefined,louvreUV)
      }
    }
  }
  letters(parts)
  black.box([0,.433,2.121],[.394,.209,.021],coal)
  const tag=(u:number,v:number):P=>[(u-.5)*.338,.351+.169*v,2.136-.002*v]
  plate.skin(1,1,tag)
  plateFit(parts,1,tag)
  trim.box([0,.534,2.133],[.399,.016,.051],iron)
  diffuser(parts)
}

function popups({black,trim,paint,head,metal,glass}:Parts,s:number) {
  const hub=IBIS_HEAD
  // A fixed hinge, lid, returning side cheeks and a stepped optical cassette.
  // Each pod has a separate dipped projector and polished inner high beam.
  const edge=(u:number,v:number):P=>[
    s*(hub.x+(u-.5)*(.392-.036*v)),.512+.243*v,
    -1.895+.027*v+.017*(2*u-1)**2,
  ]
  const lid=(u:number,v:number):P=>{
    const p=edge(u,1)
    const hinge=deck(s*lerp(.459,.861,u),-1.508,.009)
    const crown=(1-(2*u-1)**4)*(1-v)
    return plus(mid(p,hinge,v),[0,.008*crown+.009*Math.sin(v*Math.PI),-.013*crown])
  }
  paint.skin(8,6,lid)
  trim.skin(8,4,edge,coal)
  // The top pressing curls over a dark return. Its leading edge catches
  // a travelling highlight independently of the chrome below it.
  const brow=(u:number,v:number)=>{
    const p=lid(u,0)
    if(v===1)return edge(u,.939)
    const [h,d]=[[0,0],[-.002,-.005],[-.007,-.007],[-.012,-.005]][Math.round(4*v)]
    return plus(p,[0,h,d])
  }
  paint.skin(8,3,(u,v)=>brow(u,v*.75),(_,v)=>v===1?0xb5b6ba:0xffffff)
  trim.skin(8,1,(u,v)=>brow(u,.75+.25*v),0x19242c)
  black.skin(10,2,(u,v)=>plus(edge(u,.271+.047*v),[0,0,v===.5?-.013:-.003]),
    (_,v)=>v===0?0x0e1419:0x283039)
  for(const side of [0,1]){
    const cheek=(u:number,v:number,d=0)=>{
      const p=lid(side,u)
      const q=mid(edge(side,0),lid(side,1),u)
      return plus(mid(q,p,v),[s*(2*side-1)*d,0,0])
    }
    // Shadowed bucket inside the folded cover, with its upper seal.
    black.skin(6,2,(u,v)=>cheek(u,v),0x22292e)
    paint.skin(6,2,(u,v)=>cheek(u,.918+.082*v,.003*Math.sin(v*Math.PI)),0xe1e3e6)
    trim.skin(6,1,(u,v)=>cheek(u,.892+.027*v,.0015),0x39434b)
    for(const t of [.109,.434]){
      const p=cheek(t,.742,.001)
      metal.rod(p,plus(p,[s*(2*side-1)*.0026,0,0]),.0056,0x777e86,6,.004)
    }
    black.rail(5,t=>edge(side,t),.004,seal)
  }
  black.rail(9,t=>lid(t,1),.005,seal)
  black.rail(9,t=>edge(t,.94),.005,0x101923)
  for(const h of sides) {
    const x=hub.x+.082*h
    const point=(dx:number,dy:number,d:number):P=>[s*(x+dx),hub.y+dy,-1.887-d]
    const form=(u:number,r:number,d:number)=>point(r*Math.cos(tau*u),r*Math.sin(tau*u),d)
    // Each cylindrical bucket reaches back to the angled wall of its pod.
    // Serrations in the rear reflector break up the workshop highlights.
    black.skin(24,2,(u,v)=>form(u,.075-.006*v,-.037+.041*v),0x0b1016)
    trim.skin(24,2,(u,v)=>form(u,.072-.009*v,.004+.012*v),0x20252d)
    metal.skin(26,3,(u,v)=>form(u,.065-.011*v,.015+.005*Math.sin(v*Math.PI)),
      (_,v)=>v===1?0x555d69:v<.3?0x8d979e:0xd5dae1)
    // Map a small grid to the circular cap. There is just one vertex at
    // the pole so the wet highlight crosses the centre without a seam.
    glass.pane(6,6,(u,v)=>{
      const a=2*u-1,b=2*v-1
      const dx=a*Math.sqrt(1-.5*b*b),dy=b*Math.sqrt(1-.5*a*a)
      return point(.055*dx,.055*dy,.031-.012*(dx*dx+dy*dy))
    },'lamp')
    if(h>0){
      head.skin(26,4,(u,v)=>form(u,.054*v,.027-.011*v*v),0xffffff,
        false,undefined,(u,v)=>[.5+.5*v*Math.cos(u*tau),.5+.5*v*Math.sin(u*tau)])
    }else{
      metal.skin(48,2,(u,v)=>{
        const rib=Math.round(u*48)%2
        return form(u,.054-.021*v,.016-.012*v-.002*Number(rib))
      },(u,v)=>v===1?0x3b4853:Math.round(u*48)%2?0x7a91aa:0xbbc9d8)
      trim.skin(24,1,(u,v)=>form(u,.036-.005*v,.009+.005*v),0x151f29)
      metal.skin(24,3,(u,v)=>form(u,.031*v,.022-.008*v*v),(_,v)=>v<.53?0x6990ae:0x344d61)
    }
  }
}

// The two outboard ducts taper sharply toward the brake lines. A separate
// central aperture exposes the radiator behind a pair of graphite blades.
function inlet({paint,black,trim,metal}:Parts,s:number,outer:boolean) {
  const edge=(u:number,v:number)=>intakeEdge(s,outer?2:0,u,v)
  const back=(u:number,v:number):P=>outer?
    [s*lerp(.543+.029*v,.676+.021*v,u),.197+.118*v,-1.998+.028*u]:
    [s*u*lerp(.388,.42,v),.176+.136*v,-2.007+.009*u]
  const at=(u:number,v:number,d:number)=>mid(edge(u,v),back(u,v),d)
  const n=outer?7:10
  for(const k of [0,1]){
    for(const j of [0,1]){
      if(!outer&&j===1&&k===0)continue
      const wall=(t:number,d:number)=>j?at(k,t,d):at(t,k,d)
      const steps=j?7:n
      paint.skin(steps,2,(u,v)=>wall(u,.348*v),(_,v)=>v===0?0xffffff:v===1?iron:0x9eabb4)
      trim.skin(steps,1,(u,v)=>wall(u,.348+.652*v),0x151d25)
    }
  }
  black.skin(3,2,back,0x090e13)
  if(outer){
    for(const u of [.216,.504,.792]){
      // A bright edge on each guide vane catches glancing light.
      const vane=(x:number,v:number)=>at(u+.069*(v-.5)+.036*x,v,.224+.349*x)
      trim.skin(1,4,vane,0x222d39)
      trim.skin(1,4,(x,v)=>plus(vane(0,v),[s*.007*x,0,-.001*x]),0x6c7884)
    }
  }else{
    for(let i=0;i<11;i++){
      metal.skin(4,1,(u,v)=>at(u,.037+.091*i+.029*v,.899),0x74808a)
    }
    for(const k of [.43,.715]){
      trim.skin(1,2,(u,v)=>at(k+.021*u,v,.725),0x333e46)
    }
    for(const y of [.337,.697]){
      trim.skin(n,2,(u,v)=>at(u,y+.065*v,.153+.041*(2*v-1)**2),
        (_,v)=>v===0?0x161f28:v===1?0x54606b:0x252f38)
      trim.skin(n,1,(u,v)=>at(u,y+.065+.047*v,.194+.238*v),0x27333d)
    }
  }
}

function nose(parts:Parts,s:number) {
  const {paint,amber,trim}=parts
  inlet(parts,s,false)
  inlet(parts,s,true)
  const marker=(u:number,v:number,d:number):P=>{
    const y=.391+.061*v+.009*u
    const edge=Math.abs(flank(s,start,y)[0])
    const q=1-(1-u)**1.72
    const p=face(-1,s*lerp(.435,edge,q),y,d*(1-q**7))
    return [p[0]+s*d*q**8,p[1],p[2]]
  }
  trim.skin(12,3,(u,v)=>marker(u,v,.008),iron)
  amber.skin(12,3,(u,v)=>marker(.023+.977*u,.06+.87*v,.013))
  const wing=(u:number,v:number,d:number)=>flank(s,lerp(start,-1.776-.039*v,u),.4+.061*v+.012*u,d)
  trim.skin(7,3,(u,v)=>wing(u,v,.008),iron)
  amber.skin(7,3,(u,v)=>wing(.93*u,.06+.87*v,.013))

  const lip=(u:number,y:number,h:number):P=>{
    const edge=Math.abs(flank(s,start,y)[0])
    const q=Math.sin(u*Math.PI/2)
    const p=face(-1,s*edge*q,y,.011*h*(1-q**8))
    return [p[0]+s*.024*h*q**5,y,p[2]]
  }
  trim.skin(24,1,(u,v)=>lip(u,.083+.028*v,1),iron)
  paint.skin(24,3,(u,v)=>lip(u,.111+.068*v,1-v))
  trim.skin(9,1,(u,v)=>flank(s,lerp(start,-1.645,u),.083+.028*v,.024),iron)
  paint.skin(9,3,(u,v)=>flank(s,lerp(start,-1.645,u),.111+.068*v,.024*(1-v)),0xe1e4ea)
  popups(parts,s)
}

export function ibisOptics(parts:Parts){
  rear(parts)
  for(const s of sides)nose(parts,s)
  badge(parts,-1,.427,face,.677)
  // Rubber-isolated supports tie the plate carrier to the grille blades.
  for(const s of sides)parts.trim.box([s*.128,.25,-2.106],[.019,.146,.052],iron)
  parts.black.box([0,.251,-2.132],[.356,.185,.021],seal)
  const tag=(u:number,v:number):P=>[(.5-u)*.332,.168+.165*v,-2.145]
  parts.plate.skin(1,1,tag)
  plateFit(parts,-1,tag)
}
