import { plateFit } from './plate-fit'
import { rolledTip } from './rolled-tip'
import { face, rubber, abs, iron, red } from './tobi-panels'
import { stamp } from './tobi-finish'
import { badge } from './insignia'
import { reflector } from './lamp-glass'
import { lerp, mid, sides, step, tau } from './loft'
import { TOBI_BODY } from './tobi-spec'
import type { P } from './loft'
import type { Parts } from './finishes'

function registration(parts:Parts,s:number) {
  const {black,metal,plate}=parts
  const x=s>0?0:-.255,y=s>0?.483:.384,z=s>0?1.837:-1.858
  black.pod([x,y,z-s*.021],[.181,.097,.021],rubber,.223,12)
  metal.box([x,y,z],[.346,.177,.008],0xb9b8b1)
  const tag=(u:number,v:number):P=>[x+s*.339*(u-.5),y+.17*(v-.5),z+s*.005]
  stamp(plate,'plate',tag)
  plateFit(parts,s,tag)
  for(const k of sides) {
    black.box([x+.142*k,y,z-s*.057],[.019,.078,.088],abs)
  }
  if(s>0){
    black.box([0,y+.105,z-.023],[.288,.017,.072],abs)
    for(const k of sides)metal.box([k*.086,y+.096,z],[.075,.007,.018],0xffffd4)
  }
}

function lampStack(parts:Parts,s:number) {
  const {black,trim,tail}=parts
  const lens=(u:number,v:number,d:number):P=>{
    const y=lerp(.501,.992,v),bend=step(.81,1,y)
    const x=lerp(.562,.739,u)-(.02+.021*u)*bend
    const z=1.738-.038*u*u-.006*(1-v)**3-.564*Math.max(0,y-.782)-.632*Math.max(0,y-.836)
    return [s*(x+d*.46),y,z+d]
  }
  black.skin(10,16,(u,v)=>lens(u,v,0),rubber)
  for(const k of [0,1]){
    black.skin(2,15,(u,v)=>lens(k,v,-u*.086),abs)
    black.skin(8,1,(u,v)=>lens(u,k,-v*.078),abs)
    trim.rail(14,t=>lens(.037+.93*k,t,.002),.003,iron)
  }
  const face=(u:number,v:number):P=>lens(.044+.915*u,.019+.959*v,.008+.006*Math.sin(Math.PI*u))
  tail.skin(10,16,face)
  for(const k of [0,1]){
    trim.skin(14,2,(u,v)=>mid(lens(k,u,0),face(k,u),v),(_,v)=>v===.5?0x63363a:0x20121a)
    trim.skin(9,1,(u,v)=>mid(lens(u,k,0),face(u,k),v),0x31111a)
  }
  const corner=(u:number,v:number,d:number):P=>{
    const p=lens(1,v,d)
    return [p[0]+s*(.037*u-.017*u**3),p[1],p[2]-.109*u]
  }
  black.skin(5,12,(u,v)=>corner(u,v,0),rubber)
  const marker=(u:number,v:number):P=>corner(.069+.871*u,.019+.959*v,.009+.006*Math.sin(Math.PI*u))
  tail.skin(5,16,marker,0xc29a8c,false,undefined,(u,v)=>[.92-.263*u,v])
  trim.skin(16,2,(u,v)=>mid(face(1,u),marker(0,u),v),(_,v)=>v===.5?0x813534:0x27131c)
  for(const k of [0,1]) black.skin(5,1,(u,v)=>corner(u,k,-v*.034),abs)
  // Dividers follow each baffle in the lens texture all the way round the
  // corner, including the clear chamber below the two red reflectors.
  for(const t of [.186,.489,.796]){
    black.rail(10,u=>face(u,t),.0046,rubber)
    trim.skin(10,1,(u,v)=>{
      const p=face(u,t+.008+.005*v)
      p[2]+=.002
      return p
    },0x764548)
    black.rail(5,u=>marker(u,t),.0046,rubber)
  }
}

