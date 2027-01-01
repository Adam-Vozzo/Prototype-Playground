import * as T from 'three';
import {headLight} from '../road.ts';
import {airGLSL,type RidgeAir} from './air.ts';

export const up=new T.Vector3(0,1,0);
export type Point=T.Vector3;
const axis=new T.Vector3(1,0,0);
const shade=new T.Color();
// Static, indexed flat panels. Normals come from the authored corners. A
// ridge of light along the flange is a separate, bevelled face where seen.
export class Stock {
 private pos:number[]=[];
 private normals:number[]=[];
 private ink:number[]=[];
 private indices:number[]=[];
 private ab=new T.Vector3();
 private ac=new T.Vector3();
 private n=new T.Vector3();
 panel(a:Point,b:Point,c:Point,d:Point,tint:number,gain=1,lit=0){
   const i=this.pos.length/3;
   const n=this.n.crossVectors(this.ab.subVectors(b,a),this.ac.subVectors(d,a)).normalize();
   if(n.lengthSq()===0)return;
   const col=shade.setHex(tint).multiplyScalar(gain);
   for(const p of [a,b,c,d]){
     this.pos.push(p.x,p.y,p.z);
     this.normals.push(n.x,n.y,n.z);
     this.ink.push(col.r,col.g,col.b,lit);
   }
   this.indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 beam(a:Point,b:Point,w:number,h:number,tint:number,guide=up,gain=1,lit=0,caps=false){
   const f=b.clone().sub(a).normalize();
   const side=new T.Vector3().crossVectors(f,guide);
   if(side.lengthSq()<1e-6)side.crossVectors(f,Math.abs(f.x)>.75?up:axis);
   side.normalize();
   const top=new T.Vector3().crossVectors(side,f).multiplyScalar(h*.5);side.multiplyScalar(w*.5);
   const points=(v:Point)=>[
     v.clone().sub(side).sub(top),v.clone().add(side).sub(top),
     v.clone().add(side).add(top),v.clone().sub(side).add(top)
   ];
   const x=points(a),y=points(b);
   for(let i=0;i<4;i++){
     const j=(i+1)%4;
     this.panel(x[i],y[i],y[j],x[j],tint,gain,lit);
   }
   if(caps){
     this.panel(x[0],x[1],x[2],x[3],tint,gain,lit);
     this.panel(y[3],y[2],y[1],y[0],tint,gain,lit);
   }
 }
 geometry(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3));
   g.setAttribute('ink',new T.Float32BufferAttribute(this.ink,4));
   g.setIndex(this.indices);g.computeBoundingSphere();
   return g;
 }
}
export type BeamUniforms={
  lampPos:{value:T.Vector3};lampDir:{value:T.Vector3};lampSide:{value:T.Vector3};high:{value:number};
};
export function steel(air:RidgeAir,grain:T.Texture,lights:BeamUniforms){
 const vary=/* glsl */`
 varying vec3 point,n;
 varying vec4 shade;
 `;
 return new T.ShaderMaterial({
  side:T.DoubleSide,toneMapped:false,
  uniforms:{...air.u,lampPos:lights.lampPos,lampDir:lights.lampDir,lampSide:lights.lampSide,high:lights.high,finish:{value:grain}},
  vertexShader:vary+/* glsl */`
   attribute vec4 ink;
   void main(){
    shade=ink;point=position;n=normal;
    gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
   }
  `,
  fragmentShader:vary+headLight+airGLSL+/* glsl */`
  uniform sampler2D finish;
  void main(){
    vec3 V=normalize(cameraPosition-point);
    vec3 N=gl_FrontFacing?n:-n;
    vec2 uv=vec2(point.x*.91+point.z*.63,point.y+.21*point.z);
    vec3 textureSample=texture2D(finish,uv*vec2(.29,.1)).rgb;
    float paint=.87+.23*textureSample.g+.17*(textureSample.r-.5);
    float diffuse=.48+.47*max(0.,N.y)+.15*max(0.,N.x)+.17*max(0.,-N.z);
    vec3 reflected=reflect(-V,N);
    float rim=1.-max(0.,dot(N,V));
    vec3 head=beam(point)*mix(.82,.24,rDawn);
    float sun=max(0.,dot(N,rSun))*smoothstep(-.029,.05,rSun.y);
    vec3 albedo=shade.rgb*paint;
    vec3 light=diffuse*rSky+rKey*sun+head;
    float spec=pow(max(0.,dot(reflected,rSun)),69.);
    vec3 rgb=albedo*light;
    rgb+=ridgeMist(reflected)*(.018+.093*rWet)*rim*rim;
    rgb+=rKey*spec*(.13+.25*rWet);
    rgb+=albedo*shade.a*(1.04-.6*rDawn+2.45*head);
    gl_FragColor=vec4(ridgeFog(rgb,point),1.);
  }`
 });
}
