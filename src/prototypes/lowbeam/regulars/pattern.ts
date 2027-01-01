import * as T from 'three';
import {Distance,type Sampling} from './distance.ts';

// All patterns, joint centres and seam allowances below are in millimetres.
// The finished skinned mesh is converted to metres once, inside its root.
export const v = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
export const {sin,cos,PI,abs,max,min,pow} = Math;
export const lerp = (a:number,b:number,t:number) => a + (b-a)*t;
export const sat = (x:number) => max(0,min(1,x));
export const ease = (a:number,b:number,x:number) => {
 const t=sat((x-a)/(b-a)); return t*t*(3-2*t);
};
export const bell = (x:number,center:number,width:number) => Math.exp(-(((x-center)/width)**2));
export const sides = [-1,1] as const;
export type Side = typeof sides[number];
export type UV = [number,number];
export type Bind = number | [number,number,number];
export const mix = (a:number,b:number,t:number):Bind => t<=0?a:t>=1?b:[a,b,t];

// The second UV addresses a tiny linear lookup table of roughness and metal.
// Pigment and the printed fabric pass through the normal Three lighting path.
export const fabric=0, nylon=1, skin=2, hair=3, alloy=4, enamel=5, eye=6, knit=7;
const properties = [[.84,0],[.55,.025],[.68,0],[.48,.035],[.29,.74],[.38,.11],[.48,0],[.95,0]];
export function makeFinish(map:T.Texture) {
 const bytes = new Uint8Array(properties.flatMap(([r,m])=>[255,Math.round(255*r),Math.round(255*m),255]));
 const surface=new T.DataTexture(bytes,properties.length,1);
 surface.channel=1;surface.needsUpdate=true;
 const material=new T.MeshStandardMaterial({
  map,vertexColors:true,roughness:1,metalness:1,roughnessMap:surface,metalnessMap:surface
 });
 return {material,dispose(){surface.dispose();material.dispose();}};
}

export type Point = T.Vector3;
export type Strand = [Point,number,number?];
const white:UV=[.999,.999];
export class Pattern {
 readonly distance=new Distance();
 private positions:number[]=[];
 private colours:number[]=[];
 private textile:number[]=[];
 private finishes:number[]=[];
 private bones:number[]=[];
 private weights:number[]=[];
 private faces:number[]=[];
 private joins:number[][]=[];
 private tint=new T.Color();
 private colour=-1;

 put(p:Point,c:number,b:Bind,f=fabric,shade=1,uv:UV=white) {
  const index=this.positions.length/3;
  this.positions.push(p.x,p.y,p.z);
  if(c!==this.colour){this.tint.setHex(c);this.colour=c;}
  this.colours.push(this.tint.r*shade,this.tint.g*shade,this.tint.b*shade);
  this.textile.push(uv[0],uv[1]);
  this.finishes.push((f+.5)/properties.length,.5);
  if(typeof b==='number'){
   this.bones.push(b,0,0,0);this.weights.push(255,0,0,0);
  }else{
   const w=Math.round(255*b[2]);
   this.bones.push(b[0],b[1],0,0);this.weights.push(255-w,w,0,0);
  }
  return index;
 }

 tri(a:number,b:number,c:number){this.faces.push(a,b,c);}

 quad(a:number,b:number,c:number,d:number,flip=false){
  if(flip)this.faces.push(a,d,b,b,d,c);
  else this.faces.push(a,b,d,b,c,d);
 }

 // u and v are increasing to screen right and upwards on a front panel.
 grid(cols:number,rows:number,point:(i:number,j:number)=>number,flip=false,close=false,sampling?:Sampling) {
  const start=this.faces.length;
  const band:number[][]=[];
  for(let j=0;j<=rows;j++){
   const row:number[]=[];
   for(let i=0;i<=cols;i++){
    row.push(point(i,j));
    if(i&&j)this.quad(band[j-1][i-1],band[j-1][i],row[i],row[i-1],flip);
   }
   if(close)this.join(row[0],row[cols]);
   band.push(row);
  }
  if(sampling)this.distance.reduce(band,flip,sampling,start,this.faces.length);
  return band;
 }

 join(...indices:number[]){ this.joins.push(indices); }

 // Each local section has two independent radii. 'across' sets the flat
 // direction of ribbon-like locks, piping and eyelets on a curved surface.
 sweep(path:Strand[],across:Point,c:number,b:Bind|((j:number)=>Bind),f=fabric,n=6,fade=0) {
  let width=across.clone();
  const depth=v();
  const fine=path.every(([,a,d])=>a<=1.75&&(d??a)<=1.75);
  this.grid(n,path.length-1,(i,j)=>{
   const [p,a,d=a]=path[j];
   if(!i){
    const along=path[min(j+1,path.length-1)][0].clone().sub(path[max(j-1,0)][0]).normalize();
    depth.crossVectors(along,width).normalize();
    if(depth.lengthSq()<.001)depth.crossVectors(along,abs(along.x)>.8?v(0,1):v(1)).normalize();
    width.crossVectors(depth,along).normalize();
   }
   const angle=i*2*PI/n;
   const q=p.clone().addScaledVector(width,a*cos(angle)).addScaledVector(depth,d*sin(angle));
   return this.put(q,c,typeof b==='function'?b(j):b,f,1-fade*(.5+.5*cos(angle*2)));
  },false,true,fine?'omit':n>=5?'cord':undefined);
 }

 // An open ribbon is for a printed mark or a panel sewn to a surface.
 // Callers give both edges explicitly, so it follows the underlying drape.
 strip(rows:[Point,Point][],c:number,b:Bind|((j:number)=>Bind),f=fabric,flip=false) {
  this.grid(1,rows.length-1,(i,j)=>this.put(rows[j][i],c,typeof b==='function'?b(j):b,f),flip);
 }

 finish() {
  const geo=new T.BufferGeometry();
  geo.setIndex(this.faces);
  geo.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(this.colours,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(this.textile,2));
  geo.setAttribute('uv1',new T.Float32BufferAttribute(this.finishes,2));
  geo.setAttribute('skinIndex',new T.Uint8BufferAttribute(this.bones,4));
  geo.setAttribute('skinWeight',new T.Uint8BufferAttribute(this.weights,4,true));
  geo.computeVertexNormals();
  const normals=geo.getAttribute('normal'),avg=v(),unit=v();
  for(const group of this.joins){
   avg.set(0,0,0);
   for(const i of group)avg.add(unit.fromBufferAttribute(normals,i));
   avg.normalize();
   for(const i of group)normals.setXYZ(i,avg.x,avg.y,avg.z);
  }
  return geo;
 }
}
