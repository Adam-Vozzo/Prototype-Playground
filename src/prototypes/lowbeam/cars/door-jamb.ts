import { lerp, mid, plus, sides, tau } from './loft'
import type { P, Surface } from './loft'
import type { Parts } from './finishes'

const rubber=0x121521,black=0x0a0c11,carbon=0x252b32,alloy=0x999c9e
export type Jamb={
  skin:Surface
  lining:Surface
  frame:Surface
  hinge:{x:number,z:number}
}

// Cross sections from the visible shut line to the two gaskets. The peaks
// are separated in depth so the door wraps over the sill as it closes.
export function doorJamb(frame:Parts,leaf:Parts,j:Jamb) {
  function sidesOfGate(door:boolean) {
    const {paint,black,trim}=door?leaf:frame
    const finish=door?j.lining:j.frame
    for(const side of [-1,0,1,2]){
      if(!door&&side===2)continue
      const depth=(t:number,b:number,offset=0):P=>{
        const u=side===-1?0:side===1?1:t
        const v=side===0?0:side===2?1:t
        const a=j.skin(u,v),p=mid(a,finish(u,v),b)
        p[2]-=side!==2?offset*side:0
        if(side===0)p[1]+=offset
        return p
      }
      const n=side===0||side===2?9:11
      const fold=door?[[0,0],[.043,.005],[.59,.011],[.666,.017],[.82,.018],[1,0]]:
        [[-.016,-.003],[.03,-.008],[.32,-.011],[.537,-.026],[.648,-.024],[.799,-.003],[1,0]]
      const N=fold.length-1
      paint.skin(n,N,(u,v)=>{
        const [b,h]=fold[Math.round(v*N)]
        return depth(u,b,h)
      },(_,v)=>v<.2?0xe3e4e6:v<.69?0xc8c8cb:0x878990)
      black.rail(n,t=>depth(t,door?.768:.738,door?.011:.001),door?.006:.011,rubber,4)
      if(!door) {
        black.rail(n,t=>depth(t,.879,.003),.013,carbon,5)
        trim.rail(n,t=>depth(t,.621,-.014),.0033,0x33363a)
      }
    }
  }
  sidesOfGate(false);sidesOfGate(true)

  // Matching three- and two-leaf knuckles, a check strap and a rubber
  // bellows at the base of the upper hinge.
  const pivot=(v:number):P=>[j.hinge.x,j.skin(0,v)[1],j.hinge.z]
  for(const v of [.358,.76]){
    const p=pivot(v),q=mid(j.skin(0,v),j.lining(0,v),.498)
    const a=mid(j.skin(0,v),j.frame(0,v),.476)
    frame.paint.box(plus(a,[0,0,-.012]),[.039,.082,.03],0xbec1c4)
    leaf.paint.rod(p,plus(q,[0,0,.046]),.014,0xb0b3bd,6,.019)
    leaf.paint.box(plus(q,[0,0,.032]),[.048,.069,.059],0xc8c9c9)
    for(const k of sides){
      frame.metal.rod(plus(p,[0,.018*k,0]),plus(p,[0,.044*k,0]),.014,alloy,8)
      frame.paint.rod(plus(a,[0,.028*k,-.009]),plus(p,[0,.028*k,0]),.012,0xbac0ca,6)
      const bolt=plus(a,[-.016,.026*k,-.01])
      frame.metal.rod(bolt,plus(bolt,[-.023,0,0]),.008,alloy,6)
      const foot=plus(q,[-.023,.021*k,.036])
      leaf.metal.rod(foot,plus(foot,[-.007,0,0]),.007,alloy,6)
    }
    leaf.metal.rod(plus(p,[0,-.016,0]),plus(p,[0,.016,0]),.013,alloy,8)
    frame.black.rod(plus(p,[0,-.047,0]),plus(p,[0,.047,0]),.007,carbon,7)
  }
  const wire=mid(j.skin(0,.55),j.frame(0,.55),.397)
  frame.black.rod(wire,pivot(.55),.013,rubber,7)
  leaf.black.rod(pivot(.55),j.lining(0,.524),.012,rubber,7)
  frame.black.rod(plus(wire,[0,0,-.02]),plus(wire,[0,0,.028]),.016,rubber,8)
  for(let i=0;i<6;i++){
    const a=plus(wire,[0,0,-.007+.006*i])
    frame.black.rod(a,plus(a,[0,0,.003]),.019,carbon,7)
  }
  leaf.black.box(plus(j.lining(0,.52),[.012,0,.016]),[.052,.044,.048],rubber)
  leaf.metal.rod(plus(j.lining(0,.52),[.012,0,0]),plus(j.skin(0,.52),[-.013,0,-.016]),.009,0x75787b,6)

  const post=mid(j.skin(1,.7),j.frame(1,.7),.59)
  frame.black.box(plus(post,[0,0,.009]),[.044,.075,.014],black)
  const end=plus(post,[0,0,-.023])
  for(const k of sides){
    const d:P=[0,.017*k,0]
    frame.metal.rod(plus(post,d),plus(end,d),.0049,alloy,8)
    const head=plus(post,[0,.028*k,-.001])
    frame.metal.rod(head,plus(head,[0,0,-.004]),.005,alloy,6)
  }
  frame.metal.rod(plus(end,[0,-.017,0]),plus(end,[0,.017,0]),.005,alloy,8)
  const latch=mid(j.skin(1,.695),j.lining(1,.695),.552)
  leaf.black.box(latch,[.055,.066,.015],rubber)
  leaf.trim.box(plus(latch,[0,0,.008]),[.038,.017,.007],black)
  for(const k of sides) {
    const p=plus(latch,[.008*k,.02*k,.008])
    leaf.metal.rod(p,plus(p,[0,0,.003]),.005,alloy,6)
  }
}

