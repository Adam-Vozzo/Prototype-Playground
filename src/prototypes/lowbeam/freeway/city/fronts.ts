import type * as T from 'three'
import { dye, FLATS, GLASS, HOTEL, random, SHED, type RGB } from '../../harbour/surfaces.ts'
import { SIGNS } from '../../harbour/signs.ts'
import { sodium } from '../../harbour/water.ts'
import { SCREEN, SHUTTER, type Blocks } from './blocks.ts'
import { yard } from './shore.ts'

// The last two unused rows of the harbour lettering sheet fit eight
// individual blade signs. Keep these in the same mip chain as the offices.
const panels=[
  ['北港市場','#38ae96'], ['汐路運輸','#58a8c7'], ['汐凪ホテル','#fe6b40'], ['港南製鉄','#ef7139'],
  ['浜風便','#f4a04b'], ['硝子通り','#77bcea'], ['東港会館','#ea6270'], ['南埠頭','#f0b964'],
]

export function blades(atlas:T.DataArrayTexture) {
  if (typeof document==='undefined') return
  const canvas=document.createElement('canvas')
  canvas.width=384
  canvas.height=192
  const g=canvas.getContext('2d',{willReadFrequently:true})
  if (!g) return
  g.fillStyle='#010102'
  g.fillRect(0,0,canvas.width,canvas.height)
  g.textAlign='center'
  g.textBaseline='middle'
  g.scale(1,-1)
  for (let i=0;i<panels.length;i++) {
    const [label,colour]=panels[i],x=24+i*48
    g.save()
    g.fillStyle=colour
    g.shadowColor=colour
    g.shadowBlur=3
    g.fillRect(x-19,-187,38,2)
    g.fillRect(x-19,-7,38,2)
    const step=160/label.length
    g.font='700 '+Math.min(32,step*.89)+'px sans-serif'
    for (let k=0;k<label.length;k++) g.fillText(label[k],x,-174+step*(k+.5),36)
    g.restore()
  }
  const data=atlas.image.data as Uint8Array
  data.set(g.getImageData(0,0,384,192).data,(SIGNS*768+576)*384*4)
}

const iron:RGB=[.013,.019,.026], frame:RGB=[.054,.063,.071]
const soft:RGB=[.51,.69,.89]

