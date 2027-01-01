import { plus, sides, tau } from './loft'
import { bolt, brass, capGold, caseGrey, cast, chrome, hose, lid, red, rubber, steel, stud, tube, turn } from './motor-tools'
import type { Parts } from './finishes'
import type { P } from './loft'
import type { MotorInk } from './motor-print'

export function battery({black,metal}:Parts,ink:MotorInk,p:P,width:number,depth:number,along=false){
  const [x,y,z]=p
  const w=along?depth:width,d=along?width:depth
  const at=(u:number,h:number,t:number):P=>along?[x+t,h+y,z-u]:[x+u,h+y,z+t]
  black.box([x,y-.084,z],[w,.164,d],0x11161b)
  metal.box([x,y-.173,z],[w+.022,.019,d+.028],cast)
  for(const s of sides){
    const foot=at(s*.389*width,-.207,0)
    black.box(foot,along?[d*.552,.062,.03]:[.03,.062,d*.553],rubber)
  }
  black.box([x,y-.012,z],[w+.008,.026,d+.008],caseGrey)
  black.box([x,y+.001,z],[w-.009,.012,d-.008],0x171d24)
  for(const s of sides){
    const pole=at(s*(.5*width-.03),.006,.5*depth-.035)
    lid(metal,pole,.014,.016,brass,9)
    const boot=plus(pole,[0,.017,0])
    if(s===1)black.pod(boot,[.026,.018,.026],red,.42,8)
    else bolt(metal,boot,.008,steel)
    tube(black,[boot,at(s*.433*width,.018,.541*depth),at(s*.531*width,-.021,.57*depth),
      at(s*.514*width,-.167,.52*depth)],.009,s===1?0x92221f:rubber,8,6)
    const base=at(0,.014,s*(.5*depth+.008))
    metal.rod(plus(base,[0,-.146,0]),base,.004,steel,6)
    bolt(metal,base,.006,steel,.009)
  }
  const size:P=along?[d*.08,.008,w+.032]:[.018,.008,d+.032]
  metal.box([x,y+.011,z],size,cast)
  const offset=at(-.233*width,.008,-.083*depth)
  const length=.396*width,height=.248*width
  if(along)ink.label('battery',offset,[0,0,-length],[-height,0,0])
  else ink.flat('battery',offset,length,height)
  for(let i=0;i<7;i++){
    black.box(at(.241*width,.009,-depth*(.321-i*.071)),
      along?[.004,.006,.064]:[.064,.006,.004],0x4c5257)
  }
}

export function reservoir({black,trim,metal}:Parts,p:P,r:number,tint:number){
  const [x,y,z]=p
  black.pod([x,y-.052,z],[r,.066,r*.88],0xded4b0,.47,12)
  trim.pod([x,y-.071,z],[r+.001,.023,r*.89],0x9d8258,.4,10)
  black.box([x,y-.006,z],[r*1.946,.008,r*1.686],0xc6c1a8)
  lid(black,[x,y+.004,z],r*.467,.024,tint,14)
  // Saddle and quick-release strap clamp the translucent bottle to the
  // inner wing. The feed hose curls inboard under the mount.
  const s=Math.sign(x)
  const plate=plus(p,[s*.83*r,-.074,0])
  trim.box(plate,[.072,.054,r*.972],caseGrey)
  trim.box(plus(p,[s*.016,-.111,0]),[r*2.37,.024,r*1.73],rubber)
  const support=plus(p,[-s*r*.78,-.125,0])
  for(const k of sides){
    const heel=plus(support,[0,0,k*r*.59])
    trim.rod(heel,plus(heel,[s*r*1.523,-.065,0]),.0075,cast,5)
  }
  metal.rod(plus(plate,[0,-.031,0]),plus(plate,[-.053*s,-.048,0]),.009,cast,5)
  metal.rod([x,y-.107,z],[x,y-.142,z],.011,0x726c5d,7)
  const line=tube(black,[[x,y-.139,z],[x-s*.014,y-.18,z],[x-s*.076,y-.184,z-.016],
    [x-s*.13,y-.233,z-.019]],.008,hose,8,6)
  metal.rod(line(.037),line(.094),.011,cast,8)
  const bend=plus(p,[-s*.892*r,-.055,r*.239])
  const outlet=tube(black,[bend,plus(bend,[-s*.026,-.004,0]),plus(bend,[-s*.033,-.036,-.006]),
    plus(bend,[-s*.029,-.087,-.028]),plus(bend,[.011*s,-.158,-.019])],.007,hose,9,7)
  metal.rod(outlet(.19),outlet(.248),.009,cast,7)
  const strap=plus(p,[-.996*s*r,-.071,0])
  trim.box(strap,[.007,.026,r*.6],0x675747)
}

export function fuseBox({black,trim}:Parts,p:P,w:number,d:number){
  const [x,y,z]=p
  black.box([x,y-.046,z],[w,.091,d],rubber)
  trim.pod([x,y,z],[w*.527,.018,d*.522],0x222930,.36,12)
  for(let i=0;i<5;i++){
    const wide=i===0||i===4
    black.box([x+(i-2)*w*.142,y+.019,z],[.005,.006,d*(wide?.715:.494)],caseGrey)
  }
}

