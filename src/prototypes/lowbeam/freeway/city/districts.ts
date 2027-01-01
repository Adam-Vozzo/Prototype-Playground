import { dye, FLATS, GLASS, HOTEL, OFFICE, random, SHED, type RGB } from '../../harbour/surfaces.ts'
import { arc, sodium } from '../../harbour/water.ts'
import { HAMAKAZE, HOTEL_SIGN, MARKET, MILL, SHIOJI } from '../../harbour/signs.ts'
import { SCREEN, type Blocks } from './blocks.ts'
import { landmark, roof, terraces } from './roofs.ts'
import { streetFace } from './fronts.ts'
import type { Parcels } from './parcels.ts'
import { inside, islands, yard, type Zone } from './shore.ts'

const shadow: RGB=[.004,.006,.011]
const steel: RGB=[.025,.037,.048]
const warm: RGB=[.031,.025,.022]
const ice: RGB=[.31,.64,.92]
const walls: RGB[]=[
  [.021,.026,.031],[.016,.021,.028],[.023,.022,.021],[.013,.021,.027],
  [.021,.023,.026],[.027,.022,.021],[.014,.017,.021],
]

// Composed views take precedence over the infill. In particular the gap
// between the first two crowns is the sightline to the opening fork.
const anchors=[
  [-96,116,52,44,164,GLASS],[-160,106,42,42,104,OFFICE],[135,25,53,47,182,GLASS],
  [229,155,56,43,91,OFFICE],[205,36,39,57,110,GLASS],[-95,222,46,40,56,FLATS],
  [-42,177,22,44,35,FLATS],[-52,447,32,49,48,OFFICE],[-38,559,23,33,32,FLATS],
  [-104,380,43,50,64,FLATS],[-79,659,39,41,86,OFFICE],[106,517,44,39,53,HOTEL],
  [-210,-126,67,54,197,GLASS],[111,-162,42,51,71,OFFICE],[48,400,22,46,35,OFFICE],
  [-48,56,24,48,47,FLATS],[76,110,26,39,61,OFFICE],[-55,750,33,44,87,OFFICE],
  [-164,858,59,54,142,GLASS],[202,962,55,59,163,GLASS],[107,874,43,40,115,OFFICE],
]

