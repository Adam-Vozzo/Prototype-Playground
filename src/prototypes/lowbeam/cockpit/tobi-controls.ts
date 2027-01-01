import type { Group, Material } from 'three'
import { abs, chrome, gloss, hide, rubber, satin, shadow } from './finishes'
import { lerp, Parts, signedPow, tau, type Finish, type Pair, type Point } from './geometry'
import type { CockpitState } from './index'
import { ash, piping, tobiEye } from './tobi-shell'

const leather: Finish = [0x404042,.57,.47,1.01]
const suede: Finish = [0x414045,.82,.32,1.44]
const thread: Finish = [0xd0492c,.73,.35,.79]
const spoke: Finish = [0x62646a,.42,.89,.24]
const ivory: Finish = [0xffe5b6,.35,.87,.17]
const zero: Point = [0,0,0]

function grip(wheel: Parts) {
  // 324 mm round rim. The cross-section grows inwards below each thumb.
  function surface(a:number, b:number, extra=0):Point {
    const x=Math.sin(a), y=Math.cos(a)
    const rest=Math.exp(-(((y-.28)*6.1)**2))
    const r=148 - rest*3 + (14+rest*3+extra)*signedPow(Math.cos(b),.87)
    return [r*x,r*y,rest*2+(16.8+rest*1.9+extra)*signedPow(Math.sin(b),.85)]
  }
  for(const [lo,hi,f] of [
    [-1.01,1.01,leather],[1.01,2.22,suede],[2.22,tau-2.22,leather],[tau-2.22,tau-1.01,suede],
  ] as const) {
    wheel.skin(Math.ceil((hi-lo)*20),16,f,(u,v)=>surface(lerp(lo,hi,u),v*tau),
      undefined,(_,v)=>1-.3*Math.exp(-(((v-.426)*16)**2)))
  }
  for(const a of [-2.22,-1.01,1.01,2.22]) {
    wheel.rail(shadow,t=>surface(a,t*tau,.01),1.28,16,5)
    wheel.rail(hide,t=>surface(a+.014,t*tau,.15),.71,16,4)
  }
  wheel.skin(6,16,piping,(u,v)=>surface(.162*(u-.5),v*tau,.55))
  for(const s of [-1,1]) wheel.rail(rubber,t=>surface(s*.082,t*tau,.56),.72,16,5)
  // The leather lips meet on the inside. A red stitch goes through one
  // lip and returns through the other, stopping at each spoke joint.
  for(const b of [2.49,2.84]) wheel.rail(hide,t=>surface(t*tau,b,.21),1.02,112,5)
  for(let i=0;i<120;i++) {
    const a=tau*i/120
    if(Math.abs(Math.cos(a)+.34)<.12 || Math.cos(a)<-.989)continue
    wheel.rod(thread,surface(a,2.49,.59),surface(a+.031,2.84,.71),.64,.56,4)
    wheel.rod(thread,surface(a+.031,2.84,.71),surface(a+.051,2.49,.59),.55,.49,4)
  }
}

