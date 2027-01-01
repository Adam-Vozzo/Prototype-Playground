import * as T from 'three';
import { LANE, route } from './route.ts';
import type { MeshWriter } from './roadworks.ts';
import { headLight, type createRoad } from './road.ts';

// The names, route shields and gantries belong to the port. Only the traffic
// sign conventions are shared with real expressways. Every board is drawn once.
const names=[
 ['北ふ頭','North Quay'],['鋳物町','Foundry Row'],['灯籠大橋','Lantern Bridge'],
 ['西ターミナル','West Terminal'],['海峡トンネル','Narrows Tunnel'],['第六分岐','Junction 6'],
 ['貨物港','Freight Basin'],['切通し','The Cutting'],['塩市場','Salt Market'],['税関前','Customs'],
];
const advisories=[
 ['急カーブ　注意','SHARP BENDS'],['橋上　横風注意','CROSSWINDS'],
 ['トンネル　点灯','LIGHTS ON'],['路面　湿潤','WET SURFACE'],['合流　注意','MERGING TRAFFIC']
];
const white='#ffffea',green='#08704c',coal='#111719';
const W=512,H=256,cols=4;
function atlasTexture(){
 const sheet=document.createElement('canvas');
 sheet.width=2048;sheet.height=2048;
 const c=sheet.getContext('2d')!;
 const fill=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const write=(s:string,x:number,y:number,size:number,color=white,w=446)=>{
   c.font='bold '+size+'px Arial, "Yu Gothic", Meiryo, "Noto Sans JP", sans-serif';
   c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,w);
 };
 const circle=(x:number,y:number,r:number,color:string)=>{
   c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
 };
 const arrow=(x:number,y:number,s:number,rotation:number,color:string)=>{
   c.save();c.translate(x,y);c.rotate(rotation);c.scale(s,s);c.fillStyle=color;
   c.beginPath();c.moveTo(-8,54);c.lineTo(-8,-12);c.lineTo(-27,-12);c.lineTo(0,-54);
   c.lineTo(27,-12);c.lineTo(8,-12);c.lineTo(8,54);c.fill();c.restore();
 };
 const border=(color:string)=>{
   c.lineJoin='round';c.strokeStyle=color;c.lineWidth=6;
   c.beginPath();c.roundRect(10,10,W-20,H-20,11);c.stroke();
 };
 const card=(i:number,base:string,paint:()=>void)=>{
   c.save();c.translate(i%cols*W,Math.floor(i/cols)*H);
   c.beginPath();c.rect(0,0,W,H);c.clip();
   fill(0,0,W,H,base);paint();c.restore();
 };
 names.forEach(([jp,en],i)=>card(i,green,()=>{
   border('#dcf5df');
   circle(80,72,43,white);circle(80,72,37,green);
   write('Q6',80,74,41);
   arrow(80,176,1,0,white);
   write(jp,309,94,76,white,331);
   write(en,309,175,45,white,334);
 }));
 advisories.forEach(([jp,en],i)=>card(10+i,coal,()=>{
   border('#3e4944');
   write(jp,W*.5,88,74,'#ffb528',456);
   write(en,W*.5,175,47,'#e8902b',457);
   for(let j=0;j<W;j+=5)fill(j,0,1.8,H,'#0b0c1099');
   for(let j=0;j<H;j+=5)fill(0,j,W,2,'#0b0c1099');
 }));
 for(let i=0;i<2;i++)card(15+i,'#d35624',()=>{
   c.translate(i?W:0,0);c.scale(i?-1:1,1);
   for(let j=-1;j<=3;j++){
     c.beginPath();c.moveTo(j*170,0);c.lineTo(j*170+85,H*.5);c.lineTo(j*170,H);
     c.lineTo(j*170+78,H);c.lineTo(j*170+163,H*.5);c.lineTo(j*170+78,0);
     c.fillStyle=white;c.fill();
   }
 });
 card(17,'#1d564b',()=>{
    border(white);arrow(66,128,1.05,-Math.PI*.5,white);
    write('非常口',306,88,76,white,306);write('EXIT   150 m',306,178,48);
 });
 card(18,'#e7eddb',()=>{
    border('#226349');write('SOS',137,123,121,'#185c45',206);
    c.save();c.translate(364,118);c.rotate(-.48);c.scale(1.35,1);
    c.lineWidth=28;c.strokeStyle='#175c44';c.beginPath();c.arc(50,2,89,Math.PI*.71,Math.PI*1.29);c.stroke();
    fill(-27,-106,51,51,'#175c44');fill(-27,59,51,51,'#175c44');c.restore();
 });
 card(19,'#154764',()=>{
   border(white);write('P',85,125,169);
   write('湾 岸',311,88,76);write('PA    2 km',311,179,47);
 });
 card(20,'#e5deca',()=>{
   border('#1d2523');write('高 さ 制 限',255,68,55,'#343d3c');
   write('4.5 m',256,161,101,'#1a2827');
 });
 card(21,coal,()=>{
   circle(256,128,124,'#db3223');circle(256,128,100,'#ffefcc');
   write('80',256,138,137,'#151919');
 });
 card(22,'#061013',()=>{
   arrow(256,128,1.9,Math.PI,'#33fdab');
   for(let j=0;j<H;j+=5)fill(0,j,W,1.9,'#0c101499');
 });
 card(23,'#f2e8ba',()=>{
   border('#20282a');
   for(let u=-2;u<12;u++){
     c.beginPath();c.moveTo(u*70,0);c.lineTo(u*70-135,H);c.lineTo(u*70-102,H);c.lineTo(u*70+33,0);
     c.fillStyle='#181b1a';c.fill();
   }
 });
 card(24,'#035944',()=>{
    border(white);write('本 線',255,81,76);write('THRU TRAFFIC',255,173,48);
 });
 card(25,green,()=>{
    border(white);write('灯 籠 大 橋',259,78,73);write('LANTERN BRIDGE   720 m',256,173,40);
 });
 const map=new T.CanvasTexture(sheet);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}

