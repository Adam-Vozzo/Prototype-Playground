import * as T from 'three'
import { dye, FLATS, GLASS, HOTEL, OFFICE, random, SHED, type RGB } from '../../harbour/surfaces.ts'
import { SIGNS } from '../../harbour/signs.ts'
import { sodium } from '../../harbour/water.ts'
import { DOCK, ENTRY, PLANT, PLATE, SCREEN, SHUTTER, WALK, type Blocks } from './blocks.ts'
import { yard } from './shore.ts'

// The last two unused rows of the harbour lettering sheet fit eight
// blade signs. Their foot holds six bay numbers and the two lobby plates.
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
    g.fillStyle=i<6?'#10272b':i===6?'#1b4059':'#593620'
    g.fillRect(x-23,-23,46,22)
    g.fillStyle='#e4dcca'
    if(i<6) {
      g.font='bold 20px Arial, sans-serif'
      g.fillText('0'+(i+1),x,-11,42)
    }else{
      g.font='bold 13px Arial, sans-serif'
      g.fillText('NQ',x-10,-11,20)
      g.fillRect(x+2,-19,1,14)
      g.font='bold 17px Arial, sans-serif'
      g.fillText(i===6?'W':'E',x+12,-11,15)
    }
    g.fillStyle=colour
    g.shadowColor=colour
    g.shadowBlur=1.7
    g.fillRect(x-19,-187,38,2)
    g.fillRect(x-19,-31,38,2)
    const step=144/label.length
    g.font='700 '+Math.min(32,step*.89)+'px sans-serif'
    for (let k=0;k<label.length;k++) g.fillText(label[k],x,-179+step*(k+.5),36)
    g.restore()
  }
  const data=atlas.image.data as Uint8Array
  data.set(g.getImageData(0,0,384,192).data,(SIGNS*768+576)*384*4)
}

const iron:RGB=[.013,.019,.026], frame:RGB=[.054,.063,.071]
const soft:RGB=[.51,.69,.89]

// Work on the freeway's own copy. The port, containers and lettering keep
// their stock pixels. RGB is light through the opening, A is reflectance.
// Variations live in the mip chain, so a lit room stays lit in the mirror.
export function occupancy(atlas:T.DataArrayTexture) {
  const pixels=atlas.image.data as Uint8Array, rnd=random(885311)
  const white:RGB[]=[[188,218,242],[228,234,215],[165,204,197],[238,209,167]]
  const amber:RGB[]=[[250,165,86],[232,184,110],[250,130,49],[138,171,217]]
  for(const style of [OFFICE,GLASS,FLATS,HOTEL]) {
    const office=style===OFFICE || style===GLASS, flat=style===FLATS
    for(let y=0;y<48;y++) {
      // Fit out a whole tenancy together, then let the last desk, meeting
      // room and cleaner's light break up an otherwise continuous band.
      const late=office && rnd()<(style===GLASS?.24:.16)
      // A fully lit floor subtends far more glass than a single open
      // suite. Reserve the strongest light for the isolated work lamps.
      const gain=style===GLASS?(late?.55:.91):office?(late?.66:.95):flat?.83:1.28
      const floor=white[Math.floor(rnd()*4)]
      let end=0, power=0,colour=floor
      for(let x=0;x<24;x++){
        if(x===end) {
          end=x+(office?2+Math.floor(rnd()*5):1)
          const open=rnd()<(office?(late?.82:.111):flat?.21:.25)
          colour=office && rnd()<.84?floor:amber[Math.floor(rnd()*4)]
          power=open?.19+.69*rnd()**1.7:0
        }
        const service=style===HOTEL && x%12===0
        const light=service?amber[1]:colour
        let level=service?.31:power*(.64+.36*rnd())
        if(office && level && rnd()<.16) level*=.08
        if(!level && rnd()<.086) level=.017+.046*rnd()
        level=Math.min(1,level*gain)
        const narrow=flat && x%4===2
        const jamb=office?0:narrow?5:flat?2:4
        const sill=office?(style===GLASS?2:5):narrow?6:flat?1:4
        const head=office?15:13
        const blind=office && rnd()<.36?7+Math.floor(7*rnd()):16
        const draw=office?0:Math.floor((narrow?2:6)*rnd())
        const part=Math.floor((office?2:4)*rnd()), flip=rnd()<.5
        const panel=157+Math.floor(39*rnd())
        for(let v=0;v<16;v++) {
          let i=4*((style*768+y*16+v)*384+x*16)
          for(let u=0;u<16;u++,i+=4) {
            const col=flip?15-u:u
            let a=panel,f=0
            if(v>=sill && v<head && u>=jamb && u<16-jamb){
              const covered=col<jamb+draw || col>=16-jamb-part || v>=blind
              const frame=u===8 || (office && u===0)
              // A shaded blind still transmits a little of the ceiling light.
              f=level*(v>=head-2?.94:.54+.021*(v-sill))
              if(covered) f*=office?(v%2?.35:.28):(u%2?.31:.19)
              if(frame) f*=.37
              a=frame?93:covered?66:34+v
            }else if(v===sill-1 || v===head) a=78
            else if(v===0 || u===0) a=115
            else if(v>head) a*=.64
            pixels[i]=light[0]*f
            pixels[i+1]=light[1]*f
            pixels[i+2]=light[2]*f
            pixels[i+3]=a
          }
        }
      }
    }
  }
}

