import * as T from 'three';
import {Block,type Skin} from '../harbour/geometry.ts';
import {dye,SEA,type RGB,type V} from '../harbour/surfaces.ts';
import {randomStream} from '../route.ts';
import {bulbs,poolLight} from './apron.ts';
import {bridgePath,bridgeSpans,lamps,wheelStops,callbox,local,site,inlets,type Marker} from './layout.ts';

const tin:RGB=[.22,.23,.23],nickel:RGB=[.46,.48,.51],rubber:RGB=[.029,.037,.048];
const ox:RGB=[.115,.082,.055],orange:RGB=[.76,.255,.029],wall:RGB=[.29,.3,.31];
const bone:RGB=[.67,.65,.58],blue:RGB=[.021,.143,.203];
const cool:RGB=[2.49,3.58,4.25],warm:RGB=[4.39,2.24,.76];
const railCan={x:2.62,z:-15.646},shelfCan={x:.367,z:.487};
const coffee=local(callbox,shelfCan.x,shelfCan.z);
const vertex=/* glsl */`
attribute vec3 tint;attribute vec4 surface;
varying vec3 ink;varying vec3 p;varying vec4 info;varying vec3 toEye;
void main(){
  p=position;info=surface;ink=tint;
  vec4 world=modelMatrix*vec4(p,1.);
  toEye=(cameraPosition-world.xyz)*mat3(modelMatrix);
  // The harbour origin is almost 2 km away. Transform to eye space
  // before projection so inset print survives on the front of a panel.
  gl_Position=projectionMatrix*(modelViewMatrix*vec4(p,1.));
}
`;
const fragment=/* glsl */`
varying vec3 ink;varying vec3 p;varying vec4 info;varying vec3 toEye;
uniform sampler2D grain;
uniform sampler2D print;
uniform sampler2D headlights;
uniform float wet;
`+poolLight+/* glsl */`
void main(){
 float r=length(toEye);
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 vec2 uv=abs(normal.y)>.707?p.xz:abs(normal.z)>.707?p.xy:p.zy;
 vec3 noise=texture2D(grain,uv*.078).rgb;
 vec3 fine=texture2D(grain,uv*.49).rgb;
 float dust=(noise.x-.56)*.38+(texture2D(grain,uv*.019).g-.4)*.35;
 float hot=max(ink.r,max(ink.g,ink.b));
 vec3 tint=ink;
 if(info.z>0.){
   tint*=texture2D(print,info.xy).rgb;
 }
 vec3 key=lighting(p);
 float elevated=smoothstep(4.5,9.,p.y);
 float travel=sin(p.x*.281+p.z*.276);
 if(info.z< -2.5){
   // The outer concrete carries the falloff of the closest lamp even
   // where the road descends below the level of the car park.
   elevated=.23+.77*elevated;
   travel=info.x*2.-1.;
 }
 key+=elevated*vec3(3.34,1.22,.281)*(.67+.3*travel);
 key+=vec3(.62,.366,.15)*smoothstep(2.,8.,p.y)*(.75+.23*sin(p.z*.711));
 float cap=normal.y*.55+.45;
 vec3 color=tint*(key*(.26+.18*cap)+vec3(.016,.019,.028))*(.92+dust);
 // Do not project the edge texel onto the flyover or the lower piers.
 if(abs(p.x)<32.01&&abs(p.z)<16.01&&p.y<3.1){
   vec3 beam=texture2D(headlights,p.xz/vec2(64.,32.)+.5).rgb;
   float reach=1.-smoothstep(.28,1.48,p.y);
   float edge=1.-max(0.,dot(normal,toEye/r));
   float shine=edge*edge*edge*(.51+.58*fine.b);
   float damp=1.-smoothstep(.02,.21,p.y+.06*(noise.g-.5));
   float incidence=info.z== -2.?max(0.,dot(normal,vec3(info.x,.81,info.y))):.52;
   color+=tint*beam*reach*(.24+1.13*incidence);
   color*=.9+.19*fine.r-.24*damp;
   color+=(beam*reach*.062+key*.023)*wet*(shine+max(0.,normal.y)*.27);
   vec3 box=vec3(${callbox.x},2.04,${callbox.z-.58})-p;
   float pool=(1.-smoothstep(.42,1.36,length(box.xz)))*smoothstep(-.46,-.27,box.z);
   color+=tint*vec3(.37,.78,.91)*pool*smoothstep(0.,.19,box.y)/(1.+box.y*box.y*3.3);
   // Small contacts on the two raised surfaces sit above the apron map.
   if(normal.y>.9&&p.y>.42&&p.y<1.076){
     vec2 centre=p.y<.5?vec2(${railCan.x},${railCan.z}):vec2(${coffee.x},${coffee.z});
     vec2 offset=p.xz-centre;
     color*=.36+.64*smoothstep(.023,.082,length(offset));
   }
   float margin=max(abs(p.z)-15.5,abs(p.x)-31.5);
   if(margin>0.&&p.y<.45){
     // Rain carries oxide down from the rail feet, collecting below
     // the coping and around the joints, not over the whole parapet.
     float along=abs(p.z)>15.5?p.x:p.z;
     float runoff=abs(mod(along+2.,4.)-2.);
     float trail=(1.-smoothstep(.016,.06+fine.g*.21,runoff))*(.38+.59*fine.g);
     color*=1.-vec3(.17,.37,.48)*trail;
     color*=1.-.28*smoothstep(.29,.351,p.y)*(1.-step(.354,p.y));
   }
   color*=.56+.44*smoothstep(.0,.052,p.y);
 }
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
 ['06','整  備    /    WORKSHOP','#215669'],[],[],['☎','気象情報  /  WEATHER LINE','#15624b']
 ];
 for(const [i,[key,msg,bg]] of lines.entries()){
   if(!key)continue;
   c.save();c.translate(0,i*128);c.fillStyle=bg;c.fillRect(0,0,1024,128);
   c.strokeStyle='#f5efde';c.lineWidth=5;c.strokeRect(6,5,1012,117);
   c.beginPath();c.moveTo(240,6);c.lineTo(240,121);c.stroke();
   c.fillStyle='#fff9e0';c.textAlign='center';c.textBaseline='middle';
   c.font='900 106px Arial';c.fillText(key,122,70,207);
   c.font='bold 65px "Yu Gothic","Meiryo",Arial';c.fillText(msg,629,69,738);c.restore();
 }
 // Two previously unused rows take the small print, keypad and can wraps.
 c.fillStyle='#203035';c.fillRect(0,640,1024,256);
 c.textAlign='center';c.textBaseline='middle';
 for(const [j,drink] of ['BLACK','SUDACHI','MILK TEA'].entries()){
   const x=j*224;
   c.fillStyle=['#242832','#759833','#e0bd82'][j];c.fillRect(x+2,643,220,122);
   c.fillStyle=['#ae3926','#bddf54','#ad4225'][j];c.fillRect(x+2,654,220,11);
   c.beginPath();c.arc(x+112,671,16,0,Math.PI*2);c.fill();
   c.fillStyle=j===2?'#682819':'#fef1cb';c.font='italic 900 31px Arial';
   c.fillText(drink,x+112,704,95);c.fillRect(x+26,728,172,3);
   c.font='bold 12px Arial';c.fillText('NORTH QUAY    245 mL',x+112,747,126);
 }
 c.fillStyle='#efe2c2';c.fillRect(676,643,344,122);
 c.fillStyle='#334548';c.font='900 38px Arial';c.fillText('LAST  FERRY',850,674,311);
 c.fillRect(694,703,308,4);c.font='bold 30px monospace';c.fillText('07   •   02:04',850,735,292);
 c.font='bold 24px Arial';c.fillStyle='#e5dfc7';
 for(let i=0;i<12;i++)c.fillText('123456789*0#'[i],20+(i%3)*40,786+Math.floor(i/3)*32);
 c.fillStyle='#183937';c.fillRect(127,770,451,124);
 c.fillStyle='#afe9b6';c.font='bold 36px monospace';c.fillText('NORTH QUAY   07',351,803,413);
 c.font='bold 49px monospace';c.fillText('WEATHER LINE',351,858,412);
 c.fillStyle='#dfbc77';c.fillRect(584,771,169,122);
 c.fillStyle='#363631';c.font='900 67px Arial';c.fillText('P7',669,817);
 c.font='900 21px Arial';c.fillText('NORTH QUAY',669,871,143);
 c.fillStyle='#b6b49f';c.fillRect(760,771,260,122);
 c.fillStyle='#323936';c.font='900 31px Arial';c.fillText('NQ  07   /   AC',890,799,231);
 for(let i=0;i<29;i++)c.fillRect(777+i*8,827,i%4+2,43);
 const rnd=randomStream(378);
 // Weathered paint around the folded return. Keep the letter centres clean.
 for(let i=0;i<3900;i++){
   c.fillStyle=i%4?'rgba(15,30,35,.24)':'rgba(220,208,170,.21)';
   const row=Math.floor(rnd()*8),edge=i%2?5:122;
   if(row===5||row===6)continue;
   c.fillRect(rnd()*1024,row*128+edge+12*(rnd()-.5),1+9*rnd(),1+3*rnd());
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8;
 return map;
}

function label(b:Block,x:number,y:number,z:number,w:number,h:number,sx:number,sy:number,sw:number,sh:number,gain=0){
 b.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],[.9,.93,.94],
  {style:1,u:sx/1024,v:(sy+sh)/1024,cols:sw/1024,rows:-sh/1024,gain});
}

// The rolled rim, shoulder, ring pull and a printed sleeve fit under the
// low rail. There is 154 mm from the coping to the bottom of the first bar.
function can(b:Block,x:number,y:number,z:number,kind:number,yaw:number){
 const height=[.126,.145,.136][kind],n=12;
 const p=(i:number,h:number):V=>[x+.035*Math.sin(i*2*Math.PI/n+yaw),y+h,z+.035*Math.cos(i*2*Math.PI/n+yaw)];
 b.cylinder(x,y,z,.034,.005,tin,n,.035);
 for(let i=0;i<n;i++){
   const tint=dye(bone,.88+.31*Math.cos(i*2*Math.PI/n));
   b.face(p(i,.005),p(i+1,.005),p(i+1,height-.012),p(i,height-.012),tint,
    {style:1,u:(kind*224+4+216*i/n)/1024,v:762/1024,cols:216/n/1024,rows:-115/1024,gain:.092});
 }
 b.cylinder(x,y+height-.012,z,.035,.008,nickel,n,.031);
 b.cylinder(x,y+height-.004,z,.032,.004,nickel,n);
 b.box(x,y+height,z+.013,.014,.001,.012,rubber);
 b.box(x,y+height,z-.005,.009,.002,.018,tin);
}

function grating(b:Block,x:number,z:number){
 b.box(x,0,z,.58,.006,.247,tin);
 b.box(x,.006,z,.535,.002,.202,rubber);
 for(let i=-5;i<=5;i++)b.box(x+.045*i,.008,z,.017,.006,.206,dye(nickel,.67));
 b.box(x,.013,z,.54,.003,.018,tin);
}

// One stub for the 02:04 sailing advertised at the old ticket window.
// The can holds one end against the coping. The other has curled in the rain.
function ferryTicket(b:Block){
 const p=(u:number,v:number,h:number):V=>{
   const {x,z}=local({x:2.544,z:-15.669,yaw:-.164},(u-.5)*.172,(v-.5)*.064);
   return [x,.422+h,z];
 };
 for(const [a,d,ha,hd] of [[0,.074,.009,.002],[.074,.174,.002,0],[.174,1,0,0]]){
   b.face(p(a,0,ha),p(d,0,hd),p(d,1,hd),p(a,1,ha),bone,
     {style:1,u:(679+338*a)/1024,v:646/1024,cols:(d-a)*338/1024,rows:116/1024,gain:.132});
 }
}

function weatherLine(b:Block){
 const f=new Block(),enamel:RGB=[.072,.263,.214],casework:RGB=[.046,.093,.112];
 // The slim flanges project forward of the back panel to shelter the phone.
 f.box(0,0,0,1.18,.123,.96,tin);
 f.box(0,.123,0,1.13,.044,.91,rubber);
 f.box(0,.162,-.103,1.08,2.121,.663,blue);
 f.box(0,.18,.255,.992,1.858,.058,casework);
 for(const s of [-1,1]){
   f.box(s*.51,.161,.061,.086,2.134,.996,blue);
   f.box(s*.51,.178,.56,.026,2.093,.018,nickel);
   f.box(s*.48,.171,.413,.017,1.846,.275,tin);
   // Enamel plate and louvres are visible from the path to the rail.
   const panel=new Block();
   panel.box(0,1.452,0,.49,.287,.02,casework,undefined,true);
   label(panel,0,1.466,.013,.46,.259,8,902,226,116,.144);
   for(const x of [-.196,.196])panel.box(x,1.592,.015,.013,.013,.006,nickel);
   for(let i=0;i<4;i++)panel.box(0,.362+i*.047,.004,.41,.021,.031,tin,undefined,true);
   for(const x of [-.39,.39])panel.box(x,.201,0,.029,2.071,.022,dye(blue,.6));
   f.append(panel,s*.554,.06,-s*Math.PI/2);
 }
 f.box(0,.166,.348,.946,.88,.187,blue);
 f.box(0,.231,.445,.831,.702,.024,casework);
 for(let i=0;i<6;i++)f.box(0,.298+i*.044,.461,.646,.016,.024,tin);
 label(f,.247,.765,.459,.242,.111,762,774,256,116);
 f.box(0,1.026,.46,.964,.049,.413,tin,undefined,true);
 f.box(0,1.028,.665,.969,.041,.027,nickel,undefined,true);
 f.box(0,2.054,.334,.96,.245,.505,blue,undefined,true);
 f.box(0,2.299,.047,1.23,.104,1.166,tin,undefined,true);
 f.box(0,2.392,.061,1.25,.033,1.178,nickel,undefined,true);
 f.box(0,2.012,.541,.917,.044,.163,rubber,undefined,true);
 f.box(0,1.992,.572,.848,.025,.084,cool,undefined,true);
 sign(f,7,0,2.181,.612,1.077,0,.72);
 // Number keys, recessed speaker and a green phosphor display. Keep the
 // hanging cord above the shelf, with a short strain relief at each end.
 f.box(-.025,1.205,.349,.618,.661,.177,rubber,undefined,true);
 f.box(-.025,1.22,.413,.599,.634,.087,enamel,undefined,true);
 f.box(.063,1.678,.461,.371,.126,.014,rubber);
 label(f,.063,1.687,.471,.345,.105,129,772,447,120,.77);
 f.box(.006,1.322,.467,.218,.291,.033,casework);
 for(let i=0;i<12;i++){
   const x=.006+(i%3-1)*.064,y=1.552-Math.floor(i/3)*.067;
   f.box(x,y,.489,.055,.047,.025,nickel);
   label(f,x,y+.004,.503,.045,.039,4+(i%3)*40,770+Math.floor(i/3)*32,32,29,.26);
 }
 for(let i=0;i<8;i++)f.box(.191,1.474+i*.015,.458,.101,.006,.006,rubber);
 f.box(.19,1.346,.46,.109,.074,.029,tin);
 f.box(.19,1.381,.477,.086,.015,.01,rubber);
 for(const y of [1.365,1.645])f.box(-.224,y,.48,.117,.084,.089,rubber,undefined,true);
 const handset:RGB=[.047,.146,.126];
 const ring=(y:number,z:number,r:number,d:number)=>Array.from({length:10},(_,i):V=>{
   const a=i*Math.PI/5;
   return [-.224+Math.cos(a)*r,y,z+Math.sin(a)*d];
 });
 const grip=[ring(1.348,.527,0,0),ring(1.353,.523,.042,.048),ring(1.389,.531,.05,.056),
  ring(1.427,.552,.03,.035),ring(1.472,.566,.024,.024),ring(1.61,.566,.024,.024),
  ring(1.654,.548,.034,.041),ring(1.689,.525,.049,.059),ring(1.728,.522,.042,.05),ring(1.732,.522,0,0)];
 for(let j=1;j<grip.length;j++)for(let i=0;i<10;i++){
   const k=(i+1)%10;
   f.face(grip[j-1][i],grip[j-1][k],grip[j][k],grip[j][i],j===2||j===8?casework:handset);
 }
 const cord=(t:number):V=>[-.224+t*.227,1.34-.106*t-.19*Math.sin(t*Math.PI),.527-.063*t+.031*Math.sin(t*Math.PI)];
 f.cylinder(-.224,1.302,.527,.012,.053,rubber,8);
 f.box(.003,1.222,.464,.034,.046,.053,rubber);
 for(let i=0;i<16;i++)f.beam(cord(i/16),cord((i+1)/16),.012,tin);
 can(f,shelfCan.x,1.075,shelfCan.z,0,Math.PI-.24);
 // Only the latch and vents show from behind the cabinet.
 const back=new Block();
 back.box(0,.531,.006,.932,1.329,.026,rubber);
 back.box(0,.54,.018,.918,1.311,.021,casework);
 back.box(.347,1.09,.038,.055,.121,.038,tin);
 back.box(.347,1.136,.058,.016,.036,.006,rubber);
 for(const y of [.683,1.617])back.box(-.46,y,.032,.046,.137,.026,tin);
 for(const y of [.252,1.982])for(let i=0;i<5;i++)back.box(0,y+i*.037,.016,.74,.019,.047,tin);
 label(back,-.233,1.622,.03,.349,.161,762,774,256,116);
 f.append(back,0,-.434,Math.PI);
 b.append(f,callbox.x,callbox.z,-callbox.yaw);
}

function sign(b:Block,side:number,x:number,y:number,z:number,w:number,yaw=0,gain=.22){
 const h=w*.145,panel=new Block();
 const a=w*.5,f=h*.5;
 // The printed panel is the face of the tray. A second metal face
 // underneath would win the depth test at oblique angles from the lot.
 panel.face([a,y-f,-.046],[-a,y-f,-.046],[-a,y+f,-.046],[a,y+f,-.046],tin);
 for(const s of [-1,1])panel.box(s*(a+.009),y-f,0,.018,h,.101,tin);
 panel.box(0,y+f,.016,w+.052,.022,.146,nickel,undefined,true);
 panel.box(0,y-f-.019,.006,w+.049,.019,.118,rubber,undefined,true);
 panel.face([-a,y-f,.05],[a,y-f,.05],[a,y+f,.05],[-a,y+f,.05],[1,1,1],
  {style:1,u:.001,v:(side+1)/8-.001,cols:.998,rows:-.123,gain});
 if(w>2)for(const s of [-1,1]){
   panel.box(0,y+s*f*.58-.023,-.061,w-.164,.046,.046,dye(nickel,.72),undefined,true);
   for(const v of [-1,1])panel.box(v*(a-.062),y+s*(f-.058),.054,.025,.021,.012,tin);
 }
 b.append(panel,x,z,-yaw);
}

// Cast block, with two reflectors set into the battered face and the
// anchor covers on top. Local -Z faces the car, +Z faces the aisle.
function stop(b:Block,m:Marker){
 const p=(x:number,y:number,z:number):V=>{
   const pt=local(m,x,z);return [pt.x,y,pt.z];
 };
 const surface={style:-2,u:-Math.sin(m.yaw),v:-Math.cos(m.yaw),cols:0,rows:0,gain:0};
 const cast:RGB=[.185,.19,.187];
 const section=[[-.092,0],[-.092,.026],[-.034,.12],[.041,.12],[.092,.034],[.092,0]];
 const rim=(s:number)=>section.map(([z,y])=>p(s*(.295-y*.116),y,z));
 const a=rim(-1),d=rim(1);
 for(let i=0;i<5;i++){
   b.face(a[i],d[i],d[i+1],a[i+1],dye(cast,[.37,.96,1.23,.86,.39][i]),surface);
 }
 for(const pts of [a,d]){
   b.face(pts[0],pts[1],pts[4],pts[5],dye(cast,.39),surface);
   b.face(pts[1],pts[2],pts[3],pts[4],dye(cast,.67),surface);
 }
 for(const s of [-1,1]){
   const u=s*.176;
   const plate=(w:number,bottom:number,top:number,off:number,tint:RGB)=>{
     const q=(x:number,y:number)=>p(u+x,y,.092-(y-.034)*(.051/.086)+off);
     b.face(q(-w,bottom),q(w,bottom),q(w,top),q(-w,top),tint,surface);
   };
   plate(.084,.042,.109,.002,rubber);
   plate(.075,.049,.102,.004,orange);
   b.face(p(u-.024,.122,-.018),p(u+.024,.122,-.018),p(u+.024,.122,.026),p(u-.024,.122,.026),rubber,surface);
   b.face(p(u-.014,.123,-.009),p(u+.014,.123,-.009),p(u+.014,.123,.017),p(u-.014,.123,.017),tin,surface);
 }
}

function mast(b:Block,x:number,h:number,z:number){
 const f=new Block();
 // Anchor studs pass through the plate. The diagonal arm and brace meet
 // the mast below its cap, with a bolted access cover on the aisle side.
 f.box(0,0,0,.534,.259,.534,wall);
 f.box(0,.259,0,.512,.026,.512,dye(wall,.85));
 f.box(0,.285,0,.386,.054,.386,rubber);
 f.box(0,.339,0,.39,.023,.39,tin);
 for(const i of [-.15,.15])for(const j of [-.15,.15])f.cylinder(i,.362,j,.022,.035,nickel,6);
 f.cylinder(0,.352,0,.118,h-.402,tin,12,.063);
 f.cylinder(0,.362,0,.149,.128,dye(tin,.65),12,.133);
 for(const y of [.49,.65])f.cylinder(0,y,0,.128,.083,orange,12);
 f.cylinder(0,h-.57,0,.083,.073,nickel,10);
 f.box(0,.823,.081,.213,.398,.116,rubber,undefined,true);
 f.box(0,.836,.14,.191,.372,.029,dye(tin,.61),undefined,true);
 for(const y of [.862,1.17])f.box(0,y,.157,.025,.012,.009,nickel);
 label(f,0,1.003,.156,.146,.107,587,773,163,118,.11);
 label(f,0,.912,.156,.149,.07,764,774,253,116,.072);
 b.append(f,x,z,z>0?Math.PI:0);
}

// A rolled handrail with a return at every post. The short sides stop
// against the long curb sections so their coping never overlaps at a corner.
function handrail(b:Block,at:(x:number,y:number,depth?:number)=>V,a:number,end:number){
 const p=(x:number,i:number)=>{
   const t=i*Math.PI*.25;
   return at(x,1.189+.036*Math.cos(t),.036*Math.sin(t));
 };
 for(let i=0;i<8;i++){
   b.face(p(a,i),p(end,i),p(end,i+1),p(a,i+1),dye(nickel,.72+.25*Math.cos((i+.5)*Math.PI*.25)));
 }
}

function perimeter(b:Block){
 const rng=randomStream(4412);
 for(const axis of [0,1])for(const front of [-1,1]){
   const limit=axis?16:32,corner=limit-.235;
   const at=(x:number,y:number,depth=0):V=>axis?[front*(31.765+depth),y,x]:[x,y,front*(15.765+depth)];
   const post=(x:number)=>{
     b.beam(at(x,.452),at(x,1.201),.084,tin,.091,.39,true);
     b.beam(at(x,.416),at(x,.465),.219,rubber,.234,.6,true);
     b.beam(at(x,.456),at(x,.526),.141,nickel,.145,.43,true);
     b.beam(at(x,1.131),at(x,1.245),.106,tin,.112,.74,true);
   };
   for(let i=-limit;i<limit;i+=4){
     const face=dye(wall,.85+.266*rng());
     const a=i+(axis&&i===-limit?.476:.009),z=i+4-(axis&&i+4===limit?.476:.009);
     b.beam(at(a,.175),at(z,.175),axis?.47:.35,face,axis?.35:.47,.88,true);
     b.beam(at(a,.384),at(z,.384),axis?.41:.074,dye(nickel,.82),axis?.074:.41,.99,true);
     b.beam(at(a,.199,-.236),at(z,.199,-.236),axis?.008:.081,i%16===0?orange:bone,axis?.081:.008);
     const from=Math.max(-corner,i),to=Math.min(corner,i+4);
     if(!axis||i> -limit)post(from);
     if(!axis&&i+4===limit)post(to);
     handrail(b,at,from,to);
     // The wheel hub is 99 cm above the slab where a crouched sightline
     // crosses the rail. Keep that opening between the top two stays.
     for(const y of [.565,.731,.891,1.075])b.beam(at(from,y),at(to,y),.023,tin,.023);
     if(i%8===0&&i> -limit){
       b.beam(at(i-.106,1.036,-.064),at(i+.106,1.036,-.064),axis?.082:.111,rubber,axis?.111:.082,1,true);
       b.beam(at(i-.09,1.036,-.113),at(i+.09,1.036,-.113),axis?.031:.068,[1.54,.51,.105],axis?.068:.031);
     }
   }
 }
 for(const [x,h,z] of lamps)mast(b,x,h,z);
 for(const [i,v] of bulbs.entries()){
   const [x,h,z]=lamps[i],a:V=[x,h-.091,z],k:V=[v.x,h,v.z];
   const f=v.w===0?warm:cool;
   b.beam(a,k,.097,tin,.1,.73,true);
   b.beam([x,h-.42,z],k,.044,tin);
   b.box(v.x,h-.082,v.z,.85,.14,.61,rubber,undefined,true);
   b.box(v.x,h-.108,v.z,.76,.037,.52,nickel,undefined,true);
   for(const t of [-1,0,1])b.box(v.x,h-.136,v.z+t*.153,.69,.03,.121,dye(f,2.1),undefined,true);
 }
 for(const m of wheelStops)stop(b,m);
 for(const {x,z} of inlets)grating(b,x,z);
 ferryTicket(b);
 can(b,railCan.x,.421,railCan.z,1,Math.PI+.43);
 // The entrance boards leave the observation wheel and driver silhouettes clear.
 for(const [x,z,a,n] of [[-7.22,-15.77,0,0],[20.96,-15.77,0,1],[-31.76,10.36,Math.PI/2,2],[22.18,15.77,Math.PI,4]]){
   for(const u of [-1,1]){
     const l=x+u*1.189*Math.cos(a),v=z-u*1.189*Math.sin(a);
     b.box(l,.42,v,.22,.047,.224,rubber);
     b.box(l,.465,v,.159,.061,.157,tin);
     b.cylinder(l,.52,v,.051,2.036,tin,10);
     for(const y of [1.164,2.12,2.436])b.cylinder(l,y,v,.063,.06,nickel,10);
   }
   sign(b,n,x+.133*Math.sin(a),2.3,z+.133*Math.cos(a),3.72,a,.34);
 }
 weatherLine(b);
 return b;
}

export function createDeck(grain:T.Texture,field?:{headlights:T.IUniform<T.Texture>;wet:T.IUniform<number>}){
 const map=print();
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
  uniforms:{post:{value:bulbs},print:{value:map},grain:{value:grain},
    headlights:field?.headlights??{value:null},wet:field?.wet??{value:0}}});
 const edges=new T.Mesh(perimeter(new Block()).finish(),material);
 edges.name='Apron lighting and safety barriers';
 const spline=new T.CatmullRomCurve3(bridgePath.map(([x,y,z])=>new T.Vector3(x,y,z)),true);
 spline.arcLengthDivisions=bridgeSpans*48;
 const top=new Block();
 flyover(top,spline);
 const road=new T.Mesh(top.finish(),material);
 road.name='East connecting viaduct';
 const root=new T.Group();root.add(edges,road);
 return {root,spline,dispose(){
   root.removeFromParent();edges.geometry.dispose();road.geometry.dispose();material.dispose();map.dispose();
 }};
}

// Set back both piers at the eastern crossing to straddle the motorway.
// One row of lamps sits at the bearings, the opposite row at midspan.
const station=(i:number)=>(i-(i===9||i===10?.18:0))/bridgeSpans;
export function bridgeLamp(u:number,dir:number){
 let j=Math.floor(bridgeSpans*u);
 if(u>=station(j+1))j++;
 const offset=(u-station(j))/(station(j+1)-station(j));
 return .5+.5*dir*Math.cos(offset*2*Math.PI);
}

function flyover(b:Block,path:T.CatmullRomCurve3){
 function crossSection(u:number){
   const p=path.getPointAt(u),v=path.getTangentAt(u);
   const right=new T.Vector3(-v.z,0,v.x).normalize();
   return (x:number,h:number):V=>[p.x+x*right.x,p.y+h,p.z+x*right.z];
 }
 const sections=[];
 for(let span=0;span<bridgeSpans;span++){
   // Keep the same section at the waterline but spend fewer strips on it.
   const close=span>=2&&span<=10,n=close?8:4;
   for(let j=0;j<n;j++){
     const u=station(span)+(station(span+1)-station(span))*j/n;
     sections.push({at:crossSection(u),span,close,j});
   }
 }
 const lip:RGB=[.45,.43,.39],beam:RGB=[.156,.185,.197];
 for(const [i,{at:now,span,close,j}] of sections.entries()){
   const next=sections[(i+1)%sections.length].at;
   const ribbon=(x:number,h:number,y:number,v:number,c:RGB,shade=1,skin?:Skin)=>{
     b.face(now(x,h),next(x,h),next(y,v),now(y,v),c,skin,shade);
   };
   ribbon(-5.18,0,5.18,0,[.049,.047,.046]);
   ribbon(-5.46,-.253,5.46,-.253,[.081,.064,.053]);
   ribbon(-.075,.01,.075,.01,bone);
   const front=i%5,step=2*Math.PI/(close?8:4);
   for(const s of [-1,1]){
     const edge=5.18*s;
     const u=.5-.5*s*Math.cos(step*j);
     const wash={style:-3,u,v:0,cols:.5-.5*s*Math.cos(step*(j+1))-u,rows:0,gain:0};
     ribbon(edge,-.16,edge,1.065,dye(lip,.72));
     ribbon(5.46*s,-.27,5.46*s,-.185,lip,1,wash);
     ribbon(5.46*s,-.185,5.46*s,.165,rubber);
     ribbon(5.46*s,.165,5.46*s,.707,dye(lip,1.35-.057*front),.72,wash);
     ribbon(5.46*s,.707,5.46*s,.882,dye(orange,.76),1,wash);
     ribbon(5.46*s,.882,5.46*s,1.065,dye(lip,1.35-.057*front),.89,wash);
     ribbon(edge,1.065,s*5.46,1.065,nickel,1,wash);
     if(close){
       ribbon(5.496*s,.24,5.496*s,.33,wall);
       ribbon(5.15*s,-.253,5.18*s,-.383,tin);
       ribbon(4.68*s,-.33,4.68*s,-.213,beam);
     }
     for(const lane of [1.1,3.69]){
       const k=lane*s;
       ribbon(k,-.2,k,-1.56,dye(beam,lane===1.1?.67:1),.46);
       ribbon(k-.29,-1.56,k+.29,-1.56,dye(tin,.71));
       if(close){
         ribbon(k+.29,-1.56,k+.29,-1.449,tin);
         ribbon(k-.29,-1.56,k-.29,-1.449,tin);
       }
     }
     if(i%4===2){
       b.beam(now(5.47*s,.116),now(5.47*s,1.099),.178,dye(nickel,.77));
       b.beam(now(5.5*s,.978),now(5.5*s,1.13),.071,[2.1,.51,.088]);
     }
   }
   if(close&&j%2===0)b.beam(now(-4.6,-.513),now(4.6,-.513),.67,beam,.172,.77);
   if(j===0){
     const [x,,z]=now(0,0);
     b.beam(now(-4.77,-2.23),now(4.77,-2.23),.904,wall,1.148,.62,true);
     b.beam([x,SEA-site.y-1,z],now(0,-2.19),2.54,wall,2.16,.42);
     b.box(x,SEA-site.y-1,z,4.34,2.2,3.86,dye(wall,.52));
     for(const s of [-1,1]){
       b.beam(now(0,-5.18),now(s*3.918,-2.42),1.41,wall,1.07,.75);
       b.beam(now(0,-4.97),now(s*3.91,-2.34),1.083,tin,1.14,.43);
       for(const lane of [1.1,3.69]){
         b.beam(now(lane*s,-1.53),now(lane*s,-1.82),.47,ox,.69);
       }
     }
   }
   if(j===0||j===(close?4:2)){
     const s=j===0?-1:1;
     const tip=now(3.52*s,6.55);
     b.beam(now(5.31*s,.981),now(5.31*s,6.16),.118,tin);
     b.beam(now(5.31*s,6.16),tip,.117,wall);
     b.beam(tip,now(2.37*s,6.55),.211,tin,.467,.68,true);
     b.beam(now(3.49*s,6.423),now(2.4*s,6.423),.072,dye(warm,2.45),.362);
   }
   if(j===2&&(span===4||span===8)){
     // Fit the board to the outside of the inner parapet, parallel to
     // traffic. The two back straps bridge the curved wall to its chord.
     const pos=now(-5.71,.512),p=now(-5,.512);
     const yaw=Math.atan2(pos[0]-p[0],pos[2]-p[2]);
     for(const s of [-1,1]){
       const x=pos[0]+s*1.78*Math.cos(yaw),z=pos[2]-s*1.78*Math.sin(yaw);
       b.beam([x,pos[1],z],[x-.35*Math.sin(yaw),pos[1],z-.35*Math.cos(yaw)],.17,tin,.21);
     }
     sign(b,3,pos[0],pos[1],pos[2],5.17,yaw,.38);
   }
 }
}
