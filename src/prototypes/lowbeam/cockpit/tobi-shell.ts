import { TOBI_BODY } from '../cars/tobi-spec'
import { cowl, ends, shelf } from '../cars/tobi-panels'
import { bell, step } from '../cars/loft'
import { abs, felt, gloss, hide, rubber, satin, shadow, vinyl } from './finishes'
import { lerp, mix, Parts, tau, type Finish, type Pair, type Point } from './geometry'
import { centreMirror } from './mirror-fit'

// The seat slides 60 mm back and drops one notch. Keep the world camera at
// TOBI_BODY.cockpit so the exterior road projection is independent of the trim.
const { eye, width, height } = TOBI_BODY
export const tobiEye = { x: eye.x, y: eye.y - .022, z: eye.z + .06 }
const centre = -1000 * tobiEye.x
const crown = 1000 * (height - tobiEye.y)
const half = width * 500
export const piping: Finish = [0xce3424, .47, .62, .36]
export const plaid: Finish = [0x6c6665, .96, .16, 3]
export const ash: Finish = [0x48484b, .57, .41, .61]
const lacquer: Finish = [0x88888c, .21, 1.18, -.033]
const seal: Finish = [0x222327, .7, .28, .42]
const cloth: Finish = [0x464448, .86, .23, 1.24]
const bolster: Finish = [0x393e4d, .94, .21, 1.26]

// Four circular shoulders and four straight sides. Sharing this contour
// between a casting and its lens keeps square corners seated at oblique angles.
export function rectangle(u: number, w: number, h: number, r: number): Pair {
  const k = (u * 4) % 4, q = Math.floor(k), t = (k - q) * 2
  const a = (q + Math.min(1, t)) * tau / 4
  const x = q === 0 || q === 3 ? 1 : -1, y = q < 2 ? 1 : -1
  const straight = Math.max(0, t - 1)
  return [x * (w-r) * (q%2 ? 1 : 1-2*straight) + r*Math.cos(a),
    y * (h-r) * (q%2 ? 1-2*straight : 1) + r*Math.sin(a)]
}

// Only the front of each bucket can enter this camera. Match the bolsters,
// weave and inset piping on the seats seen through the exterior windows.
function cushion(body:Parts,side:number) {
  const x = centre + side * 310
  const profile:Pair[] = [[145,-656],[18,-645],[-132,-628],[-235,-613],
    [-291,-606],[-312,-617],[-319,-642],[-303,-697]]
  const n=profile.length-1, seam=.612
  const point=(q:number,v:number):Point=>{
    const [z,y]=profile[Math.round(n*v)]
    const rim=56*bell((Math.abs(q)-.829)/.134)-27*q**16
    return [x+q*(212-8*v**5),y+rim*step(1,.594,v),z+14*q**6*v]
  }
  const shade=(_:number,v:number)=>.58+.34*Math.sin(v*Math.PI)-.28*v**6
  body.skin(8,n,plaid,(u,v)=>point((2*u-1)*seam,v),undefined,shade)
  for (const s of [-1,1]) {
    body.skin(6,n,bolster,(u,v)=>point(s*lerp(seam,1,u),v),undefined,
      (u,v)=>shade(u,v)*(.59+.38*Math.sin(Math.PI*u)))
    body.rail(piping,t=>point(s*seam,t),1.48,n,4)
  }
  body.at([x-side*221,-605,7],[-1.49,0,-side*.08],()=>{
    body.block(abs,[0,0,-13],[36,51,33],3)
    body.block(piping,[0,11,4],[29,14,6],1.8)
  })
}

