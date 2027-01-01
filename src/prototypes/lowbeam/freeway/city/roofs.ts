import { dye, GLASS, type RGB } from '../../harbour/surfaces.ts'
import { ENTRY, PLANT, PLATE, PLAZA, RAKE, SCREEN, SLOPE, TERRACE, type Blocks } from './blocks.ts'
import { yard } from './shore.ts'

const alloy:RGB=[.044,.061,.078], dark:RGB=[.009,.014,.024], rim:RGB=[.077,.095,.111]
const ice:RGB=[.31,.64,.92], brass:RGB=[.96,.57,.25]

// Fold the roof over an actual volume. The top of the rake and the
// underside of the coping share a plane, including on a mirrored bay.
export function roof(city:Blocks, x:number,y:number,z:number,w:number,h:number,d:number,
                     rise:number,wall:RGB,cap:RGB,level:number) {
  city.box(x,y,z,w,h,d,wall,RAKE,rise,level)
  city.box(x,y+h+Math.abs(rise)*.5-.04,z,w+.32,.38,d+.39,cap,SLOPE,rise*(w+.32)/w,level)
}

// The gap between these two offices frames the fork. Their recessed
// lobbies stand behind the V supports and a continuous transfer beam.
export function landmark(city:Blocks,x:number,z:number,w:number,d:number,h:number,
                         colour:RGB,gain:number,stepped:boolean) {
  const top=yard+h, rise=11.9, tint=stepped?brass:ice
  const box=city.box.bind(city)
  box(x,yard+rise,z,w,h-rise,d,colour,GLASS,gain*.87)
  // Stay inside the six-metre lot reservation. The paving passes beneath
  // the feet and the canopy, with a continuous reveal at the outer kerb.
  // The west pavement shares its outer edge with the through street at
  // X = −130. Leave room there for the traffic lane and its footway.
  const walk=x<0?2.6:5.2
  box(x,yard,z,w+2*walk,.145,d+10.4,[.033,.04,.049],PLAZA,walk,1)
  box(x,yard,z,w-7.8,rise,d-7.8,alloy,GLASS,.39)
  box(x,yard+rise-.99,z,w+.8,1.42,d+.8,alloy)
  box(x,yard+rise+.4,z,w+.92,.24,d+.92,dye(tint,.28))
  for (const side of [-1,1]) for (const k of [0,1]) {
    const length=k?d:w,axis=k?Math.PI*.5:0
    const put=(u:number,y:number,v:number,width:number,height:number,depth:number,
               rgb:RGB,style=-1,r=1,detail=1)=>{
      const edge=side*((k?w:d)*.5+v)
      city.box(x+(k?edge:u),y,z+(k?u:edge),width,height,depth,rgb,style,r,detail,axis)
    }
    for (let j=0;j<8;j++){
      const pitch=(length-4)/8
      put((j-3.5)*pitch,yard+5.41,-1.13,pitch+.12,1.34,1.59,rim,SLOPE,j%2?11.18:-11.18)
      if (j%2===0) {
        const u=(j-3)*pitch
        put(u,yard+.14,-1.13,1.85,.21,2.24,dark,-1,1,2)
        put(u,yard+.35,-1.13,1.53,.24,1.91,alloy,-1,1,2)
      }
    }
    const n=Math.round(length/3.32)
    for (let j=0;j<=n;j++){
      const spine=j===0||j===n||j%4===0
      put((j/n-.5)*length,yard+rise,.19,spine?.76:.25,h-rise+.31,spine?1.18:.49,
        spine?alloy:rim,-1,1,spine?1:2)
    }
    // A small glazed canopy returns to the lobby over the centre pair.
    put(0,yard,-3.75,4.8,3.7,.51,dark)
    put(0,yard+.145,-3.43,4.21,3.28,.21,alloy,ENTRY)
    put(0,yard+3.91,-3.84,length-7.6,.23,.39,alloy)
    put(0,yard+3.6,-1.95,4.87,.39,4.2,alloy)
    put(0,yard+3.48,-.52,4.59,.15,.54,dye(brass,1.28))
    put(0,yard+.15,-3.258,.089,2.31,.16,dark,-1,1,2)
    put(0,yard+2.46,-3.2,4.4,.17,.26,dark,-1,1,2)
    put(1.62,yard+1.48,-3.31,.76,.37,.065,dark,PLATE,stepped?7:6,2)
    put(1.62,yard+1.04,-3.29,.17,.25,.11,dark,-1,1,2)
    put(1.62,yard+1.21,-3.23,.1,.023,.026,dye(ice,.44),-1,1,2)
    for (const s of [-1,1]) {
      put(s*2.16,yard,-1.91,.26,3.64,.25,rim)
      put(s*1.11,yard+.14,-3.23,.13,3.42,.2,rim,-1,1,2)
      put(s*.15,yard+1.02,-3.28,.05,.61,.13,dye(brass,.27),-1,1,2)
    }
    put(0,top-21,.56,length+1.78,.71,1.49,alloy)
  }
  const band=top-h*(stepped?.31:.24)
  box(x,band,z,w+1.88,3.57,d+1.88,dark,SCREEN)
  for(const f of [band,band+3.44,top]){
    box(x,f-.3,z,w+2.14,.67,d+2.14,rim)
    box(x,f+.31,z,w+2.28,.27,d+2.28,dye(tint,.47))
  }
  if (stepped) {
    for (let j=0;j<3;j++) {
      const y=top+.58+6.4*j,a=w-7.1-j*11,b=d-5-j*9
      box(x,y,z,a,6.4,b,alloy,j===0?GLASS:SCREEN,.7)
      box(x,y+5.69,z,a+.9,.52,b+.9,rim)
      box(x,y+6.18,z,a+1,.25,b+1,dye(tint,.77))
    }
    for (const s of [-1,1]) {
      const m=x+s*6
      box(m,top+19.76,z,1.7,3.1,1.67,alloy)
      box(m,top+22.86,z,.52,10,.52,rim)
      city.beacon(m,top+33,z,1.53)
    }
  } else {
    const slope=x<0?-17:17
    roof(city,x,top+.58,z,w,3.7,d,slope,alloy,dye(tint,1.13),0)
    for (const s of [-1,1]){
      for (let i=0;i<=8;i++) {
        const u=(i/8-.5)*w,height=12.2+u*slope/w
        box(x+u,top+.58,z+s*d*.5,.46,height,.75,i%8===0?dye(tint,.64):rim)
      }
    }
    const m=x+Math.sign(slope)*(w*.5-4)
    box(m,top+19.8,z,3.2,2.63,3.16,dark)
    box(m,top+22.42,z,.64,15,.64,rim)
    box(m,top+29.93,z,4.32,.46,.44,alloy)
    city.beacon(m,top+37.67,z,3.7)
  }
  for (const s of [-1,1]) {
    city.lamp([x+s*w*.48,top+.59,z+s*d*.48],tint,2.14,6.15)
  }
}