function tower(city: Blocks,x: number,z: number,w: number,d: number,h: number,
               style: number,distance: number,face: number,hero=false) {
  const rnd=random(Math.round(41393*x-71462*z))
  const colour=walls[Math.floor(rnd()*walls.length)]
  const flat=style===FLATS, shed=style===SHED, glass=style===GLASS, hotel=style===HOTEL
  const finish=glass?dye(steel,.61+rnd()*.33):flat?dye(warm,.8+rnd()*.67):dye(colour,.65+rnd()*.97)
  const trim=dye(finish,1.55)
  const accent=glass?ice:hotel?sodium:rnd()>.51?arc:sodium
  const gain=(hero?1.12:flat?.52:.47)+(hero?.97:1.25)*rnd()**1.5
  const top=yard+h
  if (hero && (x===-96 || x===135)) {
    landmark(city,x,z,w,d,h,finish,gain,x>0)
    return
  }

  if (!hero && h>57 && distance<432 && (glass || style===OFFICE) &&
      (x===229 || rnd()<.36)) {
    const low=terraces(city,x,z,w,d,h,face,style,finish,gain,accent)
    streetFace(city,x,z,w,d,low,style,distance,face)
    return
  }

  city.box(x,yard,z,w,h,d,finish,style,gain)
  streetFace(city,x,z,w,d,h,style,distance,face)

  const tall=h>72
  const ux=x+(rnd()-.5)*w*.45,uz=z+(rnd()-.5)*d*.19
  const penthouse=2.3+Math.min(h*.065,5.2)
  const core=tall || rnd()<.72
  const housing=hotel||flat
  const close=distance<=136
  const lounge=hotel && distance<297 && (x===106 || rnd()<.66)
  const sawtooth=shed && distance<282 && (close || rnd()<.36)
  if (core && !lounge && !sawtooth) {
    city.box(ux,top,uz,w*.32,penthouse,d*.33,steel,-1,1,tall?0:1)
    if (tall || rnd()<.12) {
      const mast=hero?20:tall?6+rnd()*12:4.5
      city.box(ux,top+penthouse,uz,.44,mast,.44,trim)
      city.box(ux,top+penthouse+mast*.53,uz,3.4,.26,.28,trim,-1,1,1)
      city.beacon(ux,top+penthouse+mast+.31,uz,.6+5*rnd())
    }
    if (close) {
      city.box(ux,top+penthouse-.11,uz,w*.32+.63,.29,d*.33+.67,steel,-2,1,2)
      city.box(ux,top+.76,uz+d*.165,w*.24,2.57,.32,shadow,SCREEN,1,2)
    }
  }
  if (distance>511) return

  city.box(x,top-.16,z,w+.62,.68,d+.62,trim,-2,1,1)
  if (sawtooth) {
    const count=Math.round(w/9),span=(w-1.2)/count
    const rise=2.19+rnd()*.76,side=rnd()<.5?1:-1
    for(let i=0;i<count;i++){
      const a=x+(i-(count-1)*.5)*span
      roof(city,a,top+.51,z,span-.39,.29,d-.54,rise*side,steel,trim,1)
      city.box(a+(span*.5-.19)*side,top+1.06,z,.22,rise-.54,d-1.39,steel,GLASS,.83,1)
    }
  } else if (lounge) {
    const a=w*.86,b=d*.86
    city.box(x,top+.49,z,a,4.43,b,steel,GLASS,1.12,1)
    city.box(x,top+4.86,z,a+1.9,.46,b+1.9,trim,-2,1,1)
    city.box(x,top+4.76,z,a+1.89,.18,b+1.89,dye(sodium,.55),-1,1,1)
    for(const q of [-1,1])for(let i=-2;i<=2;i++){
      city.box(x+q*a*.5,top+.49,z+i*b*.245,.64,4.43,.52,trim,-1,1,2)
      city.box(x+i*a*.245,top+.49,z+q*b*.5,.52,4.43,.64,trim,-1,1,2)
    }
  } else if (!housing && (hero || tall && rnd()>.54)) {
    // Set back the roof plant behind an open channel, flanked by two
    // lit fins. The back of the crown remains visible on the return.
    const rise=hero?8.6:3.15
    const k=hero?0:1
    city.box(x,top+.52,z,w*.86,rise*.64,d*.86,shadow,-1,1,k)
    city.box(x,top+rise*.64+.46,z,w*.89,.47,d*.89,dye(accent,hero?.57:.21),-1,1,k)
    for (const side of [-1,1]) {
      const edge=x+side*(w*.5-1.51)
      city.box(edge,top-.42,z,3.91,rise+.42,d+1.92,trim,-1,1,k)
      city.box(edge,top+rise,z,4.15,.58,d+2.05,dye(accent,hero?1.12:.33),-1,1,k)
      for (const q of [-1,1]) {
        city.box(edge,yard,z+q*(d*.5-1.34),3.93,h,4.61,trim,-1,1,k)
        city.box(edge,top-h*.12,z+q*(d*.5+1),.68,h*.12+rise,.37,dye(accent,hero?.76:.16),-1,1,k)
      }
      if (hero) {
        const a=x+side*w*.5
        city.box(a,yard,z,1.46,h+3.6,2.8,trim)
        city.box(a+side*.69,top-h*.34,z,.24,h*.34+3.6,.6,dye(accent,.27))
        if (side===1) {
          city.box(x,top-h*.35,z,w+1.36,1.68,d+1.18,shadow,-1,1,1)
          city.box(x,top-h*.35+1.52,z,w+1.52,.45,d+1.42,dye(accent,.33),-1,1,1)
        }
        city.lamp([edge,top+rise+.65,z+side*d*.46],accent,2.1,6.5)
      }
    }
    city.box(x,top-11.4,z,w+1.41,1.86,d+1.42,shadow,-1,1,1)
    city.box(x,top-10.1,z,w+1.65,.32,d+1.65,dye(accent,.19),-1,1,1)
  } else if (shed) {
    city.box(x,top+.43,z,w*.87,1.55,d*.14,steel,-1,1,1)
  } else if (!housing && !close) {
    city.box(x-w*.29,yard,z,w*.12,h+1.29,d+.98,trim,-1,1,1)
  }

  if (housing) {
    // The rear lift and ducts stay off the street side, regardless of
    // which one of four faces the nearest carriageway sees.
    const end=Math.abs(face)===2
    const cx=end?x+w*.24:x-Math.sign(face)*w*.5
    const cz=end?z-Math.sign(face)*d*.5:z+d*.23
    city.box(cx,yard,cz,2.24,h+1.54,4.68,trim,-1,1,1,end?Math.PI*.5:0)
    if (distance<180) {
      city.box(cx,yard+.56,cz,2.41,h+.62,3.53,shadow,HOTEL,.49,2,end?Math.PI*.5:0)
    }
    if (close && !lounge) for (const s of [-1,1]){
      city.box(x+s*w*.5,top+.47,z,.34,.75,d+.53,steel,-1,1,2)
      city.box(x,top+.47,z+s*d*.5,w+.45,.75,.36,steel,-1,1,2)
    }
  }
  if (distance>205 || lounge) return
  if (!shed && !housing && h>13) {
    const y=yard+Math.min(10.2,h*.27)
    city.box(x,y,z,w+1.76,.8,d+1.94,shadow,-1,1,1)
    city.box(x,y+.71,z,w+1.86,.21,d+2,dye(accent,.16),-1,1,2)
  }

  // Plant screens, duct runs and a maintenance light. The blocks nearest
  // the driver reveal the return on the projecting roof edges from below.
  const count=sawtooth?0:Math.min(4,Math.floor((w-5)/3.8))
  for (let i=0;i<count;i++) {
    const a=x-w*.5+4.26+i*3.87,b=z-d*.374
    city.box(a,top+.5,b,3.34,1.78,3.18,dye(steel,1.22),-1,1,2)
    city.box(a,top+.78,b-1.59,2.84,1.03,.09,shadow,SCREEN,1,2)
  }
  const sign=hotel ? HOTEL_SIGN:shed ? (rnd()<.45?MILL:SHIOJI):flat?MARKET:HAMAKAZE
  if (w>23 && h>15 && h<64 && rnd()<(shed?.22:.125)) {
    const sw=Math.min(25,w*.72), cz=z+d*.39,topSign=top+(sawtooth?2.85:0)
    for (const k of [-1,1]) city.box(x+k*sw*.38,top+.48,cz,.42,topSign-top+2.63,.46,steel,-1,1,1)
    city.box(x,topSign+2.89,cz,sw,sw*.24,.78,shadow,6+sign,.85,1)
  }
  if (!close && rnd()<.47) {
    const side=rnd()>.5?1:-1
    const mx=x+side*w*.5,my=yard+Math.min(15,h-2)
    city.box(mx,my,z,2.41,.29,d*.32,trim,-1,1,1)
    city.lamp([mx+side*1.04,my-.22,z],accent,1.74,2.79)
  }
}

