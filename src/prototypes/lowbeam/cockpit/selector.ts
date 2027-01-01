import type { Mesh } from 'three'
import { abs, chrome, gloss, hide, rubber, satin, thread } from './finishes'
import { lerp, Parts, signedPow, tau, type Finish, type Pair, type Point } from './geometry'

function ease(t:number) {
  t=Math.min(1,Math.max(0,t))
  return t*t*(3-2*t)
}

// The five-speed has R below fifth. Both six-speeds have a separate
// lockout gate to the left of first. The cap engravings follow this layout.
export function shiftGate(lever:Mesh, speeds:5|6, width:number, depth:number) {
  let selected=-1, time=0, fromX=0, fromZ=0, x=0, z=0
  const duration=.148
  return (dt:number,gear:number)=>{
    if(gear!==selected) {
      fromX=-lever.rotation.z
      fromZ=lever.rotation.x
      time=selected<0||!dt?duration:0
      selected=gear
      if(gear===0) {
        x=speeds===5?width:-2*width
        z=speeds===5?depth:-depth
      } else {
        x=width*(Math.floor((gear-1)/2)-1)
        z=gear%2?-depth:depth
      }
    } else if(!dt||time===duration)return
    // Retract to neutral, slide across, then seat once. Interrupted shifts
    // start at the actual shaft angles. A paused seek selects the gate now.
    time=Math.min(duration,time+dt)
    const across=lerp(fromX,x,ease((time-.045)/.052))
    const along=fromZ*(1-ease(time/.045))+z*ease((time-.097)/.051)
    lever.rotation.set(along,0,-across,'ZXY')
  }
}

// The grooves are part of the moving knob. Four lanes fit on a 36 mm
// insert, with the left-hand lane stopping at the neutral crossbar.
export function sixSpeedCap(stick:Parts,z:number,metal:Finish,ink:Finish) {
  const reverse:Finish=[0xff5434,.43,.57,.15]
  // Enamel is flat across the face and tapers into the insert at each
  // edge. A round wire stroke loses half its width at the driver's angle.
  const groove=(f:Finish,x:number,y:number,u:number,v:number,r:number)=>{
    const d=Math.hypot(u-x,v-y), dx=(u-x)/d, dy=(v-y)/d
    stick.skin(1,3,f,(s,t)=>{
      const along=(d+.55)*s-.275, edge=t===0||t===1
      const across=(t<.5?-r:r)*(edge?1:.75)
      return [x+dx*along-dy*across,y+dy*along+dx*across,z-(edge?.28:0)]
    })
  }
  const strokes=[
    [-1.5,2.4,1.5,2.4],[1.5,2.4,1.5,0],[1.5,0,1.5,-2.4],
    [1.5,-2.4,-1.5,-2.4],[-1.5,-2.4,-1.5,0],[-1.5,0,-1.5,2.4],
    [-1.5,0,1.5,0],[-1,0,1.5,-2.4],
  ]
  groove(metal,-11.1,0,11.1,0,.76)
  for(const [i,letter] of ['abefgh','bc','abdeg','abcdg','bcfg','acdfg','acdefg'].entries()) {
    const x=7.4*(Math.ceil(i/2)-1.5), y=i===0||i%2?8.7:-8.7
    if(y>0)groove(metal,x,i===0?0:-5.1,x,5.1,.73)
    for(const c of letter) {
      const [a,b,d,e]=strokes[c.charCodeAt(0)-97]
      groove(i===0?reverse:ink,x+a,y+b,x+d,y+e,.62)
    }
  }
}

export const asterGate:Point=[-337,-456,-422]
const zero:Point=[0,0,0]

export function asterSelector(body:Parts) {
  // The low transmission tunnel meets the bottom edge of the head unit.
  // A square leather boot is clamped under the rolled stainless surround.
  body.at(asterGate,[-tau/4,0,0],()=>{
    body.block(hide,[0,-10,-120],[222,364,262],28,13)
    body.block(gloss,[0,0,10],[177,184,12],14,4)
    body.block(satin,[0,0,15],[168,175,6],12,2)
    body.block(rubber,[0,0,17],[162,169,5],11,2)
    const folds:Pair[]=[[80,17],[76,22],[61,25],[52,24],[48,30],[44,32],[36,31],[31,40],[27,43],[15,40]]
    const fold=(u:number,v:number):Point=>{
      const [r,z]=folds[Math.round(v*(folds.length-1))]
      const a=u*tau, pleat=3.4*Math.sin(Math.PI*v)*Math.cos(a*5+v*3)
      return [(r+pleat)*signedPow(Math.cos(a),.31+.62*v),
        (r+2+pleat)*signedPow(Math.sin(a),.31+.62*v),z+pleat]
    }
    body.skin(32,folds.length-1,hide,fold,undefined,(_,v)=>.4+.45*Math.sin(3*tau*v)**2,true)
    for(const s of [-1,1])body.rail(thread,v=>fold(.73+s*.005,v),.57,folds.length-1,4)
  })
  const stick=new Parts()
  stick.at(zero,[-tau/4,0,0],()=>{
    stick.turn(hide,zero,[[33,24],[32,37],[26,45],[15,55],[9,55]],24)
    stick.turn(satin,zero,[[11,51],[11,57],[8,59],[8,128],[13,135]],22)
    stick.turn(gloss,zero,[[11,127],[13,129],[14,149],[18,151]],24)
    stick.turn(chrome,zero,[[13,131],[14,132],[14,137],[13,138]],24)
  })
  stick.at([0,174,0],[-1.12,.24,0],()=>{
    stick.turn(hide,zero,[[0,-38],[15,-36],[24,-25],[28,-11],[28,5],[25,16],[20,21],[0,21]],32)
    stick.turn(thread,zero,[[27.7,5],[28.5,6],[27,9]],32)
    stick.turn(satin,zero,[[23,18],[21,21.7],[19,22],[18,21]],32)
    stick.turn(abs,zero,[[19.4,20],[18.6,21.5],[0,21.5]],32)
    sixSpeedCap(stick,21.75,[0xd8c3a1,.36,.88,.22],[0xfcf0dc,.42,.76,.16])
  })
  return stick
}
