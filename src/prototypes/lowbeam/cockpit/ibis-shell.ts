import { deck } from '../cars/ibis-panels'
import { IBIS_BODY, IBIS_HEAD, ibisRoofY } from '../cars/ibis-spec'
import { abs, felt, gloss, hide, rubber, satin, shadow } from './finishes'
import { lerp, mix, Parts, signedPow, tau, type Finish, type Pair, type Point } from './geometry'
import { centreMirror } from './mirror-fit'
import { binding, demister } from './dash-trim'

const eye = IBIS_BODY.eye
const centre = -1000 * eye.x
const crown = 1000 * (ibisRoofY(0,0) - eye.y)
const halfWidth = IBIS_BODY.width * 500
const ink: Finish = [0x141821,.33,.7,.16]
const gasket: Finish = [0x26272d,.67,.21,.37]
const alcantara: Finish = [0x353440,.89,.26,1.28]
const welt: Finish = [0x9a5341,.63,.58,.64]
export const saddle: Finish = [0x6c342f,.56,.48,.83]
// Negative grain flags the painted skin for the lacquer uniform in finishes.ts.
const lacquer: Finish = [0xb8b8bc,.23,1.45,-.035]

function glasshouse(body: Parts) {
  // A tapered extrusion on each side of the canopy. The pillar rolls inwards
  // under the header and widens out again where the two seals meet the cowl.
  for (const s of [-1, 1]) {
    const post = (t: number, a: number, b: number): Point => {
      const bulge = Math.sin(t * Math.PI)
      const w = 1.45 - .58 * bulge
      return [centre + s * (811 - 188 * t + 9 * bulge + a * w),
        -303 + (crown + 299) * t + 18 * bulge + b * w, -1022 + 746 * t - .53 * b]
    }
    const ring: Pair[] = [[-34,5],[-35,-6],[-29,-17],[-14,-24],[9,-26],[20,-22],
      [28,-13],[31,0],[28,12],[15,18],[-27,15],[-34,5]]
    body.skin(ring.length-1, 18, alcantara, (u,v) => post(v,...ring[Math.round(u*(ring.length-1))]),
      undefined, (u,v) => (.58 + .34 * Math.sin(u*Math.PI)) * (1-.51*v**5))
    for (const [x,y,r,f] of [
      [-36,9,6.8,ink],[-33,-6,2.6,rubber],[-18,-22,1.6,hide],
      [34,3,9.2,gloss],[29,-10,5.6,gasket],[21,-21,1.6,abs],
    ] as const) body.rail(f,t=>post(t,x,y),r,18)

    // The beltline meets the outside of the coaming, then rises to the shoulder.
    const belt = (t: number, a: number, h: number): Point => [
      centre + s*(811 - 40*t + a), -288 + 52*t + 29*t**3 + h, -1007 + 1070*t,
    ]
    const rim: Pair[] = [[36,-288],[26,-7],[23,9],[14,14],[-12,19],[-49,16],[-68,10],
      [-78,-5],[-79,-17],[-72,-23],[-63,-25],[-65,-27],[-78,-38],[-92,-57],[-102,-189],[-72,-514]]
    body.skin(rim.length-1, 12, hide, (u,v)=>belt(v,...rim[Math.round(u*(rim.length-1))]),
      undefined,u=>u>.54&&u<.81?.27:.74)
    body.rail(gloss,t=>belt(t,20,12),7,10)
    body.rail(gasket,t=>belt(t,12,16),3.4,10)
    body.rail(abs,t=>belt(t,-64,11),1.6,10)
    body.rail(shadow,t=>belt(t,-75,-25),3.2,10)
    body.skin(12, 4, saddle, (u,v)=>belt(u,-79-21*v-11*v*v,-37-94*v),
      undefined,(_,v)=>.35+.55*Math.sin(v*Math.PI))
    body.rail(welt,t=>belt(t,-85,-48),1.1,10,4)
    body.rail(satin,t=>belt(t,-78,-29),1.3,10,5)
  }
  const roof = (x: number,h: number,z: number): Point => {
    const t = (x-centre)/625
    return [x,crown + h + 3 + 46*Math.min(1,Math.max(0,(z+358)/285)) - 28*t*t - 17*t**6,z + 67*t*t + 20]
  }
  const arch: Pair[] = [[-358,20],[-358,-14],[-350,-23],[-328,-27],[-294,-27],
    [-271,-26],[-259,-17],[-249,-16],[-234,-21],[-147,-27],[52,-30]]
  body.skin(32,arch.length-1,felt,(u,v)=>{
    const [z,h] = arch[Math.round(v*(arch.length-1))]
    return roof(centre+lerp(-638,638,u),h,z)
  },undefined,(_,v)=>.21+.42*(1-v))
  for (const [f,h,z,r] of [[gloss,-18,-361,7.2],[gasket,-27,-346,3.6],[abs,-26,-296,1.5]] as const) {
    body.rail(f,t=>roof(centre+lerp(-620,620,t),h,z),r,32)
  }
  for (const side of [-1,1]) {
    body.rail(felt,t=>roof(centre+side*586,-6,-317+t*414),32,12,10)
    body.rail(shadow,t=>roof(centre+side*562,-19,-308+t*410),3.2,12)
  }
  // The inner scuttle closes the footwell in the tall phone field of view.
  body.quad(shadow,[-1150,-708,-856],[462,-708,-856],[462,-708,54],[-1150,-708,54])
  body.quad(rubber,[-1150,-708,-765],[462,-708,-765],[462,-403,-765],[-1150,-403,-765])
}

