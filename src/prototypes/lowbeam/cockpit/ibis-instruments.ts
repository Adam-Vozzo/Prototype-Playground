import { DoubleSide, MeshBasicMaterial, type BufferAttribute, type Group, type Material } from 'three'
import { abs, chrome, gloss, hide, rubber, satin, shadow } from './finishes'
import { Parts, signedPow, tau, type Finish, type Point } from './geometry'
import { ibisAtlas, ibisRadio, ink, sweep } from './ibis-print'
import { saddle } from './ibis-shell'
import { uploadInk } from './tuner'
import type { CockpitState } from './index'

const warm:Finish = [0xa9927e,.31,1.16,.12]
const anodised:Finish = [0x494049,.37,.84,.24]
const luminous:Finish = [0xffffff,0,0,0,1.1]
const soft:Finish = [0xffffff,0,0,0,.52]
const stencil:Finish = [0xffffff,0,0,0,.21]
const zero:Point = [0,0,0]
const cluster:Point = [0,-267,-662], tilt:Point = [-.361,0,0]
const centre:Point = [-47,0,0]
const gearWindow:Point = [23.7,46.4,13.5]
const radius = 69

function stamp(p:Parts,f:Finish,x:number,y:number,z:number,w:number,h:number,map:typeof ink.face) {
  return p.quad(f,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],map)
}

function binnacle(body:Parts,cover:Parts) {
  body.at(cluster,tilt,()=>{
    // The driver-side end of the hood falls away over the shallower display.
    const arch=(u:number,w:number,h:number,d:number):Point=>{
      const a= signedPow(Math.cos(u*tau),.61), b=signedPow(Math.sin(u*tau),.69)
      const rise=Math.max(0,b)
      return [a*w-3,b*h-7-rise*(a*15+a*a*12),d+rise*31-10*a*a]
    }
    const hood=(f:Finish,rings:Point[],shade:number)=>{
      const n=rings.length-1
      body.skin(68,n,f,(u,v)=>arch(u,...rings[Math.round(v*n)]),undefined,(_,v)=>shade+.24*v,true)
    }
    hood(hide,[[190,61,-172],[203,83,-104],[204,98,-49],[201,107,-9],[196,108,25],
      [193,106,37],[190,102,42],[187,98,43]],.67)
    hood(anodised,[[188,99,43],[184,97,43],[182,95,41]],.5)
    hood(rubber,[[183,96,42],[179,92,39],[172,89,32],[170,88,18]],.36)
    hood(shadow,[[170,88,18],[167,87,-23],[156,84,-46],[0,0,-46]],.05)
    body.rail(saddle,t=>arch(t*.5,197,108.4,24),1.25,35,5)
    body.block(shadow,[-6,-2,-21],[319,154,23],63,5)
    body.block(abs,[0,-98,54],[128,73,162],34,14)
    body.turn(anodised,centre,[[77,-14],[77,6],[76,9],[74,11],[70,11],[69,8],[69,-2]],64)
    body.turn(warm,centre,[[74,10.9],[73,11.7],[72,11.7],[71.5,10.8]],64)
    body.turn(gloss,centre,[[71,10],[69,8],[68.8,0],[68,-1],[0,-1]],64)
    body.turn(abs,centre,[[9,3],[9,8],[7,9.4],[0,9.5]],36)
    body.turn(gloss,centre,[[7,9],[6,10],[0,10.2]],32)
    body.block(abs,[80,4,-2],[106,92,17],10,5)
    body.block(gloss,[80,4,6],[101,84,4],6,1.6)
    body.block(shadow,[80,4,7],[99,82,4],5,1)
    // Bridge the bezels above the column. Low-speed steering used to put
    // the left spoke directly across the gear at the foot of the tach.
    body.at(gearWindow,zero,()=>{
      body.block(anodised,[0,0,-12.6],[21,28,24],6,1.3)
      body.block(shadow,[0,0,-.84],[18.4,25.5,1.3],3,.5)
    })
    for (const side of [-1,1]) {
      body.turn(anodised,[side*147,-17,-13],[[5,0],[4,17],[4.4,18],[4.4,23],[3.6,24],[0,24]],16)
      body.turn(rubber,[side*147,-17,10],[[3,1],[2.7,1.6],[0,1.6]],16)
    }
  })
  cover.at(cluster,tilt,()=>{
    cover.at(centre,zero,()=>{
      cover.skin(52,4,gloss,(u,v)=>[radius*v*Math.cos(tau*u),radius*v*Math.sin(tau*u),11+5*(1-v*v)],
        (u,v)=>[.5+.5*v*Math.cos(tau*u),.5+.5*v*Math.sin(tau*u)],undefined,true)
    })
    cover.skin(8,5,gloss,(u,v)=>[31+98*u,-36+80*v,10.4+6*u*(1-u)+4*v*(1-v)])
    cover.at(gearWindow,zero,()=>cover.skin(4,3,gloss,(u,v)=>[17*(u-.5),24*(v-.5),.3+1.5*u*(1-u)]))
  })
}

