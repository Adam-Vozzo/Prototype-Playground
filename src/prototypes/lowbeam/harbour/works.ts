import type { Block, Lots } from './geometry'
import { dye, random, SHED, YARD, type RGB, type V } from './surfaces'
import { arc, sodium, type Lamps } from './water'
import { MILL, sign } from './signs'

const oxide: RGB = [.145,.046,.021]
const porcelain: RGB = [.096,.113,.12]
const pipe: RGB = [.038,.041,.042]
const steel: RGB = [.011,.017,.023]

function flareTower(b: Block, lights: Lamps, x: number, z: number, h: number) {
  const feet = [[-1,-1],[-1,1],[1,1],[1,-1]]
  function p(leg: number, floor: number): V {
    const r = 1.16+5.8*(1-floor/10)**2
    const [u,v] = feet[leg%4]
    return [x+r*u, YARD+h*.096*floor,z+r*v]
  }
  for (let k=0; k<4; k++) {
    for (let j=0; j<10; j++) {
      const a=p(k,j), c=p(k,j+1)
      const tint = j>=8 ? oxide : pipe
      b.beam(a,c,.59,tint)
      b.beam(a,p(k+1,j),.31,tint)
      b.beam(j%2 ? a : c,p(k+1,j%2 ? j+1 : j),.28,tint)
    }
  }
  for (const floor of [3,7,10]) {
    const [u,y] = p(0,floor)
    const w = (x-u)*2+2.75
    b.box(x,y,z,w,.63,w,dye(pipe,2.2),undefined,true)
    for (const side of [-1,1]) lights.beacon(x+side*w*.5,y+1,z-w*.47,2.33)
  }
  b.cylinder(x,YARD,z,1.15,h,pipe,8,.95)
  b.cylinder(x,YARD+h-.89,z,1.27,1.15,oxide,8)
  lights.flare([x,YARD+h+4.6,z])
}

function tank(b: Block, lights: Lamps, x: number, z: number, r: number, h: number, lit: boolean) {
  const top=YARD+h
  const coat: RGB = lit ? [.11,.073,.045] : [.045,.055,.064]
  b.cylinder(x,YARD,z,r,h,coat,20)
  b.cylinder(x,top,z,r,2.7,pipe,20,r*.36)
  b.cylinder(x,top+2.68,z,r*.36,.62,steel,12)
  for (const dy of [-1.5,.23]) b.cylinder(x,top+dy,z,r+.35,.34,pipe,20)
  for (let j=0; j<10; j++) {
    const a=j*.24+.2, c=a+.24, y=YARD+h*j/10
    const px=x+Math.cos(a)*(r+.63), pz=z-Math.sin(a)*(r+.63)
    const qx=x+Math.cos(c)*(r+.63), qz=z-Math.sin(c)*(r+.63)
    b.beam([px,y,pz],[qx,y+h/10,qz],.84,pipe,.84)
    b.beam([px,y+1,pz],[qx,y+h/10+1,qz],.15,porcelain)
  }
  b.box(x-r*.85,top,z-r*.47,3.5,1.19,3.5,pipe)
  lights.lamp([x-r*.85,top+2,z-r*.47],lit ? sodium : arc,2.4,4.8,true)
}

function chimney(b: Block, lights: Lamps, x: number, z: number, h: number) {
  for (let i=0; i<7; i++) {
    const base=YARD+h*i/7
    const k=6.6-3.3*i/7
    const c=i%2 ? porcelain : oxide
    b.cylinder(x,base,z,k,h/7,dye(c,.52+.065*i),12,k-3.3/7)
    b.cylinder(x,base,z,k+.51,.53,steel,12)
    if (i%3===0) {
      b.cylinder(x,base+.58,z,k+1.4,.69,pipe,12)
      lights.beacon(x+k+1,base+1.49,z,1.62)
    }
  }
  b.cylinder(x,YARD+h,z,3.6,1.31,steel,12)
  lights.beacon(x,YARD+h+1.85,z,1.62)
  b.box(x+5.9,YARD,z,1.2,h*.66,1.2,pipe)
}