function nose(body: Parts) {
  // A low valley through the middle of the bonnet with a higher ridge above
  // each tyre. Only the backs of the raised headlamp pods face the driver.
  const local = ([x,y,z]:Point):Point=>[(x-eye.x)*1000,(y-eye.y)*1000,(z-eye.z)*1000]
  body.skin(40,14,lacquer,(u,v)=>local(deck(2*u-1,lerp(-1.13,-1.982,v))))
  for (const s of [-1,1]) {
    body.rail(ink,t=>local(deck(s*lerp(.44,.66,t),lerp(-1.949,-1.15,t),.0017)),1.9,14,5)
    // Match the exterior's raised 356 mm lids, returning cheeks and hinge
    // line. A gentle crown catches the passing lamps across the leading edge.
    const lid = (u:number,v:number):Point=>{
      const a = 2*u-1
      const front:Point = [s*(IBIS_HEAD.x+a*.178),IBIS_HEAD.y+.083,IBIS_HEAD.z+.048+.017*a*a]
      const hinge = deck(s*lerp(.459,.861,u),-1.508,.009)
      const p=local(mix(front,hinge,v))
      p[1]+=9*Math.sin(v*Math.PI)+3*(1-a*a)
      return p
    }
    body.skin(12,8,lacquer,lid,undefined,(_,v)=>.99-.5*v**4)
    for (const side of [0,1]) {
      body.skin(8,2,lacquer,(u,v)=>{
        const [x,y,z]=lid(side,u)
        return [x,y-v*(232-216*u),z]
      },undefined,(_,v)=>.78-.67*v)
      body.rail(ink,t=>lid(side,t),3.2,8)
    }
    body.rail(lacquer,t=>lid(t,0),2.2,12)
    body.rail(shadow,t=>lid(t,1),4.9,10)
    body.skin(12,1,gasket,(u,v)=>{
      const [x,y,z]=lid(u,1)
      return [x,y-22*v,z+7*v]
    })
  }
  const foot = (x: number,t: number): Point => {
    const q = (x-centre)/814
    return [x, -267 + 6*q*q - 59*t,-989 + 108*q*q - 84*t]
  }
  body.skin(32,3,ink,(u,v)=>foot(centre + lerp(-823,823,u),v))
  body.rail(rubber,t=>foot(centre+lerp(-824,824,t),0),8.5,32)
  // One long, articulated pantograph parked against the screen.
  body.last(() => {
    const blade = (u: number,h=0): Point => {
      const [x,y,z] = foot(lerp(-788,179,u),.06)
      return [x,y+15+h+14*(1-u)**2,z-7*u]
    }
    body.rail(shadow,t=>blade(t),4.7,28)
    body.rail(abs,t=>blade(t,4.8),2.7,28)
    body.rail(rubber,t=>blade(t,-3.6),2.3,28,5)
    for (const t of [.02,.26,.51,.76]) {
      body.rod(gasket,blade(t,4),blade(t+.108,10),2.7)
      body.rod(gasket,blade(t+.108,10),blade(t+.218,4),2.7)
    }
    const pivot = foot(308,0)
    body.rod(ink,pivot,blade(.862,7),9,6.4,8)
    body.rod(gasket,blade(.862,7),blade(.532,14),6.4,4)
    body.rod(rubber,blade(.854,1),blade(.542,7),3.7)
    body.block(gloss,blade(.53,11),[34,15,24],5,2)
  })
}