function vent(body:Parts) {
  body.turn(rubber,zero,[[40,-26],[42,-5],[41,3],[39,6],[37,6],[35,2],[32,-8],[0,-8]],40)
  body.turn(anodised,zero,[[39,5],[38,7],[35,7],[34,5],[33,2]],40)
  body.turn(warm,zero,[[38,7],[37,7.6],[36.3,7]],40)
  body.turn(shadow,zero,[[33,3],[32,-6],[0,-6]],36)
  // Follow the inside of the circular socket along both the leading edge
  // and the return of each blade. The back bank can be seen between them.
  const lip=[[2.9,-4.7],[-.62,1.52],[-1.58,2.25],[-2.68,1.91],[-3,-2.1]]
  const reach=(y:number)=>Math.sqrt(32.7**2-y*y)
  for(let i=-3;i<=3;i++) {
    const y=i*8.4
    body.skin(1,4,i===0?anodised:abs,(u,v)=>{
      const [rise,z]=lip[Math.round(v*4)]
      return [(2*u-1)*reach(y+rise),y+rise,z]
    },undefined,(_,v)=>.31+.69*Math.sin(v*Math.PI))
    if(i%2===0) body.rod(gasket,[y,-reach(y),-3],[y,reach(y),-3],1.2,1.2,4)
  }
  body.block(gloss,[3,-1,3.5],[16,10,7],3,1.9)
  body.block(satin,[3,-.5,7.1],[11,1.4,1])
  for(let i=-1;i<=1;i++)body.rod(abs,[i*3+3,-4.5,7],[i*3+3,-2,7],.47,.47,4)
}