function tailgate(parts:Parts) {
  const {black,trim,plate,metal}=parts
  const panel=(u:number,v:number,d=0)=>face(1,1.15*(u-.5),lerp(.502,.818,v),d)
  black.skin(28,8,(u,v)=>panel(u,v,.016),0x222a33)
  for(const k of [0,1]) {
    trim.skin(26,1,(u,v)=>panel(u,k,.022*v),iron)
    black.rail(26,t=>panel(t,k,.022),.004,rubber)
  }
  const strip=(u:number,v:number)=>panel(u,.304+.019*v,.019)
  trim.skin(24,1,strip,iron)
  for(let i=0;i<3;i++)trim.skin(25,1,(u,v)=>panel(u,.068+i*.061+.018*v,.0195),0x11151c)
  stamp(plate,'name',(u,v)=>face(1,lerp(-.517,-.212,u),lerp(.657,.749,v),.018),10,3)
  stamp(plate,'rating',(u,v)=>face(1,lerp(.314,.511,u),lerp(.656,.747,v),.021),8,3)
  badge(parts,1,.734,(s,x,y,d)=>face(s,x,y,.021+d),.9)
  black.pod([0,.65,1.753],[.086,.022,.025],0x121721,.35,10)
  trim.box([0,.658,1.777],[.134,.009,.017],iron)
  metal.rod([.163,.647,1.732],[.163,.647,1.751],.016,0x7c8790,10)
  black.box([.163,.647,1.751],[.018,.005,.005],rubber)
  for(const s of sides) {
    lampStack(parts,s)
    reflector(trim,(u,v,d)=>face(1,s*(.464+.187*u),.269+.033*v,d))
    for(const y of [.529,.794]){
      const rivet=face(1,.538*s,y,.022)
      metal.pod(rivet,[.0045,.0045,.0035],0x7b818b,.7,6)
    }
  }
  registration(parts,1)
  stamp(plate,'port',(u,v)=>face(1,.188+u*.168,.197+v*.057,.004),6,2)
}

function nose(parts:Parts,s:number) {
  const {trim,black,head,metal,amber,glass}=parts
  const p=(x:number,y:number,d:number):P=>{
    const edge=step(.583,.75,x)
    return [s*x,y,-1.747+.052*edge+.008*Math.abs((y-.57)/.095)-d]
  }
  black.skin(14,4,(u,v)=>p(lerp(.307,.747,u),lerp(.473,.644,v),.003),rubber)
  for(const v of [0,1])black.skin(13,1,(u,k)=>p(lerp(.31,.748,u),v?.644:.473,.005-.062*k),abs)
  black.skin(2,6,(u,v)=>p(.745,lerp(.473,.644,v),-.071*u),abs)
  // The main beam and indicator sit behind the folded steel surround.
  const lamp=(u:number,v:number,d:number)=>p(lerp(.353,.644,u),lerp(.503,.624,v),d)
  metal.skin(12,4,(u,v)=>p(lerp(.342,.652,u),lerp(.494,.63,v),.009),0x9a9da5)
  head.skin(16,5,(u,v)=>lamp(u,v,.012+.004*Math.sin(Math.PI*v)),
    0xffffff,false,undefined,(u,v)=>[u,.251+.746*v])
  for(const i of [0,1]){
    trim.rail(12,t=>lamp(t,i,.017),.0042,iron)
    trim.rail(4,t=>lamp(i,t,.019),.0042,rubber)
  }
  trim.rail(5,t=>lamp(.57,t,.018),.0035,iron)
  glass.pane(12,4,(u,v)=>lamp(u,v,.018+.008*(1-(2*u-1)**4)*(1-(2*v-1)**2)),'lamp')
  amber.skin(6,4,(u,v)=>p(.661+.073*u,.494+.135*v,.011),0xffffff)
  const corner=(u:number,v:number,d:number):P=>[s*(.735+.032*Math.sin(u*1.86)+d),.484+.153*v,-1.693+.155*u]
  black.skin(7,3,(u,v)=>corner(u,v,0),rubber)
  amber.skin(7,3,(u,v)=>corner(.063+.911*u,.067+.854*v,.003),0xffbd80)
  trim.rail(6,t=>corner(t,.078,.005),.004,abs)
  const fog=(u:number,v:number,d:number)=>face(-1,s*lerp(.478,.671,u),lerp(.177,.293,v),d)
  black.skin(12,3,(u,v)=>fog(u,v,.014),abs)
  metal.skin(9,3,(u,v)=>fog(.055+.89*u,.086+.836*v,.017),0xb7aa94)
  head.skin(9,3,(u,v)=>fog(.097+.806*u,.179+.644*v,.02),0xffffcc,false,undefined,
    (u,v)=>[u,v*.226+.008])
  for(const i of [0,1]) {
    black.rail(7,t=>fog(t,i,.021),.007,rubber)
    trim.skin(5,1,(u,v)=>face(-1,s*lerp(.355,.454,u),.202+.045*i+.023*v,.005),rubber)
  }
}