function greenhouse(body: Parts) {
  for (const side of [-1, 1]) {
    // The stamped post is narrow at the driver's horizon. Separate inner
    // fleece, rubber channel, painted return and outer door weatherstrip.
    const pillar = (t: number, x: number, y: number): Point => {
      const s = Math.sin(t * Math.PI), w = 1.29 - .54*s
      return [centre + side * (742 - 161*t + 6*s + x*w),
        -337 + (crown + 292)*t + 5*s + y*w, -850 + 554*t - .79*y*w]
    }
    const cross: Pair[] = [[-34,7],[-33,-6],[-26,-16],[-17,-19],[20,-19],[28,-16],
      [32,-10],[33,5],[26,14],[-25,13],[-34,7]]
    body.skin(10,12,cloth,(u,v)=>pillar(v,...cross[Math.round(u*10)]),
      undefined,(u,v)=>(.47+.47*Math.sin(u*Math.PI))*(1-.58*v**6))
    for (const [x,y,r,f] of [
      [-34,8,6.8,gloss],[-33,-4,2.6,seal],[-23,-16,1.55,hide],
      [34,3,7.7,lacquer],[33,-5,5.8,rubber],[28,-14,2.9,abs],[23,-18,1.3,seal],
    ] as const) body.rail(f,t=>pillar(t,x,y),r,12)

    // A tall, flat door with a visible painted gutter between two seals.
    const sill = (t: number, x: number, y: number): Point =>
      [centre + side*(746+25*t-13*t*t+x), -334+28*t+y, -847+955*t]
    const belt: Pair[] = [[30,-176],[20,0],[15,7],[6,10],[-14,12],[-48,12],[-60,9],
      [-67,1],[-68,-30],[-65,-36],[-59,-39],[-60,-43],[-69,-46],[-74,-51],[-78,-174],[-68,-391]]
    body.skin(belt.length-1,8,hide,(u,v)=>sill(v,...belt[Math.round(u*(belt.length-1))]),
      undefined,u=>u>.55 && u<.81 ? .24 : .84)
    body.rail(lacquer,t=>sill(t,13,7),5.4,9)
    body.rail(gloss,t=>sill(t,4,12),5.2,9)
    body.rail(seal,t=>sill(t,-4,10),4,9)
    body.rail(abs,t=>sill(t,-56,11),1.7,9)
    body.rail(shadow,t=>sill(t,-65,-40),4,9)
    body.rail(piping,t=>sill(t,-68,-39),1.5,9)
    body.skin(9,4,plaid,(u,v)=>sill(u,-75-8*v-5*Math.sin(v*Math.PI),-51-126*v),
      undefined,(_,v)=>.26+.56*Math.sin(v*Math.PI))
    body.rail(ash,t=>sill(t,-75,-53),1.7,9)
    body.at(sill(.616,-88,-107),[0,-side*tau/4,0],()=>{
      body.block(abs,[0,0,-3],[144,53,13],5)
      body.block(shadow,[0,0,3],[134,44,3],4)
      body.block(satin,[-side*15,5,7],[88,12,7],3)
      body.block(ash,[-side*55,4,9],[13,21,7],1.6)
      body.block(piping,[side*49,5,6],[13,6,3])
    })
    cushion(body,side)
  }
  const roof = (x: number, z: number, h: number): Point => {
    const q = (x-centre)/600
    return [x,crown+h-16*q*q-14*q**6,z+47*q*q]
  }
  const beam: Pair[] = [[-391,12],[-391,-26],[-385,-37],[-378,-42],[-336,-44],
    [-324,-41],[-318,-34],[-305,-33],[-297,-37],[-248,-41],[34,-37]]
  body.skin(28,beam.length-1,felt,(u,v)=>roof(centre+lerp(-616,616,u),...beam[Math.round(v*(beam.length-1))]),
    undefined,(_,v)=>.2+.37*(1-v))
  for (const [z,y,r,f] of [[-391,-34,6.5,gloss],[-379,-42,3.6,seal],[-316,-35,2,abs]] as const)
    body.rail(f,t=>roof(centre+lerp(-614,614,t),z,y),r,28)
  for (const side of [-1,1]) {
    body.rail(felt,t=>roof(centre+side*575,-360+t*476,-27),30,9,10)
    body.rail(rubber,t=>roof(centre+side*552,-342+t*466,-38),2.9,9)
    const pivot:Point = [centre+side*319,crown-37,-242]
    body.at(pivot,[1.47,0,-side*.047],()=>{
      body.block(cloth,[0,0,0],[421,152,17],13,5)
      body.block(felt,[0,0,8],[405,139,4],9,1.9)
      body.block(abs,[side*171,-66,7],[46,19,15],6,3)
      body.rod(ash,[-178,-65,3],[178,-65,3],4.3,4.3,9)
      body.block(seal,[-side*169,-65,7],[17,19,13],4,2)
    })
  }
  body.quad(shadow,[-1100,-693,-818],[478,-693,-818],[478,-693,145],[-1100,-693,145])
  body.quad(seal,[-1100,-700,-745],[478,-700,-745],[478,-441,-745],[-1100,-441,-745])
}

