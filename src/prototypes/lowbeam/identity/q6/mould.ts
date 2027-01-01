import * as T from 'three';

// Kogane Q6 section, in mm. The pin is the origin, running along X. Both
// castings have a 50 × 86.5 outline beginning 2.5 from the pin. The two
// key surfaces close against silicone stops, never against the LCD. This
// small compound-curvature mould is separate from the metre-scale car kit.
export type Finish=readonly [colour:number,roughness:number,specular:number,glow?:number];
export type XY=readonly [number,number];
export type Ring=readonly [points:readonly XY[],z:number,dye?:Finish];
export type Ink=readonly [u:number,v:number,w:number,h:number];
export const resin:Finish=[0xc61b17,.33,.058];
export const cherry:Finish=[0xa3120d,.39,.048];
export const keycap:Finish=[0x242b30,.4,.064];
export const shade:Finish=[0x110d13,.67,.027];
export const rubber:Finish=[0x2d2e32,.78,.031];
export const alloy:Finish=[0x898681,.27,.42];
export const glass:Finish=[0x12161d,.10,.074];
export const white:Finish=[0xf2fbff,.44,.028,.49];

const PI=Math.PI;
export function contour(x:number,y:number,w:number,h:number,r:number,steps=5,foot=r){
 const ring:XY[]=[];
 for(let side=0;side<4;side++){
   const up=side===1||side===2,right=side<2;
   const rr=Math.max(.001,Math.min(up?r:foot,w/2-.0001,h/2-.0001));
   const cx=x+(right?1:-1)*(w/2-rr),cy=y+(up?1:-1)*(h/2-rr);
   for(let j=0;j<=steps;j++){
     const a=(side-1+j/steps)*PI/2;
     ring.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);
   }
 }
 return ring;
}

export function circle(x:number,y:number,r:number,n=32):XY[]{
 return Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*PI/n),y+r*Math.sin(i*2*PI/n)]);
}

const pigments=new Map<number,T.Color>();
export class Press {
 private pos:number[]=[];
 private dye:number[]=[];
 private finish:number[]=[];
 private uv:number[]=[];
 private idx:number[]=[];
 private xf=new T.Matrix4();
 private point=new T.Vector3();
 key=0;
 // Rotate local stamp tools around their base. The returned mesh bakes all
 // fitting transforms once. Neither the pin nor the two leaves share vertices.
 at(x:number,y:number,z:number,rx:number,ry:number,rz:number,build:()=>void){
  const old=this.xf;
  this.xf=old.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'ZYX')).setPosition(x,y,z));
  build();
  this.xf=old;
 }
 private vertex(x:number,y:number,z:number,finish:Finish,u=-1,v=-1){
   const p=this.point.set(x,y,z).applyMatrix4(this.xf);
   this.pos.push(p.x,p.y,p.z);
   let c=pigments.get(finish[0]);
   if(!c){c=new T.Color(finish[0]);pigments.set(finish[0],c);}
   this.dye.push(c.r,c.g,c.b);
   this.finish.push(finish[1],finish[2],finish[3]??0,this.key);
   this.uv.push(u,v);
 }
 // Profiles run from the back to the front. Return the last ring inward
 // and down to cut an actual speaker well, key surround or glazing rebate.
 spin(f:Finish,rows:readonly Ring[],front=true,back=true){
  const n=rows[0][0].length;
  for(let j=0;j<rows.length;j++){
    const [outline,z,paint]=rows[j],off=this.pos.length/3;
    for(let i=0;i<n;i++){
     this.vertex(outline[i][0],outline[i][1],z,paint??f);
     if(j===0)continue;
     const a=off+i,b=off+(i+1)%n;
     this.idx.push(a-n,b-n,b,a-n,b,a);
    }
  }
  const cap=(row:Ring,reverse:boolean)=>{
    const [outline,z,paint]=row,off=this.pos.length/3;
    for(const [x,y] of outline)this.vertex(x,y,z,paint??f);
    for(let i=1;i<n-1;i++){
     if(reverse)this.idx.push(off,off+i+1,off+i);
     else this.idx.push(off,off+i,off+i+1);
    }
  };
  if(back)cap(rows[0],true);
  if(front)cap(rows[rows.length-1],false);
 }
 plate(f:Finish,x:number,y:number,z:number,w:number,h:number,r:number,depth:number,bevel=.12,n=5){
   const d=Math.max(.001,Math.min(bevel,w*.32,h*.32,depth*.48));
   const ring=(a:number,b:number):Ring=>[contour(x,y,w-a*2,h-a*2,r-a,n),z-b];
   this.spin(f,[ring(d,depth),ring(0,depth-d),ring(0,d),ring(.3*d,.3*d),ring(d,0)]);
 }
 stud(f:Finish,x:number,y:number,z:number,r:number,d:number,b=.08,n=28){
   const edge=Math.min(b,r*.68,d*.49);
   this.spin(f,[[circle(x,y,r-edge,n),z-d],[circle(x,y,r,n),z-d+edge],
    [circle(x,y,r,n),z-edge],[circle(x,y,r-edge*.28,n),z-edge*.18],[circle(x,y,r-edge,n),z]]);
 }
 torus(f:Finish,x:number,y:number,z:number,r:number,inner:number,h:number,n=36){
   const e=Math.min((r-inner)*.25,h*.32);
   this.spin(f,[[circle(x,y,r,n),z-h],[circle(x,y,r,n),z-e],[circle(x,y,r-e,n),z],
    [circle(x,y,inner+e,n),z],[circle(x,y,inner,n),z-e],[circle(x,y,inner,n),z-h]],false,false);
 }
 label(uv:Ink,x:number,y:number,z:number,w:number,h:number,finish:Finish=white){
  const i=this.pos.length/3;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   this.vertex(x+w*(a-.5),y+h*(b-.5),z,finish,uv[0]+uv[2]*a,1-uv[1]-uv[3]*(1-b));
  }
  this.idx.push(i,i+1,i+2,i,i+2,i+3);
 }
 object(name:string,material:T.ShaderMaterial){
  const g=new T.BufferGeometry();
  g.setIndex(this.idx);
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
  g.setAttribute('pigment',new T.Float32BufferAttribute(this.dye,3));
  g.setAttribute('stock',new T.Float32BufferAttribute(this.finish,4));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m=new T.Mesh(g,material);m.name=name;
  return m;
 }
}
