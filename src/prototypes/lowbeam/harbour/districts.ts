import * as T from 'three'
import { Block, type Lots, type Skin } from './geometry'
import { dye, FLATS, GLASS, HOTEL, OFFICE, random, SEA, SHED, YARD, type RGB } from './surfaces'
import { arc, sodium, type Lamps } from './water'
import { sign, HAMAKAZE, MARKET, SHIOJI } from './signs'

export interface Course {
  length: number
  at(s: number, x?: number, h?: number): T.Vector3
}

type Rect = [number, number, number, number]
const ground: Rect[] = [
  [-930,-1910,415,-296], [-930,-296,-73,-180], [-73,-296,78,-114],
  [-73,-114,415,335], [-930,335,415,1640],
  [415,-694,916,1640], [916,-895,1220,1640], [1220,-1910,1380,380],
  [1380,-1910,1980,-170], [1980,-1910,2900,-180], [2045,-180,2325,280],
  [1380,-170,1872,-33], [1380,-33,1420,226], [1814,-33,1980,226],
  [1380,226,1980,380], [1220,380,1290,1640], [2325,-180,2900,1200],
  [790,-1910,1220,-1416], [1290,650,2325,1510], [-930,-180,-346,335],
]
const concrete: RGB = [.011,.016,.021]
const charcoal: RGB = [.003,.005,.008]
const walls: RGB[] = [
  [.013,.018,.025], [.019,.02,.022], [.017,.017,.019],
  [.024,.023,.019], [.012,.019,.022], [.008,.013,.021],
]

function fittings(b: Block, lights: Lamps, x: number, z: number, w: number, d: number,
                  h: number, floors: number, kind: number, tint: RGB, close: boolean) {
  // A separate stream means adding a vent doesn't move its neighbours.
  const rnd = random(Math.round(x*53171+z*1146))
  const top=YARD+h
  const side = rnd()>.5 ? -1 : 1
  const u=x+side*w*.5, v=z-d*.31
  if (kind===HOTEL || kind===FLATS) {
    const y=top+.77, centre=x-w*.33
    if (rnd()<.5) {
      // Water-tank saddle and strapping.
      b.box(centre,y,z+d*.34,4.61,1.44,3.66,charcoal)
      b.cylinder(centre,y+1.44,z+d*.34,1.8,2.89,dye(tint,1.7),8)
      b.cylinder(centre,y+4.33,z+d*.34,1.93,.28,concrete,8)
    }
    if (close && rnd()<(kind===FLATS ? .61 : .24)) {
      // Exterior escape stair, alternating landings and fluorescent soffits.
      const f=h/floors
      for(const end of [-1,1]) b.box(u+side*3.51,YARD,v+end*2.44,.24,h,.25,concrete)
      for(let j=1;j<=floors;j++){
        const y=YARD+f*j
        b.box(u+side*1.84,y-.36,v,3.73,.38,5.14,tint,undefined,true)
        const k=j%2===0?1:-1
        b.beam([u+side*1.8,y-f,v-2*k],[u+side*1.8,y,v+2*k],1.2,concrete,.44)
        b.box(u+side*3.57,y+.83,v,.18,.23,5.07,tint,undefined,true)
        if(j%3===1) b.box(u+side*2.77,y-.51,v+.3,.46,.16,1.9,dye(arc,.93),undefined,true)
      }
    }
  }
  if (kind===OFFICE || kind===GLASS) {
    for(const j of [-1,1]) {
      b.box(u,top-h,z+j*d*.39,1.34,h+1.16,1.38,tint)
      b.box(x+j*w*.39,YARD,z-d*.5,1.15,h+1.16,1.34,tint)
    }
    if (rnd()<.37) {
      const at=top-h*.28
      b.box(x,at,z,w+1.07,2.32,d+1.13,charcoal,undefined,true)
      for (const y of [.34,1.23]) b.box(x,at+y,z,w+1.48,.33,d+1.56,tint,undefined,true)
    }
  }
  if(close) {
    if(rnd()>.27) for (let i=0;i<3;i++) {
      b.box(x+(i-1)*3.25,top+.75,z-d*.36,2.84,1.6,3.01,concrete)
      b.box(x+(i-1)*3.25,top+1.21,z-d*.36-1.55,2.6,.83,.13,charcoal)
    }
    if(rnd()<.63) {
      const at = YARD+Math.min(h-1.32,11.45)
      b.box(u,at,z,2.34,.5,d*.35,tint,undefined,true)
      lights.lamp([u+side*1.25,at-.16,z],rnd()>.47 ? sodium : arc,2.37,4.1)
    }
  }
}