const gasket:Finish=[0x22242a,.62,.2,.39]
function stack(body:Parts,print:Parts,cover:Parts) {
  const position:Point=[-342,-268,-578], angles:Point=[-.366,.383,-.008]
  body.at(position,angles,()=>{
    // Raised console bridge with two deep swivelling eyeball vents, the
    // hazard key between them and the tuner above the climate controller.
    body.block(saddle,[0,-91,-50],[237,319,103],38,17)
    body.block(hide,[0,-86,-26],[220,302,67],32,14)
    body.block(rubber,[0,-74,5],[208,266,12],26,4)
    body.block(anodised,[0,-71,10],[202,257,7],24,3)
    for (const s of [-1,1]) {
      // Even the yawed edge of the dark backing clears the bridge at z=13.5.
      body.at([s*53,2,23],[0,-s*.056,s*.107],()=>vent(body))
      body.rail(saddle,t=>[s*(109-5*t),-180+211*t,-2-2*t],2.5,10)
    }
    body.block(gloss,[0,3,15],[21,37,8],9,2)
    body.block([0x892117,.34,.82,.18],[0,4,20],[17,30,8],7,2)
    body.block(gloss,[0,-73,15],[188,61,8],8,2)
    body.block(shadow,[0,-65,18],[112,34,6],4,1)
    for(const s of [-1,1]){
      const x=74*s
      body.turn(satin,[x,-66,18],[[16,0],[16,4],[14,6],[0,6]],28)
      body.turn(abs,[x,-66,21],[[14,0],[14,16],[12,18],[0,18]],28)
      for(let i=0;i<21;i++) {
        const a=tau*i/21, u=x+14*Math.cos(a),v=-66+14*Math.sin(a)
        body.rod(rubber,[u,v,25],[u,v,35],.68,.68,4)
      }
      body.block(chrome,[x+s*4,-56,39],[1.6,4,1])
    }
    for(let i=0;i<6;i++)body.block(abs,[(i-2.5)*24,-91,21],[22.5,14,6],2,1)
    body.block(gloss,[0,-140,15],[188,66,9],5,2)
    body.block(shadow,[0,-124,19],[142,22,5],3,1)
    body.block(abs,[0,-150,23],[153,17,8],3,1.6)
    body.block(shadow,[0,-184,14],[146,20,6],3,1)
  })
  print.at(position,angles,()=>{
    stamp(print,soft,0,4,24.3,13,13,ink.hazard)
    stamp(print,soft,0,-124,21.7,105,20,ink.climate)
    stamp(print,soft,0,-150,27.3,146,8,ink.scale)
    stamp(print,stencil,0,-184,17.3,131,15,ink.cassette)
    for(let i=0;i<6;i++) stamp(print,soft,(i-2.5)*24,-91,24.2,12,12,ink.key(i))
  })
  for(const [x,y,z,angle] of [[285,-289,-516,-.244],[-939,-287,-546,.18]]) {
    body.at([x,y,z],[-.195,angle,0],()=>{
      body.turn(hide,zero,[[52,-58],[50,-13],[47,-1],[42,3],[32,1]],44)
      vent(body)
    })
  }
  const badge:Point=[-597,-305,-581], rotation:Point=[-.21,.19,0]
  body.at(badge,rotation,()=>body.block(gloss,zero,[123,29,13],6,3))
  print.at(badge,rotation,()=>stamp(print,stencil,0,0,6.7,112,25,ink.panel))
  return ibisRadio.install(print,soft,cover,position,angles,[0,-65,21.3],105,25)
}

function stalks(body:Parts,print:Parts) {
  for(const s of [-1,1]) {
    const base:Point = [s*180,-281,-540], angles:Point=[-.37,-s*.172,s*.13]
    body.rod(abs,[s*43,-319,-559],[s*171,-282,-540],10,6,9)
    body.at(base,angles,()=>{
      body.block(gasket,zero,[76,24,24],10,6)
      body.block(abs,[s*31,0,0],[22,27,27],9,5)
      for(let i=0;i<4;i++) body.block(gloss,[s*(19+i*5),0,0],[2,27.4,27.4],.8)
    })
    print.at(base,angles,()=>stamp(print,stencil,-s*8,0,12.25,s===1?19:49,14,s===1?ink.beam:ink.stalk))
  }
}