function bonnet(body: Parts) {
  // Shallow bonnet with crisp wing folds and a soft central crown. This is
  // the skin visible through the sweep of glass above the scuttle.
  function lid(q: number, z: number, lift = 0): Point {
    const [x,y] = shelf(q,z)
    const fold = .013*bell((Math.abs(q)-.694)/.08)*step(ends[0],ends[0]+.206,z)
    return [(x-tobiEye.x)*1000,(y+fold-tobiEye.y)*1000+lift,(z-tobiEye.z)*1000]
  }
  body.skin(44,12,lacquer,(u,v)=>lid(u*2-1,lerp(cowl,ends[0],v)),undefined,(_,v)=>.59+.4*v**.4)
  for (const s of [-1,1]) {
    body.rail(gloss,t=>lid(s*.836,lerp(cowl,ends[0],t),1.7),2.7,14,5)
    const [x,y,z]=lid(s*.46,-.929)
    body.block(rubber,[x,y+2,z],[18,8,21],3,2)
  }
  // The rear of the offset charge-air scoop, 44 mm high at the inlet.
  function scoop(u:number,v:number,h=44) {
    const x=2*u-1
    return lid(.258+.207*x,lerp(-1.439,-.941,v),h*(1-.11*x*x)*step(1,.056,v)+1.4)
  }
  body.skin(14,9,lacquer,scoop)
  for (const s of [0,1]) body.skin(1,9,lacquer,(u,v)=>scoop(s,v,44*u),undefined,u=>.46+.38*u)
  body.rail(abs,t=>scoop(t,0),3.4,12,6)
  const base = (q: number, h = 0): Point =>
    [centre+751*q,-330+10*q*q+h,-917+89*q*q]
  body.skin(32,2,seal,(u,v)=>mix(base(2*u-1,3),lid(2*u-1,cowl,3),v))
  body.skin(32,1,seal,(u,v)=>mix(base(2*u-1,3),base(2*u-1,-92),v))
  body.rail(gloss,t=>base(2*t-1,4),9,32)
  body.rail(rubber,t=>base(2*t-1,9),3,32)
  // Two overlapping parked blades with folded steel links. Their ends
  // follow the curved seal instead of crossing the bonnet on either side.
  body.last(() => {
    for (const [lo,hi] of [[-.91,-.092],[-.117,.805]]) {
      const blade=(t:number,h=0):Point=>{
        const [x,y,z]=base(lerp(lo,hi,t),24+h)
        return [x,y+13*(1-t)**2-7*t,z-8*t]
      }
      body.rail(shadow,t=>blade(t),4,17)
      body.rail(satin,t=>blade(t,3.3),1.3,17,5)
      body.rail(seal,t=>blade(t,-3.8),2.2,17,5)
      for (const t of [.055,.275,.506,.726]) {
        body.rod(abs,blade(t,3),blade(t+.105,10),2.65)
        body.rod(abs,blade(t+.105,10),blade(t+.21,3),2.65)
      }
      body.rod(gloss,base(hi+.08),blade(.82,6),8.5,6.8,9)
      body.rod(rubber,blade(.82,6),blade(.49,13),6.5,4.4,8)
      body.block(abs,blade(.49,10),[30,16,21],4,2)
    }
  })
}

