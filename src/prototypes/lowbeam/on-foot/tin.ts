import * as T from 'three';

// Whole sections of the environment share one material. Part 1 is printed
// aluminium, 2 is metal, 3 is wool, 4 is the suede palm and 5 is the rack.
type Point=[number,number,number];
const tau=Math.PI*2;
const silver=0xb3b9bb,steel=0x646666;
const canHeight=[.123,.141,.132];
export class Press {
 private verts:number[]=[];
 private faces:number[]=[];
 add(g:T.BufferGeometry,part:number,hex:number,row=0,lit=0){
   const start=this.verts.length/13;
   const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv');
   const colour=new T.Color(hex);
   for(let i=0;i<p.count;i++){
     this.verts.push(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),
       colour.r,colour.g,colour.b,uv.getX(i),((2-row)+uv.getY(i)) / 3,part,lit);
   }
   const index=g.index;
   if(index)for(let i=0;i<index.count;i++)this.faces.push(start+index.getX(i));
   else for(let i=0;i<p.count;i++)this.faces.push(start+i);
   g.dispose();
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,hex:number,part=5,angle=0){
    this.add(new T.BoxGeometry(w,h,d).rotateX(angle).translate(x,y,z),part,hex);
 }
 finish(){
   const g=new T.BufferGeometry(),buffer=new T.InterleavedBuffer(new Float32Array(this.verts),13);
   const attr=(name:string,size:number,pos:number)=>g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,size,pos));
   attr('position',3,0);attr('normal',3,3);attr('dye',3,6);attr('uv',2,9);attr('finish',2,11);
   g.setIndex(this.faces);g.computeBoundingSphere();
   this.verts=[];this.faces=[];
   return g;
 }
}
const barrel=(r:number,b:number,h:number,y:number,seg=36)=>new T.CylinderGeometry(r,b,h,seg,1,true,-Math.PI,tau).translate(0,y,0);
const halo=(r:number,h:number,w=.001)=>new T.TorusGeometry(r,w,6,40).rotateX(Math.PI/2).translate(0,h,0);

export function tin(index:number){
 const press=new Press();
 const h=canHeight[index];
 const r=.0334;
 press.add(barrel(r,r,h-.019,h*.5-.001),1,0xffffff,index);
 press.add(barrel(.0283,r,.008,h-.0065),2,silver);
 press.add(barrel(r,.028,.006,.0056),2,silver);
 press.add(halo(.0277,.0024,.0017),2,silver);
 press.add(halo(.0286,h-.002,.00137),2,0xdfe0dc);
 press.add(new T.CylinderGeometry(.028,.028,.0017,40).translate(0,h-.0038,0),2,0x8c9194);
 press.add(halo(.025,h-.0027,.00075),2,0x565759);
 press.add(halo(.024,h-.0032,.00085),2,0xd2d7dd);
 const recess=(x:number,z:number,y:number,w:number,d:number,c:number)=>
   press.add(new T.SphereGeometry(1,16,8).scale(w,.0006,d).translate(x,y,z),2,c);
 recess(0,-.012,h-.0031,.0117,.007,0x535456);
 recess(0,-.012,h-.0028,.0108,.0062,0x8a9095);
 press.add(new T.TorusGeometry(.0079,.00175,7,24).rotateX(Math.PI/2).scale(.81,.46,1.08).translate(0,h-.0017,.0079),2,0xeae8da);
 recess(0,-.0009,h-.002,.0069,.0049,silver);recess(0,-.001,h-.0015,.0027,.0026,0x606161);
 recess(0,-.001,h-.0011,.00193,.00191,0xdbd9d6);
 return press.finish();
}
export function display(){
 const can=new Press();
 for(let j=0;j<2;j++)for(let i=0;i<9;i++){
   const x=(i-4)*.094;
   const index=j===0?Math.floor(i/3):[1,1,0,2,2,1,0,0,2][i];
   const angle=Math.sin(i*3.42+9*j)*.19;
   // A rolled foot on the shelf, printed barrel and drawn-in lid.
   const h=canHeight[index],y=.997+j*.27,r=.0334;
   can.add(barrel(r,.029,.004,y+.002,18).rotateY(angle).translate(x,0,.582),2,silver,0,1);
   can.add(barrel(r,r,h-.012,y+h*.5-.002,18).rotateY(angle).translate(x,0,.582),1,0xffffff,index,1);
   can.add(new T.CylinderGeometry(.029,r,.008,18,1,false,-Math.PI).rotateY(angle).translate(x,y+h-.004,.582),2,silver,0,1);
 }
 return can.finish();
}
export function shelf(){
 const rail=new Press();
 rail.box(0,-.028,-.06,1.26,.021,.351,0x45464a);
 rail.box(0,-.009,-.06,1.235,.018,.347,0x876c4a);
 rail.box(0,-.018,.119,1.26,.022,.009,0x9f7040);
 for(const sign of [-1,1]){
   const x=sign*.477;
   rail.box(x,-.138,-.201,.052,.264,.049,0x232529);
   rail.box(x,-.139,-.074,.031,.037,.314,0x797579,2,-.75);
   rail.box(.607*sign,-.006,-.05,.039,.024,.337,0x626763,2);
   rail.add(new T.CylinderGeometry(.012,.012,.01,6).rotateX(Math.PI/2).translate(x,-.227,-.174),2,steel);
   rail.add(new T.CylinderGeometry(.007,.007,.009,6).translate(.607*sign,.005,.064),2,steel);
 }
 return rail.finish();
}