export function ibisInstruments(frame:Group,body:Parts,crystal:Material) {
  const map=ibisAtlas()
  const mask=new MeshBasicMaterial({map,vertexColors:true,side:DoubleSide,fog:false})
  const hot=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,fog:false})
  const print = new Parts(), cover = new Parts()
  binnacle(body,cover)
  stalks(body,print)
  const tune=stack(body,print,cover)
  cover.mesh(frame,crystal,'Ibis / convex tach and smoked display','crystal')

  const pointer = new Parts()
  pointer.block([0x4a140d,0,0,0],[0,-10,0],[8,22,1.4],2)
  pointer.block([0xff2e0e,0,0,0,1.4],[0,-10,.8],[3,21,.5],1)
  pointer.quad([0xff2f17,0,0,0,2.3],[-2.5,0,1],[2.5,0,1],[.99,65,1],[-.99,65,1])
  pointer.quad([0xffba65,0,0,0,1.75],[-.66,0,1.2],[.66,0,1.2],[.24,62,1.2],[-.24,62,1.2])
  const needle = pointer.mesh(frame,hot,'Ibis / tachometer','pointer')
  needle.position.set(centre[0],cluster[1],cluster[2]).multiplyScalar(.001)
  needle.rotation.set(...tilt,'YXZ')
  needle.translateZ(.003)

  // Keep all the changing quads contiguous. A gear change, a digit and a
  // lit strip can share a single small UV upload. The masks never redraw.
  let first=0
  const boostCount=17, shiftCount=7, unitSlot=4+boostCount+shiftCount
  print.at(cluster,tilt,()=>{
    print.disc(luminous,centre,radius,ink.face,72)
    stamp(print,luminous,80,4,9.2,98,78,ink.screen)
    first=stamp(print,luminous,...gearWindow,15.9,23.5,ink.gear[1])
    for(let i=0;i<3;i++) stamp(print,luminous,43.9+i*22.1,4.9,9.45,20.2,33.5,ink.digit[10])
    for(let i=0;i<boostCount;i++) stamp(print,luminous,60.8+3.85*i,-19.1,9.45,2.85,5.4,ink.diode[0])
    for(let i=0;i<shiftCount;i++) stamp(print,luminous,56+10.4*i,34.6,9.45,8.6,3.6,ink.diode[0])
    stamp(print,luminous,117.3,-.6,9.45,20.6,9.1,ink.units[0])
    stamp(print,luminous,117,13.9,9.45,21.2,9.8,ink.warning[0])
  })
  const faces=print.mesh(frame,mask,'Ibis / amber and VFD','ink')
  const uv=faces.geometry.getAttribute('uv') as BufferAttribute
  function set(slot:number,art:typeof ink.face) {
    for(let j=0;j<4;j++) uv.setXY(first+4*slot+j,...art(j%2,j>>1))
  }

  let lastGear=-1, lastSpeed=-1, lastBoost=-1, lastShift=-1, load=0
  let lastUnits=-1, lastHot=-1, lastDemand=0
  function update(dt:number,state:CockpitState) {
    tune(uv,state)
    const {rpm,throttle,gear,boost}=state
    needle.rotation.z=-sweep(rpm)
    const units=state.units?1:0, hot=state.hot?1:0
    const speed=Math.max(0,Math.min(999,Math.round(state.speed*(units ? 2.23694 : 3.6))))
    // A pair of small turbos make boost under load before overboost opens.
    // The bypass vents at a shift, with a faster decay than spool-up.
    const demand=.94*throttle*Math.max(0,Math.min(1,(rpm-1800)/3000))+.53*boost-.5*(1-throttle)*(1-boost)
    if(lastGear<0 || (dt===0 && (gear!==lastGear || demand!==lastDemand))) load=demand
    else if(lastGear!==gear) load*=.56
    lastDemand=demand
    load+=(demand-load)*(1-Math.exp(-dt*(load>demand?11:22)))
    const pressure=Math.round((load+.5)*(boostCount-1)*.5)+1
    const lamps=Math.max(0,Math.min(shiftCount,Math.floor((rpm-5000)/375)))
    if(gear===lastGear&&speed===lastSpeed&&pressure===lastBoost&&lamps===lastShift&&units===lastUnits&&hot===lastHot) return
    if(units!==lastUnits) set(unitSlot,ink.units[units])
    if(hot!==lastHot) set(unitSlot+1,ink.warning[hot])
    if(gear!==lastGear) set(0,ink.gear[gear]??ink.gear[0])
    if(speed!==lastSpeed){
      set(1,ink.digit[speed>=100?Math.floor(speed/100):10])
      set(2,ink.digit[speed>=10?Math.floor(speed/10)%10:10])
      set(3,ink.digit[speed%10])
    }
    if(pressure!==lastBoost) {
      for(let i=0;i<boostCount;i++) set(4+i,ink.diode[i>=pressure?0:i<11?1:i<15?2:3])
    }
    if(lamps!==lastShift) {
      for(let i=0;i<shiftCount;i++) set(4+boostCount+i,ink.diode[i>=lamps?0:i<4?2:3])
    }
    lastUnits=units
    lastHot=hot
    lastGear=gear
    lastSpeed=speed
    lastBoost=pressure
    lastShift=lamps
    uploadInk(uv,first,first+(unitSlot+2)*4)
  }
  return {update,dispose(){mask.dispose();hot.dispose();map.dispose()}}
}