function dash(body: Parts) {
  // The dash is a single upholstered moulding with a recessed shelf, an
  // undercut on the waist and a deep cut behind the instrument cassette.
  const mould: Pair[] = [[-937,-335],[-873,-306],[-773,-278],[-742,-274],[-641,-265],[-613,-266],
    [-600,-270],[-594,-278],[-593,-286],[-593,-352],[-597,-358],[-606,-362],[-622,-363],
    [-622,-373],[-605,-375],[-599,-382],[-598,-402],[-612,-472],[-629,-530],[-644,-659]]
  const across=(t:number)=>centre+lerp(-759,759,t)
  function shape(x:number,i:number):Point {
    const [z,y] = mould[i]
    const k = (x-centre)/757
    const recess = Math.max(0,Math.min(1,(226-Math.abs(x))/53))
    const shelf = Math.max(0,Math.min(1,(147-Math.abs(x+335))/54))
    const cut = Math.min(1,Math.max(0,(i-1)/4))
    return [x,y-24*k**6-13*recess*cut,z+56*k*k+66*k**6-(149*recess+65*shelf)*cut]
  }
  const n=mould.length-1
  body.skin(58,n,vinyl,(u,v)=>shape(across(u),Math.round(v*n)),undefined,(u,v)=>{
    const x=across(u),i=Math.round(v*n)
    const inset=Math.max(Math.exp(-((x/233)**6)),Math.exp(-(((x+333)/135)**6)))
    const shade = i===12 || i===13 ? .12 : i===0 ? .29 : i>13 ? .51 : .93
    return shade*(1-.72*inset*Math.min(1,i/4))
  })
  for (const [i,r,f] of [[5,1.55,hide],[8,1.2,abs],[11,2,gloss],[12,5.5,shadow],[14,1.65,piping]] as const)
    body.rail(f,t=>shape(across(t),i),r,58)
  for (const [lo,hi] of [[-929,-678],[-633,-435],[-377,-205],[177,321]]) {
    for (let i=0;i<4;i++) {
      body.rail(i===3?abs:shadow,t=>{
        const x=lerp(lo,hi,t)
        return mix(shape(x,1),shape(x,2),.49+.095*i)
      },2.5,11,5)
    }
  }
  // Matched speaker grilles follow the roll of the pad. The slots are
  // recessed between folded ribs, narrow enough to catch a passing lamp.
  for (const s of [-1,1]) {
    const speaker = (u:number,v:number,h:number):Point => {
      const x=centre+s*(606+55*u)
      const [,y,z]=mix(shape(x,2),shape(x,4),.5+.42*v)
      return [x,y+h,z]
    }
    const rim = (t:number,v:number):Point => {
      const [u,w] = rectangle(t,1,1,.16)
      return speaker(u*(1-.07*v),w*(1-.07*v),2.4+1.7*v)
    }
    body.skin(24,1,ash,rim,undefined,(_,v)=>.5+.37*v,true)
    body.skin(6,1,shadow,(u,v)=>speaker(1.89*u-.945,1.9*v-.95,2.7))
    for (let i=-5;i<=5;i++) {
      const span = .896-.034*(i/5)**6
      body.skin(5,2,abs,(u,v)=>speaker(span*(2*u-1),i*.164+.098*(v-.5),v===.5?4.5:3.1))
    }
  }
  body.at([-723,-383,-546],[-.094,.174,0],()=>{
    body.block(rubber,[0,-19,-47],[451,185,75],13,5)
    body.block(hide,[0,0,-26],[441,121,49],9,5)
    body.block(plaid,[0,1,-3],[432,104,11],8,3)
    body.block(gloss,[0,53,2],[433,6,7],2,1)
    body.block(piping,[0,54,5],[431,2.9,2],1)
    body.block(shadow,[16,15,3],[105,33,7],5,1)
    body.block(abs,[16,21,7],[96,16,13],4,2)
    body.turn(satin,[52,20,13],[[6,0],[5.5,1],[0,1]],18)
    body.block(shadow,[52,20,14.1],[6,1.5,1])
  })
}

