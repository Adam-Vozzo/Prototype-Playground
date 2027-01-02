import * as T from 'three';
import {charcoal,hide,leather,suede,type Section} from './leather.ts';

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

export function tin(index:number,open=false){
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
 // The drinking aperture faces the wearer. Unopened cans stay sealed
 // in the rack and on the workshop delivery run.
 const lip=open?.012:-.012;
 recess(0,lip,h-.0031,.0117,.007,0x535456);
 recess(0,lip,h-.0028,.0108,.0062,open?0x1d1712:0x8a9095);
 press.add(new T.TorusGeometry(.0079,.00175,7,24).rotateX(Math.PI/2).scale(.81,.46,1.08)
   .translate(0,h-.0017,open?-.0079:.0079),2,0xeae8da);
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

// Right hand. Fingers leave the far side of the palm in a staggered arc
// and turn around a 67 mm vessel. The opposed thumb rests on the near wall.
export function glove(){
 const hand=new Press();
 const {shape,cuff}=leather(hand,.001,4,3);
 const up:Point=[-.13,1,.09];
 shape([[87,7,64,30,20],[80,12,49,31.7,21],[71,17,39,34,23],[62,25,26,38,24],
   [56,30,12,40.5,21],[53,38,1,43,17.8],[49,41,-12,44,15],
   [42,43,-23,43,14],[35,44,-29,42,13.8],[29,44,-33,39,12],[21,44,-37,33,7]],charcoal,up,3,24);
 // The thumb mound is a continuation of the palm at the web. The
 // flexion crease sits behind the end joint, away from the can label.
 shape([[78,15,46,14,13],[65,26,36,19,17],[55,34,31,20,16],
   [47,42,32,19,14],[39,48,35,15,13],[33,50,36,14,12.4],
   [26,52,38.5,12.7,11.7],[22,52,39.9,12.5,11.5],[19,52,40.8,11.9,10.8],
   [16,51,41.7,12.1,11.5],[6,47,43.6,11.2,10.8],[-1,44,44,10.2,10],
   [-5,42,43.6,8.1,8.8],[-8,41,43,5.4,6.4],[-10,40.5,42.8,1.5,2]],hide,[0,1,0],4,20);
 shape([[17,51,52.4,5,.63],[14,50,52.9,7.7,1.1],[7,47.3,54,7.7,1],
   [1,44.7,53.1,6.5,.83],[-2,43.6,52.3,3,.48]],suede,[0,1,0]);
 for(let i=0;i<4;i++){
   const y=[72,51.6,31.2,13.4][i],end=[186,194,181,160][i],r=[10.8,11,10.1,9.2][i];
   const start=32+i*3.5,rows:Section[]=[];
   // The outside seams ease into two narrow bands at the knuckle folds.
   const joints=[[0,.58],[.047,.933],[.104,.987],[.155,1.035],[.24,1],[.35,.99],[.382,.93],[.42,1.04],
     [.49,.99],[.59,.961],[.68,.923],[.706,.88],[.739,.963],[.82,.963],[.9,.91],
     [.938,.836],[.97,.639],[.993,.36],[1,.065]];
   for(const [t,w] of joints){
     const a=-(start+(end-start)*t)*Math.PI/180;
     const radius=33.13+r*(1.045-.159*t)+.87*Math.sin(t*Math.PI*2.5)**2;
     const bend=(i*1.75-2.5)*t+1.85*Math.sin(t*Math.PI*2)-i*.65;
     rows.push([radius*Math.cos(a),y+bend,radius*Math.sin(a),w*r*.972,w*r]);
   }
   shape(rows,i===3?charcoal:hide,[0,1,0]);
 }
 cuff([78,13,49],[.41,-.38,.83],[.14,.963,.224]);
 return hand.finish();
}