function steering() {
  const wheel=new Parts()
  grip(wheel)
  wheel.turn(rubber,zero,[[30,-73],[36,-43],[37,-8],[36,1],[0,1]],36)
  for(let i=0;i<4;i++)wheel.turn(abs,[0,0,-36+6*i],[[36,0],[38,1],[38,3],[36,4]],28)
  // The three pressed spokes have real slots. Each station gives distance
  // from the boss, half-width of the arm and half-width of its cutout.
  const stock:Point[]=[[32,19,0],[45,17,0],[62,15,0],[65,14,4],[69,13.8,5.3],
    [107,12.9,5.3],[111,13.3,4],[114,14,0],[125,16,0],[133,21,0],[142,23,0]]
  const n=stock.length-1
  for(const angle of [-.359,Math.PI+.359,-tau/4]) wheel.at(zero,[0,0,angle],()=>{
    for(const s of [-1,1]) {
      const point=(i:number,v:number,d:number):Point=>{
        const [r,w,hole]=stock[i]
        return [r,s*lerp(hole,w,v),11.5-r*.088+d]
      }
      wheel.skin(n,2,spoke,(u,v)=>point(Math.round(u*n),v,.84*Math.sin(v*Math.PI)))
      wheel.skin(n,1,rubber,(u,v)=>point(Math.round(u*n),v,-5))
      wheel.skin(n,2,ash,(u,v)=>point(Math.round(u*n),1,-5*v))
      wheel.skin(5,2,abs,(u,v)=>point(2+Math.round(5*u),0,-5*v))
      wheel.rail(satin,t=>point(2+Math.round(5*t),0,.08),.71,5,5)
      wheel.rail(ash,t=>point(Math.round(n*t),1,-.3),1.1,n,5)
    }
    wheel.skin(5,12,hide,(u,v)=>{
      const a=tau*v
      return [119+28*u,(15.5+6.2*u)*Math.cos(a),2+(5+10*u)*Math.sin(a)]
    })
    wheel.rail(rubber,t=>[121,16*Math.cos(t*tau),2+6*Math.sin(t*tau)],1.1,12,5)
  })
  wheel.turn(spoke,zero,[[42,-7],[45,1],[45,8],[43,10],[29,10],[0,10]],48)
  for(let i=0;i<6;i++){
    const a=(i+.5)*tau/6, p:Point=[37*Math.cos(a),37*Math.sin(a),10]
    wheel.turn(shadow,p,[[4.9,0],[4.5,.7],[0,.7]],14)
    wheel.turn(satin,p,[[3.6,.6],[3.3,1.6],[2.2,1.6],[1.9,.92]],12)
    wheel.turn(abs,p,[[1.94,1],[0,1]],6)
  }
  wheel.turn(gloss,zero,[[31,8],[31.7,12],[30,15],[28,16],[0,16]],48)
  wheel.turn(piping,zero,[[28.5,15.2],[28.5,16.5],[27,17],[26.7,16]],48)
  wheel.turn(rubber,zero,[[27,15],[26.5,18],[24,21],[13,23],[0,23.5]],48)
  // Enamelled family kite, with a shallow fold down its centre.
  for(const s of [-1,1]) {
    wheel.quad(ivory,[0,-7,24],[s*17,9,23.3],[s*3,5.2,24.7],[0,5.8,25])
    wheel.rod(ivory,[0,-11.3,23.8],[s*12,1.4,24],1.01,.37,5)
  }
  return wheel
}

// The offset of the stick also leaves the frequency visible in fifth.
const gate:Point=[-319,-442,-438]

