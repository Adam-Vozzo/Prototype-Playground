// Static pieces use the same metre-based quad builder as Bay 06. Face
// coordinates feed both the offline light pass and the indexed meshes.
import { Frame, paint, steel, black, iron, zinc, type Finish } from '../workshop/model.ts'

export const quay=paint(0x225058), lacquer=paint(0xb53b22), cream=paint(0xdecda3)
export const ledge=steel(0x9a9c93), rim=steel(0x555959), tar=paint(0x1b2022)
export const amber=0xffba70, ice=0xc7faff, bone=0xffe7b4
export const tile:Finish=[0xdbcda4,8], lino:Finish=[0x83674c,1]
export const pane:Finish=[0xffffff,9]
export const signal=(color:number,power:number):Finish=>[color,10,power]
export const ink=(slot:number,power=0,tint=0xffffff):Finish=>[tint,20+slot,power]

/** Extruded surround. Dimensions are outside measurements and y is the sill. */
export function border(p:Frame,x:number,y:number,z:number,w:number,h:number,lip:number,d:number,f:Finish) {
  for(const s of [-1,1]){
    p.box(x,y+(h-lip)*(s+1)/2,z,w,lip,d,f)
    p.box(x+s*(w-lip)*.5,y+lip,z,lip,h-2*lip,d,f)
  }
}

export function screw(p:Frame,x:number,y:number,z:number,r=.009,f:Finish=zinc) {
  p.tube([x,y,z-.003],[x,y,z+.003],r,f,6,r*.87)
}

export function grille(p:Frame,x:number,y:number,z:number,w:number,h:number,count:number,f:Finish=iron) {
  p.box(x,y,z,w,h,.017,black)
  for(let i=0;i<count;i++){
    const b=y+h*(i+.28)/count
    p.face([x-w*.49,b,z+.03],[x+w*.49,b,z+.03],[x+w*.49,b+h*.67/count,z+.008],[x-w*.49,b+h*.67/count,z+.008],f)
    p.box(x,b-.005,z+.028,w*.978,.006,.006,f)
  }
  border(p,x,y-.008,z+.017,w+.018,h+.016,.009,.026,rim)
}

// Rounded front corners wrap around the carcass. Preserve a straight
// centre section for the doors, visible gaskets and illuminated panels.
export function casing(p:Frame,x:number,y:number,z:number,w:number,h:number,d:number,r:number,f:Finish) {
  const back=z-d
  p.front(x,y,z,w-r*2,h,f)
  p.at(x,0,back,Math.PI).front(0,y,0,w,h,f)
  p.horizontal(x,y+h,(z-r+back)*.5,w,d-r,f)
  p.horizontal(x,y,(z-r+back)*.5,w,d-r,f,true)
  p.horizontal(x,y+h,z-r*.5,w-r*2,r,f)
  p.horizontal(x,y,z-r*.5,w-r*2,r,f,true)
  for(const s of [-1,1]) {
    const o=p.at(x,y,z-r)
    o.at(s*w*.5,0,-(d-r)*.5,s*Math.PI/2).front(0,0,0,d-r,h,f)
    const cx=s*(w*.5-r)
    for(let j=0;j<4;j++){
      const a=(s===1?j:j-4)*Math.PI/8,b=a+Math.PI/8
      const l=cx+Math.sin(a)*r,u=cx+Math.sin(b)*r
      const q=Math.cos(a)*r,t=Math.cos(b)*r
      o.face([l,0,q],[u,0,t],[u,h,t],[l,h,q],f)
      o.face([cx,h,0],[l,h,q],[u,h,t],[cx,h,0],f)
      o.face([cx,0,0],[u,0,t],[l,0,q],[cx,0,0],f)
      // Use Frame's a === d convention for the two cap triangles.
      const faces=o.model.faces
      for(let k=faces.length-2;k<faces.length;k++)faces[k].d=faces[k].a
    }
  }
}