function fascia(body: Parts) {
  // The belt rolls up into the two instrument surrounds. Recess the surface
  // behind the centre stack as well as behind the driver's clocks.
  const sections: Pair[] = [[-1006,-272],[-947,-250],[-856,-235],[-774,-228],[-704,-231],
    [-663,-239],[-634,-250],[-615,-264],[-609,-278],[-612,-286],[-623,-291],[-623,-298],
    [-612,-305],[-603,-325],[-596,-339],[-595,-362],[-610,-443],[-636,-526],[-658,-638]]
  const across = (u:number)=>centre+lerp(-819,819,u)
  const shape = (x:number,i:number): Point => {
    const [z,y] = sections[i]
    const k = (x-centre)/816
    const c = Math.exp(-(((x+334)/165)**4)), well = Math.exp(-((x/188)**6))
    const sweep = Math.max(0,Math.min(1,(i-1)/5))
    return [x,y-31*k**4 - 22*well*sweep + 6*c, z+106*k*k + 54*k**6 - sweep*(181*well + 49*c)]
  }
  const n = sections.length - 1
  body.skin(50,n,alcantara,(u,v)=>shape(across(u),Math.round(v*n)),undefined,(u,v)=>{
    const i = Math.round(v*n)
    const shadow = Math.max(Math.exp(-((across(u)/243)**4)),Math.exp(-(((across(u)+333)/161)**4)))
    return (i===10||i===11?.12:i===0?.34:i>12?.64:.96)*(1-shadow*.64*Math.min(1,i/4))
  })
  binding(body,50,u=>shape(across(u),6),saddle,.8,welt)
  for (const [i,r,f] of [[10,4.8,shadow],[11,1.6,satin]] as const) {
    body.rail(f,t=>shape(across(t),i),r,50)
  }
  body.skin(50,4,saddle,(u,v)=>{
    const p=shape(across(u),12+Math.round(v*4))
    return [p[0],p[1],p[2]+3+4*Math.sin(v*Math.PI)]
  },undefined,(_,v)=>.45+.5*Math.sin(v*Math.PI))
  body.rail(welt,t=>{
    const [x,y,z] = shape(across(t),13)
    return [x,y+3,z+6]
  },1.22,50,5)
  for (const [lo,hi] of [[-974,-631],[-597,-319],[-289,-24],[18,310]]) {
    demister(body,shape,1,lo,hi,.076,.42)
  }
  // The deep passenger shelf turns under the trim and into the door.
  body.at([-771,-403,-548],[-.128,.174,-.023],()=>{
    body.block(rubber,[0,0,-36],[454,151,78],33,8)
    body.block(hide,[0,-1,-17],[435,138,57],27,13)
    body.block(shadow,[28,23,12],[113,39,7],11,3)
    body.block(abs,[28,32,14],[108,19,12],8,3)
    body.turn(satin,[65,31,20],[[5,0],[4,1],[0,1]],16)
    body.block(shadow,[65,31,21],[6,1,1])
  })
}