export type DoorCard={
  // Right-hand card, increasing towards the back of the door.
  x:number
  y:number
  front:number
  rear:number
  accent:number
  pad:number
}

// A narrow switch gate, deep pull, thumb tab and lower map bin. The round
// bass grille is a separate recessed disc with parallel moulded vanes.
export function doorCard(parts:Parts,s:number,profile:DoorCard) {
  const {black:matte,trim,metal}=parts
  const {x,y,front,rear,accent,pad}=profile
  const length=rear-front
  const at=(u:number,h:number,d:number):P=>[s*(x-d),y+h,lerp(front,rear,u)]
  const gripLength=length*.191
  matte.pod(at(.532,-.183,.031),[.049,.04,gripLength],pad,.4,12)
  matte.pod(at(.532,-.158,.033),[.043,.017,gripLength*.86],carbon,.42,12)
  matte.pod(at(.558,-.145,.031),[.021,.012,gripLength*.47],black,.46,10)
  matte.pod(at(.376,-.144,.039),[.026,.01,.056],rubber,.41,10)
  for(const k of sides) {
    matte.box(plus(at(.376,-.135,.039),[0,0,.019*k]),[.034,.009,.029],0x383a43,.15)
    trim.box(plus(at(.376,-.129,.039),[0,0,.019*k+.004]),[.017,.001,.004],0xaaa8a0)
  }
  matte.rail(7,t=>at(.351+.358*t,-.176+.007*Math.sin(t*Math.PI),.077),.0028,accent)
  const socket=at(.368,-.089,.019)
  matte.pod(socket,[.014,.031,.083],0x303336,.34,10)
  matte.pod(plus(socket,[-.009*s,0,0]),[.011,.022,.072],black,.39,10)
  metal.pod(plus(socket,[-.021*s,.004,-.009]),[.008,.009,.05],alloy,.44,10)
  trim.box(plus(socket,[-.02*s,0,.051]),[.012,.023,.014],carbon)
  trim.box(plus(socket,[-.027*s,.004,.051]),[.005,.008,.012],0xe13e30)
  const foot=at(.136,-.264,.016)
  const disc=(r:number,d:number,color:number,n=20)=>{
    const p=plus(foot,[-s*d,0,0])
    matte.skin(n,1,(u,v)=>plus(p,[0,v*r*Math.sin(u*tau),v*r*Math.cos(u*tau)]),color)
  }
  disc(.084,0,rubber)
  disc(.071,.004,black)
  trim.rail(20,t=>plus(foot,[-.005*s,.079*Math.cos(t*tau),.079*Math.sin(t*tau)]),.004,0x454952)
  for(let i=-7;i<=7;i++){
    const z=.0086*i,h=Math.sqrt(.069**2-z*z)
    matte.quad(plus(foot,[-.007*s,z,-h]),plus(foot,[-.007*s,z,h]),
      plus(foot,[-.006*s,z+.004,h]),plus(foot,[-.006*s,z+.004,-h]),0x393b41)
  }
  matte.pod(at(.506,-.325,.016),[.035,.057,length*.24],carbon,.39,10)
  matte.pod(at(.506,-.27,.016),[.021,.008,length*.223],black,.41,10)
  matte.rail(8,t=>at(.279+.452*t,-.285,.05),.005,0x383c42)
}