// Racked pipes with changes of height where the maintenance bays break the
// run. The nearer truss and the stacks move against each other in parallax.
function rack(b: Block, lights: Lamps, x: number, z: number, spans: number, warm: boolean) {
  for (let i=0; i<=spans; i++) {
    const m=x+12*i
    for (const dir of [-1,1]) b.box(m,YARD,z+dir*2,.47,10.5,.52,steel)
    for (const level of [5.4,9.7]) b.box(m,YARD+level,z,.6,.48,5.2,pipe,undefined,true)
    if (i===spans) break
    b.beam([m,YARD+5.7,z-2],[m+12,YARD+9.7,z-2],.32,pipe)
    if (i%2===0) {
      b.box(m,YARD+10.2,z-2,.24,3.7,.25,pipe)
      lights.lamp([m,YARD+14,z-2.45],warm ? sodium : arc,3.5,4.6,true)
    }
  }
  for (const [j,z0] of [-1.53,0,1.53].entries()) {
    const y=YARD+10.6
    const a=Math.floor(spans*(.29+.12*j))*12+x, end=x+spans*12
    const tint = j===1 ? oxide : porcelain
    b.beam([x,y,z+z0],[a,y,z+z0],.81,tint)
    b.beam([a,y,z+z0],[a,y+3.3,z+z0],.81,tint)
    b.beam([a,y+3.3,z+z0],[a+9,y+3.3,z+z0],.81,tint)
    b.beam([a+9,y+3.3,z+z0],[a+9,y,z+z0],.81,tint)
    b.beam([a+9,y,z+z0],[end,y,z+z0],.81,tint)
    b.beam([x,y-4.4,z+z0],[end,y-4.4,z+z0],1.1,pipe)
  }
}

function distillery(b: Block, lights: Lamps, x: number, z: number, h: number) {
  b.cylinder(x,YARD,z,3.9,h,dye(porcelain,.68),10,2.25)
  b.cylinder(x,YARD+h,z,2.25,3.15,pipe,10,.72)
  b.box(x+3,YARD,z,.86,h*.85,.86,pipe)
  b.box(x-3.6,YARD,z+.6,.81,h*.95,.89,oxide)
  for (let j=0;j<7;j++) {
    const y=YARD+h*(j+1)/7
    b.box(x,y,z,8.46,.79,8.45,steel,undefined,true)
    b.box(x+4,y,z,.33,1.28,7.2,pipe)
    if (j%2===0) lights.lamp([x+4.3,y+1.41,z-3.88],arc,1.36,2.8)
  }
  lights.beacon(x,YARD+h+3.48,z,2.35)
}

export function works(lots: Lots, lights: Lamps) {
  const rnd=random(7529)
  const oil = lots.at(1024,-853)
  for (const [x,z,r,h] of [
    [948,-844,23,23],[1001,-844,21,24],[1053,-837,21,21],
    [968,-791,26,23],[1032,-786,23,27],[1092,-780,23,24],
  ]) tank(oil,lights,x,z,r,h,x>990)
  rack(oil,lights,925,-880,22,false)
  flareTower(oil,lights,1101,-847,101)
  for(let i=0;i<4;i++) distillery(oil,lights,1135+i*17,-851+rnd()*33,35+rnd()*29)
  const k=lots.at(62,-917)
  chimney(k,lights,55,-914,120)
  chimney(k,lights,84,-914,95)
  rack(k,lights,-13,-874,9,true)
  k.box(32,YARD,-815,80,31,58,[.04,.033,.028],{style:SHED,cols:10,rows:6,gain:.85,u:5,v:1})
  sign(k,30,YARD+20,-785.88,18,0,9,MILL,.87)
  sign(k,72.19,YARD+20,-815,0,-17.5,9,MILL,.7)
  for(let m=0; m<3; m++) {
    const x=-2+m*28
    distillery(k,lights,x,-854,39+18*rnd())
    k.box(x,YARD+31,-815,9,6.3,51,steel)
    k.box(x,YARD+37,-815,11,.63,54,pipe)
    lights.lamp([x+2,YARD+33,-786],sodium,5.1,7)
  }
}