function mirrors(body: Parts, lenses: Parts) {
  // Slightly tapered door shell and a nearly flat, clipped interior glass.
  function mirror(p:Point,a:Point,door:boolean) {
    function contour(u:number,w:number,h:number,d:number):Point {
      const [x,y]=rectangle(u,w,h,Math.min(w,h)*(door ? .34 : .24))
      return door ? [x+y*.071,y*(1-x*.0011)+x*.031,d] : [x,y-x*x*.000087,d]
    }
    body.at(p,a,()=>{
      function casing(f:Finish,profile:Point[]) {
        const n=profile.length-1
        body.skin(40,n,f,(u,v)=>contour(u,...profile[Math.round(v*n)]),undefined,(_,v)=>.49+.48*v,true)
      }
      if (door) {
        casing(ash,[[0,0,-79],[59,32,-76],[91,49,-59],[105,58,-28],[108,59,-5],[107,58,2],[104,56,4]])
        casing(gloss,[[105,56,3],[102,54,6],[97,49,6],[96,48,3],[96,48,-3],[0,0,-3]])
        casing(seal,[[106,58,-19],[108,59,-17],[108,59,-13],[106,58,-11]])
      } else {
        casing(abs,[[0,0,-24],[97,23,-21],[115,28,-16],[119,31,-9],[119,31,2],[118,30,4]])
        casing(gloss,[[118,30,3],[116,29,5],[113,26,5],[111,24,3],[110,24,-3],[0,0,-3]])
        body.block(rubber,[0,-32,-6],[32,11,17],2,1)
        body.block(abs,[0,-37,-3],[25,5,14],2,.8)
        for(let i=-2;i<=2;i++)body.rod(ash,[4*i,-38,4],[4*i,-33,4],.85)
      }
    })
    lenses.at(p,a,()=>{
      const w=door?96.5:111.5,h=door?48.5:24.5
      lenses.skin(40,3,gloss,(u,v)=>{
        const [x,y]=contour(u,w,h,0)
        return [x*v,y*v,1+(door?5.4:1.6)*(1-v*v)]
      }, (u,v)=>{
        const [x,y]=contour(u,w,h,0)
        return [(door ? 2.5 : .5)+v*x/w*(door ? .464 : .5),.5+v*y/h*(door ? .416 : .477)]
      })
    })
  }
  const p:Point=[centre+61,123,-434], a:Point=[.066,.243,-.019]
  const fit=centreMirror(body,lenses,p,a[1],()=>{
    body.block(abs,[centre+42,177,-364],[51,25,47],7,3)
    body.rod(rubber,[centre+42,177,-361],[centre+43,171,-474],9.7,7.3,10)
    body.rod(ash,[centre+43,171,-474],[centre+53,129,-449],8.2,11,10)
    mirror(p,a,false)
  })
  body.quad(seal,[422,-323,-813],[451,-315,-617],[448,-267,-630],[402,-181,-703])
  body.rod(rubber,[436,-295,-685],[522,-265,-736],29,21,10)
  body.rod(abs,[516,-268,-734],[565,-212,-735],22,19,10)
  mirror([centre+half+76,-190,-674],[-.047,-.31,.014],true)
  return fit
}

export function tobiShell(body: Parts, lenses: Parts) {
  greenhouse(body)
  bonnet(body)
  dash(body)
  return mirrors(body,lenses)
}

