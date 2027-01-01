import * as T from 'three';

// Coordinates in the road frame. An anchor of 1 adds the current half
// width. It lets a single folded rail follow a widening ramp, and lets
// one piece span from that rail to the crown (anchor 0).
type Point = [x:number,h:number,z:number,anchor?:number];
type Profile = [x:number,h:number,anchor?:number];

export const concrete=0, steel=1, tile=2, grate=3, stud=4, glass=5, caution=6, drain=7, enamel=8, soffit=9;
const tint=new T.Color();

export class Form {
  xyz:number[]=[];
  anchors:number[]=[];
  inks:number[]=[];
  indices:number[]=[];
  quad(a:Point,b:Point,c:Point,d:Point,color:number,type:number,gain=1) {
    const i=this.xyz.length/3;
    tint.setHex(color).multiplyScalar(gain);
    for (const [x,h,z,k=1] of [a,b,c,d]) {
      this.xyz.push(x,h,z);
      this.anchors.push(k);
      this.inks.push(tint.r,tint.g,tint.b,type);
    }
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  // The ends of longitudinal runs are attached to successive stations.
  fold(profile:Profile[], color:number,type:number) {
    for (let i=1;i<profile.length;i++) {
      const [x,y,k]=profile[i-1], [X,Y,K]=profile[i];
      this.quad([x,y,0,k],[X,Y,0,K],[X,Y,1,K],[x,y,1,k],color,type);
    }
  }
  section(x:number,h:number,w:number,height:number,color:number,type=steel,k=1) {
    const a=x-w*.5,b=x+w*.5,c=h-height*.5,d=h+height*.5;
    this.fold([[a,c,k],[a,d,k],[b,d,k],[b,c,k],[a,c,k]],color,type);
  }
  // A rigid extrusion. The two caps are visible in mirrors and at portals.
  block(x:number,h:number,z:number,w:number,height:number,length:number,color:number,type=steel,k=1) {
    const a=x-w*.5,b=x+w*.5,c=h-height*.5,d=h+height*.5;
    const q=z-length*.5,r=z+length*.5;
    this.quad([a,c,q,k],[b,c,q,k],[b,d,q,k],[a,d,q,k],color,type);
    this.quad([a,c,r,k],[b,c,r,k],[b,d,r,k],[a,d,r,k],color,type);
    this.quad([a,c,q,k],[a,c,r,k],[a,d,r,k],[a,d,q,k],color,type);
    this.quad([b,c,q,k],[b,c,r,k],[b,d,r,k],[b,d,q,k],color,type);
    this.quad([a,d,q,k],[b,d,q,k],[b,d,r,k],[a,d,r,k],color,type);
    this.quad([a,c,q,k],[b,c,q,k],[b,c,r,k],[a,c,r,k],color,type);
  }
  // Tapered hollow stock in the transverse plane, e.g. column, neck or brace.
  tube(x:number,y:number,X:number,Y:number,r:number,R:number,color:number,n=8,z=0,k=1) {
    const length=Math.hypot(X-x,Y-y);
    const dx=(Y-y)/length, dy=(x-X)/length;
    const at=(a:number,b:number,radius:number,j:number):Point=>{
      const angle=(j+.5)*Math.PI*2/n;
      const f=Math.cos(angle)*radius;
      return [a+dx*f,b+dy*f,z+Math.sin(angle)*radius,k];
    };
    for (let j=0;j<n;j++) {
      this.quad(at(x,y,r,j),at(x,y,r,j+1),at(X,Y,R,j+1),at(X,Y,R,j),color,steel);
    }
  }
  // A tapered boss on the road-facing side of a fitting. The cap and
  // its rim share vertices around the axis.
  boss(x:number,y:number,z:number,r:number,lip:number,colour:number,n=6,k=1) {
    const i=this.xyz.length/3;
    tint.setHex(colour);
    for (let j=0;j<n;j++) {
      const angle=j*Math.PI*2/n;
      for (const a of [0,1]) {
        const d=r*(1-.12*a);
        this.xyz.push(x-a*lip,y+d*Math.sin(angle),z+d*Math.cos(angle));
        this.anchors.push(k);
        this.inks.push(tint.r,tint.g,tint.b,steel);
      }
      const b=i+j*2,c=i+(j+1)%n*2;
      this.indices.push(b,c,c+1,b,c+1,b+1);
      if (j>0 && j<n-1) this.indices.push(i+1,b+1,c+1);
    }
  }
  // A circular section along the road axis. Equal depths make an
  // annular lip. Zero exit radius closes the end with a single fan.
  ring(x:number,y:number,z:number,r:number,Z:number,R:number,colour:number,type=steel,k=1,n=12) {
    const i=this.xyz.length/3;
    tint.setHex(colour);
    const vertex=(j:number,depth:number,radius:number)=>{
      const angle=j*Math.PI*2/n;
      this.xyz.push(x+radius*Math.cos(angle),y+radius*Math.sin(angle),depth);
      this.anchors.push(k);
      this.inks.push(tint.r,tint.g,tint.b,type);
    };
    for (let j=0;j<n;j++) vertex(j,z,r);
    if (R===0) vertex(0,Z,0);
    else for (let j=0;j<n;j++) vertex(j,Z,R);
    for (let j=0;j<n;j++) {
      const b=i+j,c=i+(j+1)%n;
      if (R===0) this.indices.push(b,c,i+n);
      else this.indices.push(b,c,c+n,b,c+n,b+n);
    }
  }
  makeGeometry() {
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('anchor',new T.Float32BufferAttribute(this.anchors,1));
    g.setAttribute('ink',new T.Float32BufferAttribute(this.inks,4));
    g.setIndex(this.indices);
    return g;
  }
}

// Instance payload is two station addresses, the side of the carriageway
// and one fitting option. There is no per-copy matrix or copied vertex data.
export class Batch {
  mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  stamps:T.InstancedBufferAttribute;
  used=0;
  minDistance:number;
  maxDistance:number;
  constructor(group:T.Group,name:string,form:Form,material:T.ShaderMaterial,capacity:number,min=0,max=Infinity) {
    const geo=form.makeGeometry();
    this.minDistance=min;
    this.maxDistance=max;
    this.stamps=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('stamp',this.stamps);
    this.mesh=new T.Mesh(geo,material);
    this.mesh.name=name;
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    group.add(this.mesh);
  }
  // Cull individual rigid fittings against their surveyed centreline
  // stations. A whole tile can be 96 m long. Continuous runs must keep
  // identical station breaks, so those still use include() below.
  fittings(rows:number[],distance:number,at:Float32Array,eye:T.Vector3,scale:number) {
    if (distance>=this.maxDistance) return;
    const near2=(this.minDistance/scale)**2,far2=(this.maxDistance/scale)**2;
    const data=this.stamps.array;
    for (let i=0;i<rows.length;i+=4) {
      const p=rows[i]*32;
      const x=at[p]-eye.x,y=at[p+1]-eye.y,z=at[p+2]-eye.z;
      const d=x*x+y*y+z*z;
      if (d<near2 || d>=far2) continue;
      data[this.used++]=rows[i];data[this.used++]=rows[i+1];
      data[this.used++]=rows[i+2];data[this.used++]=rows[i+3];
    }
  }
  include(rows:number[],distance:number) {
    if (distance<this.minDistance||distance>=this.maxDistance) return;
    this.stamps.array.set(rows,this.used);
    this.used+=rows.length;
  }
  commit() {
    this.mesh.visible=this.used!==0;
    this.mesh.geometry.instanceCount=this.used/4;
    if (this.used) {
      this.stamps.clearUpdateRanges();
      this.stamps.addUpdateRange(0,this.used);
      this.stamps.needsUpdate=true;
      this.used=0;
    }
  }
}
