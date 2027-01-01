import {graphic,random,tau,type Frame,type V} from '../model.ts'
import {bulb,cast,glass,ribs} from './fabric.ts'
import {ice,iron,Layout,red,seam,sodium,steel} from './layout.ts'

function skyline(b:Frame,layout:Layout){
  const rng=random(94856)
  const polar=(a:number,r:number,y:number):V=>[4+Math.sin(a)*r,y,9+Math.cos(a)*r]
  // A continuous distant shore. Leave the part directly behind the old
  // gantries low. Penthouses and the taller office banks flank this gap.
  for(let i=0;i<116;i++){
    const a=i*tau/116,c=(i+1)*tau/116
    const cluster=.2+.8*Math.sin(2.43*a)**2
    const h=4+cluster*(9+rng()**2*27),r=153+rng()*6
    b.face(polar(a,160,-2),polar(a,160,7),polar(c,160,7),polar(c,160,-2),steel)
    const width=(c-a)*r
    const block=b.at(...polar((a+c)*.5,r,0),(a+c)*.5)
    block.front(0,-1.43,0,width+.13,h+1.43,glass(i%2?0x2f3943:0x202c38))
    block.front(-width*.33,0,-.04,width*.25,h,seam)
    if(i%3){
      const top=1+rng()*3.1
      block.front(.34,h,.02,width*.66,top,steel)
      if(h>17&&i%2){
        block.front(0,h+top,0,.204,2.7,iron)
        layout.lamp(block.point(0,h+top+2.68,-.1),red,2.12,3.52,0,.11+i*.481)
      }
    }
  }
}

function northQuay(b:Frame,layout:Layout){
  const towers=b.at(106,0,51.8,-1.93)
  towers.box(0,-1.4,0,33,7.31,17,glass(steel))
  for(const s of [-1,1]){
    const h=s<0?37.7:45.6
    const x=8.3*s,inside=x-4.52*s,outside=x+4.52*s
    towers.box(x,5.91,0,9.04,h-5.91,9.2,glass(0x233545))
    for(const z of [4.61,-4.61]){
      const a:V=[inside,h,z],q:V=[outside,h,z],p:V=[inside,h+5.12,z]
      towers.face(a,q,p,a,steel)
      towers.beam(q,p,.24,.24,bulb(ice,.84))
      towers.box(inside,h-6.23,z,.204,11.32,.219,bulb(ice,.41))
      towers.box(x,6,z,.34,h-6,.35,iron)
    }
    for(const v of [h,h-4,h-18.3]){
      towers.box(x,v-.17,0,9.32,.28,9.53,iron)
      towers.box(x,v-.36,0,9.31,.13,9.52,bulb(ice,v===h?.69:.21))
    }
    towers.box(inside,h,0,.29,5.21,9.28,iron)
    towers.box(inside,h+5.18,0,.42,.18,9.41,bulb(ice,.64))
    towers.box(inside,h+5.31,0,.17,3.79,.19,steel)
    layout.lamp(towers.point(inside,h+9.19,0),red,3.09,3.44,0,4.181)
  }
  towers.box(0,20.56,0,7.62,2.48,3.19,glass(steel))
  towers.box(0,22.93,0,7.63,.16,3.35,bulb(sodium,.66))
}

function works(b:Frame,layout:Layout){
  const mill=b.at(-76,0,37,Math.PI/2)
  mill.box(0,-1.44,-8.52,36,2.19,27,cast(0x313941))
  mill.box(0,.75,-11,29,7.1,13,ribs(0x404449))
  for(const s of [-1,1]){
    const stack=mill.at(s*5.33,.75,0),h=s<0?32.76:26.13
    stack.tube([0,0,0],[0,h,0],2.21,0x4e423c,10,1.36,false)
    for(let j=0;j<4;j++){
      const y=h-3.5-5.41*j
      const r=2.25-y/h*.85
      stack.tube([0,y,0],[0,y+2.61,0],r,0x6d6c66,10,r-.072,false)
      stack.tube([0,y-.29,0],[0,y,0],r+.29,iron,10,r+.29,false)
    }
    stack.tube([0,h,0],[0,h+.48,0],1.65,iron,10)
    for(const y of [h-14.41,h+.64])layout.lamp(stack.point(0,y,1.89),red,2.72,2.28,.1,1.31)
    stack.box(0,0,2.44,.39,h,.33,steel)
    for(let j=0;j<6;j++)stack.box(0,3.88*j+1.61,2.1,2.41,.216,1.63,0x655240)
  }
  for(let j=0;j<4;j++){
    const rack=mill.at(-12.5+j*8.34,.75,3.49)
    rack.box(0,0,0,.37,9.3,.416,iron)
    rack.box(0,8.91,.28,.84,.61,.35,steel)
    layout.lamp(rack.point(0,9,.48),sodium,2.59,3.19,.23)
    for(const h of [2.23,4.32,6.37])rack.box(0,h,0,.56,.18,2.11,steel)
  }
  for(let i=0;i<3;i++)mill.tube([-12.62,3.23+2.07*i,4.11],[12.69,3.23+2.07*i,4.11],.281,0x736456,8)
  const terminal=b.at(62,0,41,-Math.PI/2)
  terminal.box(0,-1.47,-10,39,1.93,30,cast(steel))
  for(let i=0;i<3;i++){
    const tank=terminal.at(-12.84+12.8*i,.46,-3)
    const h=10.89-i*1.68
    tank.tube([0,0,0],[0,h,0],5.67,0x454c4f,16,5.67,false)
    tank.tube([0,h,0],[0,h+1.09,0],5.78,iron,16,2.78)
    for(const y of [1.2,h-1.8,h-.32])
      tank.tube([0,y,0],[0,y+.256,0],5.74,0x716358,16,5.74,false)
    for(const x of [-.58,.58])tank.box(x,0,5.76,.113,h+.39,.127,iron)
    for(let j=0;j<13;j++)tank.box(0,h*j/13,5.79,1.12,.081,.124,0x777162)
    layout.lamp(tank.point(0,h+.34,5.79),ice,1.93,2.21,.27)
    // Place the stencil on the flat of the second panel past the ladder.
    tank.at(0,0,0,1.5*tau/16).front(0,h*.48,5.67*Math.cos(tau/32)+.018,2.13,1.04,graphic(24,0xdbdac4,.29))
  }
  for(let i=-2;i<=2;i++){
    const x=i*7.82
    terminal.box(x,.46,4,.157,4.47,.161,steel)
    terminal.box(x,4.63,4.36,.158,.17,.86,iron)
    layout.lamp(terminal.point(x,4.62,4.73),sodium,1.99,1.85,.3)
    terminal.box(x,-1.27,5.27,.65,1.77,.49,seam)
  }
}

export function shore(layout:Layout){
  const b=layout.frame()
  skyline(b,layout)
  northQuay(b,layout)
  works(b,layout)
}