function inlet(parts:Parts) {
  const {black,trim,metal,plate}=parts
  for(const [w,lo,hi,depth] of [[.323,.481,.633,-1.637],[.352,.157,.314,-1.66]]) {
    for(const s of sides) {
      const edge=(x:number,y:number,v:number)=>mid(face(-1,x,y,.003),[.967*x,y,depth],v)
      black.skin(12,3,(u,v)=>edge(w*(2*u-1),s>0?hi:lo,v),abs)
      black.skin(4,2,(u,v)=>edge(s*w,lerp(lo,hi,u),v),abs)
    }
    black.box([0,(lo+hi)/2,depth],[2*w,hi-lo,.013],0x070a12)
    for(let i=-14;i<=14;i++)
      trim.box([w*.067*i,(lo+hi)/2,depth-.013],[.0055,hi-lo,.009],iron)
  }
  for(let i=0;i<3;i++) {
    const y=.513+.041*i
    trim.skin(14,2,(u,v)=>face(-1,lerp(-.323,.323,u),y+.012*v,-.006-.013*v),vivid(i))
    black.skin(14,1,(u,v)=>face(-1,lerp(-.323,.323,u),y,-.006-.027*v),rubber)
  }
  function vivid(i:number){return i===1?0x606369:0x454b54}
  for(let j=0;j<5;j++)metal.box([0,.176+j*.029,-1.698],[.637,.009,.013],0x485058)
  badge(parts,-1,.563,face,1.09)
  stamp(plate,'boost',(u,v)=>[-.156-.119*u,.533+.054*v,-1.756],3)
  registration(parts,-1)
}

function exhaust(parts:Parts) {
  const {black,trim,metal,ember}=parts
  const tip=TOBI_BODY.exhaust
  const point=(u:number,z:number,r:number):P=>[
    tip.x+r*Math.sin(tau*u),tip.y+r*Math.cos(tau*u),tip.z+z,
  ]
  // A small pressed recess in the valance meets a rolled, double-wall
  // exhaust. The bore stays dark right up to the pipe's inner seam.
  const recess=(u:number,r:number,d:number)=>face(1,tip.x+r*Math.sin(tau*u),tip.y+r*Math.cos(tau*u),d)
  black.skin(24,1,(u,v)=>recess(u,.073*v,.004),0x0b0e11)
  trim.skin(24,3,(u,v)=>recess(u,.069+.013*v,.004+.003*Math.sin(Math.PI*v)),
    (_,v)=>v===0?rubber:0x414246)
  metal.skin(24,5,(u,v)=>point(u,-.14+.14*v,.054+.005*v**4),
    (_,v)=>[0x3a3736,0x626366,0x787673,0x878986,0x9a9490,0xd4d5ca][Math.round(v*5)])
  metal.skin(24,2,(u,v)=>point(u,-.057+.009*v,.056+.0019*Math.sin(v*Math.PI)),0x918479)
  rolledTip(metal,24,(u,z,r)=>point(.25-u,z,r),.059,.053)
  trim.skin(24,1,(u,v)=>point(u,-.005-.074*v,.053-.004*v),0x171316)
  ember.skin(24,1,(u,v)=>point(u,-.046,.052*v))
  black.skin(8,3,(u,v)=>face(1,.373+.092*u,.128+.061*v,.006),rubber)
  metal.rod([.419,.157,1.736],[.419,.157,1.774],.022,iron,8)
  trim.rod([.419,.157,1.766],[.419,.158,1.816],.011,red,7)
  trim.rail(14,t=>[.419+.032*Math.cos(t*tau),.136+.028*Math.sin(t*tau),1.81],.0065,red,6)
  for(const s of sides) {
    black.skin(4,2,(u,v)=>face(1,s*(.572+.122*u),.142+.031*v,.0045),rubber)
    for(let i=0;i<4;i++){
      const t=TOBI_BODY.exhaust
      const h=s<0?t.y-.004:.163
      trim.skin(1,1,(u,v)=>face(1,s*(.589+.022*i+.007*u),h+.01*v,.006),iron)
    }
    for(const x of [.128,.276]){
      const rib=(offset:number):P[]=>[
        [s*x+offset,.125,1.48],[s*x+offset,.147,1.758],
        [s*x+offset,.078,1.751],[s*x+offset,.092,1.534],
      ]
      black.section(rib(-.006),rib(.006),abs)
    }
  }
}

export function tobiOptics(parts:Parts) {
  for(const s of sides)nose(parts,s)
  inlet(parts)
  tailgate(parts)
  exhaust(parts)
}