function tower(b: Block, lights: Lamps, rnd: () => number, x: number, z: number,
               w: number, d: number, floors: number, kind: number, landmark = false, distance = 0) {
  const wall = walls[Math.floor(rnd()*walls.length)]
  const floor = kind === SHED ? 6.5 : kind === OFFICE ? 3.76 : 3.28
  const h = floor*floors, top = YARD+h
  const tint = dye(wall,.78+.88*rnd())
  const trim = dye(tint,1.61)
  const accent = rnd() < .5 ? arc : sodium
  const face: Skin = {
    u: Math.floor(rnd()*24), v: Math.floor(rnd()*48), style: kind, rows: floors,
    cols: Math.max(3, Math.round(w / (kind === SHED ? 6.2 : kind === FLATS ? 4.2 : 3.42))),
    gain: (.19+1.27*rnd()**2)*(landmark ? 1.25 : 1),
  }
  b.box(x,YARD,z,w,h,d,tint,face)
  if (distance>345 && !landmark) {
    if (h>63) {
      b.box(x,top,z,w*.55,4.8,d*.66,concrete)
      lights.beacon(x,top+5.3,z,x)
    }
    return
  }
  b.box(x,top,z,w+.58,.76,d+.58,trim,undefined,true)
  const roof = Math.min(6,h*.12+1.4)
  const rx = x + (rnd()-.5)*w*.54, rz = z+(rnd()-.5)*d*.46
  b.box(rx,top+.76,rz,w*.28,roof,d*.31,concrete)
  if (kind === FLATS || kind === HOTEL) {
    b.box(x+w*.37,YARD,z+d*.5,4.5,h+2.1,4.1,trim)
    if (kind===FLATS && distance<118) {
      for (let j=1; j<=floors; j++) {
        const y = YARD+j*floor-.51
        b.box(x-w*.106,y,z+d*.5+.62,w*.78,.46,1.75,dye(trim,.72),undefined,true)
      }
    }
  } else if (kind === SHED) {
    b.box(x,top+.35,z,w*.82,1.7,d*.18,concrete)
    if (distance<180) for (const s of [-1,1]) {
      b.box(x+s*w*.34,YARD,z+d*.5,6,5.4,1.4,charcoal)
      b.box(x+s*w*.34,YARD+5.4,z+d*.5,8,.43,5,trim,undefined,true)
      lights.lamp([x+s*w*.34,YARD+5,z+d*.5+1.7],sodium,1.8,3.4)
    }
  } else if (landmark || rnd() < .39) {
    // A blind service core interrupts the curtain wall.
    const spine = w*.16
    b.box(x-.29*w,YARD,z,spine,h+roof*.4,d+1.8,trim)
    b.box(x+w*.5,YARD,z+d*.24,2.25,h+roof*.19,d*.26,trim)
    const y = top - 3*floor
    b.box(x,y,z,w+.74,.85,d+.74,charcoal,undefined,true)
    b.box(x,y+.84,z,w+.96,.27,d+.96,dye(accent,.092),undefined,true)
  }
  if (landmark) {
    for (const side of [-1,1]) {
      for (const end of [-1,1]) {
        b.box(x+side*(w*.5-1.9),YARD,z+end*(d*.5-1.88),4.5,h+4.7,5.5,trim)
        b.box(x+side*(w*.5-1.9),top-10,z+end*(d*.5+.9),.62,14.1,.36,dye(accent,.43))
      }
      b.box(x+side*(w*.5-1.9),top+4.7,z,4.7,.42,d+1.94,dye(accent,.71),undefined,true)
      lights.beacon(x+side*(w*.5-1.9),top+5.6,z-d*.47,x)
    }
    b.box(x,top+.74,z,w*.74,3.25,d*.81,charcoal)
    b.box(x,top+1.9,z,w*.77,.73,d*.84,dye(accent,.23))
    b.box(x,top-1.1,z,w+.26,.38,d+.25,dye(accent,.7))
  }
  if (floors > 16 || landmark || rnd()<.18) {
    const pole = 4.1+rnd()*11+(landmark ? 13 : 0)
    const base = top+roof+.74
    b.box(rx,base,rz,1.41,pole*.28,1.41,concrete)
    b.box(rx,base,rz,.39,pole,.39,trim)
    b.box(rx,base+pole*.58,rz,3.67,.31,.36,trim)
    if (h>38) lights.beacon(rx,base+pole+.28,rz,x)
  }
  if (distance<246) fittings(b,lights,x,z,w,d,h,floors,kind,trim,distance<115)
}