const posts=0x596467,frame=0x879497,back=0x313738;
type Board=[number,number,number]; // station, destination, companion or -1
const gantries:Board[]=[
 [51,1,19],[451,10,-1],[770,2,24],[1152,11,-1],[1446,25,-1],[2175,3,-1],
 [2454,4,24],[2721,12,-1],[3675,5,14],[4076,6,-1],[4476,7,8],[4732,10,-1],
 [5238,8,24],[5498,13,-1],[5816,9,19],[6118,14,-1],[6484,0,24],[6811,1,-1]
];

export function createSigns(scene:T.Scene,road:ReturnType<typeof createRoad>,grain:T.Texture){
 const map=atlasTexture();
 const p:number[]=[],uv:number[]=[],ids:number[]=[],indices:number[]=[];
 const place=(s:number,x:number,y:number,w:number,h:number,i:number,yaw=0)=>{
   const index=p.length/3;
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=(u-.5)*w;
      route.at(s+dx*Math.sin(yaw),x+dx*Math.cos(yaw),y+(v-.5)*h).toArray(p,p.length);
      uv.push((i%cols+.006+u*.988)/cols,1-(Math.floor(i/cols)+.012+(1-v)*.976)/8);ids.push(i);
   }
   indices.push(index,index+1,index+2,index,index+2,index+3);
 };
 function gantry(g:MeshWriter,s:number,main:number,sub:number){
   const paired=sub!==-1;
   const span=paired?14.3:13.4;
   const low=5.87, tall=2.9;
   const y=low+tall*.5;
   for(const k of [-1,1]){
     const end=k*span*.5;
     for(const z of [s+.34,s+1.23]){
       g.tube([end,1,z],[end,8.12,z],.308,posts,3,1,8,.272);
       g.box(end,1.39,z,.48,.8,.48,frame,3);
       g.tube([-span*.5,7.5+.6*k,z],[span*.5,7.5+.6*k,z],.2,frame,3,1,6);
     }
     for(let j=0;j<4;j++){
       const z=s+.34,h=1.9+j*1.45;
       g.beam([end,h,z],[end,h+1.44,z+.89],.09,posts);
       g.box(end,h,s+.78,.141,.13,1.08,frame,3);
     }
     g.box(end,7.55,s+.77,.34,1.22,1.28,posts,3);
   }
   for(let j=0;j<14;j++){
     const x=(j-7)*span/14;
     g.beam([x,j%2?8.1:6.9,s+1.23],[x+span/14,j%2?6.9:8.1,s+1.23],.092,frame);
     g.box(x,6.89,s+.81,.08,.095,1.23,posts,3);
   }
   const board=(x:number,width:number,art:number)=>{
     g.box(x,y,s+.12,width+.13,tall+.12,.219,back);
     g.box(x,y,s+.007,width+.065,tall+.063,.037,frame);
     place(s-.055,x,y,width,tall,art);
     for(const k of [-1,1]){
       const rack=x+k*width*.32;
       g.box(rack,y,s+.315,.12,tall+.044,.19,posts,3);
       g.box(rack,low-.09,s-.48,.08,.075,1.31,posts);
       g.box(rack,low-.1,s-1.09,1.19,.22,.31,back);
       g.box(rack,low+.025,s-1.03,1.05,.044,.215,0xf0ffe7,-2,.92);
     }
   };
   if(paired){board(-2.64,6.85,main);board(3.68,5.52,sub);}
   else board(0,main>=10&&main<=14?8.66:7.38,main);
 }
 function laneSignals(g:MeshWriter,s:number){
   const vaulted=s>=408*12, lid=vaulted?6.38:6.1;
   function hanger(x:number,base:number){
     // Match tunnelSection's ellipse. Recess the shoe far enough to seat
     // both edges on the sloping concrete facets, even on the outer lane.
     const roof=vaulted?4.31+2.96*Math.sqrt(1-(x/6.93)**2):6.49;
     const socket=roof-.05;
     g.box(x,roof-.02,s,.19,.12,.22,posts);
     g.box(x,(base+socket)*.5,s,.09,socket-base,.11,frame);
   }
   if(!vaulted){
     // Span below the Narrows extraction grille. The four hangers land
     // on the slab between its flanges and the lighting trays.
     g.box(0,6.16,s,8.3,.09,.16,posts);
     for(const x of [-4.03,-1.72,1.72,4.03])hanger(x,6.18);
   }
   for(const x of [-LANE,0,LANE]){
     for(const pin of [x-.38,x+.38]){
       if(vaulted)hanger(pin,lid+.02);
       g.box(pin,lid+.015,s,.18,.05,.19,posts);
     }
     g.box(x,lid-.48,s,1.28,.96,.24,back);
     g.box(x,lid-.48,s-.125,1.216,.79,.04,posts);
     place(s-.15,x,lid-.48,1.16,.73,22);
   }
 }
 function draw(g:MeshWriter,a:number,z:number){
   for(const [s,m,b] of gantries)if(s>=a&&s<z)gantry(g,s,m,b);
   const tunnel=route.tunnel(a);
   if(tunnel&&!route.tunnel(a-1)){
     g.box(0,7.61,a-.91,15.43,2.19,.25,back);
     for(const k of [-1,1]){
       place(a-1.1,5.8*k,7.61,k<0?2.45:3.15,1.48,k<0?20:21);
       place(a-.86,k*7.49,2.38,1.11,3.22,23);
     }
     place(a-1.1,0,7.61,6.89,1.91,a<4000?4:7);
   }
   if(tunnel){
     if(route.block(a)%2===0)laneSignals(g,a+30);
     for(const k of [-1,1]){
       const s=a+(k<0?41:113);
       g.box(k*6.78,2.12,s,.29,2.21,2.15,back);
       g.box(k*6.61,2.12,s,.09,2.13,2.03,k<0?0x427760:0xa9342f,3);
       g.box(k*6.554,2.2,s,.042,1.62,.064,frame,3);
       g.box(k*6.526,2.08,s-.175,.058,.088,.339,0xddd8ca);
       g.box(k*6.71,3.67,s,.49,.823,1.98,back);
       place(s,k*6.451,3.67,1.77,.71,k<0?17:18,-k*Math.PI/2);
       g.box(k*6.46,3.51,s-.982,.71,.59,.142,back);
       place(s-1.07,k*6.46,3.51,.65,.5,18);
       g.box(k*6.57,3.024,s-.86,.247,.137,.198,k<0?0x53ffc7:0xff2718,-2,4.8);
     }
   }
   // Short chevron sequences teach the direction of a bend through the fog.
   for(let s=a+2;s<z;s+=12){
     const curve=route.frame(s+15).curve;
     if(Math.abs(curve)<.0052)continue;
     const k=curve>0?-1:1;
     g.box(k*6.83,1.42,s,.13,1.2,.14,posts);
     g.box(k*6.81,1.91,s,.135,.82,1.89,back);
     place(s,k*6.709,1.91,1.82,.751,curve>0?15:16,-k*Math.PI/2);
   }
 }
 const geo=new T.BufferGeometry();
 const fog=scene.fog as T.FogExp2;
 const mat=new T.ShaderMaterial({
   polygonOffset:true,polygonOffsetFactor:-.4,polygonOffsetUnits:-1,
   uniforms:{...road.lamps,labels:{value:map},grain:{value:grain},fogColor:{value:fog.color},density:{value:fog.density}},
   vertexShader:/* glsl */`
attribute float tag;
varying vec2 card;
varying vec3 loc;
varying float kind;
void main(){
  kind=tag;card=uv;loc=position;
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(position,1.));
}`,
   fragmentShader:/* glsl */`
uniform sampler2D labels,grain;
uniform vec3 fogColor;
uniform float density;
varying vec2 card;
varying vec3 loc;
varying float kind;
${headLight}
void main(){
 vec3 ink=texture2D(labels,card).rgb;
 vec3 flecks=texture2D(grain,card*22.).rgb;
 float d=length(loc-cameraPosition);
 float fog=1.-exp(-density*density*d*d);
 vec2 q=fract(card*vec2(4.,8.));
 float fixture=1./(1.+63.*pow(abs(abs(q.x-.5)-.32),2.)+6.*pow(1.-q.y,2.));
 float border=.9+.1*smoothstep(.0,.135,min(q.x,1.-q.x));
 float coating=(.91+.15*flecks.r+.05*flecks.g)*border;
 vec3 illumination=vec3(.36,.43,.49)+vec3(.69,.67,.48)*fixture+.94*beam(loc);
 if(kind>9.5&&kind<14.5)illumination=vec3(3.9,2.9,1.);
 if(kind>14.5&&kind<16.5)illumination=vec3(.39)+2.3*beam(loc);
 if(kind>16.5&&kind<18.5)illumination=vec3(1.25,1.8,1.4);
 if(abs(kind-22.)<.4)illumination=vec3(4.);
 gl_FragColor=vec4(mix(ink*coating*illumination,fogColor,fog),1.);
}`
 });
 const mesh=new T.Mesh(geo,mat);mesh.name='Expressway signs';
 function finish(){
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('tag',new T.Float32BufferAttribute(ids,1));
   geo.setIndex(indices);geo.computeBoundingSphere();
   scene.add(mesh);
 }
 return {draw,finish,dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();map.dispose();}};
}
