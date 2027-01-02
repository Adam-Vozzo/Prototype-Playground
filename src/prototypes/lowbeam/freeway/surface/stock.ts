import * as T from 'three';
import { frameCount } from './atlas.ts';

// Coordinates in the road frame. An anchor of 1 adds the current half
// width. It lets a single folded rail follow a widening ramp, and lets
// one piece span from that rail to the crown (anchor 0).
type Point = [x:number,h:number,z:number,anchor?:number];
type Profile = [x:number,h:number,anchor?:number];

export const concrete=0, steel=1, tile=2, grate=3, stud=4, glass=5, caution=6, drain=7, enamel=8, soffit=9;
// Different fabrication leaves different marks even in the same zinc.
export const casting=10, beam=11, saddle=12, channel=13, acoustic=14, legend=15, gasket=16, lens=17;
export const fastener=18, winding=19, pilot=20, markerCase=21, crown=22, rainCap=23;
// Keep material selection in sync with the ink attribute on the CPU.
export const stockGLSL=Object.entries({
  concrete,steel,tile,grate,stud,glass,caution,drain,enamel,soffit,
  casting,beam,saddle,channel,acoustic,legend,gasket,lens,fastener,winding,pilot,markerCase,crown,rainCap,
}).map(([name,id])=>`const float ${name}Stock=${id}.;\n`).join('');
const tint=new T.Color();