export function strutTowers({black,trim,metal,paint}:Parts,x:number,y:number,z:number,r:number,fix:number){
  for(const s of sides){
    const p:P=[s*x,y,z]
    turn(paint,p,1,[[-.309,1.371*r],[-.185,1.254*r],[-.161,1.34*r],[-.146,1.235*r],[-.03,1.063*r],[-.008,r],[0,r*.808],[0,r*.451]],0xb4aeac,18)
    turn(trim,p,1,[[-.146,1.267*r],[-.14,1.259*r],[-.137,1.202*r]],hose,16)
    for(const k of sides){
      const butt=(t:number):P=>plus(p,[-s*r*(.566+.117*t),-.018-.162*t,k*r*(.825+.192*t)])
      paint.rail(6,butt,.011,0x989794,6)
    }
    turn(trim,p,1,[[-.008,.927*r],[.006,.86*r],[.009,.667*r],[.007,.571*r]],fix,20)
    lid(black,p,.473*r,.013,rubber)
    stud(metal,plus(p,[0,.012,0]),.271*r)
    for(let k=0;k<3;k++){
      const a=k*tau/3
      bolt(metal,plus(p,[s*.704*r*Math.cos(a),.01,.704*r*Math.sin(a)]),.0082,chrome,.009)
    }
  }
}

export function strutBrace({metal,trim}:Parts,x:number,y:number,z:number,bow:number){
  const line=(u:number):P=>{
    const q=2*u-1
    return [q*x,y+.018*(1-q**4),z+bow*(1-q**6)]
  }
  for(const s of sides){
    const brace=(t:number)=>plus(line(t),[0,0,s*.013])
    metal.rail(20,brace,.012,steel,7)
    metal.skin(20,1,(u,v)=>plus(line(u),[0,s*.01,.035*(v-.5)]),chrome)
    const p=[s*x,y,z] as P
    trim.rod(p,plus(p,[0,-.036,0]),.024,caseGrey,7)
    trim.box(plus(p,[s*.006,-.017,0]),[.046,.013,.077],0x673028)
    for(const k of sides){
      const foot=plus(p,[s*.006,-.016,k*.027])
      bolt(metal,foot,.007,steel)
    }
    stud(metal,plus(p,[0,.005,0]),.016)
  }
}

export function crossmember({black,metal,paint}:Parts,p:P,half:number,rear=false){
  const [x,y,z]=p,sign=rear?1:-1
  const line=(u:number,v:number,h:number):P=>[
    x+u*half,y-.013*u*u+h,z+.063*u*u*sign+.031*v,
  ]
  paint.skin(12,1,(u,v)=>line(u*2-1,v*2-1,0),0xd4cfca)
  for(const s of sides){
    paint.skin(12,1,(u,v)=>line(u*2-1,s,-.086*v),0x75787a)
    black.rail(9,t=>line(t*2-1,s,0),.005,rubber,5)
    for(const k of [.215,.672,.911]){
      stud(metal,line(s*k,0,0),.012)
    }
  }
}

export function radiator({metal,black,trim}:Parts,p:P,x:number,height:number){
  const [cx,y,z]=p
  metal.box([cx,y-height*.5,z],[x*2,height,.043],caseGrey)
  metal.pod([cx,y,z],[x,.022,.038],cast,.32,12)
  for(let i=0;i<14;i++)metal.box([cx,y-height*(i+1)/15,z+.021],[x*2,.003,.006],cast)
  for(const s of sides){
    black.box([cx+s*x,y-height*.5,z],[.022,height,.064],rubber)
    const pad=plus(p,[s*x*.796,.021,0])
    trim.box(pad,[.053,.012,.072],caseGrey)
    bolt(metal,plus(pad,[0,.005,.012]),.007,steel)
    const hub=plus(p,[s*x*.486,-height*.527,.046])
    turn(black,hub,2,[[-.018,.473*height],[.018,.473*height],[.018,.444*height]],hose,18)
    turn(trim,hub,2,[[.003,.047],[.026,.043],[.026,0]],caseGrey,10)
    for(let i=0;i<7;i++){
      const blade=(u:number,v:number):P=>{
        const k=.185+.251*u,t=tau*i/7+.34*u+.40*v
        return plus(hub,[height*k*Math.cos(t),height*k*Math.sin(t),.024*v-.006])
      }
      black.skin(3,1,blade,rubber)
    }
  }
  const neck=plus(p,[.163,.019,-.009])
  lid(metal,neck,.029,.02,chrome,12)
  lid(black,plus(neck,[0,.018,0]),.021,.003,capGold)
  black.box(plus(neck,[0,.022,0]),[.023,.003,.006],red)
}

export function loom({black,metal,trim}:Parts,p:P,w:number){
  const [x,y,z]=p
  const cord=(t:number):P=>[x+(2*t-1)*w,y+.009*Math.sin(t*8)-.052*(t*2-1)**6,z-.036*(t*2-1)**4]
  black.rail(21,cord,.016,hose,7)
  for(let i=0;i<3;i++){
    const c=(t:number):P=>plus(cord(t),[0,-.033-.012*i,.0015*i])
    metal.rail(16,c,.003,brass,5)
    if(i%2===1){
      for(let j=0;j<5;j++)trim.box(c(.092+j*.197),[.019,.076,.034],rubber)
    }
  }
}