function mirrors(body: Parts, lenses: Parts) {
  // Both shells and their glass share the same contour, including the taper
  // at the far end of the door mirror. The centre uses UV 0…1, the door 2…3.
  function glass(position:Point,angle:Point,wing:boolean,w:number,h:number) {
    const shape = (u:number):Pair=>{
      const x = signedPow(Math.cos(u*tau),wing?.72:.225)
      const y = signedPow(Math.sin(u*tau),wing?.72:.225)
      return wing ? [x*(1+.062*y),y*(1-.18*x)+.068*x-.076*x*x] : [x,y-.038*x*x]
    }
    body.at(position,angle,()=>{
      const wrap = (f:Finish,profile:Point[])=>{
        const n=profile.length-1
        body.skin(48,n,f,(u,v)=>{
          const [a,b,d] = profile[Math.round(v*n)]
          const [x,y]=shape(u)
          return [a*x,b*y,d]
        },undefined,undefined,true)
      }
      if (wing) {
        wrap(lacquer,[[0,0,-103],[51,31,-91],[88,51,-62],[116,61,-28],[119,62,-8],[117,61,1],[114,58,4]])
        wrap(ink,[[116,60,2],[112,57,6],[108,53,6],[103,48,2],[101,46,-2],[0,0,-2]])
      } else {
        wrap(gasket,[[0,0,-27],[100,25,-23],[116,31,-18],[124,34,-9],[125,34,1],[124,33,4],[122,32,6]])
        wrap(gloss,[[123,32,5],[120,30,7],[117,28,6],[116,27,2],[115,26,-2],[0,0,-2]])
        body.block(abs,[12,-34,-3],[39,9,15],3,1)
        body.block(rubber,[12,-39,-1],[31,4,12],2,.8)
        for (let i=-3;i<=3;i++) body.rod(gasket,[12+3*i,-41,4],[12+3*i,-35,4],.72)
      }
    })
    lenses.at(position,angle,()=>{
      lenses.skin(48,2,gloss,(u,v)=>{
        const [x,y]=shape(u)
        return [x*w*v,y*h*v,(wing?5.2:1.6)*(1-v*v)+1]
      },(u,v)=>{
        const [x,y]=shape(u)
        return [wing?2.5+.46*x*v:.5+.5*x*v,.5+(wing?.416:.473)*y*v]
      })
    })
  }
  const rear:Point = [centre+51,104,-412], angle:Point = [.084,.303,-.028]
  const fit = centreMirror(body,lenses,rear,angle[1],()=>{
    body.block(ink,[centre+34,crown-11,-338],[55,24,40],11,5)
    body.rod(gasket,[centre+37,crown-11,-348],[centre+41,154,-460],10.5,8.2,12)
    body.rod(abs,[centre+41,154,-460],[centre+42,106,-431],8.2,13,12)
    glass(rear,angle,false,116.5,27.4)
  })
  body.quad(gasket,[425,-265,-922],[438,-278,-690],[435,-207,-706],[412,-155,-789])
  body.rod(rubber,[434,-237,-783],[482,-218,-802],32,23,12)
  body.rod(ink,[471,-218,-802],[530,-213,-864],23,19,12)
  body.rod(lacquer,[519,-214,-853],[615,-190,-878],20,16,12)
  glass([centre+halfWidth+37,-167,-784],[-.062,-.34,.021],true,103,48)
  return fit
}

export function ibisShell(body: Parts,lenses: Parts) {
  glasshouse(body)
  nose(body)
  fascia(body)
  return mirrors(body,lenses)
}