function roofBoards(lots: Lots) {
  for (const [x,z,h,w,side,id] of [
    [302,392,13*3.28,24,0,MARKET],
    [1519,-842,3*6.5,25,1,SHIOJI],
    [327,-386,28*3.28,26,-1,HAMAKAZE],
  ]) {
    const b=lots.at(x,z), base=YARD+h+.72
    const u=side ? 0 : w*.5, v=-side*w*.5
    for (const k of [-1,1]) {
      b.box(x+u*k*.86,base,z+v*k*.86,.46,6,.46,concrete)
      b.beam([x+u*k*.86,base+5,z+v*k*.86],[x+u*k*.86-side*3.6,base,z+v*k*.86-(side ? 0 : 3.6)],.36,concrete)
    }
    b.box(x,base+2,z,side ? 1 : w,w*.25,side ? w : 1,charcoal,undefined,true)
    sign(b,x+side*.64,base+2,z+(side ? 0 : .64),u,v,w*.25,id,.92)
  }
}

// Exclude a stretch of the route as soon as the nearest possible distance
// to its bounding rectangle exceeds the best sample we've already found.
function distanceToRoad(course: Course) {
  const spans: {min:T.Vector3; max:T.Vector3; points:T.Vector3[]}[] = []
  for (let s=0; s<course.length; s+=192) {
    const points = []
    for (let i=s; i<Math.min(course.length,s+192); i+=12) points.push(course.at(i))
    const {min,max} = new T.Box3().setFromPoints(points)
    spans.push({min,max,points})
  }
  return (l:number,r:number,n:number,f:number) => {
    let sq = Infinity
    for (const {min,max,points} of spans) {
      const u=Math.max(0,l-max.x,min.x-r), v=Math.max(0,n-max.z,min.z-f)
      if (u*u+v*v>=sq) continue
      for (const p of points) {
        const dx=Math.max(0,l-p.x,p.x-r), dz=Math.max(0,n-p.z,p.z-f)
        sq=Math.min(sq,dx*dx+dz*dz)
      }
    }
    return Math.sqrt(sq)
  }
}

export function districts(lots: Lots, lights: Lamps, course: Course) {
  const land = new Block()
  for (const [x0,z0,x1,z1] of ground) {
    land.box((x0+x1)/2,SEA-1,(z0+z1)/2,x1-x0,4.5,z1-z0,[.008,.009,.012])
  }
  const rnd = random(7170)
  const reserved: Rect[] = []
  const anchors = [
    [-95,-392,42,36,33,OFFICE], [160,-551,38,33,16,FLATS],
    [1430,-1245,51,44,26,GLASS], [1530,-842,51,44,3,SHED],
    [2192,-117,46,34,35,HOTEL], [1751,-526,45,37,45,OFFICE],
    [340,-386,48,38,28,GLASS], [799,884,36,43,28,HOTEL],
    [-137,551,40,42,28,OFFICE], [302,380,55,30,13,FLATS],
  ]
  for (const [x,z,w,d,f,k] of anchors) {
    tower(lots.at(x,z),lights,rnd,x,z,w,d,f,k,k!==FLATS&&k!==SHED)
    reserved.push([x-w/2-6,z-d/2-6,x+w/2+6,z+d/2+6])
  }
  roofBoards(lots)
  reserved.push([2045,-62,2256,280],[-23,-954,103,-718],[925,-895,1210,-751],[-5,-550,112,-482])
  const setback = distanceToRoad(course)
  const downtown = [
    [-159,-413,330], [376,-356,362], [505,814,407], [1193,90,258],
    [1834,-1348,275], [1904,-497,418], [2336,381,383], [-224,481,383],
  ]
  // Rectilinear plots are tested against the actual curved motorway. The
  // extra clearance includes roof overhangs and the space between samples.
  for (let iz=-34; iz<=29; iz++) for (let ix=-18; ix<=52; ix++) {
    const x=ix*53+(rnd()-.5)*9, z=iz*55+(rnd()-.5)*9
    const w=19+19*rnd(), d=17+20*rnd()
    const l=x-w*.5, r=x+w*.5, n=z-d*.5, f=z+d*.5
    if (!ground.some(([a,b,c,e])=>l>a && r<c && n>b && f<e)) continue
    if (reserved.some(([a,b,c,e])=>r>a && l<c && f>b && n<e)) continue
    const distance = setback(l,r,n,f)
    if (distance<32 || distance>765) continue
    const industrial = z < -720 && x<1650 || x>1330 && x<1930 && z>12
    if (rnd() < (industrial ? .32 : .15)) continue
    let density=0
    for (const [a,b,radius] of downtown) {
      density = Math.max(density,1-Math.hypot(x-a,z-b)/radius)
    }
    const shed = industrial && rnd()<.74
    const style = shed ? SHED : rnd()<.43 ? FLATS : rnd()<.26 ? HOTEL : rnd()<.43 ? GLASS : OFFICE
    const taper = Math.min(1,.12+distance/182)
    const height = (5+15*density)*taper
    const floors = shed ? 2+Math.floor(rnd()*2) : Math.round(3 + 6*rnd() + height*(.3+1.5*rnd()**2))
    tower(lots.at(x,z),lights,rnd,x,z,w,d,floors,style,false,distance)
  }
  return land
}
