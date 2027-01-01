import * as T from 'three';
import {Block} from '../harbour/geometry.ts';
import {dye,type RGB,type V} from '../harbour/surfaces.ts';
import {randomStream} from '../route.ts';
import {bulbs,poolLight} from './apron.ts';
import {bridgePath,lamps,features,callbox,local} from './layout.ts';

const tin:RGB=[.22,.23,.23],nickel:RGB=[.46,.48,.51],rubber:RGB=[.029,.037,.048];
const ox:RGB=[.115,.082,.055],orange:RGB=[.76,.255,.029],wall:RGB=[.29,.3,.31];
const bone:RGB=[.67,.65,.58],blue:RGB=[.021,.143,.203];
const cool:RGB=[2.49,3.58,4.25],warm:RGB=[4.39,2.24,.76];
const vertex=/* glsl */`
attribute vec3 tint;attribute vec4 surface;
varying vec3 ink;varying vec3 p;varying vec4 info;varying vec3 toEye;
void main(){
  p=position;info=surface;ink=tint;
  vec4 world=modelMatrix*vec4(p,1.);
  toEye=cameraPosition-world.xyz;
  gl_Position=projectionMatrix*viewMatrix*world;
}
`;
const fragment=/* glsl */`
varying vec3 ink;varying vec3 p;varying vec4 info;varying vec3 toEye;
uniform sampler2D grain;
uniform sampler2D print;
`+poolLight+/* glsl */`
void main(){
 float r=length(toEye);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 vec2 uv=abs(normal.y)>.707?p.xz:abs(normal.z)>.707?p.xy:p.zy;
 vec3 noise=texture2D(grain,uv*.078).rgb;
 float dust=(noise.x-.56)*.52+(texture2D(grain,uv*.019).g-.4)*.47;
 float hot=max(ink.r,max(ink.g,ink.b));
 vec3 tint=ink;
 if(info.z>0.){
   tint*=texture2D(print,info.xy).rgb;
 }
 vec3 key=lighting(p);
 float elevated=smoothstep(4.5,9.,p.y);
 float travel=sin(p.x*.281+p.z*.276);
 key+=elevated*vec3(3.34,1.22,.281)*(.67+.3*travel);
 key+=vec3(.62,.366,.15)*smoothstep(2.,8.,p.y)*(.75+.23*sin(p.z*.711));
 float cap=normal.y*.55+.45;
 vec3 color=tint*(key*(.26+.18*cap)+vec3(.016,.019,.028))*(.92+dust);
 if(info.z>.5)color+=tint*info.w;
 else if(hot>1.05)color=ink;
 float fog=1.-exp(-.000022*r*r);
 gl_FragColor=vec4(mix(color,vec3(.013,.023,.04),fog),1.);
}
`;
function print(){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
 const c=sheet.getContext('2d')!;
 const lines=[
 ['07','北 ふ 頭    /    NORTH QUAY','#055364'],['P','展 望  /  OVERLOOK     ↑','#105547'],
 ['↗','本  線    /    EXPRESSWAY','#0e5a42'],['←','出  口    /    EXIT    700 m','#0f654c'],
 ['06','整  備    /    WORKSHOP','#215669'],['88.7','QUAY   RADIO    /    ON AIR','#84301a'],
 ['P7','NIGHT  PARKING    /    02—05','#165b6b'],['☎','呼  出    /    CALL   POINT','#15624b']
 ];
 for(const [i,[key,msg,bg]] of lines.entries()){
   c.save();c.translate(0,i*128);c.fillStyle=bg;c.fillRect(0,0,1024,128);
   c.strokeStyle='#f5efde';c.lineWidth=5;c.strokeRect(6,5,1012,117);
   c.beginPath();c.moveTo(240,6);c.lineTo(240,121);c.stroke();
   c.fillStyle='#fff9e0';c.textAlign='center';c.textBaseline='middle';
   c.font='900 106px Arial';c.fillText(key,122,70,207);
   c.font='bold 65px "Yu Gothic","Meiryo",Arial';c.fillText(msg,629,69,738);c.restore();
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8;
 return map;
}

function sign(b:Block,side:number,x:number,y:number,z:number,w:number,yaw=0,gain=.22){
 const h=w*.145,c=Math.cos(yaw),s=Math.sin(yaw);
 const pt=(u:number,v:number,k:number):V=>[x+c*u+s*k,y+v,z-s*u+c*k];
 b.beam(pt(-w*.516,0,0),pt(w*.516,0,0),h*1.1,tin,.116,1,true);
 const a=w*.5,f=h*.5;
 b.face(pt(-a,-f,.099),pt(a,-f,.099),pt(a,f,.099),pt(-a,f,.099),[1,1,1],
  {style:1,u:.001,v:(side+1)/8-.001,cols:.998,rows:-.123,gain});
}

function perimeter(b:Block){
 const rng=randomStream(4412);
 for(const axis of [0,1])for(const front of [-1,1]){
   const length=axis?32:64;
   const at=(x:number,y:number,depth=0):V=>axis?[front*(31.76+depth),y,x]:[x,y,front*(15.77+depth)];
   for(let i=-length/2;i<length/2;i+=4){
     const face=dye(wall,.85+.266*rng());
     const a=i+.011,z=i+3.989;
     b.beam(at(a,.175),at(z,.175),axis?.47:.35,face,axis?.35:.47,.88,true);
     b.beam(at(a,.384),at(z,.384),axis?.41:.074,dye(nickel,.82),axis?.074:.41,.99,true);
     b.beam(at(a,.199,-.254),at(z,.199,-.254),axis?.014:.081,i%16===0?orange:bone,axis?.081:.014);
     b.beam(at(i,.392),at(i,1.198),.082,tin,.105,.36,true);
     b.beam(at(i,.41),at(i,.5),.244,rubber,.244,.41,true);
     b.beam(at(i,.49),at(i,.548),.143,nickel,.145);
     b.beam(at(i,1.189),at(i+4,1.189),.09,nickel,.087);
     for(const y of [.595,.8,.986])b.beam(at(i,y),at(i+4,y),.039,tin,.04);
     if(i%8===0){
       b.beam(at(i-.106,1.036,-.064),at(i+.106,1.036,-.064),.111,rubber,.082,1,true);
       b.beam(at(i-.09,1.036,-.121),at(i+.09,1.036,-.121),.068,[1.54,.51,.105],.031);
     }
   }
 }
 for(const [x,h,z] of lamps){
   b.box(x,0,z,.534,.286,.534,wall);
   b.box(x,.289,z,.38,.064,.38,rubber);
   b.cylinder(x,.344,z,.116,h-.49,tin,12,.063);
   for(const y of [.417,.577,.705,1.265,h-.61])b.cylinder(x,y,z,.141,.052,y<.75?orange:nickel,12);
   b.box(x,.84,z,.233,.307,.248,dye(tin,.514));
 }
 for(const [i,v] of bulbs.entries()){
   const [x,h,z]=lamps[i],a:V=[x,h-.091,z],k:V=[v.x,h,v.z];
   const f=v.w===0?warm:cool;
   b.beam(a,k,.097,tin,.1,.73,true);
   b.beam([x,h-.42,z],k,.044,tin);
   b.box(v.x,h-.082,v.z,.85,.14,.61,rubber,undefined,true);
   b.box(v.x,h-.108,v.z,.76,.037,.52,nickel,undefined,true);
   for(const t of [-1,0,1])b.box(v.x,h-.136,v.z+t*.153,.69,.03,.121,dye(f,2.1),undefined,true);
 }
 for(const [i,f] of features.entries()){
   if(i<3)continue;
   const side=i===3||i===4||i===5||i===6?1:-1;
   for(const k of [-1,1]){
     const p=local(f,k*.761-.355,side*2.44),q=local(f,k*.761+.355,side*2.44);
     b.beam([p.x,.069,p.z],[q.x,.069,q.z],.135,rubber,.216,.4,true);
     const r=local(f,k*.761-.21,side*2.44),t=local(f,k*.761+.21,side*2.44);
     b.beam([r.x,.136,r.z],[t.x,.136,t.z],.009,orange,.169);
   }
 }
 // The entrance boards leave the observation wheel and driver silhouettes clear.
 for(const [x,z,a,n] of [[-7.22,-15.06,0,0],[20.96,-15.06,0,1],[-31.16,10.36,1.57,2],[22.18,15.09,Math.PI,4]]){
   for(const u of [-1,1]){
     const l=x+u*1.189*Math.cos(a),v=z-u*1.189*Math.sin(a);
     b.cylinder(l,.025,v,.053,2.636,tin,8);
   }
   sign(b,n,x,2.3,z,3.72,a,.34);
 }
 const {x,z}=callbox;
 b.box(x,0,z,1.18,.158,.96,tin);b.box(x,.158,z,1.1,2.126,.88,blue);
 b.box(x,2.29,z,1.31,.17,1.06,tin,undefined,true);
 b.box(x,1.07,z-.451,.921,.948,.033,rubber);
 b.box(x,1.354,z-.475,.674,.504,.056,[.19,.39,.37]);
 b.box(x,1.226,z-.521,.91,.047,.3,tin,undefined,true);
 b.box(x,2.012,z-.47,.97,.121,.146,cool,undefined,true);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)b.box(x-.08+i*.08,1.39+j*.095,z-.55,.046,.063,.058,nickel);
 sign(b,7,x,2.32,z-.576,1.25,Math.PI,.8);
 return b;
}

