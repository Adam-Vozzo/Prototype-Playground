import {random,type Frame,type V} from '../model.ts'
import {bulb,cast} from './fabric.ts'
import {ice,iron,Layout,red,road,seam,sodium,steel,type Motion} from './layout.ts'

function section(b:Frame,x:number){
  return b.at(...road(x),-Math.atan(.45-.006*x))
}

// Two portal towers echo Lantern Bridge's sloped shafts, lit crossheads and
// cable shoes. The outer span ends run back onto ordinary hammerhead piers.
function tower(b:Frame,layout:Layout,x:number){
  const local=section(b,x)
  const y=road(x)[1]
  const leg=cast(0x71939f)
  const edge=0x344653
  const cap=22.97
  const shaft=(h:number,side:number):V=>[0,h,(5.84-.046*h)*side]
  local.box(0,-y-1.33,0,8.78,2.13,15,steel)
  local.box(0,-3.21,0,3.89,1.88,13.11,iron)
  for(const side of [-1,1]){
    local.box(0,-y+.8,5.84*side,3.45,y-4.01,2.14,cast(0x364451))
    local.beam(shaft(-1.35,side),shaft(cap,side),2.24,1.41,leg)
    local.beam([0,3.41,side*5.71],[0,6.11,side*2.74],.97,1.08,0x58707e)
    for(const sign of [-1,1]){
      // Recessed side plate and a thin cold return on the seaward edge.
      const at=(h:number,z:number):V=>[sign*1.124,h,shaft(h,side)[2]+z*side]
      local.face(at(1.64,-.48),at(cap-.28,-.48),at(cap-.28,.51),at(1.64,.51),edge)
      local.beam(at(1.64,.53),at(cap-.24,.53),.086,.071,bulb(ice,.2))
      // The longest cables land furthest from the tower.
      for(let j=0;j<9;j++){
        const root=x+sign*(6.98+4.23*j)
        const anchor=road(root,.47,side*4.06)
        const head=local.point(...at(9.41+j*1.47,0))
        b.beam(head,anchor,.145,.148,side<0?0x849fa9:0x546574)
        section(b,root).box(0,.05,side*4.06,.54,.62,.51,iron)
      }
    }
    const top=shaft(cap,side)
    local.box(...top,2.42,.36,1.76,edge)
    local.box(0,cap+.31,top[2],.58,.34,.59,bulb(red,1.31))
    layout.lamp(local.point(0,cap+.73,top[2]),red,4.1,3.12,0,2.14)
    for(const h of [1.17,16.73]){
      const z=shaft(h,side)[2]
      local.box(0,h,z,2.38,.29,1.59,edge)
      local.box(0,h+.29,z,2.41,.16,1.61,bulb(0x9ecdf7,1.2))
      layout.lamp(local.point(0,h+.35,z-.93),ice,.94,4.7,h>2?0:.21)
    }
  }
  for(const h of [6.05,17.34]){
    const w=shaft(h,1)[2]*2
    local.box(0,h,0,1.64,1.17,w,0x536875)
    local.box(0,h-.15,0,1.96,.17,w,edge)
    local.box(0,h-.26,0,1.63,.12,w-.98,bulb(0x98c8f2,.94))
  }
}

function pier(b:Frame,layout:Layout,x:number){
  const s=section(b,x),h=road(x)[1]
  s.box(0,-h-1.34,0,5.65,2.07,7.13,steel)
  s.box(0,-h+.73,0,2.51,h-3.38,2.59,cast(0x444a4c))
  s.box(0,-2.73,0,2.96,.91,8.63,0x2c3a43)
  for(const sign of [-1,1]){
    s.beam([0,-5.05,sign*.67],[0,-2.69,sign*3.51],2.47,1.07,0x3d484d)
    s.box(0,-1.82,sign*2.36,1.64,.41,1.21,seam)
    s.box(0,-h+.77,sign*2.78,1.91,.72,.55,0x6b4329)
    s.box(0,-h+1.49,sign*2.78,.23,.47,.21,bulb(red,1.4))
    layout.lamp(s.point(0,-h+1.86,sign*2.84),red,2.59,1.93,.14)
  }
}

function traffic(layout:Layout){
  const rng=random(474)
  const cars=[0x262e3a,0x685644,0x14202c,0x342225,0x465257]
  for(const sign of [-1,1]){
    for(let i=0;i<13;i++){
      // Both speeds complete whole laps by the 4096 s clock wrap.
      const route:Motion=[-152+i*(320/13)+rng()*11,sign<0?-17.5:14.0625]
      const lane=sign<0?-2.09:.68
      const car=layout.frame(route).at(0,0,lane,sign>0?0:Math.PI)
      const van=i%5===2,colour=cars[i%cars.length]
      car.box(0,.37,0,3.92,.69,1.67,colour)
      car.box(-.09,1.05,0,2.38,.39,1.49,seam)
      car.box(-.09,1.44,0,2.26,.07,1.55,colour)
      if(van)car.box(-1.61,.91,0,3.09,1.82,1.77,0x535656)
      for(const side of [-1,1]){
        layout.lamp(car.point(2.07,1.01,side*.63),ice,1.86,1.41,side<0?.077:0,0,route)
        layout.lamp(car.point(van?-3.19:-2.02,van?2.44:1.01,side*.74),red,2.51,1.26,0,0,route)
      }
    }
  }
}

export function expressway(layout:Layout){
  const b=layout.frame()
  for(let x=-204;x<204;x+=4){
    const strip=(z:number,y:number,dz:number,dy:number,colour:number)=>
      b.face(road(x,y,z),road(x+4,y,z),road(x+4,y+dy,z+dz),road(x,y+dy,z+dz),colour)
    strip(-4.33,-.27,8.66,0,seam)
    strip(-4.08,-1.44,8.16,0,0x131d25)
    for(const s of [-1,1]){
      strip(s*4.29,-.41,0,.61,0x52504a)
      strip(s*4.03,-1.34,0,.96,0x192730)
      strip(s*4.13,-1.49,0,.23,iron)
      strip(s*4.29,.58,0,.109,0x636569)
      section(b,x).box(0,.14,s*4.29,.104,.47,.131,iron)
    }
    b.beam(road(x,-1.27,-4.1),road(x+4,-.44,-4.1),.118,.115,0x445260)
    if(x%20===0){
      const lamp=section(b,x)
      lamp.box(0,.05,-3.84,.122,4.41,.138,steel)
      lamp.beam([0,4.41,-3.84],[0,5.05,-3.19],.135,.135,iron)
      lamp.box(0,4.98,-2.71,.171,.14,1.11,iron)
      lamp.box(0,4.88,-2.49,.294,.137,.72,bulb(sodium,2.74))
      layout.lamp(lamp.point(0,4.92,-2.49),sodium,2.72,3.19,.093)
    }
  }
  for(const x of [-146,-116,-80,118,152])pier(b,layout,x)
  for(const x of [-29,58])tower(b,layout,x)
  traffic(layout)
}