// On the waterfront a long upper slab steps down to the public frontage.
// Keep the complete assembly inside the surveyed lot. The inner slab still
// represents the roofline when only distant streets are in view.
export function terraces(city:Blocks,x:number,z:number,w:number,d:number,h:number,face:number,
                         style:number,colour:RGB,gain:number,light:RGB) {
  const front=Math.abs(face)===2, side=Math.sign(face)
  const width=front?w:d, depth=front?d:w
  const pitch=style===GLASS?3.78:3.61, floors=Math.round(h/pitch)
  const rise=Math.trunc(floors*.14)*pitch, low=Math.trunc(floors*.39)*pitch
  const span=depth*.14, core=depth-3*span
  const seating=width>=30 && span>=4.5
  const place=(u:number,y:number,v:number,a:number,height:number,b:number,
               colour:RGB,skin=-1,power=1,detail=1)=>{
    const along=side*(depth*.5-v)
    city.box(x+(front?u:along),y,z+(front?along:u),front?a:b,height,front?b:a,colour,skin,power,detail)
  }
  const back=depth-core*.5, top=yard+h
  place(0,yard,back,width,h,core,colour,style,gain,0)
  place(0,top-.36,back,width+.92,.92,core+.93,alloy,-2,1,0)
  place(width*.18,top+.56,back,width*.37,4.26,core*.66,dark,SCREEN,1,0)
  place(width*.18,top+4.82,back,width*.37+.59,.4,core*.66+.59,rim,-2,1,0)
  if (depth>=23) {
    for (const v of [-1,1]) {
      const u=-width*.244,offset=back+v*core*.166
      place(u,top+.56,offset,3.36,.25,3.25,dark,-1,1,2)
      place(u,top+.81,offset,3.16,1.72,3.04,alloy,PLANT,1,2)
      const run=width*.239-1.54
      place(u+1.54+run*.5,top+1.39,offset,run,.74,1.19,rim,-1,1,2)
      if (run>5) {
        for(let j=3;j<run-.75;j+=3.7) {
          place(u+1.54+j,top+.56,offset,.22,.88,1.27,dark,-1,1,2)
          place(u+1.54+j,top+1.38,offset,.16,.79,1.26,alloy,-1,1,2)
        }
      }
    }
  }
  for (let i=0;i<3;i++) {
    const level=low+rise*i, v=span*(i+.5)
    place(0,yard,v,width-i*.08,level,span+.04,colour,style,gain*.89,1)
    place(0,yard+level-.32,v,width+1.2,.71,span+.85,rim,seating?TERRACE:-2,face)
    place(0,yard+level+.37,v-span*.5,width+.75,1.04,.16,alloy,SCREEN,1,2)
    place(0,yard+level-.37,v-span*.5-.42,width+1.14,.22,.11,dye(light,.38))
    if (seating) {
      // Set the door behind a small weather hood. The gap between the
      // benches leaves the full path from the core to the outer rail.
      const y=yard+level+.39, rear=v+.5*span
      place(0,y,rear-.13,3.08,2.56,.38,dark,ENTRY,1,2)
      place(0,y+2.54,rear-.57,3.71,.22,1.37,alloy,-1,1,2)
      for (const s of [-1,1]) {
        const u=s*width*.235
        place(u,y,v+.12,6.1,.78,1.09,alloy,SCREEN,1,2)
        place(u,y+.78,v+.12,6.29,.12,1.24,dark,-1,1,2)
        for(const k of [-1,1]) place(u+k*1.68,y,v-.89,.32,.36,.49,dark,-1,1,2)
        place(u,y+.36,v-.89,4.48,.112,.61,[.092,.064,.047],-1,1,2)
      }
    }
    for (const s of [-1,1]) {
      place(s*(width*.5+.18),yard+level+.38,v,.19,1.06,span+.19,alloy,SCREEN,1,2)
      place(s*(width*.5-.29),yard,v-span*.5+.38,.78,level,.76,alloy)
    }
  }
  for(const s of [-1,1]){
    place(s*(width*.5-.53),yard,depth-1.96,1.5,h+2,4.18,rim)
    place(s*(width*.5+.26),top-h*.24,depth-1.96,.25,h*.24+1.94,.47,dye(light,.42))
  }
  return low
}
