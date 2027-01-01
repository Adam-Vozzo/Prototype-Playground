import type { Group, Material } from 'three'
import { handwheel } from '../cars/wheel-input'
import { abs, chrome, gloss, hide, rubber, satin, shadow } from './finishes'
import { Parts, lerp, signedPow, tau, type Finish, type Pair, type Point } from './geometry'
import { saddle } from './ibis-shell'
import type { CockpitState } from './index'

const thread: Finish = [0xd67247,.69,.53,.81]
const pearl: Finish = [0xf4e1bc,.45,.59,.38]
const gold: Finish = [0xf4b565,.25,1.38,.09]
const spoke: Finish = [0x55515a,.31,.82,.21]
const grip: Finish = [0x373237,.51,.51,1.72]
const zero: Point = [0,0,0]

function rim(wheel: Parts) {
  // Softer oval at twelve, thick knuckles under each thumb, short flat chord
  // across the bottom. Keep the welt inside the grip as its section changes.
  function arc(a: number,b: number,offset = 0): Point {
    const x = Math.sin(a), y = Math.cos(a)
    const rest = Math.exp(-(((y-.32)*5.7)**2))
    const flat = Math.max(0,-y-.776)
    const swell = 1.1*x*x + rest*5
    const r = 155-swell + (15.5 + swell + offset)*signedPow(Math.cos(b),.88)
    return [r*x,r*y+flat*flat*175,(17.6+rest*3+offset)*signedPow(Math.sin(b),.9)+4*rest]
  }
  for (const [a,b,f] of [
    [-.949,.949,hide],[.949,2.272,grip],[2.272,tau-2.272,hide],[tau-2.272,tau-.949,grip],
  ] as const) {
    wheel.skin(Math.round(22*(b-a)),18,f,(u,v)=>arc(lerp(a,b,u),tau*v),
      undefined,(_,v)=>.97-.31*Math.exp(-(((v-.432)*16)**2)))
  }
  for (const a of [-2.272,-.949,.949,2.272]) {
    wheel.rail(shadow,t=>arc(a,t*tau,.35),1.37,18,5)
    wheel.rail(saddle,t=>arc(a-.011,t*tau,.29),.73,18,4)
  }
  wheel.skin(8,18,saddle,(u,v)=>arc((u-.5)*.14,v*tau,.46))
  for (const side of [-1,1]) {
    wheel.skin(3,18,pearl,(u,v)=>arc(side*(.036+.021*u),v*tau,.69))
  }
  for (const t of [2.48,2.84]) wheel.rail(rubber,u=>arc(u*tau,t,.2),.83,128,4)
  for (let i=0; i<136; i++) {
    const a = tau*i/136, y = Math.cos(a)
    if (Math.abs(y+.244)<.176||y<-.967) continue
    wheel.rod(thread,arc(a,2.48,.66),arc(a+.024,2.84,.66),.53,.53,4)
    wheel.rod(thread,arc(a+.024,2.84,.66),arc(a+.046,2.48,.66),.49,.49,4)
  }
}