export class Form {
  // Short rigid parts fixed across a swept edge need the slope of the
  // actual pour, particularly on the 36 m rest area tapers.
  followEdge:'station'|'mast'|undefined;
  detail?:{start:number;range:number};
  xyz:number[]=[];
  anchors:number[]=[];
  inks:number[]=[];
  indices:number[]=[];
  // On rigid fittings list the silhouette first. Hardware added after
  // this point shares the vertex buffers and draws only at close range.
  closeOnly(range:number){
    this.detail={start:this.indices.length,range};
  }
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
  // Prints borrow the pigment channels for UV and the mirrored U.
  // This avoids a new attribute on every ordinary piece of stock.
  label(x:number,y:number,z:number,w:number,h:number,rect:readonly [number,number,number,number]){
    const [l,t,r,b]=rect,i=this.xyz.length/3;
    this.xyz.push(x,y+h/2,z-w/2,x,y+h/2,z+w/2,x,y-h/2,z+w/2,x,y-h/2,z-w/2);
    this.anchors.push(1,1,1,1);
    this.inks.push(l,t,r,legend,r,t,l,legend,r,b,l,legend,l,b,r,legend);
    this.indices.push(i,i+1,i+2,i,i+2,i+3);
    // Raised transfer tray. The folded return runs into its backing.
    for(const k of [-1,1]){
      const Y=y+k*h/2;
      this.quad([x,Y,z-w/2],[x,Y,z+w/2],[x+.009,Y,z+w/2],[x+.009,Y,z-w/2],0x777875,steel);
    }
  }
  // A folded plate or casting with a convex section. Use the same
  // front and rear vertices for the returns so there are no open mitres.
  prism(profile:Profile[],from:number,to:number,color:number,type=steel) {
    const i=this.xyz.length/3,n=profile.length;
    tint.setHex(color);
    for (const z of [from,to]) {
      for (const [x,y,k=1] of profile) {
        this.xyz.push(x,y,z);this.anchors.push(k);
        this.inks.push(tint.r,tint.g,tint.b,type);
      }
    }
    for (let j=0;j<n;j++) {
      const a=i+j,b=i+(j+1)%n;
      this.indices.push(a,b,b+n,a,b+n,a+n);
      if (j>0 && j<n-1) this.indices.push(i,a,b,i+n,a+n,b+n);
    }
  }
  // The ends of longitudinal runs are attached to successive stations.
  fold(profile:Profile[], color:number,type:number) {
    // The shader derives the face normal after the survey transform.
    // Neighbouring folds can share both vertices along each crease.
    const start=this.xyz.length/3;
    tint.setHex(color);
    for (const [x,y,k=1] of profile) {
      const i=this.xyz.length/3;
      this.xyz.push(x,y,0,x,y,1);
      this.anchors.push(k,k);
      this.inks.push(tint.r,tint.g,tint.b,type,tint.r,tint.g,tint.b,type);
      if(i>start)this.indices.push(i-2,i,i+1,i-2,i+1,i-1);
    }
  }
  section(x:number,h:number,w:number,height:number,color:number,type=steel,k=1) {
    const a=x-w*.5,b=x+w*.5,c=h-height*.5,d=h+height*.5;
    this.fold([[a,c,k],[a,d,k],[b,d,k],[b,c,k],[a,c,k]],color,type);
  }
  // A rigid extrusion. The two caps are visible in mirrors and at portals.
  block(x:number,h:number,z:number,w:number,height:number,length:number,color:number,type=steel,k=1) {
    const a=x-w*.5,b=x+w*.5,c=h-height*.5,d=h+height*.5;
    this.prism([[a,c,k],[b,c,k],[b,d,k],[a,d,k]],z-length*.5,z+length*.5,color,type);
  }
  // Tapered hollow stock in the transverse plane, e.g. column, neck or brace.
  tube(x:number,y:number,X:number,Y:number,r:number,R:number,color:number,n=8,z=0,k=1) {
    const length=Math.hypot(X-x,Y-y);
    const dx=(Y-y)/length, dy=(x-X)/length;
    const i=this.xyz.length/3;
    tint.setHex(color);
    for (let j=0;j<n;j++) {
      const angle=(j+.5)*Math.PI*2/n;
      const c=Math.cos(angle),s=Math.sin(angle);
      this.xyz.push(x+dx*c*r,y+dy*c*r,z+s*r,X+dx*c*R,Y+dy*c*R,z+s*R);
      this.anchors.push(k,k);
      this.inks.push(tint.r,tint.g,tint.b,steel,tint.r,tint.g,tint.b,steel);
      const a=i+j*2,b=i+((j+1)%n)*2;
      this.indices.push(a,b,b+1,a,b+1,a+1);
    }
  }
  // A tapered boss on the road-facing side of a fitting. The cap and
  // its rim share vertices around the axis.
  boss(x:number,y:number,z:number,r:number,lip:number,colour:number,n=6,k=1,type=steel) {
    const i=this.xyz.length/3;
    tint.setHex(colour);
    for (let j=0;j<n;j++) {
      const angle=j*Math.PI*2/n;
      for (const a of [0,1]) {
        const d=r*(1-.12*a);
        this.xyz.push(x-a*lip,y+d*Math.sin(angle),z+d*Math.cos(angle));
        this.anchors.push(k);
        if(type===fastener)this.inks.push(Math.cos(angle),Math.sin(angle),tint.g,type);
        else this.inks.push(tint.r,tint.g,tint.b,type);
      }
      const b=i+j*2,c=i+(j+1)%n*2;
      this.indices.push(b,c,c+1,b,c+1,b+1);
      if (j>0 && j<n-1) this.indices.push(i+1,b+1,c+1);
    }
  }
  bolt(x:number,y:number,z:number,r:number,lip:number,colour:number){
    this.boss(x,y,z,r,lip,colour,6,1,fastener);
  }
  // A circular section along the road axis. Equal depths make an
  // annular lip. Zero exit radius closes the end with a single fan.
  ring(x:number,y:number,z:number,r:number,Z:number,R:number,colour:number,type=steel,k=1,n=12,vertical=false) {
    const i=this.xyz.length/3;
    tint.setHex(colour);
    const vertex=(j:number,depth:number,radius:number)=>{
      const angle=j*Math.PI*2/n;
      const v=radius*Math.sin(angle);
      if (vertical) this.xyz.push(x+radius*Math.cos(angle),depth,y+v);
      else this.xyz.push(x+radius*Math.cos(angle),y+v,depth);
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
  // Short zinc anchor over a buried shank. The six flats and the
  // slightly pitched cap stay legible at the foot of a light column.
  nut(x:number,y:number,z:number,r:number) {
    this.ring(x,z,y-.003,r,y+r*1.07,r*.92,0x9ea9ae,steel,1,6,true);
    this.ring(x,z,y+r*1.07,r*.92,y+r*1.17,0,0xc6cdce,steel,1,6,true);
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

function edgeAt(at:Float32Array,p:number,side:number){
  return at[p+7]-(side<0?Math.min(0,at[p+11]):0);
}

// Instance payload is two station addresses, the side of the carriageway
// and one fitting option. There is no per-copy matrix or copied vertex data.
export class Batch {
  mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  stamps:T.InstancedBufferAttribute;
  used=0;
  minDistance:number;
  maxDistance:number;
  private edge:boolean;
  private follow:Form['followEdge'];
  private detail?:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>;
  private range=0;
  private close=0;
  constructor(group:T.Group,name:string,form:Form,material:T.ShaderMaterial,capacity:number,min=0,max=Infinity) {
    const geo=form.makeGeometry();
    this.minDistance=min;
    this.maxDistance=max;
    this.edge=form.anchors.every(a=>a===1);
    this.follow=form.followEdge;
    this.stamps=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('stamp',this.stamps);
    this.mesh=new T.Mesh(geo,material);
    this.mesh.name=name;
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    if(form.detail){
      const {start,range}=form.detail,near=new T.InstancedBufferGeometry();
      this.range=range;
      for(const name of Object.keys(geo.attributes))near.setAttribute(name,geo.getAttribute(name));
      near.setIndex(geo.index);
      geo.setDrawRange(0,start);
      near.setDrawRange(start,form.indices.length-start);
      this.detail=new T.Mesh(near,material);
      this.detail.name=name+' fittings';
      this.detail.frustumCulled=false;
      this.mesh.add(this.detail);
      geo.addEventListener('dispose',()=>near.dispose());
    }
    group.add(this.mesh);
  }
  // Cull rigid fittings at their actual verge, up to 40.8 m from the
  // centreline at a parking area. Continuous runs still share breaks.
  fittings(rows:number[],distance:number,at:Float32Array,eye:T.Vector3,scale:number) {
    if (distance>=this.maxDistance) return;
    const near2=(this.minDistance/scale)**2,far2=(this.maxDistance/scale)**2,close2=(this.range/scale)**2;
    const data=this.stamps.array;
    for (let i=0;i<rows.length;i+=4) {
      const row=rows[i],p=row*32,side=rows[i+2];
      const edge=this.edge?edgeAt(at,p,side):0;
      const offset=side*edge;
      const x=at[p]+at[p+4]*offset-eye.x,y=at[p+1]+at[p+5]*offset-eye.y,z=at[p+2]+at[p+6]*offset-eye.z;
      const d=x*x+y*y+z*z;
      if (d<near2 || d>=far2) continue;
      let next=rows[i+1],option=rows[i+3];
      if(this.follow==='station' && next===row){
        // Only the shoe, join and reflector use this path, all on a
        // station preceding another one in this tile. Use both tangents
        // at a corner instead of letting half the plate slice the rail.
        const ahead=(edgeAt(at,p+32,side)-edge)/Math.max(.001,at[p+35]-at[p+3]);
        const behind=row%frameCount?(edge-edgeAt(at,p-32,side))/Math.max(.001,at[p+3]-at[p-29]):ahead;
        if(ahead!==0 || behind!==0){
          // Negative second address marks a rigid edge seat. A separate
          // gradient on each side keeps the section continuous at its centre.
          next=rows[i+1]=behind-4;option=rows[i+3]=ahead;
        }
      }else if(this.follow==='mast' && next===row && Math.abs(edge-4.8)>.001){
        // Lamps have their own survey rows after the path stations.
        // Seat the base on the actual straight chord below the lamp.
        // Cache the slope and the offset in this resident tile's stamp.
        let a=p-row%frameCount*32;
        while(a+32<p && at[a+35]<at[p+3])a+=32;
        const start=edgeAt(at,a,side);
        const grade=(edgeAt(at,a+32,side)-start)/Math.max(.001,at[a+35]-at[a+3]);
        next=rows[i+1]=-8+start+(at[p+3]-at[a+3])*grade-edge;
        option=rows[i+3]=grade;
      }
      // Keep close copies at the front of the shared stamp buffer.
      // Displace just one far copy, with no extra allocation or upload.
      let dst=this.used;
      if(d<close2){
        dst=this.close;
        if(dst!==this.used)data.copyWithin(this.used,dst,dst+4);
        this.close+=4;
      }
      data[dst]=row;data[dst+1]=next;data[dst+2]=side;data[dst+3]=option;
      this.used+=4;
    }
  }
  include(rows:number[],distance:number) {
    if (distance<this.minDistance||distance>=this.maxDistance) return;
    this.stamps.array.set(rows,this.used);
    this.used+=rows.length;
  }
  commit() {
    if(this.detail){
      this.detail.visible=this.close!==0;
      this.detail.geometry.instanceCount=this.close/4;
      this.close=0;
    }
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