// The nearest road can belong to a different junction or even run the
// other way. Work in frontage coordinates so both approaches see detail.
export function streetFace(city:Blocks,x:number,z:number,w:number,d:number,h:number,
                           style:number,distance:number,face:number) {
  if (distance>136) return
  const rnd=random(Math.round(56778*x+68541*z))
  const alongX=Math.abs(face)===2,k=Math.sign(face),length=alongX?w:d
  const ex=alongX?x:x+k*w*.5,ez=alongX?z+k*d*.5:z,top=yard+h
  const put=(u:number,y:number,v:number,width:number,height:number,depth:number,c:RGB,
             skin=-1,gain=1,detail=2)=>{
    const a=alongX?ex+u:ex+k*v, b=alongX?ez+k*v:ez+u
    city.box(a,y,b,width,height,depth,c,skin,gain,detail,alongX?0:Math.PI*.5)
  }
  const source=(u:number,y:number,v:number,c:RGB,power:number)=>{
    city.lamp([alongX?ex+u:ex+k*v,y,alongX?ez+k*v:ez+u],c,power,2.28)
  }
  const opening=x===-38 && z===559
  const store=style===SHED
  put(0,yard,1.51,length+.78,.105,3.59,[.018,.022,.026],-2)
  if (store) {
    // The loading platform is a metre above the yard. Each shutter has
    // a top housing, two tracks, rubber dock buffers and a task light.
    const tint=dye(frame,1.38), edge:RGB=[.24,.132,.023]
    const n=Math.max(2,Math.floor((length-1)/7.7)), width=(length-1.42)/n
    put(0,yard,.53,length-.84,1.07,1.32,iron)
    put(0,yard+1.03,.58,length-.8,.14,1.39,frame)
    put(0,yard+5.71,1.46,length-.43,.31,3.14,frame)
    put(0,yard+5.56,2.88,length-.73,.17,.29,iron)
    for (let i=0;i<n;i++) {
      const u=(i-(n-1)*.5)*width
      put(u,yard+1.16,.05,width-.36,4.56,.22,iron)
      put(u,yard+1.16,.16,width-1.23,4.06,.14,tint,SHUTTER)
      put(u,yard+5.17,.24,width-1.04,.56,.64,frame)
      for (const j of [-1,1]) {
        const a=u+j*(width*.5-.51)
        put(a,yard+1.16,.24,.22,4.48,.74,frame)
        put(a,yard+.19,1.31,.44,.95,.44,edge)
        put(a-j*.58,yard+.37,1.38,.57,.84,.36,iron)
      }
      put(u,yard+5.54,1.86,2.72,.18,.34,dye(sodium,.98))
      source(u,yard+5.45,1.86,sodium,1.94)
    }
    // Keep the truck out of the protected apron on the short setbacks.
    if (distance>40 && distance<116 && rnd()<.41) {
      const u=(Math.floor(rnd()*n)-(n-1)*.5)*width
      const cab:RGB=rnd()<.5?[.087,.112,.124]:[.118,.061,.022]
      put(u,yard+.46,4.41,2.11,.61,5.52,iron)
      put(u,yard+1.05,3.62,2.46,2.57,4.21,frame)
      put(u,yard+.62,6.57,2.31,2.31,1.6,cab)
      put(u,yard+1.77,6.57,2.39,.89,1.66,iron)
      put(u,yard+.56,7.44,2.38,.31,.23,frame)
      for (const j of [-1,1]) {
        put(u+j*.89,yard+.94,7.38,.47,.26,.09,dye(soft,.24))
        for(const v of [2.68,6.35]) put(u+j*.98,yard,v,.38,.92,.93,[.004,.005,.007])
      }
    }
    return
  }
  if (h<14) return
  const floors=Math.round(h/3.18), pitch=h/floors
  const sign=opening || x===-52 && z===447 || distance<79 && h>21 && rnd()<(style===HOTEL?.51:.19)
  const flat=style===FLATS
  const inset=flat?1.77:.71
  if (sign) {
    const width=opening?3.43:2.38+rnd()*.94,height=width*4
    const at=length*(opening?.14:.253)
    const y=opening?top-height+2.83:Math.min(top-height+.45,14.3+rnd()*10)
    const id=opening?0:x===-52?4:style===HOTEL?2:style===GLASS?5:Math.floor(8*rnd())
    if (opening) put(at,top,.02,.89,2.3,.69,frame,-1,1,1)
    for(const dy of [1.3,height-1.3]) {
      put(at,y+dy,inset*.5+.54,.74,.3,inset+1.29,frame,-1,1,1)
      put(at,y+dy-.54,.12,1.14,1.32,.42,iron,-1,1,1)
    }
    put(at,y,width*.5+inset,.59,height,width,iron,12+id,opening?1.14:1.2,1)
    put(at,y+height,width*.5+inset,.71,.22,width+.17,frame,-1,1,1)
    put(at,y,width+inset,.51,height,.19,iron,-1,1,1)
    for (const dy of [.69,height-.92]) put(at,y+dy,width+inset+.11,.42,.22,.07,soft,-1,1,1)
  }
  if (flat) {
    const stair=opening || rnd()<.57
    // Keep the stair and vertical blade on separate bays. Each run
    // carries both a full-depth side return and a rail at adult height.
    const u=-.182*length
    const wall:RGB=[.039,.044,.054], rail:RGB=rnd()<.38?[.048,.067,.077]:[.078,.063,.044]
    if (stair) {
      put(u,yard,.046,6.17,h,.12,iron)
      for (const q of [-1,1]) put(u+q*2.8,yard,2.87,.17,h+.12,.17,frame)
      put(u,top-.23,1.45,6.28,.28,3.09,wall)
      const yaw=alongX?(k>0?0:Math.PI):-k*Math.PI*.5
      for (let i=0;i<floors-1;i++) {
        city.stair(alongX?ex+u:ex,yard+i*pitch,alongX?ez:ez+u,yaw,pitch)
      }
    }
    function balconies(l:number,r:number) {
      if (r-l<2.9) return
      const a=(l+r)/2,n=Math.ceil((r-l)/7.85)
      for (let j=0;j<=n;j++) {
        const end=j===0||j===n
        put(l+j*(r-l)/n,yard+pitch-.21,.77,end?.24:.12,h-pitch+.22,1.59,wall)
      }
      for (let i=1;i<floors;i++) {
        const y=yard+i*pitch
        put(a,y-.22,.79,r-l,.22,1.7,frame)
        put(a,y,1.52,r-l,.96,.136,rail,SCREEN)
        put(a,y+.96,1.52,r-l,.096,.18,[.123,.13,.135])
      }
      for (const j of [-1,1]) {
        const end=a+j*(r-l)*.5
        put(end,yard,1.68,.13,h,.13,frame)
        put(end,yard+.11,1.72,.34,.51,.23,iron)
      }
      put(a,top-.19,.79,r-l+.23,.29,1.75,frame)
    }
    const edge=.5*length-.64
    if (stair) {
      balconies(-edge,u-3.26)
      balconies(u+3.26,edge)
    } else balconies(-edge,edge)
    if (distance<64) {
      put(edge-1.94,yard,.26,3.66,pitch-.23,.59,iron)
      put(edge-1.94,yard,.61,3.48,2.49,.15,frame,SHUTTER)
      put(edge-1.94,yard+2.49,1.37,4.14,.32,2.94,frame)
      put(edge-1.94,yard+2.34,2.33,2.65,.15,.14,dye(sodium,1.27))
    }
  } else if (style===HOTEL) {
    // Guest rooms sit between projecting cheeks. Reserve the last bay
    // for the service lift. Double-height glazing belongs to the lobby.
    const bays=Math.max(3,Math.round(length/3.32))
    const end=pitch*2
    for (let j=0;j<=bays;j++) {
      put(length*(j/bays-.5),yard+end,.29,.37,h-end+.3,.82,frame)
    }
    for (let i=2;i<floors;i+=2) {
      put(0,yard+i*pitch-.19,.41,length+.32,.33,1.23,frame)
    }
    put(0,yard,.09,length,end,.21,iron,GLASS,.72)
    put(0,yard+end-.44,.91,length+.62,.51,2.21,iron)
    put(0,yard+end-.42,2.02,length+.71,.17,.11,dye(sodium,.24))
    for (const q of [-1,1]) {
      put(q*3.3,yard,2.48,.34,3.87,.34,frame)
      put(q*1.57,yard,.21,.19,3.72,.44,frame)
    }
    put(0,yard+3.83,1.49,8.16,.6,3.12,iron)
    put(0,yard+3.76,2.78,6.98,.12,.19,dye(sodium,.82))
    source(0,yard+3.62,2.74,sodium,1.74)
  } else if (style!==GLASS && (x===-52 || rnd()<.62)) {
    const floors=Math.round(h/3.61)
    for (let i=1;i<floors;i++) {
      put(0,yard+(i+.16)*h/floors,.41,length+.37,.31,1.09,frame)
    }
    const u=-.31*length
    put(u,yard,.46,5.6,h+2.52,1.29,iron)
    put(u,yard+.62,1.11,4.33,h+.75,.22,frame,HOTEL,.67)
    for (const j of [-1,1]) put(u+2.44*j,yard,1.16,.34,h+2.51,.42,frame)
    put(u,top+2.38,.44,6.19,.33,1.93,frame)
    put(u,yard+3.89,1.43,6.51,.45,3.12,iron)
    put(u,yard+3.74,2.72,5.32,.15,.21,dye(sodium,.91))
    source(u,yard+3.59,2.69,sodium,1.58)
  } else if (style===GLASS || h>56) {
    const tint=dye(soft,rnd()<.33?.49:.18)
    const band=Math.min(h-2,19.1+rnd()*16)
    for (const q of [-1,1]) {
      put(q*length*.33,yard,.36,.43,h+1.78,.73,frame)
      put(q*length*.33,top-band,.75,.24,band+.83,.14,tint)
    }
    put(0,top-band,.22,length+.43,.78,1.17,iron)
    put(0,top-band+.77,.28,length+.44,.23,1.14,tint)
  } else {
    const u=-.29*length
    const height=Math.min(h,22.5+rnd()*11)
    for (let i=0;i<4;i++) {
      const v=u+.57*i
      put(v,yard,.46,.29,height,.29,i===2?frame:iron)
    }
    for (let i=3;i<height;i+=4.5) put(u+.88,yard+i,.32,2.37,.17,1,frame)
    put(u+.88,yard+height,.33,3.14,.61,1.92,iron)
    source(u+.88,yard+height-.13,1.16,sodium,1.56)
  }
}