function steering() {
  const wheel = new Parts()
  rim(wheel)
  wheel.turn(rubber,zero,[[37,-61],[43,-46],[44,-8],[48,1],[0,1]],36)
  wheel.turn(gloss,zero,[[42,-26],[45,-23],[44,-19],[42,-18]],36)
  for (const s of [-1,1]) {
    // Wrap the leather around the root of each spoke. The top edges are cut
    // low so that even the small pressure scale clears the wheel at rest.
    const arm = (u:number,v:number,z:number):Point=>{
      const half = 13+14*(1-u)**3+12*u**5
      return [s*(32+118*u),-16-22*u+(2*v-1)*half,z+15-14*u+4*u**7]
    }
    wheel.skin(18,4,hide,(u,v)=>arm(u,v,4*Math.sin(v*Math.PI)),undefined,u=>.69+.25*u)
    for (const edge of [0,1]) {
      wheel.skin(18,3,hide,(u,v)=>{
        const p=arm(u,edge,-22*v)
        p[1]+=(edge?1:-1)*2.5*Math.sin(v*Math.PI)
        return p
      })
    }
    wheel.skin(14,2,spoke,(u,v)=>arm(.1+.8*u,.23+(.31+.16*u)*v,4.6+Math.sin(v*Math.PI)))
    wheel.rail(satin,t=>arm(.16+.72*t,.23,4.9),.97,16,5)
    wheel.at([s*93,-26,14],[0,s*.13,-s*.12],()=>{
      wheel.block(gloss,zero,[47,20,6],8,3)
      wheel.block(abs,[0,0,3],[43,17,5],7,2)
      for (let i=-1; i<=1; i++) wheel.rod(satin,[i*4-1,-3,5.4],[i*4+1,3,5.4],.5,.5,4)
    })
    // Split lower spoke with a small open throat.
    wheel.at([s*29,-101,-2],[.11,.01,s*.15],()=>{
      wheel.block(hide,zero,[30,112,22],14,9)
      wheel.block(spoke,[0,8,11],[13,89,3],6,1)
      wheel.block(gloss,[0,8,13],[6,77,1],2)
    })
  }
  const pad = (f:Finish,rings:Point[])=>{
    const n=rings.length-1
    wheel.skin(48,n,f,(u,v)=>{
      const [w,h,d]=rings[Math.round(v*n)]
      const x=signedPow(Math.cos(u*tau),.66),y=signedPow(Math.sin(u*tau),.66)
      return [w*x*(1+y*.19),y*h-11-x*x*h*.10,d-x*x*w*.046]
    },undefined,undefined,true)
  }
  pad(gloss,[[48,41,-16],[58,45,7],[58,46,13],[55,43,17],[0,0,19]])
  pad(hide,[[55,43,16],[55.5,43,20],[53.5,42,25],[49,38,29],[33,29,32],[0,0,34]])
  // Gold folded wing, the family mark, set into a satin surround.
  wheel.at([0,-4,0],zero,()=>{
    wheel.turn(shadow,[0,4,31],[[23,0],[22,3],[0,3]],40)
    wheel.turn(spoke,[0,4,34],[[21,0],[20,1],[19,1],[18,.5],[0,.5]],40)
    wheel.turn(gloss,[0,4,34],[[18,.4],[17,1],[0,1.55]],40)
    for (const s of [-1,1]) {
      wheel.quad(gold,[0,-3,36],[16*s,10,36],[0,6.5,37],[0,6.5,37])
      wheel.rod(pearl,[0,6.7,37.1],[s*16,10,36],.66,.21,5)
      wheel.rod(gold,[0,-6,35.9],[s*12,3.8,35.9],.74,.4,5)
    }
  })
  return wheel
}

