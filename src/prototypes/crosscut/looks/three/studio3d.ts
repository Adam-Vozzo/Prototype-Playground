import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type XYZ = [number,number,number];
export const pi = Math.PI;

export function renderer() {
  const r=new T.WebGLRenderer({antialias:true,alpha:true});
  r.setClearColor(0,0);
  r.shadowMap.enabled=true;
  r.shadowMap.type=T.PCFShadowMap;
  return r;
}
export function light(scene:T.Scene, span:number, shadows=true){
  const fill=new T.HemisphereLight(0xfff9fa,0xc1afff,1.69);
  const sun=new T.DirectionalLight(0xfff1de,2.32);
  sun.position.set(-span*.5,span*1.5,-span*.71);
  if(shadows){
    sun.castShadow=true;
    const c=sun.shadow.camera;
    c.left=c.bottom=-span;c.right=c.top=span;
    c.near=1;c.far=span*4;c.updateProjectionMatrix();
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.bias=-.00021;
    sun.shadow.normalBias=.84;
    sun.shadow.radius=2.3;
  }
  const rim=new T.DirectionalLight(0xcbe7ff,.56);
  rim.position.set(1,1,1);
  scene.add(fill,sun,rim);
}
const balls = new T.SphereGeometry(1,12,9);
const cache=new Map<string,T.BufferGeometry>();
export function block(w:number,h:number,d:number,r:number) {
  const key=[w,h,d,r].join('-');
  if(!cache.has(key))cache.set(key,new RoundedBoxGeometry(w,h,d,1,r));
  return cache.get(key)!;
}
const paints = new Map<string,T.MeshPhongMaterial>();
export function paint(tint:string) {
  if(!paints.has(tint))paints.set(tint,new T.MeshPhongMaterial({color:tint,shininess:28,specular:0x15131d}));
  return paints.get(tint)!;
}
export function form(g:T.Object3D,geo:T.BufferGeometry,tint:string,x:number,h:number,z:number) {
  const mesh=new T.Mesh(geo,paint(tint));
  mesh.position.set(x,h,z);
  mesh.castShadow=mesh.receiveShadow=true;
  g.add(mesh);return mesh;
}
export function oval(g:T.Object3D,tint:string,x:number,h:number,z:number,w:number,l:number,d:number) {
  const m=form(g,balls,tint,x,h,z);m.scale.set(w,l,d);return m;
}
export function group(target:T.Object3D,x:number,h:number,z:number) {
  const g=new T.Group();g.position.set(x,h,z);target.add(g);return g;
}
export function prism(path:T.Shape,h:number,r:number){
  const surface=new T.ExtrudeGeometry(path,{depth:h,bevelSegments:2,bevelSize:r,bevelThickness:r,bevelEnabled:r>0,curveSegments:12});
  surface.rotateX(-pi/2);
  return surface;
}
// A tapered curved sweep with caps, for silk, foliage and blades.
export function sweep(points:XYZ[],radii:number[],detail=7,stretch=1){
  const v=points.map(p=>new T.Vector3(...p));
  const path=new T.CatmullRomCurve3(v);
  const steps=detail<7?1:3;
  const n=steps*(v.length-1);
  const {normals,binormals}=path.computeFrenetFrames(n,false);
  const vertices:number[]=[],index:number[]=[];
  for(let i=0;i<=n;i++){
    const c=path.getPoint(i/n);
    const j=Math.min(v.length-2,Math.floor(i/steps));
    const r=T.MathUtils.lerp(radii[j],radii[j+1],i/steps-j);
    for(let a=0;a<detail;a++) {
      const u=a*2*pi/detail;
      const m=c.clone().addScaledVector(normals[i],Math.cos(u)*r).addScaledVector(binormals[i],Math.sin(u)*r*stretch);
      vertices.push(...m.toArray());
      if(i===n)continue;
      const p=i*detail+a,q=i*detail+(a+1)%detail;
      index.push(p,q,p+detail,q,q+detail,p+detail);
    }
  }
  for(let j=1;j<detail-1;j++){
    const end=n*detail;
    index.push(0,j+1,j,end,end+j,end+j+1);
  }
  const m=new T.BufferGeometry();
  m.setAttribute('position',new T.Float32BufferAttribute(vertices,3));m.setIndex(index);m.computeVertexNormals();return m;
}