// Two planes per room in a 128 KiB single-channel sheet. Middle grey
// transmits the room light, darker furniture occludes it. The off-white
// patches are lamps and screens. All coordinates run up from the floor.
let masks:Uint8Array|undefined
export function interiors() {
  if (!masks) {
    const data=new Uint8Array(512*256).fill(128),rnd=random(712083)
    for(let i=0;i<8;i++) {
      const paint=(row:number,x:number,y:number,w:number,h:number,value:number)=>{
        for(let v=y;v<y+h;v++){
          const offset=(row*64+v)*512+i*64+x
          data.fill(value,offset,offset+w)
        }
      }
      const u=6+Math.floor(22*rnd()), a=i%2?8:42
      // Desks at 0.75 m, one vacant meeting table, a storage wall,
      // a low-backed sofa and a clear stretch of circulation space.
      if(i<5) {
        paint(0,u,13,31,2,26)
        for(const x of [u+2,u+27]) paint(0,x,3,2,10,40)
        if(i!==0){
          const left=u+(i%2?1:15),width=i===2?6:14
          paint(0,left+2,15,2,5,35)
          paint(0,left,19,width,8,23)
          if(i===3) paint(0,left+1,20,width-2,6,188)
        }
        if(i%2===0) for(const x of [u+1,u+23])paint(0,x,8,7,14,51)
      }else if(i===5){
        paint(0,a-4,3,21,31,62)
        for(let j=0;j<4;j++) paint(0,a-2,7+j*7,17,1,111)
      }else if(i===6){
        paint(0,u,6,31,9,72)
        for(const x of [u,u+27])paint(0,x,3,4,14,45)
        paint(0,u+5,15,10,2,67)
      }
      if(i%3!==0) {
        paint(1,a,4,13,41,83)
        paint(1,a+1,5,11,39,i%3===1?112:172)
        paint(1,a+2,29,9,1,88)
      }
      if(i%2) for(let j=0;j<4;j++)paint(1,35,14+j*5,18,2,91)
      else paint(1,12,31,14,9,108)
      // Homes and hotel rooms have low consoles, shades, pendant lights,
      // curtains of different widths and wardrobes against the far wall.
      paint(2,u,3,26,10,51)
      if(i%2) {
        paint(2,u+6,13,1,8,44)
        paint(2,u+3,20,8,5,236)
      }else{
        paint(2,u+14,40,1,21,66)
        paint(2,u+10,38,9,4,244)
        paint(2,u+11,42,7,2,94)
      }
      paint(3,a,4,13,39,64)
      paint(3,a+6,4,1,39,38)
      paint(3,24,30,14,11,74)
      paint(3,25,31,12,9,153)
      for(let x=3;x<5+i;x+=2) paint(3,x,5,1,49,97)
    }
    masks=data
  }
  const sheet=new T.DataTexture(masks,512,256,T.RedFormat)
  sheet.generateMipmaps=true
  sheet.magFilter=T.LinearFilter
  sheet.minFilter=T.LinearMipmapLinearFilter
  sheet.needsUpdate=true
  return sheet
}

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
  if (store) {
    // The loading platform is a metre above the yard. Each shutter has
    // a top housing, two tracks, rubber dock buffers and a task light.
    const tint=dye(frame,1.38), edge:RGB=[.24,.132,.023]
    const n=Math.max(2,Math.floor((length-1)/7.7)), width=(length-1.42)/n
    // The signed bay pitch locates the actual overhead lights on both
    // levels of the apron, including the reverse side of a rotated shed.
    const pitch=width*(alongX?k:-k)
    put(0,yard,1.51,length+.78,.105,3.59,[.018,.022,.026],DOCK,pitch)
    put(0,yard,.53,length-.84,1.07,1.32,iron,DOCK,pitch)
    put(0,yard+1.03,.58,length-.8,.14,1.39,frame,DOCK,pitch)
    put(0,yard+5.71,1.46,length-.43,.31,3.14,frame)
    put(0,yard+5.56,2.88,length-.73,.17,.29,iron)
    for (let i=0;i<n;i++) {
      const u=(i-(n-1)*.5)*width
      // Close off the clerestory behind both jambs. Number the doors
      // left to right as seen from the yard, including a reversed face.
      put(u,yard+1.16,.05,width,4.56,.22,iron)
      put(u,yard+1.16,.16,width-1.23,4.06,.14,tint,SHUTTER)
      put(u,yard+5.17,.24,width-1.04,.56,.64,frame)
      put(u+Math.sign(pitch)*(1.14-width*.5),yard+5.22,.582,.89,.44,.069,iron,PLATE,pitch>0?i:n-1-i)
      for (const j of [-1,1]) {
        const a=u+j*(width*.5-.51)
        put(a,yard+1.16,.24,.22,4.48,.74,frame)
        put(a,yard+.19,1.31,.44,.95,.44,edge)
        put(a-j*.58,yard+.37,1.38,.57,.84,.36,iron)
      }
      put(u,yard+5.54,1.86,2.72,.18,.34,dye(sodium,.98))
      source(u,yard+5.53,1.86,sodium,1.58)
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
  // Distance from the end of the footway to the canopy's light. As at
  // the docks, the sign gives the outward direction in the local plan.
  const pavement=(entrance?:number)=>{
    const width=length+.78
    const offset=entrance===undefined?0:(width*.5+entrance)*(alongX?k:-k)
    put(0,yard,1.51,width,.105,3.59,[.018,.022,.026],offset?WALK:-2,offset)
  }
  if (h<14) return pavement()
  let entrance:number|undefined
  const floors=Math.round(h/3.18), pitch=h/floors
  const dispatch=x===-52 && z===447
  const sign=opening || dispatch || distance<79 && h>21 && rnd()<(style===HOTEL?.51:.19)
  const flat=style===FLATS
  const inset=flat?1.77:.71
  const at=length*(opening?.14:.253)
  let signBottom=Infinity,signTop=-Infinity
  if (sign) {
    const width=opening?3.43:2.38+rnd()*.94,height=width*4
    const y=opening?top-height+2.83:Math.min(top-height+.45,14.3+rnd()*10)
    signBottom=y
    signTop=y+height+.22
    const id=opening?0:x===-52?4:style===HOTEL?2:style===GLASS?5:Math.floor(8*rnd())
    if (opening) put(at,top,.02,.89,2.3,.69,frame,-1,1,1)
    for(const dy of [1.3,height-1.3]) {
      put(at,y+dy,inset*.5+.12,.49,.3,inset+.08,frame,-1,1,1)
      put(at,y+dy-.54,.12,1.14,1.32,.42,iron,-1,1,1)
    }
    put(at,y,width*.5+inset,.59,height,width,iron,12+id,opening?1.14:1.2,1)
    if (opening || dispatch) city.blade(ex+k*(width*.5+inset),y,ez+at,height,opening)
    put(at,y+height,width*.5+inset,.71,.22,width+.17,frame,-1,1,1)
    put(at,y,width+inset,.51,height,.19,iron,-1,1,1)
    for (const dy of [.69,height-.92]) put(at,y+dy,width+inset+.11,.42,.22,.07,soft,-1,1,1)
  }
  if (flat) {
    const stair=opening || rnd()<.57
    // Only a low, close block with enough roof depth for a duct behind
    // the existing plant. Keep the same kit on the return carriageway.
    const equipment=distance<58 && h<=64 && w>=20 && d>=24 && length>=25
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
      const bays=Math.round(length/3.95)
      const joint=(j:number)=>length*(Math.round(bays*(.5+(l+j*(r-l)/n)/length))/bays-.5)
      for (let j=0;j<=n;j++) {
        const end=j===0||j===n
        const u=end?(j===0?l:r):joint(j)
        put(u,yard+pitch-.21,.77,end?.24:.12,h-pitch+.22,1.59,wall)
        if (equipment && !end) {
          // Bolt the condenser shelf to the full-height return. Leave
          // the sliding panel behind it free and the escape bay clear.
          const offset=Math.abs(Math.round(x*31-z*43+u*7))
          for(let i=1+offset%4;i<floors;i+=4+offset%3) {
            const y=yard+i*pitch+1.72
            put(u-.55,y,.47,1.13,.092,.93,frame)
            put(u-.55,y+.092,.56,.92,.68,.47,[.112,.117,.116],PLANT,-1)
            put(u-.15,y+.09,.3,.09,pitch-2,.08,iron)
          }
        }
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
    if (equipment) {
      // Cap the existing condenser bank laid out by districts.tower.
      // The collector sits against the backs, opposite the inlet screens.
      const count=Math.min(4,Math.floor((w-5)/3.8)), first=x-w*.5+4.26
      const back=z-d*.374, run=(count-1)*3.87
      for (let i=0;i<count;i++)
        city.box(first+3.87*i,top+2.26,back,3.45,.17,3.28,frame,PLANT,1,2)
      city.box(first+run*.5,top+.51,back+1.81,run+1.37,.75,.6,frame,-1,1,2)
    }
    if (distance<64) {
      entrance=edge-1.94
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
    entrance=0
    put(0,yard+.105,.24,3.08,3.31,.19,iron,ENTRY)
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
      const y=yard+(i+.16)*h/floors
      if (y+.31<signBottom || y>signTop) put(0,y,.41,length+.37,.31,1.09,frame)
      else for(const side of [-1,1]) {
        // The projected sill must stop beside the illuminated case.
        const width=(length+.37)*.5-.45-side*at
        put(at+side*(.45+width*.5),y,.41,width,.31,1.09,frame)
      }
    }
    const u=-.31*length
    entrance=u
    put(u,yard,.46,5.6,h+2.52,1.29,iron)
    put(u,yard+.62,1.11,4.33,h+.75,.22,frame,HOTEL,.67)
    put(u,yard+.105,1.25,3.26,3.37,.16,iron,ENTRY)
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
  pavement(entrance)
}