// A gloved right hand. Each finger has a taper, folded knuckle pads and
// a darker palm. The thumb crosses the near side of the cylinder.
export function glove(){
 const hand=new Press();
 function finger(points:Point[],radius:number,colour:number){
   const rail=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)));
   const tube=new T.TubeGeometry(rail,12,radius,10,false);
   const vertices=tube.getAttribute('position');
   const point=new T.Vector3(),v=new T.Vector3();
   for(let j=0;j<=12;j++){
     const u=j/12;rail.getPointAt(u,point);
     const scale=(1-.197*u)*(1-.073*Math.sin(u*Math.PI*3)**12);
     for(let i=0;i<11;i++){
       const k=j*11+i;
       v.fromBufferAttribute(vertices,k).sub(point).multiplyScalar(scale).add(point);
       vertices.setXYZ(k,v.x,v.y,v.z);
     }
   }
   tube.computeVertexNormals();hand.add(tube,4,colour);
   hand.add(new T.SphereGeometry(radius*.809,10,8).translate(...points[points.length-1]),4,colour);
 }
 const scuff=0x424142,grip=0x242729;
 for(let i=0;i<4;i++){
   const y=.070-i*.0204;
   const end=i===3?.028:i===2?.031:.037;
   finger([[.052,y+.002,.002],[.039,y,-.027],[.008,y,-.043],[-.025,y,-.036],[-.042,y+.002,-.009],[-end,y+.003,.016-i*.002]],.0117-.00056*i,i===3?0x363332:scuff);
 }
 const oval=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,a:number,part=4)=>{
   hand.add(new T.SphereGeometry(1,22,16).scale(w,h,d).rotateZ(a).translate(x,y,z),part,c);
 };
 oval(.058,.038,.008,.028,.059,.041,grip,.22);
 oval(.058,.062,.033,.024,.033,.025,0x3d3836,.32);
 oval(.077,.044,.011,.013,.04,.032,0x44464a,.12);
 finger([[.058,.042,.034],[.04,.047,.042],[.029,.043,.041],[.018,.039,.044],[.005,.031,.043]],.0139,scuff);
 oval(.010,.035,.053,.013,.008,.0033,0x252830,.61);
 oval(.055,.05,.052,.014,.02,.004,0x262a2f,.12);
 oval(.059,.058,.056,.006,.012,.002,0x7e704c,.24);
 for(let i=0;i<8;i++)oval(.003+i*.0054,.022+Math.sin(i*.281)*.011,.050-Math.abs(i-3)*.0017,.00168,.00064,.00065,0xa69c8b,.4-i*.052,3);
 // Lower arm runs toward the right edge of the frame.
 const cuff=(r:number,l:number,slide:number,col:number)=>{
   const dir=new T.Vector3(.398,-.86,.321).normalize();
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir);
   const v=dir.clone().multiplyScalar(slide).add(new T.Vector3(.064,.012,.018));
   hand.add(new T.CylinderGeometry(r,r*.98,l,28).applyQuaternion(q).translate(v.x,v.y,v.z),3,col);
 };
 cuff(.046,.056,.028,0x282b31);
 cuff(.047,.013,.019,0x756f61);
 cuff(.0474,.003,.017,0xcbb67d);
 cuff(.054,.017,.048,0x212526);
 cuff(.062,.184,.147,0x30383f);
 cuff(.063,.007,.078,0xaab8a7);
 cuff(.0635,.003,.088,0xcc6e2c);
 return hand.finish();
}