function selector(body:Parts) {
  body.at(gate,[-tau/4,0,0],()=>{
    body.block(hide,[0,12,-72],[193,368,147],23,9)
    body.block(abs,[0,3,-5],[162,183,25],11,4)
    body.block(satin,[0,3,7],[141,165,4],9,2)
    body.block(rubber,[0,3,9],[135,159,5],8,2)
    // Pleated rubber gaiter, clamped to a rectangular plate. The moving
    // bell on the shaft overlaps its opening through the complete H gate.
    const folds:Pair[]=[[66,10],[64,15],[51,18],[56,22],[55,24],[43,28],[49,31],
      [48,34],[36,36],[42,40],[41,42],[26,46],[29,49],[27,51],[19,51]]
    body.skin(36,folds.length-1,rubber,(u,v)=>{
      const [r,z]=folds[Math.round(v*(folds.length-1))]
      const a=u*tau, round=.29+.65*v
      return [r*signedPow(Math.cos(a),round),(r+10*(1-v))*signedPow(Math.sin(a),round)+3*(1-v),z]
    },undefined,(_,v)=>.4+.49*Math.sin(v*4.5*tau)**2,true)
  })
  const stick = new Parts()
  stick.at(zero,[-tau/4,0,0],()=>{
    stick.turn(rubber,zero,[[32,39],[32,46],[27,52],[17,57],[15,60],[10,61]],30)
    stick.turn(abs,zero,[[13,58],[13,66],[10,68],[0,68]],26)
    stick.turn(satin,zero,[[8,64],[8,131],[11,132],[12,143],[11,158]],24)
    stick.turn(chrome,zero,[[12,132],[13,134],[13,137],[12,138]],24)
    stick.turn(piping,zero,[[12,138],[12.4,140],[12.4,143],[12,144]],24)
    stick.turn(abs,zero,[[12,144],[14,146],[15,164]],24)
  })
  stick.at([0,177,0],[-1.11,.25,0],()=>{
    stick.turn(ivory,zero,[[0,-30],[13,-28],[20,-22],[26,-13],[28,-4],[28,6],[25,14],
      [20,20],[16,22],[0,22]],36)
    stick.turn(gloss,zero,[[17,21],[16.7,22.5],[15.8,23],[0,23]],36)
    const pattern = (f:Finish,x:number,y:number,points:Pair[])=>{
      for(let i=1;i<points.length;i++) {
        const p=points[i-1],q=points[i]
        stick.rod(f,[x+p[0],y+p[1],23.3],[x+q[0],y+q[1],23.3],.44,.44,5)
      }
    }
    // White H pattern, five forward positions and an engraved red R.
    const letters:Pair[][]=[
      [[-1,1],[0,2],[0,-2]], [[-1.3,2],[1.3,2],[1.3,0],[-1.3,0],[-1.3,-2],[1.3,-2]],
      [[-1.3,2],[1.3,2],[1.3,0],[0,0],[1.3,0],[1.3,-2],[-1.3,-2]],
      [[-1.3,2],[-1.3,0],[1.3,0],[1.3,2],[1.3,-2]],
      [[1.3,2],[-1.3,2],[-1.3,0],[1.3,0],[1.3,-2],[-1.3,-2]],
      [[-1.3,-2],[-1.3,2],[1.3,2],[1.3,0],[-1.3,0],[1.3,-2]],
    ]
    pattern(ivory,0,0,[[-8,0],[8,0]])
    for(let i=0;i<6;i++) {
      const x=(Math.floor(i/2)-1)*8
      if(i%2===0)pattern(ivory,x,0,[[0,-5],[0,5]])
      pattern(i===5?piping:ivory,x,i%2===0?8.4:-8.4,letters[i])
    }
  })
  return stick
}

function ease(value:number) {
  const t=Math.min(1,Math.max(0,value))
  return t*t*(3-2*t)
}

export function tobiControls(frame:Group,body:Parts,material:Material) {
  const wheel=steering().mesh(frame,material,'Tobi / 324 mm wheel')
  wheel.position.set(.31-tobiEye.x,.871-tobiEye.y,-.523-tobiEye.z)
  wheel.rotation.x=-.359
  const lever=selector(body).mesh(frame,material,'Tobi / five-speed selector')
  lever.position.set(...gate).multiplyScalar(.001)
  let gear=-1, time=1, across=0, along=0, fromX=0, fromZ=0, x=0, z=0
  return (dt:number,state:CockpitState)=>{
    // Quick response around centre. The last part of the travel tapers
    // towards 74° to keep the two upper spokes clear of the central strip.
    const s=state.steer
    wheel.rotation.z=-s*(1.73-.44*s*s)
    if(gear!==state.gear) {
      time=gear<0||!dt?1:0
      gear=state.gear
      fromX=x
      fromZ=z
      across=gear ? .159*(Math.floor((gear-1)/2)-1) : 0
      along=gear?(gear%2?-.158:.158):0
    }
    // Unload the current gate before crossing the detent. Start interrupted
    // shifts from the actual shaft angle, and hold it exactly when paused.
    time=Math.min(1,time+dt)
    x=lerp(fromX,across,ease((time-.042)/.056))
    z=fromZ*(1-ease(time/.043))+along*ease((time-.097)/.051)
    const tail=Math.max(0,time-.148)
    z+=along*.14*Math.sin(94*tail)*Math.exp(-32*tail)
    lever.rotation.set(z,0,-x,'ZXY')
  }
}

