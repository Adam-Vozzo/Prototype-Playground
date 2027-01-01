import * as T from 'three';
import { route } from './route.ts';

type P=[number,number,number]; // lateral x, height, station along the road
export class MeshWriter {
  xyz:number[]=[];street:number[]=[];colors:number[]=[];indices:number[]=[];
  p=new T.Vector3(); tone=new T.Color();
  quad(a:P,b:P,c:P,d:P,color:number,type=0,shade=1){
    const idx=this.xyz.length/3;
    const rgb=this.tone.setHex(color).multiplyScalar(shade);
    for(const [x,y,s] of [a,b,c,d]){
      route.at(s,x,y,this.p).toArray(this.xyz,this.xyz.length);
      this.street.push(x,y,s);this.colors.push(rgb.r,rgb.g,rgb.b,type);
    }
    this.indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
  }
  sheet(x:number,h:number,X:number,H:number,s:number,end:number,c:number,type=0,shade=1,step=3){
    for(let i=s;i<end-.0001;i+=step){
      const j=Math.min(end,i+step);
      this.quad([x,h,i],[X,H,i],[X,H,j],[x,h,j],c,type,shade);
    }
  }
  box(x:number,y:number,s:number,w:number,h:number,len:number,col:number,type=3,shade=1){
    const l=x-w*.5,r=x+w*.5,a=y-h*.5,b=y+h*.5,z=s-len*.5,Z=s+len*.5;
    this.quad([l,a,z],[r,a,z],[r,b,z],[l,b,z],col,type,shade);
    this.quad([l,a,Z],[r,a,Z],[r,b,Z],[l,b,Z],col,type,shade*.7);
    this.quad([l,a,z],[l,b,z],[l,b,Z],[l,a,Z],col,type,shade*.89);
    this.quad([r,a,z],[r,b,z],[r,b,Z],[r,a,Z],col,type,shade*.97);
    this.quad([l,b,z],[r,b,z],[r,b,Z],[l,b,Z],col,type,shade*1.08);
    this.quad([l,a,z],[r,a,z],[r,a,Z],[l,a,Z],col,type,shade*.52);
  }
  beam(a:P,b:P,width:number,col:number,type=3,shade=1){
    const [x,y,s]=a,[X,Y,S]=b;
    const m=Math.hypot(Y-y,X-x)||1;
    const u=(Y-y)*width*.5/m,v=(x-X)*width*.5/m;
    this.quad([x+u,y+v,s],[x-u,y-v,s],[X-u,Y-v,S],[X+u,Y+v,S],col,type,shade);
    this.quad([x,y,s-width*.5],[x,y,s+width*.5],[X,Y,S+width*.5],[X,Y,S-width*.5],col,type,shade*.8);
  }
  // Straight sections stay straight between two anchors even when the deck
  // curves beneath them. End caps are usually buried in a casting.
  tube(a:P,b:P,width:number,col:number,type=3,shade=1,sides=6,tip=width){
    const i=this.xyz.length/3;
    const start=route.at(a[2],a[0],a[1]),end=route.at(b[2],b[0],b[1]);
    const v=end.clone().sub(start).normalize();
    const u=route.frame(a[2]).r.clone();
    if(Math.abs(u.dot(v))>.9)u.set(0,1,0);
    const normal=v.clone().cross(u).normalize();
    u.crossVectors(normal,v);
    for(let j=0;j<sides;j++){
      const f=(j+.5)*Math.PI*2/sides;
      const x=Math.cos(f),y=Math.sin(f);
      const rgb=this.tone.setHex(col).multiplyScalar(shade*(.84+.16*y+.115*x));
      this.p.copy(start).addScaledVector(u,x*width*.5).addScaledVector(normal,y*width*.5).toArray(this.xyz,this.xyz.length);
      this.p.copy(end).addScaledVector(u,x*tip*.5).addScaledVector(normal,y*tip*.5).toArray(this.xyz,this.xyz.length);
      this.street.push(...a,...b);this.colors.push(rgb.r,rgb.g,rgb.b,type, rgb.r,rgb.g,rgb.b,type);
      const l=i+j*2,r=i+((j+1)%sides)*2;
      this.indices.push(l,l+1,r,r,r+1,l+1);
    }
  }
  mesh(mat:T.Material){
    const g=new T.BufferGeometry();
    for(const [name,points,items] of [['position',this.xyz,3],['street',this.street,3],['coat',this.colors,4]] as const)
      g.setAttribute(name,new T.Float32BufferAttribute(points,items));
    g.setIndex(this.indices);g.computeBoundingSphere();
    return new T.Mesh(g,mat);
  }
}