export function createDeck(grain:T.Texture){
 const map=print();
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
  uniforms:{post:{value:bulbs},print:{value:map},grain:{value:grain}}});
 const edges=new T.Mesh(perimeter(new Block()).finish(),material);
 edges.name='Apron lighting and safety barriers';
 const spline=new T.CatmullRomCurve3(bridgePath.map(([x,y,z])=>new T.Vector3(x,y,z)));
 spline.arcLengthDivisions=600;
 const top=new Block();
 flyover(top,spline);
 const road=new T.Mesh(top.finish(),material);
 road.name='East connecting viaduct';
 const root=new T.Group();root.add(edges,road);
 return {root,spline,dispose(){
   root.removeFromParent();edges.geometry.dispose();road.geometry.dispose();material.dispose();map.dispose();
 }};
}

function flyover(b:Block,path:T.CatmullRomCurve3){
 const segments=108;
 const beams:((x:number,h:number)=>V)[]=[];
 for(let i=0;i<=segments;i++){
   const p=path.getPointAt(i/segments),v=path.getTangentAt(i/segments);
   const right=new T.Vector3(-v.z,0,v.x).normalize();
   beams.push((x,h)=>[p.x+x*right.x,p.y+h,p.z+x*right.z]);
 }
 const lip:RGB=[.45,.43,.39],beam:RGB=[.156,.185,.197];
 for(let i=0;i<segments;i++){
   const now=beams[i],next=beams[i+1];
   const ribbon=(x:number,h:number,y:number,v:number,c:RGB,shade=1)=>{
     b.face(now(x,h),next(x,h),next(y,v),now(y,v),c,undefined,shade);
   };
   ribbon(-5.15,0,5.15,0,[.049,.047,.046]);
   ribbon(-5.46,-.253,5.46,-.253,[.081,.064,.053]);
   ribbon(-.075,.01,.075,.01,bone);
   const front=i%5;
   for(const s of [-1,1]){
     const edge=5.18*s;
     ribbon(edge,-.16,edge,1.065,dye(lip,.72));
     ribbon(5.46*s,-.27,5.46*s,-.185,lip);
     ribbon(5.46*s,-.185,5.46*s,.165,rubber);
     ribbon(5.46*s,.165,5.46*s,.707,dye(lip,1.35-.057*front),.72);
     ribbon(5.46*s,.707,5.46*s,.882,dye(orange,.76));
     ribbon(5.46*s,.882,5.46*s,1.065,dye(lip,1.35-.057*front),.89);
     ribbon(edge,1.065,s*5.46,1.065,nickel);
     ribbon(5.531*s,.24,5.531*s,.33,wall);
     ribbon(5.15*s,-.269,5.18*s,-.383,tin);
     ribbon(4.68*s,-.33,4.68*s,-.213,beam);
     for(const lane of [1.1,3.69]){
       const k=lane*s;
       ribbon(k,-.2,k,-1.56,dye(beam,lane===1.1?.67:1),.46);
       ribbon(k-.29,-1.56,k+.29,-1.56,dye(tin,.71));
       ribbon(k+.29,-1.56,k+.29,-1.449,tin);
       ribbon(k-.29,-1.56,k-.29,-1.449,tin);
     }
     if(i%4===2){
       b.beam(now(5.47*s,.116),now(5.47*s,1.099),.178,dye(nickel,.77));
       b.beam(now(5.5*s,.978),now(5.5*s,1.13),.071,[2.1,.51,.088]);
     }
   }
   if(i%2===0)b.beam(now(-4.6,-.513),now(4.6,-.513),.67,beam,.172,.77);
   if(i%9===4){
     b.beam(now(-4.77,-1.96),now(4.77,-1.96),.904,wall,1.148,.62,true);
     b.beam(now(0,-1.92),now(0,-29.7),2.54,wall,2.16,.71);
     for(const s of [-1,1]){
       b.beam(now(0,-5.18),now(s*3.918,-2.06),1.41,wall,1.07,.75);
       b.beam(now(0,-4.97),now(s*3.91,-1.97),1.083,tin,1.14,.43);
       b.beam(now(4.312*s,-1.395),now(4.312*s,-1.811),.51,ox);
     }
   }
   if(i%4===0){
     const s=i%8===4?1:-1;
     const tip=now(3.52*s,6.55);
     b.beam(now(5.31*s,.981),now(5.31*s,6.16),.118,tin);
     b.beam(now(5.31*s,6.16),tip,.117,wall);
     b.beam(tip,now(2.37*s,6.55),.211,tin,.467,.68,true);
     b.beam(now(3.49*s,6.423),now(2.4*s,6.423),.072,dye(warm,2.45),.362);
   }
   if(i===32||i===76){
     const t=now(5.682,1.32),v=now(-5.682,1.32);
     const pos=t[0]>v[0]?v:t;
     const a=now(-3,0),z=now(3,0);
     sign(b,3,pos[0],pos[1]-.83,pos[2],5.17,Math.atan2(a[2]-z[2],z[0]-a[0]),.62);
   }
 }
}