const centres=[
  [-82,105,327],[90,950,431],[-635,1612,406],[-1540,510,381],
  [930,-1503,613],[2035,-2015,547],[2553,-698,460],[1110,1244,360],
  [1865,1915,483],[4758,4612,498],[-4230,1745,338],[-1880,1888,425],
]

function fill(city: Blocks,zone: Zone,x: number,z: number,w: number,d: number,distance: number,face: number) {
  const rnd=random((x*12379+z*93143)|0)
  const works=zone==='terminal'||zone==='dock'||zone==='forge'
  if (rnd()<(works?.36:.105)) return
  let centre=0
  for(const [a,b,radius] of centres) centre=Math.max(centre,1-Math.hypot(x-a,z-b)/radius)
  const height=rnd()**1.64
  const style=works ? rnd()<.78?SHED:OFFICE : zone==='hotel'&&rnd()<.62 ? HOTEL :
    zone==='glass'&&rnd()<.58?GLASS:rnd()<(zone==='market'?.62:.31)?FLATS:rnd()>.53?GLASS:OFFICE
  const base=zone==='glass'?53:zone==='hotel'?41:zone==='market'?24:works?18:36
  const rise=base+height*(zone==='glass'?81:zone==='market'?27:40)+centre*height*94
  const scale=Math.min(1,.33+distance/183)
  const h=style===SHED ? (2+Math.floor(2.5*rnd()))*5.8:Math.max(13,rise*scale*(.55+rnd()*.6))
  tower(city,x,z,w,d,h,style,distance,face)
}

export function* districts(city: Blocks,sites: Parcels) {
  const nearest={x:0,z:0}
  function side(x:number,z:number) {
    const dx=nearest.x-x,dz=nearest.z-z
    return Math.abs(dx)>Math.abs(dz)?Math.sign(dx):2*Math.sign(dz)
  }
  for (const [x,z,w,d,h,style] of anchors) {
    const distance=sites.distance(x,z,w+6,d+6,nearest)
    if (distance<13 || !sites.free(x,z,w,d)) continue
    sites.reserve(x,z,w+12,d+12)
    tower(city,x,z,w,d,h,style,distance,side(x,z),h>125)
  }
  for (const [zone,poly] of islands) {
    if (zone==='cape'||zone==='flats') continue
    const xs=poly.map(p=>p[0]),zs=poly.map(p=>p[1])
    const xmax=Math.max(...xs), zmax=Math.max(...zs)
    for (let i=Math.ceil(Math.min(...xs)/52);i*52<xmax;i++) {
      for (let j=Math.ceil(Math.min(...zs)/52);j*52<zmax;j++) {
        const rnd=random((Math.imul(i,2462633)^Math.imul(j,198837))|0)
        const x=i*52+(rnd()-.5)*5,z=j*52+(rnd()-.5)*6
        const w=18+18*rnd(),d=18+18*rnd()
        if (!inside(poly,x,z,Math.hypot(w,d)*.5+6) || !sites.free(x,z,w+7,d+7)) continue
        const distance=sites.distance(x,z,w+6,d+6,nearest)
        if (distance>1070||distance<14) continue
        fill(city,zone,x,z,w,d,distance,side(x,z))
      }
      if (i%7===0) yield
    }
  }
}