const gate: Point = [-314,-418,-430]
function selector(body: Parts) {
  body.at(gate,[-Math.PI/2,0,0],()=>{
    body.block(saddle,[0,-39,-75],[242,408,144],45,21)
    body.block(gloss,[0,-25,-8],[201,264,24],32,8)
    body.block(spoke,[0,-7,5],[159,166,11],24,4)
    body.block(rubber,[0,-7,10],[146,156,8],24,3)
    // Leather gathers into two broad folds over the plate. The bottom
    // seam stays square with the bezel while the upper fold becomes round.
    const pleats: Pair[] = [[73,12],[69,16],[62,20],[53,21],[50,19],[47,20],[45,25],
      [42,30],[38,33],[32,33],[30,32],[27,34],[25,38],[22,43],[19,45],[15,41]]
    const boot=(u:number,v:number):Point=>{
      const a=tau*u
      const [r,z]=pleats[Math.round(v*(pleats.length-1))]
      const fold=Math.sin(Math.PI*v)
      const ripple=fold*(Math.sin(6*a+v*2)*2.5+Math.cos(9*a-v)*1.3+Math.cos(3*a+1.2)*2.2)
      const square=.49+.49*v
      return [(r+ripple)*signedPow(Math.cos(a),square),
        (r+4*(1-v)+ripple)*signedPow(Math.sin(a),square)-7*(1-v),z+ripple*.88]
    }
    const n=pleats.length-1
    body.skin(56,n,hide,boot,undefined,(_,v)=>.31+.56*(.5+.5*Math.sin(v*5*tau*.5)),true)
    for (const s of [-1,1]) body.rail(saddle,v=>boot(.712+s*.008,v),.72,n,5)
  })
  const stick = new Parts()
  stick.at(zero,[-Math.PI/2,0,0],()=>{
    // A separate cuff rocks with the shaft, tucking inside the folds at
    // the ends of the gate. It shares the shift knob's moving batch.
    stick.turn(hide,zero,[[31,27],[30,34],[28,39],[25,44],[19,50],[14,55],[11,58],[8,58]],36)
    stick.turn(gloss,zero,[[11,56],[11.6,58],[11.2,61],[8,62]],32)
    stick.turn(satin,zero,[[8,4],[8,112],[10,114],[10,129],[12,131]],24)
    stick.turn(gloss,zero,[[10,117],[13,121],[14,151],[20,155]],32)
    stick.turn(chrome,zero,[[13,134],[15,136],[15,142],[14,144]],32)
    stick.turn(saddle,zero,[[14,142],[16,144],[16,147],[14,149]],32)
  })
  stick.at([0,173,0],[-Math.PI/2+.335,0,0],()=>{
    stick.turn(hide,zero,[[0,-35],[15,-32],[21,-25],[27,-16],[30,-6],[30,4],
      [28.4,12],[25,18],[21,21],[0,21]],44)
    stick.turn(gloss,zero,[[24,18],[23.2,21],[21,22.5],[0,22.5]],44)
    stick.turn(chrome,zero,[[21,22],[20,23.3],[19,23.5],[18.4,22.8]],44)
    stick.turn(abs,zero,[[18.8,22.4],[18.2,23.3],[0,23.3]],44)
    stick.rod(gold,[-9,0,23.45],[9,0,23.45],.68,.68,6)
    // Engraved six-speed pattern in the cap. Single metal strokes stay
    // registered to the lever without a separate moving decal draw.
    const digits = ['bc','abdeg','abcdg','bcfg','acdfg','acdefg']
    const strokes: [number,number,number,number][] = [[-1.6,2.4,1.6,2.4],[1.6,2.4,1.6,0],[1.6,0,1.6,-2.4],
      [1.6,-2.4,-1.6,-2.4],[-1.6,-2.4,-1.6,0],[-1.6,0,-1.6,2.4],[-1.6,0,1.6,0]]
    for (let i=0;i<6;i++) {
      const x=9*(Math.floor(i/2)-1), y=i%2===0?10:-10
      if (y>0) stick.rod(gold,[x,-6,23.45],[x,6,23.45],.68,.68,6)
      for (const c of digits[i]) {
        const [a,b,d,e] = strokes[c.charCodeAt(0)-97]
        stick.rod(pearl,[x+a,y+b,23.56],[x+d,y+e,23.56],.42,.42,4)
      }
    }
  })
  return stick
}

function smooth(t:number) {
  t = Math.max(0, Math.min(t,1))
  return t*t*(3-2*t)
}

export function ibisControls(frame:Group, body:Parts, material:Material) {
  const wheel = steering().mesh(frame,material,'Ibis / 342 mm wheel')
  wheel.position.set(0,-.274,-.468)
  wheel.rotation.x = -.31
  const lever = selector(body).mesh(frame,material,'Ibis / short throw selector')
  lever.position.set(...gate).multiplyScalar(.001)
  let gear = -1, time = 1, x = 0, z = 0, x0 = 0, z0 = 0, lateral = 0, fore = 0
  function update(dt:number,state:CockpitState) {
    wheel.rotation.z = -handwheel(1,state.steer,state.speed)
    if (gear !== state.gear) {
      x0=x
      z0=z
      time=gear===-1 || dt===0 ? 1 : 0
      gear=state.gear
      lateral = gear ? .149*(Math.floor((gear-1)/2)-1) : 0
      fore = gear ? (gear%2 ? -.135 : .135) : 0
    }
    // Three movements through the H. Restart from the actual shaft angles
    // if a second change interrupts the return. The detent takes up the lash.
    time = Math.min(1,time+dt)
    x = lerp(x0,lateral,smooth((time-.043)/.058))
    z = z0*(1-smooth(time/.047)) + fore*smooth((time-.097)/.05)
    const settle = Math.max(0,time-.147)
    z += .115*fore*Math.sin(85*settle)*Math.exp(-29*settle)
    lever.rotation.set(z,0,-x,'ZXY')
  }
  return update
}
